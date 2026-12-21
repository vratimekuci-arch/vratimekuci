"use client";
import React from "react";
import { PenLine, Printer, Home as House } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const ICONS = [PenLine, Printer, House];

// Tri koraka kao vizuelne kartice (ranije su bile samo lista u hero delu).
export default function StepsSection() {
  const { t } = useI18n();
  return (
    <section className="steps reveal">
      <div className="sectionhead">
        <span className="sectioneyebrow">{t.stepsEyebrow}</span>
        <h2>{t.stepsTitle}</h2>
      </div>
      <ol className="stepsgrid">
        {t.heroPoints.map((p, i) => {
          const Icon = ICONS[i];
          return (
            <li className="stepcard" key={i}>
              <span className="stepnum">0{i + 1}</span>
              <div className="stepicon"><Icon size={26} /></div>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
