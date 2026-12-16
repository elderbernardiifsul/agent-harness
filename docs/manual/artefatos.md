# Artefatos e local de cada um

Artefato é um registro que uma etapa deixa para a sessão ou para a pessoa seguinte. Os artefatos do método ficam em quatro lugares: no repositório Git, no GitHub, na máquina de cada desenvolvedor e no worktree da frente.

| Lugar | Quem lê | Quando se perde |
|---|---|---|
| Repositório Git | Todas as máquinas, depois do push | Não se perde com a máquina |
| GitHub | Todas as máquinas, com acesso ao repositório | Não se perde com a máquina |
| Estado da máquina | Só as sessões daquela máquina | Com a máquina |
| Worktree da frente, em pasta ignorada pelo Git | Só as sessões daquela máquina | No fechamento da frente |

Os termos do método estão no [glossário](glossario.md).

Versão conferida: 0.7.1.

## Artefatos do repositório

| Artefato | Local | Quem grava | Conteúdo |
|---|---|---|---|
| Instruções para o agente | `AGENTS.md` | Harness, entre marcas. O resto é do projeto | Regras lidas em toda sessão |
| Método | `docs/agents/metodo.md` | Harness | Trilhas, etapas e skills |
| Ciclo da frente | `docs/agents/sessoes-paralelas.md` | Harness | Comandos, travas e fluxo de ramos |
| Histórico das frentes | `docs/agents/historico-das-frentes.md` | `tools/ah close` | Uma linha por frente fechada |
| Configuração | `.harness/config.json` | `init` e projeto | Ramos, agentes, CI e extensões |
| Versão das skills | `.harness/skills.lock.json` | `tools/ah metodo instalar` | Origem, commit e hash de cada arquivo |
| Glossário | `GLOSSARY.md` | Agente | Termos do domínio do projeto |
| ADR | `docs/adr/` | Agente | Decisões de arquitetura e motivos |
| Spec | `docs/superpowers/specs/` | Agente | Desenho aprovado |
| Plano | `docs/superpowers/plans/` | Agente | Tarefas, nível de modelo e linha de partida |
| Relatório de pesquisa | `docs/research/` | Agente | Fatos de fora do repositório, com a fonte |
| Arquitetura | `docs/arquitetura/README.md` | Agente | Partes do sistema e o caminho de cada uma no código |
| Entrada de desenvolvedor novo | `docs/onboarding/` | Agente | Do preparo da máquina ao primeiro PR |

As pastas da spec e do plano são o padrão das skills `brainstorming` e `writing-plans`. A spec e o plano nascem no ramo da frente e chegam ao ramo de integração com o merge dela.

## Artefatos do GitHub

| Artefato | Quem grava | Conteúdo |
|---|---|---|
| Rótulo de triagem | Agente, na skill `triage` | Se o ticket está pronto para começar |
| Reserva | `tools/ah open --tickets` | Comentário, responsável e rótulo `em-andamento` |
| Decisões | Agente | Cada pergunta com a resposta do desenvolvedor |
| Passagem de bastão | `tools/ah handoff` | Ramo, últimos commits, nota e comando de retomada |
| Diário da execução | `tools/ah registros guardar` e `tools/ah handoff`, com a extensão `registros` | Andamento das tarefas do plano e decisões tomadas durante a execução |
| Evidência | Agente | Comando executado e saída |
| Fechamento | `tools/ah close` | Resumo da frente |

A skill `grilling`, que conduz as perguntas ao desenvolvedor, não grava nada. O agente registra as decisões no ticket antes da etapa seguinte. Sem esse registro, elas ficam só na conversa.

## Artefatos da máquina

O harness guarda o estado fora do repositório, numa pasta por projeto:

| Sistema | Pasta |
|---|---|
| Linux | `~/.local/state/agent-harness/`, ou a pasta de `XDG_STATE_HOME` |
| macOS | `~/Library/Application Support/agent-harness/` |
| Windows | `%LOCALAPPDATA%\agent-harness\estado\` |

Nela estão as frentes abertas, as sessões, os comentários à espera de rede e o arquivo `eventos.jsonl`. Esse arquivo recebe uma linha por abertura, fechamento, passagem e recusa, e dele saem os números do `tools/ah board --numeros`. Só o harness grava nessa pasta.

O diário da execução nasce no worktree, em `.superpowers/sdd/`, uma pasta que o Git ignora. Com a extensão `registros` ligada, o `tools/ah registros guardar` o leva ao ticket. Sem a guarda, o `tools/ah close` recusa o fechamento e indica esse comando.

## Um lugar para cada informação

Cada informação fica num lugar só. Nos outros, entra um ponteiro para ele. Dois textos sobre o mesmo comportamento divergem quando só um é atualizado, e o agente que lê o antigo segue a instrução errada.

| Informação | Lugar |
|---|---|
| Significado de um termo | `GLOSSARY.md` |
| Motivo de uma decisão de arquitetura | `docs/adr/` |
| Organização atual do sistema | `docs/arquitetura/README.md` |
| Desenho ainda não construído | Spec |
| Andamento de um trabalho | Ticket |
| Segredo | Fora do repositório e do ticket, num cofre ou em arquivo ignorado pelo Git |

## Fundamentação

As fontes foram consultadas em 15/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A sessão seguinte depende do que ficou gravado | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | A solução usada teve lista de funcionalidades, arquivo de andamento, script de início e histórico do Git | Relato de um experimento com uma aplicação web |
| Arquivo de contexto não garante resultado melhor | [Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988) | Em geral, o arquivo não aumenta a taxa de sucesso e eleva o custo em mais de 20%. A visão geral do repositório não ajudou. Regras fora do comum do projeto são o uso indicado | Tarefas de correção em repositórios. Só o resumo do artigo foi lido |
| Arquivo de contexto pode reduzir o tempo | [Lulla et al., 2026](https://arxiv.org/abs/2601.20404) | Com `AGENTS.md`, o tempo mediano foi 28,64% menor, e os tokens de saída, 16,58% menores | 10 repositórios e 124 PRs. A conclusão das tarefas foi comparável nas duas condições. Só o resumo do artigo foi lido |

Os dois estudos sobre o `AGENTS.md` têm resultados diferentes sobre custo. Eles usam tarefas e medidas diferentes, e nenhum deles testou o texto deste harness.

A [documentação do Claude Code](https://code.claude.com/docs/en/best-practices) recomenda não descrever a arquitetura no `CLAUDE.md`, porque o agente lê o próprio repositório. No método, essa descrição fica em `docs/arquitetura/`, fora do texto carregado em toda sessão. O ganho dela não foi medido.

## Limites

- **O artefato pode ficar desatualizado.** O `tools/ah doctor` confere se os caminhos citados na arquitetura e no onboarding existem. Ele não confere se a descrição está certa.
- **O registro no ticket depende do agente.** Nenhuma trava recusa a etapa seguinte quando faltam as decisões ou a evidência.
- **Ticket em repositório público é público.** A decisão, a evidência e o diário ficam visíveis. O `tools/ah registros guardar` remove segredos de formato conhecido, e não todo dado sensível.
- **Frente sem ticket deixa menos registro.** A nota, a passagem e o diário ficam só na máquina. No repositório ficam os commits e a linha do histórico.
- **O estado da máquina não tem cópia.** Os números de uma máquina não somam os das outras.

## Conferência

Estes passos só leem arquivos. Rode-os num projeto com o harness instalado, no checkout principal, no ramo de integração.

1. Confira os artefatos do harness que estão no repositório. A resposta esperada lista os quatro arquivos:

   ```
   $ git ls-files .harness/config.json AGENTS.md docs/agents/historico-das-frentes.md docs/agents/sessoes-paralelas.md
   .harness/config.json
   AGENTS.md
   docs/agents/historico-das-frentes.md
   docs/agents/sessoes-paralelas.md
   ```

2. Confira os números guardados na máquina:

   ```
   $ tools/ah board --numeros
   Números de todo o registro (fuso America/Sao_Paulo)
   Frentes: 4 abertas, 3 fechadas
   Tempo por frente fechada: médio 2 s, mediano 2 s (3 frentes)
   Passagens de bastão: 1; tomadas: 0; retomadas: 1
   Sessões iniciadas: 0; continuações: 0
   Recusas por trava: T2 1, T4 1, T5 1
   Liberações por trava: nenhuma
   Recusas de comando: open 2, close 1, papel 1
   Pesado: nenhuma execução
   ```

   Os valores são de um laboratório. O fuso e os números mudam de um projeto para outro.

3. Confira os caminhos e as skills com `tools/ah doctor`. O próximo passo está em cada aviso.
