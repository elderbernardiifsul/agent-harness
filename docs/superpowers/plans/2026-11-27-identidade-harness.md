# Identidade, frente harness: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a extensão `identidade` do harness (comandos `versoes`, `instalar`, `conferir`, `cores` e as verificações do `doctor`), a skill `identidade`, o passo "Identidade visual" na preparação e a documentação, com a versão 0.4.0.

**Architecture:** extensão da interface v1 em `nucleo/extensoes/identidade/`, sem mexer no núcleo. A extensão não reimplementa o instalador: resolve a origem (caminho local direto, ou clone completo próprio no cache), extrai o `ferramentas/instalar.mjs` e o `ferramentas/conferir-cores.mjs` **da tag pedida** com `git show` e os executa com `node`. O `doctor` não executa nada da origem: confere a trava em Node. Os testes montam um repositório de identidade falso com uma cópia do instalador real.

**Tech Stack:** Node 22+, módulos ES, sem dependências, `node:test`, repositórios descartáveis de `teste/apoio/repo.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-27-identidade-design.md`, seções 8 (menos 8.1 e 8.2) e 9. Registro da orquestração: `2026-11-27-identidade-orquestracao.md`.

## Global Constraints

- Interface v1 (`docs/extensoes/interface.md`); nenhum arquivo de `nucleo/` fora de `nucleo/extensoes/identidade/`, `nucleo/extensoes/metodo/` (só os itens desta frente) e `nucleo/versao.mjs`.
- Toda recusa: `throw new ctx.ErroDeUso('<motivo>\nPróximo passo: <o que fazer>')`.
- Nenhum teste usa rede; origem remota é simulada por um repositório nu local acessado por `file://`.
- Antes de cada commit: `npm test` verde e `node ferramentas/varre-termos.mjs` com código 0 (código 2: pare e avise o orquestrador). Ao fim: `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com 0.
- Textos em português; exemplos com a loja, Ana Souza, Carla.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Origem relativa no `config.json` resolvida a partir da `ctx.cwd` e não da `ctx.raiz` (worktree de frente): esperado, sempre relativa à `ctx.raiz`.
2. Tag movida na origem depois do primeiro `instalar`: esperado, o `fetch --tags --force` a traz e o `conferir` sai com 1.
3. `instalar` que falha no instalador deixando o `config.json` com a versão nova: esperado, config intacta (gravada só com código 0).
4. `config.json` com outras chaves e extensões: esperado, regravado com todas preservadas e só `extensoes.identidade.versao` mudada.
5. Arquivo da identidade com CRLF no Windows: esperado, o `doctor` aceita (hash do conteúdo ou do conteúdo com CRLF → LF), como o instalador.

---

### Task 1: esqueleto, configuração, origem e `versoes`

**Files:**
- Create: `nucleo/extensoes/identidade/extensao.mjs`, `nucleo/extensoes/identidade/origem.mjs`
- Create: `teste/apoio/identidade-falsa.mjs`, `teste/apoio/identidade/instalar.mjs` (cópia literal de `~/projetos/agent-harness-identidade/ferramentas/instalar.mjs` na tag `v0.1.0`, com uma linha de cabeçalho dizendo de onde veio), `teste/apoio/identidade/conferir-cores.mjs` (falso: sai com 1 e imprime `arquivo:linha` para cada `#[0-9a-f]{6}` fora das pastas de `--ignorar`; sai com 0 sem achado)
- Test: `teste/identidade-config.test.mjs`, `teste/identidade-origem.test.mjs`

**Interfaces:**
- Produces: `validarConfig(c) -> null | string`; `resolverOrigem(ctx) -> {dir, local: boolean}` (local: `path.resolve(ctx.raiz, origem)` quando a origem não tem `://` nem forma `usuario@host:`; remota: `<cache>/identidade/<sha256(origem).slice(0,16)>`, clonada se faltar, e `git fetch --tags --force --prune origin` a cada chamada); `dirDoCacheDaIdentidade(env, plataforma, casa) -> string` (`AH_CACHE` → `path.resolve(AH_CACHE, 'identidade')`; senão a regra de plataforma de `metodo/origem.mjs` com `agent-harness/identidade`); `tags(dir) -> string[]` (só `vN.N.N`, ordenadas por semver, mais nova primeiro); `extrairFerramenta(dir, tag, arquivo) -> caminho temporário`.
- `criarIdentidadeFalsa({ tags: ['v0.1.0', 'v0.2.0'] }) -> { dir, url, limpar(), moverTag(tag) }` em `teste/apoio/identidade-falsa.mjs`: repositório com `dist/identidade.css`, `dist/identidade.json`, `dist/marca/simbolo.svg` (subpasta), `ferramentas/instalar.mjs` e `ferramentas/conferir-cores.mjs` copiados de `teste/apoio/identidade/`, um commit por tag com o conteúdo do CSS mudando, e um clone nu ao lado (`url` = `file://…`).

- [ ] **Step 1: testes de `validarConfig`**: aceita `{origem: 'x'}`; aceita `versao: 'v1.2.3'` e `destino: 'ui/identidade'`; recusa, com o nome do campo no texto: sem `origem`, `origem: ''`, campo desconhecido, `versao: '1.2.3'`, `destino` absoluto, com `..`, e igual a `.git`, `.harness`, `tools`, `.claude`, `.agents`, `.opencode` (ou começando por eles com `/`).
- [ ] **Step 2: testes da origem**: caminho relativo resolvido pela raiz mesmo com `cwd` num worktree; remota clonada no cache com `AH_CACHE`; segunda chamada não clona de novo e traz uma tag nova; `moverTag` na origem aparece depois do fetch; `tags()` ordena `v0.10.0` antes de `v0.9.0`; `extrairFerramenta` devolve o arquivo da tag, não o da ponta.
- [ ] **Step 3: teste de `ah identidade versoes`** (pelo `ah` do projeto de teste, como nos testes do `metodo`): lista as tags, mais nova primeiro, e marca `(instalada)` a da `identidade.trava.json`; sem tag na origem, recusa com `Faça:` dizendo para criar a primeira tag no repositório de identidade.
- [ ] **Step 4: ver falhar; implementar; ver passar.** O comando `identidade` analisa o subcomando como o `metodo` (`extensao.mjs`, `USO`, recusa de subcomando e opção desconhecidos), `requisitos: { sessao: false }`.
- [ ] **Step 5: commit** `feat(identidade): extensão, configuração, origem e ah identidade versoes`.

### Task 2: `instalar` e `conferir`

**Files:**
- Create: `nucleo/extensoes/identidade/instalar.mjs`
- Modify: `nucleo/extensoes/identidade/extensao.mjs`
- Test: `teste/identidade-instalar.test.mjs`

**Interfaces:**
- Consumes: Task 1.
- Produces: `instalar(ctx, {versao, forcar}) -> codigo`; `conferir(ctx) -> codigo`; `gravarVersao(raiz, versao)` (lê `.harness/config.json`, troca só `extensoes.identidade.versao`, regrava com 2 espaços e `\n` final).

- [ ] **Step 1: testes**:
  - `instalar --versao v0.1.0` copia o `dist/` da tag para `identidade/` (com a subpasta `marca/`), grava `identidade.trava.json`, grava `versao: "v0.1.0"` na config preservando as outras chaves e extensões, e imprime os passos do commit com `identidade identidade.trava.json .harness/config.json` (via `passosDoCommit` de `nucleo/comandos/init.mjs`, base `ctx.configDoProjeto.git.base ?? 'dev'`);
  - sem `--versao` e sem versão na config: recusa listando as tags;
  - sem `--versao`, com versão na config: instala a da config;
  - `destino` da config respeitado;
  - arquivo instalado editado à mão e novo `instalar --versao v0.2.0`: código 1, a mensagem do instalador repassada, `Faça:` com `tools/ah identidade instalar --forcar` e a frase sobre levar a mudança aos tokens; config **ainda** com `v0.1.0`; com `--forcar`, instala;
  - tag inexistente: código 1, `Faça: tools/ah identidade versoes`, config intacta;
  - `conferir`: 0 depois de instalar; 1 depois de editar um arquivo, de apagar um, de acrescentar um na pasta, e depois de `moverTag('v0.1.0')` na origem.
- [ ] **Step 2: ver falhar; implementar; ver passar.** O instalador roda por `node <temporário>/instalar.mjs <raiz> --versao <v> --origem <dir> --destino <d> [--forcar]` (ou `--conferir --versao <v> --origem <dir>`), com `ctx.env`, saída repassada por `ctx.escrever`/`ctx.avisar`; o temporário é apagado no fim.
- [ ] **Step 3: commit** `feat(identidade): ah identidade instalar e conferir`.

### Task 3: `cores`

**Files:**
- Modify: `nucleo/extensoes/identidade/extensao.mjs` (e um `cores.mjs` se passar de umas 30 linhas)
- Test: `teste/identidade-cores.test.mjs`

- [ ] **Step 1: testes**: projeto com `src/app.css` contendo `#ff8800` → código 1 e `src/app.css:<linha>` na saída; o mesmo hex dentro de `identidade/` (o destino) não conta; `ah identidade cores src` limita à pasta; sem versão instalada nem na config, recusa com `Faça: tools/ah identidade instalar --versao <tag>`; tag sem `ferramentas/conferir-cores.mjs` (crie uma tag assim na identidade falsa): recusa dizendo que essa versão da identidade não tem o conferidor e que a `v0.2.0` do modelo tem.
- [ ] **Step 2: ver falhar; implementar; ver passar.** Roda o `conferir-cores.mjs` da versão da trava (ou da config) com `<pasta> --ignorar <destino>`.
- [ ] **Step 3: commit** `feat(identidade): ah identidade cores`.

### Task 4: verificações do `doctor`

**Files:**
- Create: `nucleo/extensoes/identidade/doctor.mjs`
- Modify: `nucleo/extensoes/identidade/extensao.mjs`
- Test: `teste/identidade-doctor.test.mjs`

**Interfaces:**
- Produces: `verificacoes` com dois itens: `Identidade igual à trava` e `Origem da identidade`.

- [ ] **Step 1: testes** (pelo `tools/ah doctor` do projeto de teste, lendo as linhas dos itens):
  - nada instalado: aviso com `Faça: tools/ah identidade instalar --versao <tag>`;
  - instalado e intacto: ok;
  - arquivo editado, apagado ou sobrando no destino: falha, com `tools/ah identidade conferir` no conserto;
  - arquivo instalado convertido para CRLF: ok;
  - config com `v0.2.0` e trava com `v0.1.0`: aviso com `tools/ah identidade instalar`;
  - origem local que não existe: aviso; origem remota: ok sem tocar na rede (o teste usa uma URL `file://` inexistente e confere que o item não falha);
  - o `doctor` não executa nada da origem: com o `instalar.mjs` da identidade falsa trocado por um que grava um arquivo-sentinela, o sentinela não aparece depois do `doctor`.
- [ ] **Step 2: ver falhar; implementar; ver passar.** A forma da trava (`versao`, `commit`, `destino`, `arquivos: {nome: sha256}`) está no `instalar.mjs` copiado em `teste/apoio/identidade/`; a regra do CRLF também.
- [ ] **Step 3: commit** `feat(identidade): verificações do doctor sem rede`.

### Task 5: skill, preparação, documentação e versão

**Files:**
- Create: `nucleo/extensoes/metodo/skills/identidade/SKILL.md`
- Modify: `nucleo/extensoes/metodo/colecoes.json` (`agent-harness.skills` ganha `identidade`; `agent-harness.extensoes` mapeia `identidade` → `identidade`), `nucleo/extensoes/metodo/skills/preparar-projeto/SKILL.md`, `nucleo/extensoes/metodo/modelos/metodo.md`, `README.md` (passo novo, seção "Situação", mapa), `AGENTS.md` (mapa), `docs/referencia/comandos.md` (seção `identidade`, depois das extensões do método na ordem da tabela), `docs/guia/comecar.md`, `nucleo/versao.mjs` e `package.json` (0.4.0)
- Test: `teste/metodo-textos.test.mjs` (passos renumerados e marcos do passo novo), `teste/identidade-skill.test.mjs`

- [ ] **Step 1: testes de texto**:
  - o README tem o passo "Identidade visual (opcional)" depois de "Ligar o método", com, nesta ordem, `--template elderbernardiifsul/agent-harness-identidade`, `v0.1.0`, `tools/ah metodo instalar`, `tools/ah identidade instalar`; os passos seguintes renumerados e o teste existente ajustado;
  - a descrição (frontmatter) da `preparar-projeto` contém "identidade visual"; o corpo aponta para o passo do README;
  - a skill `identidade` existe, tem frontmatter `name: identidade` e `description` com "identidade visual", cita `trocar-a-identidade.md`, `AGENTS.md` do repositório de identidade e `docs/normas/`, pede o "sim" do aluno antes de executar o instalador de uma origem nova, e recomenda URL em vez de caminho local na config;
  - `colecoes.json` mapeia a skill à extensão; um `metodo instalar` com a extensão ligada instala a skill nas pastas dos agentes, e sem ela, não (siga o teste análogo da `orquestrar`);
  - o modelo do `metodo.md` tem a linha condicional sobre a extensão `identidade`;
  - `comandos.md` tem a seção `identidade` com os quatro subcomandos e os itens do `doctor`.
- [ ] **Step 2: ver falhar; escrever; ver passar.** A skill diz o resultado, não a ferramenta, e não repete o README nem o repositório de identidade: aponta.
- [ ] **Step 3: versão 0.4.0** em `nucleo/versao.mjs` e `package.json`; "Situação" do README diz o que a 0.4.0 trouxe e o que falta.
- [ ] **Step 4: `verifica.mjs`** com os dois Node, código 0.
- [ ] **Step 5: commit** `feat(identidade): skill, passo na preparação, referência e versão 0.4.0`.
