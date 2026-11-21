import { fmt, pct } from "@/lib/format";
import type { Stats } from "@/lib/stats";

export function Scoreboard({ stats }: { stats: Stats }) {
  const { total, pass, popPass } = stats;
  const fail = total - pass;
  const passShare = (pass / total) * 100;

  return (
    <section className="score" aria-label="Placar">
      <div className="score-row">
        <div className="side">
          <div className="badge yes">
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
              <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
            </svg>
          </div>
          <div>
            <div className="lab">Pode ter show</div>
            <div className="sub num">
              {fmt(pass)} cidades · {fmt(popPass)} hab.
            </div>
          </div>
        </div>

        <div className="mid">
          <h1>
            Só <em>{fmt(pass)}</em> de {fmt(total)} cidades poderiam pagar show
          </h1>
          <div className="bar" role="img" aria-label={`${pass} cidades passam, ${fail} são barradas`}>
            <div className="y num" style={{ width: `${passShare}%` }}>
              {pct(passShare)}
            </div>
            <div className="n num">
              <small>{fmt(fail)} cidades</small> {pct(100 - passShare)}
            </div>
            <div className="tick">
              <span>50%</span>
            </div>
          </div>
        </div>

        <div className="side r">
          <div className="badge no">
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M6 6l12 12" stroke="currentColor" strokeWidth="2" />
            </svg>
          </div>
          <div>
            <div className="lab">Barrada</div>
            <div className="sub num">{fmt(fail)} cidades</div>
          </div>
        </div>
      </div>
      <div className="score-foot">
        <span>
          Critérios: esgoto ≥ 90% · água ≥ 90% · Atenção Primária ≥ 80% · Ideb anos iniciais ≥ 7,0 · favelas &lt; 5%
        </span>
        <span>
          <b>{fmt(total)}</b> municípios apurados
        </span>
      </div>
    </section>
  );
}
