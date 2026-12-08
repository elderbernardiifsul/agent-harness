# Escrita de um adaptador

Este passo a passo é executado no clone do agent-harness. Requisitos: Node 22 ou mais novo e `npm test` passando no clone. Leitura prévia: [contrato.md](contrato.md) e [exemplo-claude-code.md](exemplo-claude-code.md). O agente recebe um nome curto, em minúsculas (`<agente>` adiante), que aparece no nome do arquivo, no registro e em `tools/ah gancho <agente>`.

## 1. Levantamento dos ganchos do agente

Toda informação deve vir da **documentação oficial** do agente (a página de ganchos, plugins ou extensões), e não da memória nem de exemplos de terceiros. Anote a URL e a data da consulta. O ponto de partida é [capacidades-por-agente.md](../referencia/capacidades-por-agente.md), onde Claude Code, Codex, OpenCode e Antigravity já estão resumidos, com as fontes.

Questões a responder para o agente:

| Questão | Motivo |
|---|---|
| Que evento ocorre **antes** da execução de um comando de shell? Ele pode impedir a execução? | Corresponde ao "antes": sem ele não há trava |
| Que evento ocorre antes da edição ou da criação de um arquivo? Com que nomes de ferramenta, e em que campo vem o caminho? | Corresponde à T4 na edição |
| Como o gancho **recusa**, e como a mensagem chega ao modelo? (código de saída, JSON na saída, exceção) | Corresponde ao `traduzirSaida` da recusa |
| Que evento ocorre no **começo** da sessão? Ele indica se a sessão é nova ou continuação (limpa, compactada, retomada)? É possível inserir texto no contexto do modelo? | Corresponde ao "inicio" e ao resumo |
| Existe evento por interação (pedido do usuário, fim de resposta)? | Corresponde ao "sinal" |
| Existe evento de **fim** de sessão? Com motivo? Ao limpar a conversa, o fim da antiga chega antes do começo da nova? | Corresponde ao "fim" e ao `continuacao` |
| Em que campos vêm o **id da sessão** e a **pasta**? Existe variável de ambiente com o id nos comandos de shell do agente? | `sessao`, `cwd` e o `ah` executado pelo agente |
| Como o gancho é chamado: comando externo com JSON na entrada padrão, ou código dentro do agente (plugin)? | Define o formato do arquivo de gancho |
| Onde fica o arquivo de ganchos **do projeto**? O carregamento exige confiança ou aprovação? | Define o que o `init` instala |
| Existe modo sem interface (um pedido pela linha de comando)? | Viabiliza o ensaio |

A situação conhecida hoje está abaixo. As fontes e os detalhes estão em `capacidades-por-agente.md`. O Antigravity já tem adaptador, ensaiado no CLI. Os dados de Codex e OpenCode vêm **da documentação, sem ensaio**:

- **Antigravity CLI 1.5.24 (adaptador `antigravity`, ensaiado em 2026-12-04; IDE 2.9.0 e App 2.37.0: a ensaiar pelo autor):** ganchos por comando externo em `.agents/hooks.json`, com JSON na entrada padrão. `PreToolUse` com `run_command` (comando em `toolCall.args.CommandLine`), `write_file` e `edit_file` (caminho em `toolCall.args.Path`); recusa por `{"decision":"deny","reason":…}` na saída padrão, e, sem `{"decision":"allow"}`, a ferramenta não roda. `SessionStart` sem origem, com o contexto em `injectSteps`; `Stop` por turno; sem evento de fim; `UserPromptSubmit` não dispara. Sessão em `rootConversationId`; nos comandos de shell, `ANTIGRAVITY_SOURCE_METADATA` e `ANTIGRAVITY_CONVERSATION_ID`. Subagentes e conversas novas (`/clear`) rodam no mesmo processo. Ensaio em [ensaio-antigravity.md](../referencia/ensaio-antigravity.md).

- **Codex 0.166.0:** `PreToolUse` com seletor `Bash` (comando em `tool_input.command`) e `apply_patch` (o caminho está dentro do texto do patch, em `tool_input.command`); recusa por código 2 com o motivo na saída de erro, ou por `hookSpecificOutput.permissionDecision: "deny"`; `SessionStart` com `source` (`startup`, `resume`, `clear`, `compact`, `fork`) e texto na saída padrão incorporado ao contexto; `UserPromptSubmit`, `Stop` e `SessionEnd` (`reason` sempre `other`); `session_id` e `model` no JSON; arquivo `.codex/hooks.json`, que só é carregado com a pasta marcada como confiável e cada gancho confiado em `/hooks`. No ensaio de 2026-11-12, os ganchos não dispararam por falta dessa confiança. Apenas as variáveis `CODEX_THREAD_ID` e `CODEX_SESSION_ID` foram observadas nos comandos de shell.
- **OpenCode 2.2.2:** não há gancho por comando externo. O mecanismo é um plugin em `.opencode/plugins/<nome>.js`. `ctx.tool.hook("execute.before")` recebe um objeto (e não JSON na entrada padrão) com `tool` (`shell`, `edit`, `write`, `patch`), `sessionID` e `input`. A recusa é feita lançando uma exceção (documentada apenas no guia de migração e confirmada no ensaio). Não há evento de começo nem de fim de sessão com origem. O contexto entra pelo gancho `ctx.session.hook("context")`, executado antes de cada chamada ao modelo. Nos comandos de shell aparecem `OPENCODE_SESSION_ID` e `OPENCODE=1` (observados no ensaio, sem documentação).

## 2. Correspondência com os quatro eventos

A tabela abaixo, preenchida, dá origem ao `EVENTOS` do módulo e à coluna do agente em `capacidades-por-agente.md`.

| Evento do contrato | Evento do agente | Campo da sessão | Campo da pasta | Formato da resposta |
|---|---|---|---|---|
| `inicio` | | | | texto no contexto do modelo |
| `sinal` | | | | nada (no contrato; ver a nota abaixo) |
| `antes` (comando) | | | | recusa: ? / permite: ? |
| `antes` (edição) | | | | recusa: ? / permite: ? |
| `fim` | | | | nada |

Para cada linha sem correspondente, ver "Evento ausente", no fim deste arquivo.

"Nada" é a resposta do núcleo (`{}`), não a do agente. O adaptador escreve na saída o que o agente exige para aceitar o gancho. Se o agente espera JSON válido na saída padrão de um evento, `traduzirSaida` devolve `{}` em texto nesse evento, e não uma saída vazia. Esse é o caso do `Stop` do Codex, segundo a tabela de capacidades.

O `continuacao: true` do `fim` só se marca quando o motivo do fim indica, sem ambiguidade, que outra sessão vem em seguida no mesmo processo. Um `fim` sem essa marca encerra a sessão, e sessão encerrada não é herdada. Se o agente manda o fim da conversa antiga antes do começo da nova, a frente não passa para a sessão nova. A frente fica órfã (`ah takeover`). Se o agente não informa motivo útil (no `SessionEnd` do Codex, `reason` é sempre `other`), há duas escolhas. A escolha depende da ordem real dos eventos, vista no ensaio (passo 3):

- o fim nunca chega antes de um começo de continuação: entregue o `fim` normalmente;
- o fim pode chegar antes (como no `/clear` do Claude Code): não entregue o `fim` (fica fora de `EVENTOS_ENTREGUES`). A herança passa a vir só do começo de continuação no mesmo processo. A sessão termina com o processo ou com o sinal vencido (linha `fim` de "Evento ausente").

## 3. Gravação de eventos reais

Antes de escrever a tradução, grave os eventos que o agente envia de fato. Num repositório descartável (`mktemp -d`, `git init`, um commit, sem remoto), instale um gancho espião que apenas grava a entrada num arquivo e sai com código 0. No "antes", o espião grava e recusa `git push`, para verificar como a recusa chega ao modelo. Execute o agente no modo sem interface com três pedidos: um comando de shell, a criação de um arquivo e `git push origin main`. Se possível, provoque também a continuação (limpar, compactar, retomar).

Cada JSON vai para `teste/eventos-gravados/<agente>/<evento>.json`, **anonimizado**: id da sessão `00000000-0000-4000-8000-000000000001`, pasta `/tmp/loja`, nenhum nome de pessoa, de máquina ou caminho real (`node ferramentas/varre-termos.mjs` confere os termos proibidos).

Em seguida, escreva `teste/eventos-gravados/<agente>/exemplos.mjs`, que exporta `exemplos(cwd)`, a partir de uma cópia de `teste/eventos-gravados/claude-code/exemplos.mjs` com os arquivos trocados. O formato está descrito no topo de `teste/contrato-do-adaptador.mjs`: `inicio.novo` (e `inicio.continuacao`, se houver), `sinal`, `antes.recusado` (`git push origin main`), `antes.permitido` (`git status`), `antes.edicao` (se o agente informa edições), `fim.encerra` (e `fim.continua`, se houver) e `invalidas` (opcional). Um exemplo derivado de um evento gravado (com um campo trocado) é aceito. Um exemplo inventado do zero não é aceito.

## 4. Módulo do adaptador

Crie `nucleo/adaptadores/<agente>.mjs` a partir de uma cópia de `nucleo/adaptadores/claude-code.mjs` e substitua:

- `AGENTE` pelo nome do agente;
- `EVENTOS_ENTREGUES` pelos eventos que o agente de fato entrega;
- as tabelas `EVENTOS`, `ORIGENS`, `FIM_QUE_CONTINUA`, `COMANDOS`, `EDICOES` pelos nomes usados pelo agente;
- os nomes dos campos (`session_id`, `cwd`, `hook_event_name`, `tool_name`, `tool_input`);
- `traduzirSaida`, conforme o mecanismo do agente para recusar e para inserir contexto.

Os elementos comuns a todos os agentes permanecem: a validação da sessão (`validarNomeSeguro`), a exigência de pasta absoluta e existente, o erro com `tipo`, o `tipoProvavel` que aceita texto bruto, o `acaoLeniente` que nunca lança exceção, e o tratamento de ferramenta desconhecida como erro (recusa), nunca como `outra`. Se o caminho do arquivo vem dentro de outro texto (como no patch do Codex), extraia todos os caminhos e envie-os em `acao.arquivos`. O campo é descrito na seção "A ação do antes" de [contrato.md](contrato.md). Sem extração segura, trate a ação como erro de entrada (recusa) ou declare que a T4 na edição não vale para o agente.

## 5. Arquivo de gancho

O arquivo fica em `modelos/<agente>/` (o teste de contrato confere a existência da pasta). A função dele é, em cada evento, executar `tools/ah gancho <agente>` **a partir da raiz do projeto** (ou com o caminho absoluto dela). O comando recebe o JSON do evento na entrada padrão. A função dele também é devolver ao agente a saída padrão, a saída de erro e o código de saída.

- **Agente com ganchos por comando** (Claude Code, Codex e Antigravity): o arquivo de configuração chama `tools/ah gancho <agente>`, usando a variável com a raiz do projeto fornecida pelo agente, se houver.
- **Agente com plugin** (OpenCode): o plugin monta um JSON com os campos do evento, inicia `tools/ah gancho <agente>` como processo filho, escreve o JSON na entrada padrão e lê a saída. No "antes", se o código de saída indica recusa, o plugin lança a exceção (ou o mecanismo equivalente do agente) com a mensagem. Se o processo pai do filho não for o agente, o plugin passa `AH_PID_AGENTE`, com o pid do processo do agente, no ambiente do filho. Esse caso ocorre quando o pid do plugin é o do servidor.
- **Tempo de resposta:** o "antes" é executado a cada ferramenta, e nada lento deve entrar nesse caminho. Se o agente impõe tempo-limite por gancho, convém deixar folga, pois o núcleo pode levar cerca de 5 s numa consulta ao `gh`.

## 6. Registro do adaptador

1. `nucleo/adaptadores/registro.mjs`: acrescente o módulo em `ADAPTADORES` (`'<agente>': meuAgente`). É por esse registro que `tools/ah gancho <agente>`, o `doctor` e os testes de contrato localizam o adaptador.
2. Se o agente define uma variável própria no ambiente dos comandos de shell, confira se ela consta em `INDICADORES` (mesmo arquivo). Se não constar, acrescente-a antes das variáveis do Claude Code, que vazam para agentes abertos a partir dele. Com isso, o `doctor` identifica o agente em uso.
3. No módulo do adaptador, `sessaoNoAmbiente(env)`: devolva o id da sessão a partir das variáveis que o agente define no ambiente dos comandos (ou `null`). Assim, os comandos `tools/ah` executados pelo agente identificam a sessão sem `AH_SESSAO`. `sessaoDoAmbiente` (`nucleo/adaptadores/registro.mjs`) consulta `AH_SESSAO`, depois o adaptador do agente em uso, depois `CLAUDE_CODE_SESSION_ID`. Sem `sessaoNoAmbiente`, o agente precisa executar `AH_SESSAO=<id> tools/ah …`. Opcionais, para o aviso de gancho que não roda (`avisoSemGancho`, mesmo arquivo): `FACA_SEM_GANCHO`, o que o usuário faz para religar os ganchos; `superficie(env)`, a versão do agente; e `JANELA_DO_GANCHO_MS`, só se todo comando do agente passa pelo `antes`, inclusive o `tools/ah`. Com a janela, o aviso também sai quando a marca do gancho é mais velha que ela. Sem a janela, o aviso só sai quando a marca falta (o Claude Code tem comandos fora do gancho, como o modo `!`).
4. `nucleo/lib/ganchos.mjs`, `INSTALACAO`: acrescente a entrada do agente com o arquivo de ganchos no projeto, o modelo em `modelos/`, a função que mescla sem apagar os ganchos de terceiros e a que confere o arquivo existente. Acrescente o modelo em `MODELOS_COPIADOS` (`nucleo/lib/copia.mjs`), senão o `doctor` do projeto instalado não o acha. `AGENTES_SUPORTADOS`, do `init`, vem dessa tabela, e o commit que o `init` imprime leva o arquivo de ganchos de cada agente instalado. Os itens do `doctor` de cada agente estão escritos à mão em `nucleo/comandos/doctor.mjs`, um conjunto por agente. Esses itens conferem se os ganchos instalados são iguais ao modelo e ensaiam uma recusa pelo gancho. Um adaptador novo precisa dos seus. No `.harness/config.json` do projeto, `agentes` lista os adaptadores ativos.

## 7. Testes de contrato

```sh
AH_ADAPTADOR=<agente> node --test teste/contrato-adaptadores.test.mjs
```

Cada falha indica o que falta, por exemplo `o adaptador <agente> não informa o diretório (campo cwd) no evento antes-da-ferramenta`. O ciclo de correção se repete até os testes passarem. Depois, rode a suíte inteira, `npm test`. Os detalhes estão em [provar.md](provar.md).

## 8. Ensaio com o agente real

Os testes verificam a tradução. O ensaio verifica que o agente chama o gancho e respeita a recusa. O roteiro e a lista de verificação estão em [provar.md](provar.md), seção "Ensaio com o agente real".

## 9. Registro do ensaio

Crie `docs/referencia/ensaio-<agente>.md` no formato de `ensaio-claude-code.md`: data, versão do agente (`<agente> --version`), preparação, comandos exatos, resposta do agente, eventos de `eventos.jsonl` e o que não funcionou. Atualize a coluna do agente em `capacidades-por-agente.md`, substituindo "não ensaiado" pelo resultado do ensaio, e a seção "O que não fica coberto em cada agente".

## Evento ausente

`EVENTOS_ENTREGUES` declara apenas os eventos que o agente entrega. A ausência dos demais é a **degradação declarada**. Os testes de contrato pulam o evento e mostram `não entrega o evento <evento>`. O `tools/ah doctor` avisa o que deixa de valer (o texto vem de `O_QUE_SE_PERDE`, em `registro.mjs`).

| Evento ausente | Consequência | Alternativa |
|---|---|---|
| `inicio` | Não há resumo no começo; a sessão só é registrada no primeiro sinal ou no `ah open`; a herança da frente na continuação não ocorre (é o começo que a realiza) | Incluir no `AGENTS.md` do projeto a instrução de executar `AH_SESSAO=<id> tools/ah whoami` no começo. Se o agente tem um gancho executado antes de cada chamada ao modelo, o plugin pode enviar o `inicio` na primeira chamada de cada sessão. O `context` do OpenCode é um gancho desse tipo. Essa alternativa não tem ensaio |
| `sinal` | O sinal só se renova a cada ferramenta (o "antes" o renova). Uma sessão que conversa sem usar ferramenta por mais de `sessoes.prazoDoSinalMin` (padrão de 120 min) parece morta. A frente dela aparece como órfã (outra sessão pode assumi-la com `ah takeover`) e a T4 deixa de proteger o worktree dela | Usar como sinal qualquer evento por interação que o agente ofereça, mesmo sem capacidade de recusa |
| `antes` | **Nenhuma trava automática** vale: o agente pode trocar o ramo do checkout principal, executar `git add -A`, descartar trabalho, escrever no worktree de outra sessão e enviar a ramo protegido | Restam apenas a proteção de ramo no servidor (GitHub) e as regras escritas no `AGENTS.md`. Essa limitação deve constar no ensaio e na tabela de capacidades |
| `antes` só para comando, sem edição | A T4 não detecta a edição de arquivo feita pela ferramenta de edição do agente (apenas a escrita por comando de shell) | Declarar na tabela de capacidades |
| `fim` | A sessão não é encerrada quando o agente fecha. Ela morre quando o processo termina (ou o sinal vence), e a frente fica órfã, disponível para `ah takeover` ou `ah open` de outra sessão. Sem o fim seguido de continuação, a herança ainda ocorre se o começo seguinte vier do mesmo processo com `origem: 'continuacao'` | Nenhuma ação no adaptador; é o comportamento padrão |
| Capacidade de recusa (o gancho só observa) | Equivale à ausência do `antes` | Enviar o "antes" assim mesmo registra a recusa em `eventos.jsonl` sem impedir nada. Nesse caso, `antes` não deve ser declarado |
| Id da sessão no gancho | O adaptador não é viável, pois todo o núcleo é organizado por sessão | Usar o `ah` sem adaptador, com `AH_SESSAO` |

**Atenção a processos que abrigam várias sessões.** O núcleo trata as sessões do mesmo processo (mesmo pid e hora de início) como uma única conversa. Um começo novo nesse processo encerra as outras sessões dele e libera as frentes delas. Um começo de continuação substitui essas sessões e herda as frentes. Num agente que executa várias sessões simultâneas num único processo (um IDE com vários agentes, um servidor com plugin), esse comportamento derrubaria sessões vivas. Nesse caso, marque o `inicio` com `processoCompartilhado: true`: o núcleo deixa as outras sessões do processo como estão. O que se perde: uma conversa nova que substitui a anterior não herda a frente. A frente fica com a antiga até o processo fechar ou o sinal vencer, e volta com `ah takeover`. Registre no ensaio se os agentes em paralelo de fato compartilham o pid.

**Subagente no mesmo processo: use o id da conversa-raiz.** No Antigravity, um subagente é uma conversa nova dentro do mesmo processo, com `SessionStart` e id próprios, e os comandos dele passam pelo mesmo gancho. Se o adaptador usasse o id do subagente, cada subagente seria uma sessão à parte, sem a frente da mãe. A T4 o trataria como outra sessão no worktree da mãe. O `inicio` dele, num processo não marcado como compartilhado, encerraria a mãe e liberaria a frente dela. A solução do adaptador `antigravity`: a sessão é sempre a da conversa-raiz (`rootConversationId`), o começo de um subagente vira `sinal` da raiz, e o `ah` rodado pelo subagente lê a raiz do ambiente (`ANTIGRAVITY_SOURCE_METADATA`), para que gancho e comando caiam na mesma sessão. Se o agente tem subagentes, descubra na gravação de eventos (passo 3) se eles trazem o id da raiz e se rodam no mesmo processo. Confira no ensaio: um subagente que roda `tools/ah whoami` deve mostrar a sessão-mãe, sem `substituida` em `eventos.jsonl`.
