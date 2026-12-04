# Adaptador do Antigravity: desenho

Desenho da issue #3 ("Adaptador: portar o harness para o Antigravity"). Escrito em 04/12/2026 a partir da conversa com o autor e da sondagem feita no mesmo dia. Ramo: `adaptador-antigravity`, a partir da `dev`.
As decisões marcadas **[autor]** foram ditas por ele; as marcadas **[desenho]** são escolhas de quem escreveu este documento e podem ser revistas.

## 1. Por quê

O harness só tem adaptador para o Claude Code. Quem abre um projeto com o harness no Antigravity (Google) consegue usar o `tools/ah`, mas sem travas automáticas, sem resumo no começo da sessão e com `AH_SESSAO=<id>` em cada chamada (`docs/agentes/README.md`). O Antigravity tem ganchos por comando externo, com eventos próximos dos que o contrato usa, e é o primeiro agente fora o Claude Code em que os ganchos foram ensaiados de ponta a ponta.

O público é o usuário comum, como nos outros cenários: não se sabe se ele vai usar o CLI (`agy`) ou o IDE **[autor]**. O harness precisa funcionar nas duas superfícies ou dizer, de forma visível, que as travas não valem.

## 2. Objetivos, não objetivos e anti-objetivos

**Objetivos**

- Adaptador `antigravity` que passa nos testes de contrato (`AH_ADAPTADOR=antigravity node --test teste/contrato-adaptadores.test.mjs`).
- `ah init --agentes antigravity` instala o arquivo de ganchos em `.agents/hooks.json` sem apagar ganchos de terceiros.
- O `tools/ah`, rodado pelo agente, reconhece o Antigravity e a sessão sem `AH_SESSAO`.
- Quando o agente em uso é o Antigravity e os ganchos não rodaram na sessão (IDE que não os executa, por exemplo), o `doctor` e o `whoami` avisam que as travas não valem e dizem o que fazer.
- Coluna do Antigravity em `capacidades-por-agente.md` e ensaio em `docs/referencia/ensaio-antigravity.md`, com versão, fonte e data.

**Não objetivos**

- Mudar o núcleo para readotar o pid de uma conversa retomada em outro processo (seção 6.3); fica registrado como pendência. A única mudança de vida da sessão no núcleo é o processo compartilhado (seção 6.3).
- Plugins do Antigravity (`agy plugin`), o modo ACP (`agy acp`) e agentes remotos (`--remote-agent`).
- Adaptadores do Codex e do OpenCode.

**Anti-objetivos**

- O IDE parecer protegido sem estar: um projeto aberto no IDE, sem ganchos rodando, em que nada avisa o usuário. É o que o caminho escolhido (seção 4) existe para evitar.
- Recusar o trabalho no Antigravity sem gancho: os agentes sem adaptador usam o `ah` com perdas declaradas, e o Antigravity segue a mesma regra.

## 3. Restrições

As do repositório (`AGENTS.md`): Node 22 ou mais novo, módulos ES, sem dependências; testes primeiro, sem rede, sobre repositórios descartáveis; textos em português, com exemplos inventados; toda recusa diz o motivo e o que fazer; mudança de comportamento atualiza `docs/referencia/comandos.md`; `npm test`, `node ferramentas/varre-termos.mjs` e `node ferramentas/verifica.mjs` com código 0 antes de integrar na `dev`.

Do roteiro (`docs/agentes/escrever-um-adaptador.md`): exemplos dos testes derivados de eventos gravados, nunca inventados; ferramenta desconhecida é erro de entrada (recusa), nunca `outra`.

## 4. Abordagens

1. **Um adaptador para o CLI e o IDE, com aviso quando o gancho não roda** (escolhida pelo autor). O mesmo `.agents/hooks.json` serve às duas superfícies, e o ensaio é feito nas duas. Se o IDE não executa os ganchos, o harness percebe que o agente em uso é o Antigravity e que a sessão nunca passou por um gancho, e avisa. A troca: depende de variáveis do Antigravity no ambiente dos comandos de shell; no CLI elas existem (seção 5); no IDE, o ensaio confirma.
2. **Só o CLI, com o IDE documentado como sem travas.** Mais barato (um ensaio, sem detecção), mas o usuário no IDE fica sem proteção e sem aviso, o que contraria o anti-objetivo.
3. **Recusar o trabalho quando o gancho não roda.** Protege, mas é incoerente com a degradação declarada que vale para os agentes sem adaptador.

## 5. O que a sondagem estabeleceu

Sondagem de 04/12/2026 com o `agy` 1.5.24 (o mais novo na data; `agy update` confirmou), em modo sem interface (`agy -p`), num repositório descartável com um gancho espião em `.agents/hooks.json`. O IDE e o App não foram sondados. O autor atualizou para o IDE 2.9.0 e o App 2.37.0; a máquina em que a sondagem rodou (acesso por SSH) ainda tinha o IDE 2.7.0 e o App 2.32.1. O ensaio registra a versão de cada superfície.

| Questão do roteiro | Resultado |
|---|---|
| Antes de comando de shell | `PreToolUse` com `toolCall.name: "run_command"` e o comando em `toolCall.args.CommandLine` |
| Antes de edição | `PreToolUse` com `write_file` e (pela documentação) `edit_file`; caminho absoluto em `toolCall.args.Path`. `edit_file` não foi gravado |
| Recusa | `{"decision":"deny","reason":"<motivo>"}` na saída padrão bloqueia; o modelo recebe `tool call denied by pre-tool hook: <motivo>`. Código 2 também bloqueia, com o prefixo `JSON hook "<nome>" failed: command failed: exit status 2, stderr: <motivo>`. Saída `{}` (sem `decision`) e gancho que sai com código 1 também bloqueiam: o agente falha fechado. Conferido com `touch`: nenhum arquivo criado |
| Permissão | `{"decision":"allow"}` |
| Começo e contexto | `SessionStart` uma vez por conversa; `{"injectSteps":[{"systemMessage":{"systemMessage":"<texto>"}}]}` chega ao modelo. Não há campo de origem |
| Retomada | `agy -p … --conversation <id>` não dispara `SessionStart`; o `conversationId` é o mesmo, num processo novo |
| Por interação | `Stop` uma vez por turno (`terminationReason`, `fullyIdle`, `continuationActive`); `PreInvocation` e `PostInvocation` a cada chamada ao modelo. `UserPromptSubmit` não disparou em `-p` |
| Fim | Não há evento de fim de sessão |
| Campos comuns | `conversationId`, `rootConversationId`, `cwd`, `workspacePaths`, `modelName`, `hookEventName`, `transcriptPath`, `artifactDirectoryPath`, `lastUserInput` |
| Subagente | `invoke_subagent` cria uma conversa no **mesmo processo**, com `SessionStart` próprio, `conversationId` próprio e `rootConversationId` igual ao da conversa-mãe; os `PreToolUse` do subagente passam pelo gancho com esses dois ids. Ferramentas internas também passam: `invoke_subagent`, `send_message`, `read_file` |
| Processo do gancho | Pai: o próprio `agy`. Pasta do processo: `.agents/` (não a raiz do projeto). O comando passa por um shell (`$VAR` e `$(…)` são interpretados) |
| Ambiente dos comandos de shell | `ANTIGRAVITY_AGENT=1`, `ANTIGRAVITY_CONVERSATION_ID` (id da conversa que roda o comando: no subagente, o do subagente), `ANTIGRAVITY_SOURCE_METADATA` (JSON com `conversationId` e `rootConversationId`), `ANTIGRAVITY_LS_VERSION=cli-1.5.24`. Pai do comando: o próprio `agy` |
| Ambiente do gancho | `ANTIGRAVITY_CONVERSATION_ID`; as demais variáveis acima não aparecem |
| Método | O `agy` lê o `AGENTS.md`, usa as skills de `.agents/skills/` e resolve `superpowers:<nome>` |
| Modo sem interface | `agy -p "<pedido>" --mode accept-edits --settings '{"permissions":{"allow":["command(node)"]}}' --output-format json`. Os ganchos do projeto rodaram sem pedido de confiança. Por SSH (servidor do VS Code), o login falha (`Using file-based token storage because SSH session detected`); sem `SSH_CONNECTION`, `SSH_CLIENT` e `SSH_TTY`, funciona |

Fontes: https://antigravity.google/docs/hooks e https://antigravity.google/docs/plugins?tab=cli (consultadas em 04/12/2026); relato no fórum de desenvolvedores, de agosto de 2026, de que o IDE 2.1.1 e o App 2.5.0 não executavam ganchos. O formato do arquivo segue a página de ganchos: um objeto de ganchos nomeados; em cada um, `SessionStart` e `Stop` são listas planas de `{type, command, timeout}`, e `PreToolUse` é uma lista de grupos `{matcher, hooks}`, com `matcher` em expressão regular.

## 6. Desenho

### 6.1 Correspondência de eventos **[desenho]**

| Evento do Antigravity | Evento do contrato | Observação |
|---|---|---|
| `SessionStart` com `conversationId` igual a `rootConversationId` | `inicio`, `origem: 'novo'`, `modelo: modelName` | Sem origem no agente, sempre `novo` (o contrato manda assim) |
| `SessionStart` de subagente (`conversationId` diferente de `rootConversationId`) | `sinal` da sessão-raiz | Um `inicio` aqui encerraria a sessão-mãe no mesmo processo e liberaria a frente dela |
| `PreToolUse` `run_command` | `antes`, `{tipo: 'comando', comando: CommandLine, shell: 'posix'}` | `shell: 'posix'` fora do Windows; no Windows, sem `shell` (o ensaio no Windows não é deste trabalho). O `cwd` do evento é o do topo do JSON (a raiz do projeto aberto, não a pasta do processo); os argumentos gravados não trazem pasta (`CommandLine`, `WaitMsBeforeAsync`, `toolSummary`). Se uma versão trouxer `args.Cwd` absoluto, ele vale no lugar do `cwd` do topo. O ensaio confere se o `cd` de um comando persiste no seguinte |
| `PreToolUse` `write_file`, `edit_file` | `antes`, `{tipo: 'edicao', arquivo: Path, ferramenta}` | |
| `Stop` | `sinal` | Uma vez por turno, como o `Stop` do Claude Code |
| `PreInvocation`, `PostInvocation`, `UserPromptSubmit` | não usados | Os dois primeiros rodam a cada chamada ao modelo (custo sem ganho); o terceiro não disparou |
| (não há) | `fim` | Fora de `EVENTOS_ENTREGUES`: a sessão morre com o processo ou com o sinal |

`EVENTOS_ENTREGUES = ['inicio', 'sinal', 'antes']`.

**Sessão:** `rootConversationId`, ou `conversationId` se o primeiro faltar. Subagentes falam pela sessão-mãe, como os do Codex.

**Seletor do `PreToolUse`:** `^(run_command|write_file|edit_file)$`. Só essas ferramentas chegam ao gancho; outra que chegue (seletor mudado à mão) é erro de entrada e recusa. A documentação avisa que os seletores usam o nome atual e não reescrevem nomes antigos (`write_to_file`, `replace_file_content`); se o ensaio mostrar outra ferramenta que escreve arquivo ou roda comando, ela entra no seletor e na tradução.

### 6.2 Saída **[desenho]**

| Situação | Saída padrão | Código |
|---|---|---|
| `inicio` | `{"injectSteps":[{"systemMessage":{"systemMessage":"<resumo>"}}]}` | 0 |
| `antes` permitido | `{"decision":"allow"}` | 0 |
| `antes` recusado | `{"decision":"deny","reason":"<mensagem>"}` | 0 |
| `sinal` (inclui o `Stop`) | `{}` (no `Stop`, nunca `decision: "continue"`, que impediria o agente de parar) | 0 |
| aviso (gancho com falha fora do `antes`) | `{}`, com o aviso na saída de erro | 0 |

A recusa vai por JSON e não por código 2 porque o modelo recebe o motivo sem o prefixo de falha. O `allow` é obrigatório: sem ele o agente recusa.

**Exceção, a T0:** a recusa cuja mensagem começa com `Recusado (T0)` sai com código 2 e a mensagem na saída de erro. O teste de contrato, comum a todos os adaptadores, exige código diferente de 0 quando o gancho quebra no `antes`, e a T0 é o caso em que o harness não conseguiu avaliar; o prefixo de falha do agente combina com isso. O agente bloqueia nos dois formatos (sondagem).

### 6.3 Vida da sessão e continuação

- **Pid:** o pai do gancho é o `agy`, e o `tools/ah` faz `exec` até o `node`; o pid gravado é o do agente, como no Claude Code.
- **Sem `fim`:** a sessão termina quando o processo do `agy` morre ou o sinal vence; a frente fica órfã, disponível para `ah takeover` ou `ah open`.
- **Várias conversas no mesmo processo [autor].** O IDE e o App do Antigravity foram feitos para vários agentes em paralelo, e é provável que todos rodem num processo só; no CLI, os subagentes já rodam assim (sondagem). Hoje, um começo `novo` num processo encerra as outras sessões dele e libera as frentes delas, o que derrubaria agentes que estão trabalhando, sem aviso. Por decisão do autor (caminho A), o adaptador declara que o processo abriga várias conversas (o campo `processoCompartilhado: true` no evento `inicio`), e o núcleo, para esse adaptador, não encerra nem substitui as outras sessões do processo quando chega um começo. A troca aceita: depois de uma nova conversa no CLI (`/clear` ou equivalente), a sessão antiga fica com a frente até o processo fechar ou o sinal vencer (`sessoes.prazoDoSinalMin`, padrão de 120 min), e a frente volta com `ah takeover`. A herança não existiria de qualquer forma, pois o Antigravity não informa a origem. O campo é opcional no contrato (ausente vale `false`) e entra em `docs/agentes/contrato.md`, no lugar do aviso "Atenção a processos que abrigam várias sessões" de `escrever-um-adaptador.md`.
- **Retomada em outro processo** (`--conversation`, `-c`): o id é o mesmo e não há `SessionStart`. O primeiro evento seguinte encontra o pid antigo morto, e o núcleo descarta o pid (`pid-instavel`); a vida passa a depender só do sinal. A frente continua com a sessão. Readotar o pid novo é mudança do núcleo, fora deste trabalho (pendência).

### 6.4 Arquivo de ganchos e o `init` **[desenho]**

`modelos/antigravity/ganchos.json`, um objeto com um único gancho nomeado, `agent-harness`:

```json
{
  "agent-harness": {
    "SessionStart": [{ "type": "command", "command": "../tools/ah gancho antigravity", "timeout": 60 }],
    "PreToolUse": [{ "matcher": "^(run_command|write_file|edit_file)$", "hooks": [{ "type": "command", "command": "../tools/ah gancho antigravity", "timeout": 60 }] }],
    "Stop": [{ "type": "command", "command": "../tools/ah gancho antigravity", "timeout": 60 }]
  }
}
```

- O caminho `../tools/ah` vale porque o gancho roda na pasta `.agents/` (sondagem). Num worktree, o `.agents/hooks.json` e o `tools/ah` são os do worktree, ambos versionados. Se o ensaio no IDE mostrar outra pasta de trabalho, troca-se por `"$(git rev-parse --show-toplevel)"/tools/ah`.
- O tempo-limite de 60 s dá folga ao núcleo, que pode levar cerca de 5 s numa consulta ao `gh`. O padrão do agente é 30 s.
- O `init` mescla `.agents/hooks.json`: troca a chave `agent-harness` pela do modelo e mantém as demais. Arquivo inválido (não é JSON, não é objeto, `agent-harness` que não é objeto) recusa antes de gravar qualquer coisa, como o `.claude/settings.json` hoje. `AGENTES_SUPORTADOS` ganha `antigravity`; o commit que o `init` imprime leva `.agents/hooks.json` quando o Antigravity está entre os agentes instalados (só os arquivos de ganchos dos agentes da instalação entram: um `.agents/hooks.json` próprio de um projeto sem o Antigravity fica de fora, correção da revisão final).
- O `init` deixa de ter o Claude Code escrito dentro do fluxo: cada agente suportado declara o arquivo que recebe e a função que mescla. A forma da tabela fica com o construtor, desde que o código continue curto e legível.
- A mesma tabela serve ao `doctor` e ao `ah atualizar`. Hoje os dois só conhecem o Claude Code: o `doctor` confere se os ganchos instalados são iguais ao modelo e ensaia o gancho com um `git push` que tem de ser recusado; o `atualizar` não grava fora do núcleo, só acusa os ganchos do `.claude/settings.json` que diferem do modelo e manda rodar o `init`. Com o Antigravity, o `doctor` confere a chave `agent-harness` do `.agents/hooks.json` e ensaia `tools/ah gancho antigravity` com um `PreToolUse` gravado; o `atualizar` percorre a mesma tabela e acusa `.agents/hooks.json (ganchos)` quando a mescla mudaria o arquivo, com o mesmo `Faça:` de rodar o `init`. Sem isso, um projeto atualizado ficaria com o gancho velho, sem que o `doctor` percebesse. (A primeira versão deste desenho dizia que o `atualizar` reaplicava a mescla; o código, desde antes do Antigravity, só acusa. Correção da revisão final.)
- **Windows:** o `init` instala igual e avisa que o gancho do Antigravity não foi ensaiado no Windows. Sem `sh`, o `agy` bloquearia todas as ferramentas, porque falha fechado. Fica como pendência.
- O `.agents/hooks.json` é caminho protegido no Antigravity: o agente precisa de aprovação do usuário para editá-lo. Isso protege o gancho contra o próprio agente e não pede nada do harness.

### 6.5 Detecção do agente e da sessão **[desenho]**

- `INDICADORES` (`registro.mjs`) ganha `['antigravity', ['ANTIGRAVITY_AGENT', 'ANTIGRAVITY_CONVERSATION_ID']]`, antes do Claude Code, seguindo a regra de "Detalhes que decidem código", item 2.
- `sessaoDoAmbiente` (`registro.mjs`) dá o id da sessão de um comando: `AH_SESSAO`, se definida; senão o que o adaptador do agente em uso lê do ambiente (`sessaoNoAmbiente`, exportada por cada adaptador); senão `CLAUDE_CODE_SESSION_ID`, como antes, para agente sem adaptador. Ela substitui a antiga `idDaSessao` de `sessao.mjs`, que saiu na execução. No Antigravity, `sessaoNoAmbiente` lê `rootConversationId` de `ANTIGRAVITY_SOURCE_METADATA` (JSON; se não for lido, ou se o id não servir de nome de arquivo, ignora-se), senão `ANTIGRAVITY_CONVERSATION_ID`. Assim um comando do subagente cai na sessão-mãe, a mesma do gancho. O id vem do adaptador do agente que `agenteEmUso` reconhece, para que agente e sessão nunca discordem.
- **Agente dentro de agente.** O ambiente sozinho não diz quem é o pai: o filho herda as variáveis do pai. Com o Antigravity antes do Claude Code, o `agy` aberto dentro do Claude Code (o caso dos ensaios) sai certo; o Claude Code aberto dentro do `agy` sai errado e precisa de `AH_AGENTE=claude-code` ou `AH_SESSAO`. É o mesmo limite que já vale para o Codex e o OpenCode; fica registrado em `capacidades-por-agente.md`.

### 6.6 Aviso quando o gancho não roda **[desenho]**

Condição: o agente em uso tem adaptador ligado em `.harness/config.json`, o adaptador entrega `antes`, a sessão do agente é conhecida pelo ambiente (seção 6.5) e **nenhum gancho dessa sessão chegou ao harness nos últimos 2 minutos**. A janela vale só para o adaptador que a declara (`JANELA_DO_GANCHO_MS`, exportada pelo do Antigravity); nos outros, só a falta da marca avisa (correção da revisão final, abaixo).

A marca é a hora do último gancho, gravada só pelo `tools/ah gancho` (em `inicio`, `sinal` e `antes`), nunca pelo `whoami`, pelo `open` ou por outro comando. Basta "sessão registrada" não serve: o `whoami` e o `open` registram a sessão que não existe, e o aviso sumiria no segundo comando. A janela curta funciona porque o próprio `tools/ah` que o agente roda passa antes pelo `PreToolUse`: com os ganchos rodando, a marca tem segundos. Isso também cobre a conversa começada no CLI e retomada no IDE, em que a sessão já existe mas os ganchos pararam. Se a marca for campo novo do registro da sessão, ele é opcional e não muda o esquema; se o sinal já for renovado só pelo gancho, o construtor pode usá-lo no lugar.

- `tools/ah doctor`: o item "Adaptador do agente em uso" sai como aviso: `os ganchos do <agente> não rodaram nesta sessão: as travas automáticas não valem` e `Faça:` com o que cabe ao agente. No Antigravity, abrir o projeto no `agy` ou conferir os ganchos em `/hooks`. Quando `ANTIGRAVITY_LS_VERSION` existir, o aviso diz a superfície.
- `tools/ah whoami`: a mesma linha de aviso antes da saída normal.
- A condição é geral e não depende do Antigravity: vale também para o Claude Code com os ganchos desligados. Mas lá a janela de 2 minutos daria aviso falso: o modo `!` do usuário e a ferramenta Monitor (fora do seletor do `PreToolUse`) rodam o `tools/ah` sem passar pelo gancho, e o `Faça:` levaria a um laço. Decisão da revisão final: a janela é do adaptador que a exporta (`JANELA_DO_GANCHO_MS`, no Antigravity, onde todo comando do agente passa pelo `PreToolUse`); nos demais, só a ausência da marca avisa, porque o `SessionStart` do Claude Code sempre a cria.
- Limite: se o IDE não puser nenhuma variável do Antigravity no ambiente dos comandos, o harness não reconhece o agente, e o aviso não aparece. O `doctor` já cobre esse caso com o aviso de agente sem adaptador (`AH_AGENTE=<nome>`). O ensaio no IDE decide se é preciso mais.

### 6.7 Método e instalação

O `agy` lê o `AGENTS.md` e as skills de `.agents/skills/`, o mesmo lugar que o README já usa para o Codex. O método só ganha o nome: `PASTA_DO_AGENTE` (`nucleo/extensoes/metodo/colecoes.mjs`) passa a ter `antigravity: '.agents/skills'`, e `extensoes.metodo.agentes` aceita `antigravity`. O texto anterior dizia que nada mudava no método; sem o nome na tabela, a extensão recusava `antigravity` em `agentes`, e o aluno que só usa o Antigravity não tinha o que pôr na lista (correção da revisão final). O README, em "Instalar num projeto", cita o Antigravity entre os agentes com adaptador (passo 4, `init --agentes claude-code,antigravity`) e entre os agentes do método (passo 5).

### 6.8 Testes

- Eventos gravados anonimizados em `teste/eventos-gravados/antigravity/`: `inicio.json`, `inicio-subagente.json`, `pre-run-command.json`, `pre-write-file.json`, `pre-edit-file.json` (gravar no começo do trabalho, pois a sondagem não pegou um `edit_file`) e `stop.json`. Id `00000000-0000-4000-8000-000000000001`, pasta `/tmp/loja`, sem nome de pessoa nem caminho real.
- `exemplos.mjs` no formato do Claude Code, sem `inicio.continuacao` e sem `fim`.
- Núcleo, processo compartilhado: com o adaptador marcado, um `inicio` novo no mesmo pid não encerra a outra sessão nem libera a frente dela; sem a marca, o comportamento atual continua (teste existente).
- Testes próprios do adaptador: subagente vira sinal da raiz; a sessão vem de `rootConversationId`; ferramenta fora do seletor é recusa; saída do `antes` permitido é `{"decision":"allow"}`.
- `init`: mescla em `.agents/hooks.json` vazio, com ganchos de terceiros, com versão antiga do `agent-harness` e com arquivo inválido.
- `agenteEmUso` e `sessaoDoAmbiente` com as variáveis do Antigravity, inclusive o metadado do subagente e a herança dentro do Claude Code.
- `doctor` e `whoami`: aviso com adaptador ligado e sem gancho recente (sessão inexistente, sessão criada pelo `whoami`, marca velha); nenhum aviso com marca recente.
- `doctor` e `atualizar` com `.agents/hooks.json`: conferência do modelo, ensaio do gancho, reaplicação.

### 6.9 Ensaio

O roteiro de `docs/agentes/provar.md`, com o projeto descartável instalado por `ah init --agentes antigravity`:

- **CLI sem interface (`agy -p`):** T1, T2, T3, T4 (edição e comando), T5 e T0; resumo no começo; `eventos.jsonl`; `doctor` dentro do agente; subagente na mesma sessão.
- **CLI interativo:** nova conversa no mesmo processo, retomada (`-c`), pedido de confiança na primeira abertura, `UserPromptSubmit`. Pode ser conduzido por `tmux send-keys` ou pelo autor num terminal.
- **IDE e App (pelo autor):** se os ganchos rodam; quais variáveis chegam aos comandos; se dois agentes em paralelo compartilham o pid do gancho e mantêm cada um a sua frente (seção 6.3); se o aviso da seção 6.6 aparece quando os ganchos não rodam. Versões registradas (IDE 2.9.0, App 2.37.0).

Resultado em `docs/referencia/ensaio-antigravity.md`, no formato de `ensaio-claude-code.md`.

### 6.10 Documentação

- `docs/referencia/capacidades-por-agente.md`: coluna do Antigravity (itens a até i), seção "O que não fica coberto", fontes e nota de versão.
- `docs/referencia/comandos.md`: `ah init --agentes antigravity`, o arquivo instalado, o aviso do `doctor` e do `whoami`, a detecção da sessão.
- `docs/agentes/README.md` e `escrever-um-adaptador.md`: o Antigravity entre os agentes com adaptador; a lição do subagente no mesmo processo (usar o id-raiz) para os próximos adaptadores.
- README: agentes com adaptador e passo de instalação.

## 7. O que fica para o construtor

- A forma da tabela de agentes no `init` (seção 6.4).
- Onde mora a leitura de `ANTIGRAVITY_SOURCE_METADATA`: no adaptador, exportada, ou em `sessao.mjs`.
- A ordem das tarefas, desde que os eventos gravados (com o `edit_file`) venham antes do adaptador e os testes venham antes do código.

## 8. Pendências conhecidas

- Retomada em outro processo deixa a sessão sem pid (seção 6.3); readotar o pid é mudança do núcleo.
- Herança da frente numa nova conversa do mesmo processo: o Antigravity não informa a origem; com o processo compartilhado (seção 6.3), a frente fica com a sessão antiga até o sinal vencer e volta com `ah takeover`.
- Ferramentas que não passam pelo seletor e podem escrever ou executar: `call_mcp_tool`, ferramentas de navegador, ferramentas de plugins. Ficam registradas em "O que não fica coberto".
- IDE e App: dependem do ensaio do autor (roteiro no registro da execução, `docs/superpowers/plans/2026-12-04-adaptador-antigravity-registro.md`).
- As achadas na execução e no ensaio do CLI estão no mesmo registro.
