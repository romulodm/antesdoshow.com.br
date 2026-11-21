import type { ReactNode } from "react";
import { FAIL_COLOR, failShade, NO_DATA_COLOR, PASS_COLOR, shadeForMet, type MapMode } from "@/lib/colors";
import { enabledCount, formatThreshold, SLIDERS, type Criteria, type ThresholdKey } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

const BELOW_TARGET_STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1].map(failShade);

function Swatch({ color }: { color: string }) {
  return <span className="size-[11px] shrink-0 rounded-sm" style={{ background: color }} />;
}

function Row({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return (
    <div className={muted ? "flex items-center gap-[7px] text-muted" : "flex items-center gap-[7px]"}>{children}</div>
  );
}

/** Strip of colors with labels at both ends. */
function Ramp({ colors, left, right }: { colors: { color: string; grow?: number }[]; left: string; right: string }) {
  return (
    <>
      <div className="mt-0.5 flex h-[9px] overflow-hidden rounded-sm">
        {colors.map(({ color, grow = 1 }, i) => (
          <i key={i} style={{ background: color, flexGrow: grow }} />
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-muted">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </>
  );
}

function CriteriaMetRamp({ criteriaOn }: { criteriaOn: number }) {
  const colors = Array.from({ length: criteriaOn + 1 }, (_, met) => ({ color: shadeForMet(met, criteriaOn) }));
  return <Ramp colors={colors} left="0 critérios" right={String(criteriaOn)} />;
}

function IndicatorLegend({
  indicator,
  criteria,
  stats,
}: {
  indicator: ThresholdKey;
  criteria: Criteria;
  stats: Stats;
}) {
  const spec = SLIDERS.find((s) => s.key === indicator)!;
  const failing = { esg: stats.failEsg, agua: stats.failAgua, aps: stats.failAps, ideb: stats.failIdeb }[indicator];
  return (
    <>
      <b>{spec.name}</b>
      <Ramp
        colors={[...BELOW_TARGET_STEPS.map((color) => ({ color })), { color: PASS_COLOR, grow: 1.4 }]}
        left={`${formatThreshold(indicator, spec.floor)} ou menos`}
        right={`meta ${formatThreshold(indicator, criteria[indicator].min)}`}
      />
      <Row>
        <Swatch color={PASS_COLOR} />
        {fmt(stats.total - failing)} chegam lá
      </Row>
      {/* Sewage has no "no data" color: missing data counts as 0%. */}
      {indicator !== "esg" && (
        <Row>
          <Swatch color={NO_DATA_COLOR} />
          sem dado
        </Row>
      )}
      {!criteria[indicator].on && <Row muted>critério desligado no cenário</Row>}
    </>
  );
}

/** Map key for the selected layer, bottom-left of the map. */
export function Legend({ mode, stats, criteria }: { mode: MapMode; stats: Stats; criteria: Criteria }) {
  const criteriaOn = enabledCount(criteria);

  let body: ReactNode;
  if (mode === "res") {
    body = (
      <>
        <Row>
          <Swatch color={PASS_COLOR} />
          <b>Pode pagar show</b>
          <span className="tabular-nums">{fmt(stats.pass)}</span>
        </Row>
        <Row>
          <Swatch color={FAIL_COLOR} />
          <b>Barrada</b>
          <span className="tabular-nums">{fmt(stats.total - stats.pass)}</span>
        </Row>
        {criteriaOn > 0 && <CriteriaMetRamp criteriaOn={criteriaOn} />}
      </>
    );
  } else if (mode === "n") {
    body = (
      <>
        <b>Critérios cumpridos</b>
        {criteriaOn > 0 ? <CriteriaMetRamp criteriaOn={criteriaOn} /> : <Row muted>nenhum critério ligado</Row>}
      </>
    );
  } else {
    body = <IndicatorLegend indicator={mode} criteria={criteria} stats={stats} />;
  }

  return (
    <div className="absolute bottom-2 left-2 grid max-w-[260px] gap-1 rounded-[10px] border border-line bg-[rgb(14_14_16/0.92)] px-[11px] py-[9px] text-xs">
      {body}
    </div>
  );
}
