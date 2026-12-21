"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useI18n, LANGS } from "@/lib/i18n";

export default function Nav() {
  const { lang, setLang, t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false); // meni na telefonu

  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: t.navHome },
    { href: "/kako-radi", label: t.navHowItWorks },
    { href: "/galerija", label: t.navGallery },
    { href: "/faq", label: t.navFaq },
    { href: "/kontakt", label: t.navContact },
  ];

  return (
    <div className={`nav ${open ? "navopen" : ""}`}>
      <Link className="brand" href="/">
        <Image src="/logo.png" alt="Vrati Me Kući" className="brandlogo" width={48} height={53} priority />
        Vrati Me Kući
      </Link>
      <nav className="navtabs" id="navtabs">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={`navtab ${pathname === l.href ? "active" : ""}`}>
            {l.label}
          </Link>
        ))}
        <Link className="navorder navordermenu" href="/naruci">{t.navOrder} →</Link>
      </nav>
      <div className="navright">
        <Link className="navorder" href="/naruci">{t.navOrder}</Link>
        <select className="navlangselect" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Jezik / Language">
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <button
          type="button"
          className="navburger"
          aria-label={t.navMenu}
          aria-expanded={open}
          aria-controls="navtabs"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </div>
  );
}
