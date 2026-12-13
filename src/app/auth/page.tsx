"use client";
import React, { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
export default function AuthPage() {
  const supabase = createClient();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [isUp, setIsUp] = useState(false); const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const { error } = isUp ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (error) setMsg(error.message); else window.location.href = "/";
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
      <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex justify-between"><h1 className="text-lg font-bold text-amber-400">{isUp ? "Đăng ký" : "Đăng nhập"}</h1><Link href="/" className="text-xs text-slate-400">← Trang chủ</Link></div>
        {msg && <p className="text-xs text-rose-400">{msg}</p>}
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm" />
        <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu (>= 6 ký tự)" className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm" />
        <button className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-slate-950">{isUp ? "Tạo tài khoản" : "Đăng nhập"}</button>
        <button type="button" onClick={() => setIsUp(!isUp)} className="w-full text-xs text-slate-400">{isUp ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký"}</button>
      </form>
    </div>
  );
}