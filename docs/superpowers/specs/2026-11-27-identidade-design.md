# agent-harness: desenho da identidade visual

Desenho do projeto 3 de 4. Escrito em 27/11/2026, a partir do desenho do núcleo (`2026-11-12-nucleo-design.md`, seção 2: "repositório-modelo clonável (tokens de design, geradores, CI, versão por tag) e a peça que o integra a uma aplicação"), das notas de 12/11 ("Prepare meu projeto cria ou aponta os repositórios (aplicação e identidade)") e das ordens do autor nesta data.

As decisões marcadas **[autor]** foram ditas por ele; as marcadas **[desenho]** são escolhas de quem escreveu este documento, revistas por um construtor independente antes da execução (registro da orquestração, decisões de 27/11), e podem ser revistas pelo autor. Onde este documento e as notas divergirem, vale este.

## 1. Por quê

Cada grupo da disciplina tem uma aplicação, e a aplicação precisa de uma identidade visual que ela consuma sem copiar cor à mão. A identidade muda durante o semestre; a aplicação tem de saber qual versão usa e perceber quando alguém editou um arquivo gerado. E o agente que escreve a interface precisa de regras que ele consiga seguir e conferir: que cor usar para quê, como marcar o que um agente fez, como uma tela de computador se organiza.

Em 12/11 foi construído o `identidade-modelo`: tokens no formato DTCG, geradores, contraste conferido, instalador com trava e CI, com as cores e a fonte do IFSul. Faltavam três coisas: os artefatos que um repositório de identidade de verdade tem (símbolo, logotipo, ícones, fontes, livro da marca, normas de interface), a ligação com o harness e a publicação.

O projeto 3 entrega: o repositório público `agent-harness-identidade`, que é o `identidade-modelo` enriquecido com o formato e os modelos de peças de um repositório de identidade praticado num projeto real **[autor]**, com a marca Agent Harness **[autor]** nas cores e no tema do IFSul **[autor]**; e a extensão `identidade` do harness, com o passo dela na preparação do projeto.

### As dores que cada peça responde

| Dor | Peça |
|---|---|
| Cor copiada à mão em cada tela; mudar a marca vira caça ao hex | Tokens como fonte única e o conferidor de cores na aplicação (seções 4 e 8.1) |
| A aplicação não sabe qual versão da identidade usa, e alguém edita o arquivo gerado | Instalador com trava e `--conferir` (já existe), chamado pelo harness (seção 8) |
| Tom de interface inventado na hora, fora da paleta, que ninguém consegue reproduzir | Escalas recalculadas pelo teste a partir da mistura declarada (seção 4.2) |
| O agente não tem regra para a tela: densidade, estados, confirmação | Normas de interface escritas como itens verificáveis (seção 6) |
| O usuário não sabe o que foi sugerido por um agente, ou acha que a marca de agente quer dizer "aprovado" | Norma e tokens de participação de agente, com o símbolo em estado de agente (seções 5 e 6) |
| Ícone de app, favicon e logotipo refeitos à mão em cada projeto, com tamanho e zona segura errados | Símbolo como fonte e conjunto de ícones gerado (seção 5) |
| O cliente da aplicação quer o logotipo e a cor dele na tela, e a cor dele não tem contraste | Contrato de cliente com derivação por contraste-alvo (seção 7) |
| A marca só existe espalhada em arquivos; ninguém de fora entende o conjunto | Livro da identidade, gerado dos mesmos tokens (seção 6.4) |
| O aluno não sabe criar o repositório de identidade nem ligá-lo à aplicação | Passo na preparação e skill `identidade`, pelo agente (seção 9) |

## 2. Objetivos, fora do escopo e o que seria fracasso

**Objetivos**

- Um repositório de identidade que o aluno cria do modelo, troca a marca e versiona por tag; a aplicação consome uma versão fixada **[núcleo, seção 2]**.
- Toda interação do aluno é pelo agente **[autor]**: do "quero uma identidade visual" à identidade instalada e conferida na aplicação.
- O exemplo é a marca Agent Harness, com as cores e a fonte do manual do IFSul **[autor]**. O símbolo e a palavra são do Agent Harness; o logotipo do IFSul não entra (é marca da instituição).
- Trocar a marca (nome, cores, símbolo, fonte do texto) exige só Node; ferramenta de sistema só para refazer PNG e fontes (seção 5.3) **[desenho]**.
- O repositório continua Node 22 ou mais novo, módulos ES, sem dependências de npm, testes com `node:test` **[desenho, como o modelo e o harness]**.
- A extensão do harness segue a interface v1, sem mexer no núcleo **[como no projeto 2]**.

**Fora do escopo**

- Pacote npm, plataformas nativas (Android, iOS), componentes prontos de um framework **[modelo, desenho.md]**.
- Vários níveis de presença do cliente: entra um só (seção 7) **[desenho]**.
- Paleta de dados para gráficos com conferência de distância de cor (ΔE): entra no dia em que um grupo tiver gráfico **[desenho]**.
- Livro e PDF versionados no git (seção 6.4) **[desenho]**.
- Mudar o núcleo do harness.

**Seria fracasso mesmo funcionando**

- Qualquer nome, cor, fonte, conceito nomeado ou valor característico do projeto de origem no repositório ou no histórico (seção 11).
- O logotipo ou um arquivo de marca do IFSul no repositório.
- Arquivo gerado editado à mão passando pelos testes.
- `npm test` ou a CI de push precisarem de ferramenta de sistema.
- O harness recusando trabalho por causa da identidade. A identidade aparece no `doctor` e em comandos; só as travas recusam, e a identidade não cria trava **[autor, princípio do harness]**.
- Uma regra escrita em dois lugares que divergem.

## 3. Os dois repositórios

| Repositório | O que é | Onde |
|---|---|---|
| `agent-harness-identidade` | O modelo de identidade, com a marca Agent Harness de exemplo. Público, marcado como modelo no GitHub ("Use this template") | `github.com/elderbernardiifsul/agent-harness-identidade`; local em `~/projetos/agent-harness-identidade` |
| `agent-harness` | O harness. Ganha a extensão `identidade`, a skill `identidade` e o passo na preparação | o de sempre |

O `agent-harness-identidade` nasce do histórico do `identidade-modelo` (15 commits e a tag `v0.1.0`), com o e-mail dos commits trocado pelo endereço sem resposta do GitHub, como no `agent-harness` **[desenho]**. O `identidade-modelo` local fica como está. `package.json` passa a `"name": "agent-harness-identidade"`; `identidade.config.json` passa a `"nome": "Agent Harness"`, com a descrição dizendo que as cores e a fonte são as do manual do IFSul.

Versão de saída: `v0.2.0` (só acrescenta tokens e arquivos; `ferramentas/mudanca.mjs` confirma). A troca de `fonte.familia.mono` (seção 5.4) é mudança de valor: correção, abaixo de menor **[desenho]**.

## 4. Tokens: o que entra

O formato continua o do modelo (DTCG 2025.10 com cor em hex, duas camadas, dois temas, pares de contraste por lista; decisões 2 a 7 do modelo).

### 4.1 Tokens novos

| Arquivo | Tokens | Por quê |
|---|---|---|
| `tokens/primitivos/layout.json` (`dimension`) | `layout.alvo-toque` 44px; `layout.linha-densa` 36px; `layout.menu.largura` 232px; `layout.menu.largura-compacta` 64px; `layout.painel.largura` 468px; `layout.barra.altura` 52px; `layout.corte.estreito` 640px, `.medio` 1024px, `.largo` 1280px | A norma de telas de computador (seção 6.2) precisa de números num lugar só. Os cortes não servem em media query (CSS não lê variável ali), mas ficam no JSON, no módulo e na norma |
| `tokens/primitivos/duracao.json` (`duration`, tipo novo no leitor) | `duracao.rapida` 120ms; `duracao.media` 200ms; `duracao.lenta` 320ms; `duracao.espera-agente` 2400ms | Transições e o ciclo da animação de espera de agente |
| `tokens/semanticos/*.json` | `interacao.hover`, `interacao.pressionado`, `interacao.esqueleto` (fundos, por alias para os cinzas) | Estados de interação com nome. `texto.principal` sobre `interacao.hover` e `interacao.pressionado` entra nos pares |
| `tokens/semanticos/*.json` | `acao.destrutiva.fundo`, `.fundo-hover`, `.texto` (os mesmos alvos de `acao.destaque` hoje) | Separa a ação destrutiva, que pode aparecer em toda linha de uma tabela, da ação de destaque, que aparece uma vez por tela (seção 6.3). `acao.destaque` continua, e o `$description` dele deixa de dizer "ou destrutiva" |
| `tokens/semanticos/*.json` | `agente.fundo`, `agente.texto`, `agente.borda` | Participação de agente fora do símbolo (seção 6.1), na família do azul de `estado.info`: participação de agente é informação, não aviso nem erro. `agente.texto` sobre `agente.fundo` entra nos pares (regra 4 do modelo) |
| `tokens/semanticos/*.json` | `simbolo.cor` (claro `cor.verde.700`, escuro `cor.verde.400`), `simbolo.agente` (claro `cor.azul.500`, escuro `cor.azul.300`), `simbolo.trava` (claro `cor.vermelho.500`, escuro `cor.vermelho.300`) | As cores do símbolo (seção 5.4). Entram nos pares contra `fundo.base`, `fundo.elevado` e `fundo.sutil` com mínimo 3:1 (objeto gráfico, WCAG 1.4.11) |

`duration` segue o DTCG 2025.10 (§8.5): objeto `{ "value": 120, "unit": "ms" }`, com `unit` só `"ms"` ou `"s"`, validado como a dimensão; no CSS sai `120ms`, no JSON e no módulo também como texto `"120ms"`. Os alvos de alias de `interacao.*` e `agente.*` são escolha do executor, dentro da paleta, com os pares passando nos dois temas **[desenho]**.

### 4.2 As escalas passam a ser executadas

Hoje os tons 50 a 900 são hex com a mistura escrita só no `$description` (decisão 6 do modelo). Passa a ser **[desenho]**:

- "Tom" é todo token `cor.<família>.<número>`. A âncora de cada família (o tom do manual, ou o escolhido pelo modelo para azul, amarelo e cinza) não declara mistura; os demais declaram em `$extensions`, na chave `io.github.elderbernardiifsul`, o objeto `{ "mistura": { "base": "{cor.<família>.<âncora>}", "com": "branco" | "preto", "proporcao": p } }`, onde `p` é a fração de branco ou de preto (0 a 1).
- `misturar(base, com, p)` em `geradores/lib/cor.mjs` faz, por canal, `c + (alvo − c) · p` e arredonda (essa ordem reproduz os 36 tons atuais; `c·(1−p) + alvo·p` erra o `vermelho.700` por ponto flutuante).
- O leitor (`tokens.mjs`, `achatar`) passa a guardar `$extensions`.
- `teste/escalas.test.mjs` falha se o hex de um tom com mistura não for o recalculado (diz o token, o esperado e o encontrado), e se um tom não tiver nem mistura nem `$description` próprio ou do grupo dizendo de onde veio.

### 4.3 Saídas e mensagens novas

- `dist/identidade.d.mts`: tipos do `identidade.mjs` (nomes dos tokens como união literal). A extensão é `.d.mts` porque, ao lado de um `.mjs`, é esse o arquivo que o TypeScript procura; um `.d.ts` seria ignorado (conferido com o `tsc` na revisão).
- O teste de contraste que falha passa a sugerir o tom mais próximo da mesma família que passa (`tente {cor.verde.700}: 5.12`). O `README` e o `trocar-a-identidade.md` mostram a mensagem nova.

### 4.4 O gerador passa a ter registro de saídas

Hoje `gerar.mjs` grava quatro arquivos no primeiro nível de `dist/` e acusa qualquer outro como "não é gerado (apague)". Passa a ser **[desenho]**:

- `geradores/lib/saidas.mjs` mantém o registro: cada gerador (tokens, `.d.ts`, marca, fontes, clientes) acrescenta uma linha que devolve `{ caminho relativo a dist/: conteúdo }`. `gerarTudo` junta as saídas; a escrita cria as subpastas; o `--conferir` e o teste "em dia" comparam recursivamente.
- `geradores/binarios.json` (fora de `dist/`, para não ir à aplicação) lista os arquivos de `dist/` feitos por ferramenta de sistema (PNG, ICO, WOFF2, licenças OFL) e a ferramenta de cada um. O `--conferir` e o teste aceitam esses arquivos sem comparar bytes: conferem que existem e, para os PNG, as dimensões e o sha256 do SVG de origem (seção 5.3).
- Os testes que contam arquivos (`geradores.test.mjs`, `instalar.test.mjs`) passam a contar pelo registro.
- Na release da tag, a CI anexa `identidade-<tag>.zip` com o `dist/` inteiro e o `livro.html` (seção 6.4); o `ci.test.mjs` acompanha.
- `.gitattributes` marca `*.png`, `*.ico` e `*.woff2` como `binary`.

Esta é a primeira entrega da frente motor, integrada antes das outras (seção 10).

## 5. A marca Agent Harness

Nota de 01/12/2026: a marca passou a Baia Harness (`2026-11-27-baia-design.md`).

### 5.1 Princípios

- O símbolo é geométrico, escrito à mão em SVG, sem texto nem fonte, nas fontes em `marca/fonte/`. Funciona a 16 px e em uma cor (`currentColor`).
- A palavra "Agent Harness" e a sigla `[ah]` são compostas em Node a partir de `marca/fonte/glifos.json`: o contorno (caminho SVG), o avanço e o kerning por par de cada glifo latino (ASCII imprimível e as letras acentuadas do português) da Open Sans Bold 700 e da Source Code Pro Semibold 600. Assim, um grupo troca o nome da marca só com Node **[desenho]**. O `glifos.json` é extraído uma vez por `ferramentas/extrair-glifos.py` (fontTools), a partir das fontes vendorizadas, e commitado.
- IDs internos de SVG prefixados (`ah-…`), para não colidirem quando dois SVGs vão inline na mesma página.
- Cores só de tokens, nunca de hex escrito num gerador.

### 5.2 O que é gerado

`geradores/marca.mjs`, em Node puro (texto de SVG e aritmética de `viewBox`), registra em `dist/marca/`:

- símbolos: `simbolo.svg`, `simbolo-livre.svg`, `simbolo-agente.svg`, `simbolo-trava.svg` (em cor, tema claro), cada um também `-mono` (`currentColor`) e `-negativo` (cores do tema escuro);
- logotipos: `logotipo.svg`, `logotipo-negativo.svg`, `logotipo-mono.svg`;
- sigla: `sigla.svg`, `sigla-negativo.svg`, `sigla-mono.svg`;
- ícones de aplicação: `icone.svg` ("any": ladrilho em `simbolo.cor` do tema claro, hoje `cor.verde.700`, com cantos arredondados e o símbolo em branco), `icone-maskable.svg` (ladrilho sangrado, símbolo dentro do círculo de 80 % do lado), `icone-mono.svg`, `favicon.svg` (o ladrilho com cantos de raio 1,5 na grade 16 e o símbolo branco, sem detalhe que suma a 16 px).

### 5.3 O que depende de ferramenta de sistema (opcional, commitado)

| Peça | Ferramenta | Sem a ferramenta |
|---|---|---|
| `dist/marca/icone-180.png` (apple-touch), `icone-192.png`, `icone-512.png`, `icone-maskable-512.png`; `dist/marca/favicon.ico` (16, 32, 48) | `ferramentas/rasterizar.mjs`: chama um rasterizador de SVG que exista na máquina (`rsvg-convert`, ImageMagick ou navegador sem janela, nessa ordem); o ICO é montado em Node a partir dos PNG | A ferramenta diz o que instalar em cada sistema. Os PNG commitados continuam valendo |
| `dist/fontes/*.woff2` (Open Sans 400, 600 e 700, instâncias estáticas com o subconjunto latino; Source Code Pro sem modificação, a fonte variável inteira só convertida sem perda para WOFF2, porque a licença dela reserva o nome "Source" e um recorte seria versão modificada) e as licenças OFL | `ferramentas/vendorizar-fontes.mjs`: baixa do repositório `google/fonts` num commit fixado e faz o subconjunto com `pyftsubset` | idem |
| `marca/fonte/glifos.json` | `ferramentas/extrair-glifos.py` (fontTools), das fontes de `dist/fontes/` | idem |

O registro dos PNG: `dist/marca/png.json` (gerado pela ferramenta) guarda, para cada PNG, o sha256 do SVG de origem. Se o SVG mudou e o PNG não foi refeito, o `npm test` **não falha**: marca o teste como pulado com o diagnóstico "PNG desatualizado: rode `node ferramentas/rasterizar.mjs`", e o `gerar.mjs --conferir` imprime o mesmo aviso e sai com 0. Quem recusa é o job da release, na tag: uma versão publicada não leva ícone velho **[desenho]**.

`dist/fontes.css` (os `@font-face`) é gerado em Node a partir de `tokens/primitivos/tipografia.json` e da lista de WOFF2, e coberto pelo "em dia". A pilha de reserva continua no token.

### 5.4 Direção escolhida: Gabarito

Três direções foram desenhadas e comparadas por um especialista, nos dois temas, de 16 a 128 px, em cor e em uma cor; a prancha e o texto ficam fora do repositório, em `~/.config/agent-harness/direcoes-marca-agent-harness.{md,html}`. Escolhida pelo orquestrador **[desenho, 27/11]**: o Gabarito. As outras: a "Canga" (duas alças sob uma barra) se lê como "UU" e a trava dela só aparece pela cor; os "Três anéis" (o arnês de paraquedas) se leem como o sinal ♂ e somem a 16 px.

**Conceito.** Em engenharia, *harness* é também o gabarito de teste: a moldura que prende a peça para que ela seja medida sem se mexer. Quatro cantos seguram uma peça; a forma da peça diz quem trabalha; a moldura só se fecha quando uma trava recusa. É o princípio do harness desenhado: os cantos sugerem e registram, e só a trava fecha.

**Construção** (grade 16 × 16, `viewBox="0 0 16 16"`, coordenadas inteiras, margem 1):

- quatro cantos em L, braço 5 e traço 2: o de cima à esquerda ocupa `x` 1 a 6 em `y` 1 a 3 e `x` 1 a 3 em `y` 1 a 6; os outros três por espelhamento (até 15);
- a peça "pessoa": quadrado de 5 a 11 nos dois eixos;
- a peça "agente": losango com vértices (8,4), (12,8), (8,12), (4,8);
- a moldura de trava: o contorno fechado de traço 2 de 1 a 15, no lugar dos cantos.

| Estado | Forma | Cor | Arquivo |
|---|---|---|---|
| livre | só os cantos | `simbolo.cor` | `simbolo-livre.svg` |
| pessoa (o padrão, o do logotipo) | cantos e quadrado | `simbolo.cor` | `simbolo.svg` |
| agente | cantos e losango | cantos `simbolo.cor`, losango `simbolo.agente` | `simbolo-agente.svg` |
| trava recusou | moldura e quadrado | moldura `simbolo.trava`, quadrado `simbolo.cor` | `simbolo-trava.svg` |

Os quatro estados se distinguem em uma cor, pela forma. A diferença entre as partes nunca depende só da cor: azul contra verde dá 1,29:1 e vermelho contra verde 1,22:1; o losango é separado dos cantos pelo fundo e é julgado contra o fundo.

**Sigla.** `[ah]`: colchetes desenhados como a moldura alongada (traço 2) em volta de `ah` na Source Code Pro Semibold. Usos: selo no README, cabeçalho no terminal, marca de extensão.

**Logotipo.** Símbolo à esquerda, com a parte desenhada (14 da grade de 16) de 1,25 vez a altura das maiúsculas e centrada nelas, espaço de meia largura desenhada, margem igual nos quatro lados, "Agent Harness" em Open Sans Bold 700 com espaçamento −0,01 em, numa linha. O 700 é um dos pesos que o manual do IFSul usa na marca (p. 26). A palavra não usa dois pesos, que lembraria a assinatura institucional.

**Regras contra a assinatura do IFSul** (grade de quadrados verdes com um círculo vermelho): o símbolo nunca leva círculo, nunca repete quadrados em grade e nunca aparece ao lado da assinatura como se fosse parte dela.

**Contraste (3:1 de objeto gráfico, sobre `fundo.base` / `fundo.elevado` / `fundo.sutil`)**, conferido por um revisor independente: claro, `simbolo.cor` 6,42 / 6,83 / 5,97, `simbolo.agente` 4,96 / 5,28 / 4,62, `simbolo.trava` 5,25 / 5,59 / 4,89; escuro, 7,22 / 6,58 / 5,27, 8,23 / 7,50 / 6,01 e 7,01 / 6,39 / 5,12. O verde oficial `#2f9e41` dá 3,01 sobre `fundo.sutil` e por isso não é a cor do símbolo. Ícone e favicon: símbolo branco sobre `cor.verde.700`, 6,83:1.

**Monoespaçada.** Source Code Pro (SIL OFL 1.1): proporções próximas às da Open Sans, zero com ponto, `l`, `1` e `I` distintos, latino completo. `fonte.familia.mono` passa a começar por ela, antes da pilha do sistema. Escolha do modelo; o manual do IFSul não define monoespaçada.

**Pendente com o autor (não bloqueia):** a busca do nome "Agent Harness" e do símbolo em base de marcas (INPI, USPTO) e a comparação com o logotipo de uma empresa de software chamada Harness. O especialista conferiu semelhança só de memória visual.

## 6. Normas, interface e livro

As normas ficam em `docs/normas/`. Cada regra é escrita de modo que um agente consiga conferir (altura mínima, atributo `aria-*`, ausência de rolagem lateral em 360 px) **[desenho]**.

### 6.1 `docs/normas/participacao-de-agente.md`

O que fica marcado quando um agente participou de um conteúdo (sugestão, texto, análise, código mostrado na interface): o símbolo em estado de agente e um texto ao lado ("sugerido por agente"); a marca **identifica participação, não aprovação**, e não substitui a revisão humana; espera de agente com a animação no ciclo de `duracao.espera-agente` e uma versão parada para `prefers-reduced-motion`; erro e cancelamento reais, nunca andamento simulado; acessibilidade (o símbolo tem `aria-hidden="true"` e o texto carrega o sentido). Tokens `agente.*` e `simbolo.agente`.

### 6.2 `docs/normas/telas-de-computador.md`

Para aplicação usada com mouse e teclado: duas densidades (alvo de 44 px em botão; linha de 36 px em tabela e lista com `pointer: fine`); esqueleto com menu lateral, barra do topo e lista com painel de detalhe; tabela densa; teclado e foco visível (`borda.foco`); confirmação que mostra o efeito antes ("Apagar 3 pedidos de Ana Souza"); os cinco estados de uma tela (vazio, carregando, erro, parcial, cheio); o que muda em cada corte de largura; o que não fazer. Tokens `layout.*`.

### 6.3 `docs/interface.md`

O papel de cada token semântico; **um destaque por tela** (`acao.destaque` no máximo uma vez; `acao.destrutiva` pode repetir, sempre com a confirmação da seção 6.2); a lista fechada do que a cor de ação pinta e do que nunca pinta; texto em Open Sans, dado e código na Source Code Pro; caixa-alta só em rótulo de seção; voz (frase curta, verbo no presente, sem jargão: "Pedido salvo", não "operação concluída com sucesso"); a lista do que o destaque do cliente pinta (seção 7).

### 6.4 O livro da identidade

`livro/` (capítulos em HTML simples) e `geradores/livro.mjs`, que monta um `livro.html` autocontido (CSS, fontes e SVGs embutidos como `data:`), repintado dos mesmos tokens, com os dois temas e um botão de tema. Capítulos: a marca; símbolo e logotipo (construção, estados, respiro, redução mínima, usos errados); cor; tipografia; espaço, raio, sombra, layout e duração; ícones; interface; participação de agente; o cliente na aplicação (com o exemplo da seção 7); como aplicar (instalar, conferir, conferidor de cores); versões.

O livro **não é versionado** **[desenho]**: `npm run livro` escreve `livro/dist/livro.html` (em `.gitignore`, com o PDF), e a release da tag o anexa no zip. Motivo: com fontes em base64, o arquivo tem centenas de milhares de caracteres aleatórios, que dariam achados falsos na varredura de termos e ficariam no histórico do git para sempre. Teste (`teste/livro.test.mjs`, em memória): o livro monta; nenhum `src=`, `href=` ou `url(` aponta para fora (só `data:` e `#`); os dois temas existem. PDF: `node geradores/livro.mjs --pdf` usa um navegador sem janela se houver; sem ele, diz o que instalar.

O `dist/amostra.html` continua a vitrine dos tokens, como é hoje (sem imagem), e ganha os tokens novos.

## 7. O cliente na aplicação

Uma aplicação feita pelo grupo pode servir a um cliente que quer aparecer nela (a loja de Ana Souza, por exemplo). O contrato **[desenho]**:

- `clientes/<slug>/cliente.json` com cinco campos, nem mais nem menos: `slug`, `nome`, `cor` (um hex), `logotipo` (arquivo SVG na mesma pasta), `logotipoNegativo` (idem, para o tema escuro). Campo faltando ou sobrando é erro com o nome do campo.
- O destaque do cliente é forma, não texto corrido: ele pinta o selo do cliente no cabeçalho (o logotipo dele sobre um fundo do destaque) e o indicador de item selecionado na navegação, e mais nada (nunca ação destrutiva, erro, aviso ou texto corrido). Por isso o critério é o de objeto gráfico.
- Derivação, para cada tema: o destaque precisa de 3:1 contra `fundo.base` e `fundo.elevado` do tema. Se a cor como veio passa, ela fica (origem `"oficial"`); se não, mistura-se com preto (claro) ou branco (escuro) em passos de 1 % até passar (origem `"misturada 12 % com preto"`). O texto sobre o destaque (`-texto`) é o branco ou o `cor.cinza.950`, o que passar de 4,5:1 com mais folga; se nenhum passar, a mistura continua. `-fundo-suave` é o destaque misturado 88 % com `fundo.elevado` do tema, e `texto.principal` sobre ele precisa de 4,5:1. O que não fechar com mistura nenhuma para e diz o par e as razões. Nunca ajusta calado. (Exigir 4,5:1 de texto no escuro, contra fundo e sob o texto principal, é impossível com qualquer cor: as duas condições pedem luminância ≥ 0,228 e ≤ 0,169.)
- Saída: `dist/clientes/<slug>/cliente.css` (`--cliente-destaque`, `--cliente-destaque-texto`, `--cliente-destaque-fundo-suave`, nos dois temas, mesmo esquema de tema do `identidade.css`), `cliente.json` (valores resolvidos e a origem de cada um) e os dois logotipos copiados.
- O exemplo fica em `exemplos/clientes/loja/` (nome e logotipo inventados, um SVG simples feito para o modelo), **fora** de `clientes/`: o gerador lê `clientes/` para o `dist/`, e o livro e os testes leem o exemplo em memória. O modelo publica `clientes/` vazio (com um `LEIA-ME.md` do contrato), e nenhum cliente inventado vai para a aplicação de ninguém.

## 8. A extensão `identidade` do harness

Em `nucleo/extensoes/identidade/`, interface v1, `requisitos: { sessao: false }` **[desenho]**. Um comando `identidade` com subcomandos analisados pela própria extensão, como o `metodo`.

Configuração, em `.harness/config.json`:

```json
"identidade": { "origem": "<URL ou caminho do repositório de identidade do grupo>", "versao": "v0.1.0", "destino": "identidade" }
```

`validarConfig`: `origem` obrigatória, texto não vazio; `versao` opcional até o primeiro `instalar` (que a grava), no formato `vMAIOR.MENOR.CORRECAO`; `destino` opcional (padrão `identidade`), relativo, sem `..`, e diferente de `.git`, `.harness`, `tools`, `.claude`, `.agents` e `.opencode`. Origem relativa é relativa à raiz do projeto. Recomendação escrita na skill: URL; caminho local só vale na máquina de quem o gravou, e o `doctor` dos colegas avisa.

**A origem.** Origem local (caminho): usada direto, sem cache. Origem remota: um clone completo próprio em `<cache>/identidade/<16 primeiros hex do sha256 da origem>`, onde `<cache>` é `AH_CACHE` se definido, senão a pasta de cache da plataforma + `agent-harness` (a mesma regra de plataforma das coleções do método, reimplementada na extensão, sem a subpasta `colecoes`). A cada uso, `git fetch --tags --force --prune`: tag movida na origem aparece, e o `--conferir` a acusa.

**O instalador que roda** é o `ferramentas/instalar.mjs` **da tag pedida**, extraído por `git show <tag>:ferramentas/instalar.mjs` para uma pasta temporária e executado com `--origem <clone ou caminho>`. Rodar o instalador da origem é executar código baixado: a skill pede o "sim" do aluno uma vez por origem.

**Onde age.** `instalar`, `conferir` e `cores` agem no topo do git a partir da pasta da chamada (`git rev-parse --show-toplevel` na `ctx.cwd`): numa frente, o worktree dela, e a mudança chega à `dev` pelo merge da frente; no checkout principal, a própria raiz, como na preparação. A configuração lida e gravada é a desse topo; a origem relativa continua relativa à raiz, porque os worktrees das frentes ficam em outra pasta. O `doctor` confere a raiz **[desenho, 27/11]**.

Comandos:

- `ah identidade versoes`: lista as tags da origem, da mais nova para a mais velha, e marca a travada na aplicação.
- `ah identidade instalar [--versao vX.Y.Z] [--forcar]`: sem `--versao`, usa a da config; sem nenhuma das duas, recusa e lista as tags. Roda o instalador; **só com código 0** grava a versão no `config.json` (lido e regravado preservando as outras chaves, indentação de 2 espaços). Termina imprimindo o `git add -- <destino> identidade.trava.json .harness/config.json` e o `git commit`, como o `init` (função `passosDoCommit` do núcleo). Quando o instalador recusa, repassa a mensagem dele e acrescenta o `Faça:` pelo caso: arquivo editado à mão → "a mudança vai para os tokens do repositório de identidade; para descartar a edição, `tools/ah identidade instalar --forcar`"; tag inexistente → "`tools/ah identidade versoes`".
- `ah identidade conferir`: roda o `--conferir --versao <config.versao>` do instalador; código 0 ou 1.
- `ah identidade cores [pasta]`: roda o `ferramentas/conferir-cores.mjs` da mesma tag sobre o projeto (seção 8.1), passando `--ignorar <destino>`.

**`doctor`** (verificações), sem rede e sem executar código da origem: lê `identidade.trava.json` e confere, em Node, dentro da extensão, o sha256 de cada arquivo do destino (aceitando CRLF trocado por LF, como o instalador), e se a versão da trava é a da config. Arquivo diferente, faltando ou sobrando → falha, com `Faça: tools/ah identidade conferir` para o detalhe. Versão da config diferente da trava → aviso, `Faça: tools/ah identidade instalar`. Extensão ligada e nada instalado → aviso. Origem local que não existe nesta máquina → aviso.

### 8.1 Conferidor de cores na aplicação

`ferramentas/conferir-cores.mjs` no repositório de identidade, arquivo único sem importar nada do repositório (como o `instalar.mjs`) **[desenho]**:

- Procura cor escrita à mão em `.css`, `.scss`, `.html`, `.vue`, `.svelte` (hex de 3, 4, 6 e 8 dígitos, `rgb(`, `rgba(`, `hsl(`, `hsla(`) e em `.js`, `.mjs`, `.jsx`, `.ts`, `.tsx` (só hex de 6 e 8 dígitos e as funções, porque `#123` em JS é quase sempre número de ticket). Hex com limite de palavra dos dois lados. Em CSS, só em posição de valor (seletor `#add` não conta), e sem exceção para hex só com dígitos (`#000` e `#333` são as cores mais copiadas à mão); em HTML, Vue e Svelte, hex só com dígitos conta em posição de valor. `rgb(`/`hsl(` cujo primeiro argumento é `var(` usa token e não conta. `url(#id)`, `href="#topo"` e `to="#…"` não casam. As limitações ficam escritas no topo da ferramenta.
- Ignora por padrão `identidade/`, `node_modules/`, `.git/`, `.harness/`, `.claude/`, `.agents/`, `.opencode/`, `tools/`, `dist/`, `build/` e as pastas de `--ignorar` (repetível).
- Uma linha com o comentário `cor-permitida: <motivo>` passa. Cor em string de teste conta (o teste da aplicação também deve usar tokens; quando não puder, o comentário).
- Saída 1 com `arquivo:linha` de cada achado e o `Faça:` (troque pela variável do token; ou marque a linha com o motivo). O teste prova a expressão com casos que devem e não devem casar.

### 8.2 A superfície de contrato cresce

`ferramentas/mudanca.mjs` passa a comparar também, entre a última tag e o `dist/` do disco (ou entre duas tags com `--tag`), a lista de arquivos de `dist/` e o `viewBox` dos SVG de `dist/marca/` **[desenho]**:

- arquivo removido ou renomeado: maior; arquivo novo: menor; arquivo com conteúdo mudado e contrato igual: correção (comparado pelo sha256);
- `viewBox` mudado de `simbolo*`, `icone*` e `favicon`: maior;
- `logotipo*` e `sigla*`: só a altura do `viewBox` conta (maior); a largura muda com o nome da marca e é correção.

`docs/versoes.md` diz isso.

## 9. A preparação e as skills

- **README do harness, "Instalar num projeto"**: passo novo depois de "Ligar o método", "Identidade visual (opcional)"; os seguintes se renumeram, e o teste que pina os passos acompanha. O agente pergunta ao aluno se o projeto tem interface; se não tem, pula. Se tem: há repositório de identidade? Se não há e o aluno diz "sim", o agente cria o repositório do grupo **numa pasta irmã do projeto**: com o `gh` autenticado, `gh repo create <dono>/<projeto>-identidade --template elderbernardiifsul/agent-harness-identidade --private --clone`; sem o `gh`, `git clone` do modelo e as tags do modelo apagadas. Em seguida, no repositório de identidade: o nome do projeto em `identidade.config.json` e, se o aluno quiser já, a cor principal (ou fica a do modelo, para trocar depois pela skill `identidade`); `npm run gerar`, `npm test`, commit e a primeira tag do grupo, `v0.1.0` (as versões do grupo começam do zero, como o `trocar-a-identidade.md` já diz). Depois, no projeto: liga a extensão no `config.json` com a origem, roda `tools/ah metodo instalar` (traz a skill `identidade`), `tools/ah identidade instalar --versao v0.1.0` e o commit. O `doctor` mostra o resultado.
- **Skill `preparar-projeto`**: a descrição passa a cobrir também "quero uma identidade visual para este projeto"; o corpo aponta para o passo do README, sem repeti-lo.
- **Skill `identidade`** (`nucleo/extensoes/metodo/skills/identidade/`, instalada só com a extensão ligada, mapa em `colecoes.json`): quando usar (trocar a marca, lançar uma versão, aplicar na aplicação, atualizar a versão na aplicação, conferir cores); o que precisa ser verdade em cada caso; aponta para o `AGENTS.md`, o `trocar-a-identidade.md` e as normas do repositório de identidade, sem repeti-los. Diz o resultado, não a ferramenta.
- **Modelo do método** (`nucleo/extensoes/metodo/modelos/metodo.md`, que vira `docs/agents/metodo.md` no projeto): uma linha condicional, "com a extensão `identidade` ligada, a interface usa os tokens e segue as normas do repositório de identidade; a skill `identidade` diz como".

**Nota de 27/11, a pedido do autor.** O passo do README passou a se chamar "Identidade visual: criar ou referenciar (projeto com interface)", e a tarefa de criar ou referenciar a identidade entrou no fluxo sugerido: o `metodo.md` também a sugere em "Antes da trilha: triar", para trabalho que cria ou muda uma tela num projeto sem a identidade ligada (sugestão registrada no ticket; só as travas recusam), e o guia "Como começar" a põe entre a instalação e a primeira sessão. O documento explicativo para o agente é `docs/referencia/identidade-visual.md`, que chega ao projeto em `.harness/nucleo/docs/referencia/`: explica e ajuda a decidir, e aponta para o passo 6 (o procedimento), para a skill `identidade` (o dia a dia) e para `comandos.md` (as recusas). A tarefa se faz no checkout principal, porque o comando da extensão só existe com ela ligada na configuração dele.

## 10. Execução

Branches e donos: registro da orquestração (`docs/superpowers/plans/2026-11-27-identidade-orquestracao.md`).

| Frente | Repositório | Conteúdo | Depende de |
|---|---|---|---|
| motor, parte 1 | identidade | seção 4.4 (registro de saídas, binários, testes por registro, release em zip) e os tokens da seção 4.1 | — |
| motor, parte 2 | identidade | seções 4.2, 4.3, 7, 8.1, 8.2 | parte 1 |
| marca | identidade | seção 5 | motor, parte 1 integrada |
| normas e livro | identidade | seção 6 | as normas (6.1 a 6.3) já; o livro depois de motor e marca integrados |
| harness | agent-harness | seções 8 (exceto 8.1 e 8.2) e 9 | nenhuma: os testes montam um repositório de identidade de teste |
| integração | os dois | README e `AGENTS.md` do repositório de identidade, `dist/` regenerado, tag, publicação, ensaio | todas |

Regras de execução: as do projeto 2 (testes primeiro; `npm test` e a varredura antes de cada commit; sem push fora da integração), mais: o `dist/` é regenerado depois de cada merge, nunca resolvido à mão; cada frente numera as suas decisões em `docs/decisoes.md` numa faixa própria (motor 13 a 19, marca 20 a 26, normas e livro 27 a 33).

### 10.1 Documentos do repositório de identidade a reescrever

| Documento | O que muda | Frente |
|---|---|---|
| `AGENTS.md`, regra 6 | "Não traga logotipo nem arquivo de marca" vira "Não traga marca de terceiro (o logotipo do IFSul, por exemplo); a marca do projeto mora em `marca/`" | marca (texto); orquestrador (aplica) |
| `docs/decisoes.md` 1 | `dist/` deixa de ser "quatro arquivos de texto": decisão nova com o registro de saídas e os binários | motor |
| `docs/decisoes.md` 2 | o tipo `duration`: decisão nova | motor |
| `docs/decisoes.md` 6 | a mistura sai do `$description` para `$extensions`: decisão nova | motor |
| `docs/decisoes.md` 11 | fonte embutida e marca própria: decisão nova que a substitui | marca |
| `docs/desenho.md`, "Fora do escopo" e "Peças" | marca, fontes, livro, clientes, normas | orquestrador, com o texto das frentes |
| `docs/fontes.md` | Source Code Pro (origem, licença, commit) e o fim de "o modelo não embute a fonte" | marca |
| `docs/trocar-a-identidade.md` | passos para marca, ícones, fontes, clientes e livro; a mensagem nova do contraste | motor (tokens e clientes), marca (marca e fontes), livro (livro) |
| `docs/versoes.md` | a superfície de contrato da seção 8.2 | motor |
| `README.md`, `package.json`, `identidade.config.json` | nome do repositório e da marca; seções novas | orquestrador |

Decisão antiga não se apaga: a nova diz qual substitui, com a data.

## 11. Anonimato

O repositório de identidade de origem é modelo de forma e de tipos de peça, nunca de conteúdo: nenhum nome, cor, fonte, conceito nomeado, texto ou valor característico de lá. A varredura de cada commit usa as duas listas (`~/.config/agent-harness/termos-proibidos.txt` e `termos-proibidos-identidade.txt`, fora do repositório), por `node ~/.config/agent-harness/varre-identidade.mjs` no repositório de identidade e `node ferramentas/varre-termos.mjs` no harness. O inventário do original fica em `~/.config/agent-harness/estudo-identidade-origem.md`, fora dos repositórios; executor que precisar do original lê o inventário, não o original.

## 12. Pronto quando

1. No `agent-harness-identidade`: `npm test` verde em Node 22 e no Node da máquina; `npm run gerar` não muda nada; a varredura com as duas listas sai com 0 (arquivos e histórico); `dist/` tem `identidade.css`, `.json`, `.mjs`, `.d.mts`, `amostra.html`, `fontes.css`, `fontes/`, `marca/` (SVG e PNG atualizados); `npm run livro` gera um `livro.html` que abre sem rede e mostra os dois temas; `node ferramentas/mudanca.mjs` diz "menor" contra `v0.1.0`.
2. No GitHub: repositório público `elderbernardiifsul/agent-harness-identidade`, marcado como modelo, com `main` e a tag `v0.2.0`; a CI verde nos três sistemas e a release da tag com o zip.
3. No `agent-harness`: `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0; extensão, skills e passo do README; `docs/referencia/comandos.md` com a seção `identidade`; versão 0.4.0.
4. Ensaio com o Claude Code isolado: num projeto descartável com o harness e o método, o pedido "quero uma identidade visual para este projeto" leva a um repositório de identidade do grupo criado do modelo (por clone local, sem `gh`) com a tag `v0.1.0` própria, instalado na aplicação, `tools/ah identidade conferir` com 0 e `tools/ah doctor` sem falha.
5. `dev` do harness levada a `stage` e `main` e enviada ao GitHub.
