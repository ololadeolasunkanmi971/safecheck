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

const KNOWN_ADDITIVE_WARNINGS: Array<{ pattern: RegExp; note: string }> = [
  { pattern: /benzoate|e211/i, note: "Preservative" },
  { pattern: /sulfite|sulphite|metabisulfite|e220|e221|e222|e223|e224/i, note: "Sulfite preservative" },
  { pattern: /tartrazine|e102|yellow 5/i, note: "Artificial dye" },
  { pattern: /aspartame|e951|acesulfame|sucralose|saccharin/i, note: "Artificial sweetener" },
  { pattern: /monosodium glutamate|\bmsg\b|e621/i, note: "Flavor enhancer" },
  { pattern: /nitrite|nitrate|e249|e250|e251|e252/i, note: "Curing preservative" },
  { pattern: /bha|bht|e320|e321/i, note: "Synthetic antioxidant" },
  { pattern: /high fructose|corn syrup|sucrose|sugar|glucose syrup/i, note: "Added sugar" },
  { pattern: /palm oil|hydrogenated/i, note: "Saturated/trans fat" },
  { pattern: /peanut|groundnut|arachis/i, note: "Common allergen (Peanut)" },
  { pattern: /milk|lactose|whey|casein|dairy/i, note: "Common allergen (Dairy)" },
  { pattern: /soy|soya|lecithin/i, note: "Common allergen (Soy)" },
  { pattern: /wheat|gluten|barley|rye/i, note: "Common allergen (Gluten)" },
  { pattern: /egg|albumin/i, note: "Common allergen (Egg)" },
  { pattern: /shrimp|prawn|crab|lobster|shellfish|crustacean/i, note: "Common allergen (Shellfish)" },
];

export function analyzeIngredientList(
  rawNames: string[],
  allergies: string[]
): IngredientItem[] {
  return rawNames
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => {
      const matchesAllergy = allergies.some(
        (a) => a.trim() && name.toLowerCase().includes(a.trim().toLowerCase())
      );
      if (matchesAllergy) {
        return { name, flag: "bad" as Flag, note: "Your allergy" };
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
  // Enforce allergy and additive rules deterministically in code
  const checked = items.map((i) => {
    const isUserAllergy = allergies.some(
      (a) => a.trim() && i.name.toLowerCase().includes(a.trim().toLowerCase())
    );
    if (isUserAllergy) {
      return { ...i, flag: "bad" as Flag, note: "Your allergy" };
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
        ? "No match with your saved allergies, but contains common allergens or additives worth noting."
        : "No allergy match and no flagged additives found.",
    ingredients: checked,
  };
}
