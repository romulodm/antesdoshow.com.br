"use client";

import { useEffect, useState } from "react";
import snapshot from "@/data/pl_status.json";

/**
 * Where PL 5870/2026 stands in the Câmara dos Deputados. The page asks the Câmara's open-data API
 * (which allows cross-origin requests) on load; data/pl_status.json is the fallback, a copy taken
 * when the site was built.
 */
export const PL_ID = snapshot.id;
export const PL_PAGE = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${PL_ID}`;
const API = `https://dadosabertos.camara.leg.br/api/v2/proposicoes/${PL_ID}`;

export type PLStatus = {
  apresentacao: string;
  ultima: {
    dataHora: string;
    siglaOrgao: string;
    descricaoTramitacao: string;
    descricaoSituacao: string | null;
    apreciacao: string | null;
  };
  movimentacoes: number;
  /** "live" = just read from the API; otherwise the date of the copy. */
  fonte: "live" | string;
};

const fallback: PLStatus = { ...snapshot, fonte: snapshot.atualizado_em };

type ApiStatus = PLStatus["ultima"] & { sequencia: number };

export function usePLStatus(): PLStatus {
  const [status, setStatus] = useState<PLStatus>(fallback);
  useEffect(() => {
    const ctrl = new AbortController();
    const get = (path: string) =>
      fetch(`${API}${path}`, { headers: { Accept: "application/json" }, signal: ctrl.signal }).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      });
    Promise.all([get(""), get("/tramitacoes")])
      .then(([p, t]) => {
        const s = p.dados.statusProposicao as ApiStatus;
        setStatus({
          apresentacao: p.dados.dataApresentacao,
          ultima: {
            dataHora: s.dataHora,
            siglaOrgao: s.siglaOrgao,
            descricaoTramitacao: s.descricaoTramitacao,
            descricaoSituacao: s.descricaoSituacao,
            apreciacao: s.apreciacao,
          },
          movimentacoes: (t.dados as unknown[]).length,
          fonte: "live",
        });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, []);
  return status;
}

/** Full names of the bodies a bill most often passes through; anything else shows its acronym. */
const ORGAOS: Record<string, string> = {
  MESA: "Mesa Diretora",
  PLEN: "Plenário",
  CCJC: "Comissão de Constituição e Justiça",
  CFT: "Comissão de Finanças e Tributação",
  CAPADR: "Comissão de Administração e Serviço Público",
  CASP: "Comissão de Administração e Serviço Público",
  CCULT: "Comissão de Cultura",
  CFFC: "Comissão de Fiscalização Financeira e Controle",
  CDU: "Comissão de Desenvolvimento Urbano",
  CPASF: "Comissão de Previdência, Assistência Social, Infância, Adolescência e Família",
  COPER: "Coordenação de Comissões Permanentes",
  SGM: "Secretaria-Geral da Mesa",
};

export function orgaoName(sigla: string): string {
  return ORGAOS[sigla] ?? sigla;
}
