import { NextResponse } from "next/server";
import {
  askAI,
  extractIngredientsFromOcrText,
  INGREDIENT_PROMPT,
  isAIConfigured,
  parseJson,
} from "@/lib/ai";
import { searchNafdacGreenbook, searchSecondaryAuthorities } from "@/lib/products";
import { analyzeIngredientList, ingredientVerdict } from "@/lib/verdict";
import type { IngredientItem } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    const ocrText = (form.get("ocrText") as string | null)?.trim() || "";
    const manualText = (form.get("manualText") as string | null)?.trim() || "";
    const productLookup = (form.get("productLookup") as string | null)?.trim() || "";
    const allergies: string[] = JSON.parse((form.get("allergies") as string) || "[]");

    // 1. Official Authority Ingredient Lookup (fetches composition/active ingredients from NAFDAC Greenbook or OpenFoodFacts)
    if (productLookup) {
      const greenbook = await searchNafdacGreenbook(productLookup, 5);
      const topMatch = greenbook.matches[0];
      if (topMatch && (topMatch.activeIngredients || topMatch.composition)) {
        const rawSource = topMatch.activeIngredients || topMatch.composition || "";
        const names = rawSource
          .split(/[;,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const items = analyzeIngredientList(names, allergies);
        return NextResponse.json(ingredientVerdict(items, allergies));
      }

      const secondary = await searchSecondaryAuthorities(productLookup);
      const secWithIng = secondary.find((s) => s.activeIngredients);
      if (secWithIng?.activeIngredients) {
        const names = secWithIng.activeIngredients
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        const items = analyzeIngredientList(names, allergies);
        return NextResponse.json(ingredientVerdict(items, allergies));
      }

      return NextResponse.json(
        {
          error: `No official ingredient list found in NAFDAC Greenbook or OpenFoodFacts for "${productLookup}". Try scanning the back of the pack or pasting the ingredients.`,
        },
        { status: 404 }
      );
    }

    // 2. Manual text paste mode
    if (manualText) {
      const names = manualText
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const items = analyzeIngredientList(names, allergies);
      return NextResponse.json(ingredientVerdict(items, allergies));
    }

    // 3. Organizer AI Vision API (if configured)
    if (file && isAIConfigured()) {
      const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      const raw = await askAI({
        prompt: INGREDIENT_PROMPT(allergies),
        imageBase64,
        mimeType: file.type || "image/jpeg",
      });
      const { ingredients } = parseJson<{ ingredients: IngredientItem[] }>(raw);
      return NextResponse.json(ingredientVerdict(ingredients, allergies));
    }

    // 4. Real OCR text extracted from photo
    if (ocrText) {
      const names = extractIngredientsFromOcrText(ocrText);
      if (names.length === 0) {
        return NextResponse.json(
          {
            error:
              "Could not read clear ingredients from the photo. Hold the camera closer to the ingredient list or paste/look up the product name.",
          },
          { status: 422 }
        );
      }
      const items = analyzeIngredientList(names, allergies);
      return NextResponse.json(ingredientVerdict(items, allergies));
    }

    return NextResponse.json(
      { error: "Please upload an ingredient photo, search an official product, or paste ingredients." },
      { status: 400 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Could not process the ingredient check. Please try again." },
      { status: 500 }
    );
  }
}
