"use client";

import Image from "next/image";
import { useState } from "react";
import { Mandala } from "./mandala";

/**
 * The piece presented the way the homepage presents its jhumkas: in a lit jharokha window
 * on night velvet. Hover (or tap-and-drag on touch) looks closer.
 */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  const look = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && e.buttons === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div className="theme-light relative isolate overflow-hidden bg-night lg:sticky lg:top-24 lg:self-start -mx-4 sm:mx-0 px-6 sm:px-10 lg:px-14 pt-10 sm:pt-14 pb-6 sm:pb-8">
      <svg aria-hidden viewBox="-100 -100 200 200" className="absolute -z-10 left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[135%] max-w-[900px] text-gold/20">
        <Mandala />
      </svg>
      <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(55%_45%_at_50%_42%,rgba(176,52,72,0.35),transparent_75%)]" />

      <div
        className="relative mx-auto w-full max-w-[520px] aspect-[4/5] arch overflow-hidden bg-well cursor-zoom-in touch-pan-y shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)]"
        onPointerMove={look}
        onPointerDown={look}
        onPointerLeave={() => setZoom(null)}
        onPointerUp={(e) => e.pointerType === "touch" && setZoom(null)}
      >
        {images.length ? (
          <Image
            key={images[active]}
            src={images[active]}
            alt={name}
            fill
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover mix-blend-multiply transition-transform duration-300 ease-out"
            style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        ) : null}
        {/* Transparent shield (long-press / right-click hit this, not the photo) and a watermark that survives screenshots */}
        <div data-protected aria-hidden className="absolute inset-0 z-[1]" />
        <span
          aria-hidden
          className="absolute z-[2] inset-x-0 bottom-4 text-center select-none pointer-events-none text-[10px] sm:text-[11px] tracking-[0.34em] uppercase text-[#1d1a1f]/35 mix-blend-multiply"
        >
          Roop ✦ Mohana
        </span>
      </div>

      {images.length > 1 && (
        <div className="mt-6 sm:mt-8 flex justify-center gap-3 overflow-x-auto scrollbar-none">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-current={i === active}
              className={`relative shrink-0 w-[52px] sm:w-[60px] aspect-[3/4] arch overflow-hidden bg-well transition-[opacity,transform] duration-300 ${
                i === active ? "opacity-100 -translate-y-1 ring-1 ring-[#e9c9c2] ring-offset-2 ring-offset-night" : "opacity-55 hover:opacity-90"
              }`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-cover mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
