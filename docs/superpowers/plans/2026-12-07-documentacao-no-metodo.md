# Documentação de arquitetura e escrita de documentação no método: plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o método instalado ganha as skills `arquitetura`, `escrita` e `documentar` (do harness, sempre instaladas) e a `writing-for-agents` (coleção do Matt Pocock), com as regras de quando entram no `metodo.md` e as remissões à `escrita` (issues #1, #4 e #6).

**Architecture:** duas pastas novas em `nucleo/extensoes/metodo/skills/`, registradas em `colecoes.json`; o instalador já existente as copia e trava. O `metodo.md` ganha três pontos de entrada e duas linhas na tabela, sem passar de 160 linhas. Testes de texto fixam o essencial.

**Tech Stack:** Node 22+, módulos ES, sem dependências; `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-07-documentacao-no-metodo-design.md` (issue #1). Leia as seções 5 e 6 antes de qualquer tarefa.

## Global Constraints

- Ramo `metodo-documentacao`, a partir da `dev`. Sem push. Merge local na `dev` só no fim, depois da revisão final.
- Antes de cada commit: `npm test` verde e `node ferramentas/varre-termos.mjs` com código 0. No fim: `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0.
- Textos em português, para o agente do projeto que recebe o harness. A pessoa é "desenvolvedor" (nunca "dev", "aluno" ou "humano"); `git.base` é "ramo de integração". Exemplos com nomes inventados (a loja, Ana Souza, Carla).
- Código inline de uma palavra minúscula é nome de skill (`citadas.mjs`): caminho leva barra ou ponto; termo que não é skill não vai em código inline de uma palavra.
- Critério de voz nos textos novos (spec 5.3): objeto não é sujeito de verbo de ação humana ("os limites estão no documento", não "o documento traz os limites"); comando pode ser sujeito de verbo de operação.
- `metodo.md` com no máximo 160 linhas (teste em `teste/metodo-principios.test.mjs`).
- Diagramas: Mermaid no Markdown.

## Review Focus

1. Skill citada em código inline numa skill do harness que não existe em `colecoes.json` nem na tabela "No lugar": o teste existente pula a coleção `agent-harness`; a tarefa 3 acrescenta o teste que cobre as skills do harness.
2. Projeto já instalado que roda `tools/ah metodo atualizar`: as três skills novas chegam como "Novas skills". Coberto pelo `sincronizar` existente; a tarefa 2 confere numa instalação descartável.
3. Texto da `documentar` que contradiz o critério de voz que ele mesmo ensina (objeto como sujeito de "traz", "mostra", "diz", "explica"): o teste da tarefa 2 procura esses padrões nas duas skills novas.
4. `metodo.md` acima de 160 linhas: teste existente; tarefa 3.
5. Trilha Um commit ganhando revisão obrigatória por subagente: a tarefa 3 fixa que a `documentar` não entra nas linhas **Skills:** das trilhas e a tarefa 2 fixa a revisão proporcional.

---

### Task 1: Skill `arquitetura`

Nível: alto

**Files:**
- Create: `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md`
- Modify: `nucleo/extensoes/metodo/colecoes.json` (coleção `agent-harness`, `skills`)
- Modify: `teste/metodo-origem.test.mjs:43` (lista das skills do harness)
- Create: `teste/metodo-documentacao.test.mjs`

**Interfaces:**
- Produces: a pasta `arquitetura` registrada como `"arquitetura": "arquitetura"` em `colecoes['agent-harness'].skills`, sem entrada em `extensoes`. O arquivo de teste `teste/metodo-documentacao.test.mjs`, com o ajudante `ler(rel)` (lê relativo à raiz), que as tarefas 2 e 3 estendem.

- [ ] **Step 1: Testes que falham.** Em `teste/metodo-documentacao.test.mjs`:
  - `a skill arquitetura tem nome e gatilhos na descrição`: frontmatter casa `/^---\nname: arquitetura\ndescription: [^\n]+\n---\n/`; a descrição casa `/arquitetura/` e `/(fronteira|componente)/`.
  - `a arquitetura tem local fixo, seções na ordem e evidência`: contém `docs/arquitetura/README.md`; os marcos `Visão geral`, `Componentes`, `Fronteiras e contratos`, `Fluxos principais`, `Integrações externas`, `Decisões` aparecem nessa ordem; casa `/caminho/` e `/ramo de integração/`; casa `/planejado[^.]*spec/s`.
  - `a arquitetura usa Mermaid e diz o que fica em cada lugar`: casa `/mermaid/i`, `/sequenceDiagram/`, `/flowchart/`; cita `GLOSSARY.md`, `docs/adr/` e `wiki`.
  - `a arquitetura tem critério de pronto com comando e saída`: casa `/[Pp]ronto/` e `/comando[^.]*saída/s`.
  - Em `teste/metodo-origem.test.mjs:43`, acrescente `'arquitetura'` à lista ordenada, e uma linha `assert.equal(colecoes['agent-harness'].extensoes.arquitetura, undefined, 'arquitetura é sempre instalada')`.

- [ ] **Step 2:** `node --test teste/metodo-documentacao.test.mjs teste/metodo-origem.test.mjs` falha (arquivo e entrada não existem).

- [ ] **Step 3: Escreva a skill** conforme a spec, seção 6.1, e registre-a em `colecoes.json`. Em ordem: frontmatter; o resultado esperado em um parágrafo (o documento existe, descreve o código do ramo de integração e cada caminho citado existe); local; seções; evidência; diagramas, com um exemplo curto de `flowchart` e um de `sequenceDiagram` sobre a loja; o que fica onde; quando atualizar; pronto. Diga o resultado esperado, não a ferramenta: o comando que confere os caminhos fica a critério do agente (exemplo aceitável, não obrigatório: extrair os caminhos em código inline e testar com `test -e`). Depois de escrever, faça a revisão do texto contra a lista da spec 6.2 (texto novo: subagente revisor).

- [ ] **Step 4:** os dois arquivos de teste passam; `npm test` verde (o teste de citadas das skills instaladas inclusive).

- [ ] **Step 5: Commit** `feat(metodo): skill arquitetura` (varre-termos antes).

### Task 2: Skill `escrita` (regras da #4, pacote da #6)

Nível: alto

**Files:**
- Create: `nucleo/extensoes/metodo/skills/escrita/SKILL.md`, `referencia/regras.md`, `referencia/exemplos.md`, `referencia/fontes.md`, `evals/ensaio-2026-12-04.md`, `CHANGELOG.md` (todos sob `nucleo/extensoes/metodo/skills/escrita/`)
- Modify: `nucleo/extensoes/metodo/colecoes.json` (`agent-harness.skills.escrita`)
- Modify: `teste/metodo-origem.test.mjs` (lista do harness)
- Modify: `teste/metodo-documentacao.test.mjs`

**Interfaces:**
- Consumes: `teste/metodo-documentacao.test.mjs` da tarefa 1.
- Produces: skill `escrita`, sempre instalada; `referencia/regras.md` com as seções numeradas 1 a 9, que as tarefas 3 e 4 citam pelo caminho `referencia/regras.md` da skill e pelo nome `escrita`.

Fonte das regras: o corpo da issue #4, salvo em `.superpowers/sdd/2026-12-07-documentacao-no-metodo/issue-4-regras.md` (seções "Regras fixadas pelo autor", "Proposta de regras" 1 a 9 e "Avaliação das fontes"); o ensaio está na issue #6 (`gh issue view 6`). Decisões a aplicar: spec, seção 10.1 (tratamento sem "você"; idioma) e 10.2.

- [ ] **Step 1: Testes que falham.**
  - lista do harness em `teste/metodo-origem.test.mjs` com `'escrita'`; `extensoes.escrita` indefinido.
  - `a skill escrita tem versão e os dois modos`: frontmatter com `name: escrita`, `description` e `version: 1.0.0` (em `metadata`); o corpo casa `/[Ee]screver/`, `/[Rr]evisar/` e cita `referencia/regras.md`; `CHANGELOG.md` casa `/1\.0\.0/`.
  - `as regras têm as nove seções na ordem`: em `referencia/regras.md`, os títulos `## 1.` a `## 9.` em ordem; cada um dos marcos `Planejamento`, `Sujeito e voz`, `Títulos`, `Frase e parágrafo`, `Vocabulário`, `Organização visual`, `Padrões recusados`, `Revisão`, `grafia` aparece em ordem.
  - `as regras trazem as decisões do autor`: `regras.md` casa `/20 palavras/`, `/25/`, `/estar em/`, `/verbo de operação/`, `/imperativo/`, `/você/` (a regra que o recusa), e `/português/` com a regra de idioma.
  - `cada regra tem origem`: `regras.md` casa `/04\/12\/2026|2026-12-04/` e `/07\/12\/2026|2026-12-07/`; `fontes.md` cita `ASD-STE100`, `Unicamp` e `15.263`.
  - `o ensaio da #6 está nos evals`: `evals/ensaio-2026-12-04.md` casa `/Sem regras/` e `/Com regras/`.
  - o teste "objeto como sujeito" da tarefa 3 passa a valer também para `escrita/SKILL.md` e `referencia/regras.md` fora das colunas "Evitar" e dos exemplos marcados como errados (exclua linhas de tabela e linhas com "Evitar" ou "não").

- [ ] **Step 2:** testes falham.

- [ ] **Step 3: Escreva o pacote** conforme a spec 10.3. `regras.md` reproduz as seções 1 a 9 da #4 com a origem de cada regra (palavras do autor com data, ou a fonte), aplica 10.1 (regra de tratamento: imperativo em procedimento, sem "você"; regra de idioma) e troca "dev" por "desenvolvedor" nos exemplos. `exemplos.md`: pares antes/depois do ensaio da #6 e dos casos da regra 2. `fontes.md`: as tabelas de "Avaliação das fontes". `SKILL.md` curto: quando usar, modo escrever (planejar com as oito perguntas, escrever, conferir com a lista da regra 8), modo revisar (achados por trecho; em texto de outra pessoa, a troca espera a aprovação dela), erros comuns. Texto lido por agente: carregar também `writing-for-agents` (registrada na tarefa 3). Não há conferidor mecânico (10.1, decisão 3).

- [ ] **Step 4:** testes passam; `npm test` verde.

- [ ] **Step 5: Commit** `feat(metodo): skill escrita com as regras aprovadas (#4, #6)`.

### Task 3: Skill `documentar` e a `writing-for-agents`

Nível: alto

**Files:**
- Create: `nucleo/extensoes/metodo/skills/documentar/SKILL.md`
- Modify: `nucleo/extensoes/metodo/colecoes.json` (`agent-harness.skills.documentar`; `mattpocock-skills.skills["writing-for-agents"] = "skills/productivity/writing-for-agents"`)
- Modify: `teste/metodo-origem.test.mjs`, `teste/metodo-documentacao.test.mjs`
- Modify: `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md` (só se o teste de voz acusar, ou para citar a `documentar` na revisão)

**Interfaces:**
- Consumes: skill `escrita` (tarefa 2).
- Produces: skills `documentar` e `writing-for-agents` conhecidas por `skillsConhecidas`.

- [ ] **Step 1: Testes que falham.**
  - listas em `teste/metodo-origem.test.mjs`: `'writing-for-agents'` na `mattpocock-skills`; `'documentar'` no harness.
  - `a skill documentar tem passos na ordem`: frontmatter `name: documentar`; marcos `Leitor`, `Lugar`, `Escrita`, `Revisão`, `Pronto` em ordem; cita `` `escrita` `` e `` `writing-for-agents` ``.
  - `toda skill citada por uma skill do harness é conhecida`: para cada `SKILL.md` em `nucleo/extensoes/metodo/skills/*/`, `skillsCitadas(texto)` (de `nucleo/extensoes/metodo/citadas.mjs`) é subconjunto de `skillsConhecidas(colecoes)` mais `skillsNoLugar(trecho)`. O teste existente em `teste/metodo-principios.test.mjs` pula a coleção `agent-harness`; este cobre a lacuna (a `arquitetura` já cita `documentar`). Se uma skill antiga do harness falhar, registre no relatório e acerte o texto dela ou o teste com motivo.
  - `a documentar aponta para a escrita em vez de repetir as regras`: não casa `/20 palavras/` nem `/verbo de operação/`; casa `/`escrita`/`.
  - `a revisão da documentar é proporcional`: casa `/subagente/`, `/maior que um parágrafo/`, `/ajuste pequeno/`.
  - `as skills novas não põem objeto como sujeito de verbo de ação humana`: para `arquitetura`, `documentar`, `escrita/SKILL.md`, nenhuma linha fora de bloco cercado e fora de tabela casa `/\b(o|a|os|as) (documento|nota|tabela|seção|skill|arquivo|texto)s? (traz|trazem|mostra|mostram|diz|dizem|explica|explicam|fala|falam|ensina|ensinam)\b/i`.

- [ ] **Step 2:** testes falham.

- [ ] **Step 3: Escreva a skill** conforme a spec 6.2, 5.4 (revisão proporcional) e 10.4 (critério = `escrita`), e registre as duas entradas em `colecoes.json`.

- [ ] **Step 4:** testes passam; `npm test` verde. Confira a instalação numa pasta descartável: `git init` num diretório temporário, `node nucleo/bin/ah.mjs init` (veja README, "Laboratório"), ligue `extensoes.metodo`, rode `tools/ah metodo instalar` (cache `~/.cache/agent-harness/colecoes` com o commit fixado) e mostre `ls .claude/skills` com `arquitetura`, `documentar`, `escrita` e `writing-for-agents`. Sem rede e sem cache, registre e siga.

- [ ] **Step 5: Commit** `feat(metodo): skill documentar e writing-for-agents`.

### Task 4: Remissões à `escrita`

Nível: medio

**Files:**
- Modify: `nucleo/extensoes/metodo/skills/wiki-ingerir/SKILL.md`, `reuniao-ingerir/SKILL.md`, `wiki-conferir/SKILL.md`
- Modify: `nucleo/extensoes/wiki/formato.md` (seção "Convenções")
- Modify: `nucleo/extensoes/metodo/modelos/agents-metodo.md`
- Modify: `AGENTS.md` deste repositório (item "Textos")
- Modify: `teste/metodo-documentacao.test.mjs`

- [ ] **Step 1: Testes que falham** (`as remissões à escrita existem`): `wiki-ingerir` e `reuniao-ingerir` citam `` `escrita` `` no passo de escrita; `formato.md` não casa `/no estilo dos documentos do projeto/` e cita a `escrita`; `wiki-conferir` cita a `escrita` como item sem falha (casa `/sem (valor de )?falha|não (é|conta como) falha/`); `agents-metodo.md` casa `/spec, plano, relatório, ADR, glossário e ticket/` e `` /`escrita`/ ``, e o trecho continua curto (teste existente); `AGENTS.md` da raiz, item "Textos", cita `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`.
- [ ] **Step 2:** falham.
- [ ] **Step 3:** edite, uma frase por remissão. Se um teste existente da wiki fixar o texto antigo, atualize-o.
- [ ] **Step 4:** `npm test` verde.
- [ ] **Step 5: Commit** `feat(metodo): textos do método e da wiki seguem a skill escrita`.

### Task 5: Pontos de entrada no `metodo.md`

Nível: alto

**Files:**
- Modify: `nucleo/extensoes/metodo/modelos/metodo.md`
- Modify: `teste/metodo-principios.test.mjs:86` (lista de Spec e plano)
- Modify: `teste/metodo-documentacao.test.mjs`

**Interfaces:**
- Consumes: skills `arquitetura`, `escrita`, `documentar`, `writing-for-agents` registradas (tarefas 1 a 3).

- [ ] **Step 1: Testes que falham.**
  - `teste/metodo-principios.test.mjs:86`: `'### Spec e plano'` passa a `['arquitetura', 'brainstorming', 'domain-modeling', 'grilling', 'writing-plans']`. As demais listas não mudam (a `documentar` fica fora das linhas **Skills:**).
  - `o metodo.md sugere criar a arquitetura na triagem`: a seção `## Antes da trilha: triar` casa `/docs\/arquitetura\/README\.md/` e `` /`arquitetura`/ `` e `/ticket/`.
  - `na Spec e plano, o plano traz a tarefa de arquitetura`: a seção `### Spec e plano` casa `/docs\/arquitetura\//` e `/spec diz por que/` (ou forma equivalente que o teste fixe: a exceção quando a visão de conjunto não muda).
  - `a documentação anda junto com o código em todas as trilhas`: a seção `## Ajustes do harness às skills` casa `/junto com o código/` e `` /`documentar`/ ``.
  - `textos sob skills de terceiros seguem a escrita`: a mesma seção cita `` `escrita` `` (spec 10.4).
  - `a tabela tem as linhas de arquitetura e documentação`: há linha de tabela que começa por `| Arquitetura do sistema |` citando `` `arquitetura` `` e linha que começa por `| Documentação |` citando `` `documentar` `` e `` `writing-for-agents` ``, cada uma com quatro colunas preenchidas.
  - O teste existente de tamanho (até 160 linhas) continua.

- [ ] **Step 2:** testes falham.

- [ ] **Step 3: Edite o `metodo.md`** conforme a spec, 5.4 (três pontos e o parágrafo "Tamanho e listas"). O item da triagem segue o modelo do item da identidade visual, em uma linha: sugestão, frente com Plano de partida, resposta registrada no ticket, o "não" não volta. Se passar de 160 linhas, enxugue a linha "Vocabulário e arquitetura" da tabela.

- [ ] **Step 4:** `npm test` verde; `wc -l nucleo/extensoes/metodo/modelos/metodo.md` ≤ 160.

- [ ] **Step 5: Commit** `feat(metodo): arquitetura e documentação nas trilhas`.

### Task 6: Documentos do repositório

Nível: medio

**Files:**
- Modify: `README.md:62` (seis → oito skills do harness, lista com `arquitetura` e `documentar`)
- Modify: `docs/guia/comecar.md:74` (exemplo do parcelado: a tarefa de atualizar `docs/arquitetura/` entra no plano)
- Modify: `docs/referencia/comandos.md` só se algum trecho listar as skills instaladas (procure `wiki-ingerir` e `preparar-projeto`); comando nenhum muda.

- [ ] **Step 1:** `grep -rn "seis skills\|preparar-projeto\`, \`orquestrar\`" README.md docs/ --include=*.md | grep -v superpowers` para achar as listas.
- [ ] **Step 2:** edite; os testes do guia (`teste/metodo-principios.test.mjs`, "toda skill citada no guia…") continuam verdes.
- [ ] **Step 3:** `npm test` verde; varre-termos 0; commit `docs: skills de arquitetura e documentação no README e no guia`.

### Task 7: Ensaio e registro

Nível: alto

**Files:**
- Create: `docs/superpowers/plans/2026-12-07-documentacao-no-metodo-registro.md`

- [ ] **Step 1: Loja descartável** no scratchpad da sessão (fora do repositório): um projeto Node pequeno com dois componentes (`src/catalogo/`, `src/pedidos/`), uma integração externa simulada (`src/pagamento/cliente.mjs`, chamada HTTP a um provedor fictício), `GLOSSARY.md` com dois termos e um ADR em `docs/adr/0001-pagamento-externo.md`. Commit inicial.
- [ ] **Step 2: Escritor sem contexto.** Subagente novo recebe só: o caminho da loja, o texto de `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md` e de `documentar/SKILL.md`, e o pedido "crie a documentação de arquitetura deste projeto seguindo a skill arquitetura". Sem a spec nem este plano.
- [ ] **Step 3: Conferência.** Cada caminho citado em `docs/arquitetura/README.md` existe (comando e saída); os blocos Mermaid são `flowchart`/`sequenceDiagram`; o documento aponta para o glossário e o ADR sem repeti-los; o escritor fez a revisão da `documentar` e registrou o resultado.
- [ ] **Step 3b: Escrita com a skill (spec 10.5).** Outro subagente sem contexto recebe a `escrita` e escreve, na loja, um artigo de wiki curto sobre o pagamento e uma spec curta de "cupom de desconto". Conferência contra a lista da regra 8, com contagens (frases acima de 20 e de 25 palavras, ponto e vírgula em prosa, objeto como sujeito de verbo de ação humana).
- [ ] **Step 4: Revisor sem contexto.** Outro subagente aplica a lista de revisão da `documentar` ao documento produzido e relata.
- [ ] **Step 5: Consertos.** O que o ensaio mostrou que falta nas skills vira conserto nas skills (com teste, se for regra) ou pendência no registro, com o motivo.
- [ ] **Step 6: Registro** com: commits por tarefa, desvios do plano e por quê, resultado do ensaio (o que saiu, contagens, trechos), pendências (abaixo) e a verificação final.
- [ ] **Step 7:** `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0; commit do registro.

Pendências conhecidas para o registro:

- Conferência mecânica das regras (`confere.mjs` ou `tools/ah escrita conferir`): adiada por decisão do autor (spec 10.1).
- Revisão de todos os textos já escritos sob as regras: frente própria depois deste ramo (spec 10.1).
- Item do `doctor` que avise caminho citado em `docs/arquitetura/README.md` que não existe mais (spec 5.5).
- `revisao-por-criterio` como opção para o manual do método (#5).
- Ensaio com agente instalado (`claude -p` no laboratório), que pede login de laboratório e depende do autor.
