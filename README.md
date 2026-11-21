# pl-5870-filtro

Quais cidades brasileiras poderiam pagar show com dinheiro público se o **PL 5870/2026** (Kim Kataguiri, Missão-SP) virasse lei?

O projeto só libera show pago pela prefeitura se a cidade cumprir, ao mesmo tempo:

| Critério | Meta | Fonte usada |
|---|---|---|
| Coleta de esgoto | ≥ 90% da população | SINISA, ano-base 2024 (GTE0023 / DFE0001) |
| Água potável | ≥ 90% da população | SINISA, ano-base 2024 (GTA0019 / DFE0001) |
| Atenção Primária | ≥ 80% de cobertura | e-Gestor APS, competência 08/2026 |
| Ideb anos iniciais | ≥ 7,0 | INEP, Ideb 2025, rede pública |
| Favelas | < 5% da população | IBGE, Censo 2022 (Favelas e Comunidades Urbanas) |

## Resultado

- **90 de 5.571** municípios passam (1,5% da população).
- Nenhum no Norte, nenhum no Nordeste, nenhuma capital. 64 ficam no interior de SP.
- **Esgoto é o que mais derruba:** 5.097 municípios não chegam a 90%; 2.822 nem declaram rede pública de esgoto.

## Stack

Next.js 16 (App Router, TypeScript) com export estático, d3 + topojson-client para o mapa. Não há servidor nem banco: `next build` gera HTML/JS/JSON em `out/`, que pode ir para Vercel, Cloudflare Pages, GitHub Pages ou qualquer hospedagem estática.

```
app/
  layout.tsx            fontes e metadados globais
  page.tsx              monta a página; lê data/mun.json no build
  globals.css
components/
  Header, Scoreboard, CriteriaPanel, Editorial, Methodology   server components
  ViewContext.tsx       estado compartilhado (Municípios/Estados, cidade selecionada)
  Explorer.tsx          recebe os dados uma vez e alimenta mapa + lista
  CityList.tsx          lista: passam, por 1 critério, capitais, por estado
  map/MapPanel.tsx      mapa d3 (camadas, zoom, destaque)
  map/Legend.tsx, map/Tooltip.tsx, map/CitySearch.tsx
lib/
  municipality.ts       decodifica data/mun.json e aplica os critérios
  stats.ts              agregados (contagens, por UF, por região, capitais)
  colors.ts, constants.ts, format.ts, data.ts
data/
  mun.json              dados por município (gerado)
  municipios.csv        tabela completa (gerada)
  raw/                  fontes brutas (não versionado)
public/data/
  br_mun.topo.json      malha municipal simplificada (gerada)
scripts/
  build_data.py         cruza as fontes e gera data/mun.json e data/municipios.csv
  build_map.sh          baixa e simplifica a malha municipal
```

## Rodar

Requer Node 20.9+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # gera out/
npm start          # serve out/ localmente
```

Para publicar num sub-caminho (ex.: GitHub Pages em `/pl-5870-filtro`), defina `NEXT_PUBLIC_BASE_PATH=/pl-5870-filtro` antes do build.

## Regerar os dados

Baixe as fontes para `data/raw/`:

```bash
mkdir -p data/raw && cd data/raw
curl -L -o sinisa_snis.sqlite https://github.com/fredferramenta/saneamento-br-dados/releases/latest/download/sinisa_snis.sqlite   # ~1,2 GB
git clone --depth 1 https://github.com/fabiodiehl0402/e-gestor-aps
git clone --depth 1 https://github.com/henriquesakita/observatorio-educacao
curl -L -o dados_fcu.json https://raw.githubusercontent.com/marioumbelino/indicators_fcus_ibge/main/data/dados_fcu.json
cd ../..
pip install pandas
npm run data       # python scripts/build_data.py
npm run map        # só se quiser refazer o mapa (usa npx mapshaper)
```

Os critérios são testados sobre os valores arredondados a uma casa decimal, os mesmos que o site exibe, para que script e página sempre concordem.

## Limites e pendências

- **Favelas:** 657 municípios têm favela mapeada, mas o percentual por município não foi baixado. Ele foi conferido só nos 6 que passam nos outros quatro critérios: Foz do Iguaçu (8,0%, barrada) e Cascavel (2,1%). **Rio Verde, Apucarana, Cambé e Pato Branco** foram tratados como abaixo de 5% sem confirmação; conferir na tabela 9883 do SIDRA e ajustar `FAVELA_CONFERIDA` em `scripts/build_data.py`.
- **Esgoto:** município sem rede pública declarada ao SINISA conta como 0%.
- **Edição dos dados:** com o Ideb 2023 no lugar do 2025, sobram cerca de 62 cidades. O texto do PL ainda pode fixar fonte e ano de cada indicador.
- **Mapa:** a malha tem 5.564 polígonos; 7 municípios mais novos entram na contagem, mas não aparecem no desenho.

## Fontes

- PL 5870/2026: [Correio da Manhã](https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html)
- SINISA: [Ministério das Cidades](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa) · base em SQLite: [fredferramenta/saneamento-br-dados](https://github.com/fredferramenta/saneamento-br-dados)
- Atenção Primária: [Relatórios públicos da APS](https://relatorioaps.saude.gov.br/) · extração: [fabiodiehl0402/e-gestor-aps](https://github.com/fabiodiehl0402/e-gestor-aps)
- Ideb: [INEP](https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados) · tratado: [henriquesakita/observatorio-educacao](https://github.com/henriquesakita/observatorio-educacao)
- Favelas: [IBGE, Favelas e Comunidades Urbanas](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788) · lista nacional: [marioumbelino/indicators_fcus_ibge](https://github.com/marioumbelino/indicators_fcus_ibge)
- Malha municipal: [tbrugz/geodata-br](https://github.com/tbrugz/geodata-br)
