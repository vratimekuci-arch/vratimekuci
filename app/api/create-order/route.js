import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { makeSlug, SLUG } from "@/lib/slug";
import { PROMO_PRICE, SHIPPING } from "@/lib/config";
import { isValidEmail, withoutTrunkZero } from "@/lib/validators";
import { sendTelegram } from "@/lib/notify";

async function handle(req) {
  const body = await req.json();
  const {
    slug: clientSlug,
    petName, ownerName,
    phone1Country, phone1, phone2Country, phone2,
    notes, showPhone1, showPhone2, showNotes,
    street, city, municipality, postal, country,
    deliveryPhone, showAddressPublic,
    pageMode, attachmentType, showNameOnTag,
    slotWidthMm, petSize, notifyScan, notifyEmail,
  } = body;

  // Skriveno polje: čovek ga ne vidi, a robot ga popuni. Vraćamo "uspeh" da ne pokušava ponovo.
  if (body.extra) return NextResponse.json({ slug: makeSlug() });

  const tooLong = Object.values(body).some((v) => typeof v === "string" && v.length > 500);
  if (tooLong) return NextResponse.json({ error: "Neki podatak je predugačak." }, { status: 400 });

  const isRoaming = pageMode === "roaming";

  // Obaveštenja o skeniranju su opciona; ako su uključena, email je obavezan.
  const wantsNotify = !!notifyScan;
  if (wantsNotify && !isValidEmail(notifyEmail)) {
    return NextResponse.json({ error: "Upiši ispravan email za obaveštenja.", field: "notifyEmail" }, { status: 400 });
  }

  if (!petName?.trim() || !phone1?.trim()) {
    return NextResponse.json({ error: "Nedostaje ime ljubimca ili telefon" }, { status: 400 });
  }
  if (!ownerName?.trim() || !street?.trim() || !city?.trim() || !postal?.trim() || !deliveryPhone?.trim()) {
    return NextResponse.json({ error: "Nedostaju podaci potrebni kuriru" }, { status: 400 });
  }
  if (attachmentType !== "strap" && !["small", "large"].includes(petSize)) {
    return NextResponse.json({ error: "Izaberi veličinu ljubimca." }, { status: 400 });
  }

  const isStrap = attachmentType === "strap";
  // Širina ogrlice (samo za "Traka za navlačenje"): obavezna, u mm, sa decimalama.
  let resolvedWidth = null;
  if (isStrap) {
    resolvedWidth = parseFloat(slotWidthMm);
    if (!Number.isFinite(resolvedWidth) || resolvedWidth < 5 || resolvedWidth > 100) {
      return NextResponse.json({ error: "Upiši širinu ogrlice (5–100 mm)." }, { status: 400 });
    }
  }

  const db = supabaseAdmin();

  // Koristimo slug koji je klijent već pokazao korisniku kao QR pregled,
  // tako da je fizički odštampan kod uvek tačno onaj koji radi.
  // Ako se (retko) poklopi sa postojećim, probamo par puta sa novim.
  let slug = SLUG.test(clientSlug) ? clientSlug : makeSlug();
  let pet, petErr;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await db
      .from("pets")
      .insert({
        slug,
        pet_name: petName.trim(),
        owner_name: ownerName.trim(),
        phone1_country: phone1Country || "+381",
        phone1: withoutTrunkZero(phone1Country, phone1.trim()),
        phone2_country: phone2Country || "+381",
        phone2: withoutTrunkZero(phone2Country, phone2?.trim() || "") || null,
        notes: notes?.trim() || null,
        show_phone1: !!showPhone1,
        show_phone2: !!showPhone2,
        show_notes: !!showNotes,
        page_mode: isRoaming ? "roaming" : "contact",
        notify_scan: wantsNotify,
        notify_email: wantsNotify ? notifyEmail.trim().toLowerCase() : null,
      })
      .select()
      .single();
    pet = res.data;
    petErr = res.error;
    if (!petErr) break;
    if (petErr.code === "23505") { // duplikat sluga — pokušaj sa novim
      slug = makeSlug();
      continue;
    }
    break;
  }
  if (petErr) return NextResponse.json({ error: petErr.message }, { status: 500 });

  const { error: addrErr } = await db.from("owner_addresses").insert({
    pet_id: pet.id,
    street: street.trim(),
    city: city.trim(),
    municipality: municipality?.trim() || null,
    postal_code: postal.trim(),
    country: country?.trim() || "Srbija",
    contact_phone: deliveryPhone.trim(),
    show_address_public: !!showAddressPublic,
  });
  // Bez adrese ili narudžbine profil nema svrhu: brišemo ga (adresa se briše sama), pa kupac može da pokuša ponovo.
  const undo = async (message) => {
    await db.from("pets").delete().eq("id", pet.id);
    return NextResponse.json({ error: message }, { status: 500 });
  };
  if (addrErr) return undo(addrErr.message);

  const { error: orderErr } = await db.from("orders").insert({
    pet_id: pet.id,
    price: PROMO_PRICE,
    shipping: SHIPPING,
    attachment_type: isStrap ? "strap" : "ring",
    show_name_on_tag: showNameOnTag !== false,
    slot_size: isStrap ? "custom" : petSize === "small" ? "S" : "M", // alkica: S = mala, M = standardna
    slot_width_mm: resolvedWidth,
  });
  if (orderErr) return undo(orderErr.message);

  // Bez adrese i telefona kupca: ti podaci ostaju samo u panelu.
  const tag = isStrap ? `traka za navlačenje, ${resolvedWidth} mm` : `alkica, ${petSize === "small" ? "mala" : "standardna"}`;
  await sendTelegram(`Nova narudžbina: ${petName.trim()}\nPrivezak: ${tag}\n${process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com"}/admin`);

  return NextResponse.json({ slug });
}

// Svaka neočekivana greška (npr. fali env promenljiva u Vercelu) vraća čitljiv JSON
// umesto praznog 500 odgovora, da forma može da prikaže pravi uzrok.
export async function POST(req) {
  try {
    return await handle(req);
  } catch (e) {
    console.error("create-order error:", e);
    return NextResponse.json({ error: `Server greška: ${e?.message || "nepoznata"}` }, { status: 500 });
  }
}
