"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PROMO_PRICE } from "@/lib/config";
import TrustBar from "@/components/TrustBar";
import HowItWorksSection from "@/components/sections/HowItWorksSection";
import GallerySection from "@/components/sections/GallerySection";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";

function qrPngUrl(data, size = 230) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(data)}`;
}

export default function Home() {
  const { t } = useI18n();
  const [origin, setOrigin] = useState("");
  const stageRef = useRef(null);
  const REST_TILT = { x: -6, y: -8 };
  const [tilt, setTilt] = useState(REST_TILT);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const demoUrl = origin ? `${origin}/p/demo` : "";

  function handleMove(e) {
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -12, y: px * 16 });
  }
  function handleLeave() {
    setTilt(REST_TILT);
  }

  return (
    <div>
      {/* ===== POČETNA ===== */}
      <div className="herowrap"><div className="hero">
        <div>
          <div className="eyebrow">{t.eyebrow}</div>
          <h1 dangerouslySetInnerHTML={{ __html: t.tagline.replace("QR", "<em>QR</em>") }} />
          <p className="herosub">{t.heroSub}</p>
          <div className="heropoints">
            {t.heroPoints.map((p, i) => (
              <div className="heropoint" key={i}>
                <span className="heropointnum">{i + 1}</span>
                <div>
                  <strong>{p.title}:</strong> <span>{p.text}</span>
                </div>
              </div>
            ))}
          </div>
          <Link href="/faq#cip" className="chipHookInline">
            🐾 <strong>{t.chipHookTitle}</strong> — {t.chipHookText} <span className="chipHookInlineArrow">{t.chipHookCta}</span>
          </Link>
          <div className="herocta">
            <Link href="/naruci" className="primary" style={{ textDecoration: "none" }}>
              {t.navOrder} <ArrowRight size={16} />
            </Link>
            <span className="heroctaNote">{t.riskFreeNote}</span>
          </div>
        </div>

        <div className="productstage">
          <img className="prod prodA" src="/images/tags/strap-name.png" alt="QR privezak za ljubimca" />
          <img className="prod prodB" src="/images/tags/ring-name.png" alt="QR privezak sa alkicom" />
          <div className="pricesticker">{PROMO_PRICE}<small>RSD</small></div>
          <div className="foundchip" aria-hidden="true">📱 {t.heroPoints[2].title}</div>
        </div>
      </div>
      </div>

      <div className="marquee" aria-hidden="true">
        <div className="marqueetrack">
          {[0, 1].flatMap((k) => [...(t.trustBadges || []), t.madeInSerbia].map((b, i) => <span key={`${k}-${i}`}>{b}</span>))}
        </div>
      </div>

      <div className="priceHook">
        <h2>{t.priceHookTitle}</h2>
        <p>{t.priceHookText}</p>
      </div>

      <TrustBar />

      {/* Skrol kroz sve sekcije — svaka od njih ima i svoju samostalnu stranicu (tab) */}
      <HowItWorksSection />
      <GallerySection />
      <FaqSection />
      <ContactSection />

      <div className="centercta">
        <Link href="/naruci" className="primary" style={{ display: "inline-flex", textDecoration: "none" }}>
          {t.navOrder} <ArrowRight size={16} style={{ marginLeft: 6 }} />
        </Link>
        <p className="madeInSerbia">🇷🇸 {t.madeInSerbia}</p>
      </div>
      <div className="stickycta">
        <Link href="/naruci" className="primary" style={{ textDecoration: "none" }}>
          {t.navOrder} <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
