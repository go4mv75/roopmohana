"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";

type HeroCategory = { slug: string; name: string; count: number; image: string | null };

/**
 * Floating pieces around the jharokha. x/y are the desktop centre (% of the stage),
 * mx/my the phone centre (omit to hide on phones). d is depth: < 1 sits behind the arch
 * and drifts slowly, > 1 sits in front and moves faster.
 */
const PIECES = [
  { src: "/cutouts/celeste-v-spark-pendant-1.webp", alt: "", w: 15, x: 47, y: 13, d: 0.6, r: -8 },
  { src: "/cutouts/tritone-grace-layers-1.webp", alt: "", w: 11, x: 78, y: 9, d: 0.75, r: 10, mx: 84, my: 50 },
  { src: "/cutouts/emerald-eclat-pendant-1.webp", alt: "", w: 12, x: 88, y: 27, d: 1.25, r: 6, mx: 82, my: 64 },
  { src: "/cutouts/eternal-radiance-solitaire-ring-1.webp", alt: "", w: 10, x: 87, y: 66, d: 1.45, r: -14, mx: 18, my: 92 },
  { src: "/cutouts/pearl-whisper-silver-bracelet-1.webp", alt: "", w: 15, x: 77, y: 88, d: 1.1, r: 8 },
  { src: "/cutouts/heritage-granule-dome-kada-1.webp", alt: "", w: 16, x: 44, y: 78, d: 0.95, r: -6 },
  { src: "/cutouts/emerald-grace-silver-bracelet-1.webp", alt: "", w: 13, x: 96, y: 47, d: 0.55, r: 18 },
  { src: "/cutouts/celeste-love-925-sterling-silver-heart-anklet-1.webp", alt: "", w: 8, x: 52, y: 40, d: 0.45, r: -18, mx: 86, my: 86 },
] as const;

const CRAFTS = [
  ["Filigree", "Threads of silver, coiled and soldered by hand into lace you can wear."],
  ["Oxidising", "A darkened finish that makes every carved line and granule stand out."],
  ["Stone-setting", "Emeralds, rubies and pearls seated one claw at a time."],
  ["Polishing", "Buffed to a soft glow and checked by hand before it reaches you."],
] as const;

// Deterministic "silver dust" so server and client markup match.
const DUST = Array.from({ length: 46 }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const f = (v: number) => Math.round(v * 10) / 10; // fixed precision keeps server and client markup identical
  return { x: f(r(1) * 100), y: f(r(2) * 100), s: f(1 + r(3) * 2.2) };
});

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;

export function HomeHero({ categories }: { categories: HeroCategory[] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const q = <T extends HTMLElement | SVGElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const qa = (s: string) => Array.from(el.querySelectorAll<HTMLElement>(s));
    const stage = q("[data-stage]");
    const arch = q("[data-arch]");
    const archLine = q<SVGElement>("[data-arch-line]");
    const archInner = q("[data-arch-inner]");
    const mandala = q<SVGElement>("[data-mandala]");
    const script = q("[data-script]");
    const aurora = q("[data-aurora]");
    const cue = q("[data-cue]");
    const ch = qa("[data-chapter]");
    const crafts = qa("[data-craft]");
    const craftBar = q("[data-craft-bar]");
    const cats = qa("[data-cat]");
    const pieces = qa("[data-piece]").map((node) => ({
      node,
      d: Number(node.dataset.d),
      r: Number(node.dataset.r),
      cx: 50,
    }));
    const veil = q("[data-veil]");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = 0;
    let p = 0;
    let mx = 0;
    let my = 0;
    let tmx = 0;
    let tmy = 0;
    let fill = 6; // scale at which the arch covers the stage
    let desktop = true;
    let raf = 0;
    let visible = true;
    let heroTop = 0; // hero's document offset
    let travel = 1; // scroll distance over which the hero plays

    const measure = () => {
      desktop = window.matchMedia("(min-width: 1024px)").matches;
      heroTop = el.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, el.offsetHeight - stage.offsetHeight);
      const s = stage.getBoundingClientRect();
      for (const pc of pieces) pc.cx = (pc.node.offsetLeft / Math.max(1, s.width)) * 100;
      const w = arch.offsetWidth;
      const h = arch.offsetHeight;
      const left = arch.offsetLeft - w / 2; // arch is centred on its left/top with translate(-50%,-50%)
      const top = arch.offsetTop - h / 2;
      // transform-origin is 50% 70% of the arch
      const ox = left + w / 2;
      const oy = top + h * 0.7;
      const spring = top + h * 0.42; // where the curved crown meets the straight sides
      fill = reduce
        ? 1
        : Math.max(
          (2 * ox) / w,
          (2 * (s.width - ox)) / w,
          oy / Math.max(1, oy - spring),
          (s.height - oy) / Math.max(1, top + h - oy),
        ) * 1.12;
    };

    const read = () => {
      target = clamp((window.scrollY - heroTop) / travel);
    };

    const render = () => {
      // Phase A 0–.28: intro · Phase B .28–.62: craft · Phase C .62–.9: through the window · .86–1: inside
      const a1 = range(p, 0.1, 0.24);
      const b = range(p, 0.28, 0.62);
      const c = range(p, 0.6, 0.88);
      const cIn = easeIn(c);
      const end = range(p, 0.84, 0.94);

      aurora.style.opacity = String(1 - end);
      cue.style.opacity = String(1 - range(p, 0, 0.05));

      // Chapters
      ch[0].style.opacity = String(1 - a1);
      ch[0].style.transform = `translate3d(0, ${-a1 * 60}px, 0)`;
      const b2 = range(p, 0.26, 0.34) * (1 - range(p, 0.57, 0.64));
      ch[1].style.opacity = String(b2);
      ch[1].style.transform = `translate3d(0, ${(1 - range(p, 0.26, 0.34)) * 50 - range(p, 0.57, 0.64) * 50}px, 0)`;
      ch[2].style.opacity = String(end);
      ch[2].style.transform = `translate3d(0, ${(1 - ease(end)) * 40}px, 0)`;
      ch.forEach((n, i) => {
        const on = [1 - a1, b2, end][i] > 0.5;
        if (on === n.hasAttribute("inert")) n.toggleAttribute("inert", !on);
      });

      // Craft list — one step lights up at a time
      const step = range(p, 0.33, 0.58) * CRAFTS.length;
      crafts.forEach((n, i) => {
        const on = Math.floor(Math.min(step, CRAFTS.length - 0.001)) === i ? "1" : "0";
        if (n.dataset.on !== on) n.dataset.on = on;
      });
      craftBar.style.transform = `scaleY(${range(p, 0.33, 0.58)})`;

      // Arch: drifts to centre during craft, then the camera flies through it
      veil.style.opacity = String(end);
      const shift = desktop ? (1 - ease(range(p, 0.42, 0.7))) * 14 : 0; // vw offset to the right
      const scale = 1 + ease(b) * 0.08 + cIn * (fill - 1);
      arch.style.transform = `translate3d(calc(-50% + ${shift}vw), -50%, 0) scale(${scale})`;
      archLine.style.opacity = String(1 - range(p, 0.62, 0.76));
      archInner.style.transform = `scale(${(1 + cIn * 0.9) / scale})`;
      archInner.style.opacity = String(1 - range(p, 0.72, 0.84));

      // Background ornaments
      if (reduce) return;
      mandala.style.transform = `translate3d(calc(-50% + ${shift}vw), -50%, 0) rotate(${p * 140}deg) scale(${1 + p * 0.5})`;
      script.style.transform = `translate3d(${12 - p * 70}vw, -50%, 0)`;

      // Floating pieces
      for (const { node, d, r, cx } of pieces) {
        const ty = (0.15 - p) * 420 * d;
        const push = cIn * d;
        const tx = (cx - 50) * push * 12 + mx * 18 * d;
        const s = 1 + push * 2.2;
        node.style.transform = `translate(-50%, -50%) translate3d(${tx}px, ${ty + my * 14 * d}px, 0) rotate(${r + p * 90 * (d - 0.9)}deg) scale(${s})`;
        node.style.opacity = String(1 - range(p, 0.66, 0.84));
      }

      // Categories inside
      cats.forEach((n, i) => {
        const t = ease(range(p, 0.84 + i * 0.012, 0.9 + i * 0.012));
        n.style.opacity = String(t);
        n.style.transform = `translate3d(0, ${(1 - t) * 36}px, 0)`;
      });
    };

    // Touch scrolling already has momentum, so it needs only a light touch of smoothing;
    // a mouse wheel moves in steps and gets a little more.
    const smooth = window.matchMedia("(pointer: coarse)").matches ? 0.38 : 0.2;
    let last = performance.now();
    const loop = (now: number) => {
      // Frame-rate independent smoothing: same feel at 60, 120 or a throttled 10 fps.
      const dt = Math.min(1000, now - last);
      last = now;
      const k = 1 - Math.pow(1 - smooth, dt / 16.7);
      const dp = target - p;
      p += Math.abs(dp) < 0.0003 ? dp : dp * k;
      const km = 1 - Math.pow(1 - 0.08, dt / 16.7);
      mx += Math.abs(tmx - mx) < 0.002 ? tmx - mx : (tmx - mx) * km;
      my += Math.abs(tmy - my) < 0.002 ? tmy - my : (tmy - my) * km;
      render();
      const settled = p === target && mx === tmx && my === tmy;
      raf = visible && !settled ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const onScroll = () => {
      read();
      wake();
    };

    const onPointer = (e: PointerEvent) => {
      if (!desktop || reduce || e.pointerType !== "mouse") return;
      tmx = (e.clientX / window.innerWidth) * 2 - 1;
      tmy = (e.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    const onResize = () => {
      measure();
      read();
      wake();
    };

    measure();
    read();
    p = target;
    render();
    el.dataset.live = "";

    // Off screen: stop the loop and pause every ambient CSS animation inside the hero.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      el.toggleAttribute("data-paused", !visible);
      if (visible) {
        read();
        wake();
      }
    });
    io.observe(el);
    // Fonts and images can shift the layout after hydration; re-measure once they settle.
    const ro = new ResizeObserver(onResize);
    ro.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section ref={root} className="rm-hero relative h-[340vh] lg:h-[420vh]" aria-label="Roop Mohana — 925 sterling silver">
      <div
        data-stage
        className="sticky top-16 lg:top-20 h-[calc(100svh-4rem)] lg:h-[calc(100svh-5rem)] overflow-hidden bg-night text-paper isolate"
      >
        {/* Aurora + dust */}
        <div data-aurora aria-hidden className="absolute inset-0 -z-10">
          <div className="aurora-blob aurora-a" />
          <div className="aurora-blob aurora-b" />
          <div className="aurora-blob aurora-c" />
          {[0, 1, 2].map((g) => (
            <div key={g} className={`dust-group dust-group-${g}`}>
              {DUST.filter((_, i) => i % 3 === g).map((d, i) => (
                <span key={i} className="dust" style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s }} />
              ))}
            </div>
          ))}
        </div>

        {/* Giant Devanagari, drifting */}
        <div
          data-script
          aria-hidden
          className="absolute top-[54%] left-0 whitespace-nowrap font-[family-name:var(--font-deva)] text-[34vh] leading-none text-transparent select-none -z-10 [-webkit-text-stroke:1px_rgba(233,201,194,0.13)]"
          style={{ transform: "translate3d(12vw, -50%, 0)" }}
        >
          रूप मोहना · रूप मोहना
        </div>

        {/* Rangoli mandala behind the arch */}
        <svg
          data-mandala
          aria-hidden
          viewBox="-100 -100 200 200"
          className="rm-shifted absolute left-1/2 top-[72%] lg:top-1/2 w-[120vmin] h-[120vmin] text-gold/30 -z-10"
        >
          <Mandala />
        </svg>

        {/* Floating silver */}
        {PIECES.map((pc, i) => (
          <div
            key={pc.src}
            data-piece
            data-d={pc.d}
            data-r={pc.r}
            className={`rm-piece absolute ${pc.d < 0.8 ? "z-0" : "z-20"} ${"mx" in pc ? "" : "max-lg:hidden"}`}
            style={
              {
                "--x": `${pc.x}%`,
                "--y": `${pc.y}%`,
                "--mx": `${"mx" in pc ? pc.mx : pc.x}%`,
                "--my": `${"my" in pc ? pc.my : pc.y}%`,
                width: `${pc.w}vmin`,
                transform: `translate(-50%, -50%) rotate(${pc.r}deg)`,
              } as React.CSSProperties
            }
          >
            <div className="rm-bob" style={{ animationDelay: `${-i * 0.9}s`, animationDuration: `${6 + (i % 3)}s` }}>
              <Image src={pc.src} alt={pc.alt} width={400} height={400} sizes="16vmin" className="w-full h-auto rm-glint" priority={i < 3} />
            </div>
          </div>
        ))}

        {/* The jharokha */}
        <div
          data-arch
          className="rm-shifted absolute z-10 left-1/2 top-[73%] lg:top-[53%] h-[44%] lg:h-[74%] aspect-[2/3] origin-[50%_70%]"
        >
          <div className="rm-arch-mask absolute inset-0 bg-ivory overflow-hidden">
            <div data-arch-inner className="absolute inset-0 origin-[50%_70%]">
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_42%,#fffaf2_0%,#f6f1e9_55%,#e9dfcf_100%)]" />
              <div aria-hidden className="absolute left-1/2 -translate-x-1/2 top-[30%] font-[family-name:var(--font-deva)] text-[clamp(60px,9vh,120px)] text-sindoor/[0.06] select-none">
                रूप
              </div>
              <Jhumka side="left" />
              <Jhumka side="right" />
              <div className="absolute inset-x-0 bottom-[7%] text-center text-ink">
                <p className="eyebrow text-[9px] lg:text-[10px] text-muted">Flora Dome Jhumkas</p>
                <p className="display text-lg lg:text-2xl mt-1">Pure 925 silver</p>
              </div>
            </div>
          </div>
          <svg
            data-arch-line
            aria-hidden
            viewBox="0 0 200 300"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full overflow-visible text-[#d9bc8c] pointer-events-none"
          >
            <path d={ARCH} pathLength={1} className="rm-draw" fill="none" stroke="currentColor" strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
            <path
              d={ARCH}
              pathLength={1}
              className="rm-draw rm-draw-2"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.8}
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
              transform="translate(-9 -12) scale(1.09 1.04)"
            />
            <g className="rm-finial" fill="none" stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke">
              <path d="M100 -14 C 92 -8, 92 -4, 100 0 C 108 -4, 108 -8, 100 -14 Z" vectorEffect="non-scaling-stroke" />
              <path d="M100 -14 L100 -24" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
        </div>

        {/* Ivory veil — guarantees a clean page behind chapter III */}
        <div data-veil aria-hidden className="absolute inset-0 z-[25] bg-ivory opacity-0 pointer-events-none" />

        {/* Chapter I */}
        <div data-chapter className="absolute z-30 inset-x-0 top-[5%] lg:top-1/2 lg:-translate-y-1/2 pointer-events-none">
          <div className="container-x">
            <div className="max-w-[560px] pointer-events-auto">
              <p className="eyebrow text-paper/60 rise">925 Sterling Silver · Handcrafted in India</p>
              <h1 className="display text-[44px] sm:text-[64px] lg:text-[92px] mt-4 lg:mt-6 rise rise-1">
                Silver that
                <br />
                <em className="silver-text not-italic lg:italic">feels</em> like you.
              </h1>
              <p className="hidden sm:block mt-6 text-[17px] leading-relaxed text-paper/70 max-w-md rise rise-2">
                Jhumkas, payal, kadas and heirloom pieces in pure 925 silver — made the way they always have been.
              </p>
              <div className="mt-6 lg:mt-10 flex flex-wrap gap-3 rise rise-3">
                <Link href="/shop" className="btn bg-paper text-ink hover:bg-ivory">
                  Shop the collection <ArrowRight size={16} />
                </Link>
                <Link href="/customise" className="btn border border-paper/50 text-paper hover:bg-paper hover:text-ink">
                  Design your own
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Chapter II */}
        <div data-chapter inert className="absolute z-30 inset-x-0 top-[5%] lg:top-1/2 lg:-translate-y-1/2 opacity-0 pointer-events-none">
          <div className="container-x">
            <div className="max-w-[520px]">
              <p className="eyebrow text-paper/60">Chapter II · The craft</p>
              <h2 className="display text-[38px] sm:text-[54px] lg:text-[72px] mt-4">
                Shaped by hands
                <br />
                that <em className="text-[#e9c9c2]">remember.</em>
              </h2>
              <ol className="relative mt-6 lg:mt-10 pl-6 lg:pl-8">
                <span aria-hidden className="absolute left-0 top-1 bottom-1 w-px bg-paper/15" />
                <span data-craft-bar aria-hidden className="absolute left-0 top-1 bottom-1 w-px bg-[#e9c9c2] origin-top" style={{ transform: "scaleY(0)" }} />
                {CRAFTS.map(([t, d], i) => (
                  <li key={t} data-craft data-on={i === 0 ? "1" : "0"} className="rm-craft py-1.5 lg:py-2">
                    <p className="flex items-baseline gap-4">
                      <span className="font-mono text-[11px] text-paper/40">0{i + 1}</span>
                      <span className="display text-2xl lg:text-3xl">{t}</span>
                    </p>
                    <p className="rm-craft-desc text-sm lg:text-[15px] text-paper/65 leading-relaxed pl-9 max-w-sm">{d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Chapter III — inside the window */}
        <div data-chapter inert className="absolute z-30 inset-0 flex flex-col justify-center text-ink opacity-0 pointer-events-auto">
          <div className="container-x text-center">
            <p className="eyebrow">Step inside</p>
            <h2 className="display text-[40px] sm:text-[56px] lg:text-[76px] mt-3 lg:mt-4">
              Find your <em className="text-sindoor">forever</em> piece.
            </h2>
            <div className="mt-8 lg:mt-12 overflow-x-auto scrollbar-none snap-x scroll-px-4 -mx-4 px-4 pb-2">
              <div className="flex w-max mx-auto gap-3 sm:gap-4">
              {categories.map((c) => (
                <Link key={c.slug} data-cat href={`/collections/${c.slug}`} className="group snap-start shrink-0 w-[112px] sm:w-[124px] lg:w-[120px] xl:w-[128px]">
                  <div className="relative aspect-[3/4] arch overflow-hidden bg-sand border border-line">
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={c.name}
                        fill
                        sizes="170px"
                        className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.06]"
                      />
                    )}
                  </div>
                  <p className="display text-lg lg:text-xl mt-3 group-hover:text-sindoor">{c.name}</p>
                  <p className="text-xs text-muted">{c.count} pieces</p>
                </Link>
              ))}
              </div>
            </div>
            <Link href="/shop" className="btn-primary mt-8 lg:mt-10">
              Shop everything <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Scroll cue */}
        <div data-cue aria-hidden className="absolute z-30 bottom-6 left-[max(2.5rem,calc((100vw-1320px)/2+2.5rem))] hidden lg:flex items-center gap-4 text-paper/55">
          <span className="text-[10px] tracking-[0.3em] uppercase">Scroll to step inside</span>
          <span className="rm-cue-line" />
        </div>
      </div>
    </section>
  );
}

// Cusped (multifoil) Mughal arch in a 200×300 box: four lobes a side meeting at an ogee point.
const ARCH =
  "M0 300 L0 126 A22 22 0 0 1 11 86 A22 22 0 0 1 33 52 A22 22 0 0 1 63 26 A26 26 0 0 1 100 0 A26 26 0 0 1 137 26 A22 22 0 0 1 167 52 A22 22 0 0 1 189 86 A22 22 0 0 1 200 126 L200 300 Z";

function Jhumka({ side }: { side: "left" | "right" }) {
  return (
    <div className={`absolute top-0 ${side === "left" ? "left-[19%]" : "right-[19%]"} w-[30%] h-[74%]`}>
      <span aria-hidden className="absolute left-1/2 top-0 h-[34%] w-px bg-gradient-to-b from-gold/0 via-gold/70 to-silver" />
      <div className={`rm-swing absolute left-0 right-0 top-[33%] ${side === "right" ? "rm-swing-late" : ""}`}>
        <div className="relative w-full aspect-[251/478] overflow-hidden">
          <Image
            src="/cutouts/flora-dome-silver-jhumkas-1.webp"
            alt={side === "left" ? "Flora Dome silver jhumkas" : ""}
            width={502}
            height={478}
            priority
            sizes="20vh"
            className={`absolute top-0 h-full w-[200%] max-w-none ${side === "left" ? "left-0" : "right-0"}`}
          />
        </div>
      </div>
    </div>
  );
}

function Mandala() {
  const petals = Array.from({ length: 24 }, (_, i) => i * 15);
  const lotus = Array.from({ length: 12 }, (_, i) => i * 30);
  const dots = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <g fill="none" stroke="currentColor" strokeWidth={0.32}>
      <circle r={98} />
      <circle r={94} strokeDasharray="0.6 2.2" />
      <circle r={86} />
      <circle r={58} />
      <circle r={40} />
      <circle r={22} />
      <circle r={12} strokeDasharray="1 1.4" />
      {petals.map((a) => (
        <ellipse key={a} cx={0} cy={-72} rx={5.5} ry={14} transform={`rotate(${a})`} />
      ))}
      {lotus.map((a) => (
        <path key={a} d="M0 -40 C 10 -46, 12 -54, 0 -58 C -12 -54, -10 -46, 0 -40 Z" transform={`rotate(${a})`} />
      ))}
      {lotus.map((a) => (
        <path key={`s${a}`} d="M0 -22 L 6 -31 L0 -40 L -6 -31 Z" transform={`rotate(${a + 15})`} />
      ))}
      {dots.map((a) => (
        <circle key={a} cx={0} cy={-90} r={0.7} transform={`rotate(${a})`} fill="currentColor" stroke="none" />
      ))}
    </g>
  );
}
