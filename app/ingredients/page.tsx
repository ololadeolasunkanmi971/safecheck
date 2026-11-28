"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PhotoPicker from "@/components/PhotoPicker";
import VerdictCard from "@/components/VerdictCard";
import IngredientRow from "@/components/IngredientRow";
import OfficialLinks from "@/components/OfficialLinks";
import {
  addIngredientHistory,
  getAllergies,
  SAFECHECK_DATA_EVENT,
  shrinkImage,
  syncWithDatabase,
} from "@/lib/storage";
import type { IngredientResult } from "@/lib/types";

export default function IngredientsPage() {
  const [mode, setMode] = useState<"authority" | "photo" | "manual">("authority");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngredientResult | null>(null);
  const [productQuery, setProductQuery] = useState("");
  const [manualText, setManualText] = useState("");

  useEffect(() => {
    const refresh = () => setAllergies(getAllergies());
    refresh();
    syncWithDatabase().then((u) => {
      if (u) setAllergies(u.allergies);
    });
    window.addEventListener(SAFECHECK_DATA_EVENT, refresh);
    return () => window.removeEventListener(SAFECHECK_DATA_EVENT, refresh);
  }, []);

  const handlePhotoCheck = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const resized = await shrinkImage(file);
      const form = new FormData();
      form.append("image", resized, "label.jpg");
      form.append("allergies", JSON.stringify(allergies));

      const res = await fetch("/api/ingredients", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not read the label.");
      }
      setResult(data as IngredientResult);
      addIngredientHistory(data as IngredientResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthorityLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productQuery.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("productLookup", productQuery.trim());
      form.append("allergies", JSON.stringify(allergies));

      const res = await fetch("/api/ingredients", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not find product ingredients.");
      }
      setResult(data as IngredientResult);
      addIngredientHistory(data as IngredientResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleManualCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("manualText", manualText.trim());
      form.append("allergies", JSON.stringify(allergies));

      const res = await fetch("/api/ingredients", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not check ingredients.");
      }
      setResult(data as IngredientResult);
      addIngredientHistory(data as IngredientResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1B8A4B] bg-[#DDF3E5] px-2.5 py-1 rounded-full mb-1.5">
            <span className="w-2 h-2 rounded-full bg-[#1B8A4B] animate-pulse" />
            Live NAFDAC Greenbook &amp; OpenFoodFacts Composition Check
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
            Ingredient &amp; Allergy Check
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Fetch official active ingredients from NAFDAC Greenbook / OpenFoodFacts, scan a photo with OCR, or paste ingredients.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-grid grid-cols-3 bg-gray-200/80 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("authority")}
            className={`px-3 py-2 rounded-lg transition ${
              mode === "authority" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Official Lookup
          </button>
          <button
            type="button"
            onClick={() => setMode("photo")}
            className={`px-3 py-2 rounded-lg transition ${
              mode === "photo" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Gemma 4 Photo
          </button>
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`px-3 py-2 rounded-lg transition ${
              mode === "manual" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Paste List
          </button>
        </div>
      </div>

      {/* Active Allergy Banner */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="font-medium text-gray-700">Active Allergy Profile:</span>
          {allergies.length ? (
            allergies.map((a) => (
              <span
                key={a}
                className="bg-[#F9DAD7] text-[#C2372F] font-semibold px-3 py-0.5 rounded-full text-xs"
              >
                {a}
              </span>
            ))
          ) : (
            <span className="text-gray-400">
              No allergies saved yet (add yours in Allergy Profile)
            </span>
          )}
        </div>
        <Link
          href="/profile"
          className="text-xs font-semibold text-[#0E4F4A] hover:underline"
        >
          Customize Allergies &rarr;
        </Link>
      </div>

      {/* Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          {mode === "authority" ? (
            <form
              onSubmit={handleAuthorityLookup}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Fetch Official Ingredients from NAFDAC Greenbook or OpenFoodFacts
                </label>
                <input
                  type="text"
                  required
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Enter product name or NAFDAC No. (e.g. Ibucap, Milo, Indomie, B4-4561)"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0E4F4A]"
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Pulls the registered composition directly from NAFDAC Greenbook (for drugs) or OpenFoodFacts (for food &amp; drinks) and screens every ingredient against your allergies.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834] disabled:opacity-50"
              >
                {loading
                  ? "Fetching Official Composition..."
                  : "Fetch & Check Official Ingredients"}
              </button>
            </form>
          ) : mode === "photo" ? (
            <PhotoPicker
              label="Take or upload a photo of the ingredient list"
              helperText="Gemma 4 Vision reads the ingredient label image and screens every ingredient against your allergies."
              buttonText="Read with Gemma 4 & Check"
              loading={loading}
              onCheck={handlePhotoCheck}
            />
          ) : (
            <form
              onSubmit={handleManualCheck}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Type or paste comma-separated ingredients from a label
                </label>
                <textarea
                  rows={5}
                  required
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="Paste ingredient list here..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:outline-none focus:border-[#0E4F4A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834] disabled:opacity-50"
              >
                {loading ? "Checking..." : "Check Ingredients"}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-6 space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-[#F9DAD7] text-[#C2372F] text-sm font-medium">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-5">
              <VerdictCard
                verdict={result.verdict}
                title={result.title}
                message={result.message}
              />

              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-medium uppercase tracking-wider text-gray-500">
                  Screened Ingredients ({result.ingredients.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.ingredients.map((item, idx) => (
                    <IngredientRow key={`${item.name}-${idx}`} item={item} />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
                <strong>Safety note:</strong> Always inspect the physical package label yourself if you have a life-threatening allergy.
              </div>

              <OfficialLinks />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 mx-auto flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
                </svg>
              </div>
              <h3 className="text-base font-medium text-gray-800">
                Official Composition &amp; Label Screening
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                Look up any product&apos;s official ingredients from NAFDAC Greenbook or OpenFoodFacts, scan a physical label photo with OCR, or paste an ingredient list.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
