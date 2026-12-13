"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Headphones, ShieldCheck, User } from "lucide-react";
import { createClient } from "@/lib/supabase";

const ICONS: Record<string, any> = { home: Headphones, vip: Crown, auth: User, admin: ShieldCheck };
const DEFAULT_NAV = [
  { id: "home", href: "/", label: "Thư viện", enabled: true },
  { id: "vip", href: "/vip", label: "Gói VIP", enabled: true },
  { id: "auth", href: "/auth", label: "Tài khoản", enabled: true },
  { id: "admin", href: "/admin", label: "Admin", enabled: true },
];

export default function MobileNav() {
  const path = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [nav, setNav] = useState(DEFAULT_NAV);

  useEffect(() => {
    const sb = createClient();
    sb.auth.getUser().then(({ data }) => {
      if (data?.user) { setLoggedIn(true); if (data.user.email?.toLowerCase() === "trieuvu21688@gmail.com") setIsAdmin(true); }
    });
    sb.from("app_settings").select("value").eq("key", "nav_items").maybeSingle().then(({ data }) => {
      if (Array.isArray(data?.value)) setNav(data.value);
    });
  }, []);

  const items = nav.filter((x) => x.enabled && (x.id !== "admin" || isAdmin));
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden border-t border-white/10 bg-[#090d16]/95 backdrop-blur-xl">
      {items.map((it) => {
        const Icon = ICONS[it.id] || Headphones;
        const active = path === it.href;
        const label = it.id === "auth" && !loggedIn ? "Đăng nhập" : it.label;
        return <Link key={it.id} href={it.href} className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${active ? "text-amber-400" : "text-slate-400"}`}><Icon className="h-5 w-5" />{label}</Link>;
      })}
    </nav>
  );
}
