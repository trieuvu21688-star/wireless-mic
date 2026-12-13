import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return NextResponse.json({ error: "Thiếu nội dung văn bản" }, { status: 400 });

    const parts = clean.match(/.{1,180}(\s|$)/g) || [clean];
    const buffers: Buffer[] = [];
    for (const part of parts) {
      const q = encodeURIComponent(part.trim());
      if (!q) continue;
      const r = await fetch(`https://google.com{q}`, {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (!r.ok) throw new Error("Không tải được âm thanh từ dịch vụ TTS");
      buffers.push(Buffer.from(await r.arrayBuffer()));
    }

    const finalMp3 = Buffer.concat(buffers);
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const fileName = `ai-${Date.now()}.mp3`;
    const { error } = await supabase.storage.from("audiobooks").upload(fileName, finalMp3, { contentType: "audio/mpeg", upsert: true });
    if (error) return NextResponse.json({ error: "Lỗi Storage: " + error.message }, { status: 500 });

    const { data } = supabase.storage.from("audiobooks").getPublicUrl(fileName);
    return NextResponse.json({ url: data.publicUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Lỗi tạo giọng đọc AI" }, { status: 500 });
  }
}
