import { NextResponse } from "next/server";
import {
  askAI,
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

    // 3. Read ingredient label photo strictly with Gemma 4 Vision via @google/genai
    if (file) {
      if (!isAIConfigured()) {
        return NextResponse.json(
          {
            error:
              "GEMINI_API_KEY is not configured in .env.local. Please add your Google API key to read ingredient photos with Gemma 4.",
          },
          { status: 503 }
        );
      }

      const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      const raw = await askAI({
        prompt: INGREDIENT_PROMPT(allergies),
        imageBase64,
        mimeType: file.type || "image/jpeg",
      });
      const { ingredients } = parseJson<{ ingredients: IngredientItem[] }>(raw);

      if (!Array.isArray(ingredients) || ingredients.length === 0) {
        return NextResponse.json(
          {
            error:
              "Gemma 4 could not read a clear ingredient list from the photo. Hold the camera closer to the ingredient list and try again.",
          },
          { status: 422 }
        );
      }

      return NextResponse.json(ingredientVerdict(ingredients, allergies));
    }

    return NextResponse.json(
      { error: "Please upload an ingredient photo, search an official product, or paste ingredients." },
      { status: 400 }
    );
  } catch (err) {
    console.error(err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("Quota exceeded")) {
      return NextResponse.json(
        {
          error:
            "Google Gemini/Gemma API returned 429 (Quota limit is 0 for your Google Cloud project in this region). Enable billing on your Google AI Studio project or use an API key from a project with active Generative Language API quota.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "Could not process the ingredient check. Please try again." },
      { status: 500 }
    );
  }
}
