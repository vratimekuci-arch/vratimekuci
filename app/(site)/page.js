import HomeClient from "./HomeClient";
import { PROMO_PRICE } from "@/lib/config";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com";

export const metadata = {
  title: "Vrati Me Kući — QR privezak za pse i mačke sa vašim brojem telefona",
  description:
    "QR privezak za ogrlicu koji nalazača odmah odvede na stranicu sa vašim kontaktom. Profil ljubimca je uključen. 3D štampa, plaćanje pouzećem, bez pretplate.",
};

// Strukturirani podaci za Google (proizvod + cena u rezultatima pretrage).
const productLd = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Vrati Me Kući — QR privezak za ljubimca",
  description: metadata.description,
  image: `${SITE_URL}/images/tags/strap-name.png`,
  brand: { "@type": "Brand", name: "Vrati Me Kući" },
  offers: {
    "@type": "Offer",
    price: PROMO_PRICE,
    priceCurrency: "RSD",
    availability: "https://schema.org/InStock",
    url: `${SITE_URL}/naruci`,
  },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} />
      <HomeClient />
    </>
  );
}
