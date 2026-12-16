# Princípios do método

Os sete princípios deste capítulo orientam as etapas da Parte 3. Em alguns deles, um mecanismo recusa a ação contrária. Nos demais, o cumprimento depende do agente e do desenvolvedor.

| Nº | Princípio | Mecanismo que recusa |
|---|---|---|
| 1 | Uma frente para cada trabalho | Parcial: as travas protegem o checkout principal e o worktree de outra sessão. Nada recusa o trabalho sem frente |
| 2 | Regra obrigatória no gancho e orientação no texto | O próprio gancho |
| 3 | Trilha proporcional ao trabalho | Nenhum |
| 4 | Decisão e andamento escritos fora da conversa | Parcial: o `tools/ah handoff` recusa alteração sem commit |
| 5 | Critério de pronto com comando e saída | Nenhum no agente. Com a CI exigida, o GitHub recusa o merge do PR com teste vermelho |
| 6 | Revisão por quem não escreveu | Nenhum |
| 7 | Publicação por ordem do desenvolvedor | Trava T5 e proteção de ramo no GitHub |

Os termos do método estão no [glossário](glossario.md).

Versão conferida: 0.7.1.

## 1. Uma frente para cada trabalho

Cada trabalho tem um ramo e um worktree que nenhuma outra frente usa. Duas sessões de agente editam o mesmo repositório ao mesmo tempo sem gravar na mesma pasta. O checkout principal, que é a pasta original do repositório, continua no ramo de integração.

Os incidentes que motivaram a regra e as travas correspondentes estão em [Abertura da frente](abertura-da-frente.md).

## 2. Regra obrigatória no gancho e orientação no texto

Uma instrução em texto, como a do `AGENTS.md`, é lida pelo agente, que decide como aplicá-la. O gancho roda antes de cada comando e de cada edição, qualquer que seja a decisão do agente. Por isso, o harness divide as regras em dois grupos:

| Grupo | Exemplo | Onde fica |
|---|---|---|
| Regra que protege outra sessão, a publicação ou a memória da máquina | Não trocar o ramo do checkout principal | Travas do gancho |
| Orientação sobre a forma de trabalhar | Escolher a trilha, escrever o teste antes | `AGENTS.md`, `docs/agents/metodo.md` e skills |

Duas regras completam a divisão:

- **Recusa com o próximo passo.** O motivo está em cada recusa, seguido do que fazer no lugar, na linha `Faça:`.
- **Gancho com erro recusa.** Se o gancho não consegue avaliar a ação, por configuração inválida ou erro interno, a ação é recusada. Ainda passam o `tools/ah` e a edição do `.harness/config.json`, para o conserto.

O desenvolvedor pode liberar uma trava para um comando, com o prefixo `AH_GUARD=off`. A liberação fica registrada. A T0 recusa o comando que menciona `git` ou `gh` e não pode ser lido com segurança. Ela nunca é liberada.

## 3. Trilha proporcional ao trabalho

Trilha é a sequência de etapas de um trabalho. O método tem quatro, e a correção de um arredondamento não passa por spec nem por plano. Na dúvida entre duas trilhas, o agente fica com a mais leve e pode trocar no meio, com o motivo registrado no ticket.

As trilhas estão em [Fluxo completo](fluxo-completo.md).

## 4. Decisão e andamento escritos fora da conversa

O que fica só na conversa se perde quando a sessão termina. Por isso, cada etapa deixa um registro que a sessão seguinte lê: a decisão no ticket, o plano no ramo da frente, a nota na passagem de bastão. A sessão que executa um plano costuma ser outra, e o plano precisa bastar sozinho. Com ticket e repositório remoto, ela pode estar em outra máquina.

O lugar de cada registro está em [Artefatos e local de cada um](artefatos.md).

## 5. Critério de pronto com comando e saída

Uma tarefa está pronta quando o comando executado e a saída dele estão no ticket ou no PR. Sem os dois, ninguém confere a afirmação do agente sem repetir o trabalho.

## 6. Revisão por quem não escreveu

Nas trilhas com plano, um revisor com contexto novo lê o código antes da integração. Contexto novo significa que o revisor recebe o código e o pedido, e não a conversa em que o código foi escrito. Esse revisor costuma ser outro agente. O desenvolvedor aprova a spec e o plano antes da execução.

## 7. Publicação por ordem do desenvolvedor

O agente integra a frente no ramo de integração. Levar esse ramo a `stage` e a `main` é publicar, e só acontece com ordem do desenvolvedor, por PR. A trava T5 recusa o push para esses ramos e o `gh pr merge` com destino neles. O harness termina no merge em `main`, e a implantação é do projeto.

## Fundamentação

As fontes foram consultadas em 15/12/2026. Dois princípios não constam na tabela. As fontes do primeiro estão em [Abertura da frente](abertura-da-frente.md#fundamentação). O sétimo é decisão do autor do harness. O terceiro também é decisão do autor, e a fonte dele é só uma recomendação próxima.

| Princípio | Fonte | Achado | Alcance |
|---|---|---|---|
| 2 | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | O modelo costuma seguir a instrução em texto, sem garantia. O gancho é aplicado sempre | Descrição da ferramenta pelo fabricante |
| 2 | [Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988) | Os agentes seguem as instruções dos arquivos de contexto, como o `AGENTS.md`. Esses arquivos, em geral, não aumentam a taxa de sucesso e elevam o custo em mais de 20% | Tarefas de correção em repositórios. Só o resumo do artigo foi lido |
| 3 | [Anthropic, agentes eficazes](https://www.anthropic.com/engineering/building-effective-agents) | Começar pela solução mais simples e aumentar a complexidade só quando necessário | Recomendação do fabricante sobre a construção de agentes, e não sobre etapas de trabalho |
| 4 | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | O agente esgotou o contexto no meio do trabalho, e a sessão seguinte recebeu uma funcionalidade pela metade e sem documentação. A solução usada foi um arquivo de andamento e o histórico do Git | Relato de um experimento com uma aplicação web |
| 5 | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | O agente declarou o projeto concluído antes da hora e marcou funcionalidades como prontas sem o teste adequado | O mesmo experimento |
| 5 e 6 | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Pedir como evidência o comando e a saída. Pedir a revisão a um subagente que não viu a conversa | Recomendação do fabricante, sem medida de efeito |

O estudo de Gloaguen et al. não favorece textos longos para o agente. No trecho que o harness grava no `AGENTS.md` estão os endereços de outros documentos, que o agente lê quando precisa. O custo desse trecho não foi medido.

## Limites

- **O trabalho sem frente não é recusado.** Um commit feito por caminho no checkout principal passa pelas travas.
- **Os princípios 3, 5 e 6 dependem de adesão.** Nada impede o agente de escolher a trilha errada, de declarar pronto sem a saída ou de dispensar a revisão. O desenvolvedor confere no ticket ou no PR.
- **As travas dependem do agente.** O harness só tem adaptador de ganchos para o Claude Code e o Antigravity. No Codex e no OpenCode, nenhuma trava vale. Restam as recusas dos comandos `tools/ah` e a proteção de ramo no GitHub.
- **As travas de comando não valem no Windows nativo.** A recomendação é usar o WSL2.
- **A trilha Um commit não tem revisor do código.** Nela, a conferência é o teste escrito antes e a saída no ticket. A revisão de segurança vale em todas as trilhas, quando a mudança toca um dos itens da skill `seguranca`.
- **Revisor agente também erra.** Pela documentação do Claude Code, um revisor a quem se pede que ache problemas sempre acha algum. Cada achado precisa de conferência antes do conserto.
