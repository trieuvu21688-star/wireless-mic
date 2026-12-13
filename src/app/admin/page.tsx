"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
export default function AdminPage() {
  const supabase = createClient();
  const ADMIN_EMAIL = "trieuvu21688@gmail.com";
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [books, setBooks] = useState<any[]>([]); const [chapters, setChapters] = useState<any[]>([]); const [orders, setOrders] = useState<any[]>([]);
  const [title, setTitle] = useState(""); const [author, setAuthor] = useState(""); const [coverUrl, setCoverUrl] = useState(""); const [bgmUrl, setBgmUrl] = useState(""); const [accessType, setAccessType] = useState("free");
  const [bookId, setBookId] = useState(""); const [chTitle, setChTitle] = useState(""); const [audioUrl, setAudioUrl] = useState(""); const [ttsText, setTtsText] = useState(""); const [ttsVoice, setTtsVoice] = useState("vi-VN-HoaiMyNeural"); const [ttsLoading, setTtsLoading] = useState(false);
  async function load() { const [{ data: b }, { data: ch }, { data: o }] = await Promise.all([supabase.from("books").select("*").order("id", { ascending: false }), supabase.from("chapters").select("*").order("id", { ascending: false }), supabase.from("payment_orders").select("*").order("id", { ascending: false })]); setBooks(b || []); setChapters(ch || []); setOrders(o || []); }
  useEffect(() => { (async () => { const { data: { user } } = await supabase.auth.getUser(); if (user?.email?.toLowerCase() === ADMIN_EMAIL) { setAllowed(true); await load(); } else { window.location.href = "/"; } setChecking(false); })(); }, []);
  async function addBook(e: React.FormEvent) { e.preventDefault(); await supabase.from("books").insert({ category_id: 1, title, author, cover_url: coverUrl || "https://picsum.photos" + Date.now() + "/400/600", bgm_url: bgmUrl || null, access_type: accessType }); setTitle(""); setAuthor(""); setCoverUrl(""); setBgmUrl(""); void load(); }
  async function uploadMp3(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setTtsLoading(true);
    const name = `upload-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
    const { error } = await supabase.storage.from("audiobooks").upload(name, file, { contentType: "audio/mpeg", upsert: true });
    if (error) alert("Lỗi tải lên: " + error.message);
    else { setAudioUrl(supabase.storage.from("audiobooks").getPublicUrl(name).data.publicUrl); alert("Đã tải file MP3 lên thành công!"); }
    setTtsLoading(false);
  }
  async function genAiAudio() {
    if (!ttsText.trim()) { alert("Vui lòng dán nội dung chương sách vào ô văn bản!"); return; }
    setTtsLoading(true);
    try {
      const res = await fetch("/api/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: ttsText, voice: ttsVoice }) });
      const d = await res.json();
      if (d.url) { setAudioUrl(d.url); alert("Đã tạo file MP3 giọng đọc AI thành công!"); }
      else alert("Lỗi: " + (d.error || "Không tạo được"));
    } finally { setTtsLoading(false); }
  }

  async function addCh(e: React.FormEvent) { e.preventDefault(); await supabase.from("chapters").insert({ book_id: Number(bookId), chapter_number: 1, title: chTitle, audio_url: audioUrl || "", content: ttsText, duration_seconds: 300, is_preview: true }); setChTitle(""); setAudioUrl(""); setTtsText(""); alert("Đã thêm chương!"); void load(); }
  async function approve(o: any) { const exp = new Date(); exp.setDate(exp.getDate() + (o.plan_type === "yearly" ? 365 : o.plan_type === "lifetime" ? 36500 : 30)); await supabase.from("subscriptions").upsert({ user_id: o.user_id, plan_type: o.plan_type, expires_at: exp.toISOString() }); await supabase.from("payment_orders").update({ status: "paid" }).eq("id", o.id); void load(); }
  if (checking || !allowed) return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">Đang kiểm tra quyền quản trị...</div>;
  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex justify-between"><h1 className="text-2xl font-bold text-emerald-400">Admin Studio</h1><Link href="/" className="rounded bg-slate-800 px-3 py-1.5 text-xs">← Trang chủ</Link></div>
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={addBook} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"><h2 className="font-bold text-amber-400">Thêm sách mới</h2><input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên sách" className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm" /><input required value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Tác giả" className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm" /><input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="Link ảnh bìa" className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm" /><div className="space-y-1.5 rounded border border-slate-700 bg-slate-950 p-2 text-xs"><div className="flex items-center justify-between"><span className="text-slate-300">🎵 Nhạc nền MP3 (tùy chọn):</span><input type="file" accept="audio/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const n = "bgm-" + Date.now() + "-" + f.name.replace(/[^a-zA-Z0-9._-]/g, ""); const { error } = await supabase.storage.from("audiobooks").upload(n, f, { contentType: "audio/mpeg", upsert: true }); if (error) alert(error.message); else { setBgmUrl(supabase.storage.from("audiobooks").getPublicUrl(n).data.publicUrl); alert("Đã tải nhạc nền lên!"); } }} className="max-w-[180px] text-amber-400" /></div><input value={bgmUrl} onChange={(e) => setBgmUrl(e.target.value)} placeholder="Hoặc dán link nhạc nền MP3..." className="w-full rounded border border-slate-800 bg-slate-900 p-1.5 text-xs" /></div>
            <select value={accessType} onChange={(e) => setAccessType(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm"><option value="free">Miễn phí</option><option value="vip">VIP</option></select><button className="w-full rounded bg-amber-500 py-2 text-sm font-bold text-slate-950">Đăng sách</button></form>
          <form onSubmit={addCh} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"><h2 className="font-bold text-emerald-400">Thêm chương MP3</h2><select required value={bookId} onChange={(e) => setBookId(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm"><option value="">-- Chọn sách --</option>{books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}</select><input required value={chTitle} onChange={(e) => setChTitle(e.target.value)} placeholder="Tên chương" className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm" /><div className="space-y-2 rounded-xl border border-indigo-500/40 bg-slate-950 p-3"><p className="text-xs font-bold text-indigo-400">🎙️ Hoặc dán văn bản để AI tự đọc thành MP3:</p><textarea rows={4} value={ttsText} onChange={(e) => setTtsText(e.target.value)} placeholder="Dán nội dung chương sách tiếng Việt vào đây..." className="w-full rounded border border-slate-800 bg-slate-900 p-2 text-xs" /><div className="flex gap-2"><select value={ttsVoice} onChange={(e) => setTtsVoice(e.target.value)} className="flex-1 rounded border border-slate-800 bg-slate-900 p-1.5 text-xs"><option value="vi-VN-HoaiMyNeural">Nữ miền Bắc (Hoài My - Truyền cảm)</option><option value="vi-VN-NamMinhNeural">Nam miền Bắc (Nam Minh - Trầm ấm)</option></select><button type="button" onClick={genAiAudio} disabled={ttsLoading} className="rounded bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50">{ttsLoading ? "Đang đọc AI..." : "Tạo MP3 AI"}</button></div></div>
            <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs"><span className="text-slate-300">📂 Hoặc chọn file MP3 từ máy:</span><input type="file" accept="audio/*" onChange={uploadMp3} disabled={ttsLoading} className="max-w-[200px] text-xs text-amber-400" /></div>
            <input value={audioUrl} onChange={(e) => setAudioUrl(e.target.value)} placeholder="Link MP3 (tự điền sau khi tạo AI hoặc dán URL)" className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-sm" /><button className="w-full rounded bg-emerald-500 py-2 text-sm font-bold text-slate-950">Thêm chương</button></form>
        </div>
        <div className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2"><h2 className="font-bold text-white">Danh sách đầu sách ({books.length})</h2>{books.map((b) => <div key={b.id} className="flex items-center justify-between border-b border-slate-800 py-2 text-xs"><span><b>{b.title}</b> ({b.access_type.toUpperCase()})</span><button onClick={async () => { if (confirm("Xóa sách này và toàn bộ chương?")) { await supabase.from("books").delete().eq("id", b.id); void load(); } }} className="rounded bg-rose-600/20 px-2.5 py-1 font-bold text-rose-400 hover:bg-rose-600 hover:text-white">Xóa sách</button></div>)}</div><div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2"><h2 className="font-bold text-white">Danh sách chương ({chapters.length})</h2>{chapters.map((ch) => <div key={ch.id} className="flex items-center justify-between border-b border-slate-800 py-2 text-xs"><span className="truncate pr-2">[Sách #{ch.book_id}] <b>{ch.title}</b></span><button onClick={async () => { if (confirm("Xóa chương này?")) { await supabase.from("chapters").delete().eq("id", ch.id); void load(); } }} className="shrink-0 rounded bg-rose-600/20 px-2.5 py-1 font-bold text-rose-400 hover:bg-rose-600 hover:text-white">Xóa chương</button></div>)}</div></div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2"><h2 className="font-bold text-amber-400">Duyệt đơn VIP ({orders.length})</h2>{orders.map((o) => <div key={o.id} className="flex justify-between border-b border-slate-800 py-2 text-xs"><span>{o.order_code} • {o.plan_type} • {Number(o.amount).toLocaleString("vi-VN")}đ</span>{o.status === "pending" ? <button onClick={() => approve(o)} className="rounded bg-emerald-600 px-3 py-1 font-bold">Kích hoạt VIP</button> : <span className="text-emerald-400">Đã duyệt</span>}</div>)}</div>
      </div>
    </div>
  );
}