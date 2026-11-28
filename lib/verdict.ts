import { findProduct } from "./products";
import type { Flag, IngredientItem, IngredientResult, ScanResult } from "./types";

type Extracted = {
  productName: string | null;
  nafdacNo: string | null;
  expiry: string | null; // expiry as "MM/YYYY"
};

export function scanVerdict(x: Extracted): ScanResult {
  const product = findProduct(x.nafdacNo);
  let expired = false;
  if (x.expiry) {
    const parts = x.expiry.split("/").map(Number);
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      const [m, y] = parts;
      const now = new Date();
      expired = y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth() + 1);
    }
  }

  let verdict: Flag = "ok";
  let title = "Registered with NAFDAC";
  let message = "Number matches our records.";

  if (!product) {
    verdict = "bad";
    title = "Be careful";
    message = "We could not find this NAFDAC number. Ask the seller for proof.";
  } else if (expired) {
    verdict = "bad";
    title = "Expired";
    message = "Do not use this product.";
  } else if (!x.expiry) {
    verdict = "warn";
    title = "Registered, expiry unclear";
    message = "Retake the photo so the expiry date shows.";
  }

  return {
    verdict,
    title,
    message,
    product: product?.name ?? x.productName ?? "Unknown",
    nafdacNo: x.nafdacNo ?? "Not found",
    expiry: x.expiry ?? "Not found",
  };
}

export function ingredientVerdict(items: IngredientItem[], allergies: string[]): IngredientResult {
  // Do not trust the AI alone for allergies: check in code too.
  const checked = items.map((i) =>
    allergies.some((a) => a.trim() && i.name.toLowerCase().includes(a.trim().toLowerCase()))
      ? { ...i, flag: "bad" as Flag, note: "Your allergy" }
      : i
  );
  const bad = checked.filter((i) => i.flag === "bad");
  const warn = checked.some((i) => i.flag === "warn");
  const verdict: Flag = bad.length ? "bad" : warn ? "warn" : "ok";
  return {
    verdict,
    title: bad.length ? "Not safe for you" : warn ? "Use with caution" : "Looks fine for you",
    message: bad.length
      ? `Contains ${bad.map((i) => i.name.toLowerCase()).join(", ")}, which matches your allergy.`
      : warn
        ? "No allergy match, but some ingredients are worth knowing about."
        : "No allergy match and nothing of concern found.",
    ingredients: checked,
  };
}
