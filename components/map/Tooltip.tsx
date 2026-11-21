"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatThreshold, type Criteria } from "@/lib/criteria";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";

export type TipState = { id: number; x: number; y: number; pinned: boolean } | null;

function favela(m: Municipality): string {
  if (m.fav === 0) return "0%";
  if (m.fav === -2) return "< 5%";
  if (m.fav === -1) return "a conferir";
  return pct(m.fav);
}

function Row(p: { label: string; meta: string; value: string; ok: boolean; on: boolean; unknown?: boolean }) {
  const cls = !p.on || p.unknown ? "ok na" : p.ok ? "ok" : "x";
  const mark = !p.on ? "–" : p.unknown ? "?" : p.ok ? "✓" : "✕";
  const title = !p.on ? "não conta neste cenário" : p.unknown ? "não verificado" : p.ok ? "cumpre" : "não cumpre";
  return (
    <div className={`tip-row${p.on ? "" : " off"}`}>
      <span className="k">
        {p.label} <em>{p.on ? p.meta : "desligado"}</em>
      </span>
      <span className="v num">{p.value}</span>
      <span className={cls} aria-label={title} title={title}>
        {mark}
      </span>
    </div>
  );
}

/** Floating city card, in the style of an election-night county tooltip. */
export function Tooltip({ tip, city, criteria }: { tip: TipState; city: Municipality | null; criteria: Criteria }) {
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
  const c = criteria;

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
        <Row label="Esgoto" meta={`≥ ${formatThreshold("esg", c.esg.min)}`} value={m.esg == null ? "sem rede" : pct(m.esg)} ok={m.okEsg} on={c.esg.on} />
        <Row label="Água" meta={`≥ ${formatThreshold("agua", c.agua.min)}`} value={pct(m.agua)} ok={m.okAgua} on={c.agua.on} />
        <Row label="Atenção Primária" meta={`≥ ${formatThreshold("aps", c.aps.min)}`} value={pct(m.aps)} ok={m.okAps} on={c.aps.on} />
        <Row label="Ideb" meta={`≥ ${formatThreshold("ideb", c.ideb.min)}`} value={dec1(m.ideb)} ok={m.okIdeb} on={c.ideb.on} />
        <Row label="Favelas" meta="< 5%" value={favela(m)} ok={m.okFav} on={c.fav.on} unknown={m.fav === -1} />
      </div>
      <div className={`tip-f ${m.pass ? "yes" : "no"}`}>
        {m.pass
          ? m.favPending
            ? "Passa, se as favelas forem menos de 5%"
            : "Pode pagar show"
          : `Barrada por: ${m.missing.join(", ")}`}
      </div>
    </div>
  );
}
