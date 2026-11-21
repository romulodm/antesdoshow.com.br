import { belowRamp, type MapMode } from "@/lib/colors";
import { COLORS, RED_RAMP } from "@/lib/constants";
import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

const BELOW_STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => belowRamp(t));

function Swatch({ color }: { color: string }) {
  return <span className="sw" style={{ background: color }} />;
}

function CriteriaRamp() {
  return (
    <div className="ramp">
      {RED_RAMP.map((c) => (
        <i key={c} style={{ background: c }} />
      ))}
      <i style={{ background: COLORS.yes }} />
    </div>
  );
}

function ThresholdLegend(p: { title: string; low: string; meta: string; reached: number; noData?: boolean }) {
  return (
    <>
      <b>{p.title}</b>
      <div className="ramp">
        {BELOW_STEPS.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <i style={{ background: COLORS.yes, flex: 1.4 }} />
      </div>
      <div className="rl">
        <span>{p.low} ou menos</span>
        <span>{p.meta}</span>
      </div>
      <div className="row">
        <Swatch color={COLORS.yes} />
        {fmt(p.reached)} chegam lá
      </div>
      {p.noData && (
        <div className="row">
          <Swatch color={COLORS.noData} />
          sem dado
        </div>
      )}
    </>
  );
}

export function Legend({ mode, stats }: { mode: MapMode; stats: Stats }) {
  const N = stats.total;
  let body: React.ReactNode;
  switch (mode) {
    case "res":
      body = (
        <>
          <div className="row">
            <Swatch color={COLORS.yes} />
            <b>Pode pagar show</b>&nbsp;<span className="num">{fmt(stats.pass)}</span>
          </div>
          <div className="row">
            <Swatch color={COLORS.no} />
            <b>Barrada</b>&nbsp;<span className="num">{fmt(N - stats.pass)}</span>
          </div>
          <CriteriaRamp />
          <div className="rl">
            <span>0 critérios</span>
            <span>5</span>
          </div>
        </>
      );
      break;
    case "n":
      body = (
        <>
          <b>Critérios cumpridos</b>
          <CriteriaRamp />
          <div className="rl">
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <span key={k}>{k}</span>
            ))}
          </div>
        </>
      );
      break;
    case "esg":
      body = <ThresholdLegend title="Esgoto coletado" low="0%" meta="meta 90%" reached={N - stats.failEsg} />;
      break;
    case "agua":
      body = <ThresholdLegend title="Água potável" low="30%" meta="meta 90%" reached={N - stats.failAgua} noData />;
      break;
    case "aps":
      body = <ThresholdLegend title="Cobertura da APS" low="30%" meta="meta 80%" reached={N - stats.failAps} noData />;
      break;
    case "ideb":
      body = <ThresholdLegend title="Ideb anos iniciais" low="3,5" meta="meta 7,0" reached={N - stats.failIdeb} noData />;
      break;
  }
  return <div className="legend">{body}</div>;
}
