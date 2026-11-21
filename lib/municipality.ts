import { THRESHOLDS } from "./constants";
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
 * `fav` encodes the favela criterion:
 *   >= 0 : % of population living in favelas (0 = none mapped by IBGE)
 *   -1   : has favelas mapped, % not verified
 *   -2   : has 1-3 small favelas, treated as below 5% (estimated)
 */
export type Municipality = {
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
  pass: boolean;
  okEsg: boolean;
  okAgua: boolean;
  okAps: boolean;
  okIdeb: boolean;
  okFav: boolean;
  favUnknown: boolean;
  /** Criteria met, 0..5. An unverified favela % counts in the city's favor. */
  met: number;
  /** Names of the criteria the city fails. */
  missing: string[];
  key: string;
};

export function decode(data: CompactData): Municipality[] {
  const idx = (c: string) => {
    const i = data.cols.indexOf(c);
    if (i < 0) throw new Error(`mun.json is missing column "${c}"`);
    return i;
  };
  const I = {
    id: idx("id"), nome: idx("nome"), uf: idx("uf"), pop: idx("pop"), esg: idx("esg"),
    agua: idx("agua"), aps: idx("aps"), ideb: idx("ideb"), fav: idx("fav"), nfcu: idx("nfcu"), pass: idx("pass"),
  };
  const num = (v: unknown) => (v == null ? null : Number(v));

  return data.rows.map((r) => {
    const esg = num(r[I.esg]);
    const agua = num(r[I.agua]);
    const aps = num(r[I.aps]);
    const ideb = num(r[I.ideb]);
    const fav = Number(r[I.fav]);

    const okEsg = esg != null && esg >= THRESHOLDS.esgoto;
    const okAgua = agua != null && agua >= THRESHOLDS.agua;
    const okAps = aps != null && aps >= THRESHOLDS.aps;
    const okIdeb = ideb != null && ideb >= THRESHOLDS.ideb;
    const favUnknown = fav === -1;
    const okFav = fav === 0 || fav === -2 || (fav > 0 && fav < THRESHOLDS.favelas);

    const met = [okEsg, okAgua, okAps, okIdeb, okFav || favUnknown].filter(Boolean).length;
    const missing = [
      !okEsg && "esgoto",
      !okAgua && "água",
      !okAps && "Atenção Primária",
      !okIdeb && "Ideb",
      !okFav && !favUnknown && "favelas",
    ].filter((x): x is string => Boolean(x));

    const nome = String(r[I.nome]);
    return {
      id: Number(r[I.id]),
      nome,
      uf: String(r[I.uf]),
      pop: num(r[I.pop]),
      esg, agua, aps, ideb, fav,
      nfcu: Number(r[I.nfcu]),
      pass: Number(r[I.pass]) === 1,
      okEsg, okAgua, okAps, okIdeb, okFav, favUnknown,
      met, missing,
      key: searchKey(nome),
    };
  });
}
