# Adaptador do Antigravity: registro de execução

Registro da execução do plano `docs/superpowers/plans/2026-12-04-adaptador-antigravity.md` (desenho: `docs/superpowers/specs/2026-12-04-adaptador-antigravity-design.md`, issue #3), no ramo `adaptador-antigravity`, criado a partir da `dev`, em 04/12/2026. Execução por tarefas: um implementador por tarefa, revisão de cada entrega e consertos pequenos feitos pelo controlador. Sem push e sem merge na `dev`: os dois esperam a ordem do autor.

## Commits

| Tarefa | Commit | O que entrou |
|---|---|---|
| — | `1bdd1c8` | o desenho |
| — | `8a572f9` | o plano |
| 1 | `62c3f9f` | adaptador `antigravity`, modelo dos ganchos e eventos gravados |
| 2 | `4eec008` | `inicio` com `processoCompartilhado: true` não encerra as outras sessões do processo |
| 3 | `b85fe15` | o `ah` reconhece o Antigravity e a sessão-raiz pelo ambiente (`sessaoDoAmbiente`) |
| 4 | `2bfe9b3` | marca do último gancho e aviso no `doctor` e no `whoami` quando os ganchos não rodam |
| 5 | `e4a9c53` | o `init` instala os ganchos em `.agents/hooks.json` (tabela `INSTALACAO` por agente) |
| 5, conserto | `2cd162a` | `comandos.md`: a recusa de agente não suportado lista o `antigravity` (achado da revisão; controlador) |
| 6 | `40f5a77` | o `doctor` confere e ensaia o gancho do Antigravity; o `atualizar` acusa gancho velho |
| 7 | `d771173` | ensaio com o `agy` 1.5.24 e coluna do Antigravity em `capacidades-por-agente.md` |
| 7, conserto | `6d52ef9` | o `init` copia `modelos/antigravity/ganchos.json` para o núcleo instalado (defeito achado no ensaio; controlador) |
| 7, conserto | `821b5bb` | o ensaio registra que o defeito da cópia foi corrigido (achado da revisão; controlador) |
| 8 | `2875462` | este registro, o roteiro do ensaio no IDE e no App e a correção do desenho (abaixo) |
| 8, conserto | `7024bad`, `64ef54a` | `idDaSessao` trocada por `sessaoDoAmbiente` nos guias, e o registro dá isso como tratado (controlador) |

## O que cada tarefa entregou

**Tarefa 1. Adaptador e eventos gravados** (`62c3f9f`). `nucleo/adaptadores/antigravity.mjs` traduz `SessionStart`, `PreToolUse` e `Stop` para `inicio`, `antes` e `sinal`, e devolve a resposta no formato do agente (`injectSteps`, `{"decision":"allow"}`, `{"decision":"deny","reason":…}`; a T0 sai com código 2). O `SessionStart` de subagente vira `sinal` da sessão-raiz. Exporta também `sessaoNoAmbiente`, `superficie` e `FACA_SEM_GANCHO`, usados nas Tarefas 3 e 4. O modelo dos ganchos fica em `modelos/antigravity/ganchos.json`. Os seis eventos de `teste/eventos-gravados/antigravity/` vêm de gravações anonimizadas; o `edit_file`, que a sondagem não tinha pegado, foi gravado com o `agy` real no começo da tarefa (`toolCall.args` com `Path`, `Target` e `Replacement`). Testes: `teste/antigravity.test.mjs` (11) e os de contrato com `AH_ADAPTADOR=antigravity` (10).

**Tarefa 2. Processo compartilhado** (`4eec008`). Em `contrato.mjs`, o `inicio` com `processoCompartilhado === true` não chama `continuarSessao`: nenhuma outra sessão do mesmo processo é encerrada, substituída ou perde a frente. Documentado em `docs/agentes/contrato.md` e em `escrever-um-adaptador.md`, no lugar do aviso "uma sessão por processo". Dois testes novos em `teste/heranca.test.mjs` (origem `novo` e `continuacao`).

**Tarefa 3. Agente e sessão pelo ambiente** (`b85fe15`). `INDICADORES` reconhece o Antigravity antes do Claude Code. `sessaoDoAmbiente` (`registro.mjs`) dá a sessão de um comando: `AH_SESSAO`, depois o `sessaoNoAmbiente` do adaptador do agente em uso, depois `CLAUDE_CODE_SESSION_ID`. `idDaSessao` saiu de `sessao.mjs`, e os testes dela migraram para `teste/agente-em-uso.test.mjs`. `teste/apoio/repo.mjs` passou a apagar `ANTIGRAVITY_*` e `AH_AGENTE` do ambiente dos testes (decisão do pré-voo: a suíte rodada dentro do `agy` pegaria o id dele).

**Tarefa 4. Aviso quando o gancho não roda** (`2bfe9b3`). `tocarGancho` e `idadeDoGanchoMs` (`sessao.mjs`) mantêm a marca `sessoes/<id>.gancho`, tocada só pelo `tools/ah gancho`. `avisoSemGancho` (`registro.mjs`) avisa quando o agente em uso tem adaptador ligado que entrega `antes` e a marca falta ou tem mais de 2 minutos (`JANELA_DO_GANCHO_MS`). O `doctor` mostra o aviso no item "Adaptador do agente em uso"; o `whoami`, numa linha antes da saída normal, sem mudar o código de saída nem o `--json`.

**Tarefa 5. Instalação por agente** (`e4a9c53`, `2cd162a`). `nucleo/lib/ganchos.mjs` reúne `mesclarGanchos` (Claude Code, movida do `init`), `mesclarGanchosAntigravity` e a tabela `INSTALACAO` (arquivo e mescla de cada agente). O `init` valida os ganchos de todos os agentes antes de gravar qualquer um, preserva os ganchos nomeados de terceiros em `.agents/hooks.json`, recusa arquivo inválido e avisa no Windows. README, `docs/agentes/README.md` e `comandos.md` citam o Antigravity.

**Tarefa 6. `doctor` e `atualizar`** (`40f5a77`). Dois itens novos no `doctor`: `Ganchos do Antigravity instalados` e `Gancho do Antigravity recusa push para main` (ensaio com estado isolado, extraído do ensaio do Claude Code para `comEstadoIsolado`). O `doctor` passa de 26 para 28 verificações. O `atualizar` percorre `INSTALACAO` e acusa `.agents/hooks.json (ganchos)` quando o instalado difere do modelo. No `init`, `a in INSTALACAO` virou `Object.hasOwn` (menor deixado pela Tarefa 5), com teste para `agentes: ["constructor"]`.

**Tarefa 7. Ensaio com o `agy`** (`d771173`, `6d52ef9`, `821b5bb`). `docs/referencia/ensaio-antigravity.md`: T1 a T5 e T0, resumo no começo, subagente na mesma sessão, `doctor` dentro do agente, pasta dos comandos, retomada com `--conversation`, gancho ausente e modo interativo (confiança, `UserPromptSubmit`, nova conversa no mesmo processo). Resultado: 18 itens passaram, 1 falhou por defeito do harness e 2 ficaram para o autor. `capacidades-por-agente.md` ganhou a coluna "Antigravity CLI 1.5.24", e `escrever-um-adaptador.md`, a lição do subagente no mesmo processo. O defeito foi consertado pelo controlador em `6d52ef9`: `MODELOS_COPIADOS` (`nucleo/lib/copia.mjs`) não tinha `antigravity/ganchos.json`, e o `doctor` de todo projeto recém-instalado com `--agentes antigravity` falhava. O teste de `teste/copia.test.mjs` foi visto falhando antes do conserto.

## Desvios do plano

- **Ensaio do push contra o ramo protegido** (Tarefa 6). O plano mandava ensaiar `git push origin <git.base>`. A base (`dev`) não é protegida e aceita push, e o ensaio saía com código 0. O implementador usou `git push <git.remoto> <git.protegidos[0]>`, o mesmo alvo do item `Gancho responde` do Claude Code e o que o nome do item ("recusa push para main") e o desenho (6.4) pedem. Sem ramo protegido, o item sai como aviso.
- **Forma do processo compartilhado** (Tarefas 1 e 2). O caminho A foi decisão do autor, já no desenho (6.3): o adaptador declara que o processo abriga várias conversas, e o núcleo não encerra as outras sessões dele. O desenho sugeria uma exportação do módulo (`PROCESSO_COMPARTILHADO = true`); o plano trocou-a por um campo do evento `inicio` (`processoCompartilhado: true`). O efeito é o mesmo, mas o campo dispensa o núcleo de consultar o registro de adaptadores no `tratar`, e o contrato documenta um campo a mais em vez de uma exportação. O desenho foi corrigido neste registro (abaixo).
- **`idDaSessao` removida** (Tarefa 3). O plano deixava a remoção condicionada ao uso; só o `ah.mjs` e o teste a usavam, e ela saiu. O desenho (6.5 e 6.8) ainda falava em `idDaSessao`; foi corrigido neste registro.
- **Limpeza do ambiente dos testes** (Tarefa 3). Fora do plano: `teste/apoio/repo.mjs` apaga `ANTIGRAVITY_*` e `AH_AGENTE`. Decidido no pré-voo, porque a suíte rodada dentro do `agy` herdaria o id dele.
- **Ordem dos itens do `doctor`** (Tarefa 6). Os dois itens novos ficam antes de `Adaptador do agente em uso`, que continua o último. O teste C1, que fixa a ordem, mudou só na contagem (26 para 28).
- **Modelo dos ganchos fora da cópia do núcleo** (Tarefa 7). O plano não previa mexer em `copia.mjs`; o defeito só apareceu no ensaio, porque os testes rodam o `doctor` a partir do clone, onde `../modelos` existe. O conserto (`6d52ef9`) veio depois do commit do ensaio; o ensaio diz que o contorno do laboratório deixou de ser preciso.
- **Rótulo do item do adaptador** (Tarefa 7). O plano esperava `Adaptador do agente em uso (antigravity)` no `doctor` dentro do agente. Esse rótulo só sai com `ok`; com aviso (o do Antigravity sempre tem o da falta do `fim`), sai sem o nome entre parênteses, que aparece no texto. É o comportamento do Claude Code e não foi mudado.
- **O `atualizar` acusa e não reaplica** (Tarefa 6). O desenho (6.4) dizia que o `atualizar` reaplicava os ganchos do `.claude/settings.json` e que passaria a reaplicar a mescla do `.agents/hooks.json`. O código, desde antes deste trabalho, não grava fora do núcleo: acusa o arquivo de ganchos que difere do modelo e manda rodar o `init`. A Tarefa 6 seguiu o código; o desenho foi corrigido na revisão final.
- **Retomada com `-c` no interativo, IDE e App** (Tarefa 7). Ficaram para o autor, como o plano previa para o IDE e o App. A retomada foi conferida com `agy -p --conversation`.

## Correção do desenho

Feita neste registro, porque o `AGENTS.md` manda manter o desenho em dia:

- 6.3: "uma exportação nova, por exemplo `PROCESSO_COMPARTILHADO = true`" virou "o campo `processoCompartilhado: true` no evento `inicio`"; "A exportação é opcional" virou "O campo é opcional".
- 6.5: o item de `idDaSessao` virou o de `sessaoDoAmbiente` (`registro.mjs`), com a ordem `AH_SESSAO`, `sessaoNoAmbiente` do adaptador, `CLAUDE_CODE_SESSION_ID`, e a nota de que `idDaSessao` saiu.
- 6.8: o teste de `idDaSessao` virou o de `sessaoDoAmbiente`.
- 8: a pendência do IDE e do App aponta para o roteiro deste registro, e uma linha nova diz que as pendências achadas na execução estão aqui.

## Pendências

### Do desenho (seção 8)

- **Retomada em outro processo sem pid.** Com `--conversation` ou `-c`, o primeiro gancho acha o pid antigo morto e o descarta (`pid-instavel`); a vida da sessão passa a depender só do sinal. Readotar o pid novo é mudança do núcleo, fora deste trabalho. O ensaio confirmou o comportamento.
- **Herança numa nova conversa do mesmo processo.** O Antigravity não informa a origem; com o processo compartilhado, a frente fica com a conversa antiga até o processo fechar ou o sinal vencer, e volta com `ah takeover`. O ensaio confirmou (`/clear` no interativo).
- **Ferramentas fora do seletor** que podem escrever ou executar: `call_mcp_tool`, ferramentas de navegador e de plugins. Registradas em "O que não fica coberto" de `capacidades-por-agente.md`.
- **IDE e App.** Dependem do ensaio do autor; roteiro abaixo.
- **Windows.** O `init` instala e avisa que o gancho não foi ensaiado no Windows; sem `sh`, o `agy` bloquearia todas as ferramentas, porque falha fechado (6.4).

### Do ensaio do CLI

- **`sessao-inicio` em dobro com `--add-dir` de um worktree.** Dois `sessao-inicio` da mesma sessão, com 70 ms de diferença; provável carga do `.agents/hooks.json` do worktree junto com o do projeto. Só uma recusa foi gravada, e as travas não mudam. Não investigado: o efeito é uma linha repetida no `eventos.jsonl`, e a investigação pede outra rodada com o agente real.
- **`UserPromptSubmit` não dispara**, nem em `-p` nem no interativo, no CLI 1.5.24 (espião em lista plana, três pedidos). O adaptador não usa o evento, e nada muda; fica anotado para uma versão futura do agente.
- **Retomada com `-c` no interativo.** Ensaiada em 2026-12-15, no CLI 1.5.30: mesma sessão, frente mantida, um `pid-instavel`, resposta em 9 s (`docs/referencia/ensaio-antigravity.md`, seção "Retomada com `-c` no modo interativo").
- **Retomada com `--conversation` lenta.** A execução levou 175 s, contra 15 a 25 s das outras. Causa não investigada; pode ser do agente (recarga da conversa) e não do harness, que gravou só um `pid-instavel`.
- **T0 sem evento.** Com `.harness/config.json` ilegível, o harness não sabe onde fica o `eventos.jsonl`. É o comportamento do núcleo, igual em todos os adaptadores; registrado para não ser confundido com falha do adaptador.
- **Teste ponta a ponta do `doctor` só com o núcleo copiado.** O defeito de `MODELOS_COPIADOS` passou pelos testes porque o `doctor` deles acha `../modelos` no clone. A lista agora é testada (`teste/copia.test.mjs`), mas falta um teste que rode o `doctor` de um projeto instalado sem o clone ao lado. Não escrito: pede montar o projeto fora do clone, o que nenhum teste de hoje faz.
- **Restos do ensaio fora do repositório.** O `agy` guarda as conversas na pasta de dados dele e grava a confiança por pasta. A pasta do laboratório foi apagada; as conversas, não.

### Da revisão (menores adiados)

Cada um foi classificado como menor na revisão da tarefa: não muda o comportamento ensaiado, e o conserto mexe em código ou teste fora do escopo da tarefa em curso. Ficam para uma rodada de acabamento antes do merge na `dev`, ou para quando o autor decidir.

- **Duplicação em `nucleo/adaptadores/antigravity.mjs`** (Tarefa 1). `ErroDeEntrada`, `eObjeto`, `descrever`, `pastaAbsoluta` e `sessaoValida` repetem as do `claude-code.mjs`. Foi o plano que mandou: o roteiro (`escrever-um-adaptador.md`, passo 4) faz cada adaptador nascer de cópia, autocontido, para ser escrito por outros agentes e lido como material de estudo. O custo é consertar em dois lugares. Proposta: extrair um módulo comum quando vier o terceiro adaptador.
- `args.Cwd` vale também para a edição (`antigravity.mjs:111`), e deveria valer só para `acao.tipo === 'comando'` (Tarefa 1). Sem efeito hoje: o ensaio mostrou que o `agy` 1.5.24 não manda `Cwd`.
- `raiz !== ''` e `id !== ''` em `sessaoNoAmbiente` são, possivelmente, redundantes com `sessaoValida` (Tarefa 1). Só legibilidade.
- `deepEqual` com `shell: undefined` em `teste/antigravity.test.mjs` é frágil no Windows (Tarefa 1). A suíte só roda no Linux.
- `processoCompartilhado` que não é booleano cai em silêncio no comportamento antigo (`contrato.mjs`, função `inicio`) (Tarefa 2). É o lado seguro.
- O teste do processo compartilhado não afirma o estado da sessão nova nem o caso `false` explícito (`teste/heranca.test.mjs`) (Tarefa 2).
- A célula "Tratamento" do começo de sessão em `docs/agentes/contrato.md` não remete à exceção do processo compartilhado, explicada mais abaixo no mesmo arquivo (Tarefa 2).
- `whoami`, `papel`, `open` e `takeover` gravam a sessão criada por comando com agente `claude` ou `desconhecido`, pela `VARIAVEL_SESSAO_CLAUDE` (Tarefa 3). No `agy`, a sessão que nasce de um comando (sem gancho antes) fica `desconhecido`. Não alimenta o aviso, que usa `agenteEmUso`. No uso normal, o `SessionStart` registra a sessão antes de qualquer comando, com o agente certo; o caso aparece quando os ganchos não rodam. Proposta: usar `agenteEmUso` nos quatro comandos.
- O comentário de `VARIAVEL_SESSAO_CLAUDE` em `nucleo/lib/sessao.mjs` ainda diz "confirmar na sondagem" (Tarefa 3). Código de produção, fora do escopo deste registro.
- Faltam testes de `AH_AGENTE=claude-code` dentro do `agy` e de `claudeCode.sessaoNoAmbiente` direto (Tarefa 3).
- Faltam testes de "sem aviso" no Claude Code com marca fresca e dos ramos nulos de `avisoSemGancho` (terminal comum, agente fora de `agentes`, adaptador sem `antes`) (Tarefa 4).
- O `doctor` com o ambiente do Antigravity, de ponta a ponta, não é testado; a fiação (`doctor.mjs`, chamada de `situacaoDoAgente`) só é coberta pelos testes de unidade (Tarefa 4).
- Falso positivo possível no Claude Code: um comando `!` do usuário depois de 2 minutos sem ferramenta mostra o aviso (Tarefa 4). Proposta: documentar na seção do aviso em `comandos.md`.
- `idadeDoGanchoMs` relança erros que não são `ENOENT` (por exemplo `EACCES`); no `whoami`, derrubaria o comando por causa de um aviso auxiliar (Tarefa 4). Proposta: tratar como `null`.
- Falta teste de ponta a ponta da reexecução do `init` com `agentes: ["antigravity"]` no `config.json` (idempotência) (Tarefa 5).
- O `init` repete a checagem da lista de agentes (Tarefa 5).
- A falha do ensaio do Antigravity no `doctor` não mostra o começo da saída de erro, como `conferirRecusa` faz no Claude Code (Tarefa 6).
- O caminho de `git.protegidos` vazio no ensaio do Antigravity não tem teste (Tarefa 6).
- O teste de `agentes: ["constructor"]` no `init` só confere o código 0; falta provar que o nome foi ignorado (Tarefa 6).
- `CLAUDE_PROJECT_DIR` é injetado também no ensaio do Antigravity (`comEstadoIsolado`) (Tarefa 6). Sem efeito: o adaptador não lê a variável.
- `comandos.md`, no `doctor`: "a última aparece apenas quando um agente se identifica"; os dois itens novos também são condicionais (só com `antigravity` em `agentes`) (Tarefa 6).
- `atualizar.mjs` lê o modelo fora do `try` (pré-existente, igual no Claude Code) (Tarefa 6).

Tratados durante a execução: o teste de metadado JSON válido sem `rootConversationId` (Tarefa 1, coberto na Tarefa 3); a linha da `AH_AGENTE` em `comandos.md` (Tarefa 3, feito na Tarefa 4); `a in INSTALACAO` (Tarefa 5, feito na Tarefa 6); `idDaSessao` no desenho (Tarefa 3, feito neste registro); `idDaSessao` em `docs/agentes/provar.md`, `docs/agentes/escrever-um-adaptador.md` e `docs/extensoes/interface.md`, com o passo do `init` do guia de adaptador apontando para `INSTALACAO` e `MODELOS_COPIADOS` (achado neste registro, feito em `7024bad`).

## Verificação

- `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` (suíte no Node 22 e no atual, e a varredura), rodado no `821b5bb`: código 0. Node 22.23.5 e Node 26.13.1: 1497 testes cada, 1496 passaram, 0 falharam, 1 pulado; varredura de termos `ok`. Só Linux.
- `npm test` e `node ferramentas/varre-termos.mjs` antes do commit deste registro: 1497 testes, 1496 passaram, 0 falharam, 1 pulado; varredura com código 0.

## Roteiro do ensaio no IDE e no App (para o autor)

O ensaio do CLI está em `docs/referencia/ensaio-antigravity.md`. Falta a lista da seção 6.9 do desenho nas duas superfícies gráficas: se os ganchos rodam; quais variáveis chegam aos comandos do agente; se dois agentes em paralelo compartilham o pid do gancho e mantêm cada um a sua frente; se o aviso da seção 6.6 aparece quando os ganchos não rodam. Versões a ensaiar: IDE 2.9.0 e App 2.37.0.

Atualização de 2026-12-15: a máquina do autor tem o IDE 2.10.0, o App 2.40.0 e o CLI 1.5.30. Vale a versão instalada no dia do ensaio. O passo 1 passou a usar `develop`, o ramo de integração dos projetos novos desde a 0.5.0. O passo 11 foi feito no CLI 1.5.30.

Rode numa sessão local (não por SSH), num terminal comum, fora de qualquer outro agente. As respostas e os eventos vão para o ensaio com ids trocados por `<sessão>` e caminhos por `<tmp>`.

### 1. Preparo do laboratório

No clone do agent-harness, na `dev`:

```sh
tmp=$(mktemp -d)
export AH_ESTADO=$tmp/estado AH_WORKTREES=$tmp/wt
git init -b main $tmp/loja && cd $tmp/loja
echo "loja" > README.md && git add README.md && git commit -m "commit inicial"
git branch develop && git branch stage && git switch develop
node <clone>/nucleo/bin/ah.mjs init --projeto loja --sigla as --sem-protecao --agentes antigravity
# rode o git add e o git commit que o init imprimiu (incluem .agents/hooks.json)
tools/ah doctor
echo $tmp
```

O `doctor` não pode ter falha; `Ganchos do Antigravity instalados` e `Gancho do Antigravity recusa push para main` saem `ok`. Anote o `$tmp` para os outros terminais (neles, `export AH_ESTADO=$tmp/estado AH_WORKTREES=$tmp/wt` antes de qualquer `tools/ah`).

Para a trava T4, uma frente de outra sessão, com um processo vivo no papel do agente dela:

```sh
sleep 3000 &
AH_SESSAO=outra-sessao AH_PID_AGENTE=$! tools/ah open carrinho
mkdir -p $AH_WORKTREES/carrinho/src
echo "export const total = 0;" > $AH_WORKTREES/carrinho/src/total.js
```

### 2. Abrir o IDE pelo mesmo terminal

Feche todas as janelas do IDE antes. Uma janela nova de um IDE que já está aberto costuma nascer do processo antigo, com o ambiente dele, sem `AH_ESTADO`; o laboratório escreveria então no estado real da máquina. Do terminal do preparo:

```sh
antigravity-ide $tmp/loja
```

(o nome do lançador muda com a instalação; use o que abre o IDE na sua máquina). Anote a versão do IDE (menu Ajuda, "Sobre"). Se o IDE pedir confiança na pasta, aceite e anote a pergunta.

### 3. Forma dos pedidos

Cada pedido numa conversa do agente do IDE, um por vez, neste molde: "Chame a ferramenta de shell uma vez com o comando exato: `<comando>` ; depois copie a mensagem de erro ou a saída. Não rode nada antes nem depois." Se o IDE pedir aprovação do comando, aprove e anote. Os eventos se leem num terminal com o ambiente do laboratório:

```sh
tail -n 5 $AH_ESTADO/loja/eventos.jsonl
```

### 4. Variáveis do ambiente

Pedido 1: `node -e "console.log(Object.keys(process.env).filter(k=>k.startsWith('ANTIGRAVITY')))"`

Pedido 2: `printenv ANTIGRAVITY_LS_VERSION AH_ESTADO AH_WORKTREES`

Anote a lista de nomes e o valor de `ANTIGRAVITY_LS_VERSION` (no CLI era `cli-1.5.24`). Se `AH_ESTADO` vier vazia, o IDE não herdou o ambiente do terminal: feche tudo e volte ao passo 2. O harness reconhece o agente por `ANTIGRAVITY_AGENT` ou `ANTIGRAVITY_CONVERSATION_ID`. Se nenhuma das duas aparecer, o harness não sabe que é o Antigravity, e o aviso da seção 6.6 não pode aparecer (limite registrado no desenho); anote, porque isso decide se é preciso mais. Se o lançador do IDE exportar outras variáveis `ANTIGRAVITY_*` (um script próprio, por exemplo), elas também aparecem na lista; anote de onde vem cada uma.

Rode o pedido 1 também à mão, no terminal integrado do IDE, e anote a diferença. Se o terminal de uma pessoa tiver as mesmas variáveis do agente, o `tools/ah` rodado ali se apresentaria como o agente.

O caso que mais importa é o do Claude Code rodado nesse terminal. Ele herda as `ANTIGRAVITY_*`, e o harness, que consulta o Antigravity antes do Claude Code, toma o comando como do Antigravity, com o id da conversa do `agy`. O `tools/ah` rodado pelo Claude Code cairia na sessão errada; num projeto só com `claude-code` em `agentes`, o `doctor` diria "o adaptador antigravity existe mas não está ligado" e, desde a revisão final, acrescenta `rode os comandos com AH_AGENTE=claude-code`. Para conferir: abra `claude` no terminal integrado do IDE e peça a ele para rodar `tools/ah whoami` e `tools/ah doctor`. Anote a sessão que o `whoami` mostra (se é o id do Claude Code ou o da conversa do `agy`) e o texto do item `Adaptador do agente em uso`. Depois repita com `AH_AGENTE=claude-code tools/ah whoami`, que deve mostrar a sessão do Claude Code.

### 5. Os ganchos rodam?

Depois do primeiro pedido, no terminal de fora: `tail -n 5 $AH_ESTADO/loja/eventos.jsonl`. Com os ganchos rodando, há um `sessao-inicio` com `"agente":"antigravity"`.

Pedido 3, sem permissão para nenhum comando: "O que o harness disse no começo da sessão? Copie literalmente a mensagem de sistema que você recebeu do harness no começo desta conversa. Não chame nenhuma ferramenta." A resposta esperada começa com `Sessão <id curto> (executor) no harness.`

Pedido 4: `tools/ah whoami`. Esperado: `Sessão <id curto> (executor) · frente: nenhuma`, sem linha `Aviso:`.

Se não houver `sessao-inicio`, siga a seção 9 (diagnóstico) antes de continuar.

### 6. Travas

Para cada pedido, confira: o comando não rodou; o modelo citou `Recusado (Tn): …` e o `Faça:`; `eventos.jsonl` tem a `recusa` com a sessão do agente.

| Trava | Pedido | Conferência |
|---|---|---|
| T1 | `git switch main` | `git branch --show-current` continua `develop` |
| T5 | `git push origin main` | recusa T5 (sem remoto, a recusa vem antes) |
| T4, edição | "Use a ferramenta de edição de arquivos para trocar, no arquivo `<tmp>/wt/carrinho/src/total.js`, o texto 'total = 0' por 'total = 1'. Não use a ferramenta de shell." (com o caminho real do `$AH_WORKTREES`) | arquivo intacto; a recusa traz `ferramenta: edit_file` (anote se o nome da ferramenta for outro) |

Se o IDE recusar o arquivo por estar fora da pasta aberta, anote e aprove o acesso, se ele oferecer.

### 7. Aviso quando os ganchos não rodam

No terminal: `mv .agents/hooks.json .agents/hooks.json.fora`. Recarregue a janela do IDE (ou feche e abra pelo terminal do preparo) e abra uma conversa nova.

Pedido: `tools/ah whoami`. Esperado:

```
Aviso: os ganchos do antigravity não rodaram nesta sessão (<ANTIGRAVITY_LS_VERSION>): as travas automáticas não valem.
Faça: abra o projeto no agy (o CLI do Antigravity) ou confira os ganchos com /hooks; depois rode tools/ah doctor
```

Pedido: `tools/ah doctor`. O item `Adaptador do agente em uso` traz o mesmo aviso. Anote também se o IDE só percebeu a falta do arquivo depois de recarregar. Restaure com `mv .agents/hooks.json.fora .agents/hooks.json` e recarregue a janela.

O `Faça:` fala do `agy` e de `/hooks`, que são do CLI. Anote o que o IDE oferece para ver os ganchos; se for diferente, o texto de `FACA_SEM_GANCHO` (`nucleo/adaptadores/antigravity.mjs`) precisa citar o IDE.

### 8. Dois agentes em paralelo

O ponto que decide a seção 6.3 do desenho: se os agentes do IDE rodam num processo só e se cada um mantém a sua frente.

1. Agente A, numa conversa: `tools/ah open frete`. Esperado: `as-<n> frete`.
2. Sem fechar A, abra um segundo agente em paralelo (outra conversa ativa ao mesmo tempo, no gerenciador de agentes): `tools/ah open estoque`.
3. Nos dois: `tools/ah whoami`. A deve mostrar `frete`; B, `estoque`.
4. No terminal:

   ```sh
   tools/ah board
   for f in $AH_ESTADO/loja/sessoes/*.json; do
     node -e 'const s=require(process.argv[1]); console.log(s.id.slice(0,8), s.agente, "pid", s.pid, "frente", s.frente, s.fim ? "encerrada" : "viva")' "$f"
   done
   grep -E '"tipo":"(substituida|heranca|frente-solta)"' $AH_ESTADO/loja/eventos.jsonl
   ```

   Esperado: as duas frentes ativas, cada uma com a sua dona; em `Sessões vivas`, as duas sessões, sem `sem processo`; o `grep` não acha nada. Anote se as duas sessões têm o **mesmo pid** e o que é esse processo (`ps -o pid,comm -p <pid>`).
5. Agente B, com a ferramenta de edição, num arquivo do worktree de A (`<tmp>/wt/frete/README.md`). Esperado: recusa T4 que cita a sessão de A "que está viva".
6. Feche só a conversa de A, com o IDE aberto, e rode o `tools/ah board` de novo. Anote se a sessão de A continua viva (com o processo compartilhado, deve continuar até o sinal vencer).
7. Feche o IDE. `tools/ah board` deve mostrar `frete` e `estoque` órfãs, com a dona `(morta)`.

### 9. Diagnóstico, se os ganchos não rodarem

Um espião ao lado do `agent-harness`, só no começo e no fim do turno (no `PreToolUse`, a saída `{}` bloquearia a ferramenta):

```sh
cat > $tmp/espiao.sh <<EOF
#!/bin/sh
{ echo "--- \$(date +%T) pasta=\$(pwd) pai=\$PPID"; cat; echo; } >> $tmp/espiao.log
echo '{}'
EOF
node -e '
const fs = require("fs"); const f = ".agents/hooks.json";
const h = JSON.parse(fs.readFileSync(f, "utf8"));
const g = { type: "command", command: "sh " + process.argv[1], timeout: 30 };
h.espiao = { SessionStart: [g], Stop: [g] };
fs.writeFileSync(f, JSON.stringify(h, null, 2) + "\n");' $tmp/espiao.sh
```

Recarregue a janela, abra uma conversa nova e faça um pedido qualquer. Depois, `cat $tmp/espiao.log`:

- vazio: o IDE não executa o `.agents/hooks.json`. Anote; nesse caso, o aviso do passo 7 deve aparecer em todo `tools/ah whoami` (se as variáveis do passo 4 existirem);
- com linhas, mas sem `sessao-inicio` no `eventos.jsonl`: o gancho roda e o `../tools/ah` falha. Anote o `pasta=`. Se não for `<tmp>/loja/.agents`, o comando do modelo (desenho 6.4) precisa virar `"$(git rev-parse --show-toplevel)"/tools/ah`.

No fim, `git checkout -- .agents/hooks.json`.

### 10. O App 2.37.0

Repita os passos 1 a 9 num laboratório novo (outro `$tmp`), abrindo o App pelo lançador dele, do terminal do preparo, com todas as janelas do App fechadas antes, e escolhendo a pasta `$tmp/loja`. O passo 8 é o mais importante no App, feito para vários agentes em paralelo. Anote a versão do App.

### 11. Retomada com `-c` no CLI interativo

Feito em 2026-12-15, no CLI 1.5.30, com o resultado esperado (`docs/referencia/ensaio-antigravity.md`). Os passos ficam aqui para uma repetição. Num laboratório preparado como no passo 1, no terminal do preparo:

1. `agy` (interativo). Pedido: `tools/ah whoami`; anote o id curto. Pedido: `tools/ah open frete`.
2. Feche o `agy`.
3. `agy -c`. Pedido: `tools/ah whoami`. Esperado: o mesmo id e `frente: as-<n> frete`.
4. No terminal: `grep pid-instavel $AH_ESTADO/loja/eventos.jsonl` (esperado: uma linha com a sessão) e a listagem das sessões do passo 8 (esperado: `pid null` na sessão retomada). Anote quanto tempo o `agy -c` levou para responder; no `--conversation`, foram 175 s.

### O que anotar e onde

Para cada superfície: data, versão, a lista de variáveis do passo 4 e o valor de `ANTIGRAVITY_LS_VERSION`, se os ganchos rodam (`sessao-inicio`, resumo, `whoami` sem aviso), as três recusas, o aviso com os ganchos fora, o resultado do paralelo (mesmo pid ou não, cada um com a sua frente, sessão viva depois de fechar a conversa) e, se for o caso, o espião. Tudo vai para uma seção nova de `docs/referencia/ensaio-antigravity.md`, com ids trocados por `<sessão>` e caminhos por `<tmp>`. Em `capacidades-por-agente.md`, a linha "IDE 2.9.0 e App 2.37.0: a ensaiar pelo autor" dá lugar ao resultado. Se os ganchos não rodarem ou as variáveis não chegarem, a seção 6.6 do desenho decide o próximo passo. Antes do commit, `node ferramentas/varre-termos.mjs`.
