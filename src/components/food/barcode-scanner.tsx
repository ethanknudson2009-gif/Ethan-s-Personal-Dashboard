"use client";

/**
 * Point the back camera at a barcode. Uses the zxing library from npm,
 * loaded only when this opens, so the rest of the app stays light.
 *
 * Steady on purpose: it only looks for grocery codes (EAN/UPC), checks the
 * last digit, and waits until it reads the same number twice in a row, so a
 * blurry frame can't fill in the wrong food.
 */
import { useEffect, useRef, useState } from "react";
import { isProductCode } from "@/lib/food/barcode";

/** The same code this many times in a row before we trust it. */
const READS_NEEDED = 2;

export function BarcodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState(false);
  const [torch, setTorch] = useState<{ on: boolean; set: (on: boolean) => Promise<void> } | null>(null);
  const done = useRef(onCode);
  useEffect(() => {
    done.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    let last = "";
    let count = 0;
    (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
        const hints = new Map<unknown, unknown>([
          [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]],
          [DecodeHintType.TRY_HARDER, true],
        ]);
        const reader = new BrowserMultiFormatReader(hints as Map<never, never>, { delayBetweenScanAttempts: 80 });
        if (cancelled || !video.current) return;
        // A sharper picture reads small barcodes from further away.
        const constraints: MediaStreamConstraints = { video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } };
        const controls = await reader.decodeFromConstraints(constraints, video.current, (result) => {
          const text = result?.getText();
          if (!text || !isProductCode(text)) return;
          count = text === last ? count + 1 : 1;
          last = text;
          setSeen(true);
          if (count >= READS_NEEDED) {
            controls.stop();
            done.current(text);
          }
        });
        if (cancelled) return controls.stop();
        stop = () => controls.stop();
        // A flashlight button, only on phones whose browser can switch it on.
        const switchTorch = controls.switchTorch;
        if (switchTorch) setTorch({ on: false, set: (on) => switchTorch(on) });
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
      <video ref={video} className="h-52 w-full object-cover" muted playsInline />
      {/* A guide box to line the barcode up in; it turns green once a code is in view. */}
      <div
        className="pointer-events-none absolute inset-x-8 top-1/2 h-20 -translate-y-1/2 rounded-xl border-2 transition-colors"
        style={{ borderColor: seen ? "#3ddc97" : "rgba(255,255,255,0.7)" }}
        aria-hidden="true"
      />
      {!error && <p className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent p-2 text-center text-[11px] text-white/90">{seen ? "Hold still…" : "Fill the box with the barcode"}</p>}
      {torch && (
        <button
          type="button"
          onClick={async () => {
            const on = !torch.on;
            await torch.set(on).catch(() => undefined);
            setTorch({ ...torch, on });
          }}
          aria-pressed={torch.on}
          aria-label="Flashlight"
          className="absolute right-2 bottom-2 rounded-full bg-black/60 px-3 py-1.5 text-sm text-white"
        >
          {torch.on ? "🔦 On" : "🔦"}
        </button>
      )}
      {error && <p className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-center text-xs text-white">{error}</p>}
    </div>
  );
}
