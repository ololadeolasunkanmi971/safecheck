import { NextResponse } from "next/server";
import { askAI, SCAN_PROMPT, SCAN_MOCK, SCAN_MOCK_PRESETS, parseJson } from "@/lib/ai";
import { scanVerdict } from "@/lib/verdict";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("image") as File | null;
    const preset = (form.get("preset") as string | null) || "";
    const manualNafdac = (form.get("manualNafdac") as string | null)?.trim() || "";
    const manualExpiry = (form.get("manualExpiry") as string | null)?.trim() || "";
    const manualName = (form.get("manualName") as string | null)?.trim() || "";

    // Direct manual verification path (no photo needed)
    if (manualNafdac) {
      return NextResponse.json(
        scanVerdict({
          productName: manualName || null,
          nafdacNo: manualNafdac,
          expiry: manualExpiry || null,
        })
      );
    }

    if (!file) {
      return NextResponse.json({ error: "No image sent" }, { status: 400 });
    }

    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const mockPayload = SCAN_MOCK_PRESETS[preset] ?? SCAN_MOCK;
    const raw = await askAI({
      prompt: SCAN_PROMPT,
      imageBase64,
      mimeType: file.type || "image/jpeg",
      mock: mockPayload,
    });
    const data = parseJson<{
      productName: string | null;
      nafdacNo: string | null;
      expiry: string | null;
    }>(raw);
    return NextResponse.json(scanVerdict(data));
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Could not read the photo. Try again with better light." },
      { status: 500 }
    );
  }
}
