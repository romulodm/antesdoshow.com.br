"use client";

import { useEffect, useState } from "react";
import { orgaoName, PL_PAGE, usePLStatus } from "@/lib/pl";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Footer column: the bill's latest step in the Câmara, read live from its open-data API. */
export function PLStatusColumn() {
  const s = usePLStatus();
  // "Há N dias" depends on today: computed after mount, so the prerendered HTML matches the first render.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const days = now == null ? null : Math.max(0, Math.floor((now - new Date(s.apresentacao).getTime()) / 86_400_000));
  const situation = s.ultima.descricaoSituacao ?? s.ultima.descricaoTramitacao;

  return (
    <div>
      <h2 className="mt-0.5 mb-3 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">Status do PL</h2>
      <a href={PL_PAGE} target="_blank" rel="noreferrer" className="group block text-muted no-underline">
        <span className="block text-soft group-hover:text-ink">PL 5870/2026 · Câmara dos Deputados</span>
        <small className="mt-px block text-xs">Kim Kataguiri (Missão-SP)</small>
      </a>

      <dl className="mt-3 grid gap-[9px] text-[12.5px]">
        <div>
          <dt className="text-xs">Situação</dt>
          <dd className="m-0 text-soft">
            {situation}
            <span className="text-muted"> · {orgaoName(s.ultima.siglaOrgao)}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs">Última movimentação</dt>
          <dd className="m-0 text-soft tabular-nums">
            {date(s.ultima.dataHora)}
            <span className="text-muted">
              {" "}
              · {s.movimentacoes} {s.movimentacoes === 1 ? "registro" : "registros"} desde a apresentação
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs">Apresentado</dt>
          <dd className="m-0 text-soft tabular-nums">
            {date(s.apresentacao)}
            {days != null && (
              <span className="text-muted">
                {" "}
                · há {days} {days === 1 ? "dia" : "dias"}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <p className="mt-3 mb-0 flex items-center gap-1.5 text-[11.5px]">
        {s.fonte === "live" ? (
          <>
            <span className="size-1.5 rounded-full bg-yes" aria-hidden="true" />
            ao vivo, pela API de dados abertos da Câmara
          </>
        ) : (
          <>Dados da Câmara de {date(`${s.fonte}T12:00:00`)}</>
        )}
      </p>
    </div>
  );
}
