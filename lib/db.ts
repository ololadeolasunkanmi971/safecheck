import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { HistoryEntry } from "./types";

export type DbUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  allergies: string[];
  history: HistoryEntry[];
  createdAt: string;
};

export type DbSession = {
  token: string;
  userId: string;
  expiresAt: number;
};

function isPlaceholderCredential(value: string): boolean {
  const lower = value.toLowerCase();
  return (
    !lower ||
    lower.includes("your_supabase_") ||
    lower.includes("your-project-ref") ||
    lower.includes("your-project") ||
    lower.includes("example.supabase.co")
  );
}

/**
 * Returns true when running in production or on a serverless platform
 * (e.g. Vercel, Netlify, AWS Lambda, Cloudflare Pages) where the local
 * filesystem is ephemeral or read-only.
 */
export function isServerlessOrProduction(): boolean {
  return Boolean(
    process.env.NODE_ENV === "production" ||
      process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.CF_PAGES
  );
}

const SUPABASE_REQUIRED_ERROR =
  "Supabase configuration is required in production and serverless deployments because the local file store is ephemeral. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.";

/**
 * Returns a configured Supabase server client when NEXT_PUBLIC_SUPABASE_URL
 * and SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) are set in .env.local.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (isPlaceholderCredential(url) || isPlaceholderCredential(key)) {
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerClient() !== null;
}

// Local development-only store when Supabase env vars haven't been configured locally.
// Disabled in production and on serverless platforms where the filesystem is ephemeral.
type LocalDatabaseSchema = {
  users: DbUser[];
  sessions: DbSession[];
};

const DATA_DIR = process.env.SAFECHECK_DATA_DIR
  ? path.resolve(process.env.SAFECHECK_DATA_DIR)
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "safecheck-db.json");
let hasWarnedLocalDb = false;

function assertLocalFileStoreAllowed(): void {
  if (isServerlessOrProduction()) {
    throw new Error(SUPABASE_REQUIRED_ERROR);
  }
  if (!hasWarnedLocalDb) {
    hasWarnedLocalDb = true;
    console.warn(
      "[SafeCheck DB] Using local development file store at " +
        DB_PATH +
        ". Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for persistent production storage."
    );
  }
}

function ensureLocalDb(): LocalDatabaseSchema {
  assertLocalFileStoreAllowed();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial: LocalDatabaseSchema = { users: [], sessions: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as LocalDatabaseSchema;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return { users: [], sessions: [] };
  }
}

function saveLocalDb(db: LocalDatabaseSchema): void {
  assertLocalFileStoreAllowed();
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tempPath, DB_PATH);
}

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function verifyPasswordHash(expectedHash: string, storedHash: string): boolean {
  if (!expectedHash || !storedHash) return false;
  const expectedBuf = Buffer.from(expectedHash, "hex");
  const storedBuf = Buffer.from(storedHash, "hex");
  if (expectedBuf.length === 0 || expectedBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, storedBuf);
}

type SupabaseProfileRow = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  salt: string;
  allergies: string[];
  history: HistoryEntry[];
  created_at: string;
};

function mapRowToUser(row: SupabaseProfileRow): DbUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash || "",
    salt: row.salt || "",
    allergies: Array.isArray(row.allergies) ? row.allergies : [],
    history: Array.isArray(row.history) ? row.history : [],
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export async function createUser(params: {
  name: string;
  email: string;
  password: string;
  initialAllergies?: string[];
  initialHistory?: HistoryEntry[];
}): Promise<{ user: DbUser; token: string; provider: "supabase" | "local" }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(params.password, salt);
  const allergies = Array.isArray(params.initialAllergies)
    ? Array.from(new Set(params.initialAllergies))
    : [];
  const history = Array.isArray(params.initialHistory)
    ? params.initialHistory.slice(0, 50)
    : [];
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 days

  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: existing } = await supabase
      .from("safecheck_profiles")
      .select("id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existing) {
      throw new Error("An account with this email already exists in Supabase.");
    }

    const { data: inserted, error: insertError } = await supabase
      .from("safecheck_profiles")
      .insert({
        name: params.name.trim() || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        password_hash: passwordHash,
        salt,
        allergies,
        history,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      throw new Error(
        insertError?.message ||
          "Failed to create profile in Supabase. Make sure you ran supabase/schema.sql in your Supabase SQL Editor."
      );
    }

    const { error: sessionErr } = await supabase
      .from("safecheck_sessions")
      .insert({
        token,
        user_id: inserted.id,
        expires_at: expiresAt,
      });

    if (sessionErr) {
      throw new Error(sessionErr.message);
    }

    return {
      user: mapRowToUser(inserted as SupabaseProfileRow),
      token,
      provider: "supabase",
    };
  }

  // Fallback when Supabase keys are not yet configured in .env.local
  const db = ensureLocalDb();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const newUser: DbUser = {
    id: crypto.randomUUID(),
    name: params.name.trim() || normalizedEmail.split("@")[0],
    email: normalizedEmail,
    passwordHash,
    salt,
    allergies,
    history,
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  db.sessions.push({ token, userId: newUser.id, expiresAt });
  saveLocalDb(db);

  return { user: newUser, token, provider: "local" };
}

export async function authenticateUser(params: {
  email: string;
  password: string;
  mergeAllergies?: string[];
  mergeHistory?: HistoryEntry[];
}): Promise<{ user: DbUser; token: string; provider: "supabase" | "local" }> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 30;

  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: row, error } = await supabase
      .from("safecheck_profiles")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (error) {
      throw new Error(
        error.message ||
          "Supabase query failed. Ensure supabase/schema.sql has been executed."
      );
    }
    if (!row) {
      throw new Error("Invalid email or password.");
    }

    const user = mapRowToUser(row as SupabaseProfileRow);
    const expectedHash = hashPassword(params.password, user.salt);
    if (!verifyPasswordHash(expectedHash, user.passwordHash)) {
      throw new Error("Invalid email or password.");
    }

    // Merge any guest allergies or guest history into the Supabase record
    let updatedAllergies = [...user.allergies];
    if (Array.isArray(params.mergeAllergies) && params.mergeAllergies.length > 0) {
      const existingLower = new Set(updatedAllergies.map((a) => a.toLowerCase()));
      for (const item of params.mergeAllergies) {
        const clean = item.trim();
        if (clean && !existingLower.has(clean.toLowerCase())) {
          updatedAllergies.push(clean);
          existingLower.add(clean.toLowerCase());
        }
      }
    }

    let updatedHistory = [...user.history];
    if (Array.isArray(params.mergeHistory) && params.mergeHistory.length > 0) {
      const existingIds = new Set(updatedHistory.map((h) => h.id));
      const newEntries = params.mergeHistory.filter(
        (h) => h?.id && !existingIds.has(h.id)
      );
      if (newEntries.length > 0) {
        updatedHistory = [...newEntries, ...updatedHistory]
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          )
          .slice(0, 50);
      }
    }

    const { data: updatedRow } = await supabase
      .from("safecheck_profiles")
      .update({
        allergies: updatedAllergies,
        history: updatedHistory,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .select("*")
      .single();

    await supabase.from("safecheck_sessions").insert({
      token,
      user_id: user.id,
      expires_at: expiresAt,
    });

    return {
      user: updatedRow
        ? mapRowToUser(updatedRow as SupabaseProfileRow)
        : { ...user, allergies: updatedAllergies, history: updatedHistory },
      token,
      provider: "supabase",
    };
  }

  // Fallback local store
  const db = ensureLocalDb();
  const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    throw new Error("Invalid email or password.");
  }

  const expectedHash = hashPassword(params.password, user.salt);
  if (!verifyPasswordHash(expectedHash, user.passwordHash)) {
    throw new Error("Invalid email or password.");
  }

  if (Array.isArray(params.mergeAllergies) && params.mergeAllergies.length > 0) {
    const existingLower = new Set(user.allergies.map((a) => a.toLowerCase()));
    for (const item of params.mergeAllergies) {
      const clean = item.trim();
      if (clean && !existingLower.has(clean.toLowerCase())) {
        user.allergies.push(clean);
        existingLower.add(clean.toLowerCase());
      }
    }
  }

  if (Array.isArray(params.mergeHistory) && params.mergeHistory.length > 0) {
    const existingIds = new Set(user.history.map((h) => h.id));
    const newEntries = params.mergeHistory.filter(
      (h) => h?.id && !existingIds.has(h.id)
    );
    if (newEntries.length > 0) {
      user.history = [...newEntries, ...user.history]
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        )
        .slice(0, 50);
    }
  }

  db.sessions = db.sessions.filter((s) => s.expiresAt > Date.now());
  db.sessions.push({ token, userId: user.id, expiresAt });
  saveLocalDb(db);

  return { user, token, provider: "local" };
}

export async function getUserByToken(
  token: string | undefined | null
): Promise<DbUser | null> {
  if (!token) return null;

  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: session } = await supabase
      .from("safecheck_sessions")
      .select("user_id, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (!session || Number(session.expires_at) <= Date.now()) {
      return null;
    }

    const { data: profile } = await supabase
      .from("safecheck_profiles")
      .select("*")
      .eq("id", session.user_id)
      .maybeSingle();

    return profile ? mapRowToUser(profile as SupabaseProfileRow) : null;
  }

  const db = ensureLocalDb();
  const session = db.sessions.find(
    (s) => s.token === token && s.expiresAt > Date.now()
  );
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) ?? null;
}

export async function deleteSession(
  token: string | undefined | null
): Promise<void> {
  if (!token) return;

  const supabase = getSupabaseServerClient();
  if (supabase) {
    await supabase.from("safecheck_sessions").delete().eq("token", token);
    return;
  }

  const db = ensureLocalDb();
  db.sessions = db.sessions.filter((s) => s.token !== token);
  saveLocalDb(db);
}

export async function updateUserData(
  userId: string,
  updates: {
    allergies?: string[];
    history?: HistoryEntry[];
    addHistoryEntry?: HistoryEntry;
    clearHistory?: boolean;
  }
): Promise<DbUser | null> {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: current } = await supabase
      .from("safecheck_profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (!current) return null;
    const user = mapRowToUser(current as SupabaseProfileRow);

    const nextAllergies = Array.isArray(updates.allergies)
      ? updates.allergies
      : user.allergies;

    let nextHistory = user.history;
    if (updates.clearHistory) {
      nextHistory = [];
    } else if (Array.isArray(updates.history)) {
      nextHistory = updates.history.slice(0, 50);
    } else if (updates.addHistoryEntry) {
      const filtered = user.history.filter(
        (h) => h.id !== updates.addHistoryEntry!.id
      );
      nextHistory = [updates.addHistoryEntry, ...filtered].slice(0, 50);
    }

    const { data: updatedRow } = await supabase
      .from("safecheck_profiles")
      .update({
        allergies: nextAllergies,
        history: nextHistory,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select("*")
      .single();

    return updatedRow ? mapRowToUser(updatedRow as SupabaseProfileRow) : null;
  }

  const db = ensureLocalDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;

  if (Array.isArray(updates.allergies)) {
    user.allergies = updates.allergies;
  }
  if (updates.clearHistory) {
    user.history = [];
  } else if (Array.isArray(updates.history)) {
    user.history = updates.history.slice(0, 50);
  } else if (updates.addHistoryEntry) {
    const filtered = user.history.filter(
      (h) => h.id !== updates.addHistoryEntry!.id
    );
    user.history = [updates.addHistoryEntry, ...filtered].slice(0, 50);
  }

  saveLocalDb(db);
  return user;
}
