/**
 * Fixed facts about PL 5870/2026, safe to import from server components (lib/pl.ts is a client module).
 * Source: Câmara dos Deputados open-data API, proposição 2654327.
 */
export const PL_ID = 2654327;
export const PL_PAGE = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${PL_ID}`;
/** Full text of the bill as filed (PDF in the Câmara's site). */
export const PL_TEXT = "https://www.camara.leg.br/proposicoesWeb/prop_mostrarintegra?codteor=3196868";
export const PL_EMENTA =
  "Altera a Lei nº 14.133, de 1º de abril de 2021 (Lei de Licitações e Contratos), para estabelecer requisitos para a contratação de profissionais do setor artístico pela Administração Pública.";
