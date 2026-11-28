import { verifyWithAuthorities } from "./products";
import type { Flag, IngredientItem, IngredientResult, ScanResult } from "./types";

type Extracted = {
  productName: string | null;
  nafdacNo: string | null;
  expiry: string | null; // expiry as "MM/YYYY" or "YYYY-MM-DD"
};

function isDateExpired(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  const trimmed = dateStr.trim();

  // MM/YYYY format
  if (/^\d{1,2}\/\d{4}$/.test(trimmed)) {
    const [m, y] = trimmed.split("/").map(Number);
    const now = new Date();
    return y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth() + 1);
  }

  // YYYY-MM-DD format
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.getTime() < Date.now();
  }
  return false;
}

export async function scanVerdict(x: Extracted): Promise<ScanResult> {
  const { exactMatch, alternatives, authorityChecked } =
    await verifyWithAuthorities({
      nafdacNo: x.nafdacNo,
      productName: x.productName,
    });

  const packExpired = isDateExpired(x.expiry);
  const licenseExpired = isDateExpired(exactMatch?.licenseExpiryDate);

  let verdict: Flag = "ok";
  let title = "Verified in Official NAFDAC Greenbook";
  let message = exactMatch
    ? `Registered to ${exactMatch.applicant || "approved applicant"} (Status: ${
        exactMatch.status || "Active"
      }).`
    : "Verified in official records.";

  if (!exactMatch) {
    if (alternatives.length > 0 && alternatives[0].source === "NAFDAC Greenbook") {
      verdict = "warn";
      title = "Exact number not matched, similar NAFDAC records found";
      message = x.nafdacNo
        ? `NAFDAC No. "${x.nafdacNo}" was not an exact match in the NAFDAC Greenbook, but similar registered products were found below. Double-check the number on the pack.`
        : "We found matching products in the live NAFDAC Greenbook below. Confirm the exact NAFDAC number printed on your pack.";
    } else if (alternatives.length > 0) {
      verdict = "warn";
      title = "Not in NAFDAC Drug Greenbook (Found in International Registry)";
      message =
        "This item was not found in NAFDAC's pharmaceutical Greenbook, though matching records appeared in OpenFDA/OpenFoodFacts. Note: food, water, and cosmetics use separate NAFDAC registries.";
    } else {
      verdict = "bad";
      title = "Not Found in Official NAFDAC Greenbook";
      message =
        "We queried the live NAFDAC Greenbook database and could not find this registration number or product. Ask the seller for proof or verify on the official NAFDAC portal.";
    }
  } else if (packExpired) {
    verdict = "bad";
    title = "Product Pack Has Expired";
    message = `This product is registered with NAFDAC (${exactMatch.nafdacNo}), but the package expiry date (${x.expiry}) has passed. Do not use it.`;
  } else if (licenseExpired) {
    verdict = "warn";
    title = "Registered in NAFDAC Greenbook (License Renewal Due)";
    message = `Found in NAFDAC Greenbook (${exactMatch.nafdacNo}), but its listed marketing authorization expiry (${exactMatch.licenseExpiryDate}) has passed or is undergoing renewal.`;
  } else if (!x.expiry) {
    verdict = "ok";
    title = "Verified in Official NAFDAC Greenbook";
    message = `NAFDAC No. ${exactMatch.nafdacNo} is officially registered to ${
      exactMatch.applicant || "an approved manufacturer"
    }. Remember to also check the physical expiry date printed on your pack.`;
  }

  return {
    verdict,
    title,
    message,
    product: exactMatch?.productName ?? x.productName ?? "Unknown",
    nafdacNo: exactMatch?.nafdacNo ?? x.nafdacNo ?? "Not provided",
    expiry: x.expiry ?? (exactMatch?.licenseExpiryDate ? `License valid to ${exactMatch.licenseExpiryDate}` : "Check pack"),
    officialRecord: exactMatch,
    alternativeMatches: alternatives,
    authorityChecked,
  };
}

/**
 * Synonym & class expansion so toggling e.g. "Penicillin / Beta-Lactams" or "NSAIDs (Ibuprofen / Aspirin)"
 * automatically flags matching chemical / generic ingredient names on labels.
 */
const ALLERGEN_CLASS_PATTERNS: Array<{ trigger: RegExp; match: RegExp }> = [
  {
    trigger: /penicillin|amoxicillin|beta-lactam/i,
    match: /penicillin|amoxicillin|ampicillin|cloxacillin|flucloxacillin|augmentin|co-amoxiclav/i,
  },
  {
    trigger: /cephalosporin/i,
    match: /cephalosporin|cefuroxime|ceftriaxone|cefixime|cephalexin|cefotaxime/i,
  },
  {
    trigger: /sulfa|sulfonamide/i,
    match: /sulfonamide|sulfamethoxazole|cotrimoxazole|septrin|sulfadiazine|sulfadoxine|fansidar/i,
  },
  {
    trigger: /nsaid|ibuprofen|aspirin/i,
    match: /ibuprofen|aspirin|acetylsalicylic|diclofenac|naproxen|meloxicam|piroxicam|ketoprofen|indomethacin/i,
  },
  {
    trigger: /fluoroquinolone|ciprofloxacin/i,
    match: /ciprofloxacin|levofloxacin|ofloxacin|moxifloxacin|norfloxacin/i,
  },
  {
    trigger: /tetracycline|doxycycline/i,
    match: /tetracycline|doxycycline|minocycline|oxytetracycline/i,
  },
  {
    trigger: /macrolide|erythromycin|azithromycin/i,
    match: /erythromycin|azithromycin|clarithromycin/i,
  },
  {
    trigger: /codeine|opioid/i,
    match: /codeine|tramadol|morphine|dihydrocodeine|fentanyl/i,
  },
  {
    trigger: /lidocaine|anesthetic/i,
    match: /lidocaine|lignocaine|benzocaine|procaine|bupivacaine/i,
  },
  {
    trigger: /paraben/i,
    match: /paraben|methylparaben|propylparaben|butylparaben|ethylparaben/i,
  },
  {
    trigger: /sulfate|sls|sles/i,
    match: /sodium lauryl sulfate|sodium laureth sulfate|\bsls\b|\bsles\b|ammonium lauryl sulfate/i,
  },
  {
    trigger: /formaldehyde/i,
    match: /formaldehyde|DMDM hydantoin|imidazolidinyl urea|diazolidinyl urea|quaternium-15/i,
  },
  {
    trigger: /isothiazolinone|mci|mi\b/i,
    match: /methylisothiazolinone|methylchloroisothiazolinone|isothiazolinone/i,
  },
  {
    trigger: /fragrance|parfum/i,
    match: /fragrance|parfum|perfume|linalool|limonene|citronellol|geraniol|eugenol/i,
  },
  {
    trigger: /retinoid|retinol/i,
    match: /retinol|retinoid|tretinoin|adapalene|retinyl palmitate/i,
  },
  {
    trigger: /asteraceae|ragweed|chamomile|echinacea/i,
    match: /chamomile|echinacea|arnica|calendula|feverfew|dandelion|artemisia/i,
  },
  {
    trigger: /shellfish|glucosamine|chitosan/i,
    match: /shellfish|glucosamine|chitosan|crustacean|shrimp|crab|prawn/i,
  },
  {
    trigger: /egg|ovalbumin/i,
    match: /\begg\b|ovalbumin|albumin|lysozyme/i,
  },
  {
    trigger: /gelatin/i,
    match: /gelatin|gelatine/i,
  },
  {
    trigger: /thimerosal|thiomersal/i,
    match: /thimerosal|thiomersal|merthiolate/i,
  },
  {
    trigger: /chlorhexidine/i,
    match: /chlorhexidine/i,
  },
  {
    trigger: /povidone-iodine|betadine|iodine/i,
    match: /povidone-iodine|iodine|betadine|iodophor/i,
  },
  {
    trigger: /latex/i,
    match: /latex|natural rubber/i,
  },
];

function doesIngredientMatchAllergy(ingredientName: string, userAllergies: string[]): boolean {
  const cleanIng = ingredientName.trim().toLowerCase();
  if (!cleanIng) return false;

  for (const rawAllergy of userAllergies) {
    const cleanAllergy = rawAllergy.trim().toLowerCase();
    if (!cleanAllergy) continue;

    // Direct substring match
    if (cleanIng.includes(cleanAllergy) || cleanAllergy.includes(cleanIng)) {
      return true;
    }

    // Token match for multi-word labels like "Penicillin / Amoxicillin"
    const tokens = cleanAllergy
      .split(/[\/(),]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);
    if (tokens.some((tok) => cleanIng.includes(tok))) {
      return true;
    }

    // Pharmacological / clinical class match
    for (const rule of ALLERGEN_CLASS_PATTERNS) {
      if (rule.trigger.test(cleanAllergy) && rule.match.test(cleanIng)) {
        return true;
      }
    }
  }
  return false;
}

const KNOWN_ADDITIVE_WARNINGS: Array<{ pattern: RegExp; note: string }> = [
  // Drugs, Vaccines, Medical Devices & Veterinary warnings
  { pattern: /penicillin|amoxicillin|ampicillin|cloxacillin/i, note: "Beta-lactam antibiotic (Allergy risk)" },
  { pattern: /sulfamethoxazole|sulfonamide|cotrimoxazole|sulfadiazine/i, note: "Sulfa drug (Allergy risk)" },
  { pattern: /ibuprofen|aspirin|acetylsalicylic|diclofenac|naproxen/i, note: "NSAID anti-inflammatory" },
  { pattern: /thimerosal|thiomersal/i, note: "Vaccine preservative" },
  { pattern: /neomycin|polymyxin|gentamicin|streptomycin/i, note: "Aminoglycoside / vaccine trace antibiotic" },
  { pattern: /polysorbate 80|polysorbate 20|polyethylene glycol|\bpeg\b/i, note: "Stabilizer / excipient (PEG/Polysorbate)" },
  { pattern: /chlorhexidine|benzalkonium chloride/i, note: "Antiseptic / preservative sensitizer" },
  { pattern: /latex|nickel|cobalt|acrylate/i, note: "Medical device contact sensitizer" },
  // Herbal & Nutraceutical cautions
  { pattern: /st\.?\s*john'?s wort|hypericum/i, note: "Herbal enzyme inducer (Drug interaction risk)" },
  { pattern: /ginkgo|ginseng|yohimbe|ephedra|kava|aristolochia/i, note: "Potent bioactive herb (Check interactions)" },
  { pattern: /glucosamine|chitosan/i, note: "Often shellfish-derived nutraceutical" },
  // Skincare & Cosmetics cautions
  { pattern: /hydroquinone|mercury|calomel|clobetasol/i, note: "Restricted / high-risk skin bleaching agent" },
  { pattern: /paraben|methylparaben|propylparaben/i, note: "Paraben preservative" },
  { pattern: /methylisothiazolinone|formaldehyde|DMDM hydantoin/i, note: "Skincare preservative sensitizer" },
  { pattern: /fragrance|parfum|linalool|limonene/i, note: "Fragrance allergen" },
  { pattern: /sodium lauryl sulfate|\bsls\b|\bsles\b/i, note: "Sulfate surfactant" },
  // Excipients & Food additives
  { pattern: /benzoate|e211/i, note: "Preservative" },
  { pattern: /sulfite|sulphite|metabisulfite|e220|e221|e222|e223|e224/i, note: "Sulfite preservative" },
  { pattern: /tartrazine|e102|yellow 5/i, note: "Azo dye (Tartrazine)" },
  { pattern: /aspartame|e951|acesulfame|sucralose|saccharin/i, note: "Artificial sweetener (Phenylketonuria check)" },
  { pattern: /monosodium glutamate|\bmsg\b|e621/i, note: "Flavor enhancer" },
  { pattern: /lactose|whey|casein/i, note: "Dairy / lactose excipient" },
  { pattern: /peanut|groundnut|arachis oil/i, note: "Arachis / Peanut carrier oil" },
];

export function analyzeIngredientList(
  rawNames: string[],
  allergies: string[]
): IngredientItem[] {
  return rawNames
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => {
      if (doesIngredientMatchAllergy(name, allergies)) {
        return { name, flag: "bad" as Flag, note: "Matches your allergy profile" };
      }
      const warnMatch = KNOWN_ADDITIVE_WARNINGS.find((w) => w.pattern.test(name));
      if (warnMatch) {
        return { name, flag: "warn" as Flag, note: warnMatch.note };
      }
      return { name, flag: "ok" as Flag, note: "OK" };
    });
}

export function ingredientVerdict(
  items: IngredientItem[],
  allergies: string[]
): IngredientResult {
  const checked = items.map((i) => {
    if (doesIngredientMatchAllergy(i.name, allergies)) {
      return { ...i, flag: "bad" as Flag, note: "Matches your allergy profile" };
    }
    if (i.flag === "ok") {
      const warnMatch = KNOWN_ADDITIVE_WARNINGS.find((w) => w.pattern.test(i.name));
      if (warnMatch) {
        return { ...i, flag: "warn" as Flag, note: warnMatch.note };
      }
    }
    return i;
  });

  const bad = checked.filter((i) => i.flag === "bad");
  const warn = checked.some((i) => i.flag === "warn");
  const verdict: Flag = bad.length ? "bad" : warn ? "warn" : "ok";
  return {
    verdict,
    title: bad.length
      ? "Not safe for you"
      : warn
        ? "Use with caution"
        : "Looks fine for you",
    message: bad.length
      ? `Contains ${bad.map((i) => i.name).join(", ")}, which matches your saved allergy profile.`
      : warn
        ? "No match with your saved allergies, but contains clinical sensitizers, active compounds, or excipients worth noting."
        : "No allergy match and no flagged sensitizers found.",
    ingredients: checked,
  };
}
