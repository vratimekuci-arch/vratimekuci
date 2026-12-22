"use client";
import React, { useState, useEffect, useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { COUNTRIES } from "@/lib/countries";
import { lettersOnly, digitsOnly, withoutTrunkZero, isValidEmail, suggestEmail } from "@/lib/validators";
import CollarWidth from "@/components/CollarWidth";
import { makeSlug } from "@/lib/slug";
import { REGULAR_PRICE, PROMO_PRICE, CONTACT_EMAIL, NOTIFY_ENABLED } from "@/lib/config";
import TagIcon from "@/components/TagIcon";
import QrImg from "@/components/QrImg";


const empty = {
  petName: "", ownerName: "",
  phone1Country: "+381", phone1: "",
  phone2Country: "+381", phone2: "",
  notes: "",
  showPhone1: true, showPhone2: true, showNotes: true,
  street: "", city: "", municipality: "", postal: "", country: "Srbija",
  deliveryPhone: "", courierSame: true, showAddressPublic: false,
  pageMode: "contact",
  attachmentType: "ring",
  showNameOnTag: true,
  notifyScan: false,
  notifyEmail: "",
  slotWidthMm: "",
  extra: "", // skriveno polje za robote
  petSize: "", // "small" | "large", samo za alkicu
};

export default function OrderPage() {
  const { t } = useI18n();
  const [form, setForm] = useState(empty);
  const [step, setStep] = useState("form");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [origin, setOrigin] = useState("");
  const [tried, setTried] = useState(false); // posle prvog klika na "Poruči" obeleži prazna obavezna polja

  // Generišemo slug ODMAH kad se stranica učita — isti taj kod ostaje
  // do kraja, tako da je QR koji korisnik vidi tačno onaj koji se štampa.
  const [slug, setSlug] = useState("");
  useEffect(() => {
    setSlug(makeSlug());
    setOrigin(window.location.origin);
  }, []);

  // Isti opseg (5–100 mm) proverava i /api/create-order
  const slotWidth = parseFloat(form.slotWidthMm);
  const strapMeasuresOk = form.attachmentType !== "strap" || (slotWidth >= 5 && slotWidth <= 100);

  const petSizeOk = form.attachmentType !== "ring" || form.petSize !== "";

  const emailRef = useRef(null);
  const notifyEmailValid = isValidEmail(form.notifyEmail);
  const emailSuggestion = form.notifyScan && notifyEmailValid ? suggestEmail(form.notifyEmail) : null;
  const notifyEmailOk = !form.notifyScan || (notifyEmailValid && !emailSuggestion);

  const canSubmit = form.petName.trim() && form.phone1.trim() &&
    form.ownerName.trim() && form.street.trim() && form.city.trim() && form.postal.trim() &&
    (form.courierSame || form.deliveryPhone.trim()) &&
    strapMeasuresOk && petSizeOk && notifyEmailOk;

  const liveUrl = origin && slug ? `${origin}/p/${slug}` : "";

  // Crven okvir samo za obavezna polja koja su ostala prazna posle pokušaja slanja.
  const miss = (key) => (tried && !form[key].trim() ? "invalid" : undefined);

  async function submit() {
    if (!canSubmit) {
      setTried(true);
      // sačekaj da se obeleže polja, pa skroluj do prvog problema
      requestAnimationFrame(() => {
        const el = document.querySelector(".invalid, .slotNeed");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el?.tagName === "INPUT") el.focus({ preventScroll: true });
      });
      return;
    }
    setLoading(true);
    const deliveryPhone = form.courierSame
      ? form.phone1Country + withoutTrunkZero(form.phone1Country, form.phone1)
      : form.deliveryPhone;
    setError("");
    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, deliveryPhone, slug }),
      });
      const text = await res.text();
      let data = {};
      try { data = JSON.parse(text); } catch { data = { error: `Server greška (${res.status}). Proveri Vercel → Logs.` }; }
      if (!res.ok) {
        if (data.field === "notifyEmail" && emailRef.current) {
          emailRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
          emailRef.current.focus();
        }
        throw new Error(data.error || "Greška");
      }
      setResult({ slug: data.slug, petName: form.petName });
      setStep("done");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const finalUrl = result ? `${origin}/p/${result.slug}` : "";

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  if (step === "done" && result) {
    return (
      <div className="panel" style={{ marginTop: 48 }}>
        <div className="panelhead"><h2>{t.orderReceived}</h2></div>
        <div className="orderdone">
          <div className="tagcard" style={{ width: 240 }}>
            <div className="ring" />
            <div className="tag">
              <div className="name">{result.petName}</div>
              <div className="qrbox"><QrImg value={finalUrl} size={220} /></div>
            </div>
          </div>
          <div style={{ maxWidth: 420 }}>
            <p>{t.qrWorksNote}</p>
            <p className="ordernote" style={{ marginBottom: 20 }}>
              {t.orderNote} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
            <a className="ghost" href={finalUrl} target="_blank" rel="noreferrer">
              {t.openPublicPage}
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="pagesection" style={{ paddingTop: 56 }}>
        <h1>{t.createProfile}</h1>
      </div>

      <div className="orderlayout">
      {/* Pregled priveska uživo — sa strane na računaru, iznad forme na telefonu */}
      <aside className="orderaside">
        <div className="tagcard">
          <div className="ring" />
          <div className="tag">
            <div className="name">{form.petName || t.petName}</div>
            <div className="qrbox">
              <QrImg value={liveUrl} size={180} />
            </div>
          </div>
        </div>
        <div className="orderasideprice"><s>{REGULAR_PRICE}</s>{PROMO_PRICE} RSD</div>
        <ul className="orderasidechecks">
          {t.guaranteePoints.map((x, i) => <li key={i}>✓ {x}</li>)}
        </ul>
      </aside>

      <div className="panel">
        <div className="panelhead"><h2><span className="formnum">1</span>{t.formTag}</h2></div>
        <input className="hp" name="extra" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.extra} onChange={(e) => set("extra", e.target.value)} />
        <div className="field">
          <label>{t.petName} *</label>
          <input className={miss("petName")} value={form.petName} onChange={(e) => set("petName", lettersOnly(e.target.value))} />
        </div>
        <h3 className="formsub">{t.attachmentTitle}</h3>
        <div className="tagoptions tagoptions--pair">
          <button
            type="button"
            className={`tagoption ${form.attachmentType === "ring" ? "selected" : ""}`}
            onClick={() => set("attachmentType", "ring")}
          >
            <TagIcon variant="ring" showName={form.showNameOnTag} />
            <div className="tagoptionhead"><span>{t.attachmentRing}</span></div>
            <p>{t.attachmentRingDesc}</p>
          </button>
          <button
            type="button"
            className={`tagoption ${form.attachmentType === "strap" ? "selected" : ""}`}
            onClick={() => set("attachmentType", "strap")}
          >
            <TagIcon variant="strap" showName={form.showNameOnTag} />
            <div className="tagoptionhead"><span>{t.attachmentStrap}</span></div>
            <p>{t.attachmentStrapDesc}</p>
          </button>
        </div>

        {form.attachmentType === "strap" && (
          <CollarWidth
            value={form.slotWidthMm}
            onChange={(v) => set("slotWidthMm", v)}
            valid={strapMeasuresOk}
            tried={tried}
          />
        )}

        {form.attachmentType === "ring" && (
          <div className="privacy collarWidth">
            <h4>{t.petSizeTitle} *</h4>
            <div className="widthChips sizeChips" role="group" aria-label={t.petSizeTitle}>
              {[["small", t.petSizeSmall], ["large", t.petSizeLarge]].map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`widthChip ${form.petSize === v ? "selected" : ""}`}
                  aria-pressed={form.petSize === v}
                  onClick={() => set("petSize", v)}
                >
                  <strong>{label}</strong>
                </button>
              ))}
            </div>
            {tried && !petSizeOk && <p className="slotNeed" role="alert">{t.petSizeNeed}</p>}
          </div>
        )}

        <h3 className="formsub">{t.nameOnTagTitle}</h3>
        <div className="tagoptions tagoptions--pair">
          <button
            type="button"
            className={`tagoption ${form.showNameOnTag ? "selected" : ""}`}
            onClick={() => set("showNameOnTag", true)}
          >
            <TagIcon variant={form.attachmentType} showName />
            <div className="tagoptionhead"><span>{t.nameOnTagYes}</span></div>
            <p>{t.nameOnTagYesDesc}</p>
          </button>
          <button
            type="button"
            className={`tagoption ${!form.showNameOnTag ? "selected" : ""}`}
            onClick={() => set("showNameOnTag", false)}
          >
            <TagIcon variant={form.attachmentType} showName={false} />
            <div className="tagoptionhead"><span>{t.nameOnTagNo}</span></div>
            <p>{t.nameOnTagNoDesc}</p>
          </button>
        </div>

        <div className="panelhead"><h2><span className="formnum">2</span>{t.formContact}</h2></div>
        <div className="grid2">

          <div className="field">
            <label>{t.phone1} *</label>
            <div className="phonefield">
              <select value={form.phone1Country} onChange={(e) => set("phone1Country", e.target.value)}>
                {COUNTRIES.map((c) => <option key={c.code} value={c.dial}>{c.dial} {c.code}</option>)}
              </select>
              <input className={miss("phone1")} type="tel" inputMode="numeric" autoComplete="tel-national" value={form.phone1} onChange={(e) => set("phone1", digitsOnly(e.target.value))} placeholder="6X XXX XXXX" />
            </div>
          </div>
          <div className="field">
            <label>{t.phone2}</label>
            <div className="phonefield">
              <select value={form.phone2Country} onChange={(e) => set("phone2Country", e.target.value)}>
                {COUNTRIES.map((c) => <option key={c.code} value={c.dial}>{c.dial} {c.code}</option>)}
              </select>
              <input inputMode="numeric" value={form.phone2} onChange={(e) => set("phone2", digitsOnly(e.target.value))} />
            </div>
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>{t.notes}</label>
            <input value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>

        <h3 className="formsub">{t.statusTitle}</h3>
        <div className="tagoptions">
          <button
            type="button"
            className={`tagoption ${form.pageMode === "contact" ? "selected" : ""}`}
            onClick={() => setForm((f) => ({ ...f, pageMode: "contact", showPhone1: true }))}
          >
            <div className="tagoptionhead"><span>{t.statusLostTitle}</span></div>
            <p>{t.statusLostDesc}</p>
          </button>
          <button
            type="button"
            className={`tagoption ${form.pageMode === "roaming" ? "selected" : ""}`}
            onClick={() => setForm((f) => ({ ...f, pageMode: "roaming", showPhone1: false }))}
          >
            <div className="tagoptionhead"><span>{t.statusRoamingTitle}</span></div>
            <p>{t.statusRoamingDesc}</p>
          </button>
        </div>

        {form.pageMode === "contact" && (
          <div className="privacy">
            <h4>{t.privacyTitle}</h4>
            <Toggle label={t.showPhone1} on={form.showPhone1} onClick={() => set("showPhone1", !form.showPhone1)} />
            {form.phone2 && <Toggle label={t.showPhone2} on={form.showPhone2} onClick={() => set("showPhone2", !form.showPhone2)} />}
            <Toggle label={t.showNotes} on={form.showNotes} onClick={() => set("showNotes", !form.showNotes)} />
            <Toggle label={t.showAddress} on={form.showAddressPublic} onClick={() => set("showAddressPublic", !form.showAddressPublic)} />
            {!form.showPhone1 && !(form.showPhone2 && form.phone2) && <p className="noPhoneWarn" role="alert">⚠ {t.noPhoneWarn}</p>}
          </div>
        )}

        {form.pageMode === "roaming" && (
          <div className="privacy">
            <h4>{t.roamingPhoneTitle}</h4>
            <Toggle label={t.roamingPhoneToggle} on={form.showPhone1} onClick={() => set("showPhone1", !form.showPhone1)} />
            <p className="roamingPhoneHint">{t.roamingPhoneHint}</p>
          </div>
        )}

        {NOTIFY_ENABLED && (
          <div className="privacy">
            <h4>{t.notifyTitle}</h4>
            <Toggle label={t.notifyToggle} on={form.notifyScan} onClick={() => set("notifyScan", !form.notifyScan)} />
            {form.notifyScan && (
              <div className="field" style={{ marginTop: 12 }}>
                <p className="roamingPhoneHint" style={{ marginBottom: 12 }}>{t.notifyHint}</p>
                <label>{t.notifyEmailLabel}</label>
                <input ref={emailRef} type="email" inputMode="email" autoComplete="email" value={form.notifyEmail} onChange={(e) => set("notifyEmail", e.target.value.trim())} placeholder="ime@primer.com" />
                {form.notifyEmail && !notifyEmailValid && <p className="slotNeed">{t.notifyEmailInvalid}</p>}
                {emailSuggestion && (
                  <p className="slotNeed">
                    {t.notifyEmailDidYouMean}{" "}
                    <button type="button" className="ghost" style={{ padding: "2px 8px" }} onClick={() => set("notifyEmail", emailSuggestion)}>{emailSuggestion}</button>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="panelhead"><h2><span className="formnum">3</span>{t.addressSectionTitle}</h2></div>
        <div className="grid3">
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>{t.ownerName} *</label>
            <input className={miss("ownerName")} autoComplete="name" value={form.ownerName} onChange={(e) => set("ownerName", lettersOnly(e.target.value))} />
            <p className="roamingPhoneHint">{t.recipientHint}</p>
          </div>
          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>{t.street} *</label>
            <input className={miss("street")} autoComplete="street-address" value={form.street} onChange={(e) => set("street", e.target.value)} />
          </div>
          <div className="field">
            <label>{t.city} *</label>
            <input className={miss("city")} autoComplete="address-level2" value={form.city} onChange={(e) => set("city", lettersOnly(e.target.value))} />
          </div>
          <div className="field">
            <label>{t.municipality}</label>
            <input value={form.municipality} onChange={(e) => set("municipality", lettersOnly(e.target.value))} />
          </div>
          <div className="field">
            <label>{t.postal} *</label>
            <input className={miss("postal")} inputMode="numeric" autoComplete="postal-code" value={form.postal} onChange={(e) => set("postal", digitsOnly(e.target.value))} />
          </div>
          <div className="field">
            <label>{t.country}</label>
            <input autoComplete="country-name" value={form.country} onChange={(e) => set("country", lettersOnly(e.target.value))} />
          </div>
        </div>
        <Toggle label={t.courierSame} on={form.courierSame} onClick={() => set("courierSame", !form.courierSame)} />
        {!form.courierSame && (
          <div className="field" style={{ marginTop: 10 }}>
            <label>{t.deliveryPhone} *</label>
            <input className={miss("deliveryPhone")} type="tel" inputMode="numeric" autoComplete="tel-national" value={form.deliveryPhone} onChange={(e) => set("deliveryPhone", digitsOnly(e.target.value))} />
          </div>
        )}

        {/* Pregled pre slanja: šta se šalje, gde i po kojoj ceni */}
        <div className="pricebox ordersummary">
          <h3>{t.summaryTitle}</h3>
          <div>
            <span className="pricelabel">{t.summaryTag}</span>
            <span>
              {[
                form.petName.trim(),
                form.attachmentType === "strap" ? t.attachmentStrap : t.attachmentRing,
                form.attachmentType === "strap" && strapMeasuresOk ? `${form.slotWidthMm} mm` : null,
                form.attachmentType === "ring" && form.petSize ? (form.petSize === "small" ? t.petSizeSmall : t.petSizeLarge) : null,
                form.showNameOnTag ? t.nameOnTagYes : t.nameOnTagNo,
              ].filter(Boolean).join(", ")}
            </span>
          </div>
          {form.street.trim() && form.city.trim() && (
            <div>
              <span className="pricelabel">{t.summaryDelivery}</span>
              <span>{[form.ownerName.trim(), form.street.trim(), `${form.postal} ${form.city}`.trim()].filter(Boolean).join(", ")}</span>
            </div>
          )}
          <div className="pricetotal">
            <span className="pricelabel">{t.pricePromo}</span>
            <span><s className="pricestrike">{REGULAR_PRICE}</s> <span className="pricenow">{PROMO_PRICE} din</span> <span style={{ whiteSpace: "nowrap" }}>{t.plusShipping}</span></span>
          </div>
        </div>

        {error && <div className="error">{error}</div>}
        <button className="primary naruciSubmit" disabled={loading} onClick={submit}>
          {loading ? "..." : t.order}
        </button>
        {tried && !canSubmit && !loading && <p className="slotNeed">{t.fillRequired}</p>}
        <p className="heroctaNote" style={{ marginTop: 8 }}>{t.riskFreeNote}</p>
        <p className="ordernote">
          {t.orderNote} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
      </div>
      </div>
    </div>
  );
}

function Toggle({ label, on, onClick }) {
  // Cela traka je dodirna (ne samo mali prekidač) — bitno na telefonu.
  return (
    <div
      className="togglerow togglerowTap"
      role="switch"
      aria-checked={on}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); onClick(); } }}
    >
      <span>{label}</span>
      <div className={`switch ${on ? "on" : ""}`}><div className="knob" /></div>
    </div>
  );
}
