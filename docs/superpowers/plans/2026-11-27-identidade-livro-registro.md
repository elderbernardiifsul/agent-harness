# Projeto 3, frente normas e livro: registro de execução

Execução do plano `2026-11-27-identidade-livro.md` no ramo `p3-livro` do repositório de identidade (worktree `~/projetos/agent-harness-identidade-livro`), em 27/11/2026. As Tasks 1 a 7 e as duas rodadas de revisão foram feitas pela sessão secundária `programacao-agentica-f4`, que terminou antes da Task 8 (ver a decisão da orquestração "As sessões secundárias terminaram..."). A Task 8 foi feita por um subagente do orquestrador, no mesmo worktree. Este registro foi escrito na Task 8, a partir do histórico do ramo, das mensagens de commit e do registro da orquestração: a sessão original não deixou registro próprio.

## Decisões do orquestrador (27/11)

As seis decisões pedidas pelo plano foram aprovadas com a recomendação ("Plano da frente normas e livro aprovado", na orquestração):

| # | Decisão |
|---|---|
| 1 | Arquivo novo `teste/normas.test.mjs`, separado do teste do livro |
| 2 | `ESPERADOS_DO_MOTOR` só enquanto os tokens da seção 4.1 não existiam; apagada quando o motor integrou os tokens (já não existia ao começar a Task 8) |
| 3 | Sem a marca, `npm run livro` falha com a lista e o próximo passo; `--rascunho` monta com "peça ausente" |
| 4 | Versão no livro pelo `git describe` (tag e commit), nunca à mão |
| 5 | Peças de marca como `<img src="data:…">`, as duas variantes trocadas pelo tema em CSS; só a demonstração de `currentColor` inline, com IDs por instância |
| 6 | O capítulo do cliente usa `derivarCliente(cliente, temas, primitivos)` de `geradores/clientes.mjs` |

Depois, da orquestração: a peça do cliente no cabeçalho se chama "selo do cliente"; a marca fixa as classes `ah-peca` e `ah-moldura` nas partes do símbolo (contrato com o pulso do livro); o `identidade.d.ts` virou `identidade.d.mts`.

## Commits

| Commit | Conteúdo |
|---|---|
| 28deaed | Task 1: `docs/normas/participacao-de-agente.md` e `teste/normas.test.mjs` |
| 06881cd | Task 2: `docs/normas/telas-de-computador.md` |
| 22bb3f1 | Task 3: `docs/interface.md`, o papel de cada token e o destaque |
| e323255 | Task 4: `geradores/livro.mjs` (`montarLivro`, `foraDoLivro`, `lerEntradas`, CLI), `.gitignore`, script `livro` |
| a5934dc | Task 5: os 13 capítulos em `livro/capitulos/` e `livro/livro.css` |
| 6ee51d9 | Task 6: PDF por navegador sem janela, opcional |
| 75234d1 | Task 7: o passo do livro em `docs/trocar-a-identidade.md` e as decisões 27 a 33 |
| cb8e553 | Merge de `p3` (motor, parte 1) |
| 9cf46fe | Revisão 1, livro: portão completo também no rascunho; próximo passo por peça; cliente ausente vira nota; data da tag no colofão; `currentColor` inline com IDs por instância; PDF sem arquivo velho e com os caminhos padrão do macOS e do Windows; `%` solto com mensagem clara |
| e3abefa | Revisão 1, normas: confirmação só na norma de telas (irreversível mostra o efeito, reversível oferece Desfazer); 44 px fora da linha densa e 36 px nela; `aria-current="true"` na linha aberta, setas só com `role="grid"`; busca em Ctrl+K/Cmd+K; região viva no DOM antes do pedido; pares de texto sobre `agente.fundo` |
| c2ad354 | Revisão 1, livro: escala de espaço sem a cor de ação; só o losango pulsa; capítulos que citam a instituição na lista do que apagar; guarda ampla de frase copiada da norma |
| 9a66d24 | Merge de `p3` (motor, parte 2) |
| 7af6c3c | Revisão 2: cada norma define `doToken` uma vez e as conferências comparam depois de normalizar; portão com `xlink:href` e `<img/src>`; decisão 31 com a lista inteira; pulso por `.ah-peca` |
| 1eeee49 | Revisão 2: a sonda da `doToken` em bloco, fora do fluxo e invisível |
| 81e6d82 | Task 8: merge de `p3` (motor completo e marca), sem conflito |
| 1bb1b58 | Task 8: peças reais nos dois temas, cliente pelo contrato do motor, decisões 31 e 33 em dia |

A frente foi integrada em `p3` (9cebe7d) depois das duas rodadas, com 118 testes, e o livro em rascunho esperando só as peças da marca.

## As duas rodadas de revisão

- **Rodada 1** (revisor independente sobre o ramo): o portão deixava passar maiúsculas, valor sem aspas, candidatos do `srcset`, `@import`, `image-set(`, `poster`, `<object data>`, `<form action>`, `refresh` e `url(` com escape de CSS, e não valia no rascunho; as normas tinham a confirmação repetida no `interface.md`, medidas de alvo ambíguas, atalho de uma tecla só (WCAG 2.1.4) e região viva criada depois do pedido; o livro pintava a escala de espaço com a cor de ação e pulsava o símbolo inteiro.
- **Rodada 2** (revisão restrita aos consertos): conferências que comparavam token com estilo computado sem normalizar (`#1f682b` contra `rgb(31, 104, 43)`); o portão sem `xlink:href` e `<img/src=…>`; o pulso dependendo de um seletor que a marca ainda não garantia, resolvido pelo contrato `ah-peca`.

## Tarefa 8

**Merge.** `p3` já continha a ponta de `p3-livro` (base comum 1eeee49); `git merge --no-ff p3` entrou sem conflito. `node geradores/gerar.mjs --conferir --estrito`: "dist em dia com tokens/ (28 gerados, 13 binários)"; nada a regenerar.

**Peças reais.** Com `dist/marca/`, `dist/fontes.css`, `dist/fontes/*.woff2` e `exemplos/clientes/loja/` no ramo, `npm run livro` sem `--rascunho` sai com 0: `livro: livro/dist/livro.html (326 KB)`. O teste que esperava o `fontes.css` real ("o fontes.css real, quando existe, passa pelo portão") agora roda e passa; o único teste pulado da suíte é o do `tsc` (sem TypeScript na máquina), da frente motor. A Source Code Pro variável (`font-weight: 200 900`, um arquivo) entra como `data:` sem mudança no montador.

**O pulso.** O `livro.css` anima `.pulsa-losango .ah-peca`. Em `dist/marca/simbolo-agente.svg` e `simbolo-agente-negativo.svg`, a única peça com `class="ah-peca"` é o caminho `M8 4l4 4-4 4-4-4z`, de vértices (8,4), (12,8), (8,12), (4,8): o losango da seção 5.4; os cantos têm `ah-moldura`. Um teste novo lê o seletor do CSS, acha a classe nos dois SVG reais e confere os vértices.

**`identidade.d.mts` e decisão 31.** Nenhum capítulo nem documento citava `identidade.d.ts` (a única menção restante, em `docs/decisoes.md` 14, explica por que não é `.d.ts`; o teste de geradores confere a ausência). A decisão 31 passa a apontar "pela decisão 20".

**O que a conferência visual achou e foi consertado** (testes antes, quando o comportamento mudou):

1. No tema escuro, a grade da construção sumia (preta, num `<img>`, `currentColor` não atravessa) e o símbolo dela era o de cor, verde-escuro sobre fundo escuro. A grade vai inline, em `texto.secundario`; o símbolo troca com o tema.
2. `logotipo-mono`, `sigla-mono` e `icone-mono` em `<img>` saíam pretos no escuro. Vão inline e seguem a cor do texto.
3. A demonstração inline de `currentColor` não tinha tamanho: cada símbolo ocupava a largura da página. Ganhou `1.5em`, e o segundo exemplo, a cor de link.
4. O símbolo de agente (rótulo e espera) era só o de cor nos dois temas. Agora a variante negativa no escuro, também inline na espera (o pulso pega `.ah-peca` nas duas).
5. As regras de tema davam `display: inline` à variante visível, e um `display: block` do `livro.css` (mais específico que `.so-escuro`) faria as duas aparecerem juntas. Agora só escondem, com `!important`, com o mesmo escuro efetivo do `identidade.css`.
6. O favicon a 16 px perdeu o tamanho com o primeiro conserto do CSS; voltou (visto na captura).
7. Amostras da paleta iguais ao fundo (`cor.cinza.950` no escuro, `cor.branco` no claro) sumiam: contorno em `borda.padrao`. As faixas passam a caber 10 tons numa linha.
8. No PDF, o título "Layout" ficava sozinho no pé da página: `h2, h3 { break-after: avoid; }` na impressão.

O cliente de exemplo passa a ser lido por `lerCliente` (o contrato de cinco campos do motor) antes do `derivarCliente`; contrato quebrado é erro com o que o motor diz, e a pasta ausente continua nota (como a revisão 1 decidiu). A decisão 33 dizia que o cliente ausente fazia o livro falhar, ao contrário do código; foi reescrita.

**Conferência visual.** Chromium 155 sem janela, por CDP (script em `scratchpad/captura.mjs`), largura 1280, `?tema=claro` e `?tema=escuro`: os 13 capítulos capturados em `scratchpad/livro/{claro,escuro}-<capítulo>.png`. Nos dois temas: nenhuma imagem quebrada, as quatro faces carregadas (Open Sans 400/600/700, Source Code Pro 200–900), nenhum elemento passa da largura, 15 peças `.so-claro` visíveis no claro e 0 no escuro (e o inverso). O PDF (`node geradores/livro.mjs --pdf`) sai com 21 páginas A4, capa sem margem; olhado numa prancha das 21 páginas. Não commitado.

**Portão e tamanho.** `foraDoLivro` sobre o `livro/dist/livro.html` real: `[]`. A única URL no arquivo é o `xmlns` do SVG, que não é buscado. Tamanho: 333 744 bytes (326 KB), dos quais as quatro fontes são 159 248 bytes antes do base64 (cerca de 212 KB depois).

**Verificação.** `npm test` (Node 26): 182 testes, 181 passam, 1 pulado (o do `tsc`). Node 22.23.5: o mesmo. Varredura: "Nenhum termo proibido encontrado." `gerar --conferir --estrito`: 0.

## Pendências

- **Sombra no escuro.** `sombra.baixa` e `sombra.media` quase não aparecem sobre `fundo.base` escuro (o capítulo 5 mostra caixas sem sombra visível). É dos tokens, fora desta frente: a frente motor ou o autor decidem se o escuro ganha sombra própria ou se o capítulo diz que no escuro a elevação é pelo fundo.
- **Nome do cliente de exemplo.** O `cliente.json` do exemplo diz "Loja da Ana"; o capítulo 9 e as normas falam da "loja de Ana Souza". Não é erro, mas o autor pode querer um nome só.
- **`describe` com `-dirty`.** Gerado num worktree com mudança, o livro mostra `v0.1.0-57-g…-dirty`. É o comportamento da decisão 30; na release a árvore está limpa.
- **A capa no PDF** usa a altura de 296 mm e a margem zero; conferida só no Chromium.
- O README e o `AGENTS.md` do repositório de identidade ainda não falam do livro nem das normas; o texto proposto está abaixo, para o orquestrador aplicar (fora da lista de arquivos desta frente).

## Texto proposto para o README

Inserir antes de "## Referência":

```markdown
## Normas e livro da identidade

As regras de uso ficam em Markdown, escritas como itens que um agente confere (cada uma com "Regra" e "Conferir"):

- [docs/interface.md](docs/interface.md): o papel de cada token semântico, um destaque por tela, o que a cor de ação pinta e o que nunca pinta, tipografia, voz e o destaque do cliente.
- [docs/normas/telas-de-computador.md](docs/normas/telas-de-computador.md): densidades, esqueleto com menu, barra e painel, tabela densa, teclado e foco, confirmação, os cinco estados de uma tela e os cortes de largura.
- [docs/normas/participacao-de-agente.md](docs/normas/participacao-de-agente.md): como a tela mostra que um agente participou de um conteúdo; a marca identifica participação, não aprovação.

O livro da identidade junta tudo num arquivo só, para mostrar a quem não abre o repositório:

    npm run livro              # livro/dist/livro.html, autocontido, com os dois temas
    npm run livro -- --pdf     # também o PDF, se houver Chromium ou Chrome

O livro sai dos tokens e de `dist/`; o texto de cada capítulo fica em `livro/capitulos/`. Ele não vai para o git: a release da tag o anexa no zip. O livro narra e aponta para as normas; a regra mora na norma.
```

E na lista "Referência", depois de `docs/decisoes.md`:

```markdown
- [docs/interface.md](docs/interface.md) e [docs/normas/](docs/normas/): as regras de uso, conferíveis.
```

## Texto proposto para o `AGENTS.md`

Linhas para a seção "Mapa":

```markdown
- `docs/normas/`: normas de uso (`participacao-de-agente.md`, `telas-de-computador.md`), cada regra com "Conferir"; `teste/normas.test.mjs` confere que todo token citado existe e que toda regra diz como conferir.
- `docs/interface.md`: o papel de cada token semântico, um destaque por tela e o destaque do cliente. Regra que já está numa norma não se repete aqui: aponta.
- `livro/`: os capítulos do livro (`capitulos/NN-<nome>.html`, com marcadores `<!-- livro:<nome> -->`) e `livro.css` (só `var(--…)`, sem cor escrita). `livro/dist/` fica fora do git.
- `geradores/livro.mjs`: `montarLivro` (pura), `foraDoLivro` (o portão de autocontenção), `lerEntradas` e o CLI (`npm run livro [-- --rascunho] [-- --pdf]`). Peça nova de `dist/` que o livro mostra entra como `data:`; nenhum `src`, `href` ou `url(` aponta para fora.
```
