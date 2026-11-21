import { belowRamp, shadeForMet, type MapMode } from "@/lib/colors";
import { COLORS } from "@/lib/constants";
import { enabledCount, formatThreshold, SLIDERS, type Criteria, type ThresholdKey } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

const BELOW_STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => belowRamp(t));

function Swatch({ color }: { color: string }) {
  return <span className="sw" style={{ background: color }} />;
}

function CriteriaRamp({ k }: { k: number }) {
  return (
    <>
      <div className="ramp">
        {Array.from({ length: k + 1 }, (_, i) => (
          <i key={i} style={{ background: shadeForMet(i, k) }} />
        ))}
      </div>
      <div className="rl">
        <span>0 critérios</span>
        <span>{k}</span>
      </div>
    </>
  );
}

function ThresholdLegend({ k, criteria, stats }: { k: ThresholdKey; criteria: Criteria; stats: Stats }) {
  const spec = SLIDERS.find((s) => s.key === k)!;
  const fail = { esg: stats.failEsg, agua: stats.failAgua, aps: stats.failAps, ideb: stats.failIdeb }[k];
  return (
    <>
      <b>{spec.name}</b>
      <div className="ramp">
        {BELOW_STEPS.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <i style={{ background: COLORS.yes, flex: 1.4 }} />
      </div>
      <div className="rl">
        <span>{formatThreshold(k, spec.floor)} ou menos</span>
        <span>meta {formatThreshold(k, criteria[k].min)}</span>
      </div>
      <div className="row">
        <Swatch color={COLORS.yes} />
        {fmt(stats.total - fail)} chegam lá
      </div>
      {k !== "esg" && (
        <div className="row">
          <Swatch color={COLORS.noData} />
          sem dado
        </div>
      )}
      {!criteria[k].on && <div className="row muted">critério desligado no cenário</div>}
    </>
  );
}

export function Legend({ mode, stats, criteria }: { mode: MapMode; stats: Stats; criteria: Criteria }) {
  const k = enabledCount(criteria);
  let body: React.ReactNode;
  if (mode === "res") {
    body = (
      <>
        <div className="row">
          <Swatch color={COLORS.yes} />
          <b>Pode pagar show</b>&nbsp;<span className="num">{fmt(stats.pass)}</span>
        </div>
        <div className="row">
          <Swatch color={COLORS.no} />
          <b>Barrada</b>&nbsp;<span className="num">{fmt(stats.total - stats.pass)}</span>
        </div>
        {k > 0 && <CriteriaRamp k={k} />}
      </>
    );
  } else if (mode === "n") {
    body = (
      <>
        <b>Critérios cumpridos</b>
        {k > 0 ? <CriteriaRamp k={k} /> : <div className="row muted">nenhum critério ligado</div>}
      </>
    );
  } else {
    body = <ThresholdLegend k={mode} criteria={criteria} stats={stats} />;
  }
  return <div className="legend">{body}</div>;
}
