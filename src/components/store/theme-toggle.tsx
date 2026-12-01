"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "rm-theme";

function apply(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
}

/**
 * Light / dark switch. Follows the device until the visitor picks one, then remembers it.
 * Both icons render on the server; CSS shows the right one, so nothing flickers on hydration.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => {
      try {
        if (localStorage.getItem(KEY)) return;
      } catch {}
      apply(mq.matches ? "dark" : "light");
    };
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, []);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && "startViewTransition" in document) {
      (document as Document & { startViewTransition: (cb: () => void) => unknown }).startViewTransition(() => apply(next));
    } else {
      apply(next);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark theme"
      title="Light / dark"
      className={`relative p-2 grid place-items-center hover:text-sindoor transition-colors ${className}`}
    >
      <Moon size={19} strokeWidth={1.5} className="rm-theme-moon" />
      <Sun size={19} strokeWidth={1.5} className="rm-theme-sun" />
    </button>
  );
}
