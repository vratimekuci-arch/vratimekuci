"use client";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PROMO_PRICE, REGULAR_PRICE, SHIPPING } from "@/lib/config";
import TrustBar from "@/components/TrustBar";
import StepsSection from "@/components/sections/StepsSection";
import LostSection from "@/components/sections/LostSection";
import GuaranteeSection from "@/components/sections/GuaranteeSection";
import HowItWorksSection from "@/components/sections/HowItWorksSection";
import GallerySection from "@/components/sections/GallerySection";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";

export default function Home() {
  const { t } = useI18n();

  return (
    <div>
      {/* ===== POČETNA ===== */}
      <div className="herowrap"><div className="hero">
        <div>
          <div className="eyebrow">{t.eyebrow}</div>
          <h1 dangerouslySetInnerHTML={{ __html: t.tagline.replace("QR", "<em>QR</em>") }} />
          <p className="herosub">{t.heroSub}</p>
          <div className="herocta">
            <Link href="/naruci" className="primary">
              {t.navOrder} <ArrowRight size={18} />
            </Link>
            <a href="/p/demo" className="ghost">{t.tryDemo}</a>
          </div>
          <span className="heroctaNote">{t.riskFreeNote}</span>
          <span className="heroctaNote">{PROMO_PRICE} din {t.plusShipping.replace("{n}", SHIPPING)}</span>
          <Link href="/faq#cip" className="chipHookInline">
            🐾 <strong>{t.chipHookTitle}</strong> — {t.chipHookText} <span className="chipHookInlineArrow">{t.chipHookCta}</span>
          </Link>
        </div>

        <div className="productstage">
          <Image className="prod prodA" src="/images/tags/strap-name.png" alt="QR privezak za ljubimca" width={623} height={401} sizes="(max-width: 980px) 66vw, 400px" priority />
          <div className="pricesticker"><s>{REGULAR_PRICE}</s>{PROMO_PRICE}<small>RSD</small></div>
          {/* mini telefon: šta vidi onaj ko skenira privezak */}
          <div className="heroPhone" aria-hidden="true">
            <span className="heroPhoneLabel">📱 {t.heroScanLabel}</span>
            <div className="heroPhoneScreen">
              <div className="pplabel">{t.scanFoundLabel}</div>
              <div className="ppname">Luna</div>
              <div className="callbtn">{t.scanCallPrefix}</div>
            </div>
          </div>
        </div>
      </div>
      </div>

      <div className="marquee" aria-hidden="true">
        <div className="marqueetrack">
          {[0, 1].flatMap((k) => [...(t.trustBadges || []), t.madeInSerbia].map((b, i) => <span key={`${k}-${i}`}>{b}</span>))}
        </div>
      </div>

      <LostSection />
      <StepsSection />

      <div className="priceHook reveal">
        <span className="savebadge">{t.saveLabel.replace("{n}", REGULAR_PRICE - PROMO_PRICE)}</span>
        <h2>{t.priceHookTitle}</h2>
        <p>{t.priceHookText}</p>
        <p className="shippingNote">{t.plusShipping.replace("{n}", SHIPPING)}</p>
      </div>

      <TrustBar />
      <GuaranteeSection />

      {/* Skrol kroz sve sekcije — svaka od njih ima i svoju samostalnu stranicu (tab) */}
      <HowItWorksSection />
      <GallerySection />
      <FaqSection />
      <ContactSection />

      <section className="finalcta reveal">
        <div className="finalctaText">
          <h2>{t.finalCtaTitle}</h2>
          <p>{t.finalCtaText}</p>
          <p className="finalctaPrice"><s>{REGULAR_PRICE} RSD</s> <strong>{PROMO_PRICE} RSD</strong> <span className="savebadge">{t.saveLabel.replace("{n}", REGULAR_PRICE - PROMO_PRICE)}</span></p>
          <p className="shippingNote">{t.plusShipping.replace("{n}", SHIPPING)}</p>
          <Link href="/naruci" className="primary finalctaBtn">
            {t.navOrder} — {PROMO_PRICE} RSD <ArrowRight size={18} />
          </Link>
          <p className="madeInSerbia">🇷🇸 {t.madeInSerbia}</p>
        </div>
        <Image className="finalctaImg" src="/images/tags/ring-name.png" alt="" aria-hidden="true" width={624} height={400} sizes="(max-width: 980px) 200px, 320px" />
      </section>
    </div>
  );
}
