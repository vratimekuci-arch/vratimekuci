"use client";
import { useState } from "react";

export default function CopyButton({ text, label = "Kopiraj podatke", copiedLabel = "Kopirano ✓" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignoriši ako clipboard nije dostupan
    }
  }

  return (
    <button type="button" className="orderTool" onClick={copy}>
      {copied ? copiedLabel : label}
    </button>
  );
}
