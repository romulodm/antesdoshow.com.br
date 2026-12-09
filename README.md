Gestão municipal em dados. Quantas cidades brasileiras cumprem o básico em saneamento, saúde e educação, e o que já existe no país para premiar quem melhora.

O ponto de partida é o **PL 5870/2026** (Kim Kataguiri, Missão-SP), que só libera show pago pela prefeitura se a cidade cumprir, ao mesmo tempo:

| Critério           | Meta do PL         | Fonte usada                                                          |
| ------------------ | ------------------ | -------------------------------------------------------------------- |
| Coleta de esgoto   | ≥ 90% da população | SINISA 2024 (GTE0023 / DFE0001); lacunas com SINISA 2023 e SNIS 2022 |
| Água potável       | ≥ 90% da população | SINISA 2024 (GTA0019 / DFE0001); lacunas com SINISA 2023 e SNIS 2022 |
| Atenção Primária   | ≥ 80% de cobertura | e-Gestor APS, competência 08/2026                                    |
| Ideb anos iniciais | ≥ 7,0              | INEP, Ideb 2025, rede pública                                        |
| Favelas            | < 5% da população  | IBGE, Censo 2022, SIDRA tabela 9884 (`data/fcu_pop_2022.json`)       |

## O que o site faz

- **Placar e mapa** dos 5.571 municípios pelos critérios do PL: só **94** passam (1,5% da população). Nenhum no Norte, nenhum no Nordeste, nenhuma capital.
- **Mapa navegável:** passar o mouse contorna o estado em branco; clicar abre o estado (os outros escurecem), mostra as maiores cidades no mapa e o painel do estado à direita, com as 3 maiores cidades. Dentro do estado, cada município tem hover e clique, que abre o painel da cidade. `Esc` volta um nível.
- **Critérios ajustáveis:** o botão "Mudar critérios", no topo, abre um modal em que cada meta tem um controle deslizante e pode ser desligada; o link "Voltar aos critérios do PL 5870/2026" restaura as metas do projeto. Placar, mapa, distribuição e listas se recalculam no navegador. O cenário vai para a URL (`?esg=60&off=ideb,fav`), então o link compartilha a simulação.
- **Texto e propostas:** o esgoto é o que mais derruba (5.058 cidades abaixo de 90%; 2.567 sem dado de rede de esgoto em nenhuma edição recente). A página Discussão traz os argumentos a favor e contra o projeto, outras propostas em debate, cada uma com o principal ponto contra, e os mecanismos que já premiam resultado no Brasil (ICMS Educacional do Ceará, EC 108/2020, Fundeb VAAR, cofinanciamento da APS, Marco do Saneamento, painéis dos TCEs).

## O Brasil no mundo

A seção compara o Brasil com outros países em indicadores internacionais, num mapa-múndi com a média dos quatro ou um por vez. O mapa tem zoom (roda do mouse, botões ou clique num país) e cada país aparece com a bandeira:

| Indicador | Medida                                                        | Fonte                                        |
| --------- | ------------------------------------------------------------- | -------------------------------------------- |
| Esgoto    | população com saneamento gerido com segurança                 | OMS/Unicef (JMP), 2024                       |
| Água      | população com água potável gerida com segurança               | OMS/Unicef (JMP), 2024                       |
| Educação  | nota harmonizada de testes internacionais (300 a 625)         | Banco Mundial, Índice de Capital Humano 2020 |
| Saúde     | índice de cobertura de serviços essenciais de saúde (0 a 100) | OMS, 2023                                    |

Para a média, cada indicador vai para uma escala de 0 a 100 (na educação, 300 pontos = 0 e 625 = 100), e só entram países com pelo menos 3 dos 4. Os dados brutos ficam em `data/world/` (baixados das APIs do Banco Mundial e da OMS) e `npm run world` gera `data/world.json`, `public/data/world.topo.json` e as bandeiras em `public/flags/world/` (circle-flags, MIT).

## Stack

Next.js 16 (App Router, TypeScript) com export estático e Tailwind CSS 4. O mapa é desenhado em canvas (duas camadas: preenchimento e contornos de hover/seleção), com projeção equiretangular, um `Path2D` por município e por estado, zoom animado e teste de clique por bounding box. Sem servidor nem banco: `next build` gera HTML/JS/JSON em `out/`, para Vercel, Cloudflare Pages, GitHub Pages ou qualquer hospedagem estática. Visitas contadas pelo Vercel Analytics.

### Estilos

- Os tokens de cor, fonte e breakpoints ficam no bloco `@theme` de `app/globals.css` e viram utilitários do Tailwind (`bg-panel`, `text-yes`, `font-display`, `xl:`...).
- As cores do mapa (verde-folha para quem passa, escala de grafite quente para quem é barrado) ficam em `lib/colors.ts`, porque o canvas não lê CSS. As duas listas precisam andar juntas.
- `components/ui.tsx` reúne as peças repetidas (card, pílula, grupo de botões, chip, barra), e `cn()` (`lib/cn.ts`) junta classes resolvendo conflitos do Tailwind.
- O pouco de CSS escrito à mão em `globals.css` é o que utilitário não resolve bem: o controle deslizante, o contorno escuro dos rótulos do mapa e a numeração das propostas.
- `npm run format` formata o código com Prettier e ordena as classes do Tailwind.

```
app/
  layout.tsx, page.tsx, globals.css
components/
  ui.tsx                peças visuais compartilhadas
  ScenarioContext.tsx   cenário (critérios), reavaliação dos municípios, sincronia com a URL
  ViewContext.tsx       Municípios/Estados e estado/cidade aberto no mapa
  Header.tsx, HeaderActions.tsx, ShareButton.tsx
  Scoreboard.tsx        placar
  CriteriaPanel.tsx     o que derruba + distribuição (só leitura)
  CriteriaModal.tsx     modal "Mudar critérios" (usa CriteriaControls.tsx)
  Explorer.tsx          mapa + painel da direita
  CityList.tsx          passam, por 1 critério, capitais, por estado
  DetailPanel.tsx       escolhe entre detail/StatePanel e detail/CityPanel
  detail/               painéis do estado e da cidade, e o que eles compartilham
  map/                  MapPanel (canvas e interação), MapLabels, Legend, Tooltip, CitySearch
  world/                seção "O Brasil no mundo": mapa-múndi (SVG), posição do Brasil e comparação
  Editorial.tsx         texto principal (números do PL, calculados no build)
  Manifesto.tsx         caminhos em debate, cada um com o ponto contra (usa Incentives.tsx)
  Incentives.tsx        mecanismos que já premiam resultado no Brasil
  Methodology.tsx, Footer.tsx, StateFlag.tsx, ViewToggle.tsx
lib/
  criteria.ts           metas do PL, faixas dos controles, ida e volta da URL
  municipality.ts       decodifica data/mun.json e testa cada cidade contra um cenário
  stats.ts              agregados e médias ponderadas
  colors.ts             paleta do mapa e cor de cada município por camada
  mapGeo.ts             geometria do mapa (Path2D, bounding boxes, teste de clique, enquadramento)
  mapDraw.ts            desenho das camadas do canvas e posicionamento dos rótulos
  constants.ts, format.ts, data.ts, cn.ts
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
npm run data       # python scripts/build_data.py (usa também data/fcu_pop_2022.json, já versionado)
npm run map        # baixa a malha do IBGE e gera public/data/br_mun.topo.json
```

Os valores são arredondados a uma casa decimal antes de testar os critérios, para que script e site sempre concordem.

## Limites e pendências

- **Favelas:** percentual oficial de todos os municípios, pela tabela 9884 do SIDRA (população em favelas e comunidades urbanas ÷ população do Censo 2022). 313 municípios passam de 5%.
- **Saneamento:** usa o SINISA 2024; quem não informou usa o SINISA 2023 e depois o SNIS 2022 (a coluna `esg_ano`/`agua_ano` do CSV diz qual). Município sem dado em nenhuma edição conta como 0%: pode ter rede e não ter informado, mas não comprova a meta.
- **Edição dos dados:** com o Ideb 2023 no lugar do 2025, sobram 64 cidades.
- **Neutralidade:** o site não toma posição sobre o projeto. A Discussão lista os argumentos dos dois lados e as propostas em debate sem recomendar nenhuma.

## Fontes

- PL 5870/2026: [Correio da Manhã](https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html)
- SINISA: [Ministério das Cidades](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa) · base em SQLite: [fredferramenta/saneamento-br-dados](https://github.com/fredferramenta/saneamento-br-dados)
- Atenção Primária: [Relatórios públicos da APS](https://relatorioaps.saude.gov.br/) · extração: [fabiodiehl0402/e-gestor-aps](https://github.com/fabiodiehl0402/e-gestor-aps)
- Ideb: [INEP](https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados) · tratado: [henriquesakita/observatorio-educacao](https://github.com/henriquesakita/observatorio-educacao)
- Favelas: [IBGE, Favelas e Comunidades Urbanas](https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788) · lista nacional: [marioumbelino/indicators_fcus_ibge](https://github.com/marioumbelino/indicators_fcus_ibge)
- Malha municipal: [IBGE, API de malhas](https://servicodados.ibge.gov.br/api/docs/malhas?versao=4)
- Bandeiras: [pierrelapalu/icones-bandeiras-br-uf](https://github.com/pierrelapalu/icones-bandeiras-br-uf), estilo circular, CC0 1.0
- Incentivos: [Lei CE 14.023/2007](https://www.ipece.ce.gov.br/wp-content/uploads/sites/45/2016/06/LeiN14023_17_12_2007.pdf) · [EC 108/2020](https://www.planalto.gov.br/ccivil_03/constituicao/Emendas/Emc/emc108.htm) · [VAAR 2026](https://diariodonordeste.verdesmares.com.br/ceara/cidades-do-ce-tem-3-maior-repasse-do-brasil-por-reduzirem-desigualdades-nas-escolas-1.3765149) · [Portaria GM/MS 3.493/2024](https://www.conass.org.br/?p=42592) · [Marco do Saneamento: contratos irregulares](https://agenciainfra.com/blog/?p=26405) · [TCE-PE: alerta de 3% da RCL](https://tcepe.tc.br/internet/docs/colunas/8199/colunatcediario170526.pdf) · [TCE-PR: shows](https://diariodopara.com.br/noticias/brasil/prefeituras-gastam-quase-r-12-bilhao-em-shows-veja-os-artistas-que-mais-receberam/) · [TCE-PB: festas](https://auniao.pb.gov.br/noticias/caderno_politicas/municipios-gastam-r-700-milhoes)

## Licença

- **Código:** [MIT](LICENSE).
- **Dados gerados por este projeto** (`data/`, `public/data/`, `public/arquivos/`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt_BR). Pode usar, inclusive comercialmente, citando este projeto e as fontes originais acima.
- **Dados de origem:** continuam sob os termos de quem os publica (IBGE, Ministério das Cidades, Ministério da Saúde, INEP, PNCP, OMS, Banco Mundial). As bandeiras dos estados são CC0 1.0 e as dos países ([circle-flags](https://github.com/HatScripts/circle-flags)) são MIT.
- **Dados pessoais:** o PNCP publica o CPF de quem é contratado como pessoa física. Este projeto não guarda nem republica CPF, RG ou telefone: a coluna de CPF/CNPJ do fornecedor foi retirada, e números desse tipo no nome do fornecedor ou na descrição do contrato aparecem como `[omitido]`.
