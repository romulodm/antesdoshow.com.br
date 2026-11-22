"""
Arquivos para download (página /dados): cada tabela usada no site, em CSV, numa planilha .xlsx e num .zip.

Chamado no fim de build_data.py. Escreve:
  public/arquivos/*.csv, dados-completos.xlsx, dados-completos.zip e LEIA-ME.txt
  data/dados_manifest.json   lista de arquivos, colunas e fontes, lida pela página /dados no build

CSV: UTF-8 com BOM (o Excel reconhece os acentos), separador vírgula, decimal com ponto.
"""
from datetime import date
from pathlib import Path
import json
import zipfile

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "arquivos"
MANIFEST = ROOT / "data" / "dados_manifest.json"

PL = {"esg": 90, "agua": 90, "aps": 80, "ideb": 7.0}

FONTE_SANEAMENTO = {"2024": "SINISA 2024", "2023": "SINISA 2023", "2022": "SNIS 2022", "censo": "Censo 2022 (IBGE)"}

S = {  # sources, reused across files
    "sinisa": ("SINISA, Ministério das Cidades",
               "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa"),
    "sinisa_db": ("SINISA e SNIS reunidos (saneamento-br-dados)",
                  "https://github.com/fredferramenta/saneamento-br-dados/releases"),
    "aps": ("e-Gestor APS, Ministério da Saúde", "https://relatorioaps.saude.gov.br/"),
    "aps_db": ("Série mensal do e-Gestor (e-gestor-aps)", "https://github.com/fabiodiehl0402/e-gestor-aps"),
    "ideb": ("Inep, resultados do Ideb",
             "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados"),
    "ideb_db": ("Ideb por município (observatorio-educacao)", "https://github.com/henriquesakita/observatorio-educacao"),
    "sidra6805": ("IBGE/SIDRA, tabela 6805 (esgoto, Censo 2022)", "https://sidra.ibge.gov.br/tabela/6805"),
    "sidra6803": ("IBGE/SIDRA, tabela 6803 (água, Censo 2022)", "https://sidra.ibge.gov.br/tabela/6803"),
    "sidra1394": ("IBGE/SIDRA, tabela 1394 (esgoto, Censo 2010)", "https://sidra.ibge.gov.br/tabela/1394"),
    "sidra3218": ("IBGE/SIDRA, tabela 3218 (água, Censo 2010)", "https://sidra.ibge.gov.br/tabela/3218"),
    "sidra9884": ("IBGE/SIDRA, tabela 9884 (favelas)", "https://sidra.ibge.gov.br/tabela/9884"),
    "fcu": ("Lista de favelas do Censo 2022 (indicators_fcus_ibge)",
            "https://github.com/marioumbelino/indicators_fcus_ibge"),
    "jmp": ("OMS/Unicef, Joint Monitoring Programme", "https://washdata.org/data"),
    "hci": ("Banco Mundial, Índice de Capital Humano", "https://data.worldbank.org/indicator/HD.HCI.HLOS"),
    "uhc": ("OMS, cobertura de serviços de saúde",
            "https://www.who.int/data/gho/data/themes/topics/service-coverage"),
}


def _fonte_san(v):
    return "sem dado" if pd.isna(v) else FONTE_SANEAMENTO.get(str(v), str(v))


def _r(v, d=1):
    return None if v is None or pd.isna(v) else round(float(v), d)


def write_downloads(mun: pd.DataFrame, tend: pd.DataFrame, hist: dict, year_reached, anchors: dict) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    base = mun[["nome", "uf"]].rename_axis("cod_ibge")
    files = []  # (file name, title, description, DataFrame, [(column, description)], [source keys])

    # 1. Result per municipality -------------------------------------------------------------------
    met = mun[["ok_esg", "ok_agua", "ok_aps", "ok_ideb", "ok_fav"]].sum(axis=1)
    res = pd.DataFrame({
        "nome": mun.nome, "uf": mun.uf, "regiao": mun.regiao,
        "populacao_censo2022": mun["pop"].astype("Int64"),
        "esgoto_pct": mun.pct_esg.round(1), "esgoto_fonte": mun.esg_ano.map(_fonte_san),
        "agua_pct": mun.pct_agua.round(1), "agua_fonte": mun.agua_ano.map(_fonte_san),
        "aps_pct": mun.aps.round(1),
        "ideb_anos_iniciais_2025": mun.ideb.round(1),
        "ideb_rede": hist["ideb_rede"].reindex(mun.index).map({"Pública": "pública", "Municipal": "municipal"}),
        "favelas_pct": mun.fav.round(2), "favelas_mapeadas": mun.n_fcu,
        "cumpre_esgoto": mun.ok_esg.map({True: "sim", False: "não"}),
        "cumpre_agua": mun.ok_agua.map({True: "sim", False: "não"}),
        "cumpre_aps": mun.ok_aps.map({True: "sim", False: "não"}),
        "cumpre_ideb": mun.ok_ideb.map({True: "sim", False: "não"}),
        "cumpre_favelas": mun.ok_fav.map({True: "sim", False: "não"}),
        "criterios_cumpridos": met.astype(int),
        "pode_pagar_show": mun["pass"].map({True: "sim", False: "não"}),
    }).rename_axis("cod_ibge")
    files.append((
        "municipios.csv", "Resultado por município",
        "Os 5.571 municípios com o valor de cada critério, de onde veio o dado e se cumpre as metas do PL 5870/2026. "
        "É a tabela que o mapa usa.",
        res,
        [("cod_ibge", "código IBGE do município (7 dígitos)"), ("nome", "nome do município"), ("uf", "sigla do estado"),
         ("regiao", "região"), ("populacao_censo2022", "população residente, Censo 2022"),
         ("esgoto_pct", "% da população atendida com rede de esgoto (meta: 90)"),
         ("esgoto_fonte", "edição usada: SINISA 2024, SINISA 2023, SNIS 2022 ou Censo 2022 (domicílios)"),
         ("agua_pct", "% da população atendida com abastecimento de água (meta: 90)"),
         ("agua_fonte", "edição usada, como no esgoto"),
         ("aps_pct", "cobertura potencial da Atenção Primária, 08/2026, limitada a 100 (meta: 80)"),
         ("ideb_anos_iniciais_2025", "Ideb 2025, anos iniciais do fundamental (meta: 7,0)"),
         ("ideb_rede", "rede do Ideb: pública ou, quando ela não tem nota, municipal"),
         ("favelas_pct", "% da população em favelas e comunidades urbanas, Censo 2022 (meta: menos de 5)"),
         ("favelas_mapeadas", "número de favelas mapeadas pelo IBGE no município"),
         ("cumpre_*", "sim ou não para cada critério, com as metas do PL"),
         ("criterios_cumpridos", "quantos dos 5 critérios o município cumpre"),
         ("pode_pagar_show", "sim se cumpre os 5")],
        ["sinisa", "sinisa_db", "sidra6805", "sidra6803", "aps", "ideb", "sidra9884"],
    ))

    # 2. Projections ------------------------------------------------------------------------------
    anchor_san = lambda a: np.nan if pd.isna(a) else (2022 if a == "censo" else int(a))
    period = {1: "SNIS 2016-2022", 2: "Censos 2010-2022"}
    rows = {}
    for cid, r in mun.iterrows():
        t = tend.loc[cid]
        row = {}
        for key, value, anchor, per in [
            ("esgoto", r.pct_esg, anchor_san(r.esg_ano), period.get(t.esg_serie)),
            ("agua", r.pct_agua, anchor_san(r.agua_ano), period.get(t.agua_serie)),
            ("aps", r.aps, anchors["aps"], "2024-2026"),
            ("ideb", r.ideb, anchors["ideb"], "2015-2025"),
        ]:
            k = {"esgoto": "esg", "agua": "agua", "aps": "aps", "ideb": "ideb"}[key]
            # Same rounding as public/data/tendencias.json, so the years match the site.
            slope = t[k] if pd.isna(t[k]) else round(float(t[k]), 3 if k == "ideb" else 2)
            value_used = 0 if key == "esgoto" and pd.isna(value) else value
            flat = 0.005 if key == "ideb" else 0.05
            if not pd.isna(value_used) and value_used >= PL[k]:
                when = "já cumpre"
            elif pd.isna(value_used):
                when = "sem dado"
            elif pd.isna(slope) or pd.isna(anchor):
                when = "sem série"
            else:
                y = year_reached(value_used, anchor, slope, PL[k], flat=flat)
                when = "não chega" if np.isinf(y) else str(int(y))
            row[f"{key}_ritmo_por_ano"] = _r(slope, 3 if key == "ideb" else 2)
            row[f"{key}_periodo_do_ritmo"] = per if not pd.isna(slope) else None
            row[f"{key}_ano_da_meta"] = when
        rows[cid] = row
    proj = base.join(pd.DataFrame.from_dict(rows, orient="index"))
    files.append((
        "projecoes.csv", "Previsões no ritmo atual",
        "Velocidade de melhora de cada indicador e o ano em que chega à meta do PL se mantiver esse ritmo. "
        "É uma conta de 'se nada mudar', não uma previsão.",
        proj,
        [("*_ritmo_por_ano", "variação por ano: pontos percentuais (Ideb: pontos do Ideb), mediana das variações "
                             "entre cada par de anos do período"),
         ("*_periodo_do_ritmo", "período usado: SNIS 2016-2022 ou, sem essa série, Censos 2010-2022; "
                                "APS 2024-2026; Ideb 2015-2025"),
         ("*_ano_da_meta", "ano em que chega à meta do PL a partir do dado atual; 'já cumpre', 'não chega' "
                           "(ritmo parado, em queda ou depois de 2100) ou 'sem série'")],
        ["sinisa_db", "sidra6805", "sidra1394", "aps_db", "ideb_db"],
    ))

    # 3-5. History --------------------------------------------------------------------------------
    san = base.join(hist["esg"].add_prefix("esgoto_").round(1)).join(hist["agua"].add_prefix("agua_").round(1))
    san.columns = [c.replace(".0", "") for c in san.columns]
    files.append((
        "historico_saneamento.csv", "Histórico de esgoto e água (SNIS 2016-2022)",
        "% da população atendida em cada ano do SNIS, a série usada para medir o ritmo. "
        "O SINISA, a partir de 2023, usa outra definição e não entra aqui.",
        san,
        [("esgoto_AAAA", "% da população com rede de esgoto no ano (ES001 ÷ POP_TOT), limitado a 100"),
         ("agua_AAAA", "% da população com abastecimento de água no ano (AG001 ÷ POP_TOT), limitado a 100")],
        ["sinisa_db"],
    ))
    aps = base.join(hist["aps_mensal"].round(1).add_prefix("aps_"))
    files.append((
        "historico_aps.csv", "Histórico da Atenção Primária (mensal, 2024-2026)",
        "Cobertura potencial da Atenção Primária em cada competência publicada, limitada a 100.",
        aps,
        [("aps_AAAA-MM", "cobertura potencial (%) na competência")],
        ["aps", "aps_db"],
    ))
    ideb = base.join(hist["ideb"].round(1).add_prefix("ideb_"))
    ideb.columns = [c.replace(".0", "") for c in ideb.columns]
    ideb.insert(2, "rede", hist["ideb_rede"].reindex(ideb.index).map({"Pública": "pública", "Municipal": "municipal"}))
    files.append((
        "historico_ideb.csv", "Histórico do Ideb (2015-2025)",
        "Ideb dos anos iniciais em cada edição, na mesma rede usada no critério.",
        ideb,
        [("rede", "pública ou municipal"), ("ideb_AAAA", "Ideb da edição")],
        ["ideb", "ideb_db"],
    ))

    # 6-7. Census tables --------------------------------------------------------------------------
    cs = json.load(open(ROOT / "data" / "censo_saneamento_2022.json", encoding="utf-8"))
    censo = base.join(pd.DataFrame({
        "esgoto_domicilios_rede_pct": pd.Series({int(k): v for k, v in cs["esgoto"].items()}),
        "agua_domicilios_rede_pct": pd.Series({int(k): v for k, v in cs["agua"].items()}),
    }))
    files.append((
        "censo_saneamento_2022.csv", "Esgoto e água no Censo 2022",
        "Usado onde nenhuma edição do SINISA/SNIS tem o dado. Água só para os municípios em que foi usada.",
        censo,
        [("esgoto_domicilios_rede_pct", "% de domicílios ligados à rede geral, pluvial ou fossa ligada à rede "
                                        "(SIDRA 6805, categoria 46290)"),
         ("agua_domicilios_rede_pct", "% de domicílios que usam a rede geral como forma principal "
                                      "(SIDRA 6803, categoria 72144)")],
        ["sidra6805", "sidra6803"],
    ))
    cv = json.load(open(ROOT / "data" / "censo_variacao_2010_2022.json", encoding="utf-8"))
    var = base.join(pd.DataFrame({
        "esgoto_variacao_pp": pd.Series({int(k): v for k, v in cv["esgoto"].items()}),
        "agua_variacao_pp": pd.Series({int(k): v for k, v in cv["agua"].items()}),
    })).dropna(how="all", subset=["esgoto_variacao_pp", "agua_variacao_pp"])
    files.append((
        "censo_variacao_2010_2022.csv", "Variação entre os Censos 2010 e 2022",
        "Mudança em pontos percentuais na mesma categoria dos dois Censos. Dá o ritmo dos municípios sem série no SNIS.",
        var,
        [("esgoto_variacao_pp", "rede geral de esgoto ou pluvial, 2022 menos 2010 (SIDRA 6805/72110 e 1394/92855)"),
         ("agua_variacao_pp", "rede geral como forma principal, 2022 menos 2010 (SIDRA 6803/72144 e 3218/92853)")],
        ["sidra6805", "sidra1394", "sidra6803", "sidra3218"],
    ))

    # 8. Favelas ----------------------------------------------------------------------------------
    fcu = json.load(open(ROOT / "data" / "fcu_pop_2022.json", encoding="utf-8"))
    fav = base.join(pd.DataFrame({
        "populacao_censo2022": mun["pop"].astype("Int64"),
        "populacao_em_favelas": pd.Series({int(k): v for k, v in fcu.items()}).reindex(mun.index).fillna(0).astype(int),
        "favelas_mapeadas": mun.n_fcu,
        "favelas_pct": mun.fav.round(2),
    }))
    files.append((
        "favelas_2022.csv", "Favelas e comunidades urbanas (Censo 2022)",
        "População que mora em favelas e comunidades urbanas, por município.",
        fav,
        [("populacao_em_favelas", "moradores em favelas e comunidades urbanas (SIDRA 9884)"),
         ("favelas_mapeadas", "número de favelas na lista nacional do IBGE"),
         ("favelas_pct", "população em favelas ÷ população do município × 100")],
        ["sidra9884", "fcu"],
    ))

    # 9. Countries --------------------------------------------------------------------------------
    w = json.load(open(ROOT / "data" / "world.json", encoding="utf-8"))
    countries = pd.DataFrame(w["rows"], columns=w["cols"]).rename(columns={
        "iso3": "iso3", "nome": "pais", "esg": "esgoto_pct", "esgAno": "esgoto_ano", "agua": "agua_pct",
        "aguaAno": "agua_ano", "edu": "educacao_pontos", "saude": "saude_indice"}).set_index("iso3").sort_values("pais")
    files.append((
        "paises.csv", "Comparação entre países",
        "Indicadores usados no mapa-múndi.",
        countries,
        [("esgoto_pct", "população com saneamento gerido com segurança (OMS/Unicef)"),
         ("agua_pct", "população com água potável gerida com segurança (OMS/Unicef)"),
         ("*_ano", "ano do dado"),
         ("educacao_pontos", "nota harmonizada de testes internacionais, 2020 (Banco Mundial)"),
         ("saude_indice", "índice de cobertura de serviços essenciais de saúde, 0 a 100, 2023 (OMS)")],
        ["jmp", "hci", "uhc"],
    ))

    # Write -------------------------------------------------------------------------------------
    manifest = {"gerado_em": date.today().isoformat(), "arquivos": []}
    for name, title, desc, df, cols, sources in files:
        path = OUT / name
        df.to_csv(path, encoding="utf-8-sig")
        manifest["arquivos"].append({
            "arquivo": name, "titulo": title, "descricao": desc, "linhas": int(len(df)),
            "colunas": int(df.shape[1] + 1), "bytes": path.stat().st_size,
            "dicionario": [{"coluna": c, "descricao": d} for c, d in cols],
            "fontes": [{"nome": S[k][0], "url": S[k][1]} for k in sources],
        })

    readme = [
        "PL 5870/2026 - Responsabilidade Gerencial: dados usados no site",
        f"Gerado em {manifest['gerado_em']}.",
        "",
        "CSV em UTF-8 com BOM, separador vírgula, decimal com ponto. Para abrir no Excel em português, prefira o",
        "arquivo dados-completos.xlsx, que tem uma aba por tabela.",
        "Células vazias: sem dado na fonte.",
        "",
    ]
    for f in manifest["arquivos"]:
        readme += [f"{f['arquivo']} ({f['linhas']} linhas)", f"  {f['titulo']}. {f['descricao']}"]
        readme += [f"  - {c['coluna']}: {c['descricao']}" for c in f["dicionario"]]
        readme += [f"  Fonte: {s['nome']}, {s['url']}" for s in f["fontes"]] + [""]
    (OUT / "LEIA-ME.txt").write_text("\n".join(readme), encoding="utf-8")

    xlsx = OUT / "dados-completos.xlsx"
    with pd.ExcelWriter(xlsx, engine="openpyxl") as xl:
        for name, title, _, df, _, _ in files:
            df.to_excel(xl, sheet_name=name.removesuffix(".csv")[:31])
    with zipfile.ZipFile(OUT / "dados-completos.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for f in manifest["arquivos"]:
            z.write(OUT / f["arquivo"], f["arquivo"])
        z.write(OUT / "LEIA-ME.txt", "LEIA-ME.txt")
        z.write(xlsx, xlsx.name)
    manifest["xlsx_bytes"] = xlsx.stat().st_size
    manifest["zip_bytes"] = (OUT / "dados-completos.zip").stat().st_size

    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
