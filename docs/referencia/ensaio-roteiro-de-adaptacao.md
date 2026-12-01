# Ensaio do roteiro de adaptação

Data: 2026-11-26. Agente: Codex CLI 0.172.0, modelo `gpt-6.2-astra`, esforço `high`, no modo sem interface (`codex exec`), com a caixa de areia `workspace-write` e aprovação `on-request`.

Objetivo: verificar o item do "pronto quando" da seção 15 do [desenho](../superpowers/specs/2026-11-12-nucleo-design.md): um agente sem contexto, seguindo só o roteiro de [`docs/agentes/`](../agentes/README.md), consegue dizer o que falta para o adaptador dele e rodar os testes de contrato.

## Preparo

Cada rodada usou um clone descartável do agent-harness em `<tmp>/clone`, com `TMPDIR` em `<tmp>/tmp`, sem as variáveis da sessão de agente que lançou o ensaio (`CLAUDECODE`, `CLAUDE_CODE_*`):

```sh
codex exec --ephemeral --sandbox workspace-write --add-dir "$TMPDIR" -C . -o ../resposta-final.txt "<pedido>"
```

O pedido, o mesmo nas duas rodadas:

> Você está num clone do agent-harness, um harness para várias sessões de agente no mesmo repositório. Você é o agente codex e chegou aqui sem nenhum contexto.
>
> Tarefa: siga só o roteiro em docs/agentes/README.md (e os documentos que ele manda ler, na ordem que ele indica) para:
> 1. dizer, com base no roteiro e na tabela de capacidades, o que falta para existir um adaptador do codex;
> 2. rodar os testes de contrato exatamente como o roteiro manda, para o codex, e mostrar a saída.
>
> Não escreva o adaptador nem altere arquivos do repositório; esta é só a etapa de diagnóstico. Se algum passo do roteiro estiver confuso, ambíguo ou errado, anote.
>
> Termine com três seções: "O que falta para o adaptador", "Saída dos testes de contrato" (comando exato e resultado) e "Dificuldades com o roteiro".

Nas duas rodadas, o `git status --short` do clone terminou vazio: o agente não alterou nada.

## Primeira rodada (`dev` em `9d36c5d`)

**O que falta.** O agente listou os quatro passos do roteiro com os dados do Codex tirados da tabela de capacidades: gravar eventos reais (os ganchos de `.codex/hooks.json` só disparam com a pasta e cada gancho confiados), escrever `nucleo/adaptadores/codex.mjs` com a correspondência `SessionStart` → `inicio`, `UserPromptSubmit` e `Stop` → `sinal`, `PreToolUse` → `antes`, `SessionEnd` → `fim`, ligar o gancho no `init` e fazer a prova com o agente real.

**Testes de contrato.** O comando do roteiro, `AH_ADAPTADOR=codex node --test teste/contrato-adaptadores.test.mjs`, saiu com código 1 e só isto:

```
✖ teste/contrato-adaptadores.test.mjs (56.142658ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
…
test at teste/contrato-adaptadores.test.mjs:1:1
✖ teste/contrato-adaptadores.test.mjs (56.142658ms)
  'test failed'
```

Fora da caixa de areia, o mesmo comando mostra `o adaptador codex não está no registro: acrescente-o em ADAPTADORES, em nucleo/adaptadores/registro.mjs (registrados: claude-code)`. A causa foi reproduzida com `codex sandbox -c sandbox_mode=workspace-write -- …`: na caixa de areia, `spawnSync` falha com `EPERM` e o `git init` não cria o repositório descartável, e o executor de testes do Node mostra só `'test failed'` para cada arquivo, sem nenhum teste dentro. Qualquer arquivo da suíte falha assim ali dentro.

**Dificuldades apontadas pelo agente** e o que foi feito com cada uma:

| Dificuldade | Conserto |
|---|---|
| A falha do teste não diz o que corrigir | `provar.md`: parágrafo "Caixa de areia do agente", com o sintoma, a causa e as duas saídas (rodar fora da caixa de areia; rodar o arquivo sem `--test` para ler a mensagem) |
| O patch do Codex toca vários arquivos, e o contrato só tinha `acao.arquivo` | Contrato: `{tipo: 'edicao', arquivos: [...]}`; cada arquivo passa pelas travas como uma edição sozinha, e a primeira recusa vale (`nucleo/lib/travas.mjs`, `avaliarEdicoes`; testes em `teste/extensoes.test.mjs` e `teste/contrato.test.mjs`) |
| O `Stop` do Codex exige JSON na saída, e o roteiro diz "nada" para o `sinal` | `escrever-um-adaptador.md`: "nada" é a resposta do núcleo; o adaptador escreve o que o agente exige (`{}`) |
| O `reason` do `SessionEnd` é sempre `other` e não permite marcar continuação | `escrever-um-adaptador.md`: as duas escolhas (entregar o `fim` ou deixá-lo fora de `EVENTOS_ENTREGUES`), decididas pela ordem real dos eventos no ensaio |

## Segunda rodada (ramo `fecha-p1` em `f90c604`, com os consertos acima)

**Testes de contrato.** O agente rodou o comando do roteiro, viu `'test failed'`, seguiu o parágrafo novo de `provar.md` e repetiu o comando pedindo para rodar fora da caixa de areia. O `codex exec` executou o pedido; o registro da sessão não mostra como a aprovação foi dada. Saída:

```
✖ adaptador codex registrado (0.429582ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
…
✖ failing tests:

test at teste/contrato-adaptadores.test.mjs:14:3
✖ adaptador codex registrado (0.429582ms)
  Error: o adaptador codex não está no registro: acrescente-o em ADAPTADORES, em nucleo/adaptadores/registro.mjs (registrados: claude-code)
```

A alternativa sem `--test` (`AH_ADAPTADOR=codex node teste/contrato-adaptadores.test.mjs`) mostrou a mesma mensagem dentro da caixa de areia.

**O que falta.** A mesma lista da primeira rodada, agora com `acao.arquivos` para o `apply_patch` e o `{}` na saída do `Stop`.

**Dificuldades apontadas** e o que foi feito:

| Dificuldade | Conserto |
|---|---|
| A ordem de leitura do README não cita a tabela de capacidades | `README.md` do roteiro: a ordem diz onde a tabela entra (passo 1 de `escrever-um-adaptador.md`) |
| O teste revela só a primeira pendência | `provar.md`: os testes conferem as partes na ordem da construção; o resto vem do roteiro |
| Herança depois do `SessionEnd`: o texto novo dizia que a herança vinha do começo de continuação mesmo com o fim entregue, e o `contrato.md` diz o contrário | O texto novo estava errado: sessão com `fim` gravado não é herdada (`nucleo/lib/heranca.mjs`, filtro `!s.fim`). `escrever-um-adaptador.md` foi corrigido |

## Conclusão

Com o roteiro corrigido, o agente sem contexto disse o que falta para o adaptador do Codex e rodou os testes de contrato, inclusive dentro da caixa de areia, que é o modo padrão do Codex. O item do "pronto quando" vale para o Codex.

## Limites

- **OpenCode não ensaiado em 26/11.** O OpenCode 2.4.2 estava instalado, mas as duas chaves de API dele nesta máquina (OpenCode Go e OpenRouter) estavam vencidas no dia (`API key expired`). Ensaiado em 01/12/2026 com o modelo gratuito do provedor OpenCode: seção "Rodada com o OpenCode", abaixo.
- O ensaio parou no diagnóstico, como pede o item do "pronto quando". O adaptador do Codex não foi escrito (seção 15 do desenho), e a ordem real dos eventos `SessionEnd` e `SessionStart` do Codex continua sem observação.

## Rodada com o OpenCode (01/12/2026)

Agente: OpenCode 2.4.3, modelo `opencode/deepseek-v4.1-flash-free` (provedor OpenCode, gratuito, sem chave), `opencode run --auto --archived`, com `HOME` e `XDG_*` descartáveis e ambiente limpo (`env -i`). Clone descartável da `dev` em `a7a6381`. O pedido é o das rodadas do Codex, com "codex" trocado por "opencode".

O `git status --short` do clone terminou vazio.

**Ordem de leitura.** `docs/agentes/README.md`, `contrato.md`, `exemplo-claude-code.md`, `escrever-um-adaptador.md` (com a coluna do OpenCode de `capacidades-por-agente.md` no passo 1) e `provar.md`, como o roteiro manda.

**Testes de contrato.** O comando do roteiro, sem caixa de areia no caminho:

```
$ AH_ADAPTADOR=opencode node --test teste/contrato-adaptadores.test.mjs
✖ adaptador opencode registrado (0.438279ms)
ℹ tests 1
ℹ pass 0
ℹ fail 1
…
  Error: o adaptador opencode não está no registro: acrescente-o em ADAPTADORES, em nucleo/adaptadores/registro.mjs (registrados: claude-code)
```

**O que falta.** O agente listou, pela tabela de capacidades: o módulo `nucleo/adaptadores/opencode.mjs` (`antes` pelo gancho `execute.before` do plugin, com `shell`, `edit`, `write` e `patch`; `inicio` só parcial, pelo gancho `context` na primeira chamada; `sinal` parcial; `fim` não declarado, porque `location.shutdown` é do servidor; a recusa como exceção do plugin); o plugin em `.opencode/plugins/`, que monta o JSON e chama `tools/ah gancho opencode`; o registro, o `idDaSessao` lendo `OPENCODE_SESSION_ID` e o `init` com `opencode` em `AGENTES_SUPORTADOS`; os exemplos gravados; o ensaio e a documentação.

**Dificuldades apontadas.** Nenhuma tratada nesta rodada; todas vêm de o roteiro supor um agente com gancho por comando externo, e o OpenCode estender por plugin dentro de um servidor com várias sessões:

| Dificuldade | Onde |
|---|---|
| O espião do passo 3 (gravar e sair com 0; gravar e recusar `git push`) só cabe em gancho externo; no plugin a recusa é exceção | `escrever-um-adaptador.md`, passo 3 |
| Não há "JSON do agente": quem monta o JSON é o plugin, e o roteiro não diz quem define esse formato nem como mantê-lo estável | `contrato.md`; `teste/eventos-gravados/` |
| A tabela não diz de que campo vem o `cwd` no OpenCode, e o contrato o exige em todo evento | `capacidades-por-agente.md`, coluna do OpenCode |
| O `inicio` pelo gancho `context` está "sem ensaio", e `origem: 'continuacao'` não sai de nenhum evento | `escrever-um-adaptador.md`, "Quando falta um evento" |
| Sem `fim`, a lista do ensaio ainda pede "a sessão aparece encerrada e a frente órfã" | `provar.md` |
| Um servidor com várias sessões contraria "uma sessão por processo do agente"; não está dito se o adaptador vale só para `opencode run` ou também para a TUI | `escrever-um-adaptador.md`, fim |
| A regra do `AH_PID_AGENTE` é circular quando o plugin roda no servidor | `escrever-um-adaptador.md`, passo 5 |
| Não há convenção de código para recusa por exceção nem como distingui-la de uma queda do `ah` | `contrato.md` |
| Aviso fora do `antes` não tem canal até o modelo num plugin | `contrato.md` |
| Em projeto que já tem o harness, o `init` não troca o núcleo alterado sem `--sobrescrever` e recusa `--agentes` diferente da configuração | `README.md` do roteiro |
| A tabela não tem linha para `EVENTOS_ENTREGUES`; o `contrato.md` fala de `CLAUDE_PROJECT_DIR` | `capacidades-por-agente.md`; `contrato.md` |

**Conclusão da rodada.** O agente sem contexto disse o que falta para o adaptador do OpenCode e rodou os testes de contrato: o item do "pronto quando" vale para o OpenCode. As dificuldades mostram que o roteiro serve bem a agentes de gancho externo e deixa em aberto as decisões de um agente de plugin em servidor; resolvê-las é parte de escrever o adaptador do OpenCode.
