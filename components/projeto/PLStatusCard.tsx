"use client";

import { orgaoName, usePLStatus } from "@/lib/pl";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Where the bill stands in the Câmara, read live from its open-data API (with a saved copy as fallback). */
export function PLStatusCard() {
  const s = usePLStatus();
  const situation = s.ultima.descricaoSituacao ?? s.ultima.descricaoTramitacao;
  return (
    <dl className="m-0 grid gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-3">
      <div>
        <dt className="text-[12px] text-muted">Apresentado</dt>
        <dd className="m-0 text-ink tabular-nums">{date(s.apresentacao)}</dd>
      </div>
      <div className="sm:col-span-2">
        <dt className="text-[12px] text-muted">Situação na Câmara</dt>
        <dd className="m-0 text-ink">
          {situation}
          <span className="text-muted"> · {orgaoName(s.ultima.siglaOrgao)}</span>
        </dd>
      </div>
      <div className="sm:col-span-3">
        <dt className="sr-only">Origem</dt>
        <dd className="m-0 text-[11.5px] text-muted">
          {s.fonte === "live"
            ? "Lido agora da API de dados abertos da Câmara."
            : `Cópia de ${date(`${s.fonte}T12:00:00`)}; a Câmara não respondeu agora.`}
        </dd>
      </div>
    </dl>
  );
}
