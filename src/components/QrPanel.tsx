"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/cn";

/** Renders a QR code for a URL as a crisp, reliable image. Client-only. */
export function QrPanel({
  url,
  code,
  caption = "Scan to join",
  size = 150,
  className,
}: {
  url: string;
  code?: string;
  caption?: string;
  size?: number;
  className?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let target = url;
    if (typeof window !== "undefined" && url && !url.startsWith("http://") && !url.startsWith("https://")) {
      target = `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;
    }

    if (!target) {
      if (typeof window !== "undefined" && code) {
        target = `${window.location.origin}/r/${code}`;
      } else {
        return;
      }
    }

    let active = true;
    QRCode.toDataURL(target, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: Math.max(size * 2, 300), // high-DPI crisp rendering
      color: { dark: "#1e1b4b", light: "#ffffff" },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch((err) => {
        console.error("QR Code generation error:", err);
      });

    return () => {
      active = false;
    };
  }, [url, code, size]);

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div
        className="flex items-center justify-center rounded-2xl bg-white p-2.5 shadow-md ring-1 ring-border"
        style={{ minWidth: size + 20, minHeight: size + 20 }}
      >
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={code ? `QR Code for room ${code}` : "QR Code"}
            width={size}
            height={size}
            style={{ width: `${size}px`, height: `${size}px` }}
            className="block rounded-xl object-contain select-none"
          />
        ) : (
          <div
            style={{ width: `${size}px`, height: `${size}px` }}
            className="flex items-center justify-center rounded-xl bg-muted/50 text-xs font-semibold text-ink-soft animate-pulse"
          >
            Loading QR…
          </div>
        )}
      </div>

      {code && (
        <div className="font-display text-2xl font-bold tracking-[0.25em] text-ink">
          {code}
        </div>
      )}

      {caption && <div className="text-xs font-semibold text-ink-soft">{caption}</div>}
    </div>
  );
}
