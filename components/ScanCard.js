"use client";
import React from "react";
import { useI18n } from "@/lib/i18n";

// Kartica na skeniranoj stranici. Klijentska je da bi tekst bio na jeziku telefona
// onoga ko je skenirao (nalazač može biti stranac). Prima SAMO javne podatke.
export default function ScanCard({ pet, place, demo = false }) {
  const { t } = useI18n();
  const notes = demo ? t.scanAllergyNote.replace(/^⚠\s*/, "") : pet.notes;
  const tel1 = pet.phone1 ? `${pet.phone1_country}${pet.phone1}` : "";
  const tel2 = pet.phone2 ? `${pet.phone2_country}${pet.phone2}` : "";

  if (pet.page_mode === "roaming") {
    return (
      <div className="scancard">
        <div className="pplabel">🐾</div>
        <div className="ppname">{t.scanRoamingLabel}</div>
        <p className="scanRoamingP">{t.scanRoamingText.replace("{name}", pet.pet_name)}</p>
        {tel1 && (
          <a className="callbtn callbtnSecondary" href={`tel:${tel1}`}>{t.scanRoamingCall}</a>
        )}
      </div>
    );
  }

  return (
    <div className="scancard">
      <div className="pplabel">{t.scanFoundLabel}</div>
      <div className="ppname">{pet.pet_name}</div>
      {tel1 && (
        <>
          <a className="callbtn" href={`tel:${tel1}`}>
            {t.scanCallPrefix} {pet.owner_name || t.scanOwnerFallback}
          </a>
          <a className="callbtn callbtnGhost" href={`sms:${tel1}`}>{t.scanSms}</a>
        </>
      )}
      {tel2 && <a className="callbtn callbtnSecondary" href={`tel:${tel2}`}>{t.scanCallSecond}</a>}
      {notes && <div className="infoline">⚠ {notes}</div>}
      {place && <div className="infoline">📍 {place}</div>}
      {!tel1 && !tel2 && (
        <p style={{ fontSize: 13.5, color: "#666", textAlign: "center" }}>{t.scanNoContact}</p>
      )}
    </div>
  );
}
