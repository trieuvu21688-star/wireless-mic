"use client";
import React, { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
export default function VipPage() {
  const supabase = createClient();
  const [order, setOrder] = useState<any>(null);
  async function buy(plan_type: string, amount: number, name: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { alert("Vui lòng đăng nhập!"); window.location.href = "/auth"; return; }
    const order_code = "VIP" + Date.now().toString().slice(-6);
    await supabase.from("payment_orders").insert({ user_id: user.id, order_code, plan_type, amount });
    setOrder({ order_code, amount, name });
  }
  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex justify-between"><h1 className="text-2xl font-bold text-amber-400">Nâng cấp Hội viên VIP</h1><Link href="/" className="rounded bg-slate-800 px-3 py-1.5 text-xs">← Trang chủ</Link></div>
        <div className="grid gap-4 md:grid-cols-3">{[{ id: "monthly", name: "VIP 1 Tháng", price: 49000 }, { id: "yearly", name: "VIP 1 Năm", price: 399000 }, { id: "lifetime", name: "VIP Trọn Đời", price: 999000 }].map((p) => (
          <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-3"><h2 className="font-bold">{p.name}</h2><p className="text-2xl font-extrabold text-amber-400">{p.price.toLocaleString("vi-VN")}đ</p><button onClick={() => buy(p.id, p.price, p.name)} className="w-full rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950">Chọn gói</button></div>
        ))}</div>
        {order && (
          <div className="rounded-2xl border border-amber-500 bg-slate-900 p-6 text-center space-y-3">
            <p className="text-base font-bold text-amber-400">Quét mã VietQR để thanh toán gói {order.name}</p>
            <p className="text-xs text-slate-300">Số tiền: <b>{order.amount.toLocaleString("vi-VN")}đ</b> • Nội dung CK: <b className="text-emerald-400">{order.order_code}</b></p>
            <img src={`https://vietqr.io{order.amount}&addInfo=${order.order_code}`} alt="VietQR" className="mx-auto h-56 rounded-xl bg-white p-2 shadow-lg" />
            <p className="text-xs text-slate-400">Giữ nguyên nội dung chuyển khoản <b className="text-white">{order.order_code}</b>, Admin sẽ kích hoạt VIP ngay sau khi nhận được tiền.</p>
          </div>
        )}
      </div>
    </div>
  );
}