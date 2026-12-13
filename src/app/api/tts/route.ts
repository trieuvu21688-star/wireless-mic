import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { text, voice } = await req.json();
    if (!text?.trim()) return NextResponse.json({ error: "Thiếu nội dung văn bản" }, { status: 400 });
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice || "vi-VN-HoaiMyNeural", OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text.trim());
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) chunks.push(Buffer.from(chunk));
    const buffer = Buffer.concat(chunks);
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const fileName = `ai-${Date.now()}.mp3`;
    const { error } = await supabase.storage.from("audiobooks").upload(fileName, buffer, { contentType: "audio/mpeg", upsert: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const { data } = supabase.storage.from("audiobooks").getPublicUrl(fileName);
    return NextResponse.json({ url: data.publicUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Lỗi tạo giọng đọc AI" }, { status: 500 });
  }
}
