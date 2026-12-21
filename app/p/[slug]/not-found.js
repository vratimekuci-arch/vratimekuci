"use client";
import { useI18n } from "@/lib/i18n";

export default function PetNotFound() {
  const { t } = useI18n();
  return (
    <div className="panel" style={{ marginTop: 60, textAlign: "center" }}>
      <p>{t.scanNotFound}</p>
      <a href="/" className="ghost" style={{ display: "inline-block", textDecoration: "none" }}>vratimekuci.com</a>
    </div>
  );
}
