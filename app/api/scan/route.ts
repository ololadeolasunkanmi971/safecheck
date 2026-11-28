import { NextResponse } from "next/server";
import {
  askAI,
  isAIConfigured,
  parseJson,
  SCAN_PROMPT,
} from "@/lib/ai";
import { searchNafdacGreenbook } from "@/lib/products";
import { scanVerdict } from "@/lib/verdict";

/**
 * GET /api/scan?q=<query>
 * Live search endpoint querying the official NAFDAC Greenbook in real time.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    if (!q) {
      return NextResponse.json({ totalInDatabase: 0, matches: [] });
    }
    const data = await searchNafdacGreenbook(q, 15);
    return NextResponse.json(data);
  } catch (err) {
    console.error("Live NAFDAC Greenbook query failed:", err);
    return NextResponse.json(
      { error: "Could not reach the official NAFDAC Greenbook portal." },
      { status: 502 }
    );
  }
}

/**
 * POST /api/scan
 * Verifies a product by photo (via organizer AI or client OCR text) or direct NAFDAC number / product name against live official NAFDAC Greenbook records.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    const manualNafdac = (form.get("manualNafdac") as string | null)?.trim() || "";
    const manualExpiry = (form.get("manualExpiry") as string | null)?.trim() || "";
    const manualName = (form.get("manualName") as string | null)?.trim() || "";

    // 1. Direct manual verification against live NAFDAC Greenbook & secondary authorities
    if (manualNafdac || manualName) {
      const verdict = await scanVerdict({
        productName: manualName || null,
        nafdacNo: manualNafdac || null,
        expiry: manualExpiry || null,
      });
      return NextResponse.json(verdict);
    }

    // 2. Read product image strictly with Gemma 4 Vision via @google/genai
    if (file) {
      if (!isAIConfigured()) {
        return NextResponse.json(
          {
            error:
              "GEMINI_API_KEY is not configured in .env.local. Please add your Google API key to scan product photos with Gemma 4.",
          },
          { status: 503 }
        );
      }

      const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      const raw = await askAI({
        prompt: SCAN_PROMPT,
        imageBase64,
        mimeType: file.type || "image/jpeg",
      });
      const extracted = parseJson<{
        productName: string | null;
        nafdacNo: string | null;
        expiry: string | null;
      }>(raw);

      if (!extracted.nafdacNo && !extracted.productName) {
        return NextResponse.json(
          {
            error:
              "Gemma 4 could not detect a clear NAFDAC Registration Number or product name in the photo. Please retake the photo with sharper focus.",
          },
          { status: 422 }
        );
      }

      return NextResponse.json(await scanVerdict(extracted));
    }

    return NextResponse.json(
      {
        error:
          "Please provide a clear photo or enter a NAFDAC number / product name to verify against official NAFDAC Greenbook records.",
      },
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
      {
        error:
          "Verification failed. Check your connection or try searching by NAFDAC number / product name.",
      },
      { status: 500 }
    );
  }
}
