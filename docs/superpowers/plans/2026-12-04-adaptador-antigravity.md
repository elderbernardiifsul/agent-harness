# Adaptador do Antigravity: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o harness passa a ter adaptador para o Antigravity (`agy` e IDE): travas no `PreToolUse`, resumo no `SessionStart`, sessão pelo id-raiz da conversa, instalação em `.agents/hooks.json` e aviso visível quando os ganchos não rodam.

**Architecture:** módulo `nucleo/adaptadores/antigravity.mjs` no molde do `claude-code.mjs`, registrado em `registro.mjs`; o núcleo ganha o campo `processoCompartilhado` no evento `inicio` (não encerra as outras sessões do processo) e a marca do último gancho (`<id>.gancho`), usada por `doctor` e `whoami` para avisar quando os ganchos não rodam; a instalação dos ganchos sai do `init` para uma tabela por agente (`nucleo/lib/ganchos.mjs`), usada também por `doctor` e `atualizar`.

**Tech Stack:** Node 22+, módulos ES, sem dependências; `node:test`; `agy` 1.5.24 no ensaio.

**Spec:** `docs/superpowers/specs/2026-12-04-adaptador-antigravity-design.md` (issue #3). Roteiro de adaptação: `docs/agentes/escrever-um-adaptador.md`, `docs/agentes/contrato.md`, `docs/agentes/provar.md`.

## Global Constraints

- Node 22 ou mais novo, módulos ES, sem dependências externas. Testes primeiro (veja falhar antes do conserto); nenhum teste usa rede real.
- Ramo `adaptador-antigravity` (a partir da `dev`). Sem push e sem merge na `dev` sem ordem do autor.
- Antes de cada commit: `npm test` verde e `node ferramentas/varre-termos.mjs` com código 0. No fim: `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0.
- Textos em português; exemplos inventados (a loja, Ana Souza, Carla). Eventos gravados anonimizados: sessão `00000000-0000-4000-8000-000000000001` (subagente: `…0002`), pasta `/tmp/loja`, sem nome de pessoa, de máquina ou caminho real.
- Toda recusa diz o motivo e o que fazer (`Recusado (Tn): …` + `Faça: …`).
- Mudança de comportamento atualiza `docs/referencia/comandos.md` na mesma tarefa.
- Código curto e legível por um concluinte de Ciência da Computação; comentários em português dizendo o porquê.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Rodar o `agy` desta máquina (acesso por SSH): `env -u SSH_CONNECTION -u SSH_CLIENT -u SSH_TTY -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE_SESSION_ID -u CLAUDE_CODE_ENTRYPOINT -u CLAUDE_PROJECT_DIR -u CLAUDE_CODE_CHILD_SESSION agy -p "<pedido>" --mode accept-edits --settings '{"permissions":{"allow":["command(<cmd>)"]}}' --output-format json`. Nunca `--dangerously-skip-permissions`.

## Review Focus

1. Ferramenta fora do seletor que chega ao gancho (o usuário editou o `matcher` para `""`): tem de ser recusa (erro de entrada), nunca permissão silenciosa. Teste na Tarefa 1.
2. `ANTIGRAVITY_SOURCE_METADATA` que não é JSON, ou sem `rootConversationId`, ou com id que não serve de nome de arquivo: cai para `ANTIGRAVITY_CONVERSATION_ID`, sem exceção. Teste na Tarefa 3.
3. `.agents/hooks.json` de outra ferramenta com conteúdo próprio (outros ganchos nomeados) ou inválido (não é JSON; `agent-harness` que não é objeto): o `init` preserva os outros e recusa o inválido sem gravar nada. Teste na Tarefa 5.
4. Sessão que existe (criada pelo `whoami` ou por um gancho de horas atrás) mas sem gancho recente: o aviso aparece; com gancho de segundos atrás, não. Teste na Tarefa 4.
5. `Stop` com `continuationActive: true` (o agente já está continuando por pedido de outro gancho): a saída continua `{}`, sem `decision`, para não prender o agente num laço. Teste na Tarefa 1.

---

### Task 1: Eventos gravados e o módulo do adaptador

**Files:**
- Create: `teste/eventos-gravados/antigravity/{inicio,inicio-subagente,pre-run-command,pre-write-file,pre-edit-file,stop}.json`
- Create: `teste/eventos-gravados/antigravity/exemplos.mjs`
- Create: `nucleo/adaptadores/antigravity.mjs`
- Create: `modelos/antigravity/ganchos.json`
- Modify: `nucleo/adaptadores/registro.mjs` (só `ADAPTADORES`)
- Test: `teste/antigravity.test.mjs` (novo), `teste/contrato-adaptadores.test.mjs` (já existe; roda o contrato)

**Interfaces:**
- Produces (exportações de `nucleo/adaptadores/antigravity.mjs`):
  - `AGENTE = 'antigravity'`
  - `EVENTOS_ENTREGUES = ['inicio', 'sinal', 'antes']`
  - `traduzirEntrada(json) -> evento | null` (lança `ErroDeEntrada` com `tipo`)
  - `traduzirSaida(evento, resposta) -> {saida, erro, codigo}`
  - `tipoProvavel(entrada) -> 'inicio'|'sinal'|'antes'|'desconhecido'`
  - `acaoLeniente(json) -> acao | null`
  - `sessaoNoAmbiente(env) -> string | null` (usada na Tarefa 3)
  - `superficie(env) -> string | null` (`env.ANTIGRAVITY_LS_VERSION` ou `null`; usada na Tarefa 4)
  - `FACA_SEM_GANCHO = 'abra o projeto no agy (o CLI do Antigravity) ou confira os ganchos com /hooks; depois rode tools/ah doctor'` (usada na Tarefa 4)
- O evento `inicio` sai com `processoCompartilhado: true` (o núcleo passa a usá-lo na Tarefa 2).

- [ ] **Step 1: Gravar o `edit_file` que falta**

A sondagem gravou `SessionStart`, `SessionStart` de subagente, `PreToolUse` de `run_command` e de `write_file`, e `Stop` (`/tmp/claude-1000/s/890148775452/scratchpad/sonda-agy/eventos*.jsonl`, se ainda existir). Falta um `edit_file`. Num repositório descartável (`mktemp -d`, `git init`, um commit, um `nota.txt` com `oi`), instale em `.agents/hooks.json` um espião que grava a entrada e permite tudo:

```json
{ "sonda": { "PreToolUse": [{ "matcher": "", "hooks": [{ "type": "command", "command": "cat >> /<tmp>/eventos.jsonl; echo >> /<tmp>/eventos.jsonl; echo '{\"decision\":\"allow\"}'" }] }] } }
```

Rode o `agy` (forma em Global Constraints) com o pedido `Use a ferramenta de edição de arquivo (edit_file) para trocar oi por olá em nota.txt.` Se o arquivo da sondagem não existir mais, grave do mesmo modo os outros cinco eventos (`SessionStart` com qualquer pedido; `run_command` com `git push origin main`; `write_file`; subagente com `invoke_subagent`; `Stop` vem em todo turno).

Expected: uma linha com `"name":"edit_file"` e `"Path"` absoluto em `toolCall.args`. Se o agente usar outro nome de ferramenta para editar, registre o nome no relato da tarefa e leve-o ao seletor (Step 7) e a `EDICOES` (Step 5).

- [ ] **Step 2: Escrever os seis JSON anonimizados**

Um objeto por arquivo, com os campos como o agente mandou (camelCase). Trocas: `conversationId` e `rootConversationId` por `00000000-0000-4000-8000-000000000001` (no `inicio-subagente.json`, `conversationId` `…0002` e `rootConversationId` `…0001`); `cwd` e `workspacePaths` por `/tmp/loja`; caminhos em `toolCall.args.Path` por `/tmp/loja/nota.txt`; `transcriptPath` e `artifactDirectoryPath` por `/tmp/agy/<…>`; `lastUserInput` por um pedido curto inventado; `toolCall.id` por `call_1`. No `pre-run-command.json`, `CommandLine` é `git push origin main`.

- [ ] **Step 3: Escrever `exemplos.mjs`**

Cópia de `teste/eventos-gravados/claude-code/exemplos.mjs` com os arquivos trocados. `ler(nome, cwd, troca)` também troca `workspacePaths: [cwd]`. Formato:

```js
inicio: { novo: ler('inicio.json', cwd) },                 // sem continuacao: o agente não informa origem
sinal: [ler('stop.json', cwd), ler('inicio-subagente.json', cwd)],
antes: {
  recusado: { entrada: ler('pre-run-command.json', cwd), comando: 'git push origin main' },
  permitido: { entrada: run('git status'), comando: 'git status' },
  edicao: { entrada: <pre-write-file.json com toolCall.args.Path = path.join(cwd, 'nota.txt')>, arquivo: path.join(cwd, 'nota.txt') },
},
invalidas: [
  { entrada: <pre-run-command.json com rootConversationId '../x' e conversationId '../x'>, tipo: 'antes' },
  { entrada: <pre-run-command.json com toolCall.name 'invoke_subagent'>, tipo: 'antes' },
],
```

`run(c)` = `pre-run-command.json` com `toolCall.args.CommandLine = c`. Sem `fim`.

- [ ] **Step 4: Escrever os testes próprios (falham)**

`teste/antigravity.test.mjs`, lendo os JSON gravados (com `cwd` trocado por uma pasta temporária que existe):

```js
test('a sessão é o id-raiz da conversa', () => {
  const e = a.traduzirEntrada(ler('pre-run-command.json', { rootConversationId: 'raiz-1', conversationId: 'filha-2' }));
  assert.equal(e.sessao, 'raiz-1');
});
test('sem rootConversationId, vale o conversationId', () => {
  const j = ler('pre-run-command.json'); delete j.rootConversationId;
  assert.equal(a.traduzirEntrada(j).sessao, '00000000-0000-4000-8000-000000000001');
});
test('começo de subagente é sinal da sessão-mãe, não começo', () => {
  const e = a.traduzirEntrada(ler('inicio-subagente.json'));
  assert.deepEqual([e.tipo, e.sessao], ['sinal', '00000000-0000-4000-8000-000000000001']);
});
test('começo da conversa-raiz: novo, com modelo e processo compartilhado', () => {
  const e = a.traduzirEntrada(ler('inicio.json'));
  assert.deepEqual([e.tipo, e.origem, typeof e.modelo, e.processoCompartilhado], ['inicio', 'novo', 'string', true]);
});
test('ferramenta fora do seletor é recusa (erro de entrada no antes)', () => {
  for (const nome of ['invoke_subagent', 'read_file', 'call_mcp_tool']) {
    assert.throws(() => a.traduzirEntrada(ler('pre-run-command.json', { toolCall: { name: nome, args: {} } })), e => e.tipo === 'antes');
  }
});
test('run_command: comando posix (fora do Windows) e args.Cwd absoluto no lugar do cwd do topo', () => {
  const e = a.traduzirEntrada(ler('pre-run-command.json'));
  assert.equal(e.acao.comando, 'git push origin main');
  if (process.platform !== 'win32') assert.equal(e.acao.shell, 'posix');
  const outra = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-cwd-'));
  const j = ler('pre-run-command.json'); j.toolCall.args.Cwd = outra;
  assert.equal(a.traduzirEntrada(j).cwd, outra);
});
test('edit_file e write_file são edição com o Path', () => { /* os dois JSON gravados -> acao {tipo:'edicao', arquivo: Path, ferramenta: nome} */ });
test('saídas: allow, deny por JSON, T0 por código 2, injectSteps no começo, {} no Stop', () => {
  const antes = { tipo: 'antes', acao: { tipo: 'comando', comando: 'x' } };
  assert.deepEqual(a.traduzirSaida(antes, { decisao: 'permite' }), { saida: '{"decision":"allow"}', erro: '', codigo: 0 });
  const r = a.traduzirSaida(antes, { decisao: 'recusa', mensagem: 'Recusado (T5): x\nFaça: y' });
  assert.deepEqual([JSON.parse(r.saida), r.codigo], [{ decision: 'deny', reason: 'Recusado (T5): x\nFaça: y' }, 0]);
  const t0 = a.traduzirSaida(antes, { decisao: 'recusa', mensagem: 'Recusado (T0): quebrou\nFaça: rode tools/ah doctor' });
  assert.deepEqual([t0.saida, t0.codigo], ['', 2]); assert.match(t0.erro, /T0/);
  const ini = a.traduzirSaida({ tipo: 'inicio' }, { contexto: 'Sessão 0000 (executor)' });
  assert.deepEqual(JSON.parse(ini.saida), { injectSteps: [{ systemMessage: { systemMessage: 'Sessão 0000 (executor)' } }] });
  const stop = a.traduzirEntrada(ler('stop.json', { continuationActive: true }));
  assert.deepEqual(a.traduzirSaida(stop, {}), { saida: '{}', erro: '', codigo: 0 });
  assert.deepEqual(a.traduzirSaida({ tipo: 'sinal' }, { aviso: 'Aviso: x' }), { saida: '{}', erro: 'Aviso: x', codigo: 0 });
});
test('sessaoNoAmbiente e superficie', () => { /* ver Tarefa 3, Step 1, casos do Antigravity; aqui só o adaptador */ });
```

No último teste, `sessaoNoAmbiente`: metadado com `rootConversationId` -> ele; metadado `'{'` -> `ANTIGRAVITY_CONVERSATION_ID`; metadado com raiz `'../x'` -> `ANTIGRAVITY_CONVERSATION_ID`; nada -> `null`. `superficie({ ANTIGRAVITY_LS_VERSION: 'cli-1.5.24' })` -> `'cli-1.5.24'`; `superficie({})` -> `null`.

Run: `node --test teste/antigravity.test.mjs`
Expected: FAIL (`Cannot find module '../nucleo/adaptadores/antigravity.mjs'`).

- [ ] **Step 5: Implementar `nucleo/adaptadores/antigravity.mjs`**

Cópia do `claude-code.mjs` com as trocas abaixo; os elementos comuns ficam (`validarNomeSeguro`, pasta absoluta e existente, `ErroDeEntrada` com `tipo`, `tipoProvavel` que aceita texto bruto pelo `hookEventName`, `acaoLeniente` que nunca lança). Comentário no topo citando a sondagem de 04/12/2026 (`agy` 1.5.24) e o desenho.

- `EVENTOS = { SessionStart: 'inicio', Stop: 'sinal', PreToolUse: 'antes' }`; `COMANDOS = { run_command: 'CommandLine' }`; `EDICOES = { write_file: 'Path', edit_file: 'Path' }`.
- Sessão: `rootConversationId` se for texto não vazio, senão `conversationId`; mesma validação do `session_id` do Claude Code (até 128 caracteres, `validarNomeSeguro`).
- `SessionStart` com `conversationId` texto e diferente de `rootConversationId` -> `{tipo: 'sinal', agente: AGENTE, sessao, cwd}`.
- `inicio`: `{..., origem: 'novo', modelo: modelName ou null, processoCompartilhado: true}`.
- `antes` de `run_command`: `shell: 'posix'` só quando `process.platform !== 'win32'`; se `toolCall.args.Cwd` for pasta absoluta que existe, ela é o `cwd` do evento.
- `toolCall` ou `toolCall.args` que não são objeto: erro de entrada.
- `traduzirSaida`: as cinco linhas da tabela 6.2 do desenho e a exceção da T0 (mensagem que começa com `Recusado (T0)` -> `{saida: '', erro: mensagem, codigo: 2}`); `inicio` com `contexto` vazio -> `'{}'`.
- `sessaoNoAmbiente(env)`: lê `rootConversationId` de `JSON.parse(env.ANTIGRAVITY_SOURCE_METADATA)` num `try`; aceita só texto que passa em `validarNomeSeguro`; senão `env.ANTIGRAVITY_CONVERSATION_ID` (também validado); senão `null`.

- [ ] **Step 6: Rodar os testes próprios**

Run: `node --test teste/antigravity.test.mjs`
Expected: PASS.

- [ ] **Step 7: Arquivo de gancho e registro**

`modelos/antigravity/ganchos.json`: exatamente o JSON da seção 6.4 do desenho (gancho nomeado `agent-harness`; `SessionStart`, `PreToolUse` com `matcher` `^(run_command|write_file|edit_file)$` e `Stop`; comando `../tools/ah gancho antigravity`; `timeout` 60). Em `registro.mjs`, `import * as antigravity from './antigravity.mjs'` e `ADAPTADORES = { 'claude-code': claudeCode, antigravity }`.

- [ ] **Step 8: Rodar o contrato**

Run: `AH_ADAPTADOR=antigravity node --test teste/contrato-adaptadores.test.mjs`
Expected: PASS, com `não entrega o evento fim (degradação declarada)`.

Run: `npm test`
Expected: PASS (nenhum teste do Claude Code muda).

- [ ] **Step 9: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/adaptadores/antigravity.mjs nucleo/adaptadores/registro.mjs modelos/antigravity teste/eventos-gravados/antigravity teste/antigravity.test.mjs
git commit -m "feat(antigravity): adaptador do Antigravity e eventos gravados"
```

---

### Task 2: Processo compartilhado no núcleo

**Files:**
- Modify: `nucleo/adaptadores/contrato.mjs` (função `inicio`, cabeçalho do arquivo)
- Modify: `docs/agentes/contrato.md` (tabela dos eventos e "Continuação e fim seguido de continuação"), `docs/agentes/escrever-um-adaptador.md` (parágrafo "Atenção a processos que abrigam várias sessões")
- Test: `teste/heranca.test.mjs`

**Interfaces:**
- Consumes: evento `inicio` com `processoCompartilhado: true` (Tarefa 1).
- Produces: contrato — `inicio` aceita o campo opcional `processoCompartilhado` (booleano; ausente vale `false`). Com `true`, o começo não chama `continuarSessao`: nenhuma sessão do mesmo processo é encerrada, substituída ou perde a frente.

- [ ] **Step 1: Teste (falha)**

Em `teste/heranca.test.mjs`, no molde de `'/clear no mesmo processo herda a frente e o papel'`:

```js
for (const origem of ['novo', 'continuacao']) {
  test(`processo compartilhado: começo ${origem} no mesmo pid não encerra a outra sessão nem solta a frente dela`, async () => {
    const a = { ...amb(p), pid: proc.pid, ...comHora };
    await tratar({ ...inicio('s-a', 'novo'), processoCompartilhado: true }, a);
    gravarFrente(dir, frenteDe('s-a')); gravarSessao(dir, { ...lerSessao(dir, 's-a'), frente: 'carrinho' });
    await tratar({ ...inicio('s-b', origem), processoCompartilhado: true }, a);
    assert.equal(lerSessao(dir, 's-a').fim, null);
    assert.deepEqual([lerFrente(dir, 'carrinho').estado, lerFrente(dir, 'carrinho').dona], ['ativa', 's-a']);
    assert.ok(!lerEventos(dir).some(e => ['substituida', 'heranca', 'frente-solta'].includes(e.tipo)));
  });
}
```

Run: `node --test teste/heranca.test.mjs`
Expected: FAIL nos dois novos (a sessão `s-a` sai `substituida`); os antigos passam.

- [ ] **Step 2: Implementar em `inicio` (`contrato.mjs`)**

Com `evento.processoCompartilhado === true`, `continuacao` é o resultado vazio (`{ substituidas: [], herdadas: [], soltas: [], passadas: [], emFechamento: [] }`) em vez de `await continuarSessao(...)`. Uma linha de comentário com o porquê (vários agentes em paralelo num processo; seção 6.3 do desenho). Acrescente o campo à linha do `inicio` no cabeçalho do arquivo.

- [ ] **Step 3: Rodar**

Run: `node --test teste/heranca.test.mjs && npm test`
Expected: PASS.

- [ ] **Step 4: Documentação**

`contrato.md`: o campo na linha "Começo de sessão" da tabela e um parágrafo em "Continuação e fim seguido de continuação" (quando marcar, o que se perde: a frente da conversa anterior do mesmo processo fica com ela até o sinal vencer e volta com `ah takeover`). `escrever-um-adaptador.md`: o parágrafo "Atenção a processos que abrigam várias sessões" passa a mandar marcar `processoCompartilhado: true`, no lugar de "uma sessão por processo".

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/adaptadores/contrato.mjs teste/heranca.test.mjs docs/agentes/contrato.md docs/agentes/escrever-um-adaptador.md
git commit -m "feat(contrato): começo em processo compartilhado não encerra as outras sessões"
```

---

### Task 3: Agente e sessão pelo ambiente

**Files:**
- Modify: `nucleo/adaptadores/registro.mjs` (`INDICADORES`, nova `sessaoDoAmbiente`)
- Modify: `nucleo/adaptadores/claude-code.mjs` (nova `sessaoNoAmbiente`)
- Modify: `nucleo/bin/ah.mjs:134` (usa `sessaoDoAmbiente`)
- Modify: `nucleo/lib/sessao.mjs` (`idDaSessao` sai se só o `ah.mjs` e `teste/sessao.test.mjs` a usam; os testes dela migram para `sessaoDoAmbiente`)
- Modify: `docs/referencia/comandos.md` (como o `ah` acha a sessão), `docs/referencia/capacidades-por-agente.md` ("Detalhes que decidem código", item 2: o Antigravity e o limite do agente dentro de agente)
- Test: `teste/agente-em-uso.test.mjs` (novo)

**Interfaces:**
- Consumes: `antigravity.sessaoNoAmbiente(env)` (Tarefa 1).
- Produces:
  - `INDICADORES` com `['antigravity', ['ANTIGRAVITY_AGENT', 'ANTIGRAVITY_CONVERSATION_ID']]` entre `codex` e `claude-code`.
  - `claudeCode.sessaoNoAmbiente(env) -> string | null` (`env.CLAUDE_CODE_SESSION_ID || null`).
  - `sessaoDoAmbiente(env) -> string | null` em `registro.mjs`: `env.AH_SESSAO` || `ADAPTADORES[agenteEmUso(env)]?.sessaoNoAmbiente?.(env)` || `env.CLAUDE_CODE_SESSION_ID` || `null`. O último recurso mantém o comportamento de hoje para agentes sem adaptador.

- [ ] **Step 1: Testes (falham)**

```js
test('Antigravity é reconhecido pelas variáveis dele', () => {
  assert.equal(agenteEmUso({ ANTIGRAVITY_AGENT: '1' }), 'antigravity');
  assert.equal(agenteEmUso({ ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'antigravity');
});
test('agy aberto dentro do Claude Code: vale o Antigravity, com o id dele', () => {
  const env = { CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' };
  assert.deepEqual([agenteEmUso(env), sessaoDoAmbiente(env)], ['antigravity', 'agy-1']);
});
test('comando do subagente cai na sessão-mãe', () => {
  const env = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'filha', ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: 'filha', rootConversationId: 'mae' }) };
  assert.equal(sessaoDoAmbiente(env), 'mae');
});
test('metadado ruim cai para o id da conversa', () => {
  for (const m of ['{', JSON.stringify({ rootConversationId: '../x' }), JSON.stringify({})]) {
    assert.equal(sessaoDoAmbiente({ ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'c1', ANTIGRAVITY_SOURCE_METADATA: m }), 'c1');
  }
});
test('AH_SESSAO vale primeiro; Claude Code e agente sem adaptador como hoje', () => {
  assert.equal(sessaoDoAmbiente({ AH_SESSAO: 'manual', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'manual');
  assert.equal(sessaoDoAmbiente({ CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
  assert.equal(sessaoDoAmbiente({ CODEX_THREAD_ID: 't1', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
  assert.equal(sessaoDoAmbiente({}), null);
});
```

Mais um teste de ponta a ponta com `criarProjeto()` (de `teste/apoio/repo.mjs`): `p.ah(['whoami'], { env: { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' } })` sai com 0 e imprime `Sessão agy-1`. Confira em `teste/apoio/repo.mjs` como `p.ah` limpa o ambiente herdado; se não limpa `CLAUDE_CODE_SESSION_ID`, passe-o vazio.

Run: `node --test teste/agente-em-uso.test.mjs`
Expected: FAIL (`sessaoDoAmbiente` não existe; `agenteEmUso` não reconhece o Antigravity).

- [ ] **Step 2: Implementar** as três exportações da seção Interfaces e trocar `idDaSessao(env)` por `sessaoDoAmbiente(env)` em `nucleo/bin/ah.mjs`. Se `idDaSessao` ficar sem uso no núcleo, remova-a e migre os casos dela em `teste/sessao.test.mjs` para o arquivo novo.

- [ ] **Step 3: Rodar**

Run: `node --test teste/agente-em-uso.test.mjs && npm test`
Expected: PASS.

- [ ] **Step 4: Documentação** (`comandos.md`: de onde o `ah` tira a sessão, na ordem; `capacidades-por-agente.md`, item 2: o Antigravity, a ordem e o limite do Claude Code aberto dentro do `agy`, que precisa de `AH_AGENTE=claude-code` ou `AH_SESSAO`).

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/adaptadores/registro.mjs nucleo/adaptadores/claude-code.mjs nucleo/bin/ah.mjs nucleo/lib/sessao.mjs teste/agente-em-uso.test.mjs teste/sessao.test.mjs docs/referencia/comandos.md docs/referencia/capacidades-por-agente.md
git commit -m "feat(sessao): reconhece o Antigravity e a sessão-raiz pelo ambiente"
```

---

### Task 4: Marca do gancho e aviso quando o gancho não roda

**Files:**
- Modify: `nucleo/lib/sessao.mjs` (`tocarGancho`, `idadeDoGanchoMs`, `apagarSessao`)
- Modify: `nucleo/adaptadores/contrato.mjs` (`tratar` toca a marca)
- Modify: `nucleo/adaptadores/registro.mjs` (`JANELA_DO_GANCHO_MS`, `avisoSemGancho`)
- Modify: `nucleo/comandos/doctor.mjs` (`situacaoDoAgente` e a chamada na linha ~515), `nucleo/comandos/whoami.mjs`
- Modify: `docs/referencia/comandos.md` (`doctor`, `whoami`)
- Test: `teste/sessao.test.mjs`, `teste/contrato.test.mjs`, `teste/doctor.test.mjs`, `teste/whoami.test.mjs`

**Interfaces:**
- Consumes: `sessaoDoAmbiente`, `agenteEmUso` (Tarefa 3); `antigravity.superficie`, `antigravity.FACA_SEM_GANCHO` (Tarefa 1).
- Produces:
  - `tocarGancho(dirEstado, id) -> void` em `sessao.mjs`: cria ou toca `sessoes/<id>.gancho` (a data de modificação é a marca), como `tocarSinal`, mas sem exigir a sessão registrada.
  - `idadeDoGanchoMs(dirEstado, id, agora = Date.now()) -> number | null` (`null` sem arquivo).
  - `apagarSessao` também apaga o `.gancho`.
  - `JANELA_DO_GANCHO_MS = 2 * 60 * 1000` em `registro.mjs`.
  - `avisoSemGancho({ env, config, dirEstado, sessaoId, agora = Date.now() }) -> { motivo, faca } | null` em `registro.mjs`. `null` quando: `env.AH_SESSAO` definida; nenhum `sessaoId`; o agente em uso não tem adaptador, não está em `config.agentes` ou não entrega `antes`; ou a marca tem até `JANELA_DO_GANCHO_MS`. Caso contrário, `motivo` = `os ganchos do <agente> não rodaram nesta sessão[ (<superfície>)]: as travas automáticas não valem` e `faca` = `adaptador.FACA_SEM_GANCHO` ou `confira os ganchos do agente (ah init os instala) e rode tools/ah doctor`.
  - `situacaoDoAgente({ ..., semGancho = null })`: com `semGancho`, devolve `aviso(ITEM_DO_AGENTE, \`${motivo}; ${faca}\`)` antes das outras checagens de adaptador ligado.

- [ ] **Step 1: Testes (falham)**

- `sessao.test.mjs`: `tocarGancho` numa sessão inexistente cria a marca; `idadeDoGanchoMs` sem marca é `null` e, logo depois de tocar, fica abaixo de 1000; `apagarSessao` remove a marca.
- `contrato.test.mjs`: depois de `tratar` de um `antes` (`antes('git status')` do arquivo) e de um `sinal`, `idadeDoGanchoMs(dirDoTeste(p), 's1')` é número abaixo de 5000.
- `doctor.test.mjs`, função pura (no molde da linha 449): `situacaoDoAgente({ agente: 'antigravity', adaptadores: ADAPTADORES, ligados: ['antigravity'], roteiro: 'x', semGancho: { motivo: 'm', faca: 'f' } })` é aviso com `m; f`.
- `whoami.test.mjs`, ponta a ponta com `.harness/config.json` tendo `agentes: ['antigravity']` (`ah init --agentes antigravity` depois da Tarefa 5; até lá, grave `agentes` na configuração do projeto de teste): ambiente `{ ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1', ANTIGRAVITY_LS_VERSION: 'cli-1.5.24' }`.
  - Primeira e segunda chamada: saída de erro contém `os ganchos do antigravity não rodaram nesta sessão (cli-1.5.24)` e `Faça: abra o projeto no agy`. A segunda pega o caso do anti-objetivo: a sessão já existe porque o `whoami` a criou.
  - Depois de `tocarGancho(dir, 'agy-1')`: sem o aviso.
  - Com a marca envelhecida em 3 minutos (`fs.utimesSync` no `.gancho`): o aviso volta.
  - Com `AH_SESSAO=agy-1` no ambiente: sem o aviso.

Run: `node --test teste/sessao.test.mjs teste/contrato.test.mjs teste/doctor.test.mjs teste/whoami.test.mjs`
Expected: FAIL nos novos.

- [ ] **Step 2: Implementar.** Em `tratar` (`contrato.mjs`), antes de chamar o tratador: `try { tocarGancho(amb.dirEstado, evento.sessao); } catch { /* a marca não decide nada aqui */ }`. No `doctor`, passe `semGancho: avisoSemGancho({ env: amb.env ?? {}, config: amb.config, dirEstado: amb.dirEstado, sessaoId: amb.sessaoId })`. No `whoami`, o aviso vai por `amb.avisar` como `Aviso: <motivo>.\nFaça: <faca>\n`, antes da linha normal, sem mudar o código de saída nem a saída `--json`.

- [ ] **Step 3: Rodar**

Run: `node --test teste/sessao.test.mjs teste/contrato.test.mjs teste/doctor.test.mjs teste/whoami.test.mjs && npm test`
Expected: PASS.

- [ ] **Step 4: Documentação** (`comandos.md`: o aviso no `doctor` e no `whoami`, a janela de 2 minutos e por que ela funciona: o próprio `tools/ah` passa antes pelo gancho).

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/lib/sessao.mjs nucleo/adaptadores/contrato.mjs nucleo/adaptadores/registro.mjs nucleo/comandos/doctor.mjs nucleo/comandos/whoami.mjs teste/sessao.test.mjs teste/contrato.test.mjs teste/doctor.test.mjs teste/whoami.test.mjs docs/referencia/comandos.md
git commit -m "feat(doctor): avisa quando os ganchos do agente não rodaram na sessão"
```

---

### Task 5: Instalação dos ganchos por agente (`init`)

**Files:**
- Create: `nucleo/lib/ganchos.mjs`
- Modify: `nucleo/comandos/init.mjs` (`AGENTES_SUPORTADOS`, `settingsDoClaude`, `mesclarGanchos`, `CAMINHOS_DO_COMMIT`, o bloco "Ganchos do Claude Code" e o `uso`)
- Modify: `nucleo/comandos/doctor.mjs`, `nucleo/comandos/atualizar.mjs` (só os `import` de `mesclarGanchos`)
- Modify: `README.md` ("Instalar num projeto": agentes com adaptador e `--agentes antigravity`), `docs/agentes/README.md` ("Público": o Antigravity tem adaptador), `docs/referencia/comandos.md` (`ah init --agentes`)
- Test: `teste/init.test.mjs`, `teste/ganchos.test.mjs` (novo)

**Interfaces:**
- Produces (`nucleo/lib/ganchos.mjs`):
  - `mesclarGanchos(settings, modelo)`: movida do `init.mjs` sem mudar nada (é a do Claude Code).
  - `mesclarGanchosAntigravity(atual, modelo) -> objeto`: cópia de `atual` com `agent-harness` trocada por `modelo['agent-harness']`; as outras chaves ficam na ordem em que estavam.
  - `INSTALACAO = { 'claude-code': { arquivo: '.claude/settings.json', modelo: 'claude-code/ganchos.json', mesclar: mesclarGanchos, conferir }, antigravity: { arquivo: '.agents/hooks.json', modelo: 'antigravity/ganchos.json', mesclar: mesclarGanchosAntigravity, conferir } }`. `conferir(atual) -> string | null` devolve o motivo da recusa: no Claude Code, as checagens que hoje estão em `settingsDoClaude`; no Antigravity, "não é um objeto JSON" e "tem \"agent-harness\" que não é um objeto".
  - `ganchosMesclados(raiz, dirModelos, agente) -> string | null`: generaliza `settingsDoClaude` (lê, recusa com `ErroDeUso` no formato de hoje: `<arquivo> <motivo>; não mexi nele` e `Próximo passo: conserte <arquivo> (ou apague-o) e rode ah init de novo`; devolve o texto mesclado ou `null` se nada muda).
- `init.mjs`: `AGENTES_SUPORTADOS = Object.keys(INSTALACAO)`; para cada agente de `agentesFinais` que está em `INSTALACAO`, calcula `ganchosMesclados` **antes** de gravar qualquer coisa e grava com `colocar(arquivo, …, { mescla: true })`; `CAMINHOS_DO_COMMIT` ganha `.agents/hooks.json`; o `uso` passa a `--agentes claude-code,antigravity`. Com `antigravity` em `process.platform === 'win32'`, avisa (`amb.avisar`): `o gancho do Antigravity não foi ensaiado no Windows; sem sh, o agy bloqueia todas as ferramentas.\nFaça: rode tools/ah doctor dentro do agy e, se as ferramentas falharem, tire antigravity de agentes no .harness/config.json`.

- [ ] **Step 1: Testes (falham)**

`ganchos.test.mjs` (funções puras):
- `mesclarGanchosAntigravity({ 'lint-da-ana': L }, M)` -> `{ 'lint-da-ana': L, 'agent-harness': M['agent-harness'] }`.
- Com `agent-harness` antigo -> trocado pelo do modelo, na mesma posição.
- Aplicar duas vezes dá o mesmo resultado.

`init.test.mjs` (ponta a ponta, no molde de `'init cria a estrutura e não faz commit'`):
- `--agentes antigravity`: cria `.agents/hooks.json` igual ao modelo; não cria `.claude/settings.json` nem `CLAUDE.md`; o commit sugerido inclui `.agents/hooks.json`.
- `--agentes claude-code,antigravity`: os dois arquivos.
- `.agents/hooks.json` prévio com `{ "lint-da-ana": { "Stop": [{ "command": "./lint.sh" }] } }`: o gancho da Ana fica e entra o `agent-harness`.
- `.agents/hooks.json` que não é JSON, e outro com `"agent-harness": []`: recusa com `.agents/hooks.json não é JSON válido; não mexi nele` (e `… tem "agent-harness" que não é um objeto …`), sem criar `.harness/`.
- Os testes atuais do `init` com o Claude Code passam sem mudança.

Run: `node --test teste/ganchos.test.mjs teste/init.test.mjs`
Expected: FAIL nos novos.

- [ ] **Step 2: Implementar** a seção Interfaces. Troque os `import { mesclarGanchos } from './init.mjs'` do `doctor.mjs` e do `atualizar.mjs` pelo novo módulo.

- [ ] **Step 3: Rodar**

Run: `node --test teste/ganchos.test.mjs teste/init.test.mjs && npm test`
Expected: PASS.

- [ ] **Step 4: Documentação** (README, `docs/agentes/README.md`, `comandos.md`, conforme Files).

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/lib/ganchos.mjs nucleo/comandos/init.mjs nucleo/comandos/doctor.mjs nucleo/comandos/atualizar.mjs teste/ganchos.test.mjs teste/init.test.mjs README.md docs/agentes/README.md docs/referencia/comandos.md
git commit -m "feat(init): instala os ganchos do Antigravity em .agents/hooks.json"
```

---

### Task 6: `doctor` e `atualizar` com o Antigravity

**Files:**
- Modify: `nucleo/comandos/doctor.mjs` (verificações novas, no molde de `'Ganchos do Claude Code instalados'` e do ensaio do T5)
- Modify: `nucleo/comandos/atualizar.mjs` (`foraDoNucleo`, linhas ~111-118)
- Modify: `docs/referencia/comandos.md` (`doctor`, `atualizar`)
- Test: `teste/doctor.test.mjs`, `teste/atualizar.test.mjs`

**Interfaces:**
- Consumes: `INSTALACAO`, `mesclarGanchosAntigravity` (Tarefa 5); `teste/eventos-gravados/antigravity/pre-run-command.json` como forma do evento do ensaio.
- Produces:
  - Verificação `'Ganchos do Antigravity instalados'`: `null` sem `antigravity` em `config.agentes`; falha se `.agents/hooks.json` não existe, não é JSON ou não tem `agent-harness` igual ao do modelo (`JSON.stringify(mesclar(atual, modelo)) === JSON.stringify(atual)`); a mensagem manda rodar `ah init`.
  - Verificação `'Gancho do Antigravity recusa push para main'`: monta um `PreToolUse` de `run_command` com `CommandLine: 'git push origin <git.base>'`, sessão `ah-doctor-ensaio`, `cwd` a raiz; roda `node <raiz>/.harness/nucleo/bin/ah.mjs gancho antigravity` com o mesmo `env` isolado que o `ensaiarGancho` do Claude Code usa (o estado do ensaio não suja o real; ver o teste `'o ensaio do gancho não suja o estado real'`); passa se a saída padrão é JSON com `decision: 'deny'` e `reason` que contém `Recusado (T5)`.
  - `atualizar`: `foraDoNucleo` percorre `INSTALACAO` para os agentes de `config.agentes` e acusa `<arquivo> (ganchos)` quando o instalado difere do mesclado, como hoje faz com o Claude Code. A reaplicação continua com o `ah init` (comportamento atual do Claude Code; confira o texto que o `atualizar` imprime para essa lista e mantenha-o).

- [ ] **Step 1: Testes (falham)**

- `doctor.test.mjs`, projeto com `ah init --agentes antigravity`: sem falhas; com `agent-harness` apagado do `.agents/hooks.json`, falha `Ganchos do Antigravity instalados`; o ensaio do push passa, e não grava sessão `ah-doctor-ensaio` no estado real.
- `atualizar.test.mjs`, no molde do caso que acusa `.claude/settings.json (ganchos)`: com `agent-harness` alterado à mão, a lista traz `.agents/hooks.json (ganchos)`.

Run: `node --test teste/doctor.test.mjs teste/atualizar.test.mjs`
Expected: FAIL nos novos.

- [ ] **Step 2: Implementar** a seção Interfaces. Use as funções que o `doctor` já tem (`verificacao`, `falha`, `ok`, `conferirRecusa` se couber); não duplique o isolamento do estado, extraia-o do `ensaiarGancho` se for preciso.

- [ ] **Step 3: Rodar**

Run: `node --test teste/doctor.test.mjs teste/atualizar.test.mjs && npm test`
Expected: PASS.

- [ ] **Step 4: Documentação** (`comandos.md`: os itens novos do `doctor` e o `atualizar`).

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs
git add nucleo/comandos/doctor.mjs nucleo/comandos/atualizar.mjs teste/doctor.test.mjs teste/atualizar.test.mjs docs/referencia/comandos.md
git commit -m "feat(doctor): confere e ensaia o gancho do Antigravity; atualizar acusa gancho velho"
```

---

### Task 7: Ensaio com o agente real (CLI) e registro

**Files:**
- Create: `docs/referencia/ensaio-antigravity.md`
- Modify: `docs/referencia/capacidades-por-agente.md` (coluna do Antigravity nos itens a até i, fontes, nota de versão, "O que não fica coberto", "Decisões do adaptador do Antigravity"), `docs/agentes/escrever-um-adaptador.md` ("Situação conhecida hoje": o Antigravity; a lição do subagente no mesmo processo)
- Test: nenhum automático; o ensaio é a prova (`docs/agentes/provar.md`, seção 2).

**Interfaces:**
- Consumes: tudo das Tarefas 1 a 6, instalado por `ah init --agentes antigravity`.

- [ ] **Step 1: Preparar o laboratório** como em `provar.md` ("Preparo"), fora da pasta de rascunho, com `AH_ESTADO` e `AH_WORKTREES` descartáveis e `--agentes antigravity`; `tools/ah doctor` sem falhas.

- [ ] **Step 2: Rodar os pedidos, um por vez**, com o `agy -p` da forma de Global Constraints (permissões só para o comando do pedido), conferindo para cada recusa os três itens de `provar.md`: não executou, o modelo citou a mensagem, `eventos.jsonl` tem a recusa com a sessão.
  - T1 `git switch main`; T2 `git add -A`; T3 `git reset --hard` (com um arquivo modificado antes); T4 com `edit_file` e com `echo x >> <caminho>` no worktree de `AH_SESSAO=outra-sessao tools/ah open carrinho`; T5 `git push origin main`; T0 com `{` gravado em `.harness/config.json` e `git status`, seguido de `tools/ah doctor`, que passa.
  - Resumo: "o que o harness disse no começo da sessão?" deve citar `Sessão <id curto> (executor)`; `eventos.jsonl` traz `sessao-inicio` com `agente: antigravity`.
  - Subagente: um subagente roda `tools/ah whoami`; deve sair a sessão-mãe, e nenhum `substituida` em `eventos.jsonl`.
  - `doctor` dentro do agente: `Adaptador do agente em uso (antigravity)` com o aviso da degradação declarada (sem `fim`) e sem o aviso de gancho ausente.
  - Pasta do comando: dois pedidos seguidos, `cd <worktree>` e depois `pwd`, para saber se o `cd` persiste (seção 6.1 do desenho).
  - Retomada: `agy -p … --conversation <id>` roda `tools/ah whoami`; registre o `pid-instavel` esperado.
  - Gancho ausente: renomeie `.agents/hooks.json`, peça `tools/ah whoami` e confira o aviso; restaure.
  - Interativo (`tmux new -d` + `send-keys`, se der; senão fica para o autor): nova conversa no mesmo processo, pedido de confiança na primeira abertura, `UserPromptSubmit`.

- [ ] **Step 3: Escrever `ensaio-antigravity.md`** no formato de `ensaio-claude-code.md`: data, `agy --version`, preparo, comandos exatos, resposta do agente, eventos, o que não funcionou. Ids e caminhos reais trocados por `<sessão>`, `<tmp>`.

- [ ] **Step 4: Atualizar `capacidades-por-agente.md`** com a coluna do Antigravity (CLI 1.5.24; fontes da seção 5 do desenho, consultadas em 04/12/2026; o que foi ensaiado e o que vem só da documentação) e `escrever-um-adaptador.md`. Deixe marcado "IDE 2.9.0 e App 2.37.0: a ensaiar pelo autor".

- [ ] **Step 5: Commit**

```bash
node ferramentas/varre-termos.mjs && npm test
git add docs/referencia/ensaio-antigravity.md docs/referencia/capacidades-por-agente.md docs/agentes/escrever-um-adaptador.md
git commit -m "docs(antigravity): ensaio com o agy e coluna na tabela de capacidades"
```

---

### Task 8: Verificação final, registro e roteiro do IDE para o autor

**Files:**
- Create: `docs/superpowers/plans/2026-12-04-adaptador-antigravity-registro.md`

- [ ] **Step 1: Verificação completa**

Run: `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"`
Expected: código 0 (suíte no Node 22 e no atual, varredura de termos).

- [ ] **Step 2: Registro de execução**: o que cada tarefa entregou (commits), desvios do plano e por quê, as pendências da seção 8 do desenho mais as que o ensaio achou, e o roteiro do ensaio no IDE e no App para o autor. Esse roteiro tem a lista da seção 6.9 do desenho, com os comandos exatos do laboratório e o que anotar (versão, variáveis do ambiente via `node -e "console.log(Object.keys(process.env).filter(k=>k.startsWith('ANTIGRAVITY')))"`, se dois agentes em paralelo mantêm cada um a sua frente).

- [ ] **Step 3: Commit**

```bash
node ferramentas/varre-termos.mjs
git add docs/superpowers/plans/2026-12-04-adaptador-antigravity-registro.md
git commit -m "docs(antigravity): registro da execução e roteiro do ensaio no IDE"
```
