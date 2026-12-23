"use client";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";

export default function ScanFooter({ cta = true }) {
  const { t } = useI18n();
  return (
    <div className="scanFooter">
      <Image src="/logo.png" alt="Vrati Me Kući" className="scanFooterLogo" width={33} height={44} />
      <p>
        {t.scanMadeOn} <a href="/">vratimekuci.com</a>
      </p>
      {cta && <a href="/naruci" className="ghost scanFooterCta">{t.scanFooterCta}</a>}
    </div>
  );
}
