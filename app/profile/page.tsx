"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  addAllergy,
  getAllergies,
  getCachedUser,
  mergeAllergyLists,
  removeAllergy,
  SAFECHECK_DATA_EVENT,
  syncWithDatabase,
  type AuthUser,
} from "@/lib/storage";

type AllergenCategory = {
  id: string;
  title: string;
  shortTitle: string;
  badge: string;
  description: string;
  items: string[];
};

const ALLERGEN_CATEGORIES: AllergenCategory[] = [
  {
    id: "drugs",
    title: "Drugs & Pharmaceuticals",
    shortTitle: "Drugs",
    badge: "Rx",
    description:
      "Antibiotics, analgesics, anesthetics, and pharmaceutical excipients commonly found in NAFDAC-registered medications.",
    items: [
      "Penicillin / Amoxicillin",
      "Sulfonamides (Sulfa Drugs)",
      "NSAIDs (Ibuprofen / Aspirin)",
      "Cephalosporins (Cefuroxime)",
      "Fluoroquinolones (Ciprofloxacin)",
      "Tetracyclines (Doxycycline)",
      "Macrolides (Azithromycin)",
      "Codeine / Opioids",
      "Lidocaine (Local Anesthetics)",
      "Lactose Monohydrate (Excipient)",
    ],
  },
  {
    id: "devices",
    title: "Medical Devices & Surgical",
    shortTitle: "Medical Devices",
    badge: "MD",
    description:
      "Surgical gloves, wound dressings, implants, antiseptics, and diagnostic contrast sensitizers.",
    items: [
      "Natural Rubber Latex",
      "Chlorhexidine",
      "Povidone-Iodine (Betadine)",
      "Nickel / Surgical Alloy",
      "Acrylic / Cyanoacrylate Adhesives",
      "Ethylene Oxide Residue",
      "Iodinated Contrast Media",
      "Colophony (Rosin / Medical Tape)",
      "Cobalt / Chromium",
    ],
  },
  {
    id: "vaccines",
    title: "Vaccines & Biologics",
    shortTitle: "Vaccines",
    badge: "Vx",
    description:
      "Vaccine stabilizers, preservatives, adjuvants, and residual culture or trace antibiotic components.",
    items: [
      "Ovalbumin (Egg Protein)",
      "Porcine Gelatin (Stabilizer)",
      "Thimerosal (Thiomersal)",
      "Neomycin",
      "Polymyxin B",
      "Streptomycin / Gentamicin",
      "Polyethylene Glycol (PEG)",
      "Polysorbate 80",
      "Yeast Protein",
      "Aluminum Salts (Adjuvant)",
    ],
  },
  {
    id: "veterinary",
    title: "Veterinary Medicines & Care",
    shortTitle: "Veterinary",
    badge: "Vet",
    description:
      "Veterinary antibiotics, ectoparasiticides, dewormers, and carrier oils with species or handler sensitivity.",
    items: [
      "Ivermectin / Avermectins",
      "Permethrin / Pyrethroids",
      "Fipronil",
      "Oxytetracycline (Vet)",
      "Tylosin / Tilmicosin",
      "Levamisole",
      "Albendazole / Benzimidazoles",
      "Procaine Penicillin G",
      "Amitraz",
      "Benzyl Alcohol (Carrier)",
    ],
  },
  {
    id: "herbal",
    title: "Herbal & Botanical Remedies",
    shortTitle: "Herbal",
    badge: "Herb",
    description:
      "Plant extracts, essential oils, and traditional botanical preparations that trigger cross-reactivity or drug interactions.",
    items: [
      "Asteraceae (Chamomile / Echinacea)",
      "Arnica Montana",
      "Tea Tree Oil (Melaleuca)",
      "St. John's Wort (Hypericum)",
      "Ginkgo Biloba",
      "Panax Ginseng",
      "Propolis / Bee Products",
      "Cinnamon Bark / Cinnamal",
      "Menthol / Peppermint Oil",
      "Neem / Bitter Leaf Extract",
    ],
  },
  {
    id: "nutraceuticals",
    title: "Nutraceuticals & Supplements",
    shortTitle: "Nutraceuticals",
    badge: "Nutra",
    description:
      "Dietary supplements, marine extracts, amino complexes, and capsule excipients.",
    items: [
      "Shellfish-Derived Glucosamine",
      "Fish / Krill Oil (Omega-3)",
      "Soy Lecithin / Isoflavones",
      "Whey / Casein Protein",
      "Spirulina / Chlorella Algae",
      "High-Dose Niacin (Vitamin B3)",
      "Red Yeast Rice",
      "Titanium Dioxide (E171)",
      "Tartrazine (E102) / Azo Dyes",
      "Aspartame / Phenylalanine",
    ],
  },
  {
    id: "skincare",
    title: "Skincare & Dermocosmetics",
    shortTitle: "Skincare",
    badge: "Skin",
    description:
      "Cosmetic preservatives, surfactants, active exfoliants, fragrances, and restricted lightening agents.",
    items: [
      "Parabens (Methyl / Propylparaben)",
      "Fragrance Mix / Parfum",
      "Sodium Lauryl Sulfate (SLS / SLES)",
      "Hydroquinone",
      "Retinoids / Retinol",
      "Salicylic Acid (BHA)",
      "Benzoyl Peroxide",
      "Lanolin (Wool Alcohol)",
      "Methylisothiazolinone (MI / MCI)",
      "Formaldehyde Releasers",
      "Oxybenzone (Chemical UV Filter)",
      "Cocamidopropyl Betaine",
    ],
  },
];

export default function ProfilePage() {
  const [allergies, setAllergies] = useState<string[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");

  useEffect(() => {
    setAllergies(getAllergies());
    setUser(getCachedUser());

    syncWithDatabase().then((dbUser) => {
      if (dbUser) {
        setUser(dbUser);
        setAllergies((prev) =>
          mergeAllergyLists(getAllergies(), mergeAllergyLists(prev, dbUser.allergies))
        );
      }
    });

    const onUpdate = () => {
      setAllergies(getAllergies());
      setUser(getCachedUser());
    };
    window.addEventListener(SAFECHECK_DATA_EVENT, onUpdate);
    return () => window.removeEventListener(SAFECHECK_DATA_EVENT, onUpdate);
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

  const visibleCategories =
    activeTab === "all"
      ? ALLERGEN_CATEGORIES
      : ALLERGEN_CATEGORIES.filter((c) => c.id === activeTab);

  return (
    <div className="space-y-6">
      {/* Header + Database Sync Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full mb-1.5 bg-[#DDF3E5] text-[#106B37]">
            <span className="w-2 h-2 rounded-full bg-[#106B37]" />
            {user
              ? `Synced to Account Database (${user.email})`
              : "Guest Mode — Sign in to save your profile to the database"}
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
            Clinical &amp; Product Allergy Profile
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Automatically screens Drugs, Medical Devices, Vaccines, Veterinary products, Herbal remedies, Nutraceuticals, and Skincare labels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {!user && (
            <Link
              href="/auth"
              className="px-4 py-2.5 rounded-xl border border-[#106B37] text-[#106B37] bg-white text-xs sm:text-sm font-medium hover:bg-[#E2F3E9] transition"
            >
              Sign In to Sync DB
            </Link>
          )}
          <Link
            href="/ingredients"
            className="px-4 py-2.5 rounded-xl bg-[#106B37] text-white text-xs sm:text-sm font-medium hover:bg-[#0B5129] transition shadow-xs"
          >
            Go to Ingredient Scanner &rarr;
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Custom Input + Active Saved Allergies */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Add Custom Drug, Excipient, or Skincare Allergen
            </h3>
            <form onSubmit={handleAdd} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. Penicillin, Latex, Hydroquinone, PEG"
                className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#106B37]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#106B37] text-white text-sm font-medium hover:bg-[#0B5129] transition"
              >
                Add
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500">
                Your Active Allergies ({allergies.length})
              </h3>
              {user && (
                <span className="text-[11px] font-semibold text-[#106B37] bg-[#E2F3E9] px-2.5 py-0.5 rounded-full">
                  ✓ Database Saved
                </span>
              )}
            </div>

            {allergies.length === 0 ? (
              <p className="text-xs sm:text-sm text-gray-500 py-2 leading-relaxed">
                No allergies added yet. Toggle any clinical, veterinary, herbal, nutraceutical, or skincare allergen on the right or add your own above.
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
                      className="hover:opacity-75 font-medium text-base leading-none"
                      aria-label={`Remove ${item}`}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Account Sync Card */}
          <div className="bg-[#EEF0EB] rounded-2xl border border-gray-200/80 p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#106B37] uppercase tracking-wider">
                {user ? "Database Account Active" : "Cloud Database Backup"}
              </span>
              <Link
                href="/auth"
                className="text-xs font-medium text-[#106B37] hover:underline"
              >
                {user ? "Manage Account →" : "Create Account / Sign In →"}
              </Link>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              {user
                ? `Signed in as ${user.name} (${user.email}). Every allergy toggle and product scan is automatically persisted to your Safecheck database profile.`
                : "Sign in or create an account to persist your allergy profile and product verification history in the database across all sessions."}
            </p>
          </div>
        </div>

        {/* Right Column: Categorized Quick-Toggle Allergens across 7 Regulated Domains */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="space-y-1">
            <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500">
              Quick-Toggle Regulated Product Allergens &amp; Sensitizers
            </h3>
            <p className="text-xs text-gray-400">
              Filter by product domain or browse all categories below to add/remove items from your profile
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5 pb-1 border-b border-gray-100">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                activeTab === "all"
                  ? "bg-[#106B37] text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              All Categories (7)
            </button>
            {ALLERGEN_CATEGORIES.map((cat) => {
              const selectedCount = cat.items.filter((item) =>
                allergies.some((a) => a.toLowerCase() === item.toLowerCase())
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-1.5 ${
                    activeTab === cat.id
                      ? "bg-[#106B37] text-white shadow-xs"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <span>{cat.shortTitle}</span>
                  {selectedCount > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                        activeTab === cat.id
                          ? "bg-white text-[#106B37]"
                          : "bg-[#106B37] text-white"
                      }`}
                    >
                      {selectedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Domain Sections */}
          <div className="space-y-6 max-h-[680px] overflow-y-auto pr-1">
            {visibleCategories.map((cat) => (
              <div key={cat.id} className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#E2F3E9] text-[#106B37] font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    {cat.badge}
                  </span>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900">
                      {cat.title}
                    </h4>
                    <p className="text-xs text-gray-500">{cat.description}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {cat.items.map((item) => {
                    const active = allergies.some(
                      (a) => a.toLowerCase() === item.toLowerCase()
                    );
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleTogglePreset(item)}
                        className={`text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border font-medium transition text-left flex items-center justify-between gap-2 ${
                          active
                            ? "bg-[#106B37] text-white border-[#106B37] font-semibold shadow-2xs"
                            : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                        }`}
                      >
                        <span className="truncate">{item}</span>
                        <span className="shrink-0 font-medium">
                          {active ? "✓" : "+"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
