import { NextResponse } from "next/server";
export async function POST(req: Request) {
  try {
    const { imageBase64 } = await req.json();
    if (!imageBase64) return NextResponse.json({ success: false });
    const fd = new FormData();
    fd.append("base64Image", imageBase64);
    fd.append("language", "tur");
    fd.append("isOverlayRequired", "false");
    fd.append("detectOrientation", "true");
    fd.append("scale", "true");
    fd.append("OCREngine", "2");
    const res = await fetch("https://ocr.space", {
      method: "POST",
      headers: { apikey: process.env.OCR_SPACE_API_KEY || "helloworld" },
      body: fd
    });
    const data = await res.json();
    const text = data?.ParsedResults?.[0]?.ParsedText || "";
    return NextResponse.json({ success: true, text });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message });
  }
}
