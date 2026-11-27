"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Scroll distance (px) that counts as a direction change, so small jitters don't toggle the bar. */
const THRESHOLD = 6;

/**
 * Sticky header that slides away while the page scrolls down and comes back as soon as it scrolls up.
 * It publishes its visible height as `--header-offset` on <html>, for other sticky elements to sit under it.
 */
export function AutoHideHeader({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const height = ref.current?.offsetHeight ?? 0;
        if (y <= height) setHidden(false);
        else if (y - last > THRESHOLD) setHidden(!ref.current?.contains(document.activeElement));
        else if (last - y > THRESHOLD) setHidden(false);
        if (Math.abs(y - last) > THRESHOLD) last = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const publish = () =>
      document.documentElement.style.setProperty("--header-offset", hidden ? "0px" : `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hidden]);

  return (
    <header
      ref={ref}
      onFocus={() => setHidden(false)}
      className={cn(
        "sticky top-0 z-40 bg-page/90 backdrop-blur-md transition-transform duration-200 ease-out",
        hidden && "-translate-y-full",
        className,
      )}
    >
      {children}
    </header>
  );
}
