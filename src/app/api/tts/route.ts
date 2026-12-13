import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return NextResponse.json({ error: "Thiếu nội dung" }, { status: 400 });
    const parts = clean.match(/.{1,180}(\s|$)/g) || [clean];
    const bufs: Buffer[] = [];
    for (const p of parts) {
      const q = encodeURIComponent(p.trim());
      if (!q) continue;
      const r = await fetch(`https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=vi&client=tw-ob&q=${q}`, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!r.ok) throw new Error("TTS HTTP " + r.status);
      bufs.push(Buffer.from(await r.arrayBuffer()));
    }
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const name = `ai-${Date.now()}.mp3`;
    const { error } = await sb.storage.from("audiobooks").upload(name, Buffer.concat(bufs), { contentType: "audio/mpeg", upsert: true });
    if (error) return NextResponse.json({ error: "Storage: " + error.message }, { status: 500 });
    return NextResponse.json({ url: sb.storage.from("audiobooks").getPublicUrl(name).data.publicUrl });
  } catch (e: any) { return NextResponse.json({ error: e?.message || "Lỗi TTS" }, { status: 500 }); }
}