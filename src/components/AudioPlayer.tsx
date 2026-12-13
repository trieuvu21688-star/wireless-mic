"use client";
import React, { useEffect, useRef, useState } from "react";
import { SkipBack, SkipForward, Play, Pause, RotateCcw, RotateCw, Moon, X } from "lucide-react";
import { createClient } from "@/lib/supabase";
export type ActiveTrack = { bookId: number; bookTitle: string; coverUrl: string; author: string; chapterId: number; chapterTitle: string; audioUrl: string; bgmUrl?: string; content?: string; initialPos?: number };
export default function AudioPlayer({ track, onClose, onNext, onPrev }: { track: ActiveTrack | null; onClose: () => void; onNext?: () => void; onPrev?: () => void }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const [sleep, setSleep] = useState(0);
  const [err, setErr] = useState("");
  const [bgm, setBgm] = useState(false);
  const [bgmVol, setBgmVol] = useState(0.2);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmRef = useRef<{ ctx: AudioContext; timer: any } | null>(null);
  useEffect(() => {
    if (track?.bgmUrl) { if (bgmRef.current) { clearInterval(bgmRef.current.timer); bgmRef.current.ctx.close().catch(() => {}); bgmRef.current = null; } const ba = bgmAudioRef.current; if (ba) { ba.volume = bgmVol; if (bgm && playing) { if (ba.src !== track.bgmUrl) ba.src = track.bgmUrl; ba.play().catch(() => {}); } else { ba.pause(); } } return; }
    if (!bgm || !playing) {
      if (bgmRef.current) { clearInterval(bgmRef.current.timer); bgmRef.current.ctx.close().catch(() => {}); bgmRef.current = null; }
      return;
    }
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];
    let idx = 0;
    const playPad = () => {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = notes[idx++ % notes.length];
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 3.8);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 4);
    };
    playPad();
    const timer = setInterval(playPad, 3500);
    bgmRef.current = { ctx, timer };
    return () => { clearInterval(timer); ctx.close().catch(() => {}); bgmRef.current = null; };
  }, [bgm, playing, bgmVol, track]);
  const supabase = createClient();
  const speakNow = () => { if (!track) return; if (!("speechSynthesis" in window)) { setErr("Trình duyệt không hỗ trợ đọc tự động"); return; } window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(`Đang phát sách ${track.bookTitle}. ${track.chapterTitle}`); const vs = window.speechSynthesis.getVoices(); const vi = vs.find(v => v.lang.includes("vi")); if (vi) u.voice = vi; window.speechSynthesis.speak(u); setErr("Đang đọc bằng giọng AI trình duyệt..."); };
  useEffect(() => {
    if (!track || !ref.current) return; if (!track.audioUrl) { speakNow(); return; }
    const a = ref.current; a.src = track.audioUrl; a.currentTime = track.initialPos || 0; a.playbackRate = rate;
    setErr(""); a.play().then(() => setPlaying(true)).catch((e) => { setPlaying(false); setErr("Bấm nút Play màu vàng để bắt đầu nghe (" + e.name + ")"); });
  }, [track]);
  useEffect(() => { if (sleep <= 0) return; const t = setTimeout(() => { ref.current?.pause(); setPlaying(false); setSleep(0); }, sleep * 60000); return () => clearTimeout(t); }, [sleep]);
  if (!track) return null;
  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return (
    <div className="fixed bottom-0 inset-x-0 z-50 border-t border-slate-800 bg-slate-950/95 p-3 text-white">
      <audio ref={bgmAudioRef} loop preload="auto" />
      <audio ref={ref} preload="auto" onError={() => { setErr("Link MP3 mẫu bị chặn — Bấm nút xanh 🔊 Đọc AI bên phải để nghe ngay!"); }} onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onEnded={() => { setPlaying(false); if (onNext) onNext(); }} />
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-amber-400">{track.chapterTitle}</p><p className="truncate text-xs text-slate-400">{err ? <span className="text-rose-400 font-semibold">{err}</span> : track.bookTitle}</p></div>
        <div className="flex items-center gap-4">
          <button onClick={onPrev} disabled={!onPrev} className="text-slate-300 hover:text-amber-400 disabled:opacity-30"><SkipBack className="h-4 w-4" /></button><button onClick={() => { if (ref.current) ref.current.currentTime = Math.max(0, ref.current.currentTime - 15); }} className="text-xs flex items-center gap-1"><RotateCcw className="h-4 w-4" />15s</button>
          <button onClick={() => { if (!ref.current) return; if (playing) { ref.current.pause(); setPlaying(false); } else { ref.current.play(); setPlaying(true); } }} className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-slate-950">{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
          <button onClick={() => { if (ref.current) ref.current.currentTime = Math.min(dur, ref.current.currentTime + 15); }} className="text-xs flex items-center gap-1">15s<RotateCw className="h-4 w-4" /></button><button onClick={onNext} disabled={!onNext} className="text-slate-300 hover:text-amber-400 disabled:opacity-30"><SkipForward className="h-4 w-4" /></button>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span>{fmt(cur)} / {fmt(dur)}</span>
          <button onClick={() => { const n = rate >= 2 ? 0.75 : rate + 0.25; setRate(n); if (ref.current) ref.current.playbackRate = n; }} className="rounded bg-slate-800 px-2 py-1 font-bold text-amber-400">{rate}x</button>
          <button onClick={() => setSleep((p) => (p === 0 ? 15 : p === 15 ? 30 : 0))} className="rounded bg-slate-800 px-2 py-1 flex items-center gap-1"><Moon className="h-3 w-3" />{sleep > 0 ? sleep + "p" : "Ngủ"}</button>
          <button onClick={() => setBgm(!bgm)} className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-bold ${bgm ? "border-amber-400 bg-amber-500/20 text-amber-300" : "border-white/10 bg-white/5 text-slate-300"}`}>🎵 {bgm ? "Nhạc nền" : "Nhạc nền"}</button>{bgm && <input type="range" min={0.05} max={0.8} step={0.05} value={bgmVol} onChange={(e) => setBgmVol(Number(e.target.value))} title="Âm lượng nhạc nền" className="w-14 accent-amber-400 cursor-pointer" />}
          <button onClick={speakNow} className="rounded bg-emerald-600 px-2 py-1 font-bold text-white hover:bg-emerald-500">🔊 Đọc AI</button>
          <button onClick={onClose} className="p-1 text-slate-400"><X className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}