"use client";

import { useEffect } from "react";

/**
 * Discourages casual image saving: no right-click "Save image", no dragging
 * pictures to the desktop. (Anything shown on screen can still be screenshotted;
 * the watermark on product photos covers that case.)
 */
export function ImageGuard() {
  useEffect(() => {
    const block = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("img, picture, [data-protected]")) e.preventDefault();
    };
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
    };
  }, []);
  return null;
}
