import { GoogleGenAI } from "@google/genai";

type AskArgs = { prompt: string; imageBase64?: string; mimeType?: string };

export const GEMMA4_MODEL = "gemma-4-31b-it";

export function isAIConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

/**
 * Uses the official @google/genai SDK with Gemma 4 multimodal vision
 * to read product packaging and ingredient labels from an image.
 * Places the image part BEFORE the text prompt for optimal Gemma 4 OCR accuracy.
 */
export async function askAI({
  prompt,
  imageBase64,
  mimeType,
}: AskArgs): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in .env.local.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const contents = imageBase64
    ? [
        {
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: imageBase64,
          },
        },
        { text: prompt },
      ]
    : prompt;

  const response = await ai.models.generateContent({
    model: GEMMA4_MODEL,
    contents,
    config: {
      temperature: 0.1,
    },
  });

  return response.text ?? "";
}

export function parseJson<T>(raw: string): T {
  const clean = raw.replace(/```json|```/g, "").trim();
  const firstBrace = clean.indexOf("{");
  const lastBrace = clean.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return JSON.parse(clean.slice(firstBrace, lastBrace + 1)) as T;
  }
  return JSON.parse(clean) as T;
}

export const SCAN_PROMPT = `You are reading a photo of a product package sold in Nigeria.
Find these three things and reply with ONLY valid JSON, no other text:
{"productName": string or null, "nafdacNo": string or null, "expiry": string or null}
Rules:
- nafdacNo is the NAFDAC registration number, like "A4-1234" or "01-1234". Copy it exactly. If you cannot read it clearly, use null.
- expiry is the expiry or "EXP" date written as "MM/YYYY". If only a year is shown, use null.
- Never guess. If something is unclear or missing, use null.`;

export const INGREDIENT_PROMPT = (allergies: string[]) => `You are reading a photo of a product ingredient list.
The user is allergic to: ${allergies.length ? allergies.join(", ") : "nothing listed"}.
Reply with ONLY valid JSON, no other text:
{"ingredients": [{"name": string, "flag": "ok" | "warn" | "bad", "note": string}]}
Rules:
- List every ingredient you can read, using the name as printed.
- flag "bad" only if it matches or contains one of the user's allergies. note: "Your allergy".
- flag "warn" for common allergens the user did not list, or additives worth knowing about (for example preservatives, high fat or high sugar). note: a short reason, 3 words or fewer.
- flag "ok" for everything else. note: "OK".
- Never guess. If you cannot read the list, return {"ingredients": []}.`;
