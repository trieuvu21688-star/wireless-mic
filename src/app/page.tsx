"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Crown, Flame, Headphones, Lock, Play, Search, ShieldCheck, Sparkles, User, X } from "lucide-react";
import { createClient } from "@/lib/supabase";
import AudioPlayer, { ActiveTrack } from "@/components/AudioPlayer";

export default function HomePage() {
  const supabase = createClient();
  const [cats, setCats] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [latestRecs, setLatestRecs] = useState<any[]>([]);
  const [selBook, setSelBook] = useState<any>(null);
  const [chapters, setChapters] = useState<any[]>([]);
  const [selCat, setSelCat] = useState(0);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<any>(null);
  const [isVip, setIsVip] = useState(false);
  const [progMap, setProgMap] = useState<Record<number, any>>({});
  const [track, setTrack] = useState<ActiveTrack | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: c }, { data: b }, { data: auth }] = await Promise.all([
        supabase.from("categories").select("*").order("id"),
        supabase.from("books").select("*").order("id", { ascending: false }),
        supabase.auth.getUser(),
      ]);
      if (c) setCats(c);
      if (b) setBooks(b);
      const { data: recs } = await supabase.from("chapters").select("*, books(title, author, cover_url, bgm_url)").ilike("audio_url", "%/rec-%").order("id", { ascending: false }).limit(6);
      if (recs) setLatestRecs(recs);
      if (auth?.user) {
        setUser(auth.user); if (auth.user.email?.toLowerCase() === "trieuvu21688@gmail.com") setIsVip(true);
        const [{ data: sub }, { data: pr }] = await Promise.all([
          supabase.from("subscriptions").select("*").eq("user_id", auth.user.id).maybeSingle(),
          supabase.from("listening_progress").select("*").eq("user_id", auth.user.id),
        ]);
        if (sub && sub.plan_type !== "free" && (!sub.expires_at || new Date(sub.expires_at) > new Date())) setIsVip(true);
        if (pr) { const m: Record<number, any> = {}; pr.forEach((x: any) => { m[x.book_id] = x; }); setProgMap(m); }
      }
    })();
  }, []);

  async function openBook(b: any) {
    setSelBook(b);
    const { data } = await supabase.from("chapters").select("*").eq("book_id", b.id).order("chapter_number");
    setChapters(data || []);
  }

  function playPrev() {
    if (!track || chapters.length === 0) return;
    const idx = chapters.findIndex((c) => c.id === track.chapterId);
    if (idx > 0) {
      const b = books.find((x) => x.id === track.bookId) || selBook;
      if (b) playCh(b, chapters[idx - 1]);
    }
  }
  function playNext() {
    if (!track || chapters.length === 0) return;
    const idx = chapters.findIndex((c) => c.id === track.chapterId);
    if (idx >= 0 && idx + 1 < chapters.length) {
      const b = books.find((x) => x.id === track.bookId) || selBook;
      if (b) playCh(b, chapters[idx + 1]);
    }
  }
  function playCh(b: any, ch: any) {
    if (b.access_type === "vip" && !ch.is_preview && !isVip) { alert("Chương này dành cho Hội viên VIP!"); return; }
    const sv = progMap[b.id];
    setTrack({ bookId: b.id, bookTitle: b.title, coverUrl: b.cover_url, author: b.author, chapterId: ch.id, chapterTitle: ch.title, audioUrl: ch.audio_url, bgmUrl: b.bgm_url, content: ch.content, initialPos: sv?.chapter_id === ch.id ? sv.position_seconds : 0 });
  }

  const filtered = books.filter((b) => (selCat === 0 || b.category_id === selCat) && (!search || b.title.toLowerCase().includes(search.toLowerCase()) || b.author.toLowerCase().includes(search.toLowerCase())));
  const hero = books[0];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 pb-32">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090d16]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-lg"><Headphones className="h-5 w-5" /></div>
            <span className="text-xl font-black text-white">SachNoi<span className="text-amber-400">Pro</span></span>
          </Link>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm tên sách, tác giả..." className="w-full rounded-full border border-white/10 bg-white/5 pl-10 pr-4 py-1.5 text-sm text-white focus:border-amber-400 focus:outline-none" />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <Link href="/vip" className="flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-2 text-slate-950 shadow"><Crown className="h-3.5 w-3.5" />{isVip ? "VIP" : "Nâng cấp VIP"}</Link>
            {user?.email?.toLowerCase() === "trieuvu21688@gmail.com" && <Link href="/admin" className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-400"><ShieldCheck className="h-3.5 w-3.5" />Admin</Link>}
            {user ? <button onClick={async () => { await supabase.auth.signOut(); window.location.reload(); }} className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-slate-300 hover:text-rose-400">Đăng xuất</button> : <Link href="/auth" className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-white"><User className="h-3.5 w-3.5" />Đăng nhập</Link>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-6 space-y-8">
        {hero && !search && selCat === 0 && (
          <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-[#131b2e] to-amber-950/30 p-6 md:p-8 shadow-2xl">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <img src={hero.cover_url || "https://picsum.photos"} alt={hero.title} className="h-52 w-36 rounded-2xl object-cover shadow-2xl ring-1 ring-white/20 shrink-0" />
              <div className="space-y-3 text-center md:text-left">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-1 text-xs font-bold text-amber-300"><Sparkles className="h-3.5 w-3.5" />Sách nói nổi bật</span>
                <h1 className="text-2xl md:text-4xl font-black text-white">{hero.title}</h1>
                <p className="text-xs md:text-sm text-amber-400 font-semibold">Tác giả: {hero.author} • {hero.narrator || "Giọng đọc AI"}</p>
                <p className="max-w-2xl text-xs md:text-sm text-slate-300 line-clamp-2">{hero.description || "Khám phá tri thức mọi lúc mọi nơi."}</p>
                <button onClick={() => openBook(hero)} className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300"><Play className="h-4 w-4 fill-slate-950" />Nghe ngay</button>
              </div>
            </div>
          </section>
        )}

        {latestRecs.length > 0 && (
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-rose-400">🎙️ Bản ghi âm mới nhất ({latestRecs.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {latestRecs.map((r) => (
                <div key={r.id} onClick={() => setTrack({ bookId: r.book_id, bookTitle: r.books?.title || "Ghi âm", coverUrl: r.books?.cover_url || "https://picsum.photos", author: r.books?.author || "Admin", chapterId: r.id, chapterTitle: r.title, audioUrl: r.audio_url, bgmUrl: r.books?.bgm_url })} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-rose-500/20 bg-rose-950/10 p-3 hover:border-rose-400 transition">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow"><Play className="h-4 w-4 fill-white ml-0.5" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-white">{r.title}</p><p className="truncate text-xs text-slate-400">{r.books?.title || "Ghi âm & Podcast"}</p></div>
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-white"><Flame className="h-5 w-5 text-amber-400" />Thư viện Sách Nói ({filtered.length})</h2>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[{ id: 0, name: "Tất cả" }, ...cats].map((c) => <button key={c.id} onClick={() => setSelCat(c.id)} className={`rounded-full px-4 py-1.5 text-xs font-bold whitespace-nowrap ${selCat === c.id ? "bg-amber-400 text-slate-950" : "border border-white/10 bg-white/5 text-slate-300"}`}>{c.name}</button>)}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((b) => (
            <div key={b.id} onClick={() => openBook(b)} className="group cursor-pointer rounded-2xl border border-white/5 bg-white/[0.03] p-3 transition hover:-translate-y-1 hover:border-amber-400/50 hover:bg-white/[0.06]">
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-slate-800">
                <img src={b.cover_url || `https://picsum.photos{b.id}/400/600`} alt={b.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                <span className={`absolute top-2 right-2 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${b.access_type === "vip" ? "bg-amber-400 text-slate-950" : "bg-emerald-500 text-slate-950"}`}>{b.access_type}</span>
                {progMap[b.id] && <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold text-amber-400">Đang nghe</span>}
              </div>
              <h3 className="mt-3 line-clamp-1 text-sm font-bold text-white group-hover:text-amber-400">{b.title}</h3>
              <p className="line-clamp-1 text-xs text-slate-400">{b.author}</p>
            </div>
          ))}
        </div>

        {selBook && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
            <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#0f1626] p-6 space-y-5 shadow-2xl">
              <button onClick={() => setSelBook(null)} className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-slate-300 hover:text-white"><X className="h-4 w-4" /></button>
              <div className="flex flex-col sm:flex-row gap-5">
                <img src={selBook.cover_url || `https://picsum.photos{selBook.id}/400/600`} alt={selBook.title} className="h-44 w-32 rounded-2xl object-cover shadow-xl mx-auto sm:mx-0 shrink-0" />
                <div className="space-y-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${selBook.access_type === "vip" ? "bg-amber-400 text-slate-950" : "bg-emerald-500 text-slate-950"}`}>{selBook.access_type === "vip" ? "Hội viên VIP" : "Miễn phí"}</span>
                  <h2 className="text-xl font-black text-white">{selBook.title}</h2>
                  <p className="text-xs font-semibold text-amber-400">Tác giả: {selBook.author}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{selBook.description}</p>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-white"><BookOpen className="h-4 w-4 text-amber-400" />Danh sách chương ({chapters.length})</h3>
                {chapters.map((ch, idx) => {
                  const locked = selBook.access_type === "vip" && !ch.is_preview && !isVip;
                  return (
                    <div key={ch.id} onClick={() => playCh(selBook, ch)} className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] p-3.5 hover:border-amber-400/50">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${locked ? "bg-slate-800 text-amber-400" : "bg-emerald-500/20 text-emerald-400"}`}>{locked ? <Lock className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</div>
                        <div><p className="text-sm font-bold text-white">{ch.title}</p><p className="text-[11px] text-slate-400">Phần {idx + 1}</p></div>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{locked ? "VIP" : "Nghe"}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
      <AudioPlayer track={track} onClose={() => setTrack(null)} onPrev={chapters.findIndex((c) => c.id === track?.chapterId) > 0 ? playPrev : undefined} onNext={chapters.findIndex((c) => c.id === track?.chapterId) < chapters.length - 1 ? playNext : undefined} />
    </div>
  );
}
