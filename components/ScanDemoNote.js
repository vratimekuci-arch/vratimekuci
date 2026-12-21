"use client";
import { useI18n } from "@/lib/i18n";

export default function ScanDemoNote() {
  const { t } = useI18n();
  return (
    <>
      <p className="scanDemoNote">{t.scanDemoNote}</p>
      <a href="/naruci" className="primary" style={{ display: "inline-flex", textDecoration: "none" }}>
        {t.scanDemoCta}
      </a>
    </>
  );
}
