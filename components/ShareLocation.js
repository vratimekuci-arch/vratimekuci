"use client";
import React, { useEffect, useRef, useState } from "react";
import { MapPin, MessageSquare } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { mapsLink } from "@/lib/maps";

// Dugme "Pošalji lokaciju" na skeniranoj stranici. GPS se čita tek kad osoba pritisne dugme
// i dozvoli to u svom telefonu (browser to uvek traži; ne može se uzeti bez dozvole).
// - scanId postoji: vlasnik je uključio mejlove, pa server javlja skeniranje i šalje lokaciju mejlom.
// - bez scanId: nalazač dobija gotovu SMS poruku sa mapom za broj `tel`.
export default function ShareLocation({ scanId, offerLocation = true, tel, petName, demo = false }) {
  const { t } = useI18n();
  const [state, setState] = useState("idle"); // idle | asking | sent | sms | denied | error
  const [smsHref, setSmsHref] = useState("");
  const pinged = useRef(false);

  useEffect(() => {
    if (!scanId || pinged.current) return;
    pinged.current = true;
    fetch("/api/scan/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scanId }),
    }).catch(() => {});
  }, [scanId]);

  if (!offerLocation || (!scanId && !tel && !demo)) return null;

  function share() {
    if (demo) return;
    if (!navigator.geolocation) return setState("error");
    setState("asking");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (!scanId) {
          const map = mapsLink(pos.coords.latitude.toFixed(6), pos.coords.longitude.toFixed(6));
          const text = `${t.smsFound.replace("{name}", petName)} ${t.smsLoc} ${map}`;
          setSmsHref(`sms:${tel}?&body=${encodeURIComponent(text)}`);
          setState("sms"); // poseban dodir: telefoni blokiraju otvaranje SMS-a bez njega
          return;
        }
        try {
          const res = await fetch("/api/scan/location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              scanId,
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            }),
          });
          setState(res.ok ? "sent" : "error");
        } catch {
          setState("error");
        }
      },
      (err) => setState(err.code === 1 ? "denied" : "error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  return (
    <div className="shareLoc">
      {state === "sent" ? (
        <p className="shareLocOk">{t.locSent}</p>
      ) : state === "sms" ? (
        <>
          <p className="shareLocText"><strong>{t.locSmsReady}</strong></p>
          <a className="shareLocBtn" href={smsHref}><MessageSquare size={20} aria-hidden="true" /> {t.locSmsBtn}</a>
        </>
      ) : (
        <>
          <p className="shareLocText">
            <strong>{t.locStrong}</strong> {t.locText}
          </p>
          <button type="button" className="shareLocBtn" onClick={share} disabled={state === "asking"}>
            <MapPin size={20} aria-hidden="true" /> {state === "asking" ? t.locAsking : t.locBtn}
          </button>
          {state === "denied" && <p className="shareLocErr">{t.locDenied}</p>}
          {state === "error" && <p className="shareLocErr">{t.locError}</p>}
        </>
      )}
    </div>
  );
}
