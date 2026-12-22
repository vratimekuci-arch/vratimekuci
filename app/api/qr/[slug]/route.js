import { NextResponse } from "next/server";
import QRCode from "qrcode";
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
  const site = (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/^https?:\/\//, "").replace(/\/+$/, "");
  // Bez "https://" — kraći tekst znači manje kockica.
  let text = `${site}/p/${slug}`;
  // VELIKA SLOVA: QR tada koristi "alphanumeric" režim koji je gušći od običnog teksta,
  // pa 6-slovni slug staje u mali QR (25x25, verzija 2) i sa jakom ispravkom grešaka. Stranica /p/[slug]
  // zato slug poredi malim slovima. Domen je neosetljiv na velika slova.
  const upper = text.toUpperCase();
  if (/^[0-9A-Z $%*+\-./:]+$/.test(upper)) text = upper;

  // Nivo ispravke grešaka "Q" (~25%): privezak se grebe i prlja, a mora i tada da se čita.
  const qr = QRCode.create(text, { errorCorrectionLevel: "Q" });
  const size = qr.modules.size;
  const get = (row, col) => qr.modules.get(row, col);

  let d = "";
  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (get(row, col)) {
        const runStart = col;
        while (col < size && get(row, col)) col++;
        const runLen = col - runStart;
        d += `M${runStart} ${row}h${runLen}v1h${-runLen}z`;
      } else {
        col++;
      }
    }
  }

  const safeName = String(pet.pet_name).replace(/[^a-zA-Z0-9]/g, "");

  // Čist SVG: jedan <path>, bez <rect>, bez <image>, bez teksta.
  const combined = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path d="${d}"/></svg>`;

  return new NextResponse(combined, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Content-Disposition": `attachment; filename="${slug}-${safeName || "privezak"}.svg"`,
    },
  });
}
