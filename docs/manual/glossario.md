# Glossário

Termos do Baia Harness e do método, em ordem alfabética. Cada termo tem um só sentido no manual.

| Termo | Significado |
|---|---|
| Abordagem | Uma forma de construir uma mudança, com o que ela ganha e o que ela perde |
| ADR | Registro de decisão de arquitetura: a decisão, o contexto e o motivo |
| Ambiente | Um lugar em que o sistema roda, como o de teste e o de produção |
| Artigo | Uma página da wiki do projeto sobre um assunto, com a lista das fontes |
| Candidato | Um ticket aberto, com o rótulo de pronto, sem bloqueio, sem frente e sem decisão pendente |
| Checkout principal | A pasta original do repositório, comum a todas as sessões da máquina |
| CI | Integração contínua: as verificações que o GitHub roda a cada push no ramo de integração e a cada PR |
| Coleção | Um conjunto de skills publicado por outro autor, num repositório próprio |
| Comando pesado | Um comando que ocupa muita memória ou processador e espera a vez na fila da máquina |
| Componente | Uma parte do sistema com responsabilidade própria, como o cálculo do frete |
| Contrato | O formato combinado entre duas partes do sistema, ou entre o sistema e outro |
| Dependência | Um pacote de terceiros usado pelo projeto |
| Diário da execução | O registro do andamento das tarefas do plano e das decisões tomadas durante a execução |
| Documento de arquitetura | O arquivo `docs/arquitetura/README.md`, com os componentes, as fronteiras e os fluxos que já existem no código |
| Dono do projeto | A pessoa que responde pelo projeto e pela configuração comum a todos |
| Evento | Um fato gravado pelo harness na máquina, com o tipo e o horário |
| Evidência | O comando executado e a saída dele, cortada no que for longo |
| Executor | O subagente ou a sessão que faz o trabalho de uma frente. É também o papel inicial de toda sessão |
| Extensão | Uma parte opcional do harness, ligada no `.harness/config.json` |
| Falso positivo | O achado de uma ferramenta que não é um problema |
| Fatia vertical | Uma parte do trabalho que atravessa todas as camadas necessárias e pode ser conferida sozinha |
| Fonte | Na wiki do projeto, o documento em que um fato foi registrado |
| Frente | Um trabalho com nome, ramo e worktree próprios, ligado a zero ou mais tickets |
| Frente órfã | Uma frente ativa cuja sessão dona não está viva |
| Frente passada | Uma frente sem sessão dona, à espera de retomada |
| Fronteira | O limite entre duas partes do sistema: quem chama quem |
| Gancho | O programa que o agente chama antes de cada comando e de cada edição, e no começo e no fim da sessão |
| Histórico das frentes | O arquivo `docs/agents/historico-das-frentes.md`, com uma linha por frente fechada |
| Implantação | A instalação da versão publicada no ambiente em que ela é usada |
| Ingestão | A leitura de uma fonte e a escrita do conteúdo dela nos artigos da wiki |
| Injeção de instrução | O ataque em que um texto externo contém ordens para o agente |
| Lacuna | Uma resposta que falta no pacote de onboarding, marcada na página com o ticket |
| Liberação | O uso do prefixo `AH_GUARD=off` num comando que a trava recusaria |
| Linha de partida | A linha no topo do plano com que o desenvolvedor começa a execução numa sessão nova |
| Mapa | Uma issue com o destino de uma investigação, as decisões tomadas e os tickets de decisão como filhos |
| Nível de modelo | A indicação, em cada tarefa do plano, da capacidade de modelo sugerida para ela |
| Nota | O recado curto que a sessão deixa na frente, visível no quadro |
| Núcleo | A cópia do harness no projeto, em `.harness/nucleo/` |
| Orquestradora | A sessão que distribui os tickets e confere as entregas |
| Pacote de onboarding | As páginas de `docs/onboarding/`, do preparo da máquina ao primeiro PR |
| Passagem de bastão | A entrega de uma frente a outra sessão sem fechá-la, com `tools/ah handoff` |
| Plano | O documento com as tarefas de um trabalho, na ordem de execução |
| PR | Pull request: o pedido, no GitHub, para levar um ramo a outro |
| Proteção de ramo | As regras do GitHub para mudar um ramo |
| Protótipo | Código descartável, escrito para responder a uma pergunta |
| Prova | O registro de que um teste passou num conteúdo exato do repositório, gravado pela extensão `prova` |
| Publicação | O merge de um PR em `stage` ou `main` |
| Quadro | A lista das frentes da máquina, mostrada por `tools/ah board` |
| Ramo de integração | O ramo em que as frentes entram por merge, `develop` no padrão |
| Ramo protegido | Um ramo que só muda por PR com ordem do desenvolvedor: `stage` e `main`, no padrão |
| Reintegração | O merge do ramo de integração no worktree da frente, antes do merge final |
| Reserva | O registro no GitHub de que um ticket pertence a uma frente |
| Reversão | A volta à versão anterior depois de uma falha |
| Revisor | O agente ou a pessoa que lê a mudança sem tê-la escrito |
| Segredo | Senha, chave ou token que dá acesso a um serviço |
| Sessão | Uma conversa de um agente de código |
| Sessão viva | Uma sessão aberta, com sinal de vida recente e com o processo do agente em execução |
| Sigla | De 2 a 4 letras que identificam a máquina nas frentes, como `as` em `as-1` |
| Sinal de vida | A marca de tempo que o gancho renova a cada ação da sessão |
| Skill | Um roteiro em texto que o agente carrega para cumprir uma etapa |
| Spec | O documento com o desenho aprovado de uma mudança |
| Subagente | Um agente aberto por uma sessão para uma tarefa |
| Suíte | O conjunto de testes do projeto |
| Superfície | Um ponto do sistema que um atacante pode alcançar |
| Tarefa | A menor parte do plano que tem o próprio teste e pode ser revisada sozinha |
| TDD | Desenvolvimento orientado a testes: o ciclo de teste que falha, código e limpeza |
| Teste de ponta a ponta | O teste que usa o sistema inteiro, como um usuário faria |
| Teste de regressão | O teste que reproduz um defeito corrigido e falha se ele voltar |
| Ticket | Uma issue do GitHub |
| Ticket de decisões | O ticket com as perguntas da orquestradora ao desenvolvedor, cada uma com a decisão padrão já aplicada. Ele é diferente dos tickets de decisão de um mapa |
| Token de identidade | Um valor de desenho com nome, como uma cor ou um espaçamento |
| Trava | Uma regra do gancho que recusa uma ação. As travas do harness vão de T0 a T6 |
| Trava da identidade | O arquivo `identidade.trava.json`, com a versão, o commit e o hash de cada arquivo instalado |
| Trava das skills | O arquivo `.harness/skills.lock.json`, com a origem, o commit e o hash de cada arquivo instalado |
| Trava de versões | O arquivo com a versão exata de cada dependência, como `package-lock.json` |
| Triagem | A conferência de um pedido antes do trabalho, com um rótulo de categoria e um de estado |
| Trilha | A sequência de etapas de um trabalho, escolhida por três perguntas: se já se sabe o que fazer, se muda contrato, dado ou fronteira, e se cabe num commit |
| Verificação exigida | O resultado de um trabalho da CI que precisa dar certo antes do merge de um PR |
| Wiki do projeto | Os artigos em `docs/wiki/`, escritos pelo agente a partir dos documentos do repositório |
| Worktree | Uma segunda pasta de trabalho do mesmo repositório Git, com o próprio ramo em uso |
