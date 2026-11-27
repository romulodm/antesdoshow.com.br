"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** How far below the top of the window a heading must pass to count as the section being read (px). */
const READ_LINE = 140;

/**
 * "Nesta página": the table of contents of the methodology page, with the section being read highlighted.
 * The current section is the last one whose top has passed READ_LINE; at the very bottom of the page it
 * is the last section, even if it is too short to reach the line.
 */
export function TocNav({ sections }: { sections: { id: string; label: string }[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current: string | null = null;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= READ_LINE) current = s.id;
      }
      setActive(atBottom ? sections.at(-1)!.id : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  return (
    <nav aria-label="Nesta página" className="hidden lg:block">
      <div className="sticky top-[calc(var(--header-offset,0px)+24px)] transition-[top] duration-200">
        <div className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">Nesta página</div>
        <ol className="m-0 grid list-none gap-0.5 border-l border-line p-0 text-[13px]">
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={on ? "location" : undefined}
                  className={cn(
                    "-ml-px block border-l-2 py-1 pl-3 no-underline transition-colors",
                    on ? "border-world font-medium text-ink" : "border-transparent text-muted hover:text-ink",
                  )}
                >
                  {s.label}
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
