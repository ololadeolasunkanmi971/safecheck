type AskArgs = { prompt: string; imageBase64?: string; mimeType?: string };

export function isAIConfigured(): boolean {
  const url = process.env.AI_API_URL?.trim();
  const key = process.env.AI_API_KEY?.trim();
  return Boolean(
    url &&
      key &&
      url !== "paste_the_endpoint_from_the_organizer" &&
      key !== "paste_the_key_from_the_organizer"
  );
}

export async function askAI({ prompt, imageBase64, mimeType }: AskArgs): Promise<string> {
  return callOrganizerAPI({ prompt, imageBase64, mimeType });
}

async function callOrganizerAPI(args: {
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<string> {
  const apiUrl = process.env.AI_API_URL?.trim();
  const apiKey = process.env.AI_API_KEY?.trim();

  if (!apiUrl || !apiKey) {
    throw new Error("AI_API_URL and AI_API_KEY are not configured.");
  }

  const res = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      messages: [
        {
          role: "user",
          content: args.imageBase64
            ? [
                { type: "text", text: args.prompt },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${args.mimeType || "image/jpeg"};base64,${args.imageBase64}`,
                  },
                },
              ]
            : args.prompt,
        },
      ],
    }),
  });

  if (!res.ok) throw new Error(`AI API error ${res.status}`);
  const data = await res.json();
  return (
    data?.choices?.[0]?.message?.content ??
    data?.text ??
    data?.output ??
    JSON.stringify(data)
  );
}

export function parseJson<T>(raw: string): T {
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean) as T;
}

/**
 * Extracts NAFDAC Registration Number, Expiry Date, and Product Name from raw OCR text
 * when the user scans a real photo without an external AI Vision API key configured.
 */
export function extractProductFromOcrText(ocrText: string): {
  productName: string | null;
  nafdacNo: string | null;
  expiry: string | null;
} {
  const text = ocrText.replace(/\r/g, "\n");

  // Match NAFDAC number patterns like A4-1234, B4-6718, 04-1234, A11-100236, etc.
  const nafdacRegex =
    /(?:NAFDAC\s*(?:REG\.?|NO\.?|NUMBER)?\s*[:\-]?\s*)?(\b(?:[A-Z]{1,2}\d{1,2}|\d{2,3})\s*-\s*\d{3,7}[A-Z]?\b)/i;
  const nafdacMatch = text.match(nafdacRegex);
  const nafdacNo = nafdacMatch ? nafdacMatch[1].replace(/\s+/g, "").toUpperCase() : null;

  // Match Expiry date patterns like EXP: 03/2027, EXP 12-2026, 2026-12-01
  const expRegex =
    /(?:EXP(?:IRY|IRES)?\.?\s*(?:DATE)?\s*[:\-]?\s*)?(\b(?:0[1-9]|1[0-2])[\/\-]\d{4}\b|\b20\d{2}[\/\-](?:0[1-9]|1[0-2])(?:[\/\-]\d{1,2})?\b)/i;
  const expMatch = text.match(expRegex);
  let expiry: string | null = null;
  if (expMatch) {
    expiry = expMatch[1].replace("-", "/");
  }

  // Extract a likely product name line from OCR text
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(
      (l) =>
        l.length >= 4 &&
        !/nafdac|exp|mfg|batch|lot|date|reg\.?\s*no/i.test(l)
    );
  const productName = lines[0] ? lines[0].slice(0, 80) : null;

  return { productName, nafdacNo, expiry };
}

/**
 * Parses an ingredient list from raw OCR text.
 */
export function extractIngredientsFromOcrText(ocrText: string): string[] {
  const cleaned = ocrText
    .replace(/^[\s\S]*?(?:ingredients?|composition)\s*[:\-]\s*/i, "")
    .replace(/\r?\n/g, " ")
    .replace(/\.\s*$/, "");

  return cleaned
    .split(/[,;•]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 65);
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
