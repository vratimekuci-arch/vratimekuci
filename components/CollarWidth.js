"use client";
import React, { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { decimalOnly } from "@/lib/validators";

// Izbor širine ogrlice (samo za privezak sa prorezom): crtež koji prati izbor,
// dugmad sa čestim širinama i polje za sve ostale. Vrednost je string u milimetrima.
const PRESETS = ["10", "15", "20", "25", "30", "40"];
const RED = "#e2483d";
const INK = "#16130f";

function Drawing({ mm, label }) {
  // Crtež nije u razmeri: visina trake je ograničena da uvek stane u privezak.
  const h = Math.min(100, Math.max(16, (mm || 20) * 2));
  const top = 75 - h / 2;
  const bottom = 75 + h / 2;
  return (
    <svg viewBox="0 0 340 150" className="collarSvg" role="img" aria-label={label}>
      <defs>
        <marker id="cwArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L8 4 L0 8 z" fill={RED} />
        </marker>
      </defs>
      {/* traka ogrlice, prolazi iza priveska */}
      <rect x="98" y={top} width="260" height={h} fill="#2b4a8b" stroke={INK} strokeWidth="2" />
      {/* mera: od gornje do donje ivice */}
      <path d={`M76 ${top}H98M76 ${bottom}H98`} stroke={RED} strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="84" y1={top} x2="84" y2={bottom} stroke={RED} strokeWidth="2.5" markerStart="url(#cwArrow)" markerEnd="url(#cwArrow)" />
      <text x="72" y="81" textAnchor="end" fontSize="17" fontWeight="800" fill={RED}>{mm || "?"} mm</text>
      {/* privezak */}
      <rect x="150" y="13" width="124" height="124" rx="16" fill={INK} />
      <rect x="162" y="25" width="100" height="100" rx="8" fill="#ffd21f" />
      {[[172, 35], [228, 35], [172, 91]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 2} y={y + 2} width="20" height="20" fill="none" stroke={INK} strokeWidth="4" />
          <rect x={x + 8} y={y + 8} width="8" height="8" fill={INK} />
        </g>
      ))}
      <path d="M204 37h8v10h-8zM202 57h10v8h-10zM174 67h12v8h-12zM194 73h8v14h-8zM214 71h14v8h-14zM238 67h12v10h-12zM206 95h12v8h-12zM226 89h8v16h-8zM242 95h8v18h-8zM204 109h10v6h-10zM222 111h12v5h-12z" fill={INK} />
    </svg>
  );
}

export default function CollarWidth({ value, onChange, valid, tried }) {
  const { t, lang } = useI18n();
  const [other, setOther] = useState(value !== "" && !PRESETS.includes(value));
  const [touched, setTouched] = useState(false);
  const showRangeError = other && value !== "" && !valid && (touched || tried);

  return (
    <div className="privacy collarWidth">
      <h4>{t.slotSizeTitle} *</h4>
      <p className="roamingPhoneHint">{t.slotMeasureHelp}</p>

      <Drawing mm={valid ? parseFloat(value) : null} label={t.slotMeasureHelp} />

      <div className="widthChips" role="group" aria-label={t.slotSizeTitle}>
        {PRESETS.map((mm) => {
          const selected = !other && value === mm;
          return (
            <button
              key={mm}
              type="button"
              className={`widthChip ${selected ? "selected" : ""}`}
              aria-pressed={selected}
              onClick={() => { setOther(false); onChange(mm); }}
            >
              <strong>{(mm / 10).toLocaleString(lang)} cm</strong>
              <small>{mm} mm</small>
            </button>
          );
        })}
        <button
          type="button"
          className={`widthChip widthChip--other ${other ? "selected" : ""}`}
          aria-pressed={other}
          onClick={() => { if (!other) { setOther(true); setTouched(false); onChange(""); } }}
        >
          {t.slotOther}
        </button>
      </div>

      {other && (
        <div className="field widthOther">
          <label htmlFor="slotWidthMm">{t.slotOtherLabel} *</label>
          <input
            id="slotWidthMm"
            autoFocus
            className={showRangeError || (tried && !valid) ? "invalid" : undefined}
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(decimalOnly(e.target.value))}
            onBlur={() => setTouched(true)}
            placeholder="22"
          />
          <p className="roamingPhoneHint">{t.slotOtherHint}</p>
        </div>
      )}
      {showRangeError && <p className="slotNeed" role="alert">{t.slotRangeError}</p>}
      {tried && value === "" && <p className="slotNeed" role="alert">{t.slotNeedMeasures}</p>}
    </div>
  );
}
