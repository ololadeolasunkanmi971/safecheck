"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addAllergy, getAllergies, removeAllergy } from "@/lib/storage";

const COMMON_ALLERGENS = [
  "Peanut",
  "Milk",
  "Lactose",
  "Soy",
  "Egg",
  "Wheat",
  "Gluten",
  "Fish",
  "Shellfish",
  "Sesame",
  "Sulfites",
  "Aspartame",
  "MSG",
  "Tartrazine",
  "Tree Nuts",
];

export default function ProfilePage() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [input, setInput] = useState("");

  useEffect(() => {
    setAllergies(getAllergies());
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setAllergies(addAllergy(input));
    setInput("");
  };

  const handleTogglePreset = (name: string) => {
    const exists = allergies.some((a) => a.toLowerCase() === name.toLowerCase());
    if (exists) {
      setAllergies(removeAllergy(name));
    } else {
      setAllergies(addAllergy(name));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">Allergy Profile</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Saved locally in your browser and checked automatically every time you scan an ingredient label.
          </p>
        </div>
        <Link
          href="/ingredients"
          className="px-4 py-2.5 rounded-xl bg-[#0E4F4A] text-white text-xs sm:text-sm font-semibold hover:bg-[#093834] self-start sm:self-auto"
        >
          Go to Ingredient Scanner &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Add Custom Allergy or Ingredient to Avoid
            </h3>
            <form onSubmit={handleAdd} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type any ingredient (e.g. Peanut, Aspartame)"
                className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0E4F4A]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834]"
              >
                Add
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Your Active Allergies ({allergies.length})
            </h3>
            {allergies.length === 0 ? (
              <p className="text-xs sm:text-sm text-gray-500 py-2">
                No allergies added yet. Select any common allergen on the right or add your own above.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                {allergies.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-2 bg-[#F9DAD7] text-[#C2372F] text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-full"
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => setAllergies(removeAllergy(item))}
                      className="hover:opacity-75 font-bold text-base leading-none"
                      aria-label={`Remove ${item}`}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Quick-Toggle Common Allergens &amp; Additives
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Click any item below to add or remove it from your profile
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COMMON_ALLERGENS.map((item) => {
              const active = allergies.some((a) => a.toLowerCase() === item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleTogglePreset(item)}
                  className={`text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border font-medium transition text-left flex items-center justify-between ${
                    active
                      ? "bg-[#0E4F4A] text-white border-[#0E4F4A] font-semibold"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  <span>{item}</span>
                  <span>{active ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
