# Projeto 3, frente normas e livro: plano de implementação

> **Para agentes que executam:** use `superpowers:subagent-driven-development` (recomendada) ou `superpowers:executing-plans`, tarefa por tarefa. Os passos usam caixas (`- [ ]`).

**Objetivo:** as normas de participação de agente e de telas de computador, o `docs/interface.md` e o livro da identidade (`livro/` e `geradores/livro.mjs`), no repositório `agent-harness-identidade`, ramo `p3-livro`.

**Arquitetura:** as normas são Markdown em `docs/normas/` e `docs/interface.md`, escritas como itens que um agente confere ("Regra" e "Como conferir"). Um teste confere que todo token que elas citam existe. O livro é um conjunto de capítulos em HTML simples (`livro/capitulos/NN-<nome>.html`) com marcadores (`<!-- livro:paleta -->` e outros) que o `geradores/livro.mjs` troca por HTML gerado dos tokens e das peças de `dist/`. O resultado é um `livro/dist/livro.html` autocontido: CSS, fontes e SVGs como `data:`, os dois temas e um botão de tema. A montagem é uma função pura, `montarLivro(entradas) → { html, faltas }`, testada em memória; o CLI lê o disco e escreve o arquivo.

**Pilha:** Node 22 ou mais novo, módulos ES, sem dependências de npm, `node:test`. Navegador sem janela, só opcional, para o PDF.

**Desenho:** `docs/superpowers/specs/2026-11-27-identidade-design.md`, seção 6 (com as linhas dela na 10.1) e seção 7 (o cliente entra no livro e na lista do que o destaque pinta). Orquestração: `2026-11-27-identidade-orquestracao.md`. Modelo de forma e de cobertura: o inventário da origem, seções 6 e 7 (`~/.config/agent-harness/estudo-identidade-origem.md`), sem copiar texto.

## Restrições globais

- Este ramo edita só: `docs/normas/**`, `docs/interface.md`, `livro/**`, `geradores/livro.mjs`, `teste/livro.test.mjs`, `.gitignore` (`livro/dist/`), `package.json` (só o script `livro`), `docs/trocar-a-identidade.md` (a parte do livro) e, em `docs/decisoes.md`, as decisões 27 a 33. Arquivo novo fora da lista só com o ok do orquestrador (ver "Decisões que peço").
- Node 22 ou mais novo, módulos ES, sem dependências; testes primeiro; nenhum teste usa rede nem navegador.
- Antes de cada commit, nesta ordem: `npm test` verde; `git add` dos arquivos; `node ~/.config/agent-harness/varre-identidade.mjs` com código 0. Código 2: parar e avisar o orquestrador.
- Anonimato (desenho, seção 11): nada da origem, nem nome, cor, fonte, conceito nomeado, texto ou valor característico. As normas e o livro são escritos do zero, com a marca Agent Harness, os tokens deste repositório e exemplos inventados (a loja de Ana Souza, Carla).
- Nomes de token exatamente os da seção 4.1: `layout.alvo-toque`, `layout.linha-densa`, `layout.menu.largura`, `layout.menu.largura-compacta`, `layout.painel.largura`, `layout.barra.altura`, `layout.corte.estreito`, `.medio`, `.largo`; `duracao.rapida`, `.media`, `.lenta`, `.espera-agente`; `interacao.hover`, `.pressionado`, `.esqueleto`; `acao.destrutiva.fundo`, `.fundo-hover`, `.texto`; `agente.fundo`, `.texto`, `.borda`; `simbolo.cor`, `.agente`, `.trava`.
- Uma regra num lugar só: o livro narra e aponta para a norma (pelo caminho, em texto, porque o livro não pode ter link para fora); não copia a norma.
- Sem push, sem merge fora do ramo. Commits com a linha `Co-Authored-By`.
- Cada tarefa traz `Nível: alto|medio|leve`.

## Decisões que peço ao orquestrador (com a recomendação)

1. **Arquivo novo `teste/normas.test.mjs`.** Recomendo: as normas são peça própria, e o teste delas (tokens citados existem; toda regra tem "Como conferir"; nenhuma regra repetida entre a norma e o `interface.md`) não é do livro. Alternativa: pôr esses testes em `teste/livro.test.mjs`.
2. **Tokens do motor ainda não integrados.** Até o merge do motor, o teste das normas aceita os nomes da seção 4.1 numa lista `ESPERADOS_DO_MOTOR`, só enquanto eles não existem nos tokens; tocando o primeiro, o teste exige a lista vazia. Depois do merge, apago a lista (Task 8). Alternativa: segurar as normas até o merge.
3. **O livro sem a marca.** O `npm run livro` falha, com a lista do que falta e o próximo passo (`npm run gerar`), quando `dist/marca/` ou `dist/fontes/` não existem; `--rascunho` monta assim mesmo, com uma caixa "peça ausente" no lugar. O teste monta em memória com peças de mentira. Motivo: uma versão publicada não leva livro incompleto calado.
4. **Versão no livro.** A capa e o colofão dizem a versão pela tag (`git describe --tags --abbrev=0`) e o commit; sem tag, "sem versão publicada". Nunca à mão: escrita à mão, ela fica para trás.
5. **SVG no livro.** As peças de marca entram como `<img src="data:image/svg+xml;base64,…">`, com as duas variantes (cor e negativo) trocadas pelo tema em CSS: `<img>` não deixa IDs colidirem. Só a demonstração de `currentColor` vai inline, com os IDs reescritos por instância (`ah-…` mais um sufixo).
6. **Cliente no livro.** O capítulo do cliente lê `exemplos/clientes/loja/` pela função de derivação do motor (`geradores/clientes.mjs`, seção 7). Até o merge, o capítulo fica em rascunho.

## Arquivos

| Arquivo | O que é |
|---|---|
| `docs/normas/participacao-de-agente.md` | Seção 6.1 |
| `docs/normas/telas-de-computador.md` | Seção 6.2 |
| `docs/interface.md` | Seção 6.3 |
| `teste/normas.test.mjs` | Decisão 1 |
| `livro/capitulos/00-capa.html` … `13-colofao.html` | Capítulos com marcadores |
| `livro/livro.css` | Estilo do livro, só com `var(--…)` dos tokens; sem hex, salvo o branco do selo do cliente, comentado |
| `geradores/livro.mjs` | `montarLivro` (pura) e o CLI (`npm run livro [-- --rascunho] [-- --pdf]`) |
| `teste/livro.test.mjs` | Testes do livro, em memória |
| `.gitignore`, `package.json` | `livro/dist/` e o script `livro` |
| `docs/trocar-a-identidade.md` | Passo do livro |
| `docs/decisoes.md` | Decisões 27 a 33 |

## Interfaces

- `montarLivro({ config, id, css, fontesCss, fontes: { nome: Buffer }, marca: { nome: string(svg) }, cliente, versao, capitulos: [{ nome, html }], rascunho }) → { html, faltas: string[] }`: monta o livro. `id` vem de `carregar(raiz)`; `css` é o `identidade.css` de `gerarTudo(id)`; `faltas` lista o que não estava nas entradas. Sem `rascunho` e com `faltas`, lança `Error` com a lista e o próximo passo.
- `foraDoLivro(html) → string[]`: cada `src=`, `href=`, `srcset=` e `url(` que não é `data:` nem `#`. É o portão de autocontenção.
- `MARCADORES`: `paleta`, `tipos`, `escalas` (espaço, raio, sombra, layout, duração), `contraste`, `simbolo-estados`, `simbolo-construcao`, `logotipo`, `icones`, `agente`, `cliente`, `versoes`, `sumario`. Cada um é uma função `(entradas) → html`. Marcador desconhecido num capítulo é erro, com o nome.
- `lerEntradas(raiz) → entradas`: lê o disco (tokens, `dist/`, `exemplos/`, capítulos, tag).

## Foco da revisão

1. **Capítulo com marcador escrito errado** (`<!-- livro:paleto -->`): erro com o nome e o capítulo, não um buraco calado. Teste na Task 4.
2. **Fonte ou SVG com caractere especial no nome:** `data:` correto, e nenhum `url(` fica apontando para o arquivo. Teste na Task 4.
3. **Tema escuro sem `prefers-color-scheme`:** o botão força `data-tema` no `<html>`, e as imagens negativas aparecem no escuro. Teste na Task 4 (o HTML tem as duas regras).
4. **Livro muito grande para o teste:** a montagem em memória com as fontes de mentira continua rápida (menos de 1 s). Teste na Task 4.
5. **Norma que cita token renomeado depois:** o teste das normas falha com o token e o arquivo. Teste na Task 1.

---

### Task 1: participação de agente e o teste das normas

**Nível:** alto (texto que o humano revisa; regra de acessibilidade)

**Files:** `docs/normas/participacao-de-agente.md`, `teste/normas.test.mjs`

- [ ] **Step 1: Testes que falham** (`teste/normas.test.mjs`)

```js
test('todo token citado nas normas e no interface.md existe (ou é esperado do motor)', () => {
  // citados = códigos inline que casam /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/ e começam por um grupo de token conhecido
  // (fundo, texto, borda, acao, estado, agente, simbolo, interacao, layout, duracao, cor, fonte, espaco, raio, sombra);
  // cada um existe em carregar(RAIZ) (primitivos ou tema claro) ou está em ESPERADOS_DO_MOTOR; mensagem: '<arquivo>: <token> não existe'
});
test('ESPERADOS_DO_MOTOR só vale enquanto os tokens não existem', () => {
  // nenhum nome da lista existe nos tokens; se algum existir, falha: 'o motor integrou <nome>: tire-o de ESPERADOS_DO_MOTOR'
});
test('toda regra das normas diz como conferir', () => {
  // em docs/normas/*.md, cada item de lista que começa por '**Regra' tem, no mesmo item, '— Conferir:' (texto não vazio)
});
test('participação de agente: identifica, não aprova; texto junto do símbolo; espera e movimento reduzido', () => {
  // o arquivo contém 'identifica participação, não aprovação', 'aria-hidden="true"', 'prefers-reduced-motion',
  // 'duracao.espera-agente', 'agente.fundo', 'agente.texto', 'agente.borda', 'simbolo.agente'; e não contém 'robô' fora da seção "O que não fazer"
});
```

- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever a norma**, com estas seções:
  - **Para que serve:** a dor; a marca identifica participação, não aprovação.
  - **O que fica marcado:** sugestão, texto, análise e código mostrado na interface.
  - **A forma:** o símbolo em estado de agente (`simbolo-agente`, cantos e losango), sempre com texto ao lado ("Sugerido por agente", "Escrito com agente"); o conteúdo com participação leva `agente.borda` e `agente.fundo`, com o texto em `agente.texto`.
  - **Tamanhos.**
  - **Espera:** a animação no ciclo de `duracao.espera-agente`; parada e com texto sob `prefers-reduced-motion`; `role="status"` sem anunciar cada volta; erro e cancelamento reais, nunca andamento simulado.
  - **Acessibilidade:** o símbolo tem `aria-hidden="true"`, e o texto carrega o sentido.
  - **Incorporação:** `currentColor` não atravessa `<img>`; SVG inline com IDs únicos ou máscara CSS.
  - **O que não fazer.**

  Cada regra no formato `- **Regra.** … — Conferir: …`. Exemplos com a loja.
- [ ] **Step 4: Rodar e ver passar.** Depois, `npm test`, `git add` e a varredura.
- [ ] **Step 5: Commit** (`docs(normas): participação de agente, com o teste das normas`).

### Task 2: telas de computador

**Nível:** alto

**Files:** `docs/normas/telas-de-computador.md`, `teste/normas.test.mjs` (acrescentar)

- [ ] **Step 1: Teste que falha:** o arquivo cita os nove `layout.*` da seção 4.1; contém `pointer: fine`, `aria-current`, `aria-selected`, `scrollWidth`, `360`, `borda.foco`, `acao.destrutiva.fundo`, e os cinco estados (`vazio`, `carregando`, `erro`, `parcial`, `cheio`) como títulos.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever**, com estas seções:
  - **Duas densidades:** `layout.alvo-toque` em botão, campo e aba; `layout.linha-densa` em linha de tabela e lista com `pointer: fine`; nada clicável abaixo da linha densa; altura na célula de `<table>`.
  - **Esqueleto:** menu lateral em `layout.menu.largura`, com o ativo em `aria-current`; barra do topo em `layout.barra.altura`, com a busca no atalho `/`; lista com painel de detalhe em `layout.painel.largura`, que `Esc` fecha.
  - **Tabela densa:** colunas escondidas por importância, sem rolagem lateral; números à direita, na fonte de dado; a linha inteira abre o detalhe; `interacao.hover` e o selecionado com `aria-selected`.
  - **Teclado e foco:** `borda.foco`, sem `outline: none` sem substituto.
  - **Confirmação:** mostra o efeito antes ("Apagar 3 pedidos de Ana Souza"), com a lista do que acontece e do que não volta, e os botões Voltar e o verbo repetido. A destrutiva usa `acao.destrutiva.*` e abre com o foco em Voltar.
  - **Os cinco estados:** carregando é esqueleto em `interacao.esqueleto`, nunca indicador de página inteira.
  - **Os cortes:** `layout.corte.*`, com o que muda em cada um; a guarda de 360 × 740 com `scrollWidth ≤ innerWidth`.
  - **Tokens da norma.**
  - **O que não fazer.**
- [ ] **Step 4: Passar; `npm test`, `git add`, varredura.**
- [ ] **Step 5: Commit** (`docs(normas): telas de computador`).

### Task 3: `docs/interface.md`

**Nível:** alto

**Files:** `docs/interface.md`, `teste/normas.test.mjs` (acrescentar)

- [ ] **Step 1: Testes que falham:**
  - toda chave semântica de `tokens/semanticos/claro.json` (mais as esperadas do motor) aparece na tabela "O papel de cada token";
  - o texto contém "um destaque por tela", `acao.destaque` e `acao.destrutiva`, e as seções "A cor de ação pinta", "A cor de ação nunca pinta", "Tipografia", "Voz" e "O destaque do cliente";
  - a regra da confirmação não se repete: o `interface.md` aponta para `docs/normas/telas-de-computador.md`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever**, com estes pontos:
  - a tabela do papel de cada token semântico;
  - um destaque por tela: `acao.destaque` no máximo uma vez; `acao.destrutiva` pode repetir, sempre com a confirmação da norma;
  - as listas fechadas do que a cor de ação pinta e do que nunca pinta;
  - texto em Open Sans, dado e código na Source Code Pro; caixa-alta só em rótulo de seção;
  - duração (`duracao.*`) e estados de interação (`interacao.*`);
  - voz: "Pedido salvo", não "operação concluída com sucesso";
  - o destaque do cliente: o selo do cliente com o logotipo no cabeçalho e o indicador de item selecionado na navegação, e mais nada (seção 7).
- [ ] **Step 4: Passar; `npm test`, `git add`, varredura.**
- [ ] **Step 5: Commit** (`docs: interface.md, o papel de cada token e o destaque`).

### Task 4: o montador do livro

**Nível:** alto

**Files:** `geradores/livro.mjs`, `teste/livro.test.mjs`, `.gitignore`, `package.json`

- [ ] **Step 1: Testes que falham** (`teste/livro.test.mjs`, em memória, com as entradas de mentira montadas no teste: tokens reais por `carregar`, CSS de `gerarTudo`, dois SVG simples com `id="ah-a"`, uma "fonte" de 64 bytes, dois capítulos com marcadores):

```js
test('o livro monta e é autocontido', () => {
  // montarLivro(entradas).html: foraDoLivro(html) é [], tem '<!doctype html>' e o nome da config
});
test('os dois temas e o botão de tema', () => {
  // o html contém '[data-tema="escuro"]' (do identidade.css), um <button> que troca data-tema, e as imagens negativas só no escuro
});
test('foraDoLivro acha src, href, srcset e url( que saem', () => {
  // '<img src="a.png"> <a href="https://x"> url(./f.woff2) <a href="#c"> url(data:...)' → os três primeiros
});
test('marcador desconhecido é erro com o nome e o capítulo', () => {});
test('sem a marca: falha com o que falta, salvo em rascunho', () => {
  // sem marca e sem rascunho: lança com /dist\/marca.*npm run gerar/; com rascunho: html com 'peça ausente' e faltas não vazio
});
test('a versão vem da tag, não do texto', () => {
  // versao: {tag: 'v0.2.0', commit: 'abc1234'} → a capa e o colofão mostram 'v0.2.0'; sem tag: 'sem versão publicada'
});
test('fonte com nome estranho vira data: e nenhum url( aponta para o arquivo', () => {});
test('a montagem é rápida', () => { /* < 1000 ms */ });
```

- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar `montarLivro`, `foraDoLivro` e `lerEntradas`**, mais o CLI (`node geradores/livro.mjs [--rascunho] [--pdf] [--saida <arquivo>]`, padrão `livro/dist/livro.html`). Acrescentar `livro/dist/` ao `.gitignore` e `"livro": "node geradores/livro.mjs"` ao `package.json`. O CLI imprime o caminho e o tamanho; com faltas e sem `--rascunho`, sai com 1, com a lista e o "rode `npm run gerar`".
- [ ] **Step 4: Passar; `npm test`, `git add`, varredura.**
- [ ] **Step 5: Commit** (`feat(livro): montador autocontido, com portão e temas`).

### Task 5: os capítulos

**Nível:** alto (o texto que o humano lê; a ordem do desenho)

**Files:** `livro/capitulos/*.html`, `livro/livro.css`, `geradores/livro.mjs` (os marcadores), `teste/livro.test.mjs`

Capítulos, na ordem da seção 6.4:

- capa, com o logotipo negativo, a versão e o commit;
- sumário;
- 1, a marca: o conceito do gabarito e o princípio "os cantos sugerem e registram, só a trava fecha";
- 2, símbolo e logotipo: construção na grade 16 × 16, os quatro estados, respiro, redução mínima e usos errados (as regras contra a assinatura institucional);
- 3, cor: a paleta, o papel de cada semântico e a tabela de contraste dos dois temas;
- 4, tipografia;
- 5, espaço, raio, sombra, layout e duração;
- 6, ícones: aplicação, maskable, favicon e as medidas;
- 7, interface: um destaque por tela e a voz; narra e aponta para `docs/interface.md`;
- 8, participação de agente: o símbolo nos estados, o bloco com `agente.*` e a espera; aponta para a norma;
- 9, o cliente na aplicação: a loja de Ana Souza, as cores derivadas nos dois temas, com a origem, e o selo do cliente;
- 10, como aplicar: instalar, conferir e o conferidor de cores; os comandos como texto;
- 11, versões: a regra da tag e a superfície de contrato;
- colofão: versão, commit, data da tag, fontes e licenças.

- [ ] **Step 1: Testes que falham:**
  - os capítulos existem na ordem acima;
  - cada marcador usado tem função;
  - o `livro.css` não tem hex, salvo a linha comentada do branco do selo do cliente;
  - cada um dos quatro estados do símbolo aparece no capítulo 2;
  - o capítulo 9 mostra a origem de cada cor do cliente (`oficial` ou `misturada …`);
  - nenhum capítulo repete uma regra da norma: o texto aponta para `docs/normas/…` e `docs/interface.md` em vez de reescrever as listas.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Escrever os capítulos e os marcadores**, com os tokens e as peças que existirem. A capa, o 2, o 6 e o 9 ficam em rascunho até o merge.
- [ ] **Step 4: Passar; `npm test`, `git add`, varredura.**
- [ ] **Step 5: Commit** (`feat(livro): capítulos gerados dos tokens`).

### Task 6: PDF e impressão

**Nível:** medio

**Files:** `geradores/livro.mjs`, `livro/livro.css`, `teste/livro.test.mjs`

- [ ] **Step 1: Teste que falha:** com `LIVRO_NAVEGADOR=/nao/existe`, o `--pdf` sai com 1 e diz o que instalar (Chromium ou Chrome, com o nome do pacote em Linux, macOS e Windows). O CSS tem `@page` A4, a capa sem margem e `print-color-adjust: exact`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** Procurar `chromium`, `google-chrome-stable`, `google-chrome` e `chrome` no PATH (ou `LIVRO_NAVEGADOR`) e rodar `--headless --print-to-pdf=<arquivo>` sobre o `livro.html`. O PDF vai para `livro/dist/livro.pdf`.
- [ ] **Step 4: Passar; `npm test`, `git add`, varredura.**
- [ ] **Step 5: Commit** (`feat(livro): PDF por navegador sem janela, opcional`).

### Task 7: documentos

**Nível:** leve

**Files:** `docs/trocar-a-identidade.md` (passo do livro), `docs/decisoes.md` (27 a 33)

- [ ] **Step 1:** No `trocar-a-identidade.md`, um passo depois de "Gerar, testar, olhar": `npm run livro`, abrir `livro/dist/livro.html`, conferir os dois temas, e o que trocar nos capítulos (`livro/capitulos/`) quando a marca muda.
- [ ] **Step 2:** As decisões, cada uma com o porquê e a data:
  - 27, normas como itens verificáveis ("Regra" e "Como conferir"), com teste dos tokens citados;
  - 28, o livro narra e aponta, sem repetir a norma;
  - 29, o livro fora do git (a decisão do desenho, registrada no repositório);
  - 30, a versão do livro pela tag;
  - 31, o portão de autocontenção;
  - 32, o PDF opcional por navegador sem janela;
  - 33, o livro sem a marca falha, salvo em rascunho.
- [ ] **Step 3:** `npm test`, `git add`, varredura; commit (`docs: livro no passo a passo e decisões 27 a 33`).

### Task 8: depois do merge de motor e marca em `p3`

**Nível:** alto

- [ ] **Step 1:** Trazer `p3` para o ramo (`git merge --no-ff p3`); conflito em `dist/` se resolve com `npm run gerar`, nunca à mão.
- [ ] **Step 2:** Apagar `ESPERADOS_DO_MOTOR` e rodar o teste das normas (os nomes da seção 4.1 têm de existir).
- [ ] **Step 3:** Ligar os marcadores às peças reais: SVG de `dist/marca/`, `dist/fontes.css` e os WOFF2, e a derivação do cliente pela função do motor. Tirar o rascunho da capa e dos capítulos 2, 6 e 9. `npm run livro` sem `--rascunho` sai com 0.
- [ ] **Step 4:** Conferência visual:
  - `chromium --headless --screenshot` do livro nos dois temas (`?tema=claro` e `?tema=escuro`, lidos pelo botão), com os PNG no scratchpad desta sessão;
  - leitura das páginas: contraste, respiro, peças nos dois temas;
  - o PDF.
- [ ] **Step 5:** `npm test`, `git add`, varredura; commit.
- [ ] **Step 6:** Registro em `2026-11-27-identidade-livro-registro.md` (escrito, não commitado) e relatório ao orquestrador: ramo, commits, `npm test`, varredura, caminho dos PNG, pendências e o texto para o README e o `AGENTS.md`.
