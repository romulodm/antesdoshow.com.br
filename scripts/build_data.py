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
  fcu_pop_2022.json          população residente em favelas e comunidades urbanas por município,
                             IBGE/SIDRA tabela 9884 (Censo 2022, totais), baixada de
                             https://apisidra.ibge.gov.br/values/t/9884/n6/all/v/9612/p/2022/c86/95251/c2/6794/c58/95253/h/n

Uso:
  python scripts/build_data.py
"""
from pathlib import Path
import collections, json, sqlite3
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
    print(f"água do Censo 2022: {int((mun.agua_ano == 'censo').sum())} | sem dado: {int(mun.pct_agua.isna().sum())}")


if __name__ == "__main__":
    main()
