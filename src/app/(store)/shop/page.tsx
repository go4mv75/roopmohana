import type { Metadata } from "next";
import { Listing, type ListingParams } from "@/components/store/listing";

export const metadata: Metadata = {
  title: "Shop all silver jewellery",
  description: "Browse handcrafted 925 sterling silver rings, pendants, earrings, bracelets, anklets and more.",
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<ListingParams> }) {
  const params = await searchParams;
  return (
    <>
      <Listing basePath="/shop" params={params} title={params.q ? "Search" : "All jewellery"} />
    </>
  );
}
