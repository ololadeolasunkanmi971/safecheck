import { NextResponse } from "next/server";
import {
  askAI,
  INGREDIENT_PROMPT,
  INGREDIENT_MOCK,
  INGREDIENT_MOCK_PRESETS,
  parseJson,
} from "@/lib/ai";
import { ingredientVerdict } from "@/lib/verdict";
import type { IngredientItem } from "@/lib/types";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    const preset = (form.get("preset") as string | null) || "";
    const manualText = (form.get("manualText") as string | null)?.trim() || "";
    const allergies: string[] = JSON.parse((form.get("allergies") as string) || "[]");

    // Manual text paste mode
    if (manualText) {
      const COMMON_WARN = [
        "peanut",
        "milk",
        "soy",
        "wheat",
        "gluten",
        "egg",
        "benzoate",
        "sulfite",
        "aspartame",
        "msg",
        "monosodium glutamate",
        "sugar",
        "tartrazine",
      ];
      const items: IngredientItem[] = manualText
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => {
          const lower = name.toLowerCase();
          const isWarn = COMMON_WARN.some((w) => lower.includes(w));
          return {
            name,
            flag: isWarn ? "warn" : "ok",
            note: isWarn ? "Check label" : "OK",
          };
        });
      return NextResponse.json(ingredientVerdict(items, allergies));
    }

    if (!file) {
      return NextResponse.json({ error: "No image sent" }, { status: 400 });
    }

    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const mockPayload = INGREDIENT_MOCK_PRESETS[preset] ?? INGREDIENT_MOCK;
    const raw = await askAI({
      prompt: INGREDIENT_PROMPT(allergies),
      imageBase64,
      mimeType: file.type || "image/jpeg",
      mock: mockPayload,
    });
    const { ingredients } = parseJson<{ ingredients: IngredientItem[] }>(raw);
    return NextResponse.json(ingredientVerdict(ingredients, allergies));
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Could not read the label. Try again." },
      { status: 500 }
    );
  }
}
