# Projeto 3, frente marca: símbolo, logotipo, sigla, ícones e fontes — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a marca Agent Harness (direção Gabarito) gerada em Node a partir de SVG-fonte escritos à mão e de um atlas de glifos commitado, com os ícones de aplicação, os PNG e o ICO opcionais e as fontes Open Sans e Source Code Pro vendorizadas, tudo coberto por teste sem ferramenta de sistema.

**Architecture:** quatro peças. `geradores/marca.mjs` compõe todos os SVG de `dist/marca/` em funções puras, a partir de `marca/fonte/` (as partes do símbolo, o atlas `glifos.json` e `marca.json`) e dos valores dos tokens. `geradores/fontes.mjs` declara a lista das fontes (um lugar só) e gera o `dist/fontes.css`. Três ferramentas de sistema, opcionais, refazem o que o Node não faz: `vendorizar-fontes.mjs` (download num commit fixado, instância estática e subconjunto), `extrair-glifos.py` (o atlas, com fontTools) e `rasterizar.mjs` (PNG por rsvg-convert, ImageMagick ou navegador sem janela, e ICO montado em Node). As duas peças de gerador entram no registro de saídas (`geradores/lib/saidas.mjs`) só depois de a frente motor ser integrada em `p3`.

**Tech Stack:** Node 22+, ESM, sem dependências de npm, `node:test`; ferramentas de sistema só nos scripts opcionais (rsvg-convert 2.63, ImageMagick 7.1, Chromium 155, fontTools 4.62 com brotli, Python 3.12).

**Spec:** `docs/superpowers/specs/2026-11-27-identidade-design.md`, seção 5 e as linhas da frente marca em 10.1. Orquestração: `docs/superpowers/plans/2026-11-27-identidade-orquestracao.md`. Proposta do especialista: `~/.config/agent-harness/direcoes-marca-agent-harness.{md,html}` (direção 2).

## Global Constraints

- Node 22 ou mais novo, módulos ES, sem dependências de npm; testes primeiro; nenhum teste usa rede nem ferramenta de sistema (o teste que precisaria de uma pula, com diagnóstico).
- Este ramo (`p3-marca`) edita só:
  - `marca/**`;
  - `geradores/marca.mjs` e `geradores/fontes.mjs`, com uma linha cada em `saidas.mjs`, depois do motor;
  - `tokens/primitivos/tipografia.json`;
  - `ferramentas/rasterizar.mjs`, `ferramentas/vendorizar-fontes.mjs` e `ferramentas/extrair-glifos.py`;
  - `geradores/binarios.json` (só as entradas dos seus arquivos);
  - `dist/marca/` e `dist/fontes/`;
  - `teste/marca.test.mjs` e `teste/fontes.test.mjs`;
  - `docs/fontes.md`, `docs/marca.md` e `docs/trocar-a-identidade.md` (a parte de marca e fontes);
  - `docs/decisoes.md`, decisões 20 a 26.

  O `dist/` só sai do `npm run gerar`, nunca à mão.
- Antes de cada commit, nesta ordem: `npm test` verde; `git add`; `node ~/.config/agent-harness/varre-identidade.mjs` com código 0 (código 2: pare e avise o orquestrador).
- Cores só de tokens: nenhum hex escrito em `geradores/marca.mjs` (o teste confere o código-fonte). IDs internos de SVG prefixados `ah-`.
- Textos em português, para aprendizes, com a dor de cada peça escrita ao lado; mensagens de erro com o motivo e o próximo passo.
- Nada do repositório de origem: só o inventário (seções 3 e 4), como modelo de forma; nenhum número, nome ou valor de lá.
- Sem push e sem merge fora do ramo. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Decisões pendentes (para o orquestrador)

| # | Pergunta | Recomendo | Evidência |
|---|---|---|---|
| M1 | Onde mora a sigla `ah` (texto da sigla) e os parâmetros do logotipo | `marca/marca.json`: `{ "sigla": "ah", "logotipo": { "alturaDoSimbolo": 1.25, "espaco": 0.5, "espacamento": -0.01 } }`. O nome continua só em `identidade.config.json`. Trocar a marca: o nome lá, a sigla aqui; cada valor num lugar só | spec 5.4 (sigla, proporções do logotipo); o `identidade.config.json` é do orquestrador |
| M2 | Geometria dos ícones, que a spec não pina | `icone.svg`: `viewBox 0 0 32 32`, ladrilho de 32 com `rx 7` e o símbolo em `translate(6 6) scale(1.25)`. A peça vai de 7,25 a 24,75, e o canto mais distante fica a 12,37 do centro, dentro do círculo de 80 % (raio 12,8). `icone-maskable.svg`: a mesma posição sobre o ladrilho sangrado (sem `rx`). `favicon.svg`: a grade nativa, `viewBox 0 0 16 16`, ladrilho de 16 com `rx 3` e o símbolo branco nas coordenadas inteiras: nítido a 16 px | spec 5.2 ("dentro do círculo de 80 % do lado", "sem detalhe que suma a 16 px") |
| M3 | `icone-mono.svg` e `icone-180.png` | `icone-mono`: o ladrilho em `currentColor` com o símbolo vazado por máscara (`mask id="ah-icone-mono-vazado"`), que serve ao `purpose: monochrome`. `icone-180` (apple-touch) a partir do `icone-maskable.svg`, porque o iOS arredonda sozinho e cantos já arredondados ficariam duplos | spec 5.2 e 5.3 |
| M4 | Fontes de origem: o `google/fonts` só tem as variáveis `OpenSans[wdth,wght].ttf` e `SourceCodePro[wght].ttf` | instâncias estáticas com `fontTools.varLib.instancer` (`wdth=100`; `wght` 400, 600 e 700 na Open Sans, 400 e 600 na Source Code Pro), depois `pyftsubset` com a faixa latina. Commit fixado `5026800714d07231937d92eb4cceabf06e05d74e` (`main` de 27/11, conferido: os quatro arquivos respondem) | spec 5.3 (5 WOFF2, subconjunto latino) |
| M5 | Kerning do atlas | do GPOS `kern` (PairPos formatos 1 e 2), só os pares entre glifos do atlas, em unidades da fonte, sem zeros. Sem modelagem: ligaduras não entram, o que a palavra do logotipo não precisa | spec 5.1 ("o kerning por par") |
| M6 | Ordem com o motor | antes do registro de saídas, nada entra em `dist/marca/` nem em `dist/fontes/`: o teste "em dia" atual acusa subpasta. A vendorização roda agora numa pasta temporária, só para extrair o `glifos.json`. Depois do merge de `p3`, ela roda de novo em `dist/fontes/` (mesmas fontes de origem, mesmo atlas) | `teste/geradores.test.mjs:92` e `geradores/gerar.mjs:41-43` |

## Review Focus

1. **Nome da marca com caractere fora do atlas** (um "ß", um emoji, ou "Ä" no lugar de uma letra portuguesa): a composição recusa com o caractere, a posição e o próximo passo, em vez de sair um SVG com buraco. Teste na Task 3.
2. **Dois SVG da marca inline na mesma página:** nenhum `id` repetido entre arquivos sem o prefixo `ah-` e o nome do arquivo. Teste na Task 3.
3. **Ferramenta de sistema ausente:** cada script diz o que falta e como instalar (Arch, Debian/Ubuntu, macOS, Windows) e sai com 2, sem pilha do Node. Teste na Task 1 e na Task 4, com um `PATH` vazio.
4. **SVG mudado e PNG velho:** o `png.json` guarda o sha256 do SVG de origem, e o teste pula com "PNG desatualizado: rode `node ferramentas/rasterizar.mjs`". Teste na Task 5.
5. **Tema escuro:** cada `-negativo` usa as cores do tema escuro, e nenhum símbolo leva fundo próprio (o fundo é de quem o usa). Teste na Task 3, com os valores dos dois temas.

---

### Task 1: Fontes: a lista, o `fontes.css` e a vendorização

Nível: medio.

**Files:**
- Create: `geradores/fontes.mjs`, `ferramentas/vendorizar-fontes.mjs`
- Modify: `tokens/primitivos/tipografia.json` (`fonte.familia.mono` começa por `"Source Code Pro"`, com o `$description` dizendo origem e licença), `dist/identidade.*` regenerado por `npm run gerar`
- Test: `teste/fontes.test.mjs`

**Interfaces:**
- Produces, em `geradores/fontes.mjs`:
  - `FONTES`: lista de `{ familia, peso, arquivo, origem, eixos, licenca }`, as cinco fontes (Open Sans 400, 600 e 700; Source Code Pro 400 e 600). `arquivo` é `open-sans-700.woff2` e assim por diante; `origem` é o caminho em `google/fonts`; `eixos` são `{ wght, wdth? }`; `licenca` é `OFL-open-sans.txt` ou `OFL-source-code-pro.txt`;
  - `COMMIT_DAS_FONTES = '5026800714d07231937d92eb4cceabf06e05d74e'`;
  - `FAIXA_LATINA`: a faixa `unicode-range` latina, em texto;
  - `fontesCss(id) → string`: um `@font-face` por fonte, com `font-family` vindo de `fonte.familia.base`/`.mono` (o primeiro nome da pilha), `font-weight`, `font-style: normal`, `font-display: swap`, `src: url('./fontes/<arquivo>') format('woff2')` e o `unicode-range`. Recusa, com o motivo, quando a família de uma fonte da lista não é o primeiro nome de nenhuma das duas pilhas.
- Produces, em `ferramentas/vendorizar-fontes.mjs`: a CLI `node ferramentas/vendorizar-fontes.mjs [--saida <pasta>] [--cache <pasta>]`, com o padrão `dist/fontes` e `${XDG_CACHE_HOME:-~/.cache}/agent-harness-identidade/fontes`. Exportados para o teste: `urlDe(origem, commit)`, `faltando(path) → [{ ferramenta, instalar }]` e `comandos(fonte, entrada, saida) → [argv…]`.

- [ ] **Step 1: Testes que falham** (`teste/fontes.test.mjs`):
  - a lista: os cinco arquivos, os pesos dentro de `fonte.peso.*`, a licença de cada família e o commit fixado (40 hex);
  - `fontesCss` com a identidade do repositório: cinco blocos, o `src` relativo e a família igual ao primeiro nome da pilha; com uma pilha `mono` trocada, a recusa;
  - `urlDe` codifica os colchetes (`%5B`, `%5D`);
  - `comandos` monta o `python3 -m fontTools.varLib.instancer … wght=700 wdth=100` e o `pyftsubset … --flavor=woff2 --unicodes=<faixa> --layout-features=*`;
  - `faltando` com `PATH` vazio lista `python3` e `pyftsubset`, com o como instalar;
  - a CLI com `PATH` vazio sai com 2, sem `at ` na saída de erro.
- [ ] **Step 2: Rodar e ver falhar.** `node --test teste/fontes.test.mjs` → FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `geradores/fontes.mjs` e `ferramentas/vendorizar-fontes.mjs`. A CLI:
  - baixa com `fetch` para o cache;
  - confere o tamanho do arquivo baixado;
  - instancia e faz o subconjunto;
  - copia as licenças;
  - escreve `<saida>/LEIA-ME.md`, com o commit, a data, a tabela arquivo/família/peso/origem/tamanho e o motivo de a saída ficar fora da comparação de bytes.
- [ ] **Step 4: Mudar** `tipografia.json` e rodar `npm run gerar`.
- [ ] **Step 5: Rodar e ver passar**; `npm test` inteiro verde.
- [ ] **Step 6: Rodar a vendorização para uma pasta temporária** (`--saida <scratchpad>/fontes`), sem commitar a saída (M6), e conferir os cinco WOFF2 e as duas licenças.
- [ ] **Step 7: Commit** (`git add`, varredura, `feat(fontes): lista das fontes, fontes.css e vendorização num commit fixado`).

### Task 2: O atlas de glifos

Nível: medio.

**Files:**
- Create: `ferramentas/extrair-glifos.py`, `marca/fonte/glifos.json`
- Test: `teste/marca.test.mjs` (a parte do atlas)

**Interfaces:**
- Produces: `marca/fonte/glifos.json` com:

  ```json
  { "versao": 1, "origem": { "commit": "…", "arquivos": { "open-sans-700": "open-sans-700.woff2", "source-code-pro-600": "source-code-pro-600.woff2" } },
    "fontes": { "open-sans-700": { "unidades": 2048, "maiuscula": 1462, "minuscula": 1096, "ascendente": …, "descendente": …,
      "glifos": { "A": { "avanco": 1295, "caixa": [x0, y0, x1, y1], "d": "M…Z" } },
      "kerning": { "AV": -82 } }, "source-code-pro-600": { … } } }
  ```

  `d` em unidades da fonte, eixo y para cima, só com os comandos `M L H V Q C Z` absolutos (`SVGPathPen`), inteiros. Os caracteres: ASCII de U+0020 a U+007E e `áàâãéêíóôõúüçÁÀÂÃÉÊÍÓÔÕÚÜÇ`.
- `python3 ferramentas/extrair-glifos.py [--fontes <pasta>] [--saida marca/fonte/glifos.json]` lê as WOFF2 de `dist/fontes/`. Antes do motor, lê da pasta temporária da Task 1 (M6).

- [ ] **Step 1: Testes que falham** (em `teste/marca.test.mjs`):
  - o atlas existe e tem as duas fontes, com as métricas positivas;
  - todo caractere da lista está nas duas fontes;
  - todo `d` só usa os comandos permitidos;
  - o kerning é de inteiros, entre pares de caracteres do atlas;
  - o commit é o de `fontes.mjs`.

  Mais um teste que roda o script sobre as WOFF2 do cache quando `python3` e o fontTools existem; sem eles, pula com "sem python3 com fontTools: rode este teste numa máquina com a ferramenta".
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** o script: a métrica vem de `head` e `OS/2`, o contorno de `SVGPathPen` com arredondamento a inteiro, a caixa de `BoundsPen`, e o kerning do GPOS (M5). A saída tem as chaves ordenadas, para ser determinística. Rodá-lo e commitar o `glifos.json`.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** (`feat(marca): atlas de glifos da Open Sans Bold e da Source Code Pro Semibold`).

### Task 3: A composição da marca, em funções puras

Nível: alto. Coordenadas pinadas em teste.

**Files:**
- Create:
  - `marca/fonte/cantos.svg`, `marca/fonte/pessoa.svg`, `marca/fonte/agente.svg`, `marca/fonte/moldura.svg`, `marca/fonte/colchetes.svg`: um `<path d>` por arquivo, em `viewBox 0 0 16 16`, escritos à mão;
  - `marca/marca.json` (M1);
  - `geradores/marca.mjs`.
- Test: `teste/marca.test.mjs`

**Interfaces:**
- Produces, em `geradores/marca.mjs` (todas puras):
  - `lerPartes(pasta) → { cantos, pessoa, agente, moldura, colchetes }`: os `d` (o único I/O, isolado);
  - `transformarCaminho(d, { dx = 0, escala, x, y }) → string`: aplica `x' = x + (px + dx)·escala` e `y' = y − py·escala` aos comandos `M L H V Q C Z`, com duas casas e sem zeros à direita;
  - `palavra(texto, fonte, { tamanho, espacamento }) → { d, largura, caixa: [x0, y0, x1, y1] }`: avanço mais kerning mais espacamento·unidades, com a linha de base em y = 0. Caractere fora do atlas lança `Error` com o caractere, a posição e o próximo passo;
  - `simbolo({ estado, cores }) → svg`: os estados `livre`, `pessoa`, `agente` e `trava`. `cores` é `{ cor, agente, trava }` (valores de token) ou `'currentColor'`;
  - `sigla({ texto, fonte, cores }) → svg`;
  - `logotipo({ nome, fonte, cores, proporcoes }) → svg`;
  - `icone`, `iconeMaskable`, `iconeMono` e `favicon({ cores }) → svg` (M2, M3);
  - `saidasDaMarca(id, { partes, glifos, marca }) → { 'marca/simbolo.svg': …, … }`: os 21 arquivos da seção 5.2, com as cores lidas de `id.valores.claro`/`.escuro` (`simbolo.cor`, `simbolo.agente`, `simbolo.trava`, `texto.principal`, `cor.branco`);
  - `marca(id, contexto) → { … }`: o gerador do registro (contrato do motor: `{ nome: 'marca', gerar: marca }`). Lê `marca/fonte/` de `contexto.raiz` e chama `saidasDaMarca`.

  Em `geradores/fontes.mjs`, `fontes(id, contexto) → { 'fontes.css': fontesCss(id) }`, com a linha `{ nome: 'fontes', gerar: fontes }`.

**Construção pinada (testes):**
- `cantos` = `M1 1h5v2H3v3H1z M15 1v5h-2V3h-3V1z M1 15v-5h2v3h3v2z M15 15h-5v-2h3v-3h2z`;
- `pessoa` = `M5 5h6v6H5z`;
- `agente` = `M8 4l4 4-4 4-4-4z`;
- `moldura` = `M1 1h14v14H1z M3 3v10h10V3z` (`fill-rule="evenodd"`).

**Composição:**
- **Estados:** a tabela da seção 5.4. No `-negativo`, os valores de `escuro`; no `-mono`, `currentColor` em todas as partes.
- **Sigla:**
  - os colchetes vêm da moldura alongada: `M1 1h5v2H3v10h3v2H1z` à esquerda e o espelho em `L − 1` à direita;
  - "ah" na Source Code Pro Semibold, a 11 unidades, centrado no eixo horizontal, com a caixa dos glifos centrada em y = 8;
  - `L = 14 + ⌈largura⌉`, e o `viewBox` é `0 0 L 16`.
- **Logotipo:**
  - altura do símbolo = 1,25 × a altura das maiúsculas; espaço = meio símbolo; espacamento −0,01 em;
  - a palavra em `texto.principal`;
  - o `viewBox` vai do topo do símbolo (ou da maior caixa de glifo) até a descendente do "g", com as coordenadas arredondadas a 0,01.
- Todo SVG tem `role="img"`, `<title>` com o nome e IDs só com o prefixo `ah-<arquivo>-`.

- [ ] **Step 1: Testes que falham:**
  - `transformarCaminho` em casos de cada comando;
  - `palavra` com um atlas de teste de três glifos quadrados (avanço, kerning e espacamento calculados à mão), e o caractere ausente recusado com o "Faça";
  - os quatro estados com os `d` pinados e as cores do tema, nas versões mono e negativo;
  - a sigla com a largura e o `viewBox` pinados para o atlas de teste;
  - o logotipo: altura do símbolo = 1,25 × maiúscula, e espaço = meio símbolo;
  - a zona segura do maskable: o canto mais distante a, no máximo, 12,8 do centro;
  - o favicon: coordenadas inteiras;
  - `saidasDaMarca` devolve os 21 nomes, um `<svg` por arquivo, IDs únicos entre todos, todo `id` com `ah-` e nenhum hex que não venha dos valores passados;
  - o código-fonte de `geradores/marca.mjs` sem `#[0-9a-f]{3,8}`;
  - a palavra "Agent Harness" composta com o atlas real cabe no logotipo.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever** as partes, o `marca.json` e `geradores/marca.mjs`.
- [ ] **Step 4: Rodar e ver passar.** Escrever no scratchpad os SVG compostos e uma prancha HTML de conferência (símbolos de 16 a 128 px, logotipo e sigla, nos dois temas), para olhar.
- [ ] **Step 5: Commit** (`feat(marca): símbolo, sigla, logotipo e ícones compostos em Node`).

### Task 4: `rasterizar.mjs`: PNG e ICO

Nível: medio.

**Files:**
- Create: `ferramentas/rasterizar.mjs`
- Test: `teste/marca.test.mjs` (a parte do rasterizador)

**Interfaces:**
- Produces:
  - `PNGS`: a lista `[{ arquivo: 'icone-180.png', origem: 'icone-maskable.svg', lado: 180 }, …]` (180 do maskable, 192 e 512 do `icone`, `icone-maskable-512` do maskable) e `ICO = { arquivo: 'favicon.ico', origem: 'favicon.svg', lados: [16, 32, 48] }`;
  - `rasterizador(path) → { nome, argv(svg, png, lado) } | null`, na ordem `rsvg-convert`, `magick` e `chromium`/`google-chrome`/`chrome --headless`;
  - `dimensoesDoPng(buffer) → { largura, altura }`, que lê o IHDR e recusa o que não é PNG;
  - `montarIco([{ lado, png }]) → Buffer`: cabeçalho ICONDIR, uma entrada de 16 bytes por imagem e os PNG embutidos (formato aceito desde o Windows Vista);
  - `registroDosPng(svgs) → { 'marca/icone-192.png': { origem: 'marca/icone.svg', sha256: '<hex do SVG usado>' }, … }`, escrito em `dist/marca/png.json`, com os caminhos relativos a `dist/` (contrato do motor). O próprio `png.json` é uma entrada de `binarios.json`.
- CLI: `node ferramentas/rasterizar.mjs [--pasta dist/marca]`. Ela lê os SVG da pasta, gera os PNG e o ICO, confere as dimensões de cada PNG e grava o `png.json`. Sem rasterizador, sai com 2 e diz o que instalar.

- [ ] **Step 1: Testes que falham:**
  - `dimensoesDoPng` com um PNG mínimo montado no teste com `node:zlib`, e com um arquivo que não é PNG;
  - `montarIco` com três PNG: cabeçalho, contagem, deslocamentos e lados (256 vira 0);
  - `rasterizador` com uma pasta de `PATH` falsa (um arquivo executável vazio de cada nome), na ordem;
  - `registroDosPng`: sha256 do SVG e lado;
  - a CLI com `PATH` vazio sai com 2, com o "Faça" de instalação.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.** Rodar a CLI sobre os SVG do scratchpad da Task 3, para conferir que os PNG saem com o lado certo (sem commit).
- [ ] **Step 5: Commit** (`feat(marca): rasterizar PNG e montar o ICO em Node`).

### Task 5: No registro de saídas (depois do merge de `p3` com o motor)

Nível: medio. Começa quando o orquestrador avisar.

**Files:**
- Modify:
  - `geradores/lib/saidas.mjs`: uma linha para a marca e uma para as fontes, na forma que o motor definir;
  - `geradores/binarios.json`: as entradas dos WOFF2, das licenças, dos PNG e do ICO;
  - `dist/marca/` e `dist/fontes/`: `npm run gerar`, depois `vendorizar-fontes.mjs` e `rasterizar.mjs`, nessa ordem.
- Test: `teste/marca.test.mjs` e `teste/fontes.test.mjs` (a parte "em dia")

**Interfaces:**
- Consumes, contratos do motor (27/11):
  - `GERADORES` é uma lista de `{ nome, gerar(id, contexto) }`, e `contexto.raiz` é a raiz do repositório;
  - `geradores/binarios.json` é `{ "arquivos": { "<relativo a dist/>": { "ferramenta": "ferramentas/…", "png"?: { "origem", "largura", "altura" } } } }`;
  - os tokens `simbolo.*` (seção 4.1).

- [ ] **Step 1: Testes que falham:**
  - `dist/marca/` tem os 21 SVG iguais aos de `saidasDaMarca`, e `dist/fontes.css` é igual ao de `fontesCss`;
  - cada PNG e o ICO existem, com o lado de `binarios.json` (`png: { origem, largura, altura }`), e cada PNG está no `png.json`;
  - os WOFF2, as licenças e o `png.json` existem e estão em `binarios.json`, com `ferramenta` apontando para o script certo;
  - o aviso de PNG desatualizado é do conferidor do motor (sha256 do SVG gerado agora contra o do `png.json`). Aqui, um teste confere que o `png.json` commitado bate com os SVG atuais, e pula com "PNG desatualizado: rode `node ferramentas/rasterizar.mjs`" quando não bate.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Registrar e gerar.** Rodar a vendorização em `dist/fontes/` e conferir que o `glifos.json` extraído dela é igual ao commitado. Rodar o rasterizador.
- [ ] **Step 4: Rodar e ver passar;** `npm run gerar -- --conferir` com 0.
- [ ] **Step 5: Commit** (`feat(marca): marca e fontes no registro de saídas, PNG e ICO`).

### Task 6: Documentos e fechamento

Nível: medio.

**Files:**
- Create: `docs/marca.md`, com:
  - conceito e construção, com as coordenadas;
  - estados;
  - sigla e logotipo, com respiro (meio símbolo) e redução mínima (16 px o símbolo e o favicon; 24 px de altura o logotipo);
  - usos errados: o símbolo nunca leva círculo, nunca repete quadrados em grade e nunca aparece ao lado da assinatura do IFSul;
  - ícones e zona segura;
  - como trocar o nome, a sigla e as cores.
- Modify:
  - `docs/fontes.md`: a Source Code Pro (origem, licença, commit); as fontes embutidas e o fim de "o modelo não embute a fonte";
  - `docs/trocar-a-identidade.md`: os passos da marca e das fontes, dizendo o que pede só Node e o que pede ferramenta de sistema;
  - `docs/decisoes.md`, decisões 20 a 26:
    - 20: fonte embutida e marca própria, que substitui a 11;
    - 21: a palavra composta de um atlas;
    - 22: PNG e ICO opcionais, commitados com o `png.json`;
    - 23: a Source Code Pro;
    - 24: a geometria dos ícones e do favicon;
    - 25: o ICO montado em Node;
    - 26: fontes num commit fixado, com instâncias estáticas.
- Out of repo: a prancha PNG de conferência (símbolos e logotipo nos dois temas) em `<scratchpad>/conferencia-marca.png`, rasterizada pelo Chromium sem janela.

- [ ] **Step 1:** escrever os documentos.
- [ ] **Step 2:** `npm test`, `git add`, varredura, commit (`docs(marca): construção, fontes, troca da marca e decisões 20 a 26`).
- [ ] **Step 3:** registro em `~/projetos/agent-harness-p3/docs/superpowers/plans/2026-11-27-identidade-marca-registro.md` (sem commit) e relato ao orquestrador: ramo, commits, `npm test`, varredura, o caminho da prancha, as pendências e o texto proposto para o README e para a regra 6 do `AGENTS.md`.
