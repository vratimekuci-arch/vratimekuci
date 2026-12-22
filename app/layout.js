import { LanguageProvider } from "@/lib/i18n";
import { Inter, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

// Fontovi se hostuju sa našeg domena (next/font): brže na telefonu, bez skakanja teksta.
const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-body", display: "swap" });
const head = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-head", display: "swap" });

export const viewport = { themeColor: "#fffaf0", width: "device-width", initialScale: 1 };

// PROMENI ako i kad dobiješ pravi domen — bitno za Google i za deljenje linkova.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://vratimekuci.com";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Vrati Me Kući — QR privezak za pse i mačke",
    template: "%s",
  },
  description:
    "QR privezak za ogrlicu koji nalazača odmah odvede na stranicu sa vašim kontaktom. Profil ljubimca je uključen. 3D štampa, plaćanje pouzećem, bez pretplate.",
  keywords: [
    "QR privezak za pse", "QR privezak za mačke", "izgubljen pas", "izgubljena mačka",
    "privezak za ogrlicu", "identifikacija ljubimca", "pronađi ljubimca", "3D štampan privezak",
  ],
  openGraph: {
    title: "Vrati Me Kući — QR privezak za pse i mačke",
    description: "QR privezak koji nalazača odmah odvede na stranicu sa vašim kontaktom.",
    url: SITE_URL,
    siteName: "Vrati Me Kući",
    locale: "sr_RS",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="sr" className={`${inter.variable} ${head.variable}`}>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
