"use client";
import { useI18n } from "@/lib/i18n";

export default function ScanFooter() {
  const { t } = useI18n();
  return (
    <div className="scanFooter">
      <img src="/logo.png" alt="Vrati Me Kući" className="scanFooterLogo" />
      <p>
        {t.scanMadeOn} <a href="/">vratimekuci.com</a>
      </p>
      <a href="/naruci" className="ghost scanFooterCta">{t.scanFooterCta}</a>
    </div>
  );
}
