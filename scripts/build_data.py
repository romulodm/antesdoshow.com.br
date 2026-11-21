"""
Gera os dados do site pl-5870-filtro.

Testa os 5.571 municípios contra os critérios do PL 5870/2026:
  esgoto >= 90% | água >= 90% | Atenção Primária >= 80% | Ideb anos iniciais >= 7,0 | favelas < 5%

Saídas:
  data/municipios.csv     tabela completa, um município por linha
  site/mun.json           dados compactos consumidos pelo site
  site/br_mun.topo.json   malha municipal simplificada (ver build_map.sh)

Fontes (baixar para data/raw/, que não é versionado):
  sinisa_snis.sqlite         https://github.com/fredferramenta/saneamento-br-dados/releases (SINISA 2023-2024 + SNIS)
  e-gestor-aps/              git clone https://github.com/fabiodiehl0402/e-gestor-aps
  observatorio-educacao/     git clone https://github.com/henriquesakita/observatorio-educacao
  dados_fcu.json             https://github.com/marioumbelino/indicators_fcus_ibge (lista nacional de favelas do Censo 2022)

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

# Percentual da população em favelas conferido manualmente (Censo 2022) para os
# municípios que passam nos outros quatro critérios e têm favela mapeada.
FAVELA_CONFERIDA = {
    4108304: 22741 / 285415 * 100,  # Foz do Iguaçu: 22.741 moradores em 33 favelas (H2FOZ/IBGE) -> barrada
    4104808: 2.06,                  # Cascavel: ~7.154 moradores em 11 favelas (catve/IBGE)
}
# 1 a 3 favelas pequenas; tratadas como < 5%. Conferir no SIDRA 9883.
FAVELA_ESTIMADA_ABAIXO_5 = {5218805, 4101408, 4103701, 4118501}  # Rio Verde, Apucarana, Cambé, Pato Branco


def saneamento(con):
    """% da população atendida com água e com esgoto, ano-base 2024 (SINISA)."""
    def get(ano, escopo, modulo, codigo, agg="max"):
        q = f"""select cod_ibge, valor_num v from fato_valor_municipio
                where ano={ano} and escopo='{escopo}' and modulo='{modulo}' and codigo_variavel='{codigo}'"""
        return pd.read_sql(q, con).groupby("cod_ibge").v.agg(agg)

    def pct(ano, escopo, modulo, num, agg="max"):
        return get(ano, escopo, modulo, num, agg) / get(ano, escopo, modulo, "DFE0001") * 100

    out = {}
    for modulo, num in [("agua", "GTA0019"), ("esgoto", "GTE0023")]:
        s = pct(2024, "BM", modulo, num)                         # base municipal 2024
        s = s.combine_first(pct(2024, "LR", modulo, num, "sum"))  # prestadores locais/regionais 2024
        s = s.combine_first(pct(2023, "BM", modulo, num))         # fallback 2023
        out[modulo] = s
    return pd.DataFrame(out)


def main():
    con = sqlite3.connect(SQLITE)
    mun = pd.read_sql("select cod_ibge, nome, uf_sigla uf, regiao_nome regiao from dim_municipio", con).set_index("cod_ibge")

    san = saneamento(con)
    mun["pct_agua"] = san["agua"]
    mun["pct_esg"] = san["esgoto"]  # sem dado = sem rede pública declarada -> conta como não atendendo

    ideb = pd.read_csv(IDEB)
    ai = ideb[(ideb.etapa == "Anos Iniciais") & (ideb.ano == 2025)].pivot_table(
        index="cod_municipio", columns="rede", values="ideb", aggfunc="first")
    mun["ideb"] = ai["Pública"].combine_first(ai["Municipal"])

    aps = pd.read_csv(APS)
    aps_map = dict(zip(aps.coMunicipioIbge, aps.qtCobertura.clip(upper=100)))
    mun["aps"] = (mun.index // 10).map(aps_map)

    mun["pop"] = pd.read_csv(POP, index_col=0)["populacao"]

    fcu = json.load(open(FCU, encoding="utf-8"))
    n_fcu = collections.Counter(int(f["id-municipio"]) for f in fcu)
    mun["n_fcu"] = mun.index.map(lambda k: n_fcu.get(k, 0))

    def fav(k):
        if k in FAVELA_CONFERIDA:
            return FAVELA_CONFERIDA[k]
        if n_fcu.get(k, 0) == 0:
            return 0.0
        if k in FAVELA_ESTIMADA_ABAIXO_5:
            return -2.0  # < 5% (estimado)
        return -1.0      # tem favela, % não verificado
    mun["fav"] = mun.index.map(fav)

    mun["ok_esg"] = mun.pct_esg >= 90
    mun["ok_agua"] = mun.pct_agua >= 90
    mun["ok_aps"] = mun.aps >= 80
    mun["ok_ideb"] = mun.ideb >= 7
    mun["ok_fav"] = mun.fav.isin([0.0, -2.0]) | ((mun.fav > 0) & (mun.fav < 5))
    mun["pass"] = mun[["ok_esg", "ok_agua", "ok_aps", "ok_ideb", "ok_fav"]].all(axis=1)

    # tabela completa
    csv = mun.rename(columns={"pop": "pop_censo2022", "pct_esg": "esgoto_pct", "pct_agua": "agua_pct",
                              "aps": "aps_pct", "ideb": "ideb_ai_2025", "fav": "favelas_pct",
                              "n_fcu": "n_favelas", "pass": "passa"})
    for c in ["agua_pct", "esgoto_pct", "aps_pct", "favelas_pct"]:
        csv[c] = csv[c].astype(float).round(2)
    csv["pop_censo2022"] = csv["pop_censo2022"].astype("Int64")
    csv.to_csv(ROOT / "data" / "municipios.csv")

    # estatísticas para o site
    N = len(mun)
    st = {
        "n": N, "pass": int(mun["pass"].sum()),
        "pop_pass": int(mun.loc[mun["pass"], "pop"].sum()), "pop_tot": int(mun["pop"].sum()),
        "fail_esg": int((~mun.ok_esg).sum()), "fail_agua": int((~mun.ok_agua).sum()),
        "fail_aps": int((~mun.ok_aps).sum()), "fail_ideb": int((~mun.ok_ideb).sum()),
        "esg_nodata": int(mun.pct_esg.isna().sum()),
        "esg_lt50": int((mun.pct_esg.fillna(0) < 50).sum()),
        "fav_munis": int((mun.n_fcu > 0).sum()),
        "reg": [{"regiao": r, "n": int(g.shape[0]), "p": int(g["pass"].sum()), "esg": int(g.ok_esg.sum())}
                for r, g in mun.groupby("regiao")],
        "uf": [{"uf": u, "n": int(g.shape[0]), "p": int(g["pass"].sum()), "esg": int(g.ok_esg.sum())}
               for u, g in mun.groupby("uf")],
    }

    r1 = lambda v: None if pd.isna(v) else round(float(v), 1)
    rows = [[int(k), r.nome, r.uf, None if pd.isna(r["pop"]) else int(r["pop"]),
             r1(r.pct_esg), r1(r.pct_agua), r1(r.aps), r1(r.ideb), round(float(r.fav), 1),
             int(r.n_fcu), int(bool(r["pass"]))] for k, r in mun.iterrows()]
    payload = {"cols": ["id", "nome", "uf", "pop", "esg", "agua", "aps", "ideb", "fav", "nfcu", "pass"],
               "rows": rows, "stats": st}
    with open(ROOT / "site" / "mun.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))

    print(f"{st['pass']} de {N} municípios passam no filtro")
    print(f"esgoto < 90%: {st['fail_esg']} | sem rede declarada: {st['esg_nodata']}")


if __name__ == "__main__":
    main()
