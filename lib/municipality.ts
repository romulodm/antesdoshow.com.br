import { CRITERION_LABEL, FAVELA_MAX, type Criteria } from "./criteria";
import { searchKey } from "./format";

/**
 * Compact payload written by scripts/build_data.py (data/mun.json):
 * one array per municipality, column order given by `cols`.
 */
export type CompactData = {
  cols: string[];
  rows: (string | number | null)[][];
};

/**
 * Raw indicators of one municipality. Percentages are 0-100, rounded to one decimal.
 * Sanitation comes from SINISA/SNIS; where no edition reports it, from IBGE's Censo 2022 (`esgCenso`, `aguaCenso`).
 * `esg` is null only when neither has it.
 */
export type MunicipalityBase = {
  id: number;
  nome: string;
  uf: string;
  pop: number | null;
  esg: number | null;
  agua: number | null;
  aps: number | null;
  ideb: number | null;
  /** Sewage / water figure taken from the Censo 2022 (share of households) instead of SINISA/SNIS. */
  esgCenso: boolean;
  aguaCenso: boolean;
  /** % of the population living in favelas (IBGE, Censo 2022). */
  fav: number;
  /** Number of favelas mapped by IBGE. */
  nfcu: number;
  /** Lowercase, accent-free name, for search. */
  key: string;
};

/** A municipality tested against one scenario. */
export type Municipality = MunicipalityBase & {
  // Whether each threshold is reached, regardless of the criterion being switched on.
  okEsg: boolean;
  okAgua: boolean;
  okAps: boolean;
  okIdeb: boolean;
  okFav: boolean;
  /** Enabled criteria met / enabled criteria in the scenario. */
  met: number;
  total: number;
  /** Names of the enabled criteria the city fails. */
  missing: string[];
  pass: boolean;
};

export function decode(data: CompactData): MunicipalityBase[] {
  const idx = (c: string) => {
    const i = data.cols.indexOf(c);
    if (i < 0) throw new Error(`mun.json is missing column "${c}"`);
    return i;
  };
  const I = {
    id: idx("id"),
    nome: idx("nome"),
    uf: idx("uf"),
    pop: idx("pop"),
    esg: idx("esg"),
    agua: idx("agua"),
    aps: idx("aps"),
    ideb: idx("ideb"),
    fav: idx("fav"),
    nfcu: idx("nfcu"),
  };
  // Optional column: bit 1 = sewage from the Censo, bit 2 = water from the Censo.
  const censoIdx = data.cols.indexOf("censo");
  const num = (v: unknown) => (v == null ? null : Number(v));

  return data.rows.map((r) => {
    const nome = String(r[I.nome]);
    return {
      id: Number(r[I.id]),
      nome,
      uf: String(r[I.uf]),
      pop: num(r[I.pop]),
      esg: num(r[I.esg]),
      agua: num(r[I.agua]),
      aps: num(r[I.aps]),
      ideb: num(r[I.ideb]),
      fav: Number(r[I.fav]),
      nfcu: Number(r[I.nfcu]),
      esgCenso: censoIdx >= 0 && (Number(r[censoIdx]) & 1) === 1,
      aguaCenso: censoIdx >= 0 && (Number(r[censoIdx]) & 2) === 2,
      key: searchKey(nome),
    };
  });
}

/** Tests one municipality against a scenario. Missing data never meets a threshold. */
export function evaluate(m: MunicipalityBase, c: Criteria): Municipality {
  // Without sewage data the municipality cannot show it reaches the minimum: it counts as 0%.
  const okEsg = (m.esg ?? 0) >= c.esg.min;
  const okAgua = m.agua != null && m.agua >= c.agua.min;
  const okAps = m.aps != null && m.aps >= c.aps.min;
  const okIdeb = m.ideb != null && m.ideb >= c.ideb.min;
  const okFav = m.fav < FAVELA_MAX;

  const checks: [boolean, boolean, string][] = [
    [c.esg.on, okEsg, CRITERION_LABEL.esg],
    [c.agua.on, okAgua, CRITERION_LABEL.agua],
    [c.aps.on, okAps, CRITERION_LABEL.aps],
    [c.ideb.on, okIdeb, CRITERION_LABEL.ideb],
    [c.fav.on, okFav, CRITERION_LABEL.fav],
  ];
  const enabled = checks.filter(([on]) => on);
  const missing = enabled.filter(([, ok]) => !ok).map(([, , label]) => label);

  return {
    ...m,
    okEsg,
    okAgua,
    okAps,
    okIdeb,
    okFav,
    met: enabled.length - missing.length,
    total: enabled.length,
    missing,
    pass: missing.length === 0,
  };
}

export function evaluateAll(ms: MunicipalityBase[], c: Criteria): Municipality[] {
  return ms.map((m) => evaluate(m, c));
}

/** Sort comparator: most populous first. */
export function byPopulation(a: MunicipalityBase, b: MunicipalityBase): number {
  return (b.pop ?? 0) - (a.pop ?? 0);
}

/** Total population of a list of municipalities. */
export function populationOf(ms: MunicipalityBase[]): number {
  return ms.reduce((sum, m) => sum + (m.pop ?? 0), 0);
}
