import { shadeForMet } from "@/lib/colors";
import { cn } from "@/lib/cn";
import { fmt } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";

/** Cities by number of enabled criteria met (index = criteria met). */
export function countByMet(cities: Municipality[]): number[] {
  const total = cities[0]?.total ?? 5;
  const counts = Array.from({ length: total + 1 }, () => 0);
  for (const m of cities) counts[m.met] += 1;
  return counts;
}

/** Mini histogram: how many cities meet 0, 1, … of the enabled criteria. The last bar (all met) is green. */
export function MetDistribution({
  counts,
  barHeight = 32,
  className,
}: {
  counts: number[];
  barHeight?: number;
  className?: string;
}) {
  const total = counts.length - 1;
  const max = Math.max(1, ...counts);
  return (
    <div
      className={cn("grid items-end gap-1.5", className)}
      style={{ gridTemplateColumns: `repeat(${counts.length}, 1fr)` }}
      role="img"
      aria-label={counts.map((n, met) => `${met} critérios: ${n} cidades`).join("; ")}
    >
      {counts.map((n, met) => (
        <div key={met} className="grid justify-items-center gap-1">
          <span className={cn("text-[11px] tabular-nums", n > 0 ? "text-ink" : "text-muted/60")}>{fmt(n)}</span>
          <i
            className="block w-full rounded-t-[3px]"
            style={{
              height: n > 0 ? Math.max(2, (n / max) * barHeight) : 1,
              background: n > 0 ? shadeForMet(met, total) : "var(--color-line)",
            }}
          />
          <span className="text-[10.5px] text-muted tabular-nums">
            {met}
            {met === total && " ✓"}
          </span>
        </div>
      ))}
    </div>
  );
}
