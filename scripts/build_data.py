"""
Gera os dados do site responsabilidade-gerencial.

Testa os 5.571 municípios contra os critérios do PL 5870/2026:
  esgoto >= 90% | água >= 90% | Atenção Primária >= 80% | Ideb anos iniciais >= 7,0 | favelas < 5%

Saídas:
  data/municipios.csv            tabela completa, um município por linha
  data/mun.json                  dados compactos importados pelo site (Next.js) no build
  public/data/br_mun.topo.json   malha municipal simplificada (ver build_map.sh)

Fontes (baixar para data/raw/, que não é versionado):
  sinisa_snis.sqlite         https://github.com/fredferramenta/saneamento-br-dados/releases (SINISA 2023-2024 + SNIS)
  e-gestor-aps/              git clone https://github.com/fabiodiehl0402/e-gestor-aps
  observatorio-educacao/     git clone https://github.com/henriquesakita/observatorio-educacao
  dados_fcu.json             https://github.com/marioumbelino/indicators_fcus_ibge (lista nacional de favelas do Censo 2022)

Versionado em data/ (pequeno):
  censo_saneamento_2022.json % de domicílios com esgoto e com água pela rede geral, IBGE Censo 2022, usado
                             só onde nenhuma edição do SINISA/SNIS tem o dado:
                               esgoto: SIDRA 6805, "Rede geral, rede pluvial ou fossa ligada à rede" (c11558/46290)
                               água:   SIDRA 6803, "Possui ligação à rede geral e a utiliza como forma principal"
                                       (c1821/72144), só para os municípios sem dado no SINISA/SNIS
                             https://servicodados.ibge.gov.br/api/v3/agregados/6805/periodos/2022/variaveis/1000381
                               ?localidades=N6[all]&classificacao=11558[46290]
  censo_variacao_2010_2022.json  variação em p.p. entre os Censos 2010 e 2022 (mesma categoria nos dois),
                             para projetar quem não tem série do SNIS:
                               esgoto: SIDRA 1394 c11558/92855 (2010) e 6805 c11558/72110 (2022), rede geral ou pluvial
                               água:   SIDRA 3218 c61/92853 (2010) e 6803 c1821/72144 (2022), rede geral como principal
  fcu_pop_2022.json          população residente em favelas e comunidades urbanas por município,
                             IBGE/SIDRA tabela 9884 (Censo 2022, totais), baixada de
                             https://apisidra.ibge.gov.br/values/t/9884/n6/all/v/9612/p/2022/c86/95251/c2/6794/c58/95253/h/n

Também gera public/data/tendencias.json (velocidade de melhora de cada indicador, carregado
quando o painel de uma cidade abre) e data/tendencias_resumo.json (contagens usadas no texto).

Uso:
  python scripts/build_data.py
"""
from pathlib import Path
import collections, json, sqlite3
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
SQLITE = RAW / "sinisa_snis.sqlite"
APS = RAW / "e-gestor-aps" / "dados" / "cobertura_aps" / "202608.csv.gz"
POP = RAW / "e-gestor-aps" / "dados" / "ibge_municipios.csv.gz"
IDEB = RAW / "observatorio-educacao" / "data" / "processed" / "ideb_municipios.csv.gz"
FCU = RAW / "dados_fcu.json"

FCU_POP = ROOT / "data" / "fcu_pop_2022.json"
CENSO_SAN = ROOT / "data" / "censo_saneamento_2022.json"
CENSO_VAR = ROOT / "data" / "censo_variacao_2010_2022.json"
APS_DIR = RAW / "e-gestor-aps" / "dados" / "cobertura_aps"

# Projections: the national sanitation series breaks in 2023 (SNIS -> SINISA, new definitions), so the
# sanitation pace comes from SNIS 2016-2022 only and is applied from the current value.
SAN_YEARS = list(range(2016, 2023))
IDEB_YEARS = list(range(2015, 2026, 2))
APS_ANCHOR = 2026 + 7.5 / 12  # competência 08/2026
IDEB_ANCHOR = 2025
MARCO_LEGAL = 2033


def theil_sen(values: pd.DataFrame, xs, min_points: int) -> pd.Series:
    """Robust slope per row: median of the slopes between every pair of points."""
    x_all = np.asarray(xs, dtype=float)
    out = {}
    for key, row in zip(values.index, values.to_numpy(dtype=float)):
        ok = ~np.isnan(row)
        if ok.sum() < min_points:
            continue
        x, y = x_all[ok], row[ok]
        i, j = np.triu_indices(len(x), 1)
        out[key] = float(np.median((y[j] - y[i]) / (x[j] - x[i])))
    return pd.Series(out, dtype=float)


def tendencias(con, ideb, ideb_rede, ids):
    """
    Pace of each indicator, in points per year (Ideb: Ideb points per year).
    Sanitation: SNIS 2016-2022; without that series, the change between the 2010 and 2022 censuses.
    Columns esg_serie / agua_serie say which (1 = SNIS, 2 = Censo).
    Also returns the history behind each pace (one DataFrame per indicator, x values as columns),
    for the charts in the city panel.
    """
    hist = {}
    def legacy(codigo, ano):
        q = f"""select cod_ibge, max(valor_num) v from fato_valor_municipio
                where ano={ano} and codigo_variavel='{codigo}' group by cod_ibge"""
        return pd.read_sql(q, con).set_index("cod_ibge").v

    out = {}
    for key, snis in [("agua", "AG001"), ("esg", "ES001")]:
        series = pd.DataFrame({y: legacy(snis, y) / legacy("POP_TOT", y) * 100 for y in SAN_YEARS}).clip(upper=100)
        out[key] = theil_sen(series, SAN_YEARS, 4)
        hist[key] = series

    censo = json.load(open(CENSO_VAR, encoding="utf-8"))
    for key, name in [("agua", "agua"), ("esg", "esgoto")]:
        change = pd.Series({int(i): v / 12 for i, v in censo[name].items()}, dtype=float)
        snis = out[key]
        out[key] = snis.combine_first(change)
        out[key + "_serie"] = pd.Series(np.where(out[key].index.isin(snis.index), 1, 2), index=out[key].index)

    # APS: monthly coverage, capped at 100% like the criterion.
    months = []
    for f in sorted(APS_DIR.glob("*.csv.gz")):
        y, m = int(f.name[:4]), int(f.name[4:6])
        d = pd.read_csv(f, usecols=["coMunicipioIbge", "qtCobertura"])
        months.append(d.set_index("coMunicipioIbge").qtCobertura.clip(upper=100).rename(y + (m - 0.5) / 12))
    aps = pd.concat(months, axis=1)
    hist["aps_mensal"] = aps.set_axis([f"{int(x)}-{round((x - int(x)) * 12 + 0.5):02d}" for x in aps.columns], axis=1) \
        .reindex([k // 10 for k in ids]).set_axis(list(ids), axis=0)
    aps_slope = theil_sen(aps, list(aps.columns), 12)  # e-Gestor uses the 6-digit IBGE code
    out["aps"] = pd.Series({k: aps_slope.get(k // 10, np.nan) for k in ids}, dtype=float)
    # Charts: every third month, ending on the latest one.
    quarterly = aps[aps.columns[::-1][::3][::-1]]
    hist["aps"] = quarterly.reindex([k // 10 for k in ids]).set_axis(list(ids), axis=0)

    # Ideb: same network as the current value (public, or municipal where public has no score).
    ai = ideb[ideb.etapa == "Anos Iniciais"]
    series = {}
    for rede in ["Pública", "Municipal"]:
        series[rede] = ai[ai.rede == rede].pivot_table(index="cod_municipio", columns="ano", values="ideb")[IDEB_YEARS]
    slope_pub = theil_sen(series["Pública"], IDEB_YEARS, 4)
    slope_mun = theil_sen(series["Municipal"], IDEB_YEARS, 4)
    out["ideb"] = pd.Series({k: (slope_pub if r == "Pública" else slope_mun).get(k, np.nan)
                             for k, r in ideb_rede.items()}, dtype=float)
    pub, mun_ = series["Pública"], series["Municipal"]
    hist["ideb_rede"] = ideb_rede
    hist["ideb"] = pd.DataFrame(
        [(pub.loc[k] if r == "Pública" else mun_.loc[k]).rename(k) for k, r in ideb_rede.items()
         if k in (pub.index if r == "Pública" else mun_.index)])
    return pd.DataFrame(out), hist


def write_history(mun: pd.DataFrame, hist: dict) -> None:
    """public/data/historico/<UF>.json: the series behind each projection, one file per state."""
    folder = ROOT / "public" / "data" / "historico"
    folder.mkdir(parents=True, exist_ok=True)
    keys = ["esg", "agua", "aps", "ideb"]
    xs = {k: [round(float(x), 3) for x in hist[k].columns] for k in keys}
    digits = {"esg": 1, "agua": 1, "aps": 1, "ideb": 1}

    def values(k, cid):
        if cid not in hist[k].index:
            return []
        row = hist[k].loc[cid]
        vals = [None if pd.isna(v) else round(float(v), digits[k]) for v in row]
        return vals if any(v is not None for v in vals) else []

    for uf, group in mun.groupby("uf"):
        rows = [[int(cid)] + [values(k, cid) for k in keys] for cid in group.index]
        with open(folder / f"{uf}.json", "w", encoding="utf-8") as f:
            json.dump({"cols": ["id"] + keys, "x": xs, "rows": rows}, f, separators=(",", ":"))


def year_reached(value, anchor, slope, target, flat=0.05):
    """Year a value reaches the target at a constant pace; inf when it never does (same rule as lib/projection.ts)."""
    if not pd.isna(value) and value >= target:
        return anchor
    if pd.isna(value) or pd.isna(slope) or slope < flat:
        return np.inf
    year = np.ceil(anchor + (target - value) / slope)
    return np.inf if year > 2100 else year


def saneamento(con):
    """
    % da população atendida com água e com esgoto, pelo dado mais recente de cada município:
      1. SINISA 2024, base municipal (GTA0019 / GTE0023 ÷ DFE0001)
      2. SINISA 2024, prestadores locais/regionais
      3. SINISA 2023, base municipal (urbana + rural: GTx0001 + GTx0002 ÷ DFE0001)
      4. SNIS 2022 (AG001 / ES001 ÷ POP_TOT)
      5. Censo 2022 do IBGE (% de domicílios ligados à rede), quando nenhum sistema acima tem o dado
    Devolve também o ano da fonte usada em cada município.
    """
    def get(ano, escopo, modulo, codigo, agg="max"):
        q = f"""select cod_ibge, valor_num v from fato_valor_municipio
                where ano={ano} and escopo='{escopo}' and modulo='{modulo}' and codigo_variavel='{codigo}'"""
        return pd.read_sql(q, con).groupby("cod_ibge").v.agg(agg)

    def legacy(codigo, ano):
        q = f"""select cod_ibge, max(valor_num) v from fato_valor_municipio
                where ano={ano} and codigo_variavel='{codigo}' group by cod_ibge"""
        return pd.read_sql(q, con).set_index("cod_ibge").v

    censo = json.load(open(CENSO_SAN, encoding="utf-8"))
    censo = {k: pd.Series({int(i): v for i, v in d.items()}, dtype=float) for k, d in censo.items()}

    out = {}
    for modulo, total, urb, rur, snis in [
        ("agua", "GTA0019", "GTA0001", "GTA0002", "AG001"),
        ("esgoto", "GTE0023", "GTE0001", "GTE0002", "ES001"),
    ]:
        steps = [
            ("2024", get(2024, "BM", modulo, total) / get(2024, "BM", modulo, "DFE0001") * 100),
            ("2024", get(2024, "LR", modulo, total, "sum") / get(2024, "LR", modulo, "DFE0001") * 100),
            ("2023", get(2023, "BM", modulo, urb).add(get(2023, "BM", modulo, rur), fill_value=0)
                     / get(2023, "BM", modulo, "DFE0001") * 100),
            ("2022", legacy(snis, 2022) / legacy("POP_TOT", 2022) * 100),
            ("censo", censo[modulo]),
        ]
        val = pd.Series(dtype=float)
        year = pd.Series(dtype=object)
        for ano, s in steps:
            s = s.dropna()
            new = s.index.difference(val.index)
            val = pd.concat([val, s.loc[new]])
            year = pd.concat([year, pd.Series(ano, index=new)])
        out[modulo] = val
        out[modulo + "_ano"] = year
    return pd.DataFrame(out)


def main():
    con = sqlite3.connect(SQLITE)
    mun = pd.read_sql("select cod_ibge, nome, uf_sigla uf, regiao_nome regiao from dim_municipio", con).set_index("cod_ibge")

    san = saneamento(con)
    mun["pct_agua"] = san["agua"]
    mun["pct_esg"] = san["esgoto"]  # sem dado nem no Censo -> conta como não atendendo
    mun["agua_ano"] = san["agua_ano"]
    mun["esg_ano"] = san["esgoto_ano"]

    ideb = pd.read_csv(IDEB)
    ai = ideb[(ideb.etapa == "Anos Iniciais") & (ideb.ano == 2025)].pivot_table(
        index="cod_municipio", columns="rede", values="ideb", aggfunc="first")
    mun["ideb"] = ai["Pública"].combine_first(ai["Municipal"])
    ideb_rede = pd.Series(np.where(ai["Pública"].notna(), "Pública", "Municipal"), index=ai.index)
    ideb_rede = ideb_rede[mun["ideb"].reindex(ideb_rede.index).notna()]

    aps = pd.read_csv(APS)
    aps_map = dict(zip(aps.coMunicipioIbge, aps.qtCobertura.clip(upper=100)))
    mun["aps"] = (mun.index // 10).map(aps_map)

    mun["pop"] = pd.read_csv(POP, index_col=0)["populacao"]

    # Round before testing thresholds so the site (which reads the rounded values) agrees with this script.
    for c in ["pct_agua", "pct_esg", "aps", "ideb"]:
        mun[c] = mun[c].round(1)

    fcu = json.load(open(FCU, encoding="utf-8"))
    n_fcu = collections.Counter(int(f["id-municipio"]) for f in fcu)
    mun["n_fcu"] = mun.index.map(lambda k: n_fcu.get(k, 0))

    # % of population living in favelas: IBGE SIDRA 9884 ÷ Censo 2022 population (0 where IBGE mapped none).
    fcu_pop = {int(k): v for k, v in json.load(open(FCU_POP, encoding="utf-8")).items()}
    mun["fav"] = (mun.index.map(lambda k: fcu_pop.get(k, 0)) / mun["pop"] * 100).fillna(0)

    mun["ok_esg"] = mun.pct_esg >= 90
    mun["ok_agua"] = mun.pct_agua >= 90
    mun["ok_aps"] = mun.aps >= 80
    mun["ok_ideb"] = mun.ideb >= 7
    mun["ok_fav"] = mun.fav < 5
    mun["pass"] = mun[["ok_esg", "ok_agua", "ok_aps", "ok_ideb", "ok_fav"]].all(axis=1)

    # tabela completa
    csv = mun.rename(columns={"pop": "pop_censo2022", "pct_esg": "esgoto_pct", "pct_agua": "agua_pct",
                              "aps": "aps_pct", "ideb": "ideb_ai_2025", "fav": "favelas_pct",
                              "n_fcu": "n_favelas", "pass": "passa"})
    for c in ["agua_pct", "esgoto_pct", "aps_pct", "favelas_pct"]:
        csv[c] = csv[c].astype(float).round(2)
    csv["pop_censo2022"] = csv["pop_censo2022"].astype("Int64")
    csv.to_csv(ROOT / "data" / "municipios.csv")

    tend, hist = tendencias(con, ideb, ideb_rede, mun.index)
    tend = tend.reindex(mun.index)
    write_history(mun, hist)
    anchor_year = lambda a: 2022 if a == "censo" else (None if pd.isna(a) else int(a))
    r2 = lambda v: None if pd.isna(v) else round(float(v), 2)
    r3 = lambda v: None if pd.isna(v) else round(float(v), 3)
    serie = lambda v: None if pd.isna(v) else int(v)
    trend_rows = [[int(k), r2(t.esg), anchor_year(mun.at[k, "esg_ano"]), serie(t.esg_serie),
                   r2(t.agua), anchor_year(mun.at[k, "agua_ano"]), serie(t.agua_serie),
                   r2(t.aps), r3(t.ideb)] for k, t in tend.iterrows()]
    with open(ROOT / "public" / "data" / "tendencias.json", "w", encoding="utf-8") as f:
        json.dump({"cols": ["id", "esg", "esgAno", "esgSerie", "agua", "aguaAno", "aguaSerie", "aps", "ideb"],
                   "apsAno": APS_ANCHOR, "idebAno": IDEB_ANCHOR, "rows": trend_rows}, f, separators=(",", ":"))

    # Sewage at the bill's target: who reaches 90% by the Marco Legal deadline at the 2016-2022 pace.
    below = mun[~mun.ok_esg]
    # Same rule as the city panel (lib/projection.ts): no current year or no pace -> no projection.
    anchors = below.esg_ano.map(anchor_year)
    slopes = tend.esg.reindex(below.index).round(2)
    no_series = anchors.isna() | slopes.isna()
    years = pd.Series({k: year_reached(below.at[k, "pct_esg"], anchors[k], slopes[k], 90)
                       for k in below.index[~no_series]}, dtype=float)
    resumo = {
        "esgotoAbaixo": int(len(below)),
        "esgotoChegaAte2033": int((years <= MARCO_LEGAL).sum()),
        "esgotoNaoChega": int(((years > MARCO_LEGAL) & ~no_series).sum()),
        "esgotoSemSerie": int(no_series.sum()),
        "esgotoRitmoMediano": round(float(tend.esg.reindex(below.index).median()), 2),
    }
    with open(ROOT / "data" / "tendencias_resumo.json", "w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, indent=2)

    from downloads import write_downloads  # scripts/downloads.py
    write_downloads(mun, tend, hist, year_reached, anchors={"aps": APS_ANCHOR, "ideb": IDEB_ANCHOR})

    # The site computes all aggregates itself (lib/stats.ts); here we only print a summary.
    N = len(mun)

    r1 = lambda v: None if pd.isna(v) else round(float(v), 1)
    rows = [[int(k), r.nome, r.uf, None if pd.isna(r["pop"]) else int(r["pop"]),
             r1(r.pct_esg), r1(r.pct_agua), r1(r.aps), r1(r.ideb), round(float(r.fav), 1),
             int(r.n_fcu), int(bool(r["pass"])),
             # bit 1: esgoto veio do Censo 2022; bit 2: água veio do Censo 2022
             int(r.esg_ano == "censo") | int(r.agua_ano == "censo") << 1] for k, r in mun.iterrows()]
    payload = {"cols": ["id", "nome", "uf", "pop", "esg", "agua", "aps", "ideb", "fav", "nfcu", "pass", "censo"],
               "rows": rows}
    with open(ROOT / "data" / "mun.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"{int(mun['pass'].sum())} de {N} municípios passam no filtro")
    print(f"esgoto < 90%: {int((~mun.ok_esg).sum())} | do Censo 2022: {int((mun.esg_ano == 'censo').sum())}"
          f" | sem dado nem no Censo: {int(mun.pct_esg.isna().sum())}")
    print("projeção do esgoto:", resumo)
    print(f"água do Censo 2022: {int((mun.agua_ano == 'censo').sum())} | sem dado: {int(mun.pct_agua.isna().sum())}")


if __name__ == "__main__":
    main()
