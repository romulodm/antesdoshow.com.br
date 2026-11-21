"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";

export type TipState = { id: number; x: number; y: number; pinned: boolean } | null;

function favela(m: Municipality): string {
  if (m.fav === 0) return "0%";
  if (m.fav === -2) return "< 5%";
  if (m.fav === -1) return "?";
  return pct(m.fav);
}

function Row(p: { label: string; meta: string; value: string; ok: boolean; unknown?: boolean }) {
  const cls = p.unknown ? "ok na" : p.ok ? "ok" : "x";
  return (
    <div className="tip-row">
      <span className="k">
        {p.label} <em>{p.meta}</em>
      </span>
      <span className="v num">{p.value}</span>
      <span className={cls} aria-label={p.unknown ? "não verificado" : p.ok ? "cumpre" : "não cumpre"}>
        {p.unknown ? "?" : p.ok ? "✓" : "✕"}
      </span>
    </div>
  );
}

/** Floating city card, in the style of an election-night county tooltip. */
export function Tooltip({ tip, city }: { tip: TipState; city: Municipality | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  // Keep the card inside the viewport.
  useLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    let left = tip.x + 16;
    let top = tip.y + 16;
    if (left + w > window.innerWidth - 8) left = tip.x - w - 16;
    if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - h - 8);
    setPos({ left: Math.max(8, left), top });
  }, [tip]);

  if (!tip || !city) return null;
  const m = city;

  return (
    <div
      ref={ref}
      className={`tip${tip.pinned ? " pinned" : ""}`}
      role="tooltip"
      style={{ left: pos?.left ?? tip.x + 16, top: pos?.top ?? tip.y + 16 }}
    >
      <div className="tip-h">
        <span className="tip-uf">{m.uf}</span>
        <div>
          <b>{m.nome}</b>
          <small className="num">{fmt(m.pop)} habitantes</small>
        </div>
      </div>
      <div className="tip-rows">
        <Row label="Esgoto" meta="≥ 90%" value={m.esg == null ? "sem rede" : pct(m.esg)} ok={m.okEsg} />
        <Row label="Água" meta="≥ 90%" value={pct(m.agua)} ok={m.okAgua} />
        <Row label="Atenção Primária" meta="≥ 80%" value={pct(m.aps)} ok={m.okAps} />
        <Row label="Ideb" meta="≥ 7,0" value={dec1(m.ideb)} ok={m.okIdeb} />
        <Row label="Favelas" meta="< 5%" value={favela(m)} ok={m.okFav} unknown={m.favUnknown} />
      </div>
      <div className={`tip-f ${m.pass ? "yes" : "no"}`}>
        {m.pass ? "Pode pagar show" : `Barrada por: ${m.missing.join(", ")}`}
      </div>
    </div>
  );
}
