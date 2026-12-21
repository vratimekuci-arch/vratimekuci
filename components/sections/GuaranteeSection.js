"use client";
import React from "react";
import { ShieldCheck, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// Garancija: pouzeće + besplatna zamena + bez pretplate (sve iz postojećih uslova).
export default function GuaranteeSection() {
  const { t } = useI18n();
  return (
    <section className="guarantee reveal">
      <div className="guaranteeseal" aria-hidden="true"><ShieldCheck size={56} strokeWidth={1.8} /></div>
      <div>
        <span className="sectioneyebrow">{t.guaranteeEyebrow}</span>
        <h2>{t.guaranteeTitle}</h2>
        <ul>
          {t.guaranteePoints.map((x, i) => <li key={i}><Check size={18} strokeWidth={3} /> {x}</li>)}
        </ul>
      </div>
    </section>
  );
}
