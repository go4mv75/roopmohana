import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, ne, or, sql, type SQL } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { getDb, schema } from "@/db";

const { products, categories } = schema;

export type ProductCard = {
  id: number;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  hoverImage: string | null;
  inStock: boolean;
  category: string | null;
  weightGrams: string | null;
};

const cardColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  images: products.images,
  stock: products.stock,
  category: categories.name,
  weightGrams: products.weightGrams,
};

type CardRow = { images: string[]; stock: number } & Omit<ProductCard, "image" | "hoverImage" | "inStock">;
const toCard = ({ images, stock, ...rest }: CardRow): ProductCard => ({
  ...rest,
  image: images[0] ?? null,
  hoverImage: images[1] ?? null,
  inStock: stock > 0,
});

async function getCategoriesQuery() {
  const db = await getDb();
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
      image: categories.image,
      count: sql<number>`count(${products.id})::int`,
      minPrice: sql<number | null>`min(${products.price})::int`,
      maxPrice: sql<number | null>`max(${products.price})::int`,
      fallbackImage: sql<string | null>`(array_agg(${products.images}->>0 order by ${products.featured} desc, ${products.id}) filter (where ${products.images}->>0 is not null))[1]`,
    })
    .from(categories)
    .leftJoin(products, and(eq(products.categoryId, categories.id), eq(products.active, true)))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map(({ fallbackImage, ...c }) => ({ ...c, image: c.image ?? fallbackImage }));
}

async function getCategoryQuery(slug: string) {
  const db = await getDb();
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug));
  return row ?? null;
}

export type SortKey = "featured" | "newest" | "price-asc" | "price-desc";

async function listProductsQuery(opts: {
  category?: string;
  q?: string;
  sort?: SortKey;
  min?: number;
  max?: number;
  inStockOnly?: boolean;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  const where: SQL[] = [eq(products.active, true)];
  if (opts.category) where.push(eq(categories.slug, opts.category));
  if (opts.q) {
    const term = `%${opts.q.replace(/[%_]/g, "")}%`;
    where.push(or(ilike(products.name, term), ilike(products.description, term), ilike(categories.name, term))!);
  }
  if (opts.min != null) where.push(gte(products.price, opts.min));
  if (opts.max != null) where.push(lte(products.price, opts.max));
  if (opts.inStockOnly) where.push(sql`${products.stock} > 0`);

  const order =
    opts.sort === "price-asc"
      ? [asc(products.price)]
      : opts.sort === "price-desc"
        ? [desc(products.price)]
        : opts.sort === "newest"
          ? [desc(products.createdAt), desc(products.id)]
          : [desc(sql`${products.stock} > 0`), desc(products.featured), desc(products.id)];

  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...where))
    .orderBy(...order)
    .limit(opts.limit ?? 24)
    .offset(opts.offset ?? 0);

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...where));

  return { items: rows.map(toCard), total };
}

async function getFeaturedQuery(limit = 8) {
  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.active, true), eq(products.featured, true)))
    .orderBy(desc(sql`${products.stock} > 0`), desc(products.id))
    .limit(limit);
  return rows.map(toCard);
}

async function getNewArrivalsQuery(limit = 8) {
  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.active, true), sql`${products.stock} > 0`))
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(limit);
  return rows.map(toCard);
}

async function getProductQuery(slug: string) {
  const db = await getDb();
  const [row] = await db
    .select({ product: products, category: categories })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.active, true)));
  return row ?? null;
}

export async function getRelated(productId: number, categoryId: number | null, limit = 4) {
  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.active, true),
        ne(products.id, productId),
        categoryId ? eq(products.categoryId, categoryId) : undefined,
      ),
    )
    .orderBy(desc(sql`${products.stock} > 0`), sql`random()`)
    .limit(limit);
  return rows.map(toCard);
}

/**
 * What a jeweller would bring out next: which collections are traditionally worn with which.
 * Earlier entries are offered first; any other collection can still fill the row.
 */
const PAIRS: Record<string, string[]> = {
  anklets: ["toe-rings", "bracelets", "earrings", "rings"],
  "toe-rings": ["anklets", "rings", "bracelets"],
  earrings: ["necklaces", "pendants", "rings", "bracelets"],
  necklaces: ["earrings", "rings", "bracelets"],
  pendants: ["earrings", "rings", "bracelets"],
  rings: ["bracelets", "earrings", "kada", "pendants"],
  bracelets: ["rings", "earrings", "pendants"],
  kada: ["rings", "earrings", "bracelets"],
  mangalsutra: ["earrings", "toe-rings", "rings", "anklets"],
};

/** Pieces from other collections to wear with this one: one per collection, best pairing first, in stock only. */
export async function getPairings(productId: number, categorySlug: string | null, limit = 4) {
  const db = await getDb();
  const rows = await db
    .select({ ...cardColumns, categorySlug: categories.slug })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.active, true),
        ne(products.id, productId),
        sql`${products.stock} > 0`,
        categorySlug ? sql`${categories.slug} is distinct from ${categorySlug}` : undefined,
      ),
    )
    .orderBy(sql`random()`)
    .limit(60);

  const firstPerCategory = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (r.categorySlug && !firstPerCategory.has(r.categorySlug)) firstPerCategory.set(r.categorySlug, r);
  const preferred = (categorySlug && PAIRS[categorySlug]) || [];
  const order = [...preferred, ...[...firstPerCategory.keys()].filter((k) => !preferred.includes(k))];
  return order
    .map((slug) => firstPerCategory.get(slug))
    .filter((r): r is (typeof rows)[number] => Boolean(r))
    .slice(0, limit)
    .map(({ categorySlug, ...r }) => (void categorySlug, toCard(r)));
}

export async function getCardsByIds(ids: number[]) {
  if (!ids.length) return [];
  const db = await getDb();
  const rows = await db
    .select(cardColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.active, true), inArray(products.id, ids)));
  return rows.map(toCard);
}

/**
 * Public catalogue reads are cached for a couple of minutes (and dropped at once
 * when the admin changes a product or category, via updateTag("catalog")).
 * Pages then render without waiting on the database for every visitor.
 * Stock shown on cards may lag by up to that long; checkout always re-checks it.
 */
export const CATALOG_TAG = "catalog";
const cached = <A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string) =>
  cache(unstable_cache(fn, ["catalog", key], { tags: [CATALOG_TAG], revalidate: 120 }));

export const getCategories = cached(getCategoriesQuery, "categories");
export const getCategory = cached(getCategoryQuery, "category");
export const listProducts = cached(listProductsQuery, "list");
export const getFeatured = cached(getFeaturedQuery, "featured");
export const getNewArrivals = cached(getNewArrivalsQuery, "new");
export const getProduct = cached(getProductQuery, "product");
