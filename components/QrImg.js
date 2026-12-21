"use client";
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

// QR se pravi u pregledaču (paket "qrcode"), bez spoljnog servisa —
// link ljubimca nikad ne odlazi trećoj strani, i radi i kad je taj servis pao.
export default function QrImg({ value, size = 220 }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    if (!value) return setSrc("");
    QRCode.toDataURL(value, { width: size, margin: 1 }).then(setSrc).catch(() => setSrc(""));
  }, [value, size]);

  if (!src) return <div className="qrboxPlaceholder" />;
  return <img src={src} alt="QR" width={size} height={size} />;
}
