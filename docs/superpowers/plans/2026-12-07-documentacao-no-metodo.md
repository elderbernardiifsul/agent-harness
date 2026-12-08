# Documentação de arquitetura e escrita de documentação no método: plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o método instalado ganha as skills `arquitetura` e `documentar` (do harness, sempre instaladas) e a `writing-for-agents` (coleção do Matt Pocock), com as regras de quando entram no `metodo.md`.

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

1. Skill citada em código inline nas skills novas que não existe em `colecoes.json` nem na tabela "No lugar": o teste de citadas das skills instaladas (`teste/metodo-principios.test.mjs`, "toda skill citada por uma skill instalada…") acusa; rode-o depois das tarefas 1 e 2.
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

### Task 2: Skill `documentar` e a `writing-for-agents`

Nível: alto

**Files:**
- Create: `nucleo/extensoes/metodo/skills/documentar/SKILL.md`
- Modify: `nucleo/extensoes/metodo/colecoes.json` (`agent-harness.skills.documentar`; `mattpocock-skills.skills["writing-for-agents"] = "skills/productivity/writing-for-agents"`)
- Modify: `teste/metodo-origem.test.mjs:42-43`
- Modify: `teste/metodo-documentacao.test.mjs`

**Interfaces:**
- Consumes: `teste/metodo-documentacao.test.mjs` da tarefa 1.
- Produces: skills `documentar` (harness) e `writing-for-agents` (coleção), conhecidas por `skillsConhecidas`.

- [ ] **Step 1: Testes que falham.**
  - `teste/metodo-origem.test.mjs`: `'writing-for-agents'` na lista da `mattpocock-skills`; `'documentar'` na lista do harness.
  - `a skill documentar tem passos na ordem`: frontmatter com `name: documentar`; os marcos `Leitor`, `Lugar`, `Escrita`, `Revisão`, `Pronto` em ordem; cita `` `writing-for-agents` ``.
  - `a documentar traz o critério de voz do autor`: casa `/estar em|está em|estão em/`, `/voz passiva/`, `/verbo de operação/`, `/[Tt]ítulos?[^.]*(sumário|resumo)/s`, `/frase de efeito/`.
  - `a revisão da documentar é proporcional`: casa `/subagente/`, `/maior que um parágrafo/` e `/ajuste pequeno/`.
  - `as skills novas não põem objeto como sujeito de verbo de ação humana`: para `arquitetura` e `documentar`, nenhuma linha fora de bloco cercado casa `/\b(o|a|os|as) (documento|nota|tabela|seção|skill|arquivo|texto)s? (traz|trazem|mostra|mostram|diz|dizem|explica|explicam|fala|falam|ensina|ensinam)\b/i`.

- [ ] **Step 2:** os testes falham.

- [ ] **Step 3: Escreva a skill** conforme a spec, seções 5.3 e 6.2 (revisão proporcional da 5.4), e registre as duas entradas em `colecoes.json`. O critério de texto fica numa seção própria ("Critério do texto"), para a #6 trocá-la depois por um ponteiro. Revisão do texto por subagente, como na tarefa 1.

- [ ] **Step 4:** testes passam; `npm test` verde. Confira a instalação numa pasta descartável: o teste de instalação da suíte usa coleção falsa, então rode à mão `node nucleo/bin/ah.mjs init` num repositório git temporário (siga `teste/apoio/` ou o README, "Laboratório"), ligue `extensoes.metodo`, rode `tools/ah metodo instalar` (usa a cache `~/.cache/agent-harness/colecoes`, já com o commit fixado) e mostre `ls .claude/skills` com `arquitetura`, `documentar` e `writing-for-agents`. Se a instalação pedir rede e ela não houver, registre e siga.

- [ ] **Step 5: Commit** `feat(metodo): skill documentar e writing-for-agents`.

### Task 3: Pontos de entrada no `metodo.md`

Nível: alto

**Files:**
- Modify: `nucleo/extensoes/metodo/modelos/metodo.md`
- Modify: `teste/metodo-principios.test.mjs:86` (lista de Spec e plano)
- Modify: `teste/metodo-documentacao.test.mjs`

**Interfaces:**
- Consumes: skills `arquitetura`, `documentar`, `writing-for-agents` registradas (tarefas 1 e 2).

- [ ] **Step 1: Testes que falham.**
  - `teste/metodo-principios.test.mjs:86`: `'### Spec e plano'` passa a `['arquitetura', 'brainstorming', 'domain-modeling', 'grilling', 'writing-plans']`. As demais listas não mudam (a `documentar` fica fora das linhas **Skills:**).
  - `o metodo.md sugere criar a arquitetura na triagem`: a seção `## Antes da trilha: triar` casa `/docs\/arquitetura\/README\.md/` e `` /`arquitetura`/ `` e `/ticket/`.
  - `na Spec e plano, o plano traz a tarefa de arquitetura`: a seção `### Spec e plano` casa `/docs\/arquitetura\//` e `/spec diz por que/` (ou forma equivalente que o teste fixe: a exceção quando a visão de conjunto não muda).
  - `a documentação anda junto com o código em todas as trilhas`: a seção `## Ajustes do harness às skills` casa `/junto com o código/` e `` /`documentar`/ ``.
  - `a tabela tem as linhas de arquitetura e documentação`: há linha de tabela que começa por `| Arquitetura do sistema |` citando `` `arquitetura` `` e linha que começa por `| Documentação |` citando `` `documentar` `` e `` `writing-for-agents` ``, cada uma com quatro colunas preenchidas.
  - O teste existente de tamanho (até 160 linhas) continua.

- [ ] **Step 2:** testes falham.

- [ ] **Step 3: Edite o `metodo.md`** conforme a spec, 5.4 (três pontos e o parágrafo "Tamanho e listas"). O item da triagem segue o modelo do item da identidade visual, em uma linha: sugestão, frente com Plano de partida, resposta registrada no ticket, o "não" não volta. Se passar de 160 linhas, enxugue a linha "Vocabulário e arquitetura" da tabela.

- [ ] **Step 4:** `npm test` verde; `wc -l nucleo/extensoes/metodo/modelos/metodo.md` ≤ 160.

- [ ] **Step 5: Commit** `feat(metodo): arquitetura e documentação nas trilhas`.

### Task 4: Documentos do repositório

Nível: medio

**Files:**
- Modify: `README.md:62` (seis → oito skills do harness, lista com `arquitetura` e `documentar`)
- Modify: `docs/guia/comecar.md:74` (exemplo do parcelado: a tarefa de atualizar `docs/arquitetura/` entra no plano)
- Modify: `docs/referencia/comandos.md` só se algum trecho listar as skills instaladas (procure `wiki-ingerir` e `preparar-projeto`); comando nenhum muda.

- [ ] **Step 1:** `grep -rn "seis skills\|preparar-projeto\`, \`orquestrar\`" README.md docs/ --include=*.md | grep -v superpowers` para achar as listas.
- [ ] **Step 2:** edite; os testes do guia (`teste/metodo-principios.test.mjs`, "toda skill citada no guia…") continuam verdes.
- [ ] **Step 3:** `npm test` verde; varre-termos 0; commit `docs: skills de arquitetura e documentação no README e no guia`.

### Task 5: Ensaio e registro

Nível: alto

**Files:**
- Create: `docs/superpowers/plans/2026-12-07-documentacao-no-metodo-registro.md`

- [ ] **Step 1: Loja descartável** no scratchpad da sessão (fora do repositório): um projeto Node pequeno com dois componentes (`src/catalogo/`, `src/pedidos/`), uma integração externa simulada (`src/pagamento/cliente.mjs`, chamada HTTP a um provedor fictício), `GLOSSARY.md` com dois termos e um ADR em `docs/adr/0001-pagamento-externo.md`. Commit inicial.
- [ ] **Step 2: Escritor sem contexto.** Subagente novo recebe só: o caminho da loja, o texto de `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md` e de `documentar/SKILL.md`, e o pedido "crie a documentação de arquitetura deste projeto seguindo a skill arquitetura". Sem a spec nem este plano.
- [ ] **Step 3: Conferência.** Cada caminho citado em `docs/arquitetura/README.md` existe (comando e saída); os blocos Mermaid são `flowchart`/`sequenceDiagram`; o documento aponta para o glossário e o ADR sem repeti-los; o escritor fez a revisão da `documentar` e registrou o resultado.
- [ ] **Step 4: Revisor sem contexto.** Outro subagente aplica a lista de revisão da `documentar` ao documento produzido e relata.
- [ ] **Step 5: Consertos.** O que o ensaio mostrou que falta nas skills vira conserto nas tarefas 1 e 2 (com teste, se for regra) ou pendência no registro, com o motivo.
- [ ] **Step 6: Registro** com: commits por tarefa, desvios do plano e por quê, resultado do ensaio (o que saiu, contagens, trechos), pendências (abaixo) e a verificação final.
- [ ] **Step 7:** `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0; commit do registro.

Pendências conhecidas para o registro:

- #6: trocar a seção "Critério do texto" da `documentar` por um ponteiro para a skill de escrita, quando ela existir.
- Item do `doctor` que avise caminho citado em `docs/arquitetura/README.md` que não existe mais (spec 5.5).
- `revisao-por-criterio` como opção para o manual do método (#5).
- Ensaio com agente instalado (`claude -p` no laboratório), que pede login de laboratório e depende do autor.
