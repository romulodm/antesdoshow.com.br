import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { FAVELA_MAX, PL_CRITERIA } from "@/lib/criteria";
import type { CapitalRow } from "@/lib/discussionStats";
import { dec1, fmt, pct } from "@/lib/format";
import { Kicker } from "../ui";

const th = "border-b border-line px-2.5 py-2 text-right font-medium whitespace-nowrap text-muted first:text-left";
const td = "border-b border-line px-2.5 py-[7px] text-right whitespace-nowrap first:text-left";

/** Money per inhabitant: cents below R$ 10, so a small amount doesn't read as zero. */
function perCapita(v: number): string {
  const digits = v < 10 ? 2 : 0;
  return v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Green when the capital reaches the bill's target, grey when it doesn't. */
function Value({ ok, children }: { ok: boolean; children: string }) {
  return <span className={ok ? "text-yes" : "text-no"}>{children}</span>;
}

/** Every capital against the five targets, plus what it published in PNCP as shows. */
export function CapitalsTable({ rows, period }: { rows: CapitalRow[]; period: string }) {
  const passing = rows.filter((r) => r.m.pass).length;
  return (
    <section aria-labelledby="h-capitais" className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="alert">As capitais</Kicker>
      <h2
        id="h-capitais"
        className="mb-3 font-display text-[clamp(24px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
      >
        {passing === 0
          ? "Nenhuma capital cumpre as cinco metas"
          : `${passing} de ${rows.length} capitais cumprem as cinco metas`}
      </h2>
      <p className="mb-5 max-w-[68ch] text-[15px] leading-[1.6] text-muted">
        Verde quando a capital atinge a meta do PL: esgoto e água de {PL_CRITERIA.esg.min}%, Atenção Primária de{" "}
        {PL_CRITERIA.aps.min}%, Ideb {dec1(PL_CRITERIA.ideb.min)} e menos de {FAVELA_MAX}% da população em favela. A
        última coluna é o gasto com shows publicado no PNCP em {period}, por habitante. Ordenadas pelo número de metas
        cumpridas e, depois, pelo esgoto.
      </p>
      <div className="thin-scrollbar overflow-x-auto rounded-[14px] border border-line bg-panel px-2 pb-1">
        <table className="w-full min-w-[760px] border-collapse text-[13px] tabular-nums">
          <thead>
            <tr>
              <th className={th}>Capital</th>
              <th className={th}>População</th>
              <th className={th}>Esgoto</th>
              <th className={th}>Água</th>
              <th className={th}>Atenção Primária</th>
              <th className={th}>Ideb</th>
              <th className={th}>Favelas</th>
              <th className={th}>Metas</th>
              <th className={th}>Shows por hab.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, criteriaMet, showsPerCapita }) => (
              <tr key={m.id} className="last:[&>td]:border-b-0">
                <td className={td}>
                  <span className="font-medium text-ink">{m.nome}</span> <span className="text-muted">{m.uf}</span>
                </td>
                <td className={cn(td, "text-soft")}>{fmt(m.pop)}</td>
                <td className={td}>
                  <Value ok={m.okEsg}>{pct(m.esg, 0)}</Value>
                </td>
                <td className={td}>
                  <Value ok={m.okAgua}>{pct(m.agua, 0)}</Value>
                </td>
                <td className={td}>
                  <Value ok={m.okAps}>{pct(m.aps, 0)}</Value>
                </td>
                <td className={td}>
                  <Value ok={m.okIdeb}>{dec1(m.ideb)}</Value>
                </td>
                <td className={td}>
                  <Value ok={m.okFav}>{pct(m.fav, 1)}</Value>
                </td>
                <td className={cn(td, "font-semibold", m.pass ? "text-yes" : "text-ink")}>{criteriaMet} de 5</td>
                <td className={cn(td, "text-shows")}>{showsPerCapita ? perCapita(showsPerCapita) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12.5px] text-muted">
        Os valores de cada cidade estão no{" "}
        <a href={`${BASE_PATH}/`} className="text-soft underline underline-offset-[3px] hover:text-ink">
          mapa de critérios
        </a>{" "}
        e no{" "}
        <a href={`${BASE_PATH}/?aba=gastos`} className="text-soft underline underline-offset-[3px] hover:text-ink">
          mapa de gastos com shows
        </a>
        .
      </p>
    </section>
  );
}
