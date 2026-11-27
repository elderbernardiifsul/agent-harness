# Projeto 3, frente motor: registro de saídas, tokens novos, escalas, cliente, conferidor de cores e contrato

> **Para agentes que executam:** skill obrigatória: superpowers:subagent-driven-development (recomendada) ou superpowers:executing-plans, tarefa por tarefa. Os passos usam caixas (`- [ ]`).

**Objetivo:** o gerador do repositório de identidade passa a ter registro de saídas (subpastas, binários de ferramenta de sistema, testes que contam pelo registro, release em zip), ganha os tokens da seção 4.1, executa as escalas, deriva o cliente, confere cor escrita à mão na aplicação e mede a superfície de contrato que cresceu.

**Arquitetura:** `geradores/lib/saidas.mjs` passa a ser a única lista do que vai para `dist/`: cada gerador é uma linha que devolve `{ caminho relativo a dist/: conteúdo }`. `geradores/binarios.json` lista os arquivos de `dist/` feitos por ferramenta de sistema, que o `--conferir` e os testes aceitam sem comparar bytes. O resto continua como no modelo: funções puras sobre o resultado de `carregar()`, e o CLI só lê e escreve disco.

**Tecnologia:** Node 22 ou mais novo, módulos ES, sem dependências de npm, `node:test`.

**Desenho:** `~/projetos/agent-harness-p3/docs/superpowers/specs/2026-11-27-identidade-design.md`, seções 4, 7, 8.1, 8.2 e 10.1. Orquestração: `…/plans/2026-11-27-identidade-orquestracao.md`. Inventário da origem: seções 2, 5, 8 e 10 (o repositório de origem não é aberto).

**Worktree:** `~/projetos/agent-harness-identidade-motor`, ramo `p3-motor`, a partir de `p3` (`3d52529`).

**Registro da execução:** `~/projetos/agent-harness-p3/docs/superpowers/plans/2026-11-27-identidade-motor-registro.md` (escrito, não commitado nesse worktree).

## Restrições globais

- Node 22 ou mais novo, ESM `.mjs`, sem dependências de npm; testes primeiro (ver falhar antes de consertar); nenhum teste usa rede nem ferramenta de sistema.
- Antes de cada commit, nesta ordem: `npm test` verde; `git add` dos arquivos; `node ~/.config/agent-harness/varre-identidade.mjs` com código 0 (código 2: parar e avisar o orquestrador).
- Só os arquivos da linha `p3-motor` da tabela "Quem toca o quê". Em `docs/decisoes.md`, só as decisões 13 a 19. O `README.md` e o `AGENTS.md` são do orquestrador: o texto vai no relatório.
- Textos em português, para aprendizes, com a dor ao lado; exemplos com nomes inventados (a loja, Ana Souza). Nada do repositório de origem (nome, cor, fonte, conceito, valor).
- Mensagens de erro dizem o motivo e o próximo passo.
- Os testes que valem para qualquer identidade continuam sem valores fixos do exemplo (eles têm de seguir verdes depois da troca da marca).
- Sem push, sem merge. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Decisões de forma (as que o desenho deixa com quem constrói)

- **Registro.** `saidas.mjs` exporta `GERADORES`, uma lista de `{ nome, gerar(id, contexto) }`, e `gerarTudo(id, contexto = { raiz })`. `gerarTudo` junta as saídas e recusa dois geradores no mesmo caminho (`<caminho>: gerado por tokens e por marca`). Caminho de saída: relativo, com `/`, sem `..`, sem começar por `/`. `geradores/lib/gerar.mjs` mantém `css`, `json`, `modulo`, `dados` e passa a exportar o gerador `tokens(id)`; continua reexportando `gerarTudo` (os testes e o `mudanca.mjs` o importam de lá).
- **Binários.** `geradores/binarios.json`:
  ```json
  { "$description": "…", "arquivos": {
      "marca/icone-192.png": { "ferramenta": "ferramentas/rasterizar.mjs", "png": { "origem": "marca/icone.svg", "largura": 192, "altura": 192 } },
      "fontes/open-sans-400.woff2": { "ferramenta": "ferramentas/vendorizar-fontes.mjs" } } }
  ```
  Nasce com `"arquivos": {}`; a frente marca acrescenta as entradas dela. Para cada entrada: o arquivo precisa existir em `dist/`; com `png`, as dimensões lidas do cabeçalho IHDR têm de ser as declaradas, e o sha256 do SVG de origem (o conteúdo gerado, `dist/<origem>`) tem de ser o gravado em `dist/marca/png.json` (`{ "<caminho do png>": { "origem": "<svg>", "sha256": "<hex>" } }`, escrito pela ferramenta de rasterizar; o próprio `png.json` é uma entrada de `binarios.json`). SVG mudou e PNG não: **desatualizado**, não erro.
- **`--conferir`.** Compara recursivamente: falta, diferente, sobra (`não é gerado nem binário registrado (apague)`), binário faltando ou com dimensão errada (erro, saída 1); PNG desatualizado (aviso `PNG desatualizado: rode node ferramentas/rasterizar.mjs`, saída 0). `--estrito` (só a release) faz o desatualizado sair com 1. A lógica fica numa função pura, `conferirDist(arquivosNoDisco, esperados, binarios)`, para o CLI e o teste usarem a mesma.
- **Release.** O job da tag roda `node geradores/gerar.mjs --conferir --estrito`, `npm run livro --if-present` e monta `identidade-<tag>.zip` com o `dist/` inteiro e, se existir, `livro/dist/livro.html` (o script `livro` é da frente livro; enquanto não existe, o zip sai só com o `dist/`). A release anexa só o zip (o `dist/*` solto deixa de funcionar com subpastas).
- **Tokens 4.1, alvos de alias**, conferidos com o `contraste` do repositório:

  | Token | Claro | Escuro | Pares (mínimo) |
  |---|---|---|---|
  | `interacao.hover` / `.pressionado` / `.esqueleto` | `cinza.100` / `cinza.200` / `cinza.200` | `cinza.800` / `cinza.700` / `cinza.800` | `texto.principal` sobre hover 14,85 / 12,80 e pressionado 12,88 / 9,21 (4,5) |
  | `acao.destrutiva.fundo` / `.fundo-hover` / `.texto` | `vermelho.500` / `vermelho.600` / `branco` | `vermelho.300` / `vermelho.200` / `cinza.950` | texto sobre fundo 5,59 / 7,01 e sobre hover 7,54 / 10,28 (4,5) |
  | `agente.fundo` / `.texto` / `.borda` | `azul.50` / `azul.700` / `azul.300` | `azul.900` / `azul.100` / `azul.700` | texto sobre fundo 8,39 / 13,16 (4,5); a borda é decorativa, como `estado.*.borda` |
  | `simbolo.cor` / `.agente` / `.trava` | `verde.700` / `azul.500` / `vermelho.500` | `verde.400` / `azul.300` / `vermelho.300` | cada um sobre `fundo.base`, `.elevado` e `.sutil` (3): os valores da seção 5.4 |
- **`duration`.** Em `tokens.mjs`, `TIPOS` ganha `duration`: `{ value: número finito ≥ 0, unit: "ms" | "s" }`, mensagem `duração inválida (use { "value": 120, "unit": "ms" } ou "s")`. Em `formato.mjs`, sai `120ms`. Alias de `duration` segue a regra de tipo dos outros.
- **Decisões** (`docs/decisoes.md`): 13 registro de saídas e binários (substitui parte da 1, com data); 14 o tipo `duration` (acrescenta à 2); 15 release em zip e o `--estrito`; 16 a mistura em `$extensions` (substitui a 6); 17 o contrato de cliente; 18 o conferidor de cores; 19 a superfície de contrato.

## Foco da revisão

1. Gerador novo que escreve um caminho com `..` ou absoluto: recusado em `gerarTudo`, antes de escrever. Teste na Tarefa 1.
2. Sobra dentro de subpasta (`dist/marca/velho.svg`) e pasta vazia em `dist/`: o `--conferir` acusa a sobra; a escrita não apaga nada. Teste na Tarefa 1.
3. PNG com cabeçalho quebrado ou arquivo que não é PNG listado como PNG: erro com o arquivo, não exceção. Teste na Tarefa 1.
4. Contraste que falha num par de objeto gráfico (3:1): a sugestão de tom procura na mesma família e respeita o mínimo do par. Teste na Tarefa 5.
5. Cliente com cor que não fecha com mistura nenhuma: para e diz o par e as razões, sem escrever nada. Teste na Tarefa 6.

---

# Parte 1 (seção 4.4 e tokens da 4.1): o ponto de integração da frente marca

### Tarefa 1: registro de saídas, binários e `--conferir` recursivo

**Nível: alto** (toda frente passa a depender desta forma)

**Arquivos:**
- Criar: `geradores/lib/saidas.mjs`, `geradores/binarios.json`, `teste/saidas.test.mjs`
- Modificar: `geradores/lib/gerar.mjs`, `geradores/gerar.mjs`, `teste/geradores.test.mjs`

**Interfaces:**
- Produz: `GERADORES`; `gerarTudo(id, contexto?) -> { caminho: texto | Buffer }`; `lerBinarios(raiz) -> { arquivos }`; `dimensoesPng(buffer) -> { largura, altura } | null`; `conferirDist({ noDisco: Map caminho → Buffer, esperados, binarios }) -> { problemas: [texto], desatualizados: [texto] }`; `listarArquivos(pasta) -> [caminho com /]`.

- [ ] **Passo 1: testes que falham** (`teste/saidas.test.mjs`, em memória e em pasta temporária):
  - `gerarTudo` junta dois geradores falsos e recusa o mesmo caminho em dois (mensagem com os dois nomes) e caminho com `..`, absoluto ou com `\`.
  - `conferirDist`: em dia (sem problema); `marca/a.svg: falta`; `marca/a.svg: diferente do que os tokens geram`; `marca/velho.svg: não é gerado nem binário registrado (apague)`; binário registrado faltando; PNG com 191 × 192 no lugar de 192 × 192; arquivo `.png` que não é PNG (`não é um PNG legível`); PNG com o sha256 do SVG diferente do `png.json` → só em `desatualizados`, com `rode node ferramentas/rasterizar.mjs`.
  - `dimensoesPng` de um PNG mínimo montado no teste (assinatura + IHDR) e de um buffer qualquer (`null`).
  - CLI (em `geradores.test.mjs`, com o registro real): `--saida <tmp>` escreve cada caminho do registro, criando as subpastas; `--conferir` acusa `sub/sobra.txt`; `--conferir --estrito` sai com 1 quando há PNG desatualizado, numa pasta temporária com um `binarios.json` de teste passado por `--binarios <arquivo>` (opção de teste, documentada como tal no `--help`).
  - `geradores.test.mjs`: "gera os quatro arquivos" passa a "gera o que o registro diz"; "dist/ em dia" lista `dist/` recursivamente e compara com o registro mais os binários; desatualizado marca o teste como pulado com o diagnóstico (`t.skip`).
- [ ] **Passo 2:** os testes falham (módulo ausente; o teste em dia ainda lista só o primeiro nível).
- [ ] **Passo 3:** implementar. A escrita cria a pasta de cada arquivo e nunca apaga; o `--conferir` usa `conferirDist`. Cabeçalho de `saidas.mjs` com a dor: "toda peça nova (marca, fontes, clientes) entra aqui com uma linha, e o teste e o `--conferir` passam a vê-la sem mudar".
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit `gerar: registro de saídas, binários de ferramenta e conferência recursiva`.

### Tarefa 2: testes que contam pelo registro, release em zip e `.gitattributes`

**Nível: medio**

**Arquivos:**
- Modificar: `teste/instalar.test.mjs`, `teste/ci.test.mjs`, `.github/workflows/ci.yml`, `.gitattributes`

- [ ] **Passo 1: testes que falham:**
  - `instalar.test.mjs`: a trava lista exatamente os arquivos do `dist/` da tag (pelo registro e pelos binários do modelo de teste), em vez dos quatro nomes; e um arquivo em subpasta de `dist/` no modelo de teste é instalado em `identidade/<sub>/` e conferido pelo `--conferir` (o instalador já lê `dist/` recursivamente; o teste prova).
  - `ci.test.mjs`: a release roda `node geradores/gerar.mjs --conferir --estrito`, `npm run livro --if-present`, monta `identidade-$GITHUB_REF_NAME.zip` com `dist/` e o `livro.html` quando existir, e anexa o zip (`gh release create "$GITHUB_REF_NAME" "identidade-$GITHUB_REF_NAME.zip"`).
  - `.gitattributes`: `*.png binary`, `*.ico binary`, `*.woff2 binary`, conferido num teste (`ci.test.mjs`, que já lê arquivos de configuração do repositório).
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** implementar. O zip é montado numa pasta temporária (`dist/` copiado e o `livro.html` ao lado), para o caminho dentro do zip não depender de onde o livro é gerado.
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit `CI: release com o zip do dist/ e do livro; testes contam pelo registro`.

### Tarefa 3: tokens da seção 4.1 e o tipo `duration`

**Nível: medio**

**Arquivos:**
- Criar: `tokens/primitivos/layout.json`, `tokens/primitivos/duracao.json`
- Modificar: `geradores/lib/tokens.mjs`, `geradores/lib/formato.mjs`, `tokens/semanticos/claro.json`, `tokens/semanticos/escuro.json`, `tokens/pares-de-contraste.json`, `geradores/lib/amostra.mjs`, `dist/*` (regenerado), `teste/leitor.test.mjs`, `teste/geradores.test.mjs`, `docs/decisoes.md` (13, 14 e 15), `docs/trocar-a-identidade.md` (tokens)

- [ ] **Passo 1: testes que falham:**
  - `leitor.test.mjs`: `duration` aceita `{ value: 120, unit: "ms" }` e `{ value: 0.2, unit: "s" }`; recusa `unit: "min"`, valor negativo ou texto, com a mensagem da seção "Decisões de forma"; alias de `duration` para `dimension` é erro de tipo.
  - `geradores.test.mjs`: `emCss('duration', { value: 120, unit: 'ms' })` é `120ms`; o JSON e o módulo trazem `"120ms"`.
  - Um teste de presença, no `tokens.test.mjs` ou num arquivo novo pequeno, confere os nomes da seção 4.1 nos dois temas e nos primitivos (é o contrato que as normas e a marca usam; os valores são da identidade e não entram no teste), e que os pares novos existem: `texto.principal` sobre `interacao.hover` e `.pressionado`; `acao.destrutiva.texto` sobre `.fundo` e `.fundo-hover`; `agente.texto` sobre `agente.fundo`; `simbolo.*` sobre `fundo.base`, `.elevado` e `.sutil` com mínimo 3. O teste de contraste que já existe confere as razões.
  - A amostra mostra layout e duração (o nome e o valor de cada token) e os semânticos novos aparecem na tabela de contraste pelo teste que já existe.
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** tokens com os alvos da tabela de "Decisões de forma"; `acao.destaque` perde o "ou destrutiva" do `$description`; `npm run gerar`. Decisões 13 a 15 em `docs/decisoes.md`; em `docs/trocar-a-identidade.md`, os tokens novos (o que cada um faz e o que trocar).
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit `tokens: layout, duração, interação, ação destrutiva, agente e símbolo`.

**Fim da parte 1.** Relato ao orquestrador com o commit da Tarefa 3, que ele integra em `p3` para a frente marca.

---

# Parte 2 (seções 4.2, 4.3, 7, 8.1 e 8.2)

### Tarefa 4: as escalas passam a ser executadas

**Nível: medio**

**Arquivos:**
- Modificar: `geradores/lib/cor.mjs`, `geradores/lib/tokens.mjs` (`achatar` guarda `$extensions`), `tokens/primitivos/cor.json`, `docs/decisoes.md` (16)
- Criar: `teste/escalas.test.mjs`

- [ ] **Passo 1: testes que falham:** `misturar('#2f9e41', '#ffffff', 0.92)` é `#eef7f0`, `misturar('#cd191e', '#000000', 0.34)` é `#871114` (o `vermelho.700`, que `c·(1−p) + alvo·p` erra); `achatar` devolve `extensoes`; `escalas.test.mjs` recalcula cada tom com `mistura` e falha com o token, o esperado e o encontrado; tom sem mistura e sem `$description` próprio ou do grupo dizendo de onde veio é falha; um caso de tom com hex errado num repositório temporário prova a mensagem.
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** `misturar(base, alvo, p)` por canal `c + (alvo − c) · p`, arredondado; `cor.json` com `$extensions.io.github.elderbernardiifsul.mistura` em cada tom não âncora (os 36 hex não mudam: o gerador não muda nenhum valor de `dist/`); o `$description` desses tons deixa de repetir a proporção. Decisão 16, que substitui a 6, com data.
- [ ] **Passo 4:** `npm test` (o `dist/` em dia prova que nenhum valor mudou), `git add`, varredura; commit.

### Tarefa 5: `identidade.d.ts` e a sugestão de tom no contraste

**Nível: medio**

**Arquivos:**
- Modificar: `geradores/lib/gerar.mjs` (gerador `tipos`), `geradores/lib/saidas.mjs` (uma linha), `geradores/lib/cor.mjs` (`sugerirTom`), `teste/tokens.test.mjs`, `teste/geradores.test.mjs`, `dist/*`, `docs/trocar-a-identidade.md`

- [ ] **Passo 1: testes que falham:** `dist/identidade.d.ts` declara `nome`, `primitivos`, `temas` com os nomes como união literal (`export type NomePrimitivo = 'cor.verde.500' | …`, `NomeSemantico`, `Tema = 'claro' | 'escuro'`); ele bate com o `.mjs` (todo nome do módulo está na união, e só eles); `sugerirTom({ texto, fundo, minimo }, familia)` devolve o tom mais próximo da mesma família do token trocado que passa (`tente {cor.verde.700}: 5.12`), ou `undefined`; a mensagem do teste de contraste traz a sugestão quando há.
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** implementar. "Mais próximo" é o vizinho de número na escala da família do alvo do alias, procurado para os dois lados, primeiro o que passa com menos passos.
- [ ] **Passo 4:** `npm run gerar`, `npm test`, `git add`, varredura; commit.

### Tarefa 6: o cliente na aplicação

**Nível: alto** (derivação de cor com parada explicada)

**Arquivos:**
- Criar: `geradores/clientes.mjs`, `clientes/LEIA-ME.md`, `exemplos/clientes/loja/cliente.json`, `exemplos/clientes/loja/logotipo.svg`, `exemplos/clientes/loja/logotipo-negativo.svg`, `teste/clientes.test.mjs`
- Modificar: `geradores/lib/saidas.mjs` (uma linha), `docs/decisoes.md` (17), `docs/trocar-a-identidade.md` (clientes)

**Interfaces:** `lerCliente(pasta) -> { cliente } | { erros }`; `derivarCliente(cliente, temas, primitivos)` (forma fixada pelo orquestrador em 27/11, porque o livro a consome): `cliente` é o objeto do `cliente.json` (os cinco campos), `temas` é `{ claro, escuro }` com os semânticos resolvidos (a forma de `temas` do `identidade.mjs`), e `primitivos` (a forma de `primitivos` do `identidade.mjs`) dá o `cor.cinza.950` do texto escuro sobre o destaque, que não é semântico; devolve `{ claro: { destaque, destaqueTexto, destaqueFundoSuave, origem }, escuro: { … } }` ou lança um erro com o par e as razões. O gerador `clientes(id, { raiz })` usa ela e registra `clientes/<slug>/cliente.css`, `cliente.json` e os dois logotipos.

- [ ] **Passo 1: testes que falham** (o exemplo lido em memória, e casos montados no teste):
  - contrato: os cinco campos, nem mais nem menos (o nome do campo no erro); `slug` igual à pasta e em `[a-z][a-z0-9-]*`; `cor` em `#rrggbb`; logotipos `.svg` na mesma pasta, existentes e com `viewBox`.
  - derivação, nos dois temas: cor que passa fica com origem `oficial`; a que não passa é misturada com preto (claro) ou branco (escuro) em passos de 1 % até 3:1 contra `fundo.base` e `fundo.elevado`, com origem `misturada <n> % com preto`; o `-texto` é o branco ou o `cor.cinza.950`, o de mais folga acima de 4,5; o `-fundo-suave` é o destaque misturado 88 % com `fundo.elevado` e `texto.principal` sobre ele passa de 4,5; o que não fecha para com o par e as razões, sem escrever.
  - saída: `cliente.css` com as três variáveis nos dois temas, no esquema de tema do `identidade.css`; `cliente.json` com os valores e a origem de cada um; os logotipos copiados; `clientes/` só com o `LEIA-ME.md` gera nada, e o `dist/` em dia continua.
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** implementar com `misturar` e `contraste` de `cor.mjs`; o logotipo do exemplo é um SVG simples inventado para o modelo, com nome inventado.
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit.

### Tarefa 7: conferidor de cores na aplicação

**Nível: medio**

**Arquivos:**
- Criar: `ferramentas/conferir-cores.mjs` (arquivo único, sem importar nada do repositório), `teste/conferir-cores.test.mjs`
- Modificar: `docs/decisoes.md` (18), `docs/trocar-a-identidade.md` (como a aplicação usa)

- [ ] **Passo 1: testes que falham:** a expressão casa e não casa os casos da seção 8.1 (hex de 3, 4, 6 e 8 dígitos e as funções nos arquivos de estilo e HTML; só 6 e 8 e as funções em JS e TS; `#123` em JS não; `url(#id)` e `href="#topo"` não; hex só com números de 3 ou 4 dígitos não; `cor-permitida: <motivo>` passa); as pastas ignoradas por padrão e por `--ignorar` (repetível); saída 1 com `arquivo:linha` e o `Faça:`; saída 0 sem achado; pasta inexistente é uso errado (2).
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** implementar.
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit.

### Tarefa 8: a superfície de contrato cresce

**Nível: medio**

**Arquivos:**
- Modificar: `ferramentas/mudanca.mjs`, `teste/mudanca.test.mjs`, `docs/versoes.md`, `docs/decisoes.md` (19)

- [ ] **Passo 1: testes que falham:** `classificarArquivos(antigos, novos)` (lista de arquivos de `dist/` e o `viewBox` de cada SVG de `dist/marca/`): arquivo removido ou renomeado é maior; novo é menor; `viewBox` mudado de `simbolo*`, `icone*` e `favicon*` é maior; em `logotipo*` e `sigla*`, só a altura conta (maior), a largura é correção; o nível final é o maior entre o dos tokens e o dos arquivos; o relatório diz cada arquivo. Contra a tag do modelo de teste e com `--tag`.
- [ ] **Passo 2:** falham.
- [ ] **Passo 3:** a lista da tag vem de `git ls-tree -r <tag> -- dist/` e o conteúdo dos SVG por `git show`; a do disco, de `dist/`.
- [ ] **Passo 4:** `npm test`, `git add`, varredura; commit.

### Tarefa 9: verificação e relato

**Nível: leve**

- [ ] `npm test` no Node 22 e no da máquina, `npm run gerar` sem mudança, `node ferramentas/mudanca.mjs` contra `v0.1.0` diz "menor", varredura com código 0.
- [ ] Registro em `…/2026-11-27-identidade-motor-registro.md`; relato ao orquestrador com o ramo, os commits, as saídas, as pendências e o texto proposto para o `README.md` e o `AGENTS.md` (o mapa ganha `saidas.mjs`, `binarios.json`, `clientes.mjs`, `conferir-cores.mjs`; a regra 1 cita `clientes/`; a mensagem nova do contraste).
