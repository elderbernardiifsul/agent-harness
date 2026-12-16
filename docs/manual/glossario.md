# Glossário

Termos do Baia Harness e do método, em ordem alfabética. Cada termo tem um só sentido no manual.

| Termo | Significado |
|---|---|
| ADR | Registro de decisão de arquitetura: a decisão, o contexto e o motivo |
| Checkout principal | A pasta original do repositório, comum a todas as sessões da máquina |
| CI | Integração contínua: as verificações que o GitHub roda a cada push no ramo de integração e a cada PR |
| Diário da execução | O registro do andamento das tarefas do plano e das decisões do revisor |
| Extensão | Uma parte opcional do harness, ligada no `.harness/config.json` |
| Frente | Um trabalho com nome, ramo e worktree próprios, ligado a zero ou mais tickets |
| Gancho | O programa que o agente chama antes de cada comando e de cada edição, e no começo e no fim da sessão |
| Linha de partida | A linha no topo do plano com que o desenvolvedor começa a execução numa sessão nova |
| Nível de modelo | A indicação, em cada tarefa do plano, da capacidade de modelo sugerida para ela |
| Passagem de bastão | A entrega de uma frente a outra sessão sem fechá-la, com `tools/ah handoff` |
| Plano | O documento com as tarefas de um trabalho, na ordem de execução |
| PR | Pull request: o pedido, no GitHub, para levar um ramo a outro |
| Ramo de integração | O ramo em que as frentes entram por merge, `develop` no padrão |
| Reserva | O registro no GitHub de que um ticket pertence a uma frente |
| Sessão | Uma conversa de um agente de código |
| Skill | Um roteiro em texto que o agente carrega para cumprir uma etapa |
| Spec | O documento com o desenho aprovado de uma mudança |
| Subagente | Um agente aberto por uma sessão para uma tarefa |
| Ticket | Uma issue do GitHub |
| Trava | Uma regra do gancho que recusa uma ação. As travas do harness vão de T0 a T6 |
| Trilha | A sequência de etapas de um trabalho, escolhida por três perguntas: se já se sabe o que fazer, se muda contrato, dado ou fronteira, e se cabe num commit |
| Worktree | Uma segunda pasta de trabalho do mesmo repositório Git, com o próprio ramo em uso |
