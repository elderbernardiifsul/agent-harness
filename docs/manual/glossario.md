# Glossário

Termos do Baia Harness e do método, em ordem alfabética. Cada termo tem um só sentido no manual.

| Termo | Significado |
|---|---|
| Abordagem | Uma forma de construir uma mudança, com o que ela ganha e o que ela perde |
| ADR | Registro de decisão de arquitetura: a decisão, o contexto e o motivo |
| Checkout principal | A pasta original do repositório, comum a todas as sessões da máquina |
| CI | Integração contínua: as verificações que o GitHub roda a cada push no ramo de integração e a cada PR |
| Coleção | Um conjunto de skills publicado por outro autor, num repositório próprio |
| Contrato | O formato combinado entre duas partes do sistema, ou entre o sistema e outro |
| Diário da execução | O registro do andamento das tarefas do plano e das decisões do revisor |
| Extensão | Uma parte opcional do harness, ligada no `.harness/config.json` |
| Fatia vertical | Uma parte do trabalho que atravessa todas as camadas necessárias e pode ser conferida sozinha |
| Frente | Um trabalho com nome, ramo e worktree próprios, ligado a zero ou mais tickets |
| Fronteira | O limite entre duas partes do sistema: quem chama quem |
| Gancho | O programa que o agente chama antes de cada comando e de cada edição, e no começo e no fim da sessão |
| Linha de partida | A linha no topo do plano com que o desenvolvedor começa a execução numa sessão nova |
| Mapa | Uma issue com o destino de uma investigação, as decisões tomadas e os tickets de decisão como filhos |
| Nível de modelo | A indicação, em cada tarefa do plano, da capacidade de modelo sugerida para ela |
| Núcleo | A cópia do harness no projeto, em `.harness/nucleo/` |
| Passagem de bastão | A entrega de uma frente a outra sessão sem fechá-la, com `tools/ah handoff` |
| Plano | O documento com as tarefas de um trabalho, na ordem de execução |
| PR | Pull request: o pedido, no GitHub, para levar um ramo a outro |
| Protótipo | Código descartável, escrito para responder a uma pergunta |
| Ramo de integração | O ramo em que as frentes entram por merge, `develop` no padrão |
| Reserva | O registro no GitHub de que um ticket pertence a uma frente |
| Sessão | Uma conversa de um agente de código |
| Sigla | De 2 a 4 letras que identificam a máquina nas frentes, como `as` em `as-1` |
| Skill | Um roteiro em texto que o agente carrega para cumprir uma etapa |
| Spec | O documento com o desenho aprovado de uma mudança |
| Subagente | Um agente aberto por uma sessão para uma tarefa |
| Tarefa | A menor parte do plano que tem o próprio teste e pode ser revisada sozinha |
| Ticket | Uma issue do GitHub |
| Token de identidade | Um valor de desenho com nome, como uma cor ou um espaçamento |
| Trava | Uma regra do gancho que recusa uma ação. As travas do harness vão de T0 a T6 |
| Trava da identidade | O arquivo `identidade.trava.json`, com a versão, o commit e o hash de cada arquivo instalado |
| Trava das skills | O arquivo `.harness/skills.lock.json`, com a origem, o commit e o hash de cada arquivo instalado |
| Triagem | A conferência de um pedido antes do trabalho, com um rótulo de categoria e um de estado |
| Trilha | A sequência de etapas de um trabalho, escolhida por três perguntas: se já se sabe o que fazer, se muda contrato, dado ou fronteira, e se cabe num commit |
| Worktree | Uma segunda pasta de trabalho do mesmo repositório Git, com o próprio ramo em uso |
