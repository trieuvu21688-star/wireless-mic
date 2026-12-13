"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Headphones, ShieldCheck, User } from "lucide-react";
import { createClient } from "@/lib/supabase";

export default function MobileNav() {
  const path = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (data?.user) { setLoggedIn(true); if (data.user.email?.toLowerCase() === "trieuvu21688@gmail.com") setIsAdmin(true); }
    });
  }, []);
  const items = [
    { href: "/", label: "Thư viện", icon: Headphones, show: true },
    { href: "/vip", label: "Gói VIP", icon: Crown, show: true },
    { href: "/auth", label: loggedIn ? "Tài khoản" : "Đăng nhập", icon: User, show: true },
    { href: "/admin", label: "Admin", icon: ShieldCheck, show: isAdmin },
  ].filter((x) => x.show);
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden border-t border-white/10 bg-[#090d16]/95 backdrop-blur-xl">
      {items.map((it) => { const Icon = it.icon; const active = path === it.href; return <Link key={it.href} href={it.href} className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${active ? "text-amber-400" : "text-slate-400"}`}><Icon className="h-5 w-5" />{it.label}</Link>; })}
    </nav>
  );
}
