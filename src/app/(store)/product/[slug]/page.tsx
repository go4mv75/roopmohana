import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPairings, getProduct, getRelated } from "@/lib/catalog";
import { money } from "@/lib/format";
import { categoryHindi, shipping, siteUrl, store } from "@/lib/config";
import { ProductGrid } from "@/components/store/product-card";
import { Gallery } from "@/components/store/gallery";
import { BuyBox } from "@/components/store/buy-box";
import { WhatsAppIcon } from "@/components/store/brand-icons";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const row = await getProduct((await params).slug);
  if (!row) return {};
  const p = row.product;
  const desc = (p.shortDescription ?? p.description ?? "").split("\n")[0].slice(0, 160);
  return {
    title: p.name,
    description: desc,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: desc, images: p.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const row = await getProduct(slug);
  if (!row) notFound();
  const { product: p, category } = row;
  const [pairings, related] = await Promise.all([getPairings(p.id, category?.slug ?? null), getRelated(p.id, p.categoryId)]);
  const paragraphs = (p.description || p.shortDescription || "").split(/\n{2,}/).filter(Boolean);
  const short = (p.shortDescription ?? "").split(/\n{2,}/).filter(Boolean);
  const off = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images.map((i) => (i.startsWith("http") ? i : `${siteUrl()}${i}`)),
    description: paragraphs.join(" ").slice(0, 500),
    sku: p.sku ?? undefined,
    brand: { "@type": "Brand", name: store.name },
    material: p.material,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (p.price / 100).toFixed(2),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl()}/product/${p.slug}`,
    },
  };

  const waText = encodeURIComponent(`Hi Roop Mohana, I'm interested in "${p.name}" (${siteUrl()}/product/${p.slug})`);

  const hindi = category ? categoryHindi[category.slug] : undefined;
  const sterling = /925|sterling/i.test(p.material);
  const freeShip = p.price >= shipping.freeAbove;
  const facts: [string, string][] = [
    sterling ? ["92.5%", "pure silver"] : [p.material, "material"],
    ...(p.weightGrams ? ([[`${p.weightGrams} g`, "approx. weight"]] as [string, string][]) : []),
    ["1–3 days", "to dispatch"],
    freeShip ? ["Free", "shipping"] : [money(shipping.flatFee), `shipping, free over ${money(shipping.freeAbove)}`],
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="container-x grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-10 lg:gap-16 xl:gap-20 pt-0 sm:pt-8 lg:pt-10">
        <Gallery images={p.images} name={p.name} />

        <div className="lg:pt-4">
          <nav className="text-xs text-muted flex gap-2 flex-wrap" aria-label="Breadcrumb">
            <Link href="/shop" className="hover:text-ink">Shop</Link>
            {category && (
              <>
                /
                <Link href={`/collections/${category.slug}`} className="hover:text-ink">
                  {category.name}
                </Link>
                {hindi && (
                  <span lang="hi" className="font-[family-name:var(--font-deva)] text-sindoor/80 ml-1">
                    {hindi}
                  </span>
                )}
              </>
            )}
          </nav>

          <h1 className="display text-[44px] sm:text-[56px] xl:text-[64px] leading-[0.98] tracking-[-0.02em] mt-4 text-balance">{p.name}</h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-6">
            <span className="text-[34px] sm:text-[38px] font-bold tracking-[-0.02em] tabular-nums leading-none">{money(p.price)}</span>
            {p.compareAtPrice && off > 0 && (
              <>
                <s className="text-muted text-lg tabular-nums">{money(p.compareAtPrice)}</s>
                <span className="rounded-full bg-sindoor-soft text-sindoor text-[12px] font-bold px-3 py-1">You save {off}%</span>
              </>
            )}
          </div>
          <p className="text-[13px] text-muted mt-2">Inclusive of all taxes</p>

          {/* The jeweller's slip: the facts a buyer asks for first, in bold */}
          <dl className="mt-8 grid grid-cols-2 sm:grid-flow-col sm:auto-cols-fr border-y border-line divide-line max-sm:[&>div:nth-child(odd)]:border-r sm:divide-x max-sm:[&>div:nth-child(n+3)]:border-t">
            {facts.map(([big, small]) => (
              <div key={small} className="px-4 first:pl-0 sm:first:pl-0 py-4 border-line">
                <dt className="sr-only">{small}</dt>
                <dd>
                  <span className="block display text-[26px] sm:text-[28px] leading-none tabular-nums">{big}</span>
                  <span className="block mt-1.5 text-[12px] leading-snug text-muted">{small}</span>
                </dd>
              </div>
            ))}
          </dl>

          {short.length > 0 && (
            <div className="mt-7 text-[16px] text-ink-soft leading-relaxed space-y-2 max-w-[60ch]">
              {short.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </div>
          )}

          <div className="mt-8">
            <BuyBox
              product={{ productId: p.id, slug: p.slug, name: p.name, price: p.price, image: p.images[0] ?? null }}
              stock={p.stock}
            />
          </div>

          <a
            href={`https://wa.me/${store.whatsapp}?text=${waText}`}
            target="_blank"
            rel="noopener"
            className="mt-4 flex items-center justify-center gap-2 text-[13px] font-semibold text-ink-soft hover:text-sindoor py-2"
          >
            <WhatsAppIcon size={16} /> Ask us about this piece on WhatsApp
          </a>

          <div className="mt-8 divide-y divide-line border-y border-line">
            <Accordion title="The piece" open>
              <div className="prose-rm">
                {paragraphs.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
                {p.sku && <p className="text-xs text-muted">SKU {p.sku}</p>}
              </div>
            </Accordion>
            <Accordion title="Silver & care">
              <div className="prose-rm">
                <p>
                  Crafted in {p.material}
                  {p.weightGrams ? `, approx. ${p.weightGrams} g` : ""}. Plated finishes (rose gold, gold tone) are decorative and
                  may soften with wear.
                </p>
                <p>
                  Silver naturally tarnishes over time. Store in the pouch provided, away from moisture, perfume and chemicals. A
                  soft silver-polishing cloth restores the shine.
                </p>
              </div>
            </Accordion>
            <Accordion title="Shipping & returns">
              <div className="prose-rm">
                <p>
                  Dispatched within 1–3 business days; delivered across India in 3–7 business days. Free shipping on prepaid orders
                  above {money(shipping.freeAbove)}. Every order comes gift-ready.
                </p>
                <p>
                  Unused pieces in original packaging can be returned or exchanged. See our{" "}
                  <Link href="/policies/returns" className="underline underline-offset-4">returns policy</Link>.
                </p>
              </div>
            </Accordion>
          </div>
        </div>
      </section>

      {pairings.length > 0 && (
        <section className="container-x pt-28">
          <h2 className="display text-4xl sm:text-5xl">Wear it with</h2>
          <p className="mt-3 mb-12 text-[16px] text-ink-soft max-w-xl">
            Pieces from our other collections that sit well beside {pairingNoun(category?.slug ?? "")}.
          </p>
          <ProductGrid items={pairings} />
        </section>
      )}

      {related.length > 0 && category && (
        <section className="container-x pt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 mb-12">
            <div>
              <h2 className="display text-4xl sm:text-5xl">Still deciding?</h2>
              <p className="mt-3 text-[16px] text-ink-soft">
                More from our {category.name.toLowerCase()}
                {categoryHindi[category.slug] && (
                  <span lang="hi" className="font-[family-name:var(--font-deva)] text-sindoor ml-2">
                    {categoryHindi[category.slug]}
                  </span>
                )}
              </p>
            </div>
            <Link href={`/collections/${category.slug}`} className="btn-outline">
              See all {category.name.toLowerCase()}
            </Link>
          </div>
          <ProductGrid items={related} />
        </section>
      )}
    </>
  );
}

function Accordion({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="group py-1" open={open}>
      <summary className="flex justify-between items-center py-4 cursor-pointer list-none display text-[22px]">
        {title}
        <span aria-hidden className="font-sans text-xl leading-none text-muted group-open:rotate-45 transition-transform">+</span>
      </summary>
      <div className="pb-4 text-[15px]">{children}</div>
    </details>
  );
}

/** "your payal", "these earrings": how the pairing line names the piece being viewed. */
function pairingNoun(slug: string) {
  const noun: Record<string, string> = {
    rings: "this ring",
    pendants: "this pendant",
    earrings: "these earrings",
    necklaces: "this necklace",
    bracelets: "this bracelet",
    anklets: "your payal",
    "toe-rings": "your bichiya",
    kada: "this kada",
    mangalsutra: "your mangalsutra",
  };
  return noun[slug] ?? "this piece";
}
