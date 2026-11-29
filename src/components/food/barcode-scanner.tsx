"use client";

/**
 * Point the back camera at a barcode. Uses the zxing library from npm,
 * loaded only when this opens, so the rest of the app stays light.
 */
import { useEffect, useRef, useState } from "react";

export function BarcodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(onCode);
  useEffect(() => {
    done.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        if (cancelled || !video.current) return;
        const controls = await reader.decodeFromConstraints({ video: { facingMode: "environment" } }, video.current, (result) => {
          const text = result?.getText();
          if (text && /^\d{6,14}$/.test(text)) {
            controls.stop();
            done.current(text);
          }
        });
        if (cancelled) controls.stop();
        else stop = () => controls.stop();
      } catch {
        if (!cancelled) setError("The camera didn't start. Allow camera access, or type the number under the barcode.");
      }
    })();
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl bg-black">
      <video ref={video} className="h-48 w-full object-cover" muted playsInline />
      {/* A guide box to line the barcode up in. */}
      <div className="pointer-events-none absolute inset-x-10 top-1/2 h-16 -translate-y-1/2 rounded-xl border-2 border-white/70" aria-hidden="true" />
      {error && <p className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-center text-xs text-white">{error}</p>}
    </div>
  );
}
