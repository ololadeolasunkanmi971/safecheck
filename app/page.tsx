"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getAllergies,
  getHistory,
  mergeAllergyLists,
  mergeHistoryLists,
  SAFECHECK_DATA_EVENT,
  syncWithDatabase,
} from "@/lib/storage";
import type { Flag, HistoryEntry } from "@/lib/types";

const BADGE_COLORS: Record<Flag, string> = {
  ok: "bg-[#DDF3E5] text-[#106B37]",
  warn: "bg-[#FBEBC8] text-[#B7791F]",
  bad: "bg-[#F9DAD7] text-[#C2372F]",
};

function CenterPhoneScreen({ allergiesCount }: { allergiesCount: number }) {
  return (
    <div className="w-full h-full bg-[#FAFBF9] flex flex-col justify-between p-3.5 text-left select-none">
      {/* Status bar & top bar */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-medium text-gray-700 px-1">
          <span>09:00</span>
          <div className="w-16 h-3.5 bg-gray-900 rounded-full mx-auto" />
          <span>100%</span>
        </div>

        <div className="flex items-center justify-between px-1 pt-0.5">
          <span className="text-gray-400 text-xs">&larr;</span>
          <span className="text-xs font-semibold text-gray-800">Safecheck Scanner</span>
          <div className="w-6 h-6 rounded-full bg-[#E2F3E9] text-[#106B37] flex items-center justify-center text-[10px] font-medium">
            ✓
          </div>
        </div>

        {/* Date / Status Pill */}
        <div className="bg-white border border-gray-200/80 rounded-xl px-3 py-1.5 flex items-center justify-between shadow-2xs">
          <span className="text-[10px] font-semibold text-gray-600">Live NAFDAC Greenbook</span>
          <span className="w-2 h-2 rounded-full bg-[#19A452]" />
        </div>

        {/* Main Green Dashboard Card (matches reference 1769 kcal ring card) */}
        <div className="bg-gradient-to-br from-[#23A959] to-[#106B37] rounded-2xl p-3.5 text-white shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-center">
              <div className="text-xs font-semibold">9,200+</div>
              <div className="text-[9px] text-emerald-100">NAFDAC</div>
            </div>

            {/* Central Circular Gauge */}
            <div className="w-20 h-20 rounded-full border-4 border-[#F4A12E] bg-white/10 flex flex-col items-center justify-center shadow-inner">
              <span className="text-sm font-medium tracking-tight leading-none">VERIFIED</span>
              <span className="text-[8px] text-emerald-100 mt-0.5">A4-9182</span>
            </div>

            <div className="text-center">
              <div className="text-xs font-semibold">{allergiesCount}</div>
              <div className="text-[9px] text-emerald-100">Allergens</div>
            </div>
          </div>

          {/* 3 mini progress bars */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div>
              <div className="text-[9px] font-semibold text-emerald-50">Registry</div>
              <div className="h-1 bg-white/25 rounded-full overflow-hidden my-1">
                <div className="h-full w-full bg-white rounded-full" />
              </div>
              <div className="text-[8px] text-emerald-100">Active</div>
            </div>
            <div>
              <div className="text-[9px] font-semibold text-emerald-50">Expiry</div>
              <div className="h-1 bg-white/25 rounded-full overflow-hidden my-1">
                <div className="h-full w-4/5 bg-[#F4A12E] rounded-full" />
              </div>
              <div className="text-[8px] text-emerald-100">03/2028</div>
            </div>
            <div>
              <div className="text-[9px] font-semibold text-emerald-50">Allergy</div>
              <div className="h-1 bg-white/25 rounded-full overflow-hidden my-1">
                <div className="h-full w-full bg-white rounded-full" />
              </div>
              <div className="text-[8px] text-emerald-100">0 Flags</div>
            </div>
          </div>
        </div>

        {/* 2x2 Quick Action Tiles inside Phone */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div className="bg-[#E5F5EC] rounded-2xl p-2.5 flex flex-col items-center text-center relative">
            <div className="w-9 h-9 rounded-full bg-[#19A452] text-white flex items-center justify-center text-xs font-medium shadow-xs">
              Rx
            </div>
            <span className="text-[9px] font-medium text-gray-800 mt-1.5">Drug Reg</span>
            <span className="text-[8px] bg-[#F4A12E] text-white font-medium px-1.5 py-0.2 rounded-full mt-1">
              OK
            </span>
          </div>

          <div className="bg-[#E5F5EC] rounded-2xl p-2.5 flex flex-col items-center text-center relative">
            <div className="w-9 h-9 rounded-full bg-[#106B37] text-white flex items-center justify-center text-xs font-medium shadow-xs">
              🥗
            </div>
            <span className="text-[9px] font-medium text-gray-800 mt-1.5">Food Label</span>
            <span className="text-[8px] bg-[#F4A12E] text-white font-medium px-1.5 py-0.2 rounded-full mt-1">
              SAFE
            </span>
          </div>

          <div className="bg-[#E5F5EC] rounded-2xl p-2.5 flex flex-col items-center text-center">
            <div className="w-8 h-8 rounded-full bg-white text-[#106B37] flex items-center justify-center text-xs font-medium shadow-xs">
              🧴
            </div>
            <span className="text-[9px] font-medium text-gray-800 mt-1">Cosmetics</span>
          </div>

          <div className="bg-[#E5F5EC] rounded-2xl p-2.5 flex flex-col items-center justify-center text-center">
            <div className="w-8 h-8 rounded-full bg-[#19A452] text-white flex items-center justify-center text-base font-medium shadow-xs">
              +
            </div>
            <span className="text-[9px] font-medium text-gray-800 mt-1">New Scan</span>
          </div>
        </div>
      </div>

      {/* Phone Bottom Bar */}
      <div className="bg-white rounded-xl border border-gray-100 py-1.5 px-3 flex items-center justify-around text-gray-400 text-[10px]">
        <span className="text-[#106B37] font-medium">⌂</span>
        <span>☆</span>
        <span className="w-5 h-5 rounded-md bg-[#19A452] text-white flex items-center justify-center text-[9px]">
          ✓
        </span>
        <span>☺</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [recent, setRecent] = useState<HistoryEntry[]>([]);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setAllergies(getAllergies());
      setRecent(getHistory().slice(0, 4));
    };
    refresh();
    syncWithDatabase().then((u) => {
      if (u) {
        setAllergies((prev) =>
          mergeAllergyLists(getAllergies(), mergeAllergyLists(prev, u.allergies))
        );
        setRecent((prev) =>
          mergeHistoryLists([...prev, ...getHistory()], u.history).slice(0, 4)
        );
      }
    });
    window.addEventListener(SAFECHECK_DATA_EVENT, refresh);
    return () => window.removeEventListener(SAFECHECK_DATA_EVENT, refresh);
  }, []);

  return (
    <div className="-mt-6 md:-mt-8 space-y-0">
      {/* =====================================================================
          1. HERO SECTION (Warm sage-cream background + 3 tilted phones + ribbon)
         ===================================================================== */}
      <section className="relative -mx-4 sm:-mx-6 lg:-mx-8 bg-[#EEF0EB] pt-8 sm:pt-12 lg:pt-14 rounded-b-3xl overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#106B37] bg-[#DDF3E5] px-3.5 py-1 rounded-full mb-4">
            <span className="w-2 h-2 rounded-full bg-[#106B37] animate-pulse" />
            Live NAFDAC Greenbook • OpenFoodFacts • Gemma 4 Vision
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-[#106B37] leading-[1.12]">
            All-in-one Product Safety App
          </h1>

          <p className="mt-4 text-sm sm:text-base text-gray-600 max-w-xl mx-auto leading-relaxed">
            Verify NAFDAC registration numbers, spot expired medicines or foods, and screen ingredient labels against your personal allergies in seconds.
          </p>

          {/* Dark App-Store-Inspired Action Buttons */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/scan"
              className="flex items-center gap-3 bg-[#111827] hover:bg-black text-white px-5 py-2.5 rounded-xl shadow-md transition group"
            >
              <div className="w-7 h-7 rounded-lg bg-[#19A452]/20 text-[#26C666] flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7V5a1 1 0 011-1h2M20 7V5a1 1 0 00-1-1h-2M4 17v2a1 1 0 001 1h2M20 17v2a1 1 0 01-1 1h-2M9 12h6" />
                </svg>
              </div>
              <div className="text-left">
                <span className="block text-[9px] uppercase tracking-wider text-gray-300 leading-none">
                  INSTANT VERIFICATION
                </span>
                <span className="block text-sm font-medium leading-tight mt-0.5">
                  NAFDAC &amp; Photo Scan
                </span>
              </div>
            </Link>

            <Link
              href="/ingredients"
              className="flex items-center gap-3 bg-[#111827] hover:bg-black text-white px-5 py-2.5 rounded-xl shadow-md transition group"
            >
              <div className="w-7 h-7 rounded-lg bg-[#F4A12E]/20 text-[#F4A12E] flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                </svg>
              </div>
              <div className="text-left">
                <span className="block text-[9px] uppercase tracking-wider text-gray-300 leading-none">
                  LABEL &amp; ALLERGEN CHECK
                </span>
                <span className="block text-sm font-medium leading-tight mt-0.5">
                  Ingredient Scanner
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Three Tilted Phones Composition with Warm Orange Half-Circle Backdrop */}
        <div className="relative max-w-4xl mx-auto mt-10 sm:mt-12 px-4 pt-4">
          {/* Warm Orange Semi-Circle Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-0 w-[340px] sm:w-[560px] md:w-[680px] h-[180px] sm:h-[260px] bg-gradient-to-t from-[#F29A2E] to-[#F7B34B] rounded-t-full opacity-95"
          />

          <div className="relative z-10 flex items-end justify-center">
            {/* Left Tilted Phone — Ingredient Breakdown */}
            <Link
              href="/ingredients"
              className="hidden sm:block w-52 md:w-60 h-80 md:h-96 bg-white rounded-t-[34px] border-[7px] border-b-0 border-[#1A1D1F] shadow-xl -rotate-12 translate-x-7 translate-y-6 overflow-hidden hover:-translate-y-1 transition-transform duration-300"
            >
              <div className="p-3.5 bg-white h-full flex flex-col justify-between text-left">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-gray-400 font-medium mb-2">
                    <span>&larr;</span>
                    <span className="text-gray-700">Label Details</span>
                    <span>⋮</span>
                  </div>
                  {/* Circular Food/Product Graphic */}
                  <div className="w-28 h-28 mx-auto my-2 rounded-full bg-[#F5F7F5] border-4 border-white shadow-md flex flex-col items-center justify-center text-center p-2">
                    <span className="text-2xl">🥣</span>
                    <span className="text-[10px] font-semibold text-gray-800 mt-1">
                      Ingredient OCR
                    </span>
                    <span className="text-[8px] text-[#106B37] font-medium">Gemma 4 Vision</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center bg-gray-50 p-2 rounded-xl border border-gray-100">
                  <div>
                    <div className="text-[9px] text-gray-400">Safe</div>
                    <div className="text-xs font-semibold text-[#106B37]">12</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-gray-400">Caution</div>
                    <div className="text-xs font-semibold text-[#B7791F]">1</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-gray-400">Allergen</div>
                    <div className="text-xs font-semibold text-[#C2372F]">0</div>
                  </div>
                </div>
              </div>
            </Link>

            {/* Center Straight Phone — Main Safecheck Dashboard */}
            <Link
              href="/scan"
              className="relative z-20 w-64 sm:w-64 md:w-72 h-[390px] sm:h-[420px] bg-white rounded-t-[38px] border-[8px] border-b-0 border-[#1A1D1F] shadow-2xl overflow-hidden hover:-translate-y-1 transition-transform duration-300"
            >
              <CenterPhoneScreen allergiesCount={allergies.length} />
            </Link>

            {/* Right Tilted Phone — Expiry & History Calendar */}
            <Link
              href="/history"
              className="hidden sm:block w-52 md:w-60 h-80 md:h-96 bg-white rounded-t-[34px] border-[7px] border-b-0 border-[#1A1D1F] shadow-xl rotate-12 -translate-x-7 translate-y-6 overflow-hidden hover:-translate-y-1 transition-transform duration-300"
            >
              <div className="h-full bg-white flex flex-col justify-between text-left">
                <div className="bg-[#19A452] text-white p-3.5">
                  <div className="flex items-center justify-between text-[10px] opacity-80">
                    <span>9:41</span>
                    <span>LTE</span>
                  </div>
                  <div className="text-xs font-semibold text-center mt-2">
                    Expiry &amp; License Guard
                  </div>
                </div>

                <div className="p-3.5 space-y-3 flex-1">
                  {/* Mini Calendar Strip */}
                  <div className="grid grid-cols-5 gap-1 text-center text-[8px] font-medium text-gray-500">
                    <div className="py-1 rounded bg-gray-50">2025</div>
                    <div className="py-1 rounded bg-gray-50">2026</div>
                    <div className="py-1.5 rounded-lg bg-[#F29A2E] text-white shadow-xs">
                      2027
                    </div>
                    <div className="py-1 rounded bg-gray-50">2028</div>
                    <div className="py-1 rounded bg-gray-50">2029</div>
                  </div>

                  {/* Donut Ring */}
                  <div className="w-20 h-20 mx-auto rounded-full border-[6px] border-[#19A452] border-r-[#F29A2E] flex flex-col items-center justify-center">
                    <span className="text-[9px] font-semibold text-gray-800">Valid</span>
                    <span className="text-[8px] text-gray-400">Status</span>
                  </div>

                  <div className="space-y-1 text-[9px] text-gray-600">
                    <div className="flex justify-between">
                      <span>NAFDAC License:</span>
                      <span className="font-medium text-[#106B37]">Active</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pack Expiry:</span>
                      <span className="font-medium text-gray-800">Checked</span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Full-Width Angled Dark Green Feature Ticker Ribbon */}
        <div className="relative z-30 bg-[#0D6832] text-white py-4 px-4 shadow-lg border-t border-white/15">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-4 sm:gap-6 text-xs sm:text-sm md:text-base font-medium tracking-wide">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A12E]" />
              NAFDAC Verification
            </span>
            <span className="hidden sm:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A12E]" />
              Expiry Guard
            </span>
            <span className="hidden sm:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A12E]" />
              Easy OCR Scan
            </span>
            <span className="hidden sm:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A12E]" />
              Allergy Alerts
            </span>
            <span className="hidden sm:inline text-emerald-300">•</span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F4A12E]" />
              Ingredient Advice
            </span>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. WHY CHOOSE US — Benefits of Using Our App (4 Cards + Center Phone)
         ===================================================================== */}
      <section className="py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-block bg-[#106B37] text-white text-[11px] font-medium uppercase tracking-widest px-4 py-1.5 rounded-full">
            WHY CHOOSE US
          </span>
          <h2 className="text-2xl sm:text-4xl font-semibold text-gray-900 tracking-tight">
            Benefits of Using Safecheck
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
            Discover how Safecheck protects your household from counterfeit drugs, expired goods, and hidden food allergens with real-time official regulatory data.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left 2 Benefit Cards */}
          <div className="lg:col-span-4 space-y-6">
            <Link
              href="/ingredients"
              className="block bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:border-[#106B37]/40 hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center mb-4 group-hover:scale-105 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2m-6 9l2 2 4-4" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#106B37]">
                Ingredient &amp; Allergy Advice
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
                Instant ingredient breakdown, additive warnings, and automatic cross-checking against your saved personal allergy profile.
              </p>
            </Link>

            <Link
              href="/scan"
              className="block bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:border-[#106B37]/40 hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center mb-4 group-hover:scale-105 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7V5a1 1 0 011-1h2M20 7V5a1 1 0 00-1-1h-2M4 17v2a1 1 0 001 1h2M20 17v2a1 1 0 01-1 1h-2M9 12h6" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#106B37]">
                Easy Photo &amp; Label Monitoring
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
                Snap a package photo with Gemma 4 Vision or type a NAFDAC number to extract registration and expiry details effortlessly.
              </p>
            </Link>
          </div>

          {/* Center Vertical Phone Mockup */}
          <div className="lg:col-span-4 flex justify-center py-2">
            <div className="w-64 sm:w-68 h-[460px] bg-white rounded-[40px] border-[8px] border-[#1A1D1F] shadow-xl overflow-hidden">
              <CenterPhoneScreen allergiesCount={allergies.length} />
            </div>
          </div>

          {/* Right 2 Benefit Cards */}
          <div className="lg:col-span-4 space-y-6">
            <Link
              href="/scan"
              className="block bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:border-[#106B37]/40 hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center mb-4 group-hover:scale-105 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#106B37]">
                9,200+ Official NAFDAC Dossiers
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
                Direct real-time connection to the official NAFDAC Greenbook registry, complete with active ingredients, dosage strength, and SmPC PDFs.
              </p>
            </Link>

            <Link
              href="/profile"
              className="block bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:border-[#106B37]/40 hover:shadow-md transition group"
            >
              <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center mb-4 group-hover:scale-105 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 group-hover:text-[#106B37]">
                Verified Safety Standards
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
                Combines NAFDAC Greenbook, OpenFoodFacts, and OpenFDA records with clear consumer notices and one-click official reporting links.
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. HOW IT WORKS — Your Path to a Safer Purchase (4 Alternating Steps)
         ===================================================================== */}
      <section className="relative -mx-4 sm:-mx-6 lg:-mx-8 bg-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8 rounded-3xl shadow-2xs">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-block bg-[#106B37] text-white text-[11px] font-medium uppercase tracking-widest px-4 py-1.5 rounded-full">
              HOW IT WORKS
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold text-gray-900 tracking-tight">
              Your Path to a Safer Purchase
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
              Embark on a safer shopping routine. With our easy-to-follow steps, you can set your allergy profile, scan products in seconds, and verify regulatory records before buying.
            </p>
          </div>

          <div className="mt-14 space-y-14">
            {/* STEP 1 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                  01
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  1. Set Your Allergy Profile
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Define clear personal allergy rules on your device. Whether it&apos;s peanuts, lactose, gluten, sulfites, or specific drug compounds, Safecheck remembers them automatically.
                </p>
                <ul className="space-y-2 pt-1 text-xs sm:text-sm text-gray-700">
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Add common or custom food &amp; medicine allergens</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Saved locally for instant screening on every check</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Currently tracking {allergies.length} saved allergen(s)</span>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-6">
                <div className="bg-[#F5F6F3] rounded-3xl p-6 border border-gray-200/70 flex flex-col sm:flex-row items-center gap-5">
                  {/* Circular Target Widget matching reference image */}
                  <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 w-44 shrink-0 text-center">
                    <span className="text-[10px] font-medium text-gray-400 uppercase">Guard</span>
                    <div className="w-24 h-24 mx-auto my-2 rounded-full border-[6px] border-[#F29A2E] flex flex-col items-center justify-center">
                      <span className="text-[10px] text-gray-400">Active</span>
                      <span className="text-base font-medium text-gray-900">
                        {allergies.length} Rules
                      </span>
                    </div>
                    <div className="text-[10px] text-gray-500 flex justify-between pt-1 border-t border-gray-100">
                      <span>Auto-Check:</span>
                      <span className="font-medium text-[#106B37]">ON</span>
                    </div>
                  </div>

                  {/* Allergy Tags & Quick Link */}
                  <div className="flex-1 space-y-3 text-left">
                    <div className="text-xs font-medium uppercase tracking-wider text-gray-400">
                      Your Active Allergens
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {allergies.length > 0 ? (
                        allergies.map((a) => (
                          <span
                            key={a}
                            className="text-xs bg-[#E2F3E9] text-[#106B37] font-medium px-3 py-1 rounded-full"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <>
                          <span className="text-xs bg-white border border-gray-200 text-gray-600 font-semibold px-3 py-1 rounded-full">
                            Peanuts
                          </span>
                          <span className="text-xs bg-white border border-gray-200 text-gray-600 font-semibold px-3 py-1 rounded-full">
                            Lactose
                          </span>
                          <span className="text-xs bg-white border border-gray-200 text-gray-600 font-semibold px-3 py-1 rounded-full">
                            Penicillin
                          </span>
                        </>
                      )}
                    </div>
                    <Link
                      href="/profile"
                      className="inline-block text-xs font-medium text-[#106B37] hover:underline pt-1"
                    >
                      Customize Allergy Profile &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 2 (Reversed on desktop) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 order-2 md:order-1">
                <div className="bg-[#F5F6F3] rounded-3xl p-6 border border-gray-200/70 flex items-center justify-between gap-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-[#106B37] bg-[#DDF3E5] px-2.5 py-1 rounded-full">
                      NAFDAC Greenbook Live
                    </span>
                    <h4 className="text-base font-semibold text-gray-900">
                      Coartem / Paracetamol / Augmentin
                    </h4>
                    <p className="text-xs text-gray-500">
                      Instant lookup across 9,200+ official NAFDAC drug dossiers &amp; OpenFoodFacts products.
                    </p>
                    <Link
                      href="/scan"
                      className="inline-block text-xs font-medium text-[#106B37] hover:underline pt-1"
                    >
                      Open NAFDAC Directory &rarr;
                    </Link>
                  </div>
                  <div className="w-24 h-24 rounded-2xl bg-white border border-gray-200 shadow-xs flex flex-col items-center justify-center shrink-0 p-2 text-center">
                    <span className="text-2xl">💊</span>
                    <span className="text-[10px] font-mono font-medium text-[#106B37] mt-1">
                      A4-9182
                    </span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-6 order-1 md:order-2 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                  02
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  2. Search or Scan Any Product Pack
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Enter a NAFDAC registration number, search by brand or active ingredient, or snap a photo of the packaging using Gemma 4 Vision.
                </p>
                <ul className="space-y-2 pt-1 text-xs sm:text-sm text-gray-700">
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Reads NAFDAC numbers &amp; expiry dates from photos</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Matches against official applicant &amp; strength records</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* STEP 3 */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                  03
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  3. Screen Ingredients &amp; Additives
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Fetch official registered compositions or scan back-of-pack ingredient labels to highlight high-risk allergens and additives immediately.
                </p>
                <ul className="space-y-2 pt-1 text-xs sm:text-sm text-gray-700">
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Color-coded Safe, Caution, and Allergen flags</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Works with drugs, packaged foods, beverages &amp; cosmetics</span>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-6">
                <div className="bg-[#F5F6F3] rounded-3xl p-6 border border-gray-200/70 flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-900">
                        Back-of-Pack OCR
                      </span>
                      <span className="text-[10px] bg-[#DDF3E5] text-[#106B37] font-medium px-2 py-0.5 rounded-full">
                        0 Allergens
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[11px] bg-white border border-gray-200 px-2.5 py-1 rounded-lg font-medium text-gray-700">
                        ✓ Ascorbic Acid
                      </span>
                      <span className="text-[11px] bg-white border border-gray-200 px-2.5 py-1 rounded-lg font-medium text-gray-700">
                        ✓ Citric Acid
                      </span>
                      <span className="text-[11px] bg-[#FBEBC8] text-[#B7791F] px-2.5 py-1 rounded-lg font-medium">
                        ! Tartrazine (E102)
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/ingredients"
                    className="px-4 py-2.5 rounded-xl bg-[#106B37] text-white text-xs font-medium shrink-0 hover:bg-[#0B5129] transition"
                  >
                    Scan Label
                  </Link>
                </div>
              </div>
            </div>

            {/* STEP 4 (Reversed on desktop) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-6 order-2 md:order-1">
                <div className="bg-[#F5F6F3] rounded-3xl p-6 border border-gray-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                      Recent Device Verifications
                    </span>
                    <Link
                      href="/history"
                      className="text-xs font-medium text-[#106B37] hover:underline"
                    >
                      View Full History &rarr;
                    </Link>
                  </div>

                  {recent.length === 0 ? (
                    <div className="bg-white rounded-2xl p-4 border border-gray-100 text-xs text-gray-500 flex items-center justify-between">
                      <span>No checks recorded yet on this device.</span>
                      <Link href="/scan" className="font-medium text-[#106B37] hover:underline">
                        Run first check &rarr;
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recent.slice(0, 2).map((item) => (
                        <Link
                          key={item.id}
                          href="/history"
                          className="flex items-center justify-between p-3 rounded-xl bg-white border border-gray-100 hover:border-[#106B37]/40 transition"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="text-xs font-medium text-gray-900 truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">
                              {item.subtitle}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-medium uppercase px-2.5 py-0.5 rounded-full shrink-0 ${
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

              <div className="md:col-span-6 order-1 md:order-2 space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#106B37] text-white flex items-center justify-center font-semibold text-sm shadow-sm">
                  04
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  4. Buy with Confidence or Report Fakes
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Review your clear traffic-light verdict (`OK`, `WARN`, or `BAD`), keep a local audit trail of every scan, and report suspicious products directly to NAFDAC.
                </p>
                <ul className="space-y-2 pt-1 text-xs sm:text-sm text-gray-700">
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Automatic scan &amp; ingredient history log</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#106B37]" />
                    <span>Direct link to NAFDAC Substandard/Falsified reporting</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. CONNECTED REGISTRIES — Sync with Official Databases & Devices
         ===================================================================== */}
      <section className="py-14 sm:py-16 text-center">
        <div className="max-w-4xl mx-auto space-y-3">
          <span className="inline-block bg-[#106B37] text-white text-[10px] font-medium uppercase tracking-widest px-3.5 py-1 rounded-full">
            OFFICIAL DATA SOURCES
          </span>
          <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900">
            Connected to Official Regulatory Databases
          </h2>

          <div className="pt-6 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {[
              { name: "NAFDAC Greenbook", badge: "NG" },
              { name: "SON MANCAP", badge: "SON" },
              { name: "OpenFoodFacts", badge: "OFF" },
              { name: "OpenFDA Drug API", badge: "FDA" },
              { name: "Gemma 4 Vision OCR", badge: "AI" },
            ].map((src) => (
              <div
                key={src.name}
                className="bg-white border border-gray-200/80 shadow-xs rounded-2xl px-5 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-gray-800"
              >
                <span className="w-6 h-6 rounded-lg bg-[#E2F3E9] text-[#106B37] flex items-center justify-center text-[10px] font-medium">
                  {src.badge}
                </span>
                <span>{src.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          5. FULL-WIDTH DARK GREEN CTA BANNER (Matches "Start Your Healthy Journey Today")
         ===================================================================== */}
      <section className="relative -mx-4 sm:-mx-6 lg:-mx-8 bg-[#0D6832] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 rounded-3xl overflow-hidden">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block bg-white/15 text-emerald-100 text-[10px] font-medium uppercase tracking-widest px-3.5 py-1 rounded-full">
              FIRST-LINE CONSUMER SCREENING
            </span>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
              Start Your Safe Shopping Journey Today
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl leading-relaxed">
              Remember: counterfeiters can copy a registration number onto a fake box. Use Safecheck for instant first-line screening and always confirm suspicious packages with official NAFDAC &amp; SON portals.
            </p>

            {/* Two White Cards inside Green CTA matching reference iOS/Android QR cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-xl">
              <Link
                href="/scan"
                className="bg-white text-gray-900 rounded-2xl p-4 shadow-md hover:shadow-lg transition flex items-center justify-between gap-3 group"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    For Medicines &amp; Packs
                  </span>
                  <div className="text-sm font-semibold text-[#106B37] group-hover:underline">
                    Product &amp; Expiry Scan &rarr;
                  </div>
                  <div className="text-[11px] text-gray-500">
                    9,200+ NAFDAC Records
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#E2F3E9] text-[#106B37] flex items-center justify-center shrink-0 font-mono text-xs font-medium">
                  NRN
                </div>
              </Link>

              <Link
                href="/ingredients"
                className="bg-white text-gray-900 rounded-2xl p-4 shadow-md hover:shadow-lg transition flex items-center justify-between gap-3 group"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                    For Food &amp; Cosmetics
                  </span>
                  <div className="text-sm font-semibold text-[#106B37] group-hover:underline">
                    Ingredient &amp; Allergy OCR &rarr;
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Personal Allergy Guard
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-[#FBEBC8] text-[#B7791F] flex items-center justify-center shrink-0 font-mono text-xs font-medium">
                  OCR
                </div>
              </Link>
            </div>
          </div>

          {/* Right Phone + Watch Visual Composition */}
          <div className="lg:col-span-5 flex items-center justify-center relative">
            <div className="relative flex items-end">
              {/* Smart Badge Mini Device (Watch counterpart) */}
              <div className="hidden sm:flex flex-col items-center justify-center w-28 h-32 rounded-3xl bg-[#1A1D1F] border-4 border-gray-700 text-white p-3 shadow-2xl -mr-6 z-20 mb-4">
                <span className="text-[9px] text-emerald-300 font-medium uppercase">
                  Alert Guard
                </span>
                <div className="w-12 h-12 rounded-full border-4 border-[#23A959] flex items-center justify-center text-xs font-medium my-1">
                  SAFE
                </div>
                <span className="text-[9px] text-gray-300">0 Allergens</span>
              </div>

              {/* Phone Preview */}
              <div className="w-56 sm:w-60 h-80 bg-white text-gray-900 rounded-[34px] border-[7px] border-[#1A1D1F] shadow-2xl overflow-hidden">
                <CenterPhoneScreen allergiesCount={allergies.length} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          6. INSIGHTS & INSPIRATIONS (2 Educational Safety Cards)
         ===================================================================== */}
      <section className="py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-block bg-[#106B37] text-white text-[10px] font-medium uppercase tracking-widest px-3.5 py-1 rounded-full">
            CONSUMER GUIDES
          </span>
          <h2 className="text-2xl sm:text-4xl font-semibold text-gray-900 tracking-tight">
            Insights &amp; Safety Guides
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Article 1 */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="h-48 bg-gradient-to-br from-[#DDF3E5] via-[#E5F5EC] to-[#F5F6F3] p-6 flex items-center justify-between">
                <div className="space-y-1.5 max-w-xs">
                  <span className="text-[10px] font-medium uppercase tracking-wider bg-[#106B37] text-white px-2.5 py-1 rounded-full">
                    Counterfeit Prevention
                  </span>
                  <div className="text-base font-semibold text-gray-900 pt-1">
                    How to Verify NAFDAC Registration Numbers &amp; Packaging Seals
                  </div>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-white shadow-sm flex items-center justify-center text-3xl">
                  🛡️
                </div>
              </div>

              <div className="p-6 space-y-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  Spotting Cloned Registration Numbers Before You Buy
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  A printed NAFDAC number is only valid when the product name, dosage strength, and marketing authorization holder match the official NAFDAC Greenbook dossier.
                </p>
              </div>
            </div>

            <div className="px-6 pb-5 pt-2 flex items-center justify-between text-xs text-gray-400 border-t border-gray-50">
              <span>5 min read • Regulatory Guide</span>
              <Link href="/scan" className="font-medium text-[#106B37] hover:underline">
                Try Live Lookup &rarr;
              </Link>
            </div>
          </div>

          {/* Article 2 */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="h-48 bg-gradient-to-br from-[#FBEBC8] via-[#FDF4E1] to-[#F5F6F3] p-6 flex items-center justify-between">
                <div className="space-y-1.5 max-w-xs">
                  <span className="text-[10px] font-medium uppercase tracking-wider bg-[#B7791F] text-white px-2.5 py-1 rounded-full">
                    Allergy Protection
                  </span>
                  <div className="text-base font-semibold text-gray-900 pt-1">
                    Hidden Names for Common Food &amp; Excipient Allergens
                  </div>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-white shadow-sm flex items-center justify-center text-3xl">
                  🔬
                </div>
              </div>

              <div className="p-6 space-y-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  Understanding E-Numbers, Wheys, and Drug Excipients
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Learn how casein, lactose monohydrate, arachis oil (peanut), and synthetic azo dyes appear on Nigerian food and medicine labels—and how Safecheck flags them.
                </p>
              </div>
            </div>

            <div className="px-6 pb-5 pt-2 flex items-center justify-between text-xs text-gray-400 border-t border-gray-50">
              <span>4 min read • Nutrition &amp; Allergy</span>
              <Link href="/ingredients" className="font-medium text-[#106B37] hover:underline">
                Scan a Label &rarr;
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. CONTACT US & OFFICIAL PORTALS (Matches bottom Contact Us section)
         ===================================================================== */}
      <section className="pb-10">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <span className="inline-block bg-[#106B37] text-white text-[10px] font-medium uppercase tracking-widest px-3.5 py-1 rounded-full">
            OFFICIAL REPORTING &amp; HELP
          </span>
          <h2 className="text-2xl sm:text-4xl font-semibold text-gray-900 tracking-tight">
            Contact &amp; Official Portals
          </h2>
        </div>

        <div className="bg-white rounded-3xl border border-gray-200/80 p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Green & White Official Cards matching reference */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="bg-[#106B37] text-white rounded-2xl p-5 space-y-3 shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-200">
                Official Regulatory Portals
              </div>
              <a
                href="https://greenbook.nafdac.gov.ng/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-white/10 hover:bg-white/20 transition px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium"
              >
                <span>greenbook.nafdac.gov.ng</span>
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H8M17 7V16" />
                </svg>
              </a>
              <a
                href="https://son.gov.ng/mancapservice/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-white/10 hover:bg-white/20 transition px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium"
              >
                <span>son.gov.ng/mancapservice</span>
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H8M17 7V16" />
                </svg>
              </a>
            </div>

            <div className="bg-[#F5F6F3] rounded-2xl p-5 border border-gray-200/70 space-y-3">
              <div className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Report Suspicious or Fake Products
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Found a product with a missing, expired, or mismatched NAFDAC number? Report directly to NAFDAC&apos;s Substandard and Falsified (SF) portal.
              </p>
              <a
                href="https://greenbook.nafdac.gov.ng/report/sf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#106B37] text-white text-xs font-medium hover:bg-[#0B5129] transition"
              >
                <span>Open Official NAFDAC SF Report Portal</span>
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H8M17 7V16" />
                </svg>
              </a>
            </div>
          </div>

          {/* Right Column: Quick Product Feedback / Inquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setReportSubmitted(true);
              }}
              className="h-full flex flex-col justify-between space-y-4 bg-[#FAFBF9] rounded-2xl p-5 sm:p-6 border border-gray-100"
            >
              <div className="space-y-4">
                <div className="text-sm font-semibold text-gray-900">
                  Flag a Product or Send Feedback
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    required
                    placeholder="Product Name (e.g. Ibucap 400mg)"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#106B37]"
                  />
                  <input
                    type="text"
                    placeholder="NAFDAC No. on Pack (e.g. A4-9182)"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#106B37]"
                  />
                </div>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe the issue, store location, or question..."
                  className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-xs sm:text-sm focus:outline-none focus:border-[#106B37]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {reportSubmitted ? (
                  <span className="text-xs font-medium text-[#106B37]">
                    ✓ Note logged! For official enforcement, please also submit on the NAFDAC SF portal.
                  </span>
                ) : (
                  <span className="text-[11px] text-gray-400">
                    First-line consumer screening note
                  </span>
                )}
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#106B37] hover:bg-[#0B5129] text-white text-xs sm:text-sm font-medium shadow-xs transition"
                >
                  Submit Note
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
