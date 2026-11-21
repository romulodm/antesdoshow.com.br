import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";

const VIRAL_POST = "https://x.com/TopGrafx/status/2123921571886796824";

/**
 * The argument, under the bill's own criteria (numbers are computed at build time).
 * Note: Ceará and Sobral figures are read from the data, not hard-coded.
 */
export function Editorial({ stats, municipalities }: { stats: Stats; municipalities: Municipality[] }) {
  const popShare = (stats.popPass / stats.popTotal) * 100;
  const sp = stats.byUf.find((u) => u.key === "SP")?.pass ?? 0;
  const north = stats.byRegion.find((r) => r.key === "Norte")?.pass ?? 0;
  const northeast = stats.byRegion.find((r) => r.key === "Nordeste")?.pass ?? 0;
  const capitalsPassing = stats.capitals.filter((m) => m.pass).length;
  const capitals = [...stats.capitals].sort((a, b) => (b.esg ?? 0) - (a.esg ?? 0));

  const ce = municipalities.filter((m) => m.uf === "CE");
  const ceIdeb = ce.filter((m) => m.okIdeb).length;
  const ceEsg = ce.filter((m) => m.okEsg).length;
  const sobral = municipalities.find((m) => m.id === 2312908);

  return (
    <article className="ed" id="argumento">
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
          da população. Em {fmt(stats.esgBelow50)} deles, menos da metade tem coleta. E {fmt(stats.esgNoData)} não
          informam nenhuma população atendida por rede de esgoto nas três últimas edições do sistema nacional de
          saneamento. Outras <strong>{fmt(stats.onlySewage)} cidades</strong> cumprem todo o
          resto e só caem no esgoto.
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

        <h3 className="ed-sub">O post que puxou a discussão</h3>
        <p>
          A conta viralizou num{" "}
          <a href={VIRAL_POST} target="_blank" rel="noreferrer">
            post de Nilson Marcelo (@TopGrafx)
          </a>{" "}
          em 20 de novembro, com mais de 118 mil visualizações: 72 cidades passariam no filtro e 5.149 não chegariam a
          90% de esgoto. Aqui o resultado é {fmt(stats.pass)} e {fmt(stats.failEsg)}, porque usamos a edição mais
          recente de cada base (saneamento de 2024, Ideb 2025, Atenção Primária de agosto de 2026). Com o Ideb 2023, o
          número cai para 64. Em qualquer versão, menos de 2% das cidades passam, e São Paulo, Rio e Brasília ficam de fora.
        </p>
        <p>
          As respostas foram na mesma direção. Uma das mais curtidas apoiou o projeto independente da visão política de
          cada um. Outra lembrou que o Brasil está entre as dez maiores economias do mundo e, mesmo assim, muita gente
          joga o papel higiênico no lixo porque o vaso entope.
        </p>
        <p>
          O PL 5870/2026 foi apresentado em 17 de novembro e ainda não começou a tramitar. Não é lei. Use os controles
          lá em cima para testar outras metas e ver quantas cidades passariam.
        </p>
      </div>

      <div className="facts">
        <div className="fact">
          <b className="r num">{fmt(stats.esgNoData)}</b>
          <span>municípios não informam população atendida por rede de esgoto no SINISA 2024, no SINISA 2023 nem no SNIS 2022</span>
        </div>
        <div className="fact">
          <b className="r num">{fmt(stats.esgBelow50)}</b>
          <span>municípios coletam esgoto de menos da metade da população (contando os sem dado)</span>
        </div>
        <div className="fact">
          <b className="g num">{pct(popShare)}</b>
          <span>dos brasileiros moram numa cidade que passaria no filtro</span>
        </div>
        <div className="fact">
          <b className="num">
            {ceIdeb}
            <small> / {ce.length}</small>
          </b>
          <span>
            municípios do Ceará chegam a Ideb 7,0. No esgoto, {ceEsg === 0 ? "nenhum" : ceEsg} chega a 90%.
            {sobral && ` Sobral tem Ideb ${dec1(sobral.ideb)} e coleta o esgoto de ${pct(sobral.esg ?? 0, 0)} da população.`}
          </span>
        </div>
        <div className="fact">
          <span>Capitais: esgoto e Ideb</span>
          <div className="capt-wrap">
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
      </div>
    </article>
  );
}
