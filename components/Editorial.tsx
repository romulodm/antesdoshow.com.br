import { dec1, fmt, pct } from "@/lib/format";
import type { Stats } from "@/lib/stats";

export function Editorial({ stats }: { stats: Stats }) {
  const popShare = (stats.popPass / stats.popTotal) * 100;
  const sp = stats.byUf.find((u) => u.key === "SP")?.pass ?? 0;
  const north = stats.byRegion.find((r) => r.key === "Norte")?.pass ?? 0;
  const northeast = stats.byRegion.find((r) => r.key === "Nordeste")?.pass ?? 0;
  const capitalsPassing = stats.capitals.filter((m) => m.pass).length;
  const capitals = [...stats.capitals].sort((a, b) => (b.esg ?? 0) - (a.esg ?? 0));

  return (
    <article className="ed">
      <div>
        <div className="kicker">O buraco é embaixo</div>
        <h2>O problema do Brasil não é o show. É o esgoto.</h2>
        <p>
          O PL 5870/2026 quer proibir prefeitura de pagar show com dinheiro público enquanto faltar o básico. Rodando
          os cinco critérios contra os dados oficiais, sobram <strong>{fmt(stats.pass)} cidades</strong>, onde moram{" "}
          {pct(popShare)} dos brasileiros.
          {north === 0 && " Nenhuma no Norte."}
          {northeast === 0 && " Nenhuma no Nordeste."}
          {capitalsPassing === 0 && " Nenhuma capital."} {sp} das {stats.pass} ficam no interior de São Paulo.
        </p>
        <p>
          O que mais derruba é o esgoto: <strong>{fmt(stats.failEsg)} municípios</strong> não coletam o esgoto de 90%
          da população. Em {fmt(stats.esgBelow50)} deles, menos da metade tem coleta. E {fmt(stats.esgNoData)} nem
          declaram ter rede pública de esgoto.
        </p>
        <p>
          Sem coleta, o esgoto vai para fossa, vala ou direto para o rio. É dali que muita cidade capta a água que vai
          para a torneira.
        </p>
        <p className="punch">Não existe cobrar civilidade de quem bebe água no mesmo lugar onde joga merda.</p>
        <p>
          Nosso país discute pauta identitária com gente vivendo no mínimo do que comer. Somos um país subdesenvolvido,
          com discussões de país desenvolvido.
        </p>
        <p className="punch">Primeiro água tratada. Depois a gente fala sobre banheiro trans.</p>
      </div>

      <div className="facts">
        <div className="fact">
          <b className="r num">{fmt(stats.esgNoData)}</b>
          <span>municípios nem declaram ter rede pública de esgoto ao SINISA</span>
        </div>
        <div className="fact">
          <b className="r num">{fmt(stats.esgBelow50)}</b>
          <span>municípios coletam esgoto de menos da metade da população (contando os sem rede)</span>
        </div>
        <div className="fact">
          <b className="g num">{pct(popShare)}</b>
          <span>dos brasileiros moram numa cidade que passaria no filtro</span>
        </div>
        <div className="fact">
          <span>Capitais: esgoto e Ideb</span>
          <table className="capt num">
            <thead>
              <tr>
                <th>Capital</th>
                <th>Esgoto</th>
                <th>Ideb</th>
              </tr>
            </thead>
            <tbody>
              {capitals.map((m) => (
                <tr key={m.id}>
                  <td>{m.nome}</td>
                  <td className={m.okEsg ? "good" : "bad"}>{pct(m.esg ?? 0, 0)}</td>
                  <td className={m.okIdeb ? "good" : "bad"}>{dec1(m.ideb)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  );
}
