import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { SEWAGE_BANDS, type DiscussionStats } from "@/lib/discussionStats";
import { fmt } from "@/lib/format";
import { brl, brlShort } from "@/lib/showsFormat";
import { Kicker } from "../ui";

const paragraph = "max-w-[68ch] text-[17px] leading-[1.6] text-body [&_strong]:text-ink";

function Figure({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3.5">
      <b className="block text-[30px] leading-[1.05] font-bold tracking-[-0.02em] text-shows tabular-nums">{value}</b>
      <div className="mt-1 text-[13px] text-muted">{children}</div>
    </div>
  );
}

/**
 * Do cities that meet the bill's targets spend less on shows? Spending per inhabitant for the cities that
 * pass and the ones that don't, then by size and sewage coverage, since size drives both.
 */
export function ShowsVsTargets({ stats }: { stats: DiscussionStats }) {
  const { passing, failing, sizeBands, period, partialYear } = stats;
  const small = sizeBands[0].bySewage;
  const th = "border-b border-line px-3 py-2 text-right font-medium text-muted first:text-left";
  const td = "border-b border-line px-3 py-2.5 text-right first:text-left";

  return (
    <section aria-labelledby="h-shows-metas" className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="shows">Shows e metas</Kicker>
      <h2
        id="h-shows-metas"
        className="mb-4 font-display text-[clamp(24px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
      >
        Quem cumpre as metas gasta menos com show?
      </h2>
      <div className="grid gap-3">
        <p className={paragraph}>
          De {period.replace("–", " a ")}
          {partialYear != null && ` (${partialYear} até agora)`}, as prefeituras publicaram{" "}
          <strong>{brlShort(stats.total)}</strong> em contratos de shows no PNCP. Quase tudo saiu de cidades que não
          cumprem as cinco metas, mas isso diz pouco: elas são {fmt(failing.cities)} das{" "}
          {fmt(failing.cities + passing.cities)}. Por habitante, a comparação é outra.
        </p>
      </div>

      <div className="mt-5 grid max-w-[760px] grid-cols-1 gap-3 sm:grid-cols-2">
        <Figure value={brl(passing.perCapita)}>
          por habitante nas {fmt(passing.cities)} cidades que cumprem as cinco metas ({brlShort(passing.value)} no
          total)
        </Figure>
        <Figure value={brl(failing.perCapita)}>
          por habitante nas outras {fmt(failing.cities)} cidades ({brlShort(failing.value)} no total)
        </Figure>
      </div>

      <h3 className="mt-9 mb-2 text-[17px] font-semibold">Por tamanho da cidade e coleta de esgoto</h3>
      <p className="mb-4 max-w-[68ch] text-[15px] leading-[1.6] text-muted">
        Cidade pequena gasta mais com show por habitante, e cidade grande costuma ter mais esgoto coletado. Por isso
        vale comparar cidades do mesmo tamanho. Entre as de até 20 mil habitantes, as que coletam o esgoto de 90% ou
        mais da população gastaram {brl(small[2].perCapita)} por habitante, e as que coletam menos da metade,{" "}
        {brl(small[0].perCapita)}.
      </p>
      <div className="thin-scrollbar max-w-[760px] overflow-x-auto rounded-[14px] border border-line bg-panel px-2 pb-1">
        <table className="w-full min-w-[520px] border-collapse text-[13.5px] tabular-nums">
          <caption className="sr-only">
            Gasto com shows por habitante em {period}, por tamanho da cidade e coleta de esgoto
          </caption>
          <thead>
            <tr>
              <th className={th}>Esgoto coletado →</th>
              {SEWAGE_BANDS.map((b) => (
                <th key={b} className={th}>
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sizeBands.map((band) => (
              <tr key={band.label} className="last:[&>td]:border-b-0">
                <td className={cn(td, "text-soft")}>{band.label}</td>
                {band.bySewage.map((g, i) => (
                  <td key={i} className={td}>
                    <b className="font-semibold text-ink">{g.cities > 0 ? brl(g.perCapita) : "—"}</b>
                    <small className="block text-[11.5px] text-muted">{fmt(g.cities)} cidades</small>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-[68ch] text-[13px] leading-[1.55] text-muted">
        Gasto por habitante: soma dos contratos dividida pela população de todas as cidades do grupo, com e sem
        contrato. O PNCP mostra o mínimo, e falta mais nas cidades pequenas, que publicam menos no portal. Correlação
        não é causa: o tamanho, a região e o calendário de festas pesam no gasto, e o esgoto depende de décadas de
        investimento. Os contratos de cada cidade estão no{" "}
        <a href={`${BASE_PATH}/?aba=gastos`} className="text-soft underline underline-offset-[3px] hover:text-ink">
          mapa de gastos com shows
        </a>
        .
      </p>
    </section>
  );
}
