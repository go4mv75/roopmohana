import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Card } from "@/lib/catalog";
import { money } from "@/lib/format";
import { WishButton } from "./wish-button";

/**
 * A piece on the counter: the photo sits in a lit arch window (shot on white, it blends into
 * the window's own light), with a jeweller's price tag hanging off the sill.
 */
export function ProductCard({ p, priority = false, showcase = false }: { p: Card; priority?: boolean; showcase?: boolean }) {
  const off = p.compareAtPrice ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const sizes = showcase ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw";
  return (
    <article className={`group relative flex flex-col ${showcase ? "col-span-2 md:row-span-2" : ""}`}>
      <Link href={`/product/${p.slug}`} className="flex flex-col flex-1 rm-card">
        <div className={`relative ${showcase ? "aspect-[4/5] sm:aspect-[5/4] md:aspect-auto md:flex-1 md:min-h-[520px]" : "aspect-[4/5]"}`}>
          <div className="absolute inset-0 arch overflow-hidden bg-well">
            {p.image && (
              <Image
                src={p.image}
                alt={p.name}
                fill
                priority={priority}
                sizes={sizes}
                className={`object-cover mix-blend-multiply transition-[transform,opacity] duration-[1200ms] ease-[var(--ease-soft)] group-hover:scale-[1.05] ${
                  p.hoverImage ? "group-hover:opacity-0" : ""
                }`}
              />
            )}
            {p.hoverImage && (
              <Image
                src={p.hoverImage}
                alt=""
                fill
                sizes={sizes}
                className="object-cover mix-blend-multiply opacity-0 transition-opacity duration-700 group-hover:opacity-100"
              />
            )}
            {!p.inStock && (
              <span className="absolute inset-x-0 bottom-0 py-2 text-center bg-night/75 text-[#fbf8f3] text-[10px] font-bold tracking-[0.2em] uppercase">
                Sold out · can be made to order
              </span>
            )}
          </div>

          <span className={`rm-tag ${showcase ? "rm-tag-lg" : ""}`}>
            <span className="rm-tag-body">
              <span className="tabular-nums">{money(p.price)}</span>
              {p.compareAtPrice && p.inStock && off > 0 && (
                <>
                  <s className="text-muted font-medium text-[0.8em] tabular-nums">{money(p.compareAtPrice)}</s>
                  <span className="text-sindoor text-[0.8em]">−{off}%</span>
                </>
              )}
            </span>
          </span>
        </div>

        <div className={`pt-8 ${showcase ? "sm:pt-9" : ""}`}>
          <h3
            className={`display leading-[1.12] group-hover:text-sindoor transition-colors line-clamp-2 ${
              showcase ? "text-[28px] sm:text-[36px] lg:text-[42px]" : "text-[19px] sm:text-[21px]"
            }`}
          >
            {p.name}
          </h3>
          <p className="mt-1.5 text-[12px] text-muted">
            {p.category}
            {p.weightGrams && <> · {p.weightGrams} g</>}
          </p>
        </div>
      </Link>
      <WishButton productId={p.id} className="absolute right-0 top-0" />
    </article>
  );
}

export function ProductGrid({ items, priorityCount = 0 }: { items: Card[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12 sm:gap-y-16">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}
