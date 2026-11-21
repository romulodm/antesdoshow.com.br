# responsabilidade-gerencial

Gestão municipal em dados. Quantas cidades brasileiras cumprem o básico em saneamento, saúde e educação, e o que já existe no país para premiar quem melhora.

O ponto de partida é o **PL 5870/2026** (Kim Kataguiri, Missão-SP), que só libera show pago pela prefeitura se a cidade cumprir, ao mesmo tempo:

| Critério | Meta do PL | Fonte usada |
|---|---|---|
| Coleta de esgoto | ≥ 90% da população | SINISA, ano-base 2024 (GTE0023 / DFE0001) |
| Água potável | ≥ 90% da população | SINISA, ano-base 2024 (GTA0019 / DFE0001) |
| Atenção Primária | ≥ 80% de cobertura | e-Gestor APS, competência 08/2026 |
| Ideb anos iniciais | ≥ 7,0 | INEP, Ideb 2025, rede pública |
| Favelas | < 5% da população | IBGE, Censo 2022 (Favelas e Comunidades Urbanas) |

## O que o site faz

- **Placar e mapa** dos 5.571 municípios pelos critérios do PL: só **90** passam (1,5% da população). Nenhum no Norte, nenhum no Nordeste, nenhuma capital.
- **Mapa navegável:** passar o mouse contorna o estado em branco; clicar abre o estado (os outros escurecem), mostra as maiores cidades no mapa e o painel do estado à direita, com as 3 maiores cidades. Dentro do estado, cada município tem hover e clique, que abre o painel da cidade. `Esc` volta um nível.
- **Critérios ajustáveis:** o botão "Mudar critérios", no topo, abre um modal em que cada meta tem um controle deslizante e pode ser desligada; o link "Voltar aos critérios do PL 5870/2026" restaura as metas do projeto. Placar, mapa, distribuição e listas se recalculam no navegador. O cenário vai para a URL (`?esg=60&off=ideb,fav`), então o link compartilha a simulação.
- **Texto e propostas:** o esgoto é o que mais derruba (5.097 cidades abaixo de 90%; 2.822 sem rede declarada). A seção "Responsabilidade gerencial" compara a lógica de proibição do PL com os mecanismos que premiam resultado (ICMS Educacional do Ceará, EC 108/2020, Fundeb VAAR, cofinanciamento da APS, Marco do Saneamento, painéis dos TCEs) e lista propostas.

## Stack

Next.js 16 (App Router, TypeScript) com export estático. O mapa é desenhado em canvas (duas camadas: preenchimento e contornos de hover/seleção), com projeção equiretangular, um `Path2D` por município e por estado, zoom animado e teste de clique por bounding box. Sem servidor nem banco: `next build` gera HTML/JS/JSON em `out/`, para Vercel, Cloudflare Pages, GitHub Pages ou qualquer hospedagem estática.

```
app/
  layout.tsx, page.tsx, globals.css
components/
  ScenarioContext.tsx   cenário (critérios), reavaliação dos municípios, sincronia com a URL
  ViewContext.tsx       Municípios/Estados e cidade selecionada
  Scoreboard.tsx        placar
  HeaderActions.tsx     botão "Mudar critérios" + link de volta ao PL
  CriteriaModal.tsx     modal de edição (usa CriteriaControls.tsx)
  CriteriaPanel.tsx     resumo do que derruba + distribuição (só leitura)
  StateFlag.tsx         bandeira redonda do estado
  Explorer.tsx          mapa + lista
  CityList.tsx          passam, por 1 critério, capitais, por estado
  DetailPanel.tsx       painel do estado (resumo, metas, 3 maiores cidades) e da cidade
  map/                  MapPanel (canvas), Legend, Tooltip (cidade e estado), CitySearch
  Editorial.tsx         texto principal (números do PL, calculados no build)
  Incentives.tsx        ferramentas de incentivo e propostas
  Methodology.tsx, Header.tsx, ShareButton.tsx, ViewToggle.tsx
lib/
  criteria.ts           metas do PL, faixas dos controles, ida e volta da URL
  mapGeo.ts             geometria do mapa em canvas (Path2D, bounding boxes, enquadramento)
  municipality.ts       decodifica data/mun.json e testa cada cidade contra um cenário
  stats.ts              agregados
  colors.ts, constants.ts, format.ts, data.ts
data/
  mun.json              indicadores por município (gerado)
  municipios.csv        tabela completa (gerada)
  raw/                  fontes brutas (não versionado)
public/data/
  br_mun.topo.json      malha municipal do IBGE (gerada)
public/flags/
  {UF}.svg              bandeiras dos estados (CC0)
scripts/
  build_data.py         cruza as fontes e gera data/mun.json e data/municipios.csv
  build_map.sh          baixa a malha municipal do IBGE e gera o TopoJSON
```

## Rodar

Requer Node 20.9+.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # gera out/
npm start          # serve out/ localmente
```

Para publicar num sub-caminho (ex.: GitHub Pages em `/responsabilidade-gerencial`), defina `NEXT_PUBLIC_BASE_PATH=/responsabilidade-gerencial` antes do build.

## Regerar os dados

```bash
mkdir -p data/raw && cd data/raw
curl -L -o sinisa_snis.sqlite https://github.com/fredferramenta/saneamento-br-dados/releases/latest/download/sinisa_snis.sqlite   # ~1,2 GB
git clone --depth 1 https://github.com/fabiodiehl0402/e-gestor-aps
git clone --depth 1 https://github.com/henriquesakita/observatorio-educacao
curl -L -o dados_fcu.json https://raw.githubusercontent.com/marioumbelino/indicators_fcus_ibge/main/data/dados_fcu.json
cd ../..
pip install pandas
npm run data       # python scripts/build_data.py
npm run map        # baixa a malha do IBGE e gera public/data/br_mun.topo.json
```

Os valores são arredondados a uma casa decimal antes de testar os critérios, para que script e site sempre concordem.

## Limites e pendências

- **Favelas:** 657 municípios têm favela mapeada, mas o percentual por município não foi baixado. Pelos critérios do PL, ele foi conferido nos 6 que passam nos outros quatro: Foz do Iguaçu (8,0%, barrada) e Cascavel (2,1%); Rio Verde, Apucarana, Cambé e Pato Branco foram tratados como abaixo de 5% sem confirmação (ajustar `FAVELA_CONFERIDA` em `scripts/build_data.py`). Em cenários personalizados, cidades com favela não conferida contam como aprovadas e aparecem como "a conferir". Baixar a tabela 9883 do SIDRA resolve isso de vez.
- **Esgoto:** município sem rede pública declarada ao SINISA conta como 0%.
- **Edição dos dados:** com o Ideb 2023 no lugar do 2025, sobram cerca de 62 cidades.
- **Propostas:** a seção de propostas é opinião deste site, apoiada nos dados e nas fontes citadas.

## Fontes

- PL 5870/2026: [Correio da Manhã](https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html)
- SINISA: [Ministério das Cidades](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa) · base em SQLite: [fredferramenta/saneamento-br-dados](https://github.com/fredferramenta/saneamento-br-dados)
- Atenção Primária: [Relatórios públicos da APS](https://relatorioaps.saude.gov.br/) · extração: [fabiodiehl0402/e-gestor-aps](https://github.com/fabiodiehl0402/e-gestor-aps)
- Ideb: [INEP](https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados) · tratado: [henriquesakita/observatorio-educacao](https://github.com/henriquesakita/observatorio-educacao)
- Favelas: [IBGE, Favelas e Comunidades Urbanas](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788) · lista nacional: [marioumbelino/indicators_fcus_ibge](https://github.com/marioumbelino/indicators_fcus_ibge)
- Malha municipal: [IBGE, API de malhas](https://servicodados.ibge.gov.br/api/docs/malhas?versao=4)
- Bandeiras: [pierrelapalu/icones-bandeiras-br-uf](https://github.com/pierrelapalu/icones-bandeiras-br-uf), estilo circular, CC0 1.0
- Incentivos: [Lei CE 14.023/2007](https://www.ipece.ce.gov.br/wp-content/uploads/sites/45/2016/06/LeiN14023_17_12_2007.pdf) · [EC 108/2020](https://www.planalto.gov.br/ccivil_03/constituicao/Emendas/Emc/emc108.htm) · [VAAR 2026](https://diariodonordeste.verdesmares.com.br/ceara/cidades-do-ce-tem-3-maior-repasse-do-brasil-por-reduzirem-desigualdades-nas-escolas-1.3765149) · [Portaria GM/MS 3.493/2024](https://www.conass.org.br/?p=42592) · [Marco do Saneamento: contratos irregulares](https://agenciainfra.com/blog/?p=26405) · [TCE-PE: alerta de 3% da RCL](https://tcepe.tc.br/internet/docs/colunas/8199/colunatcediario170526.pdf) · [TCE-PR: shows](https://diariodopara.com.br/noticias/brasil/prefeituras-gastam-quase-r-12-bilhao-em-shows-veja-os-artistas-que-mais-receberam/) · [TCE-PB: festas](https://auniao.pb.gov.br/noticias/caderno_politicas/municipios-gastam-r-700-milhoes)
