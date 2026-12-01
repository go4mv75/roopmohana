import { Mandala } from "./mandala";

/** Night-velvet title band shared by the quieter pages (bag, wishlist, customise, contact, policies). */
export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string | null }) {
  return (
    <section className="theme-light relative isolate overflow-hidden bg-night text-paper">
      <svg
        aria-hidden
        viewBox="-100 -100 200 200"
        className="absolute -z-10 right-[-20vmin] top-1/2 -translate-y-1/2 w-[70vmin] h-[70vmin] text-gold/20 max-sm:right-[-36vmin]"
      >
        <Mandala />
      </svg>
      <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(60%_90%_at_10%_0%,rgba(176,52,72,0.3),transparent_70%)]" />
      <div className="container-x py-14 sm:py-20">
        <p className="text-[13px] text-[#e9c9c2]/80">{eyebrow}</p>
        <h1 className="display text-[48px] sm:text-[72px] leading-[0.92] tracking-[-0.02em] mt-3">{title}</h1>
        {description && <p className="text-paper/70 mt-5 max-w-xl text-[16px] sm:text-[17px] leading-relaxed">{description}</p>}
      </div>
    </section>
  );
}
