"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import VerdictCard from "@/components/VerdictCard";
import IngredientRow from "@/components/IngredientRow";
import {
  clearHistory,
  getCachedUser,
  getHistory,
  mergeHistoryLists,
  SAFECHECK_DATA_EVENT,
  syncWithDatabase,
  type AuthUser,
} from "@/lib/storage";
import type { Flag, HistoryEntry, IngredientResult, ScanResult } from "@/lib/types";

const BADGE_STYLE: Record<Flag, string> = {
  ok: "bg-[#DDF3E5] text-[#1B8A4B]",
  warn: "bg-[#FBEBC8] text-[#B7791F]",
  bad: "bg-[#F9DAD7] text-[#C2372F]",
};

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const clearedLocallyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const loadLocal = () => {
      const loaded = getHistory();
      setItems(loaded);
      setUser(getCachedUser());
      if (loaded.length > 0) {
        setSelectedId((prev) => prev ?? loaded[0].id);
      }
    };

    loadLocal();
    syncWithDatabase().then((u) => {
      if (cancelled || !u) return;
      setUser(u);
      setItems((prev) => {
        const merged = clearedLocallyRef.current
          ? prev
          : mergeHistoryLists([...prev, ...getHistory()], u.history);
        if (merged.length > 0) {
          setSelectedId((currentId) => currentId ?? merged[0].id);
        }
        return merged;
      });
    });

    window.addEventListener(SAFECHECK_DATA_EVENT, loadLocal);
    return () => {
      cancelled = true;
      window.removeEventListener(SAFECHECK_DATA_EVENT, loadLocal);
    };
  }, []);

  const handleClear = () => {
    clearedLocallyRef.current = true;
    clearHistory();
    setItems([]);
    setSelectedId(null);
  };

  const selectedEntry = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full mb-1.5 bg-[#DDF3E5] text-[#106B37]">
            <span className="w-2 h-2 rounded-full bg-[#106B37]" />
            {user
              ? `Synced with Database Account (${user.email})`
              : "Saved on this device — Sign in to persist in database"}
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Check History</h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Past product and ingredient checks {user ? "stored in your database account" : "saved in your browser"}
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          {!user && (
            <Link
              href="/auth"
              className="px-3.5 py-2 rounded-xl border border-[#106B37] text-[#106B37] bg-white text-xs font-medium hover:bg-[#E2F3E9] transition"
            >
              Sign In to Sync DB
            </Link>
          )}
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs sm:text-sm font-semibold text-[#C2372F] hover:underline"
            >
              Clear all history
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-3 max-w-xl mx-auto">
          <p className="text-base font-medium text-gray-800">No checks recorded yet</p>
          <p className="text-xs sm:text-sm text-gray-500">
            Products and ingredient labels you check will appear here so you can review them later.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/scan"
              className="px-4 py-2.5 rounded-xl bg-[#106B37] text-white text-xs sm:text-sm font-semibold"
            >
              Scan a Product
            </Link>
            <Link
              href="/ingredients"
              className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs sm:text-sm font-semibold"
            >
              Check Ingredients
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left list of history items */}
          <div className="lg:col-span-5 space-y-2.5">
            {items.map((entry) => {
              const isSelected = selectedEntry?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={`w-full rounded-2xl border p-4 flex items-center justify-between gap-3 text-left transition ${
                    isSelected
                      ? "bg-[#E2F3E9]/60 border-[#106B37] shadow-sm"
                      : "bg-white border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                        {entry.type === "scan" ? "Product" : "Ingredients"}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 mt-1 truncate">
                      {entry.title}
                    </div>
                    <div className="text-xs text-gray-500 truncate">{entry.subtitle}</div>
                  </div>
                  <span
                    className={`text-xs font-medium uppercase px-2.5 py-1 rounded-full shrink-0 ${
                      BADGE_STYLE[entry.verdict]
                    }`}
                  >
                    {entry.verdict}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right detail panel */}
          {selectedEntry && (
            <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                    {selectedEntry.type === "scan" ? "Product Check Report" : "Ingredient Check Report"}
                  </span>
                  <h2 className="text-lg font-medium text-gray-900 mt-0.5">
                    {selectedEntry.title}
                  </h2>
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(selectedEntry.timestamp).toLocaleString()}
                </span>
              </div>

              <VerdictCard
                verdict={selectedEntry.details.verdict}
                title={selectedEntry.details.title}
                message={selectedEntry.details.message}
              />

              {selectedEntry.type === "scan" ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Product</span>
                    <span className="font-medium text-sm text-gray-900 mt-0.5 block">
                      {(selectedEntry.details as ScanResult).product}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">NAFDAC No.</span>
                    <span className="font-mono font-medium text-sm text-gray-900 mt-0.5 block">
                      {(selectedEntry.details as ScanResult).nafdacNo}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Expiry Date</span>
                    <span className="font-medium text-sm text-gray-900 mt-0.5 block">
                      {(selectedEntry.details as ScanResult).expiry}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-gray-400">
                    Ingredients ({(selectedEntry.details as IngredientResult).ingredients.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(selectedEntry.details as IngredientResult).ingredients.map((ing, i) => (
                      <IngredientRow key={`${ing.name}-${i}`} item={ing} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
