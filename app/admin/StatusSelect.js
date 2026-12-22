"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ORDER_STATUSES } from "@/lib/config";


export default function StatusSelect({ orderId, current }) {
  const [status, setStatus] = useState(current);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function change(e) {
    const value = e.target.value;
    const previous = status;
    setStatus(value);
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: value }),
    }).catch(() => null);
    if (!res?.ok) {
      setStatus(previous);
      alert("Status nije sačuvan. Osveži stranicu i prijavi se ponovo.");
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <select value={status} onChange={change} style={{ width: "auto", opacity: pending ? 0.5 : 1 }}>
      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}
