import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

export function CriteriaPanel({ stats }: { stats: Stats }) {
  const N = stats.total;
  // Ordered by how many municipalities each criterion knocks out.
  const criteria = [
    { name: "Esgoto coletado", meta: "meta: 90% da população", fail: stats.failEsg, label: fmt(stats.failEsg),
      note: `${fmt(stats.esgNoData)} nem declaram rede pública` },
    { name: "Ideb anos iniciais", meta: "meta: 7,0", fail: stats.failIdeb, label: fmt(stats.failIdeb),
      note: "nenhuma capital chega a 7,0" },
    { name: "Água potável", meta: "meta: 90% da população", fail: stats.failAgua, label: fmt(stats.failAgua),
      note: "rede geral de abastecimento" },
    { name: "Favelas", meta: "meta: menos de 5% da população", fail: stats.withFavelas,
      label: `até ${fmt(stats.withFavelas)}`, note: `${fmt(stats.withFavelas)} têm favela mapeada pelo IBGE` },
    { name: "Atenção Primária", meta: "meta: 80% de cobertura", fail: stats.failAps, label: fmt(stats.failAps),
      note: "o critério mais fácil" },
  ];
  const dmax = Math.max(...stats.distribution);

  return (
    <aside className="card" aria-labelledby="h-crit">
      <h2 id="h-crit">O que derruba</h2>
      <p className="hint">Municípios que não alcançam cada critério. Uma cidade pode cair em vários.</p>
      <div className="crit">
        {criteria.map((c, i) => (
          <div key={c.name} className={`crit-item${i === 0 ? " worst" : ""}`}>
            <div className="crit-top">
              <span>
                {c.name}
                {i === 0 && <span className="tag">o que mais derruba</span>}
              </span>
              <b className="num">{c.label}</b>
            </div>
            <div className="crit-bar">
              <i style={{ width: `${(c.fail / N) * 100}%` }} />
            </div>
            <small>
              {c.meta} · {c.note}
            </small>
          </div>
        ))}
      </div>

      <hr className="sep" />
      <h2>Quantos critérios cada cidade cumpre</h2>
      <p className="hint">De 0 a 5. Só quem cumpre os 5 pode pagar show.</p>
      <div className="dist">
        {stats.distribution.map((v, k) => (
          <div key={k}>
            <span className="num">{fmt(v)}</span>
            <i className={k === 5 ? "ok" : ""} style={{ height: `${Math.max(2, (v / dmax) * 70)}px` }} />
          </div>
        ))}
      </div>
      <div className="dist-x">
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <span key={k}>{k}</span>
        ))}
      </div>
    </aside>
  );
}
