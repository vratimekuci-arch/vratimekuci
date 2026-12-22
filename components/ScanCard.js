"use client";
import React from "react";
import { Phone, MessageSquare } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// Kartica na skeniranoj stranici. Klijentska je da bi tekst bio na jeziku telefona
// onoga ko je skenirao (nalazač može biti stranac). Prima SAMO javne podatke.
export default function ScanCard({ pet, place, demo = false }) {
  const { t } = useI18n();
  const notes = demo ? t.scanAllergyNote.replace(/^⚠\s*/, "") : pet.notes;
  // U demou dugmad ne vode nikuda, da niko ne pozove tuđi broj.
  const link = (href) => (demo ? undefined : href);
  const sms = encodeURIComponent(t.smsFound.replace("{name}", pet.pet_name));
  const tel1 = pet.phone1 ? `${pet.phone1_country}${pet.phone1}` : "";
  const tel2 = pet.phone2 ? `${pet.phone2_country}${pet.phone2}` : "";

  if (pet.page_mode === "roaming") {
    return (
      <div className="scancard">
        <div className="pplabel">🐾</div>
        <div className="ppname">{t.scanRoamingLabel}</div>
        <p className="scanRoamingP">{t.scanRoamingText.replace("{name}", pet.pet_name)}</p>
        {tel1 && (
          <a className="callbtn callbtnSecondary" href={`tel:${tel1}`}><Phone size={20} aria-hidden="true" /> {t.scanRoamingCall}</a>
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
          <a className="callbtn" href={link(`tel:${tel1}`)}>
            <Phone size={20} aria-hidden="true" /> {t.scanCallOwner}{pet.owner_name ? ` (${pet.owner_name})` : ""}
          </a>
          <a className="callbtn callbtnGhost" href={link(`sms:${tel1}?&body=${sms}`)}><MessageSquare size={20} aria-hidden="true" /> {t.scanSms}</a>
        </>
      )}
      {tel2 && <a className="callbtn callbtnSecondary" href={`tel:${tel2}`}><Phone size={20} aria-hidden="true" /> {t.scanCallSecond}</a>}
      {notes && <div className="infoline">⚠ {notes}</div>}
      {place && <div className="infoline">📍 {place}</div>}
      {!tel1 && !tel2 && (
        <p className="scanRoamingP">{t.scanNoContact}</p>
      )}
    </div>
  );
}
