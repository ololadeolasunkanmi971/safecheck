"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PhotoPicker, { type SamplePack } from "@/components/PhotoPicker";
import VerdictCard from "@/components/VerdictCard";
import IngredientRow from "@/components/IngredientRow";
import OfficialLinks from "@/components/OfficialLinks";
import { addIngredientHistory, getAllergies, shrinkImage } from "@/lib/storage";
import type { IngredientResult } from "@/lib/types";

const INGREDIENT_SAMPLES: SamplePack[] = [
  {
    id: "peanut_snack",
    label: "1. Chin-Chin Snack (Contains Peanut)",
    title: "CRUNCHY CHIN-CHIN SNACK",
    subtitle: "Triggers Peanut Allergy (Red)",
    lines: [
      "INGREDIENTS:",
      "Wheat flour, Roasted Peanut Paste,",
      "Refined cane sugar, Iodized salt,",
      "Sodium benzoate (E211).",
    ],
    accentColor: "#C2372F",
  },
  {
    id: "dairy_drink",
    label: "2. Malt & Milk Drink",
    title: "CHOCO-MALT FOOD DRINK",
    subtitle: "Contains Milk, Soy & Gluten (Amber/Red)",
    lines: [
      "INGREDIENTS:",
      "Whole Milk Powder, Malted Barley,",
      "Soy Lecithin (E322), Cocoa Powder,",
      "Vitamins B6 & B12.",
    ],
    accentColor: "#B7791F",
  },
  {
    id: "clean_water",
    label: "3. Table Water Minerals",
    title: "EVA TABLE WATER 75cl",
    subtitle: "No Allergens or Preservatives (Green)",
    lines: [
      "COMPOSITION:",
      "Purified Water, Calcium Chloride,",
      "Magnesium Sulfate,",
      "Sodium Bicarbonate.",
    ],
    accentColor: "#1B8A4B",
  },
];

export default function IngredientsPage() {
  const [mode, setMode] = useState<"photo" | "manual">("photo");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IngredientResult | null>(null);
  const [preset, setPreset] = useState<string>("peanut_snack");
  const [manualText, setManualText] = useState(
    "Wheat flour, Roasted peanut oil, Sugar, Sodium benzoate, Salt"
  );

  useEffect(() => {
    setAllergies(getAllergies());
  }, []);

  const handlePhotoCheck = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const resized = await shrinkImage(file);
      const form = new FormData();
      form.append("image", resized, "label.jpg");
      form.append("allergies", JSON.stringify(allergies));
      form.append("preset", preset);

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
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
            Ingredient &amp; Allergy Check
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Snap the ingredient list on the back of the pack or paste ingredients to check against your allergies.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-grid grid-cols-2 bg-gray-200/80 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("photo")}
            className={`px-4 py-2 rounded-lg transition ${
              mode === "photo" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Photo Scan
          </button>
          <button
            type="button"
            onClick={() => setMode("manual")}
            className={`px-4 py-2 rounded-lg transition ${
              mode === "manual" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Paste Ingredients
          </button>
        </div>
      </div>

      {/* Active Allergy Banner */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span className="font-bold text-gray-700">Active Allergy Profile:</span>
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
            <span className="text-gray-400">No allergies set</span>
          )}
        </div>
        <Link
          href="/profile"
          className="text-xs font-semibold text-[#0E4F4A] hover:underline"
        >
          Customize Allergies &rarr;
        </Link>
      </div>

      {/* Responsive 2-Column Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          {mode === "photo" ? (
            <PhotoPicker
              label="Take or upload a photo of the ingredient list"
              helperText="Hold steady so small ingredient text is readable."
              buttonText="Check Ingredients"
              loading={loading}
              samples={INGREDIENT_SAMPLES}
              onSelectSample={(id) => setPreset(id)}
              onCheck={handlePhotoCheck}
            />
          ) : (
            <form
              onSubmit={handleManualCheck}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Type or paste comma-separated ingredients
                </label>
                <textarea
                  rows={5}
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="e.g. Wheat flour, Peanut oil, Sugar, Sodium benzoate"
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
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Detected Ingredients ({result.ingredients.length})
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {result.ingredients.map((item, idx) => (
                    <IngredientRow key={`${item.name}-${idx}`} item={item} />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 leading-relaxed">
                <strong>Safety note:</strong> AI can misread curved or tiny labels. If you have a severe allergy, always read the physical package label yourself.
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
              <h3 className="text-base font-bold text-gray-800">
                Ready to screen ingredients
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                Select a photo, try a built-in demo label on the left, or switch to Paste Ingredients to see a breakdown of allergens and additives here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
