"use client";

import { useState } from "react";
import PhotoPicker, { type SamplePack } from "@/components/PhotoPicker";
import VerdictCard from "@/components/VerdictCard";
import OfficialLinks from "@/components/OfficialLinks";
import { PRODUCTS } from "@/lib/products";
import { addScanHistory, shrinkImage } from "@/lib/storage";
import type { ScanResult } from "@/lib/types";

const SCAN_SAMPLES: SamplePack[] = [
  {
    id: "registered",
    label: "1. Genuine Registered Pack",
    title: "EMZOR PARACETAMOL 500mg",
    subtitle: "Registered & Within Expiry (Green)",
    lines: [
      "Product: Paracetamol 500mg Tablets",
      "NAFDAC Reg. No: A4-1234",
      "Batch No: EMZ-2026-09",
      "EXP Date: 03/2028",
    ],
    accentColor: "#1B8A4B",
  },
  {
    id: "expired",
    label: "2. Expired Pack",
    title: "VITAMIN C 1000mg CHEWABLE",
    subtitle: "Registered but Past Expiry (Red)",
    lines: [
      "Product: Vitamin C 1000mg Chewable",
      "NAFDAC Reg. No: B1-5678",
      "MFG Date: 01/2021",
      "EXP Date: 01/2023  [EXPIRED]",
    ],
    accentColor: "#C2372F",
  },
  {
    id: "unclear_expiry",
    label: "3. Missing Expiry Pack",
    title: "MILO ACTIV-GO 400g",
    subtitle: "Registered, Expiry Unclear (Amber)",
    lines: [
      "Product: Milo Activ-Go Food Drink",
      "NAFDAC Reg. No: 01-0452",
      "Net Weight: 400g",
      "EXP Date: [Blurry / Smudged]",
    ],
    accentColor: "#B7791F",
  },
  {
    id: "unregistered",
    label: "4. Unregistered / Fake No.",
    title: "QUICKCURE MIRACLE CAPSULE",
    subtitle: "Number Not in Records (Red)",
    lines: [
      "Product: QuickCure Miracle Capsule",
      "NAFDAC Reg. No: X9-9999",
      "EXP Date: 08/2028",
      "Warning: Unverified source",
    ],
    accentColor: "#C2372F",
  },
];

export default function ScanPage() {
  const [mode, setMode] = useState<"photo" | "manual">("photo");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [demoPreset, setDemoPreset] = useState<string>("registered");

  // Manual entry state
  const [manualNafdac, setManualNafdac] = useState("A4-1234");
  const [manualExpiry, setManualExpiry] = useState("03/2028");
  const [manualName, setManualName] = useState("");
  const [catalogSearch, setCatalogSearch] = useState("");

  const handlePhotoCheck = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const resized = await shrinkImage(file);
      const form = new FormData();
      form.append("image", resized, "photo.jpg");
      form.append("preset", demoPreset);

      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not scan photo.");
      }
      setResult(data as ScanResult);
      addScanHistory(data as ScanResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleManualCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualNafdac.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("manualNafdac", manualNafdac.trim());
      form.append("manualExpiry", manualExpiry.trim());
      form.append("manualName", manualName.trim());

      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not verify product.");
      }
      setResult(data as ScanResult);
      addScanHistory(data as ScanResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const filteredCatalog = PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.nafdacNo.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.company.toLowerCase().includes(catalogSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
            Product Registration &amp; Expiry Check
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Snap a photo of the package or type a NAFDAC number to verify registration and expiry.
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
            Type NAFDAC No.
          </button>
        </div>
      </div>

      {/* Responsive 2-Column Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Input + Reference Catalog */}
        <div className="lg:col-span-6 space-y-6">
          {mode === "photo" ? (
            <PhotoPicker
              label="Take or upload a photo of the NAFDAC number & expiry date"
              helperText="Keep the label flat and well-lit."
              buttonText="Check Product"
              loading={loading}
              samples={SCAN_SAMPLES}
              onSelectSample={(id) => setDemoPreset(id)}
              onCheck={handlePhotoCheck}
            />
          ) : (
            <form
              onSubmit={handleManualCheck}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  NAFDAC Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={manualNafdac}
                  onChange={(e) => setManualNafdac(e.target.value)}
                  placeholder="e.g. A4-1234 or 01-0452"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0E4F4A]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Expiry Date (MM/YYYY)
                  </label>
                  <input
                    type="text"
                    value={manualExpiry}
                    onChange={(e) => setManualExpiry(e.target.value)}
                    placeholder="e.g. 03/2028"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0E4F4A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Product Name (optional)
                  </label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="e.g. Paracetamol"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0E4F4A]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834] disabled:opacity-50"
              >
                {loading ? "Checking..." : "Verify Registration & Expiry"}
              </button>
            </form>
          )}

          {/* Searchable Reference Catalog */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Registered Demo Catalog ({PRODUCTS.length} Products)
                </h3>
                <p className="text-xs text-gray-400">
                  Click any NAFDAC number to test instant manual verification
                </p>
              </div>
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter by name or number..."
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0E4F4A]"
              />
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-gray-100 text-xs pr-1">
              {filteredCatalog.map((p) => (
                <div
                  key={p.nafdacNo}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 truncate">{p.name}</div>
                    <div className="text-gray-400 truncate">{p.company}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("manual");
                      setManualNafdac(p.nafdacNo);
                      setManualName(p.name);
                    }}
                    className="font-mono text-xs bg-[#E6F2F1] text-[#0E4F4A] font-semibold px-2.5 py-1 rounded-lg shrink-0 hover:bg-[#0E4F4A] hover:text-white transition"
                  >
                    {p.nafdacNo}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Verdict Report + Official Sources */}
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
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Extracted Product Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Product</span>
                    <span className="font-bold text-sm text-gray-900 mt-0.5 block">
                      {result.product}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">NAFDAC No.</span>
                    <span className="font-mono font-bold text-sm text-gray-900 mt-0.5 block">
                      {result.nafdacNo}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Expiry Date</span>
                    <span className="font-bold text-sm text-gray-900 mt-0.5 block">
                      {result.expiry}
                    </span>
                  </div>
                </div>
              </div>

              <OfficialLinks />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 mx-auto flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-gray-800">
                Ready to verify your product
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                Upload a photo, use your webcam, or click one of the 4 built-in demo pack photos on the left to see the green, amber, or red verdict here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
