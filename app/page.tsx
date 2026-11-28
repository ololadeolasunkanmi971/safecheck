"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import OfficialLinks from "@/components/OfficialLinks";
import { getAllergies, getHistory } from "@/lib/storage";
import type { Flag, HistoryEntry } from "@/lib/types";

const BADGE_COLORS: Record<Flag, string> = {
  ok: "bg-[#DDF3E5] text-[#1B8A4B]",
  warn: "bg-[#FBEBC8] text-[#B7791F]",
  bad: "bg-[#F9DAD7] text-[#C2372F]",
};

export default function HomePage() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [recent, setRecent] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    setAllergies(getAllergies());
    setRecent(getHistory().slice(0, 5));
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0E4F4A] to-[#093834] text-white rounded-3xl p-6 sm:p-8 lg:p-10 shadow-md">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-emerald-100">
            First-Line Consumer Safety Screening
          </span>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
            Verify any medicine, food, or cosmetic before you buy it.
          </h1>
          <p className="text-sm sm:text-base text-emerald-100 leading-relaxed max-w-2xl">
            Snap a photo of a product pack or enter a NAFDAC number to check registration records, spot expired goods, and screen ingredient lists against your personal allergies in seconds.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/scan"
              className="px-5 py-3 rounded-xl bg-white text-[#0E4F4A] font-bold text-sm hover:bg-emerald-50 transition shadow-sm"
            >
              Scan Product Pack &rarr;
            </Link>
            <Link
              href="/ingredients"
              className="px-5 py-3 rounded-xl bg-white/15 text-white font-semibold text-sm hover:bg-white/25 transition border border-white/20"
            >
              Check Ingredients &amp; Allergies
            </Link>
          </div>
        </div>
      </section>

      {/* Main Feature Cards + Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left/Main Column (8 cols on desktop) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/scan"
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-[#0E4F4A] hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#DDF3E5] text-[#1B8A4B] flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 group-hover:text-[#0E4F4A]">
                    Product Registration &amp; Expiry Check
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed">
                    Reads the NAFDAC number and expiry date from a photo or manual entry, compares against registered records, and flags expired items.
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#0E4F4A]">
                <span>Start Product Check</span>
                <span>&rarr;</span>
              </div>
            </Link>

            <Link
              href="/ingredients"
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-[#0E4F4A] hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#FBEBC8] text-[#B7791F] flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 group-hover:text-[#0E4F4A]">
                    Ingredient &amp; Allergy Scanner
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed">
                    Extracts every ingredient from a back-of-pack label or pasted list, highlights additives, and flags matches with your saved allergies.
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#0E4F4A]">
                <span>Start Ingredient Check</span>
                <span>&rarr;</span>
              </div>
            </Link>
          </div>

          {/* Honesty / Disclaimer note */}
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5 text-xs sm:text-sm text-amber-900 leading-relaxed space-y-1.5">
            <div className="font-bold text-amber-950">
              Important Consumer Notice — First-Line Screening Tool
            </div>
            <p>
              A registration number printed on a package cannot prove a product wasn&apos;t copied by counterfeiters. &ldquo;Registered&rdquo; means the number matches our reference catalog, not guaranteed authenticity. Always use the official NAFDAC and SON resources below to complete verification.
            </p>
          </div>

          <OfficialLinks />
        </div>

        {/* Right Sidebar Column (4 cols on desktop) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">
          {/* Allergy Profile Card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Your Allergy Profile ({allergies.length})
              </span>
              <Link
                href="/profile"
                className="text-xs font-semibold text-[#0E4F4A] hover:underline"
              >
                Manage Allergies &rarr;
              </Link>
            </div>
            <p className="text-xs text-gray-500">
              Automatically checked during every ingredient scan:
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {allergies.length > 0 ? (
                allergies.map((a) => (
                  <span
                    key={a}
                    className="text-xs bg-[#E6F2F1] text-[#0E4F4A] font-semibold px-3 py-1 rounded-full"
                  >
                    {a}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">No allergies saved yet</span>
              )}
            </div>
          </div>

          {/* Recent Checks Card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Recent Checks
              </h3>
              <Link
                href="/history"
                className="text-xs font-semibold text-[#0E4F4A] hover:underline"
              >
                View all
              </Link>
            </div>

            {recent.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs text-gray-500">
                  No checks recorded yet on this device.
                </p>
                <Link
                  href="/scan"
                  className="inline-block text-xs font-semibold text-[#0E4F4A] hover:underline"
                >
                  Try a demo scan &rarr;
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {recent.map((item) => (
                  <Link
                    key={item.id}
                    href="/history"
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-100 transition"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-sm font-semibold text-gray-900 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-gray-500 truncate">{item.subtitle}</div>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
                        BADGE_COLORS[item.verdict]
                      }`}
                    >
                      {item.verdict}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
