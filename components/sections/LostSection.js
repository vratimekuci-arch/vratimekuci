"use client";
import React from "react";
import { X, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// "Bez priveska / sa priveskom" — pokazuje problem pa rešenje.
export default function LostSection() {
  const { t } = useI18n();
  return (
    <section className="lost reveal">
      <div className="sectionhead">
        <span className="sectioneyebrow">{t.lostEyebrow}</span>
        <h2>{t.lostTitle}</h2>
      </div>
      <div className="lostgrid">
        <div className="lostcol lostcol--without">
          <h3>{t.lostWithoutTitle}</h3>
          <ul>
            {t.lostWithout.map((x, i) => <li key={i}><span className="losticon"><X size={16} strokeWidth={3} /></span>{x}</li>)}
          </ul>
        </div>
        <div className="lostcol lostcol--with">
          <h3>{t.lostWithTitle}</h3>
          <ul>
            {t.lostWith.map((x, i) => <li key={i}><span className="losticon"><Check size={16} strokeWidth={3} /></span>{x}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
