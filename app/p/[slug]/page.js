import { withoutTrunkZero } from "@/lib/validators";
import { NOTIFY_ENABLED } from "@/lib/config";
import { notFound } from "next/navigation";
import Image from "next/image";
import { supabaseAdmin } from "@/lib/supabase-admin";
import ScanFooter from "@/components/ScanFooter";
import ShareLocation from "@/components/ShareLocation";
import ScanCard from "@/components/ScanCard";
import ScanDemoNote from "@/components/ScanDemoNote";

// Trajni demo primer — uvek postoji, bez obzira na bazu, tako da QR na
// početnoj strani uvek stvarno radi i može se isprobati.
const DEMO_PET = {
  pet_name: "Luna", owner_name: "Miloš", page_mode: "contact",
  phone1_country: "+381", phone1: "601234567",
};

export async function generateMetadata({ params }) {
  const slug = String((await params).slug).toLowerCase(); // QR je velikim slovima (manji kod), slug u bazi je malim
  if (slug === "demo") return { title: "Luna — Vrati Me Kući", robots: { index: false, follow: false } };
  const db = supabaseAdmin();
  const { data: pet } = await db.from("pets").select("pet_name").eq("slug", slug).maybeSingle();
  return {
    title: pet ? `${pet.pet_name} — Vrati Me Kući` : "Vrati Me Kući",
    robots: { index: false, follow: false },
  };
}

export const dynamic = "force-dynamic";

function Brand() {
  return (
    <div className="nav">
      <a className="brand" href="/"><Image src="/logo.png" alt="Vrati Me Kući" className="brandlogo" width={40} height={53} priority /> Vrati Me Kući</a>
    </div>
  );
}

export default async function PetPage({ params }) {
  const slug = String((await params).slug).toLowerCase(); // QR je velikim slovima (manji kod), slug u bazi je malim

  if (slug === "demo") {
    return (
      <div>
        <Brand />
        <div className="scanwrap">
          <ScanCard pet={DEMO_PET} demo />
          <ShareLocation demo />
          <ScanDemoNote />
        </div>
        <ScanFooter cta={false} />
      </div>
    );
  }

  const db = supabaseAdmin();
  const { data: pet } = await db.from("pets").select("*").eq("slug", slug).maybeSingle();
  if (!pet) notFound();

  const { data: address } = await db
    .from("owner_addresses")
    .select("city, municipality, country, show_address_public")
    .eq("pet_id", pet.id)
    .maybeSingle();

  // Evidentiraj skeniranje. Namerno se čeka (await) — u serverless okruženju
  // (Vercel) "fire and forget" upis bez čekanja zna povremeno da se izgubi
  // jer se funkcija ugasi čim se stranica pošalje.
  const { data: scanRow } = await db.from("scan_events").insert({ pet_id: pet.id }).select("id").single();

  const isRoaming = pet.page_mode === "roaming";

  // BEZBEDNOST: klijentskoj komponenti ide samo ono što je vlasnik dozvolio —
  // sve što se pošalje kao prop završi u HTML-u stranice.
  const publicPet = {
    pet_name: pet.pet_name,
    // Puno ime služi samo kuriru; nalazač vidi samo prvo ime.
    owner_name: isRoaming ? null : pet.owner_name?.trim().split(/\s+/)[0] || null,
    page_mode: isRoaming ? "roaming" : "contact",
    phone1_country: pet.show_phone1 ? pet.phone1_country : null,
    phone1: pet.show_phone1 && pet.phone1 ? withoutTrunkZero(pet.phone1_country, pet.phone1) : null,
    phone2_country: !isRoaming && pet.show_phone2 ? pet.phone2_country : null,
    phone2: !isRoaming && pet.show_phone2 && pet.phone2 ? withoutTrunkZero(pet.phone2_country, pet.phone2) : null,
    notes: !isRoaming && pet.show_notes ? pet.notes : null,
  };
  const place = !isRoaming && address?.show_address_public
    ? `${address.city}${address.municipality ? `, ${address.municipality}` : ""}, ${address.country}`
    : null;

  const byEmail = NOTIFY_ENABLED && pet.notify_scan && pet.notify_email;
  // Lokacija ide SMS-om samo na broj koji je vlasnik dozvolio da se vidi.
  const smsTel = publicPet.phone1
    ? `${publicPet.phone1_country}${publicPet.phone1}`
    : publicPet.phone2 ? `${publicPet.phone2_country}${publicPet.phone2}` : null;

  return (
    <div>
      <Brand />
      <div className="scanwrap">
        <ScanCard pet={publicPet} place={place} />
        <ShareLocation
          scanId={byEmail ? scanRow?.id : null}
          offerLocation={!isRoaming}
          tel={smsTel}
          petName={pet.pet_name}
        />
      </div>
      <ScanFooter />
    </div>
  );
}
