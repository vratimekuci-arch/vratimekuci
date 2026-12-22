import { NextResponse } from "next/server";
import { supabaseAdmin, isAdminEmail } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { ORDER_STATUSES } from "@/lib/config";

export async function POST(req, { params }) {
  // Middleware štiti samo /admin stranice, pa API ruta mora sama da proveri prijavu.
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdminEmail(user?.email)) {
    return NextResponse.json({ error: "Nije dozvoljeno" }, { status: 403 });
  }

  const { id } = await params;
  const { status } = await req.json().catch(() => ({}));
  if (!ORDER_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Nepoznat status" }, { status: 400 });
  }
  const { error } = await supabaseAdmin().from("orders").update({ status }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
