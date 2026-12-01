"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { useCart, type CartLine } from "./cart-store";
import { QtyStepper } from "./cart-drawer";
import { WishButton } from "./wish-button";

export function BuyBox({ product, stock }: { product: Omit<CartLine, "quantity">; stock: number }) {
  const { add, setDrawerOpen } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [docked, setDocked] = useState(false);
  const buttons = useRef<HTMLDivElement>(null);
  const max = Math.min(10, stock);

  // On phones, once the main buttons scroll away above, a slim bar keeps "Add to bag" in reach.
  useEffect(() => {
    const el = buttons.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const addToBag = () => {
    add(product, qty);
    setDrawerOpen(true);
  };

  if (stock <= 0) {
    return (
      <div className="space-y-3">
        <p className="text-[15px]">
          <b className="text-sindoor">Sold out.</b> <span className="text-ink-soft">Our artisans can make this piece again for you.</span>
        </p>
        <Link href="/customise" className="btn-primary w-full">
          Request it made to order
        </Link>
        <WishButton productId={product.productId} withLabel />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        <div className="flex items-center gap-4">
          <QtyStepper value={qty} onChange={(v) => setQty(Math.max(1, Math.min(max, v)))} max={max} />
          {stock <= 3 ? (
            <p className="text-[13px] font-bold text-sindoor">Only {stock} left</p>
          ) : (
            <p className="text-[13px] text-muted">
              <b className="text-success font-semibold">In stock</b>, ready to dispatch
            </p>
          )}
        </div>
        <div ref={buttons} className="grid grid-cols-[1fr_auto] gap-3">
          <button className="btn-primary" onClick={addToBag}>
            Add to bag
          </button>
          <WishButton productId={product.productId} className="!w-12 !h-12 !rounded-none border border-line" />
        </div>
        <button
          className="btn-accent w-full"
          onClick={() => {
            add(product, qty);
            router.push("/checkout");
          }}
        >
          Buy it now
        </button>
      </div>

      <div
        aria-hidden={!docked}
        inert={!docked}
        className={`lg:hidden fixed inset-x-0 bottom-0 z-40 bg-paper/[0.97] border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-4 transition-transform duration-500 ease-[var(--ease-soft)] ${
          docked ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-muted truncate">{product.name}</p>
          <p className="text-lg font-bold tabular-nums leading-tight">{money(product.price)}</p>
        </div>
        <button className="btn-primary !h-11 !px-6" onClick={addToBag}>
          Add to bag
        </button>
      </div>
    </>
  );
}
