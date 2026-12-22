import { NextResponse } from "next/server";
import { qrSvg } from "@/lib/qr-svg.mjs";
import { supabaseAdmin, isAdminEmail } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(req, { params }) {
  // Samo prijavljeni admin sme da preuzme SVG (isti spisak email adresa kao middleware)
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdminEmail(user?.email)) {
    return NextResponse.json({ error: "Nije dozvoljeno" }, { status: 403 });
  }

  const { slug } = await params;
  const db = supabaseAdmin();
  const { data: pet } = await db.from("pets").select("pet_name").eq("slug", slug).single();
  if (!pet) return NextResponse.json({ error: "Nije pronađeno" }, { status: 404 });

  // Domen iz NEXT_PUBLIC_SITE_URL (da QR ne dobije dugačku vercel.app adresu ako admin
  // otvori panel preko nje); ako nije podešeno, koristi adresu sa koje je zatraženo.
  const site = (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/+$/, "");

  const safeName = String(pet.pet_name).replace(/[^a-zA-Z0-9]/g, "");

  return new NextResponse(qrSvg(`${site}/p/${slug}`), {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Disposition": `attachment; filename="${slug}-${safeName || "privezak"}.svg"`,
    },
  });
}
