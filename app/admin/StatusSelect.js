"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ORDER_STATUSES } from "@/lib/config";


export default function StatusSelect({ orderId, current }) {
  const [status, setStatus] = useState(current);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function change(value) {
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

  const next = ORDER_STATUSES[ORDER_STATUSES.indexOf(status) + 1];

  return (
    <div className="orderStatus" style={{ opacity: pending ? 0.5 : 1 }}>
      <select aria-label="Status narudžbine" value={status} onChange={(e) => change(e.target.value)}>
        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      {next && <button type="button" className="orderNext" disabled={pending} onClick={() => change(next)}>{next} →</button>}
    </div>
  );
}
