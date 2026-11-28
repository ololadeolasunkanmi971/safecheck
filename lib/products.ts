import type { OfficialRecord } from "./types";

type GreenbookRow = {
  product_id?: number;
  product_name?: string;
  NAFDAC?: string;
  strength?: string;
  approval_date?: string;
  expiry_date?: string;
  status?: string;
  composition?: string;
  pack_size?: string;
  smpc?: string;
  category_name?: string;
  ingredient_name?: string;
  form_name?: string;
  applicant_name?: string;
  route_name?: string;
  ingredient?: { ingredient_name?: string };
  form?: { name?: string };
  applicant?: { name?: string };
  route?: { name?: string };
  product_category?: { name?: string };
};

function cleanProductName(raw?: string): string {
  if (!raw) return "Unknown Product";
  return raw
    .replace(/#+/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function mapGreenbookRow(row: GreenbookRow): OfficialRecord {
  return {
    source: "NAFDAC Greenbook",
    nafdacNo: (row.NAFDAC || "N/A").trim(),
    productName: cleanProductName(row.product_name),
    activeIngredients:
      row.ingredient_name || row.ingredient?.ingredient_name || undefined,
    category: row.category_name || row.product_category?.name || undefined,
    form: row.form_name || row.form?.name || undefined,
    strength: row.strength || undefined,
    applicant: row.applicant_name || row.applicant?.name || undefined,
    approvalDate: row.approval_date || undefined,
    licenseExpiryDate: row.expiry_date || undefined,
    status: row.status || "Active",
    composition: row.composition
      ? cleanProductName(row.composition)
      : undefined,
    packSize: row.pack_size ? cleanProductName(row.pack_size) : undefined,
    route: row.route_name || row.route?.name || undefined,
    smpcUrl: row.smpc && row.smpc.startsWith("http") ? row.smpc : undefined,
  };
}

/**
 * Live search against the official NAFDAC Greenbook portal (https://greenbook.nafdac.gov.ng)
 * Queries the real database of 9,200+ NAFDAC-registered products in real time.
 */
export async function searchNafdacGreenbook(
  query: string,
  limit = 10
): Promise<{ totalInDatabase: number; matches: OfficialRecord[] }> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { totalInDatabase: 0, matches: [] };
  }

  const url = new URL("https://greenbook.nafdac.gov.ng/");
  url.searchParams.set("draw", "1");
  url.searchParams.set("start", "0");
  url.searchParams.set("length", String(limit));
  url.searchParams.set("search[value]", cleanQuery);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "X-Requested-With": "XMLHttpRequest",
      Accept: "application/json",
      "User-Agent": "Safecheck-ConsumerVerification/1.0",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`NAFDAC Greenbook returned HTTP ${res.status}`);
  }

  const json = await res.json();
  const rows: GreenbookRow[] = Array.isArray(json?.data) ? json.data : [];
  return {
    totalInDatabase: Number(json?.recordsTotal) || rows.length,
    matches: rows.map(mapGreenbookRow),
  };
}

/**
 * Secondary regulatory check via OpenFDA Drug Label API for international/imported pharmaceuticals
 * and OpenFoodFacts for packaged food & beverages when a product isn't a Greenbook pharmaceutical.
 */
export async function searchSecondaryAuthorities(
  query: string
): Promise<OfficialRecord[]> {
  const clean = query.trim();
  if (!clean || clean.length < 3) return [];

  const results: OfficialRecord[] = [];

  // 1. OpenFDA Drug Label search (by brand or generic name)
  try {
    const fdaUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(
      clean
    )}"+openfda.generic_name:"${encodeURIComponent(clean)}"&limit=3`;
    const fdaRes = await fetch(fdaUrl, { cache: "no-store" });
    if (fdaRes.ok) {
      const fdaData = await fdaRes.json();
      for (const item of fdaData?.results || []) {
        const brand = item?.openfda?.brand_name?.[0];
        const generic = item?.openfda?.generic_name?.[0];
        const manufacturer = item?.openfda?.manufacturer_name?.[0];
        const route = item?.openfda?.route?.[0];
        const ndc = item?.openfda?.product_ndc?.[0] || "US-FDA Listed";
        if (brand || generic) {
          results.push({
            source: "OpenFDA",
            nafdacNo: `FDA NDC: ${ndc}`,
            productName: brand || generic,
            activeIngredients: generic,
            applicant: manufacturer,
            route,
            category: "FDA Reference Drug",
            status: "Listed in OpenFDA",
          });
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  // 2. OpenFoodFacts live search (for food/beverages sold in Nigeria/globally)
  try {
    const offUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      clean
    )}&search_simple=1&action=process&json=1&page_size=3`;
    const offRes = await fetch(offUrl, {
      headers: { "User-Agent": "Safecheck-ConsumerVerification/1.0" },
      cache: "no-store",
    });
    if (offRes.ok) {
      const offData = await offRes.json();
      for (const prod of offData?.products || []) {
        if (prod?.product_name) {
          results.push({
            source: "OpenFoodFacts",
            nafdacNo: prod.code ? `EAN/Barcode: ${prod.code}` : "Food Registry",
            productName: prod.product_name,
            activeIngredients: prod.ingredients_text || undefined,
            applicant: prod.brands || undefined,
            category: prod.categories?.split(",")?.[0] || "Food / Beverage",
            packSize: prod.quantity || undefined,
            status: "Listed in OpenFoodFacts",
          });
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return results;
}

/**
 * Verify a product against live NAFDAC Greenbook first (by NAFDAC Registration Number, then by Product Name),
 * and optionally cross-check secondary authorities if not found in NAFDAC Greenbook.
 */
export async function verifyWithAuthorities(params: {
  nafdacNo: string | null;
  productName: string | null;
}): Promise<{
  exactMatch: OfficialRecord | null;
  alternatives: OfficialRecord[];
  authorityChecked: string;
}> {
  const normalizedNrn = (params.nafdacNo || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  // Step 1: Query official NAFDAC Greenbook by NAFDAC Registration Number if present
  if (normalizedNrn) {
    const { matches } = await searchNafdacGreenbook(normalizedNrn, 10);
    const exact = matches.find(
      (m) => m.nafdacNo.toUpperCase().replace(/\s+/g, "") === normalizedNrn
    );
    if (exact) {
      return {
        exactMatch: exact,
        alternatives: matches.filter((m) => m !== exact).slice(0, 5),
        authorityChecked: "Official NAFDAC Greenbook (greenbook.nafdac.gov.ng)",
      };
    }
    if (matches.length > 0) {
      return {
        exactMatch: matches[0],
        alternatives: matches.slice(1, 5),
        authorityChecked: "Official NAFDAC Greenbook (greenbook.nafdac.gov.ng)",
      };
    }
  }

  // Step 2: Query official NAFDAC Greenbook by Product Name
  if (params.productName && params.productName.trim().length >= 3) {
    const { matches } = await searchNafdacGreenbook(params.productName.trim(), 8);
    if (matches.length > 0) {
      // If user didn't supply a conflicting NRN, treat top match as the primary record
      const hasConflictingNrn =
        normalizedNrn &&
        matches[0].nafdacNo.toUpperCase().replace(/\s+/g, "") !== normalizedNrn;

      return {
        exactMatch: hasConflictingNrn ? null : matches[0],
        alternatives: hasConflictingNrn ? matches.slice(0, 5) : matches.slice(1, 5),
        authorityChecked: "Official NAFDAC Greenbook (greenbook.nafdac.gov.ng)",
      };
    }
  }

  // Step 3: Check secondary international authorities (OpenFDA / OpenFoodFacts)
  const fallbackQuery = params.productName || params.nafdacNo || "";
  const secondary = await searchSecondaryAuthorities(fallbackQuery);

  return {
    exactMatch: null,
    alternatives: secondary,
    authorityChecked:
      "Official NAFDAC Greenbook (greenbook.nafdac.gov.ng), OpenFDA & OpenFoodFacts",
  };
}
