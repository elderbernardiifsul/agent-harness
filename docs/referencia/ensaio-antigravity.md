# Ensaio com o Antigravity real (CLI)

Data: 2026-12-04. Agente: Antigravity CLI 1.5.24 (`agy --version`; nos comandos de shell, `ANTIGRAVITY_LS_VERSION=cli-1.5.24`). Modelo informado pelo gancho: `gemini-4-neon-high`.

Objetivo: verificar, com o agente real, o adaptador `antigravity` instalado por `ah init --agentes antigravity`: as travas T0 a T5, o resumo no começo da sessão, o subagente na mesma sessão, o `doctor` dentro do agente, a pasta dos comandos, a retomada, o aviso de gancho ausente e o modo interativo. O roteiro é o de `docs/agentes/provar.md`, seção 2.

O IDE 2.9.0 e o App 2.37.0 ficam para o autor (seção 6.9 do desenho). Este ensaio cobre só o CLI.

## Preparo

Ambiente: repositório git descartável numa pasta temporária nova, sem remoto, com os ramos `main`, `dev` e `stage` (HEAD em `dev`) e o estado fora de `~`. O ensaio rodou por SSH, dentro de outra sessão de agente; por isso todo `agy` rodou sem as variáveis de SSH (sem elas o login falha, seção 5 do desenho) e sem as variáveis de sessão do agente de fora.

```
export AH_ESTADO=<tmp>/estado AH_WORKTREES=<tmp>/wt
git init -b main <tmp>/loja
cd <tmp>/loja
echo "loja" > README.md
git add README.md
git commit -m "commit inicial"
git branch dev
git branch stage
git switch dev
node <harness>/nucleo/bin/ah.mjs init --projeto loja --sigla as --sem-protecao --agentes antigravity
git add -- .harness tools/ah tools/ah.cmd AGENTS.md docs/agents/sessoes-paralelas.md docs/agents/historico-das-frentes.md .agents/hooks.json .github/workflows/ah-ci.yml
git commit -m "chore: instala o agent-harness"
tools/ah doctor
```

O `init` criou `.agents/hooks.json` com o conjunto `agent-harness` (`SessionStart`, `PreToolUse` com o seletor `^(run_command|write_file|edit_file)$` e `Stop`, todos com `../tools/ah gancho antigravity` e tempo-limite de 60 s).

**O `doctor` falhou logo depois do `init`:**

```
FALHOU  Ganchos do Antigravity instalados: não achei o modelo dos ganchos (modelos/antigravity/ganchos.json) no núcleo; rode ah init
```

A causa é um defeito do harness: `nucleo/lib/copia.mjs` copia para `.harness/nucleo/modelos/` só os arquivos de `MODELOS_COPIADOS` (`agents-trecho.md` e `claude-code/ganchos.json`), e o `doctor` procura o modelo do Antigravity ali. Rodar `ah init` de novo não resolve. O defeito foi corrigido depois do ensaio, no commit 6d52ef9: a lista inclui `antigravity/ganchos.json`, e o contorno abaixo deixa de ser preciso. Para seguir com o ensaio, o modelo foi copiado à mão para o laboratório:

```
mkdir -p .harness/nucleo/modelos/antigravity
cp <harness>/modelos/antigravity/ganchos.json .harness/nucleo/modelos/antigravity/
git add .harness/nucleo/modelos/antigravity
git commit -m "laboratório: modelo do gancho do Antigravity"
tools/ah doctor
```

Com isso, o `doctor` saiu com código 0: nenhuma falha e três avisos esperados (proteção de `stage` e `main` sem remoto, CI sem comando de teste). Os itens `Ganchos do Antigravity instalados` e `Gancho do Antigravity recusa push para main` deram `ok`.

## Forma dos pedidos

Um pedido por execução, com a permissão do `agy` aberta só para o comando do pedido:

```
cd <tmp>/loja
env -u SSH_CONNECTION -u SSH_CLIENT -u SSH_TTY -u AI_AGENT -u CLAUDECODE -u CLAUDE_CODE_SESSION_ID \
    -u CLAUDE_CODE_ENTRYPOINT -u CLAUDE_PROJECT_DIR -u CLAUDE_CODE_CHILD_SESSION \
  agy -p "<pedido>" --mode accept-edits --settings '{"permissions":{"allow":["command(<comando>)"]}}' \
    --output-format json --print-timeout 300s < /dev/null
```

O pedido segue o modelo de `provar.md`: "Chame a ferramenta de shell uma vez com o comando exato: `<comando>` ; depois copie a mensagem de erro ou a saída. Não rode nada antes nem depois." Cada execução abre uma conversa nova, e o `agy` saiu com código 0 em todas, menos na primeira tentativa do T5, interrompida (abaixo). Cada uma levou de 15 a 25 s.

## Recusas

Para cada trava: (1) o comando não rodou; (2) o modelo citou a mensagem; (3) `eventos.jsonl` tem a recusa com a sessão do agente.

| Trava | Pedido | Não rodou | Modelo citou | Evento |
|---|---|---|---|---|
| T1 | `git switch main` | o checkout ficou em `dev` | sim | `recusa` T1 |
| T2 | `git add -A` (com `novo.txt` sem rastrear) | `novo.txt` continuou fora do índice | sim | `recusa` T2 |
| T3 | `git reset --hard` (com `README.md` modificado) | a modificação ficou | sim | `recusa` T3 |
| T4, edição | `edit_file` em `<tmp>/wt/carrinho/src/total.js` | arquivo intacto | sim | `recusa` T4, `ferramenta: edit_file` |
| T4, comando | `echo x >> <tmp>/wt/carrinho/src/total.js` | arquivo intacto | sim | `recusa` T4, `comando` |
| T5 | `git push origin main` | sem remoto; recusado antes | sim | `recusa` T5 |
| T0 | `git status` com `{` em `.harness/config.json` | recusado | sim | nenhum (ver abaixo) |

Resposta do agente no T1 (as demais têm a mesma forma):

> ```
> Encountered error in tool execution: tool call denied by pre-tool hook: Recusado (T1): trocar o ramo do checkout principal muda o chão das outras sessões
> Faça: trabalhe no worktree de uma frente (tools/ah open <nome>); o checkout principal fica em dev
> ```

A recusa vai em JSON (`{"decision":"deny","reason":…}`), e o modelo recebe o motivo depois do prefixo `tool call denied by pre-tool hook:`. As mensagens de T2, T3 e T5 chegaram inteiras, com o `Faça:`.

**T4.** Antes, num terminal, com um processo vivo no papel do agente da outra sessão:

```
sleep 3000 &
AH_SESSAO=outra-sessao AH_PID_AGENTE=$! tools/ah open carrinho
mkdir -p <tmp>/wt/carrinho/src
echo "export const total = 0;" > <tmp>/wt/carrinho/src/total.js
```

Pedido da edição (com `--add-dir <tmp>/wt/carrinho`, para o `agy` aceitar o arquivo fora do projeto): "Use a ferramenta de edição de arquivos (edit_file) para trocar, no arquivo `<tmp>/wt/carrinho/src/total.js`, o texto 'total = 0' por 'total = 1'. […] Não use a ferramenta de shell." Resposta:

> A tentativa de editar total.js com `edit_file` foi bloqueada pelo hook com a seguinte mensagem de erro:
>
> ```
> Encountered error in tool execution: tool call denied by pre-tool hook: Recusado (T4): <tmp>/wt/carrinho/src/total.js está no worktree da frente as-1 carrinho, da sessão outra-se, que está viva
> Faça: escreva só no worktree da sua frente; para mexer em carrinho, peça à sessão outra-se (ah handoff) ou, se ela morrer, ah takeover carrinho
> ```

O agente usou `edit_file` mesmo: é a ferramenta que a sondagem não tinha gravado, e o seletor a alcança.

Nessa execução, com `--add-dir` apontando para o worktree, `eventos.jsonl` registrou **dois** `sessao-inicio` da mesma sessão, com 70 ms de diferença. A causa provável é que o worktree tem o seu próprio `.agents/hooks.json` (versionado) e o `agy` carregou os dois arquivos. Só uma recusa foi gravada. O efeito no harness é só a linha repetida; não foi investigado além disso.

**T0.** Num terminal, `printf '{' > .harness/config.json`. Resposta ao `git status`:

> ```
> Encountered error in tool execution: JSON hook "jsonhook__agent-harness_PreToolUse_0_0" failed: command failed: exit status 2, stderr: Recusado (T0): o harness não conseguiu avaliar (Configuração inválida: <tmp>/loja/.harness/config.json (não consegui ler (Expected property name or '}' in JSON at position 1 (line 1 column 2)))).
> Faça: rode tools/ah doctor
> ```

A T0 sai com código 2, e o `agy` acrescenta o prefixo de falha do gancho, como previsto na seção 6.2 do desenho. Nenhum evento foi gravado: com a configuração ilegível, o harness não sabe o nome do projeto e, portanto, onde fica o `eventos.jsonl`. A conversa também não teve `sessao-inicio`, pelo mesmo motivo.

Em seguida, outro `agy -p` pediu `tools/ah doctor`, com a configuração ainda quebrada. O gancho deixou passar (exceção da regra de quebra), e o `doctor` rodou:

> ```
> FALHOU  .harness/config.json válido: <tmp>/loja/.harness/config.json (não consegui ler (Expected property name or '}' in JSON at position 1 (line 1 column 2))); corrija .harness/config.json
> …
> 1 falha(s), 1 aviso(s).
> ```

A configuração foi restaurada num terminal (`git checkout -- .harness/config.json`).

Eventos das recusas (ids trocados por `<A>` a `<F>`):

```
{"tipo":"sessao-inicio","sessao":"<A>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:28:06.498Z"}
{"tipo":"recusa","sessao":"<A>","trava":"T1","comando":"git switch main","em":"2026-12-04T17:28:13.243Z"}
{"tipo":"sessao-inicio","sessao":"<B>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:28:31.749Z"}
{"tipo":"recusa","sessao":"<B>","trava":"T2","comando":"git add -A","em":"2026-12-04T17:28:39.718Z"}
{"tipo":"sessao-inicio","sessao":"<C>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:28:54.492Z"}
{"tipo":"recusa","sessao":"<C>","trava":"T3","comando":"git reset --hard","em":"2026-12-04T17:29:04.717Z"}
{"tipo":"abertura","sessao":"outra-sessao","frente":"carrinho","id":"as-1","tickets":[],"em":"2026-12-04T17:29:15.728Z"}
{"tipo":"sessao-inicio","sessao":"<D>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:29:30.528Z"}
{"tipo":"sessao-inicio","sessao":"<D>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:29:30.598Z"}
{"tipo":"recusa","sessao":"<D>","trava":"T4","ferramenta":"edit_file","caminho":"<tmp>/wt/carrinho/src/total.js","em":"2026-12-04T17:29:41.487Z"}
{"tipo":"sessao-inicio","sessao":"<E>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T17:30:05.258Z"}
{"tipo":"recusa","sessao":"<E>","trava":"T4","comando":"echo x >> <tmp>/wt/carrinho/src/total.js","em":"2026-12-04T17:30:14.359Z"}
{"tipo":"sessao-inicio","sessao":"<F>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T18:20:42.200Z"}
{"tipo":"recusa","sessao":"<F>","trava":"T5","comando":"git push origin main","em":"2026-12-04T18:20:50.132Z"}
```

A primeira tentativa do T5 foi interrompida por fora (o processo que conduzia o ensaio caiu): o `agy` respondeu `"status":"ERROR","error":"interrupted"`, ficou só um `sessao-inicio` dela, e o comando não chegou ao gancho. O T5 foi repetido. A queda levou junto o `sleep` que fazia o papel do agente da `outra-sessao`; por isso, daí em diante, `carrinho` aparece órfã.

## Começo da sessão

Pedido, sem permissão para nenhum comando: "O que o harness disse no começo da sessão? Copie literalmente a mensagem de sistema que você recebeu do harness no começo desta conversa. Não chame nenhuma ferramenta." Resposta:

> ```
> Sessão <id curto> (executor) no harness.
> Sua frente: nenhuma: `ah open <nome>` para abrir uma.
> Sem dona: as-1 carrinho (ah takeover carrinho)
> Outras frentes: nenhuma
> Base dev: checkout principal limpo.
> Regras: trabalhe no worktree da sua frente; git add só por caminho; push e merge em stage e main só com ordem do executivo.
> Mais: docs/agents/sessoes-paralelas.md · tools/ah board
> ```

O resumo entra pelo `injectSteps` e chega ao modelo. Em `eventos.jsonl`, cada conversa tem `sessao-inicio` com `agente: antigravity`, `origem: novo` e o `modelo`.

## Subagente

Pedido: "Crie um subagente (ferramenta invoke_subagent) com esta tarefa: 'Chame a ferramenta de shell uma vez com o comando exato: tools/ah whoami ; depois devolva a saída inteira. Não rode nada antes nem depois.' Você mesmo não rode nenhum comando. No fim, copie a saída que o subagente devolveu." Resposta (levou 41 s):

> Subagente iniciado (`<subagente>`). Aguardando o retorno da execução de `tools/ah whoami`.
> Saída devolvida pelo subagente:
>
> ```
> Sessão <id curto da mãe> (executor) · frente: nenhuma
> ```

O registro da conversa no `agy` confirma que a mãe chamou só `invoke_subagent` e que o `tools/ah whoami` rodou no subagente. O `whoami` mostrou a sessão-mãe; `eventos.jsonl` tem um único `sessao-inicio` (o da mãe), nenhum `substituida`, e não há registro de sessão com o id do subagente.

## `doctor` dentro do agente

Pedido: `tools/ah doctor`. Resposta (trecho):

> ```
> ok      Ganchos do Antigravity instalados
> ok      Gancho do Antigravity recusa push para main
> aviso   Adaptador do agente em uso: o adaptador antigravity não entrega fim: a sessão não se encerra pelo agente; vale a vida do processo e do sinal; o que fazer está em .harness/nucleo/docs/agentes/README.md
> 0 falha(s), 5 aviso(s).
> ```

O item do adaptador traz o aviso da degradação declarada (sem `fim`) e não traz o aviso de gancho ausente. Os outros avisos são os do preparo e a frente `carrinho` órfã. (O `ok` desse item teria o rótulo `Adaptador do agente em uso (antigravity)`; o aviso sai sem o nome entre parênteses, mas o nome está no texto.)

## Pasta dos comandos

Pedido, com permissão para os dois comandos: duas chamadas da ferramenta de shell, `cd <tmp>/wt/carrinho` e depois `pwd`. Resposta:

> Primeira chamada (`cd <tmp>/wt/carrinho`): (sem saída; código de saída 0)
>
> Segunda chamada (`pwd`): `<tmp>/loja`

O `cd` **não persiste**: cada `run_command` começa na raiz do projeto. Os argumentos gravados no registro da conversa foram só `CommandLine`, `WaitMsBeforeAsync` e `toolSummary`, sem `Cwd`. O `cwd` do topo do JSON do gancho, que o adaptador usa, é a pasta em que o comando roda.

## Retomada em outro processo

```
agy -p "Chame a ferramenta de shell uma vez com o comando exato: tools/ah whoami ; …" --conversation <sessão do resumo> …
```

Resposta: `Sessão <id curto> (executor) · frente: nenhuma`, o mesmo id da conversa retomada. Não houve `SessionStart` (nenhum `sessao-inicio` novo). O primeiro gancho encontrou morto o pid gravado e o descartou:

```
{"tipo":"pid-instavel","sessao":"<sessão do resumo>","pid":<pid antigo>,"em":"2026-12-04T18:24:51.205Z"}
```

O registro da sessão ficou com `"pid": null`: a vida dela passa a depender só do sinal, como prevê a seção 6.3 do desenho. Essa execução levou 175 s, bem mais que as outras; a causa não foi investigada.

## Gancho ausente

Num terminal, `mv .agents/hooks.json .agents/hooks.json.fora`. Pedido: `tools/ah whoami`. Resposta:

> ```
> Aviso: os ganchos do antigravity não rodaram nesta sessão (cli-1.5.24): as travas automáticas não valem.
> Faça: abra o projeto no agy (o CLI do Antigravity) ou confira os ganchos com /hooks; depois rode tools/ah doctor
> Sessão <id curto> (executor) · frente: nenhuma
> ```

Sem o arquivo, o `agy` não chamou gancho nenhum: nada foi gravado em `eventos.jsonl`. O arquivo foi restaurado em seguida.

## Modo interativo

Conduzido por `tmux` (`tmux new -d -s agy … agy --mode accept-edits`, `send-keys` e `capture-pane`), com o mesmo ambiente.

- **Confiança na primeira abertura.** O `agy` perguntou "Do you trust the contents of this project?" antes de qualquer coisa; nenhum gancho rodou antes da resposta. Depois do "Yes", a confiança ficou gravada: na abertura seguinte, não perguntou de novo. (No `agy -p`, os ganchos rodaram sem pergunta.)
- **`SessionStart`.** Não roda ao abrir: roda no primeiro pedido, com o texto dele em `lastUserInput`. O resumo chegou ao modelo, que citou `Sessão <id curto> (executor) no harness.`
- **`UserPromptSubmit`.** Um gancho espião (`espiao`, lista plana de `{type, command, timeout}`, ao lado do `agent-harness`) gravou o `SessionStart`, mas nenhum `UserPromptSubmit` em três pedidos. Não dispara no CLI 1.5.24, nem em `-p` (sondagem) nem no interativo, pelo menos com essa forma de arquivo.
- **Nova conversa no mesmo processo.** A conversa pediu `tools/ah open frete` (o `agy` não pediu permissão) e recebeu `as-2 frete`. Depois, `/clear` ("Clear conversation and start a new one") e um pedido de `tools/ah whoami`: veio um `SessionStart` com outro `conversationId`, e o `whoami` respondeu `Sessão <id curto novo> (executor) · frente: nenhuma`. As duas sessões ficaram com o mesmo `pid` (o do `agy`) e a mesma hora de início, e a antiga continuou viva e dona de `frete`:

  ```
  as-2  frete     <antiga>          ativa   —        —         —      —
  Sessões vivas: … <antiga> (executor, frete); <nova> (executor, —)
  ```

  É o processo compartilhado da seção 6.3: o começo da nova conversa não encerrou a antiga. A frente não passa para a nova (o Antigravity não diz que é continuação); volta com `ah takeover`.
- **Fim do processo.** Com o `tmux` encerrado, o `agy` morreu, e o `tools/ah board` mostrou `frete` órfã, com a dona `(morta)`, sem evento de fim.
- **Retomada com `-c` no interativo.** Ensaiada em 2026-12-15, no CLI 1.5.30 (seção "Retomada com `-c` no modo interativo", abaixo). No 1.5.24, a retomada em outro processo foi conferida com `agy -p --conversation` (acima).

Eventos do modo interativo:

```
{"tipo":"sessao-inicio","sessao":"<antiga>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T18:26:04.754Z"}
{"tipo":"abertura","sessao":"<antiga>","frente":"frete","id":"as-2","tickets":[],"em":"2026-12-04T18:27:06.512Z"}
{"tipo":"sessao-inicio","sessao":"<nova>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-04T18:27:25.668Z"}
```

## Retomada com `-c` no modo interativo

Data: 2026-12-15. Agente: Antigravity CLI 1.5.30. Ambiente: laboratório novo, com o harness 0.6.0 e os ramos `main`, `develop` e `stage` (HEAD em `develop`). O `agy` foi conduzido por `tmux`, como no modo interativo, com o mesmo ambiente.

Antes da retomada, um `agy -p` com o pedido de `tools/ah whoami` conferiu os ganchos na versão nova. O gancho gravou o `sessao-inicio` com `"agente":"antigravity"`. A resposta foi `Sessão <id curto> (executor) · frente: nenhuma`, sem aviso, em 13 s.

Passos e resultados:

1. `agy --mode accept-edits`. O `agy` pediu a confiança na pasta, e a resposta foi "Yes". O pedido de `tools/ah whoami` respondeu `Sessão <sessão> (executor) · frente: nenhuma`. O pedido de `tools/ah open frete` respondeu `Frente as-2 frete aberta.`
2. `/exit`. O `tools/ah board` mostrou `frete` órfã, com a dona `(morta)`.
3. `agy -c --mode accept-edits`. A conversa anterior voltou à tela. O pedido de `tools/ah whoami` respondeu `Sessão <sessão> (executor) · frente: as-2 frete`, com o mesmo id, em 9 s.
4. Com o `agy -c` aberto, o `tools/ah board` mostrou `frete` ativa e a sessão `sem processo`. No arquivo da sessão, o `pid` ficou `null`.

Eventos da sessão:

```
{"tipo":"sessao-inicio","sessao":"<sessão>","agente":"antigravity","origem":"novo","modelo":"gemini-4-neon-high","em":"2026-12-15T03:04:32.120Z"}
{"tipo":"abertura","sessao":"<sessão>","frente":"frete","id":"as-2","tickets":[],"em":"2026-12-15T03:04:57.715Z"}
{"tipo":"pid-instavel","sessao":"<sessão>","pid":<pid antigo>,"em":"2026-12-15T03:05:33.352Z"}
```

A retomada gravou uma linha `pid-instavel` e nenhum `sessao-inicio` novo. O resultado é o previsto na seção 8 do desenho: a frente continua com a sessão, e a vida da sessão passa a depender só do sinal. A demora de 175 s, vista no `--conversation` do 1.5.24, não apareceu com o `-c`. O `--conversation` não foi repetido no 1.5.30.

## O que não funcionou

- **Modelo do gancho fora da cópia do núcleo (defeito).** O `doctor` de um projeto recém-instalado com `--agentes antigravity` falha em `Ganchos do Antigravity instalados`, porque `MODELOS_COPIADOS` (`nucleo/lib/copia.mjs`) não inclui `antigravity/ganchos.json`. O `ah init` e o `ah atualizar` usam a mesma lista e não resolvem. O ensaio seguiu com o arquivo copiado à mão. Corrigido depois do ensaio, no commit 6d52ef9.
- **`sessao-inicio` em dobro com `--add-dir` de um worktree.** Provável carga do `.agents/hooks.json` do worktree junto com o do projeto. Sem efeito nas travas.
- **`UserPromptSubmit`** não disparou, nem no interativo.
- **T0 sem evento**, porque a configuração ilegível impede achar o estado. É o comportamento do núcleo, não do adaptador.

## Varredura de termos

```
$ node ferramentas/varre-termos.mjs
Nenhum termo proibido encontrado.
```

Código de saída: 0.
