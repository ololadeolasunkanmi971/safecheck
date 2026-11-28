"use client";

import { useState } from "react";
import PhotoPicker from "@/components/PhotoPicker";
import VerdictCard from "@/components/VerdictCard";
import OfficialLinks from "@/components/OfficialLinks";
import { addScanHistory, shrinkImage } from "@/lib/storage";
import type { OfficialRecord, ScanResult } from "@/lib/types";

export default function ScanPage() {
  const [mode, setMode] = useState<"lookup" | "photo">("lookup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  // Manual / Direct NAFDAC verification state (no pre-seeded values)
  const [manualNafdac, setManualNafdac] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualExpiry, setManualExpiry] = useState("");

  // Live NAFDAC Greenbook search explorer state
  const [liveQuery, setLiveQuery] = useState("");
  const [liveSearching, setLiveSearching] = useState(false);
  const [liveMatches, setLiveMatches] = useState<OfficialRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState<number | null>(null);

  const handlePhotoCheck = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const resized = await shrinkImage(file);
      const form = new FormData();
      form.append("image", resized, "photo.jpg");

      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Could not verify photo.");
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
    if (!manualNafdac.trim() && !manualName.trim()) {
      setError("Enter either a NAFDAC Registration Number or a Product Name.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("manualNafdac", manualNafdac.trim());
      form.append("manualName", manualName.trim());
      form.append("manualExpiry", manualExpiry.trim());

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

  const handleLiveSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveQuery.trim()) return;
    setLiveSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/scan?q=${encodeURIComponent(liveQuery.trim())}`);
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to query NAFDAC Greenbook.");
      }
      setLiveMatches(data.matches || []);
      setTotalRecords(data.totalInDatabase ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Live NAFDAC query failed.");
    } finally {
      setLiveSearching(false);
    }
  };

  const verifyRecordDirectly = async (rec: OfficialRecord) => {
    setManualNafdac(rec.nafdacNo);
    setManualName(rec.productName);
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("manualNafdac", rec.nafdacNo);
      form.append("manualName", rec.productName);
      form.append("manualExpiry", manualExpiry.trim());
      const res = await fetch("/api/scan", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);
      setResult(data as ScanResult);
      addScanHistory(data as ScanResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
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
            Connected to Live NAFDAC Greenbook &amp; OpenFDA / OpenFoodFacts
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
            Official Product Registration &amp; Expiry Check
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Verify any product directly against the live NAFDAC Greenbook database (9,200+ official records) or scan a package photo.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-grid grid-cols-2 bg-gray-200/80 p-1 rounded-xl text-xs font-semibold self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode("lookup")}
            className={`px-4 py-2 rounded-lg transition ${
              mode === "lookup" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            NAFDAC No. / Name
          </button>
          <button
            type="button"
            onClick={() => setMode("photo")}
            className={`px-4 py-2 rounded-lg transition ${
              mode === "photo" ? "bg-white text-[#0E4F4A] shadow-sm" : "text-gray-600"
            }`}
          >
            Gemma 4 Photo Scan
          </button>
        </div>
      </div>

      {/* Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Verification Input + Live NAFDAC Greenbook Search */}
        <div className="lg:col-span-6 space-y-6">
          {mode === "lookup" ? (
            <form
              onSubmit={handleManualCheck}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    NAFDAC Registration No.
                  </label>
                  <input
                    type="text"
                    value={manualNafdac}
                    onChange={(e) => setManualNafdac(e.target.value)}
                    placeholder="e.g. B4-4561 or A4-..."
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0E4F4A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Or Product / Brand Name
                  </label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="e.g. Paracetamol, Coartem, Augmentin"
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0E4F4A]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Package Expiry Date (optional, MM/YYYY)
                </label>
                <input
                  type="text"
                  value={manualExpiry}
                  onChange={(e) => setManualExpiry(e.target.value)}
                  placeholder="Printed on pack, e.g. 03/2028"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-[#0E4F4A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Querying Official NAFDAC Greenbook...
                  </>
                ) : (
                  "Verify with Official NAFDAC Greenbook"
                )}
              </button>
            </form>
          ) : (
            <PhotoPicker
              label="Take or upload a photo of the product pack"
              helperText="Gemma 4 Vision reads the product name, NAFDAC number & expiry date from the image and checks the live NAFDAC Greenbook."
              buttonText="Scan with Gemma 4 & Verify"
              loading={loading}
              onCheck={handlePhotoCheck}
            />
          )}

          {/* Live NAFDAC Greenbook Real-Time Search Box */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wider text-gray-500">
                  Live NAFDAC Greenbook Directory Search
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Search `greenbook.nafdac.gov.ng` in real time by drug name, active ingredient, applicant, or NRN
                </p>
              </div>
              {totalRecords !== null && (
                <span className="text-[11px] bg-[#E6F2F1] text-[#0E4F4A] font-medium px-2.5 py-1 rounded-full">
                  {totalRecords.toLocaleString()} NAFDAC records
                </span>
              )}
            </div>

            <form onSubmit={handleLiveSearch} className="flex gap-2">
              <input
                type="text"
                value={liveQuery}
                onChange={(e) => setLiveQuery(e.target.value)}
                placeholder="Search live NAFDAC database (e.g. Amoxicillin, Emzor, Artemether)..."
                className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#0E4F4A]"
              />
              <button
                type="submit"
                disabled={liveSearching}
                className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-800 disabled:opacity-50"
              >
                {liveSearching ? "Searching..." : "Search NAFDAC"}
              </button>
            </form>

            {liveMatches.length > 0 && (
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 text-xs pr-1">
                {liveMatches.map((m, idx) => (
                  <div
                    key={`${m.nafdacNo}-${idx}`}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">
                        {m.productName} {m.strength ? `(${m.strength})` : ""}
                      </div>
                      <div className="text-gray-500 truncate">
                        {m.activeIngredients || m.category} • {m.applicant}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => verifyRecordDirectly(m)}
                      className="font-mono text-xs bg-[#E6F2F1] text-[#0E4F4A] font-semibold px-2.5 py-1 rounded-lg shrink-0 hover:bg-[#0E4F4A] hover:text-white transition"
                    >
                      Verify {m.nafdacNo}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Official Verdict & Full Regulatory Record */}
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

              {/* Summary Grid */}
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-gray-400">
                    Official Verification Summary
                  </h4>
                  <span className="text-[11px] font-semibold text-[#0E4F4A] bg-[#E6F2F1] px-2.5 py-0.5 rounded-full">
                    {result.authorityChecked}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Product</span>
                    <span className="font-medium text-sm text-gray-900 mt-0.5 block">
                      {result.product}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">NAFDAC Reg. No.</span>
                    <span className="font-mono font-medium text-sm text-gray-900 mt-0.5 block">
                      {result.nafdacNo}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-xs text-gray-500 block">Expiry / License</span>
                    <span className="font-medium text-sm text-gray-900 mt-0.5 block">
                      {result.expiry}
                    </span>
                  </div>
                </div>

                {/* Detailed Official NAFDAC Greenbook Dossier */}
                {result.officialRecord && (
                  <div className="pt-3 border-t border-gray-100 space-y-2 text-xs">
                    <div className="font-medium text-gray-700 uppercase tracking-wider text-[11px]">
                      Official {result.officialRecord.source} Dossier
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {result.officialRecord.applicant && (
                        <div>
                          <span className="text-gray-400 block">Registered Applicant / Holder</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.applicant}
                          </span>
                        </div>
                      )}
                      {result.officialRecord.activeIngredients && (
                        <div>
                          <span className="text-gray-400 block">Active Ingredients</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.activeIngredients}
                          </span>
                        </div>
                      )}
                      {result.officialRecord.form && (
                        <div>
                          <span className="text-gray-400 block">Dosage Form &amp; Route</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.form}
                            {result.officialRecord.route ? ` (${result.officialRecord.route})` : ""}
                          </span>
                        </div>
                      )}
                      {result.officialRecord.strength && (
                        <div>
                          <span className="text-gray-400 block">Strength</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.strength}
                          </span>
                        </div>
                      )}
                      {result.officialRecord.approvalDate && (
                        <div>
                          <span className="text-gray-400 block">NAFDAC Approval Date</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.approvalDate}
                          </span>
                        </div>
                      )}
                      {result.officialRecord.licenseExpiryDate && (
                        <div>
                          <span className="text-gray-400 block">License Valid Until</span>
                          <span className="font-semibold text-gray-800">
                            {result.officialRecord.licenseExpiryDate}
                          </span>
                        </div>
                      )}
                    </div>
                    {result.officialRecord.composition && (
                      <div className="pt-1">
                        <span className="text-gray-400 block">Official Composition</span>
                        <span className="text-gray-700">{result.officialRecord.composition}</span>
                      </div>
                    )}
                    {result.officialRecord.smpcUrl && (
                      <div className="pt-2">
                        <a
                          href={result.officialRecord.smpcUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E4F4A] hover:underline"
                        >
                          View Official NAFDAC SmPC Document (PDF) &rarr;
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Related / Alternative Official Matches */}
              {result.alternativeMatches && result.alternativeMatches.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
                  <h4 className="text-xs font-medium uppercase tracking-wider text-gray-500">
                    Related Official Records Found ({result.alternativeMatches.length})
                  </h4>
                  <div className="divide-y divide-gray-100 text-xs">
                    {result.alternativeMatches.map((alt, i) => (
                      <div
                        key={`${alt.nafdacNo}-${i}`}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {alt.productName}{" "}
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 ml-1">
                              {alt.source}
                            </span>
                          </div>
                          <div className="text-gray-500 truncate">
                            {alt.activeIngredients || alt.category} • {alt.applicant}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => verifyRecordDirectly(alt)}
                          className="font-mono text-xs bg-[#E6F2F1] text-[#0E4F4A] font-semibold px-2.5 py-1 rounded-lg shrink-0 hover:bg-[#0E4F4A] hover:text-white transition"
                        >
                          {alt.nafdacNo}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <OfficialLinks />
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 mx-auto flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-base font-medium text-gray-800">
                Real-Time Official NAFDAC Verification
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                Enter any NAFDAC Registration Number or product name on the left, search the live NAFDAC Greenbook directory, or scan a package photo to query official regulatory records.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
