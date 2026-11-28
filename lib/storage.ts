import type { HistoryEntry, IngredientResult, ScanResult } from "./types";

const ALLERGIES_KEY = "safecheck_allergies";
const HISTORY_KEY = "safecheck_history";
const USER_KEY = "safecheck_user";
const SYNC_QUEUE_KEY = "safecheck_sync_queue";

const MAX_RETRY_ATTEMPTS = 5;
const BASE_RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 30000;

export type SyncPayload = {
  allergies?: string[];
  history?: HistoryEntry[];
  addHistoryEntry?: HistoryEntry;
  clearHistory?: boolean;
};

type QueuedSyncTask = {
  id: string;
  payload: SyncPayload;
  attempts: number;
  createdAt: number;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  allergies: string[];
  history: HistoryEntry[];
};

export const SAFECHECK_DATA_EVENT = "safecheck-data-changed";

const pendingAddedAllergies = new Set<string>();
const pendingRemovedAllergies = new Set<string>();
const pendingHistoryEntries = new Map<string, HistoryEntry>();
let pendingClearHistory = false;

export function mergeAllergyLists(
  localList: string[],
  remoteList: string[],
  removedLower: ReadonlySet<string> = new Set()
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...remoteList, ...localList]) {
    const clean = item.trim();
    const lower = clean.toLowerCase();
    if (!clean || removedLower.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    merged.push(clean);
  }
  return merged;
}

export function mergeHistoryLists(
  localList: HistoryEntry[],
  remoteList: HistoryEntry[]
): HistoryEntry[] {
  const byId = new Map<string, HistoryEntry>();
  for (const entry of [...localList, ...remoteList]) {
    if (entry?.id && !byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }
  return Array.from(byId.values())
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 50);
}

function notifyDataChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SAFECHECK_DATA_EVENT));
  }
}

let isFlushingQueue = false;
let retryTimeoutId: ReturnType<typeof setTimeout> | null = null;
let syncListenersRegistered = false;

function readSyncQueue(): QueuedSyncTask[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSyncQueue(queue: QueuedSyncTask[]): void {
  if (typeof window === "undefined") return;
  try {
    if (queue.length === 0) {
      window.localStorage.removeItem(SYNC_QUEUE_KEY);
    } else {
      window.localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function getBackoffDelayMs(attempts: number): number {
  const exponential = BASE_RETRY_DELAY_MS * Math.pow(2, Math.max(0, attempts - 1));
  const jitter = Math.floor(Math.random() * 250);
  return Math.min(MAX_RETRY_DELAY_MS, exponential + jitter);
}

function scheduleQueueRetry(attempts: number): void {
  if (typeof window === "undefined") return;
  if (retryTimeoutId !== null) {
    clearTimeout(retryTimeoutId);
  }
  const delay = getBackoffDelayMs(attempts);
  retryTimeoutId = setTimeout(() => {
    retryTimeoutId = null;
    void flushSyncQueue();
  }, delay);
}

function ensureSyncListenersRegistered(): void {
  if (typeof window === "undefined" || syncListenersRegistered) return;
  syncListenersRegistered = true;

  window.addEventListener("online", () => {
    const queue = readSyncQueue();
    if (queue.length > 0) {
      // Reset attempt counters when connectivity is restored
      writeSyncQueue(queue.map((task) => ({ ...task, attempts: 0 })));
      void flushSyncQueue();
    }
  });

  window.addEventListener("visibilitychange", () => {
    if (
      typeof document !== "undefined" &&
      document.visibilityState === "visible" &&
      (typeof navigator === "undefined" || navigator.onLine !== false)
    ) {
      void flushSyncQueue();
    }
  });
}

export async function flushSyncQueue(): Promise<void> {
  if (typeof window === "undefined" || isFlushingQueue) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;

  if (retryTimeoutId !== null) {
    clearTimeout(retryTimeoutId);
    retryTimeoutId = null;
  }

  isFlushingQueue = true;
  try {
    let queue = readSyncQueue();
    while (queue.length > 0) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        break;
      }

      const currentTask = queue[0];
      try {
        const res = await fetch("/api/user/data", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentTask.payload),
        });

        if (res.ok) {
          queue = queue.slice(1);
          writeSyncQueue(queue);
          continue;
        }

        if (res.status === 401) {
          // Guest or unauthenticated session; keep queued until authenticated
          break;
        }

        if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
          // Permanent client error (e.g. 400/404); drop malformed task so queue is not blocked
          queue = queue.slice(1);
          writeSyncQueue(queue);
          continue;
        }

        // Retryable server error (5xx, 408, 429)
        const nextAttempts = currentTask.attempts + 1;
        queue[0] = { ...currentTask, attempts: nextAttempts };
        writeSyncQueue(queue);
        if (nextAttempts <= MAX_RETRY_ATTEMPTS) {
          scheduleQueueRetry(nextAttempts);
        }
        break;
      } catch {
        // Network error / offline failure
        const nextAttempts = currentTask.attempts + 1;
        queue[0] = { ...currentTask, attempts: nextAttempts };
        writeSyncQueue(queue);
        if (nextAttempts <= MAX_RETRY_ATTEMPTS) {
          scheduleQueueRetry(nextAttempts);
        }
        break;
      }
    }
  } finally {
    isFlushingQueue = false;
  }
}

export function pushToServer(payload: SyncPayload): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  ensureSyncListenersRegistered();

  let queue = readSyncQueue();

  // Coalesce redundant queued tasks before appending
  if (payload.clearHistory) {
    queue = queue
      .map((task) => {
        const { history: _h, addHistoryEntry: _a, clearHistory: _c, ...rest } = task.payload;
        return { ...task, payload: rest };
      })
      .filter((task) => Object.keys(task.payload).length > 0);
  }
  if (Array.isArray(payload.allergies)) {
    queue = queue
      .map((task) => {
        const { allergies: _al, ...rest } = task.payload;
        return { ...task, payload: rest };
      })
      .filter((task) => Object.keys(task.payload).length > 0);
  }

  const newTask: QueuedSyncTask = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    payload,
    attempts: 0,
    createdAt: Date.now(),
  };

  queue.push(newTask);
  writeSyncQueue(queue);

  return flushSyncQueue();
}

export function getCachedUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem(USER_KEY);
  } else {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (Array.isArray(user.allergies)) {
      window.localStorage.setItem(ALLERGIES_KEY, JSON.stringify(user.allergies));
    }
    if (Array.isArray(user.history)) {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(user.history));
    }
  }
  notifyDataChanged();
}

export async function syncWithDatabase(): Promise<AuthUser | null> {
  if (typeof window === "undefined") return null;
  ensureSyncListenersRegistered();
  try {
    await flushSyncQueue();
    const res = await fetch("/api/auth", { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.user) {
      const serverUser = data.user as AuthUser;
      const serverAllergies = Array.isArray(serverUser.allergies)
        ? serverUser.allergies
        : [];
      const serverHistory = Array.isArray(serverUser.history)
        ? serverUser.history
        : [];

      const localAllergies = [
        ...getAllergies(),
        ...Array.from(pendingAddedAllergies),
      ];
      const mergedAllergies = mergeAllergyLists(
        localAllergies,
        serverAllergies,
        pendingRemovedAllergies
      );

      const pendingHistory = Array.from(pendingHistoryEntries.values());
      const mergedHistory = pendingClearHistory
        ? mergeHistoryLists(pendingHistory, [])
        : mergeHistoryLists([...getHistory(), ...pendingHistory], serverHistory);

      const hasUnsyncedChanges =
        pendingAddedAllergies.size > 0 ||
        pendingRemovedAllergies.size > 0 ||
        pendingHistoryEntries.size > 0 ||
        pendingClearHistory ||
        mergedAllergies.length !== serverAllergies.length ||
        mergedHistory.length !== serverHistory.length;

      pendingAddedAllergies.clear();
      pendingRemovedAllergies.clear();
      pendingHistoryEntries.clear();
      pendingClearHistory = false;

      const mergedUser: AuthUser = {
        ...serverUser,
        allergies: mergedAllergies,
        history: mergedHistory,
      };

      setCachedUser(mergedUser);

      if (hasUnsyncedChanges) {
        await pushToServer({
          allergies: mergedAllergies,
          history: mergedHistory,
        });
      }

      return mergedUser;
    } else {
      setCachedUser(null);
      return null;
    }
  } catch {
    return getCachedUser();
  }
}

export function getAllergies(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ALLERGIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllergies(allergies: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ALLERGIES_KEY, JSON.stringify(allergies));
  pushToServer({ allergies });
  notifyDataChanged();
}

export function addAllergy(allergy: string): string[] {
  const clean = allergy.trim();
  if (!clean) return getAllergies();
  const lower = clean.toLowerCase();
  pendingAddedAllergies.add(clean);
  pendingRemovedAllergies.delete(lower);
  const current = getAllergies();
  if (current.some((a) => a.toLowerCase() === lower)) {
    return current;
  }
  const updated = [...current, clean];
  saveAllergies(updated);
  return updated;
}

export function removeAllergy(allergy: string): string[] {
  const lower = allergy.trim().toLowerCase();
  if (lower) {
    pendingRemovedAllergies.add(lower);
    Array.from(pendingAddedAllergies).forEach((item) => {
      if (item.toLowerCase() === lower) {
        pendingAddedAllergies.delete(item);
      }
    });
  }
  const current = getAllergies();
  const updated = current.filter((a) => a.toLowerCase() !== lower);
  saveAllergies(updated);
  return updated;
}

export function getHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addScanHistory(result: ScanResult): void {
  if (typeof window === "undefined") return;
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: "scan",
    timestamp: new Date().toISOString(),
    verdict: result.verdict,
    title: result.product !== "Unknown" ? result.product : result.title,
    subtitle: `NAFDAC: ${result.nafdacNo} • ${result.authorityChecked}`,
    details: result,
  };
  pendingHistoryEntries.set(entry.id, entry);
  const updated = [entry, ...getHistory()].slice(0, 50);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  pushToServer({ addHistoryEntry: entry });
  notifyDataChanged();
}

export function addIngredientHistory(result: IngredientResult): void {
  if (typeof window === "undefined") return;
  const entry: HistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: "ingredients",
    timestamp: new Date().toISOString(),
    verdict: result.verdict,
    title: result.title,
    subtitle: `${result.ingredients.length} ingredients checked`,
    details: result,
  };
  pendingHistoryEntries.set(entry.id, entry);
  const updated = [entry, ...getHistory()].slice(0, 50);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  pushToServer({ addHistoryEntry: entry });
  notifyDataChanged();
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  pendingClearHistory = true;
  pendingHistoryEntries.clear();
  window.localStorage.removeItem(HISTORY_KEY);
  pushToServer({ clearHistory: true });
  notifyDataChanged();
}

export async function shrinkImage(file: File, maxSize = 1280): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b || file), "image/jpeg", 0.85)
  );
}
