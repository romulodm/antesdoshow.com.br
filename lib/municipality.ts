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
 * Raw indicators of one municipality.
 * `fav` encodes the favela criterion:
 *   >= 0 : % of population living in favelas (0 = none mapped by IBGE)
 *   -1   : has favelas mapped, % not verified
 *   -2   : has 1-3 small favelas, treated as below 5% (estimated)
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
  fav: number;
  nfcu: number;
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
  /** Favela % not verified while the favela criterion is on: counted as met, flagged in the UI. */
  favPending: boolean;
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
    id: idx("id"), nome: idx("nome"), uf: idx("uf"), pop: idx("pop"), esg: idx("esg"),
    agua: idx("agua"), aps: idx("aps"), ideb: idx("ideb"), fav: idx("fav"), nfcu: idx("nfcu"),
  };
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
      key: searchKey(nome),
    };
  });
}

export function evaluate(m: MunicipalityBase, c: Criteria): Municipality {
  // A municipality with no declared sewage network counts as 0%.
  const okEsg = (m.esg ?? 0) >= c.esg.min;
  const okAgua = m.agua != null && m.agua >= c.agua.min;
  const okAps = m.aps != null && m.aps >= c.aps.min;
  const okIdeb = m.ideb != null && m.ideb >= c.ideb.min;
  const favUnverified = m.fav === -1;
  const okFav = m.fav === 0 || m.fav === -2 || favUnverified || (m.fav > 0 && m.fav < FAVELA_MAX);
  // Only worth flagging when the favela criterion is part of the scenario.
  const favPending = favUnverified && c.fav.on;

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
    okEsg, okAgua, okAps, okIdeb, okFav, favPending,
    met: enabled.length - missing.length,
    total: enabled.length,
    missing,
    pass: missing.length === 0,
  };
}

export function evaluateAll(ms: MunicipalityBase[], c: Criteria): Municipality[] {
  return ms.map((m) => evaluate(m, c));
}
