"use client";
import React from "react";
import { useI18n } from "@/lib/i18n";
import ScanPreview from "@/components/ScanPreview";

export default function HowItWorksSection() {
  const { t } = useI18n();
  return (
    <section className="reveal">
      <div className="pagesection"><h1>{t.navHowItWorks}</h1></div>
      <div className="panel">
        <div className="panelhead"><h2>{t.scanSectionTitle}</h2></div>
        <div className="scanpreviews">
          <ScanPreview mode="contact" />
          <ScanPreview mode="roaming" />
        </div>
        <p className="sectionnote">
          {t.scanSectionNote}
        </p>
      </div>
    </section>
  );
}
