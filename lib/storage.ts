import type { HistoryEntry, IngredientResult, ScanResult } from "./types";

const ALLERGIES_KEY = "checkam_allergies";
const HISTORY_KEY = "checkam_history";

const DEFAULT_ALLERGIES = ["Peanut"];

export function getAllergies(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ALLERGIES_KEY);
    if (!raw) {
      window.localStorage.setItem(ALLERGIES_KEY, JSON.stringify(DEFAULT_ALLERGIES));
      return DEFAULT_ALLERGIES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAllergies(allergies: string[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ALLERGIES_KEY, JSON.stringify(allergies));
}

export function addAllergy(allergy: string): string[] {
  const clean = allergy.trim();
  if (!clean) return getAllergies();
  const current = getAllergies();
  if (current.some((a) => a.toLowerCase() === clean.toLowerCase())) {
    return current;
  }
  const updated = [...current, clean];
  saveAllergies(updated);
  return updated;
}

export function removeAllergy(allergy: string): string[] {
  const current = getAllergies();
  const updated = current.filter((a) => a.toLowerCase() !== allergy.toLowerCase());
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
    subtitle: `NAFDAC: ${result.nafdacNo} • Exp: ${result.expiry}`,
    details: result,
  };
  const updated = [entry, ...getHistory()].slice(0, 30);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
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
  const updated = [entry, ...getHistory()].slice(0, 30);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HISTORY_KEY);
}

export async function shrinkImage(file: File, maxSize = 1280): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b || file), "image/jpeg", 0.8)
  );
}
