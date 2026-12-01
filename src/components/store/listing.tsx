import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { getCategories, listProducts, type SortKey } from "@/lib/catalog";
import { categoryHindi } from "@/lib/config";
import { money } from "@/lib/format";
import { ProductCard } from "./product-card";
import { SortSelect } from "./sort-select";
import { Mandala } from "./mandala";

const PAGE_SIZE = 24;
const PRICE_BANDS = [
  { key: "u2", label: "Under ₹2,000", min: undefined, max: 200000 },
  { key: "2-5", label: "₹2,000 – ₹5,000", min: 200000, max: 500000 },
  { key: "5-10", label: "₹5,000 – ₹10,000", min: 500000, max: 1000000 },
  { key: "10p", label: "Above ₹10,000", min: 1000000, max: undefined },
] as const;

export type ListingParams = { q?: string; sort?: string; price?: string; page?: string; stock?: string };

/**
 * The jeweller's counter: a night-velvet header naming the collection (with its Hindi name),
 * the facts a buyer asks first, arch-window tabs to step between collections, then the tray.
 */
export async function Listing({
  basePath,
  category,
  params,
  title,
  description,
}: {
  basePath: string;
  category?: string;
  params: ListingParams;
  title: string;
  description?: string | null;
}) {
  const page = Math.max(1, Number(params.page) || 1);
  const band = PRICE_BANDS.find((b) => b.key === params.price);
  const sort = (["featured", "newest", "price-asc", "price-desc"].includes(params.sort ?? "") ? params.sort : "featured") as SortKey;
  const q = params.q?.trim().slice(0, 80) || undefined;
  const inStockOnly = params.stock === "1";

  const [{ items, total }, allCategories] = await Promise.all([
    listProducts({
      category,
      q,
      sort,
      min: band?.min,
      max: band?.max,
      inStockOnly,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    }),
    getCategories(),
  ]);
  const categories = allCategories.filter((c) => c.count > 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (patch: Partial<ListingParams>, path = basePath) => {
    const next = new URLSearchParams();
    const merged = { ...params, page: undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, String(v));
    const s = next.toString();
    return s ? `${path}?${s}` : path;
  };

  // Facts for the header: the whole collection, before any filter.
  const current = categories.find((c) => c.slug === category);
  const scope = current ? [current] : categories;
  const pieces = scope.reduce((n, c) => n + c.count, 0);
  const prices = scope.flatMap((c) => [c.minPrice, c.maxPrice]).filter((v): v is number => v != null);
  const lo = prices.length ? Math.min(...prices) : null;
  const hi = prices.length ? Math.max(...prices) : null;
  const hindi = q ? null : categoryHindi[category ?? "all"];
  const filtered = Boolean(band || inStockOnly);

  // Editorial rhythm only on the plain first page: one showcase piece, one note from the counter.
  const editorial = page === 1 && !q && !filtered && sort === "featured" && items.length >= 5;
  const noteAt = editorial && items.length >= 9 ? 7 : -1;

  return (
    <>
      <header className="theme-light relative isolate overflow-hidden bg-night text-paper">
        <svg
          aria-hidden
          viewBox="-100 -100 200 200"
          className="absolute -z-10 right-[-18vmin] top-1/2 -translate-y-1/2 w-[86vmin] h-[86vmin] text-gold/25 max-sm:top-[38%] max-sm:right-[-34vmin]"
        >
          <Mandala />
        </svg>
        <div aria-hidden className="absolute -z-10 inset-0 bg-[radial-gradient(60%_80%_at_12%_0%,rgba(176,52,72,0.35),transparent_70%)]" />

        <div className="container-x pt-10 sm:pt-14 lg:pt-16">
          <nav className="text-xs text-paper/55 flex gap-2" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-paper">Home</Link>/
            {current || q ? <Link href="/shop" className="hover:text-paper">Shop</Link> : <span className="text-paper/80">Shop</span>}
          </nav>

          <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-1">
            <h1 className="display text-[56px] sm:text-[84px] lg:text-[108px] leading-[0.88] tracking-[-0.02em]">{title}</h1>
            {hindi && (
              <p lang="hi" className="font-[family-name:var(--font-deva)] text-[34px] sm:text-[48px] lg:text-[60px] leading-none text-[#e9c9c2]/85 pb-1">
                {hindi}
              </p>
            )}
          </div>

          {q ? (
            <p className="mt-5 text-[17px] text-paper/75">
              <b className="text-paper font-semibold">{total}</b> {total === 1 ? "piece matches" : "pieces match"}{" "}
              <b className="text-paper font-semibold">“{q}”</b>
              <Link href={href({ q: undefined }, "/shop")} className="ml-3 underline underline-offset-4 text-paper/60 hover:text-paper">
                Clear search
              </Link>
            </p>
          ) : (
            <>
              {description && <p className="mt-5 max-w-xl text-[16px] sm:text-[17px] leading-relaxed text-paper/70">{description}</p>}
              <p className="mt-6 flex flex-wrap gap-x-3 gap-y-1 text-[15px] sm:text-base text-paper/70">
                <span>
                  <b className="text-paper font-semibold">{pieces}</b> {pieces === 1 ? "piece" : "pieces"}
                </span>
                {lo != null && hi != null && (
                  <>
                    <span aria-hidden className="text-gold">✦</span>
                    <span>
                      <b className="text-paper font-semibold tabular-nums">{lo === hi ? money(lo) : `${money(lo)} – ${money(hi)}`}</b>
                    </span>
                  </>
                )}
                <span aria-hidden className="text-gold">✦</span>
                <span>
                  <b className="text-paper font-semibold">92.5%</b> pure silver
                </span>
              </p>
            </>
          )}

          {/* Step between collections through their windows */}
          <nav aria-label="Collections" className="mt-9 lg:mt-12 -mx-4 sm:-mx-6 lg:mx-0 overflow-x-auto scrollbar-none">
            <ul className="flex w-max gap-3 sm:gap-4 px-4 sm:px-6 lg:px-0">
              <ArchTab href={href({}, "/shop")} active={!category && !q} label="All" image={categories.find((c) => c.image)?.image ?? null} />
              {categories.map((c) => (
                <ArchTab key={c.slug} href={href({}, `/collections/${c.slug}`)} active={category === c.slug} label={c.name} image={c.image} />
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <div className="container-x">
        {/* Filters: one quiet strip, readable on a phone */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5 border-b border-line">
          <div className="-mx-4 sm:mx-0 overflow-x-auto scrollbar-none">
            <ul className="flex w-max gap-2 px-4 sm:px-0" aria-label="Filter by price">
              <Chip href={href({ price: undefined })} active={!band}>
                Any price
              </Chip>
              {PRICE_BANDS.map((b) => (
                <Chip key={b.key} href={href({ price: b.key })} active={band?.key === b.key}>
                  {b.label}
                </Chip>
              ))}
              <li aria-hidden className="w-px self-stretch bg-line mx-1" />
              <Chip href={href({ stock: inStockOnly ? undefined : "1" })} active={inStockOnly}>
                In stock
              </Chip>
            </ul>
          </div>
          <div className="flex items-center gap-5 ml-auto">
            {filtered && (
              <p className="text-sm text-muted">
                <b className="text-ink font-semibold">{total}</b> of {pieces}
              </p>
            )}
            <SortSelect value={sort} />
          </div>
        </div>

        {items.length ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12 sm:gap-y-16 pt-10 sm:pt-12">
            {items.map((p, i) => (
              <Fragment key={p.id}>
                {i === noteAt && <CounterNote />}
                <ProductCard p={p} priority={i < 4} showcase={editorial && i === 0} />
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="py-24 text-center">
            <p className="display text-4xl">Nothing on the counter for that</p>
            <p className="text-muted mt-3">Try a different price, or ask us to make the piece you have in mind.</p>
            <div className="flex gap-3 justify-center mt-8">
              <Link href={basePath} className="btn-outline">
                Clear filters
              </Link>
              <Link href="/customise" className="btn-primary">
                Have it made
              </Link>
            </div>
          </div>
        )}

        {pages > 1 && (
          <nav className="flex justify-center gap-2 mt-16" aria-label="Pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={href({ page: n === 1 ? undefined : String(n) })}
                aria-current={n === page ? "page" : undefined}
                className={`w-11 h-11 grid place-items-center text-sm rounded-full border tabular-nums ${n === page ? "bg-ink text-paper border-ink" : "border-line hover:border-ink"}`}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}


function ArchTab({ href, active, label, image }: { href: string; active: boolean; label: string; image: string | null }) {
  return (
    <li>
      <Link href={href} scroll={false} aria-current={active ? "page" : undefined} className="group block w-[76px] sm:w-[88px] text-center">
        <span
          className={`relative block aspect-[3/4] arch overflow-hidden bg-well transition-[opacity,transform] duration-500 ease-[var(--ease-soft)] ${
            active ? "opacity-100 -translate-y-1.5" : "opacity-60 group-hover:opacity-100 group-hover:-translate-y-1"
          }`}
        >
          {image && <Image src={image} alt="" fill sizes="88px" className="object-cover mix-blend-multiply" />}
        </span>
        <span
          className={`block mt-2 mb-3 text-[12px] leading-tight truncate transition-colors ${
            active ? "text-paper font-semibold" : "text-paper/60 group-hover:text-paper"
          }`}
        >
          {label}
        </span>
        <span aria-hidden className={`block h-[3px] mx-auto transition-[width,background] duration-500 ${active ? "w-full bg-[#e9c9c2]" : "w-0 bg-transparent"}`} />
      </Link>
    </li>
  );
}

function Chip({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={`inline-flex items-center h-9 px-4 rounded-full border text-[13px] whitespace-nowrap transition-colors ${
          active ? "bg-ink text-paper border-ink font-semibold" : "border-line text-ink-soft hover:border-ink hover:text-ink"
        }`}
      >
        {children}
      </Link>
    </li>
  );
}

/** A word from the counter, set into the tray between pieces. */
function CounterNote() {
  return (
    <aside className="theme-light col-span-2 md:col-span-1 relative isolate overflow-hidden arch bg-night text-paper px-6 pt-14 pb-8 flex flex-col justify-end min-h-[300px]">
      <svg aria-hidden viewBox="-100 -100 200 200" className="absolute -z-10 left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 w-[150%] text-gold/20">
        <Mandala />
      </svg>
      <p className="display text-[84px] leading-none text-[#e9c9c2] tabular-nums">92.5</p>
      <p className="mt-4 text-[15px] leading-relaxed text-paper/80">
        Out of every hundred parts, ninety-two and a half are pure silver. That is what <b className="text-paper">925</b> means, and every
        piece is checked by hand before it leaves us.
      </p>
    </aside>
  );
}
