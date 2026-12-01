import Link from "next/link";
import { ArrowRight, Gem, Gift, ShieldCheck, Truck } from "lucide-react";
import { getCategories, getFeatured, getNewArrivals } from "@/lib/catalog";
import { ProductGrid } from "@/components/store/product-card";
import { HomeHero } from "@/components/store/home-hero";
import { Parallax, Reveal } from "@/components/store/motion";
import { money } from "@/lib/format";
import { shipping, store } from "@/lib/config";

const MARQUEE = ["Pure 925 silver", "रूप", "Handcrafted in India", "मोहना", "Made to be passed on", "चाँदी", "Quality-checked by hand", "श्रृंगार"];

export default async function HomePage() {
  const [featured, newest, categories] = await Promise.all([getFeatured(8), getNewArrivals(8), getCategories()]);
  const cats = categories.filter((c) => c.count > 0);

  return (
    <>
      <HomeHero categories={cats.map(({ slug, name, count, image }) => ({ slug, name, count, image }))} />

      {/* Marquee */}
      <section aria-hidden className="bg-ivory border-y border-line overflow-hidden py-5">
        <div className="rm-marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {MARQUEE.map((w, i) => (
                <span key={i} className="flex items-center">
                  <span className={`px-8 whitespace-nowrap ${i % 2 ? "font-[family-name:var(--font-deva)] text-sindoor text-3xl" : "display italic text-3xl"}`}>{w}</span>
                  <span className="text-gold text-sm">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Promise strip */}
      <section className="border-y border-line bg-paper">
        <div className="container-x grid grid-cols-2 lg:grid-cols-4">
          {[
            [ShieldCheck, "Pure 925 sterling silver", "Quality-checked, piece by piece"],
            [Gem, "Handcrafted in India", "Ethically made by skilled artisans"],
            [Truck, `Free shipping over ${money(shipping.freeAbove)}`, "On prepaid orders, across India"],
            [Gift, "Gift-ready packaging", "Every order, at no extra cost"],
          ].map(([Icon, title, sub], i) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div key={i} className={`flex items-center gap-4 py-6 px-2 sm:px-6 ${i % 2 ? "" : "border-r border-line"} lg:border-r ${i === 3 ? "lg:border-r-0" : ""} ${i < 2 ? "border-b lg:border-b-0 border-line" : ""}`}>
                <I size={22} strokeWidth={1.3} className="text-sindoor shrink-0" />
                <div>
                  <p className="text-[13px] font-semibold">{title as string}</p>
                  <p className="text-xs text-muted hidden sm:block">{sub as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured */}
      <section className="container-x pt-24">
        <Reveal>
          <SectionHead eyebrow="Most loved" title="Bestsellers" href="/shop" cta="Shop all" />
        </Reveal>
        <Reveal delay={120}>
          <ProductGrid items={featured} />
        </Reveal>
      </section>

      {/* Editorial band */}
      <section className="theme-light mt-28 bg-sindoor-deep text-paper relative overflow-hidden">
        <Parallax speed={0.25} className="absolute -right-10 -bottom-16 pointer-events-none">
          <div aria-hidden className="font-[family-name:var(--font-deva)] text-[260px] leading-none text-paper/[0.05] select-none">मोहना</div>
        </Parallax>
        <div className="container-x py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center relative">
          <blockquote className="display text-4xl sm:text-5xl lg:text-6xl leading-[1.08]">
            “Jewellery is not just an accessory — <em className="text-[#e9c9c2]">it’s a feeling.</em>”
          </blockquote>
          <div className="lg:pl-12 lg:border-l border-paper/15 space-y-6">
            <p className="eyebrow text-paper/60">Made for you, by hand</p>
            <p className="text-lg leading-relaxed text-paper/80">
              Have a design in mind — a name pendant, bridal payal, or a ring you saw in your nani’s photographs? Share a
              sketch or a photo. Our artisans will craft it in pure 925 silver.
            </p>
            <Link href="/customise" className="btn bg-paper text-ink hover:bg-ivory">
              Start a custom piece <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* New arrivals */}
      <section className="container-x pt-24">
        <Reveal>
          <SectionHead eyebrow="Just in" title="New arrivals" href="/shop?sort=newest" cta="See what's new" />
        </Reveal>
        <Reveal delay={120}>
          <ProductGrid items={newest} />
        </Reveal>
      </section>

      {/* Care */}
      <section className="container-x pt-28">
        <Reveal className="grid lg:grid-cols-3 gap-px bg-line border border-line">
          {[
            ["01", "Wear it often", "Silver loves to be worn. Natural skin oils keep it bright — the more you wear it, the better it looks."],
            ["02", "Store it dry", "Keep each piece in its pouch, away from moisture. Airtight storage slows natural tarnishing."],
            ["03", "Last on, first off", "Put jewellery on after perfume and lotions, and take it off before bathing or swimming."],
          ].map(([n, t, d]) => (
            <div key={n} className="bg-paper p-8 lg:p-10">
              <p className="display text-5xl text-sindoor/30">{n}</p>
              <p className="display text-2xl mt-4">{t}</p>
              <p className="text-sm text-muted leading-relaxed mt-3">{d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Social */}
      <section className="container-x pt-24 text-center">
        <p className="eyebrow">@roopmohana</p>
        <h2 className="display text-4xl sm:text-5xl mt-4">Worn by you</h2>
        <p className="text-muted mt-4 max-w-md mx-auto">Tag us on Instagram for a chance to be featured — and a little surprise in your next order.</p>
        <a href={store.instagram} target="_blank" rel="noopener" className="btn-outline mt-8">
          Follow on Instagram
        </a>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title, href, cta }: { eyebrow: string; title: string; href: string; cta: string }) {
  return (
    <div className="flex items-end justify-between gap-6 mb-10">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display text-4xl sm:text-5xl mt-3">{title}</h2>
      </div>
      <Link href={href} className="shrink-0 text-[12px] font-semibold tracking-[0.16em] uppercase flex items-center gap-2 hover:text-sindoor pb-2">
        {cta} <ArrowRight size={14} />
      </Link>
    </div>
  );
}
