"use client";
import React from "react";
import { Mail } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { CONTACT_EMAIL } from "@/lib/config";

export default function ContactSection() {
  const { t } = useI18n();
  return (
    <section className="reveal">
      <div className="pagesection"><h1>{t.navContact}</h1></div>
      <div className="panel contactcard">
        <div className="contacticon"><Mail size={26} /></div>
        <div>
          <p className="contactintro">{t.contactIntro}</p>
          <a className="contactmail" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          <p className="contactreply">{t.contactReply}</p>
        </div>
      </div>
    </section>
  );
}
