import { fmt } from "@/lib/format";
import { brlShort } from "@/lib/showsFormat";
import type { ShowsManifest } from "@/lib/showsManifest";
import { Kicker } from "../ui";
import { ShowsExplorer } from "./ShowsExplorer";

/**
 * "Gastos com shows": what each city hall published in PNCP as artist hiring without tender, on a map of
 * states that opens city by city. The intro is written at build time from the collection's manifest.
 */
export function ShowsSection({ manifest }: { manifest: ShowsManifest }) {
  const years = Object.keys(manifest.anos).map(Number).sort();
  const thisYear = new Date(`${manifest.atualizado_em}T12:00:00`).getFullYear();
  const complete = years.filter((y) => y < thisYear);
  const year = complete.at(-1) ?? years.at(-1)!;
  const y = manifest.anos[String(year)];

  return (
    <section id="shows" aria-labelledby="h-shows" className="mx-3 mt-14 sm:mx-[18px]">
      <div className="mx-auto max-w-[1180px]">
        <Kicker tone="shows">Gastos com shows</Kicker>
        <h2
          id="h-shows"
          className="mb-4 font-display text-[clamp(26px,3.2vw,40px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
        >
          Quanto cada prefeitura pagou em shows
        </h2>
        <div className="grid max-w-[68ch] gap-3 text-[17px] leading-[1.6] text-body">
          <p>
            Em {year}, {fmt(y.municipios)} prefeituras publicaram {fmt(y.contratos)} contratos de shows no Portal
            Nacional de Contratações Públicas, somando {brlShort(y.valor)}. São contratações de artista sem licitação,
            que a Lei 14.133/2021 permite quando o artista é consagrado pela crítica ou pelo público. É esse o gasto que
            o PL 5870/2026 quer condicionar ao saneamento, à saúde e à educação.
          </p>
          <p className="text-[15px] text-muted">
            O mapa mostra o mínimo, não o total: muitas prefeituras pequenas ainda não publicam seus contratos no PNCP.
            Uma cidade em cinza não quer dizer que não houve show. Contratos acima de R$ 3 milhões ficam fora das somas:
            a maioria é erro de digitação evidente, com shows de centenas de milhões em cidades pequenas, mas alguns
            podem ser o custo de um festival inteiro. Para vê-los, ligue &ldquo;Mostrar possíveis erros de
            digitação&rdquo; na lista dos contratos mais caros. A base é atualizada toda semana.
          </p>
        </div>
      </div>

      <ShowsExplorer />
    </section>
  );
}
