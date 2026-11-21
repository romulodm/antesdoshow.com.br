/** Pieces shared by the state and city panels. */
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";
import { STATE_NAME } from "@/lib/constants";
import type { ThresholdKey } from "@/lib/criteria";
import { dec1, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import { StateFlag } from "../StateFlag";
import { Chip } from "../ui";

/** The four indicators with a numeric target, in display order. */
export type Indicator = {
  key: ThresholdKey;
  label: string;
  /** Full scale of the bar (100 for percentages, 10 for Ideb). */
  scale: number;
  value: (m: Municipality) => number | null;
  meets: (m: Municipality) => boolean;
};

export const INDICATORS: Indicator[] = [
  // No sewage data counts as 0%, as in the criterion.
  { key: "esg", label: "Esgoto coletado", scale: 100, value: (m) => m.esg ?? 0, meets: (m) => m.okEsg },
  { key: "agua", label: "Água potável", scale: 100, value: (m) => m.agua, meets: (m) => m.okAgua },
  { key: "aps", label: "Atenção Primária", scale: 100, value: (m) => m.aps, meets: (m) => m.okAps },
  { key: "ideb", label: "Ideb anos iniciais", scale: 10, value: (m) => m.ideb, meets: (m) => m.okIdeb },
];

export function formatIndicator(key: ThresholdKey, v: number | null): string {
  if (v == null) return "—";
  return key === "ideb" ? dec1(v) : pct(v);
}

/** Bar with the value filled and a white tick at the scenario's minimum. */
export function MeterBar({
  value,
  min,
  scale,
  meets,
  on,
}: {
  value: number | null;
  min: number;
  scale: number;
  meets: boolean;
  on: boolean;
}) {
  const fill = !on ? "bg-[#555]" : meets ? "bg-yes" : "bg-no";
  return (
    <div className="relative h-1.5 rounded-[3px] bg-track" aria-hidden="true">
      <i
        className={cn("absolute inset-y-0 left-0 rounded-[3px]", fill)}
        style={{ width: `${Math.min(100, ((value ?? 0) / scale) * 100)}%` }}
      />
      <u
        className="absolute -inset-y-[3px] -ml-px w-0.5 rounded-[1px] bg-[#fafaf9]"
        style={{ left: `${(min / scale) * 100}%` }}
      />
    </div>
  );
}

export function PassChip({ m }: { m: Municipality }) {
  return <Chip tone={m.pass ? "yes" : "no"}>{m.pass ? "Passa" : "Barrada"}</Chip>;
}

/** Flag, big name and a one-line summary. */
export function PanelTitle({ uf, title, subtitle }: { uf: string; title: string; subtitle: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-3 border-b border-line pb-3">
      <StateFlag uf={uf} size={52} />
      <div>
        <h2 className="m-0 font-display text-2xl leading-[1.1] font-medium tracking-[-0.01em]">{title}</h2>
        <small className="text-xs text-muted tabular-nums">{subtitle}</small>
      </div>
    </div>
  );
}

/** Section with a small grey heading, separated by a rule. */
export function PanelSection({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-2.5 border-b border-line py-3.5 last:border-b-0">
      <h3 className="m-0 text-[13px] font-medium text-muted">{title}</h3>
      {children}
    </section>
  );
}

/** Label + value line above a meter. */
export function IndicatorRow({
  label,
  value,
  valueClass,
  off,
  children,
}: {
  label: ReactNode;
  value: string;
  valueClass?: string;
  off?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-[5px]", off && "opacity-45")}>
      <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
        <span>{label}</span>
        <b className={cn("text-[15px] font-semibold tabular-nums", valueClass)}>{value}</b>
      </div>
      {children}
    </div>
  );
}

/** Compact list of clickable cities (name on the left, detail on the right). */
export function CityLinks({
  items,
  onPick,
}: {
  items: { m: Municipality; detail: string }[];
  onPick: (m: Municipality) => void;
}) {
  return (
    <div className="grid">
      {items.map(({ m, detail }) => (
        <button
          type="button"
          key={m.id}
          onClick={() => onPick(m)}
          className="flex justify-between gap-2 border-b border-line px-1 py-[7px] text-left text-[13px] hover:bg-hover"
        >
          <span>{m.nome}</span>
          <small className="text-[11.5px] text-muted tabular-nums">{detail}</small>
        </button>
      ))}
    </div>
  );
}

export const stateName = (uf: string) => STATE_NAME[uf] ?? uf;
