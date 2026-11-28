"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getAllergies,
  getCachedUser,
  getHistory,
  setCachedUser,
  syncWithDatabase,
  type AuthUser,
} from "@/lib/storage";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setUser(getCachedUser());
    syncWithDatabase().then((u) => {
      if (u) setUser(u);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const localAllergies = getAllergies();
      const localHistory = getHistory();

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          name: name.trim(),
          email: email.trim(),
          password,
          allergies: localAllergies,
          history: localHistory,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Authentication failed.");
      }

      setCachedUser(data.user as AuthUser);
      setUser(data.user as AuthUser);
      setMessage(
        mode === "register"
          ? "Account created! Your allergies and check history are now saved to the database."
          : "Signed in! Your saved allergies and check history have been synced from the database."
      );
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      setCachedUser(null);
      setUser(null);
      setMessage("Signed out of your database account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-block bg-[#106B37] text-white text-[10px] font-medium uppercase tracking-widest px-3.5 py-1 rounded-full">
          DATABASE ACCOUNT &amp; CLOUD SYNC
        </span>
        <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900">
          {user ? `Welcome, ${user.name}` : "Save Your Safety Profile to the Database"}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {user
            ? "Your allergy profile and product verification history are synced and stored in the Safecheck database."
            : "Create an account or sign in so your clinical & skincare allergies and verification history are saved permanently in the database."}
        </p>
      </div>

      {user ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#106B37] text-white font-black text-lg flex items-center justify-center">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="text-base font-semibold text-gray-900">{user.name}</div>
                <div className="text-xs text-gray-500">{user.email}</div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#106B37] bg-[#DDF3E5] px-3 py-1 rounded-full self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-[#106B37]" />
              Database Connected
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#F5F6F3] border border-gray-200/70 space-y-1">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Saved Allergies in DB
              </span>
              <div className="text-2xl font-black text-[#106B37]">
                {user.allergies.length}
              </div>
              <Link
                href="/profile"
                className="inline-block text-xs font-medium text-[#106B37] hover:underline pt-1"
              >
                Manage Allergy Profile &rarr;
              </Link>
            </div>

            <div className="p-4 rounded-2xl bg-[#F5F6F3] border border-gray-200/70 space-y-1">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Saved Checks in DB
              </span>
              <div className="text-2xl font-black text-[#106B37]">
                {user.history.length}
              </div>
              <Link
                href="/history"
                className="inline-block text-xs font-medium text-[#106B37] hover:underline pt-1"
              >
                View Check History &rarr;
              </Link>
            </div>
          </div>

          {message && (
            <div className="p-3.5 rounded-xl bg-[#DDF3E5] text-[#106B37] text-xs sm:text-sm font-semibold">
              {message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => router.push("/profile")}
                className="px-4 py-2.5 rounded-xl bg-[#106B37] text-white text-xs sm:text-sm font-medium hover:bg-[#0B5129] transition"
              >
                Open Allergy Profile
              </button>
              <button
                type="button"
                onClick={() => router.push("/scan")}
                className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-800 text-xs sm:text-sm font-medium hover:bg-gray-200 transition"
              >
                Scan a Product
              </button>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-red-200 text-[#C2372F] text-xs sm:text-sm font-medium hover:bg-red-50 transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Card */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl text-xs sm:text-sm font-medium">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`py-2.5 rounded-lg transition ${
                  mode === "login"
                    ? "bg-white text-[#106B37] shadow-xs"
                    : "text-gray-500"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`py-2.5 rounded-lg transition ${
                  mode === "register"
                    ? "bg-white text-[#106B37] shadow-xs"
                    : "text-gray-500"
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-[#F9DAD7] text-[#C2372F] text-xs sm:text-sm font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Amina Okafor"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#106B37]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#106B37]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Password (min. 12 characters, mix of letters, numbers &amp; symbols)
                </label>
                <input
                  type="password"
                  required
                  minLength={12}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#106B37]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#106B37] hover:bg-[#0B5129] text-white text-sm font-medium shadow-xs transition disabled:opacity-50"
              >
                {loading
                  ? "Syncing with Database..."
                  : mode === "register"
                    ? "Create Account & Save to Database"
                    : "Sign In & Sync Profile"}
              </button>
            </form>
          </div>

          {/* Right Info Card */}
          <div className="lg:col-span-5 bg-[#EEF0EB] rounded-3xl border border-gray-200/80 p-6 space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-[#106B37] text-white flex items-center justify-center font-medium">
              ✓
            </div>
            <h3 className="text-base font-semibold text-gray-900">
              What gets saved to your database account?
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-gray-600">
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#106B37] mt-1.5 shrink-0" />
                <span>
                  <strong>7-Domain Allergy Profile:</strong> Your toggled drug, medical device, vaccine, veterinary, herbal, nutraceutical, and skincare allergens.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#106B37] mt-1.5 shrink-0" />
                <span>
                  <strong>Verification &amp; Scan History:</strong> Every NAFDAC registration check and Gemma 4 ingredient scan report.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-[#106B37] mt-1.5 shrink-0" />
                <span>
                  <strong>Automatic Guest Merge:</strong> Any allergies or checks you performed before signing in are automatically merged into your account.
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
