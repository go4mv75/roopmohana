import { CartProvider } from "@/components/store/cart-store";
import { CartDrawer } from "@/components/store/cart-drawer";
import { ImageGuard } from "@/components/store/image-guard";
import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { getCategories } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { shipping } from "@/lib/config";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [categories, user] = await Promise.all([getCategories(), getCurrentUser()]);
  const nav = categories.map((c) => ({ slug: c.slug, name: c.name, count: c.count }));
  return (
    <CartProvider>
      <Header categories={nav} signedIn={!!user} isAdmin={user?.role === "admin"} />
      <main>{children}</main>
      <Footer categories={nav} />
      <CartDrawer freeShippingAbove={shipping.freeAbove} />
      <ImageGuard />
    </CartProvider>
  );
}
