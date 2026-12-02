"""
Shows contratados por prefeituras: coleta no PNCP (Portal Nacional de Contratações Públicas).

Fonte: a busca do site do PNCP (https://pncp.gov.br/api/search/), a mesma que o buscador da página usa.
Ela não é a API documentada, mas traz, em cada contrato, o valor assinado, o fornecedor, o município
(código IBGE) e o amparo legal. Contratação de artista sem licitação tem artigo próprio na Lei 14.133/2021:
o Art. 74, II. É esse campo, e não palavra-chave, que decide o que conta como show.

Como a busca exige todas as palavras do termo e devolve no máximo 10.000 resultados por consulta,
o script junta vários termos e divide cada um por estado.

Uso:
  python scripts/build_shows.py --teste              # uma consulta só, para ver se o PNCP responde
  python scripts/build_shows.py                      # ano atual e anterior (atualização semanal)
  python scripts/build_shows.py --anos 2024 2025 2026
  python scripts/build_shows.py --anos 2025 --force  # grava mesmo se o ano encolher mais de 20%
  python scripts/build_shows.py --so-gerar           # refaz o CSV e os arquivos do site, sem coletar

Se parar no meio (queda de conexão, Ctrl+C), é só rodar de novo: cada consulta (ano, termo, estado) já
terminada fica em .cache/shows/ por 2 dias e não é refeita.

Saídas:
  public/arquivos/shows_contratos.csv   todos os contratos de todos os anos (é também a base para as
                                        próximas execuções: os anos não coletados são mantidos)
  public/data/shows/resumo.json         totais por estado e por município, por ano (mapa do site)
  public/data/shows/<UF>.json           contratos de cada município do estado (painel da cidade)
  public/data/shows/maiores.json        os 100 contratos mais caros do país, por ano e no total, e os suspeitos
  data/shows_manifest.json              resumo para a página /dados

Só biblioteca padrão: roda igual no computador e na GitHub Action.
"""
from __future__ import annotations

import argparse
import csv
import http.client
import socket
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date, datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "public" / "arquivos" / "shows_contratos.csv"
SITE_DIR = ROOT / "public" / "data" / "shows"
MANIFEST = ROOT / "data" / "shows_manifest.json"

SEARCH_URL = "https://pncp.gov.br/api/search/"
CONTRACT_URL = "https://pncp.gov.br/app"  # + item_url ("/contratos/<cnpj>/<ano>/<seq>")

# The search matches words with stemming ("artístico" also finds artista/artística, "cantor" finds cantora)
# and ANDs the words of a term, so each term is a separate query. Chosen on a sample (PE and RS, 2024): these
# ten find ~99% of the artist contracts that 23 candidate terms found together; the six first used found 89%.
# Left out: "evento" (adds mostly fairs, talks and room rentals, not shows), "atração", "festa", "dupla",
# "dj", "forró", "trio", "orquestra" (each adds less than 0.2% on top of the others).
TERMS = ["show", "artístico", "banda", "cantor", "musical", "apresentação", "música", "grupo", "espetáculo", "carnaval"]
UFS = ("AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO").split()
PAGE_SIZE = 500  # the most the search accepts; the dropped connections happen before any answer, whatever the size
MAX_RESULTS = 10_000  # the search never returns more than this per query
PAUSE_S = 1.5  # between requests
RETRIES = 30

# Each finished (year, term, state) query is saved here, so a run that stops resumes where it was.
# Entries older than CACHE_DAYS are fetched again (the weekly update must see new contracts).
CACHE_DIR = ROOT / ".cache" / "shows"
CACHE_DAYS = 2

ARTIST_HIRING = re.compile(r"Art\.\s*74,\s*II$")  # Lei 14.133/2021, Art. 74, II
SUSPICIOUS_ABOVE = 3_000_000  # no single show costs this; these are typos (decimal comma in the wrong place)
TOP_N = 100  # contracts in the "most expensive" list
SHRINK_LIMIT = 0.8  # refuse to overwrite a year that comes back with less than 80% of its contracts

COLUMNS = [
    "ano", "uf", "cod_ibge", "municipio", "orgao", "orgao_cnpj", "valor", "fornecedor",
    "objeto", "data_assinatura", "data_publicacao", "numero_controle_pncp", "link", "suspeito",
]


# ---------------------------------------------------------------------------------------------------
# Collection
# ---------------------------------------------------------------------------------------------------

# One kept-alive connection, reused for every request, like a browser does. Opening a new connection per
# request, about half of them were reset at once (the PNCP seems to have more than one server behind
# the address, and not all of them accept the connection). When the connection drops, a new one is
# opened after a short pause: an immediate reset is not throttling, so there is no point in waiting long.
_HOST = urllib.parse.urlsplit(SEARCH_URL).netloc
_PATH = urllib.parse.urlsplit(SEARCH_URL).path
_HEADERS = {
    "Accept": "application/json",
    "Connection": "keep-alive",
    "User-Agent": "responsabilidade-gerencial/1.0 (+https://github.com/romulodm/responsabilidade-gerencial)",
}
_conn: http.client.HTTPSConnection | None = None


def _get(url: str) -> tuple[int, bytes]:
    global _conn
    if _conn is None:
        _conn = http.client.HTTPSConnection(_HOST, timeout=60)
    try:
        _conn.request("GET", url, headers=_HEADERS)
        r = _conn.getresponse()
        body = r.read()
        if r.getheader("Connection", "").lower() == "close":
            _conn.close()
            _conn = None
        return r.status, body
    except Exception:
        _conn.close()
        _conn = None
        raise


def search(params: dict, retries: int = RETRIES) -> dict:
    """One page of the PNCP search. Dropped connections are retried quickly; 429/5xx with a growing wait."""
    url = f"{_PATH}?{urllib.parse.urlencode(params)}"
    for attempt in range(retries):
        try:
            status, body = _get(url)
            if status == 200:
                return json.loads(body.decode("utf-8"))
            if status not in (429, 500, 502, 503, 504):
                raise RuntimeError(f"PNCP respondeu HTTP {status}: {body[:200]!r}")
            reason, wait = f"HTTP {status}", min(60, 10 * (attempt + 1))
        # ConnectionResetError and friends are OSError; RemoteDisconnected is an http.client error.
        except (OSError, http.client.HTTPException, json.JSONDecodeError) as e:
            reason, wait = type(e).__name__, 2  # immediate and random: waiting longer does not help
        if attempt == retries - 1:
            raise RuntimeError(f"PNCP não respondeu depois de {retries} tentativas ({reason})")
        if attempt >= 5:  # a few quick resets are routine; only report the persistent ones
            print(f"    {reason}; tentativa {attempt + 2} em {wait}s…", file=sys.stderr, flush=True)
        time.sleep(wait)
    raise RuntimeError("unreachable")


def smoke_test() -> None:
    """Ten queries in a row, like the real run, to check the PNCP keeps answering from this machine."""
    year = date.today().year - 1
    ips = sorted({a[4][0] for a in socket.getaddrinfo(_HOST, 443, proto=socket.IPPROTO_TCP)})
    print(f"{_HOST} -> {', '.join(ips)}")
    ok = 0
    for i, uf in enumerate(["PE", "SP", "MG", "BA", "SC", "RS", "CE", "PR", "GO", "PA"]):
        start = time.time()
        try:
            data = search({"q": "show", "tipos_documento": "contrato", "ordenacao": "-data", "status": "todos",
                           "esferas": "M", "anos": year, "ufs": uf, "pagina": 1, "tam_pagina": PAGE_SIZE},
                          retries=4)
            ok += 1
            print(f"  {i + 1:2}. {uf}: ok, {data.get('total')} resultados ({time.time() - start:.1f}s)")
        except Exception as e:  # noqa: BLE001 - this is a diagnostic
            print(f"  {i + 1:2}. {uf}: FALHOU ({e}, {time.time() - start:.1f}s)")
        time.sleep(PAUSE_S)
    print(f"{ok} de 10 consultas passaram.")


# Some city halls publish text that was UTF-8 read as cp1252 or latin-1 ("ContrataÃ§Ã£o").
def _byte_char(b: int) -> str:
    try:
        return bytes([b]).decode("cp1252")
    except UnicodeDecodeError:
        return chr(b)  # bytes cp1252 leaves undefined (0x81, 0x8d, 0x8f, 0x90, 0x9d) show up as themselves

# Text may have been decoded as cp1252 or as latin-1, so continuation bytes 0x80-0x9f can appear either way.
_TO_BYTE = {_byte_char(b): b for b in range(0x80, 0x100)} | {chr(b): b for b in range(0x80, 0xA0)}
_CONT = "".join(re.escape(c) for c, b in _TO_BYTE.items() if b < 0xC0)
# UTF-8 read as cp1252: a lead byte (Â-ß for 2 bytes, à-ï for 3) followed by its continuation bytes.
_MOJIBAKE = re.compile(rf"[Â-ß][{_CONT}]|[à-ï][{_CONT}]{{2}}")

def _decode(m: re.Match) -> str:
    try:
        return bytes(_TO_BYTE[c] for c in m.group()).decode("utf-8")
    except (KeyError, UnicodeDecodeError):
        return m.group()

def fix_mojibake(s: str) -> str:
    """'ContrataÃ§Ã£o' -> 'Contratação'. Leaves correct text alone (a real 'Ã' is never followed by one of
    these continuation characters in Portuguese)."""
    for _ in range(3):  # some text was garbled twice; each pass undoes one layer
        fixed = _MOJIBAKE.sub(_decode, s)
        if fixed == s:
            break
        s = fixed
    return s.replace("â€", "”")  # closing quote whose last byte was lost


def clean_text(s: str | None) -> str:
    return re.sub(r"\s+", " ", fix_mojibake((s or "").replace("&amp;", "&"))).strip()


# Personal document numbers that city halls sometimes write into the contract description: a CPF or RG
# after its label ("CPF nº 123.456.789-00", "RG: 1.234.567"), or a bare formatted CPF. CNPJs stay: they
# identify companies and are public.
_ID_AFTER_LABEL = re.compile(
    r"(?i)\b(C\.?P\.?F\.?|R\.?G\.?)(\s*/\s*(?:CNPJ|MF))?((?:\s*(?:sob|sob o|o|do|de|nº|n°|n\.?º|n\.?°|no\.?|n\.?|número|numero|:|-|\.))*)\s*[\d*][\d*.\-/ ]*[\d*\-]"
)
_BARE_CPF = re.compile(r"\b(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{9}-\d{2})\b")
# 11 digits in a row: a CPF written without punctuation (or a mobile number, personal too).
_ELEVEN_DIGITS = re.compile(r"(?<![\d/.\-])\d{11}(?![\d/.\-])")


def redact_ids(text: str) -> str:
    """Hides CPF and RG numbers in free text (LGPD: they are personal data the site doesn't need)."""
    text = _ID_AFTER_LABEL.sub(lambda m: f"{m.group(1)}{m.group(2) or ''} [omitido]", text)
    text = _BARE_CPF.sub("[CPF omitido]", text)
    return _ELEVEN_DIGITS.sub("[omitido]", text)


# A sole trader (MEI) is registered as "NAME 12345678900": the name followed by the owner's CPF.
_CPF_IN_NAME = re.compile(r"\s*\b(?:\d{3}\.?\d{3}\.?\d{3}-?\d{2}|\d{9}-\d{2})\b")


def redact_supplier(name: str) -> str:
    """The supplier's name without the CPF that sole traders carry in it."""
    return redact_ids(_CPF_IN_NAME.sub("", name)).strip(" -–,")


def to_row(item: dict) -> dict | None:
    """A search item -> CSV row, or None when it is not a municipal artist contract."""
    amparos = item.get("amparo_legal_nome") or []
    if not any(ARTIST_HIRING.search(a or "") for a in amparos):
        return None
    if item.get("esfera_id") != "M" or item.get("cancelado") or not item.get("codigo_ibge"):
        return None
    valor = item.get("valor_global")
    if valor is None:
        return None
    return {
        "ano": int(item["ano"]),
        "uf": item.get("uf") or "",
        "cod_ibge": int(item["codigo_ibge"]),
        "municipio": item.get("municipio_nome") or "",
        "orgao": clean_text(item.get("orgao_nome")),
        "orgao_cnpj": item.get("orgao_cnpj") or "",
        "valor": round(float(valor), 2),
        "fornecedor": redact_supplier(clean_text(item.get("fornecedor_nome"))),
        "objeto": redact_ids(clean_text(item.get("description")))[:600],
        "data_assinatura": (item.get("data_assinatura") or "")[:10],
        "data_publicacao": (item.get("data_publicacao_pncp") or "")[:10],
        "numero_controle_pncp": item["numero_controle_pncp"],
        "link": CONTRACT_URL + item["item_url"] if item.get("item_url") else "",
        "suspeito": int(float(valor) > SUSPICIOUS_ABOVE),
    }


def query(year: int, term: str, uf: str, warnings: list[str]) -> tuple[list[dict], int]:
    """Every page of one (year, term, state) query: the artist contracts found and the number of requests."""
    found: list[dict] = []
    page = 1
    while True:
        data = search({
            "q": term, "tipos_documento": "contrato", "ordenacao": "-data", "status": "todos",
            "esferas": "M", "anos": year, "ufs": uf, "pagina": page, "tam_pagina": PAGE_SIZE,
        })
        items = data.get("items") or []
        found += [r for r in map(to_row, items) if r and r["ano"] == year]
        total = int(data.get("total") or 0)
        if total > MAX_RESULTS and page == 1:
            warnings.append(f"{year} '{term}' {uf}: {total} resultados, só os {MAX_RESULTS} primeiros vêm")
        if not items or page * PAGE_SIZE >= min(total, MAX_RESULTS):
            return found, page
        page += 1
        time.sleep(PAUSE_S)


def cached_query(year: int, term: str, uf: str, warnings: list[str]) -> tuple[list[dict], int]:
    path = CACHE_DIR / str(year) / f"{term}_{uf}.json"
    if path.exists() and time.time() - path.stat().st_mtime < CACHE_DAYS * 86400:
        cached = json.loads(path.read_text(encoding="utf-8"))
        warnings += cached["avisos"]
        return cached["linhas"], 0
    w: list[str] = []
    found, requests = query(year, term, uf, w)
    warnings += w
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"linhas": found, "avisos": w}, ensure_ascii=False), encoding="utf-8")
    time.sleep(PAUSE_S)
    return found, requests


class Progress:
    """Counts finished (year, term, state) queries and estimates the time left from the ones fetched now."""

    def __init__(self, total: int):
        self.total, self.done, self.fetched, self.start = total, 0, 0, time.time()

    def step(self, fetched: bool) -> str:
        self.done += 1
        self.fetched += fetched
        left = ""
        if self.fetched:
            per = (time.time() - self.start) / self.fetched
            mins = round(per * (self.total - self.done) / 60)
            left = f", faltam ~{mins // 60}h{mins % 60:02d}" if mins >= 60 else f", faltam ~{mins} min"
        return f"[{self.done}/{self.total}{left}]"


def collect_year(year: int, progress: Progress) -> tuple[dict[str, dict], list[str]]:
    """Every municipal artist contract of one year, keyed by PNCP control number."""
    rows: dict[str, dict] = {}
    warnings: list[str] = []
    requests = 0
    for term in TERMS:
        for uf in UFS:
            found, n = cached_query(year, term, uf, warnings)
            requests += n
            for r in found:
                rows[r["numero_controle_pncp"]] = r
            tag = progress.step(n > 0)
            print(f"    {tag} {year} '{term}' {uf}: {len(found):,}" + ("" if n else " (já coletado)"), flush=True)
        print(f"  {year} '{term}': {len(rows):,} contratos até aqui ({requests} consultas)", flush=True)
    return rows, warnings


# ---------------------------------------------------------------------------------------------------
# Storage
# ---------------------------------------------------------------------------------------------------

def read_existing() -> list[dict]:
    if not CSV_PATH.exists():
        return []
    with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
        out = []
        for r in csv.DictReader(f):
            r["ano"], r["cod_ibge"], r["suspeito"] = int(r["ano"]), int(r["cod_ibge"]), int(r["suspeito"])
            r["valor"] = float(r["valor"])
            # Older files had the supplier's CPF/CNPJ; it is no longer published (CPF is personal data).
            r.pop("fornecedor_cnpj", None)
            for k in ("municipio", "orgao", "fornecedor", "objeto"):
                r[k] = fix_mojibake(r[k] or "")
            r["objeto"] = redact_ids(r["objeto"])
            r["fornecedor"] = redact_supplier(r["fornecedor"])
            out.append(r)
        return out


def write_csv(rows: list[dict]) -> None:
    CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    rows = sorted(rows, key=lambda r: (r["ano"], r["uf"], r["cod_ibge"], r["numero_controle_pncp"]))
    with open(CSV_PATH, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLUMNS, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({**r, "valor": f"{r['valor']:.2f}"})


def write_site_data(rows: list[dict], years: list[int], updated: str) -> dict:
    """resumo.json (map) and one contracts file per state (city panel). Suspicious contracts are listed
    but left out of every total."""
    SITE_DIR.mkdir(parents=True, exist_ok=True)
    # Same order as the CSV, so the files come out byte-identical however the rows were obtained (fresh
    # collection or --so-gerar) and the weekly commit only shows real changes.
    rows = sorted(rows, key=lambda r: (r["ano"], r["uf"], r["cod_ibge"], r["numero_controle_pncp"]))
    yi = {y: i for i, y in enumerate(years)}
    zero = lambda: [[0, 0.0] for _ in years]  # [contracts, value] per year

    states: dict[str, list] = defaultdict(zero)
    cities: dict[int, list] = defaultdict(zero)
    suspicious = [0 for _ in years]
    by_uf: dict[str, list] = defaultdict(list)

    for r in rows:
        i = yi.get(r["ano"])
        if i is None:
            continue
        by_uf[r["uf"]].append(r)
        if r["suspeito"]:
            suspicious[i] += 1
            continue
        for bucket in (states[r["uf"]], cities[r["cod_ibge"]]):
            bucket[i][0] += 1
            bucket[i][1] += r["valor"]

    rnd = lambda pairs: [[n, round(v)] for n, v in pairs]
    resumo = {
        "atualizado_em": updated,
        "anos": years,
        "ano_parcial": date.today().year if date.today().year in years else None,
        "limite_suspeito": SUSPICIOUS_ABOVE,
        "suspeitos": suspicious,
        "estados": {uf: rnd(v) for uf, v in sorted(states.items())},
        "cidades": {str(k): rnd(v) for k, v in sorted(cities.items())},
    }
    with open(SITE_DIR / "resumo.json", "w", encoding="utf-8") as f:
        json.dump(resumo, f, ensure_ascii=False, separators=(",", ":"))

    # The most expensive contracts of the country, per year and over every year (suspicious ones left out).
    def top(selection: list[dict]) -> list[list]:
        best = sorted((r for r in selection if not r["suspeito"]), key=lambda r: (-r["valor"], r["numero_controle_pncp"]))[:TOP_N]
        return [[r["cod_ibge"], r["ano"], round(r["valor"], 2), r["objeto"][:220], r["fornecedor"],
                 r["data_assinatura"] or r["data_publicacao"], r["link"].removeprefix(CONTRACT_URL)] for r in best]

    in_years = [r for r in rows if r["ano"] in yi]
    suspicious_rows = sorted((r for r in in_years if r["suspeito"]), key=lambda r: (-r["valor"], r["numero_controle_pncp"]))
    maiores = {
        "cols": ["cod_ibge", "ano", "valor", "objeto", "fornecedor", "data", "link"],
        "anos": {str(y): top([r for r in in_years if r["ano"] == y]) for y in years} | {"todos": top(in_years)},
        # Every suspicious contract (a few dozen), so the site can show them on request.
        "suspeitos": [[r["cod_ibge"], r["ano"], round(r["valor"], 2), r["objeto"][:220], r["fornecedor"],
                       r["data_assinatura"] or r["data_publicacao"], r["link"].removeprefix(CONTRACT_URL)]
                      for r in suspicious_rows],
    }
    with open(SITE_DIR / "maiores.json", "w", encoding="utf-8") as f:
        json.dump(maiores, f, ensure_ascii=False, separators=(",", ":"))

    # Contracts per city, biggest first. Columns kept short: the panel shows the description and links out.
    for uf in UFS:
        contracts = sorted(by_uf.get(uf, []), key=lambda r: (r["cod_ibge"], -r["ano"], -r["valor"], r["numero_controle_pncp"]))
        payload = {
            "cols": ["cod_ibge", "ano", "valor", "objeto", "fornecedor", "data", "link", "suspeito"],
            "rows": [[r["cod_ibge"], r["ano"], round(r["valor"], 2), r["objeto"][:220], r["fornecedor"],
                      r["data_assinatura"] or r["data_publicacao"], r["link"].removeprefix(CONTRACT_URL),
                      r["suspeito"]] for r in contracts],
        }
        with open(SITE_DIR / f"{uf}.json", "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    return resumo


def write_manifest(rows: list[dict], years: list[int], updated: str, warnings: list[str]) -> None:
    per_year = {}
    for y in years:
        ok = [r for r in rows if r["ano"] == y and not r["suspeito"]]
        per_year[str(y)] = {
            "contratos": len(ok),
            "valor": round(sum(r["valor"] for r in ok)),
            "municipios": len({r["cod_ibge"] for r in ok}),
            "suspeitos": sum(1 for r in rows if r["ano"] == y and r["suspeito"]),
        }
    manifest = {
        "atualizado_em": updated,
        "anos": per_year,
        "avisos": warnings,
        "arquivo": {
            "arquivo": "shows_contratos.csv",
            "titulo": "Shows contratados por prefeituras (PNCP)",
            "descricao": (
                "Cada contratação de artista sem licitação (Lei 14.133/2021, Art. 74, II) publicada por "
                "prefeituras no PNCP, com valor, fornecedor e link para o contrato. Atualizado toda semana. "
                "Contratos acima de R$ 3 milhões vêm marcados como suspeitos e ficam fora das somas do site: "
                "a maioria é erro de digitação evidente, mas alguns podem ser o custo de um festival inteiro."
            ),
            "linhas": len(rows),
            "colunas": len(COLUMNS),
            "bytes": CSV_PATH.stat().st_size,
            "dicionario": [
                {"coluna": "ano", "descricao": "ano do contrato no PNCP"},
                {"coluna": "uf, cod_ibge, municipio", "descricao": "município contratante (código IBGE de 7 dígitos)"},
                {"coluna": "orgao, orgao_cnpj", "descricao": "órgão que contratou (prefeitura, fundação, câmara)"},
                {"coluna": "valor", "descricao": "valor global do contrato, em reais"},
                {"coluna": "fornecedor", "descricao": "empresa ou pessoa contratada, pelo nome publicado no PNCP"},
                {"coluna": "objeto", "descricao": "descrição do contrato (costuma trazer o nome do artista e o evento)"},
                {"coluna": "data_assinatura, data_publicacao", "descricao": "datas de assinatura e de publicação no PNCP"},
                {"coluna": "numero_controle_pncp, link", "descricao": "identificador e endereço do contrato no PNCP"},
                {"coluna": "suspeito", "descricao": "1 se o valor passa de R$ 3 milhões (possível erro de digitação; fora das somas)"},
            ],
            "fontes": [
                {"nome": "PNCP, Portal Nacional de Contratações Públicas", "url": "https://pncp.gov.br/app/contratos"},
                {"nome": "Lei 14.133/2021, Art. 74, II",
                 "url": "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm"},
            ],
        },
    }
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)


# ---------------------------------------------------------------------------------------------------

def rebuild() -> None:
    """Site files from the existing CSV, keeping the date and warnings of the last collection."""
    rows = read_existing()
    if not rows:
        sys.exit(f"{CSV_PATH} não existe ou está vazio: rode a coleta primeiro.")
    previous = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
    updated = previous.get("atualizado_em") or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    years = sorted({r["ano"] for r in rows})
    write_csv(rows)  # rewrites the text fixes made on reading (fix_mojibake)
    write_site_data(rows, years, updated)
    write_manifest(rows, years, updated, previous.get("avisos", []))
    print(f"Arquivos do site refeitos a partir de {len(rows):,} contratos ({years[0]}–{years[-1]}).")


def main() -> None:
    today = date.today()
    parser = argparse.ArgumentParser(description="Coleta de shows contratados por prefeituras no PNCP")
    parser.add_argument("--anos", type=int, nargs="+", default=[today.year - 1, today.year],
                        help="anos a coletar (padrão: o atual e o anterior)")
    parser.add_argument("--force", action="store_true", help="grava mesmo se um ano encolher mais de 20%%")
    parser.add_argument("--teste", action="store_true", help="só faz uma consulta para ver se o PNCP responde")
    parser.add_argument("--so-gerar", action="store_true",
                        help="não coleta: refaz os arquivos do site a partir do CSV que já existe")
    args = parser.parse_args()
    if args.teste:
        smoke_test()
        return
    if args.so_gerar:
        rebuild()
        return

    existing = read_existing()
    kept = [r for r in existing if r["ano"] not in args.anos]
    collected: list[dict] = []
    warnings: list[str] = []

    progress = Progress(len(args.anos) * len(TERMS) * len(UFS))
    for year in sorted(args.anos):
        print(f"{year}: coletando…")
        rows, w = collect_year(year, progress)
        warnings += w
        before = sum(1 for r in existing if r["ano"] == year)
        if before and len(rows) < SHRINK_LIMIT * before and not args.force:
            sys.exit(f"{year}: vieram {len(rows):,} contratos, antes eram {before:,}. "
                     f"Nada foi gravado (use --force se a queda for real).")
        print(f"{year}: {len(rows):,} contratos (antes: {before:,})")
        collected += rows.values()

    rows = kept + collected
    years = sorted({r["ano"] for r in rows})
    updated = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    write_csv(rows)
    resumo = write_site_data(rows, years, updated)
    write_manifest(rows, years, updated, warnings)

    for w in warnings:
        print("AVISO:", w)
    for y, (n_sus) in zip(years, resumo["suspeitos"]):
        tot = sum(v[years.index(y)][1] for v in resumo["estados"].values())
        print(f"{y}: R$ {tot / 1e6:,.0f} mi em {sum(v[years.index(y)][0] for v in resumo['estados'].values()):,} "
              f"contratos; {n_sus} suspeitos fora da soma")


if __name__ == "__main__":
    main()
