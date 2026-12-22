import { supabaseAdmin } from "@/lib/supabase-admin";
import { ORDER_STATUSES } from "@/lib/config";
import OrdersView from "./OrdersView";

// KLJUČNO: bez ovoga Next.js statički keširao ovu stranicu (renderovao je JEDNOM na build-u
// i nikad je više ne osvežavao), pa nove narudžbine nisu bile vidljive dok se ponovo ne deploy-uje.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminPage({ searchParams }) {
  const { status } = await searchParams;
  const db = supabaseAdmin();

  const { data: orders, error } = await db
    .from("orders")
    .select("*, pets(*, owner_addresses(*))")
    .order("created_at", { ascending: false });

  const petIds = (orders || []).map((o) => o.pets?.id).filter(Boolean);
  const { data: scans } = petIds.length
    ? await db.from("scan_events").select("pet_id, created_at, lat, lng, accuracy_m, location_at").in("pet_id", petIds)
    : { data: [] };

  return (
    <OrdersView
      orders={orders || []}
      scans={scans || []}
      failed={!!error}
      filter={status === "sve" || ORDER_STATUSES.includes(status) ? status : ORDER_STATUSES[0]}
    />
  );
}
