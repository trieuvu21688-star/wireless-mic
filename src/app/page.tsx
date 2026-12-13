"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Headphones, Lock, Play, Search, ShieldCheck, User } from "lucide-react";
import { createClient } from "@/lib/supabase";
import AudioPlayer, { ActiveTrack } from "@/components/AudioPlayer";
export default function HomePage() {
  const supabase = createClient();
  const [cats, setCats] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [selBook, setSelBook] = useState<any>(null);
  const [chapters, setChapters] = useState<any[]>([]);
  const [selCat, setSelCat] = useState(0);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isVip, setIsVip] = useState(false);
  const [track, setTrack] = useState<ActiveTrack | null>(null);
  useEffect(() => {
    (async () => {
      const [{ data: c }, { data: b }, { data: auth }] = await Promise.all([supabase.from("categories").select("*"), supabase.from("books").select("*").order("id", { ascending: false }), supabase.auth.getUser()]);
      if (c) setCats(c); if (b) setBooks(b);
      if (auth?.user) {
        setUser(auth.user);
        const { data: sub } = await supabase.from("subscriptions").select("*").eq("user_id", auth.user.id).maybeSingle();
        if (sub && sub.plan_type !== "free" && (!sub.expires_at || new Date(sub.expires_at) > new Date())) setIsVip(true);
      }
    })();
  }, []);
  async function openBook(b: any) { setSelBook(b); const { data } = await supabase.from("chapters").select("*").eq("book_id", b.id).order("chapter_number"); setChapters(data || []); }
  function playCh(b: any, ch: any) { if (b.access_type === "vip" && !ch.is_preview && !isVip) { alert("Vui lòng nâng cấp VIP để nghe chương này!"); return; } setTrack({ bookId: b.id, bookTitle: b.title, coverUrl: b.cover_url, author: b.author, chapterId: ch.id, chapterTitle: ch.title, audioUrl: ch.audio_url }); }
  const filtered = books.filter((b) => (selCat === 0 || b.category_id === selCat) && (!search || b.title.toLowerCase().includes(search.toLowerCase())));
  return (
    <div className="min-h-screen bg-slate-950 text-white pb-28">
      <header className="border-b border-slate-800 bg-slate-950 p-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xl font-extrabold text-amber-400"><Headphones />SachNoiPro</div>
          <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm sách..." className="w-full rounded-full bg-slate-900 border border-slate-800 pl-9 pr-4 py-1.5 text-sm" /></div>
          <div className="flex gap-2 text-xs font-bold">
            <Link href="/vip" className="rounded-full bg-amber-500 px-3 py-2 text-slate-950 flex items-center gap-1"><Crown className="h-4 w-4" />{isVip ? "VIP" : "Nâng cấp VIP"}</Link>
            {user?.email?.toLowerCase() === "trieuvu21688@gmail.com" && <Link href="/admin" className="rounded-full bg-slate-800 px-3 py-2 flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-emerald-400" />Admin</Link>}
            {user ? (<button onClick={async () => { await supabase.auth.signOut(); window.location.reload(); }} className="rounded-full bg-slate-800 px-3 py-2 text-rose-400 hover:bg-slate-700">Đăng xuất ({user.email?.split("@")[0]})</button>) : (<Link href="/auth" className="rounded-full bg-slate-800 px-3 py-2 flex items-center gap-1"><User className="h-4 w-4" />Đăng nhập</Link>)}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 space-y-6">
        <div className="flex gap-2 overflow-x-auto">{[{ id: 0, name: "Tất cả" }, ...cats].map((c) => <button key={c.id} onClick={() => setSelCat(c.id)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${selCat === c.id ? "bg-amber-500 text-slate-950" : "bg-slate-900 text-slate-300"}`}>{c.name}</button>)}</div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{filtered.map((b) => (
          <div key={b.id} onClick={() => openBook(b)} className="cursor-pointer rounded-2xl border border-slate-800 bg-slate-900 p-3 hover:border-amber-500">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl"><img src={b.cover_url || "https://unsplash.com"} alt={b.title} className="h-full w-full object-cover" /><span className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${b.access_type === "vip" ? "bg-amber-500 text-slate-950" : "bg-emerald-500 text-slate-950"}`}>{b.access_type}</span></div>
            <h3 className="mt-2 font-bold text-sm truncate">{b.title}</h3><p className="text-xs text-slate-400 truncate">{b.author}</p>
          </div>
        ))}</div>
        {selBook && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
            <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
              <div className="flex justify-between"><h2 className="text-lg font-bold">{selBook.title}</h2><button onClick={() => setSelBook(null)} className="rounded bg-slate-800 px-3 py-1 text-xs">Đóng</button></div>
              <p className="text-xs text-slate-300">{selBook.description}</p>
              <div className="space-y-2">{chapters.map((ch) => { const locked = selBook.access_type === "vip" && !ch.is_preview && !isVip; return <div key={ch.id} onClick={() => playCh(selBook, ch)} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3 hover:border-amber-500"><span className="flex items-center gap-2 text-sm">{locked ? <Lock className="h-4 w-4 text-amber-500" /> : <Play className="h-4 w-4 text-emerald-400" />}{ch.title}</span><span className="text-xs text-slate-400">{locked ? "VIP" : "Nghe"}</span></div>; })}</div>
            </div>
          </div>
        )}
      </main>
      <AudioPlayer track={track} onClose={() => setTrack(null)} />
    </div>
  );
}