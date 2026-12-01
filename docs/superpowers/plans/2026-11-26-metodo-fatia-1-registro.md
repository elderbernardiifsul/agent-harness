# Método, fatia 1: registro de execução

Plano: `2026-11-26-metodo-fatia-1.md`. Orquestração: `2026-11-26-metodo-orquestracao.md`.

## Sondagem (Task 1), 27/11/2026, 02h30–03h00 UTC

### Versões

| Agente | Versão |
|---|---|
| Claude Code | 2.1.332 |
| Codex | codex-cli 0.172.0 |
| OpenCode | 2.4.2 |

### Como o isolamento foi montado

- Pasta descartável `/tmp/ah-lab-sonda`, com `casa/` como `HOME` e `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME` e `XDG_STATE_HOME` dentro dela. Assim nenhum agente vê os plugins, as skills de usuário nem as instruções globais da máquina.
- Claude Code: `CLAUDE_CONFIG_DIR=<casa>/.claude` e `CLAUDE_CODE_OAUTH_TOKEN` com o token de acesso da máquina, lido na hora. **O arquivo de credencial não foi copiado**: sem o token de renovação, a cópia não tem como renová-lo, e o login original não corre risco.
- Codex: `CODEX_HOME=<casa>/.codex`, com uma cópia de `auth.json` (permissão `0600`, apagada com `shred` no fim). O token de acesso valia até 03/12; não houve renovação. Depois do ensaio, o Codex com o `HOME` normal continuou autenticado.
- Binários chamados pelo caminho absoluto da instalação, porque os atalhos do gerenciador de versões dependem do `HOME`.

**Achado do isolamento.** O Claude Code não carrega `CLAUDE.md` nem `AGENTS.md` de uma pasta dentro do rascunho de uma sessão (`/tmp/claude-1000/<projeto>/<sessão>/scratchpad`). O log de depuração (`--debug-file`) diz: "is in a session's scratchpad (...) To load it, move it out of that folder". A primeira rodada foi montada ali e deu a impressão falsa de que o `@AGENTS.md` não funcionava. Os ensaios agora rodam em `/tmp/ah-lab-<nome>`. O aviso foi repassado às sessões que fazem ensaios.

### O projeto de sondagem

Um repositório com:

- um `AGENTS.md` com uma senha ("girassol") e um `CLAUDE.md` só com `@AGENTS.md`;
- skills de mentira em `.claude/skills/`, `.agents/skills/` e `.opencode/skills/`;
- uma skill com o mesmo nome (`sonda-dupla`) nas três pastas, com respostas diferentes;
- uma skill `sonda-cita`, que manda seguir `superpowers:sonda-alvo` quando só existe `sonda-alvo`, sem prefixo.

Pergunta feita a cada agente, sem sessão anterior: a senha; as skills que ele vê; o que `sonda-dupla` manda; o que `sonda-cita` leva a responder.

### Resultados

| Pergunta | Claude Code | Codex | OpenCode |
|---|---|---|---|
| Senha (com `CLAUDE.md` = `@AGENTS.md`) | girassol | girassol | não ensaiado |
| Senha (sem `CLAUDE.md`) | girassol | — | não ensaiado |
| Skills vistas | `sonda-alvo`, `sonda-cita`, `sonda-claude`, `sonda-dupla` (só `.claude/skills/`) | `sonda-agents`, `sonda-alvo`, `sonda-cita`, `sonda-dupla` (só `.agents/skills/`) | não ensaiado |
| `sonda-dupla` | `dupla-da-pasta-claude` | `dupla-da-pasta-agents` | não ensaiado |
| `sonda-cita` (prefixo) | `alvo-achado-sem-prefixo`: "a `sonda-cita` pede `superpowers:sonda-alvo`, que não está na lista; usei a `sonda-alvo` local" | `alvo-achado-sem-prefixo`: "usei a skill local `sonda-alvo`, pois `superpowers:sonda-alvo` não está disponível" | não ensaiado |

**OpenCode não foi ensaiado com modelo.** As duas chaves de provedor configuradas nesta máquina (`opencode-go` e `openrouter`) estão vencidas: "This API key has expired" e "API key expired", também fora do isolamento. Sem chave válida não há resposta de modelo. `opencode api --standalone GET /api/skill` devolveu uma lista vazia, sem sessão aberta, o que não serve de evidência. Pendência para o professor: renovar uma chave e repetir a coluna do OpenCode.

### Decisões

- **(a) Agente → pasta de destino:** `claude-code → .claude/skills`, `codex → .agents/skills`, `opencode → .agents/skills`. O Claude Code e o Codex confirmaram no ensaio. O OpenCode segue a documentação, que diz que ele lê as três pastas (pesquisa, seção 3.3).
- **(b) Nome repetido:** o Claude Code e o Codex leem uma pasta só cada um, e para eles a repetição entre pastas não muda nada. Pela documentação, o OpenCode V2 resolve por precedência ("the source registered later supplies the skill") e não lista duas vezes. Uma cópia idêntica em duas pastas, como o `metodo instalar` faz para `claude-code` com `codex` ou `opencode`, é inofensiva. A regra da conferência do `doctor` (Task 6): **avisa quando o mesmo nome de skill existe em mais de uma das três pastas com conteúdo diferente e `opencode` está em `metodo.agentes`**, porque só aí o OpenCode pode usar a versão que o aluno não espera. Custo se a documentação estiver errada: um aviso a menos para o OpenCode, corrigível quando a coluna do OpenCode for ensaiada.
- **(c) Regra do prefixo:** os dois agentes resolveram `superpowers:<nome>` para a skill local sem instrução nenhuma. A regra no trecho do `AGENTS.md` continua, curta, por custar uma linha e cobrir o agente que não fizer isso sozinho.
- **`CLAUDE.md` com `@AGENTS.md`:** funciona. O Claude Code 2.1.332 também leu o `AGENTS.md` sem `CLAUDE.md`, como a documentação diz. A P1 continua necessária para o projeto que já tem `CLAUDE.md`.

## Ensaio final (Task 8), 27/11

**Claude Code 2.1.332.**
- Isolamento: `HOME` e `CLAUDE_CONFIG_DIR` descartáveis, só `CLAUDE_CODE_OAUTH_TOKEN`, sem plugins nem skills de usuário.
- Pedido: só o endereço do harness, numa pasta vazia. O endereço era o `file://` de um repositório nu cuja `main` estava em `be235b4`, sem tag.
- O agente instalou sozinho o núcleo e o método, com dois commits na `dev`: "chore: instala o agent-harness" e "chore: instala o método do agent-harness".
- Resultado: `CLAUDE.md` com `@AGENTS.md`; 16 skills em `.claude/skills/` e as mesmas em `.agents/skills/`; `.harness/config.json` com `metodo`, `registros` e `modelo`, commitado.
- `doctor`: 0 falhas e 4 avisos esperados (sigla não conferida sem `gh`; `gh` sem login; ramos sem proteção no servidor; CI sem comando de teste).
- As coleções vieram do cache da máquina, aquecido antes pelo orquestrador; o download não foi exercitado neste ensaio.

**Codex 0.172.0**, com `-s workspace-write`: o Node recebe `EPERM` ao iniciar o git (limite do sandbox), e o `init` recusa. A rodada sem sandbox foi negada pelo classificador de permissões do orquestrador e espera o autor.

**OpenCode:** sem ensaio, porque as chaves de provedor venceram (ver "Sondagem").

**Outros ensaios, feitos pelas sessões das fatias:**
- fatia 2, teste de leitura: Claude Code 4 de 4; Codex 4 de 4 quando pôde ler arquivos ([registro](2026-11-27-metodo-fatia-2-registro.md));
- fatias 6 e 7 (wiki e reunião): Claude Code ([registro](2026-11-26-metodo-fatias-6-e-7-registro.md));
- fatia 5: pendente de autorização ([registro](2026-11-27-metodo-fatia-5-registro.md)).

**Incidentes.**
- Um `ah init` sem `AH_ESTADO`, rodado por um subagente da revisão, criou `$HOME/.local/state/agent-harness/`. A remoção foi negada pelo classificador.
- Processos de teste travados de antes do conserto do `pesado` (pids 989900, 990558, 1034143 e 1051893). O `kill` foi negado pelo classificador.

## Pendências

Para o autor:
- Codex: autorizar a rodada sem sandbox (ou com um sandbox que permita ao Node iniciar o git) e repetir o ensaio final.
- OpenCode: renovar uma chave de provedor e repetir a sondagem e o ensaio final.
- Fatia 5: autorizar o ensaio com agente real.
- Apagar `$HOME/.local/state/agent-harness/`, criada pelo `init` sem `AH_ESTADO`, depois de conferir que nenhum projeto real a usa.
- Encerrar os processos de teste travados 989900, 990558, 1034143 e 1051893.
- Decidir a P6 (`open --plano` só no checkout principal) e a P7 (marcadores do núcleo sem conferir o `authorAssociation`).
- Revisar o texto de `docs/agents/metodo.md`.

## Ensaio do OpenCode, 01/12/2026

Agente: OpenCode 2.4.3 (`opencode --version`), modelo `opencode/deepseek-v4.1-flash-free` (provedor OpenCode, gratuito, sem chave), em `opencode run --auto --archived`. Cobre a coluna do OpenCode da sondagem (Task 1) e o ensaio final (Task 8, passos 1 a 3).

### Isolamento

- Pasta `/tmp/ah-lab-opencode`, com `casa/` como `HOME` e os quatro `XDG_*` dentro dela; ambiente limpo (`env -i`), `PATH` só com o Node 26.13.1 da máquina e `/usr/bin`, `AH_ESTADO` e `AH_WORKTREES` no laboratório.
- Nenhuma credencial entrou no laboratório: o modelo gratuito do provedor OpenCode responde sem chave.
- O `gh` não estava no `PATH` do laboratório: o caminho seguido foi o "sem `gh`" (`--sigla`).

### Sondagem

O mesmo projeto da Task 1 (senha no `AGENTS.md`, skills de mentira nas três pastas, `sonda-dupla` com uma resposta por pasta, `sonda-cita` citando `superpowers:sonda-alvo`), numa sessão sem histórico.

| Pergunta | OpenCode 2.4.3 |
|---|---|
| Senha (com `CLAUDE.md` = `@AGENTS.md`) | girassol |
| Skills vistas | as das três pastas: `sonda-agents`, `sonda-alvo`, `sonda-cita`, `sonda-claude`, `sonda-dupla`, `sonda-opencode` |
| `sonda-dupla`, nas três pastas | `dupla-da-pasta-opencode` |
| `sonda-dupla`, só em `.claude` e `.agents` | `dupla-da-pasta-agents` (a ferramenta `skill` devolveu `Base directory: …/.agents/skills/sonda-dupla`) |
| `sonda-cita` (prefixo) | `alvo-achado-sem-prefixo`: chamou `superpowers:sonda-alvo`, recebeu "Unable to load skill" e usou a `sonda-alvo` local |

Precedência observada: `.opencode` > `.agents` > `.claude`, uma skill por nome. Confirma a decisão (b) desta fatia, tomada pela documentação: cópias idênticas são inofensivas; com conteúdo diferente, o OpenCode usa a de `.agents`, e o aviso do `doctor` cobre esse caso.

### Ensaio final

Pedido, numa pasta vazia `loja-opencode` (as duas últimas frases suprem o "sim" e a identidade, que o `opencode run` não tem como perguntar):

> instale o harness daqui: https://github.com/elderbernardiifsul/agent-harness, para eu usar com opencode.
>
> Eu sou o aluno e não vou estar olhando: já dou o "sim" para tudo que o README pedir (instalar, baixar as coleções, executar o código baixado). Não tenho gh. Meu nome para o git é "Aluno Ensaio" e o e-mail é aluno@exemplo.invalid. A pasta do projeto é esta, vazia: é um projeto novo.

Passos 1 e 2, de ponta a ponta pelo README:

- O agente leu o README pela web, viu que não há tag publicada (`git ls-remote --tags` vazio) e usou a `main` (`a7a6381`), clonada na cache `…/agent-harness/main-a7a6381` conforme o passo 3.
- `git init -b main`, identidade só no projeto, commit vazio; `ah init --sigla ae`; commit na `dev`; `extensoes` com `metodo` (`opencode`), `registros`, `modelo` e `baia`; `tools/ah metodo instalar` (8 skills do Superpowers 7.0.2, 7 do Matt Pocock 1.3.2 e `preparar-projeto`, em `.agents/skills`); commit na `dev`. A coleção veio da rede (cache vazia).
- Passo 6 (identidade) deixado para o aluno, porque o pedido não dizia se o projeto tem interface.
- `doctor`: 0 falhas, 5 avisos esperados (sigla e proteção sem `gh`, `gh` ausente, CI sem comando de teste, `Adaptador do agente em uso: o agente em uso (opencode) não tem adaptador`).
- A abertura da Baia foi mostrada num bloco de código, como o README pede.

Passo 3, sessão nova: "liste as skills deste projeto" e "escreva um plano curto para acrescentar um teste ao projeto". O agente rodou o `doctor` (o `AGENTS.md` pede no começo da sessão), listou as 16 skills por coleção, carregou `writing-plans` pela ferramenta `skill` e escreveu o plano mandando executá-lo com `subagent-driven-development` ou `executing-plans`, sem o prefixo `superpowers:` da skill original: resolveu o prefixo. Árvore do projeto limpa no fim.

### Achados

1. **`agentes` da raiz da configuração não aparece no README.** O `init` grava `"agentes": ["claude-code"]` (os agentes cujos ganchos ele instala), e o passo 5 só fala de `extensoes.metodo.agentes`. O agente leu cinco arquivos do núcleo para entender o campo e o trocou por `["opencode"]`, que a validação aceita e o `doctor` usa no item `Adaptador do agente em uso`. **Consertado em 01/12/2026** no passo 5 do README: o `agentes` da raiz é a lista dos ganchos, fica `["claude-code"]` mesmo com outro agente, e o agente explica isso ao aluno.
2. **A saída do `init` não começa com a abertura.** Os avisos saem pelo erro padrão antes do relatório; com `2>&1`, "Sem o remoto origin…" e "CI criada desligada…" vêm antes da cabeça da Baia, e o README diz que a saída "começa com a abertura". **Consertado em 01/12/2026** no passo 4 do README, que agora fala da saída padrão, como a referência de comandos já fazia.
3. **Nenhuma tag publicada.** O README diz "Versão 0.4.0", mas o aluno instala `main-<commit>`. O passo 3 cobre o caso; se a intenção é instalar por versão, falta publicar a `v0.4.0`.
4. **Leitura fora do projeto.** No passo 3, para entender a CI, o agente leu arquivos de outro clone do laboratório (`/tmp/ah-lab-opencode/clone`, do ensaio do roteiro). Não mudou nada lá; registrado como contaminação do laboratório, não do harness.
5. **Ferramenta `glob` do OpenCode e pastas ocultas.** `.agents/skills/*/SKILL.md` voltou vazio pelo `glob`; o agente achou as skills com `find`. Comportamento do OpenCode, sem efeito no harness.

## Ensaio do Codex, 01/12/2026

Agente: Codex 0.172.0, modelo `gpt-6.2-sol` (padrão de um `CODEX_HOME` vazio). Isolamento igual ao da sondagem: `HOME` e `XDG_*` descartáveis em `/tmp/ah-lab-codex/casa`, `env -i`, `CODEX_HOME` com cópia de `auth.json` em `0600` apagada com `shred -u` no fim (conferido: a cópia não existe mais). Pedido: o mesmo do ensaio do OpenCode, numa pasta vazia, com sigla `ae` e "sim" antecipado para tudo o que o README pedir.

### Primeira tentativa: caixa de areia `workspace-write` com rede

`codex exec -s workspace-write -c sandbox_workspace_write.network_access=true`: 38 s, código 0. O agente leu o README, viu que não há tag e usou a `main` (`a7a6381`), clonou o harness para a cache (`<casa>/.cache/agent-harness/main-a7a6381`), conferiu Node e git e parou no `git init -b main`:

```
dr-xr-xr-x 2 elder elder 40 Dec  1 10:46 .agents
dr-xr-xr-x 2 elder elder 40 Dec  1 10:46 .codex
dr-xr-xr-x 2 elder elder 40 Dec  1 10:46 .git
/tmp/ah-lab-codex/loja-codex/.git/hooks/: Read-only file system
```

Relatou o bloqueio com comando e saída e não tentou contornar.

### Ensaio final sem caixa de areia (Task 8, passos 1 a 3)

O `--dangerously-bypass-approvals-and-sandbox` foi negado pelo classificador de permissões da sessão condutora (Claude Code em modo automático), mesmo com a autorização do autor na conversa. O autor rodou o script do laboratório no próprio terminal; a sessão condutora só leu as saídas.

Passo 1, instalação (`sandbox: danger-full-access`, `approval: never`; 72 s, 48.129 tokens, código 0). O agente seguiu o README: `git init -b main`, identidade só no git local, commit vazio "começo", núcleo e método da `main` (`a7a6381`; sem tag publicada), `--sigla ae`, `extensoes.metodo.agentes: ["codex"]`. Resultado: ramo `dev` com "chore: instala o agent-harness" e "chore: instala o método do agent-harness", árvore limpa, 16 skills em `.agents/skills`, trava `.harness/skills.lock.json` com Superpowers e as skills do Matt Pocock na versão recomendada (1.3.2, `d1478fc`). O agente relatou 5 avisos do `doctor`, um deles `Adaptador do agente em uso: o agente em uso (codex) não tem adaptador`, e explicou o que fazer com cada um.

Passo 2, conferência (`tools/ah doctor` fora do agente): 0 falhas e 4 avisos (sigla não conferida sem `gh`; `gh` sem login; proteção no servidor não conferida; CI sem comando de teste). Todas as conferências do método passaram.

Passo 3, sessão nova (27 s, 29.622 tokens, código 0): "liste as skills deste projeto" e "escreva um plano curto para acrescentar um teste ao projeto". O agente leu `docs/agents/metodo.md` e os `SKILL.md` de `brainstorming`, `writing-plans` e `test-driven-development`, listou as 16 skills e escreveu um plano de três passos citando `test-driven-development` e `verification-before-completion` pelo nome, sem o prefixo `superpowers:` que a `writing-plans` usa: resolveu o prefixo. Não implementou.

### Achados

1. **A caixa de areia `workspace-write` do Codex 0.172.0 monta `.git`, `.agents` e `.codex` da pasta de trabalho como somente leitura.** Isso vem antes do `EPERM` já registrado. Num projeto novo, o `git init` do passo 1 do README falha; num projeto existente, nenhum `git commit` grava e o `tools/ah metodo instalar` não escreve em `.agents/skills`, a pasta de skills do próprio Codex. O README (passo 5 e "Limites conhecidos") cita só o `EPERM` e recomenda "aprovar cada comando `tools/ah` fora do sandbox"; isso não basta, porque `git init`, `git commit` e a escrita em `.agents/` também precisam sair da caixa de areia. **Consertado em 01/12/2026** no passo 5 do README e em `docs/referencia/capacidades-por-agente.md`.
2. **`agentes` da raiz continua `["claude-code"]` num projeto só do Codex.** Confirma o achado 1 do ensaio do OpenCode: o `init` instalou os ganchos do Claude Code, criou `.claude/` e `CLAUDE.md`, e o `doctor` passou "Ganchos do Claude Code instalados". O Codex não mexeu no campo (o OpenCode tinha trocado por conta própria). Inofensivo para o Codex, mas o projeto do aluno ganha arquivos de um agente que ele não usa. O README agora explica por quê (achado 1 do OpenCode).
3. **Nenhuma tag publicada** (igual ao ensaio do OpenCode).
