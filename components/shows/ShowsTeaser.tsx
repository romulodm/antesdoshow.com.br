import { BASE_PATH } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { brlShort } from "@/lib/showsFormat";
import type { ShowsManifest } from "@/lib/showsManifest";
import { Kicker } from "../ui";

/** Card under the criteria map that sends people to the shows page, with the headline numbers. */
export function ShowsTeaser({ manifest }: { manifest: ShowsManifest }) {
  const years = Object.keys(manifest.anos).map(Number).sort();
  const all = Object.values(manifest.anos);
  const contracts = all.reduce((s, y) => s + y.contratos, 0);
  const value = all.reduce((s, y) => s + y.valor, 0);
  const until = new Date(`${manifest.atualizado_em}T12:00:00`).toLocaleDateString("pt-BR");

  return (
    <aside
      aria-labelledby="h-teaser"
      className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[14px] border border-shows/30 bg-shows/[0.06] px-5 py-4"
    >
      <div className="min-w-[min(100%,280px)] flex-1">
        <Kicker tone="shows">Gasto com shows</Kicker>
        <p id="h-teaser" className="m-0 text-[15px] leading-[1.5] text-body">
          De {years[0]} até {until}, prefeituras publicaram{" "}
          <b className="font-semibold text-ink tabular-nums">{fmt(contracts)}</b> contratos de shows no PNCP, somando{" "}
          <b className="font-semibold text-shows tabular-nums">{brlShort(value)}</b>.
        </p>
      </div>
      <a
        href={`${BASE_PATH}/shows`}
        className="rounded-full bg-shows px-4 py-[9px] text-[13px] font-semibold whitespace-nowrap text-page no-underline hover:brightness-110"
      >
        Ver quanto cada cidade gastou ›
      </a>
    </aside>
  );
}
