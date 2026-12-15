# Começar a usar o agent-harness e o método

Este guia é para o aprendiz que vai usar o agent-harness e o método de trabalho, e para o agente que ele usa. O harness cuida das frentes: cada sessão de agente trabalha num ramo e num worktree próprios. As travas impedem uma sessão de atropelar a outra. O método trata do trabalho dentro de cada frente: que trilha seguir e qual skill cuida de cada etapa. Tudo se pede ao agente. Por isso, nenhum comando precisa ser decorado.

Os exemplos são de uma loja: Ana Souza mantém o código, e Carla é a cliente que pede as mudanças. Os números de ticket são inventados.

## 1. Instalar o harness e o método

Abra o agente na pasta do projeto (nova ou existente) e diga:

> Instale o agent-harness daqui: https://github.com/elderbernardiifsul/agent-harness, para eu usar com o Claude Code e o Codex.

Troque os agentes pelos que usa no projeto. O agente segue a seção "Instalar num projeto (instruções para o agente)" do README do agent-harness. Os passos não são repetidos neste guia.

O que o agente vai perguntar antes de agir:

- a origem e o commit do harness que vai executar;
- o "sim" para criar o repositório no GitHub, quando o projeto é novo;
- os agentes usados no projeto (as skills vão para a pasta de cada um);
- se o projeto tem interface (para a identidade visual, seção 2).

A instalação deu certo quando os commits que o agente indicou foram feitos, o `tools/ah doctor` termina sem falha e o agente explicou cada aviso.

**Projeto que já tem o harness.** O desenvolvedor que clona um projeto já instalado, ou que o usa numa segunda máquina, não instala nada e não precisa do agent-harness. Na pasta do projeto, peça ao agente:

> Prepare esta máquina para o harness do projeto, com a sigla cd.

O agente roda `tools/ah init --sigla cd`, que grava a sigla da máquina e cria os ramos locais que faltam. Nenhum arquivo do projeto muda. Deu certo quando o `tools/ah doctor` não acusa falha na sigla nem nos ramos.

## 2. Criar ou referenciar a identidade visual (projeto com interface)

Sem um lugar só para a identidade, cada tela fica com uma cor própria, escrita à mão, e trocar a marca exige procurar cada valor hexadecimal no código. Por isso, num projeto com tela, página ou aplicativo, a tarefa seguinte à instalação é ligar o projeto ao repositório de identidade visual do grupo. Essa tarefa vem antes do primeiro trabalho em tela. No repositório estão os tokens, a marca e as versões por tag que a aplicação instala. Num projeto sem interface, pule esta seção. Se, na instalação, o desenvolvedor disse que o projeto tem interface, o agente já fez esta tarefa ali. Ela vale também para o projeto instalado antes ou que ganhou interface depois.

Diga ao agente uma destas frases:

> Quero uma identidade visual para este projeto.

> A identidade do projeto está em <URL>.

Na primeira, o agente cria o repositório do grupo a partir do modelo, ao lado do projeto, e lança a primeira versão, `v0.1.0`. Na segunda, ele referencia o que já existe e instala a versão mais nova. Antes de agir, ele pergunta o que falta saber (ao criar, o dono do repositório no GitHub) e pede o "sim" para criar o repositório, para executar o instalador baixado da identidade e para publicar uma versão. O procedimento é o passo 6 de "Instalar num projeto" no README do agent-harness. O porquê e como o agente decide estão em `.harness/nucleo/docs/referencia/identidade-visual.md`.

A tarefa deu certo quando o `tools/ah doctor` não tem falha nos itens da identidade. Trocar as cores e o símbolo vem depois, pela skill `identidade`: até lá, a aplicação mostra a marca do exemplo.

## 3. Abrir a primeira sessão

Abra uma sessão nova no projeto. Nela, o agente deve:

- ler o `AGENTS.md` (o `CLAUDE.md` aponta para ele);
- rodar `tools/ah doctor`;
- a cada pedido, escolher a trilha pelo `docs/agents/metodo.md` e dizê-la em uma linha antes de começar;
- abrir a frente (`tools/ah open`) antes de mudar código;
- num projeto com código e sem `docs/arquitetura/README.md`, sugerir uma frente para criar o documento com a skill `arquitetura` e registrar a resposta no ticket;
- num projeto com código e sem `ci.comandoDeSeguranca`, sugerir uma frente para preparar a verificação de segurança da CI com a skill `seguranca`;
- quando uma pessoa vai entrar no projeto, ou acabou de entrar, carregar a skill `onboarding`; sem `docs/onboarding/README.md`, sugerir a frente que gera o pacote de onboarding, com o dono do projeto;
- num pedido sem ticket, grande demais para um ticket ou que ainda precisa de investigação, dizer que skill o desenvolvedor deve chamar e por quê. Três skills só o desenvolvedor chama: `triage` (triar o pedido), `to-tickets` (quebrar em tickets) e `wayfinder` (mapa de uma investigação). No Claude Code, `/triage`, `/to-tickets` e `/wayfinder`; no Codex, `$triage`, `$to-tickets` e `$wayfinder` no pedido (ou a lista de `/skills`).

Para testar se ele entendeu, sem deixar que mude nada:

> Leia o AGENTS.md e me diga que trilha você usaria para corrigir o arredondamento do frete. Pode ler arquivos, mas não mude nada.

## 4. Seguir as trilhas: um exemplo de cada

Em cada exemplo estão o pedido, o que dizer ao agente, a sequência de skills e comandos e o que fica escrito no fim.

### Um commit: o frete arredondado errado

- **Pedido.** Carla avisa que o frete de R$ 12,345 aparece como R$ 12,34 (ticket 12).
- **O que dizer.** "Corrija o ticket 12."
- **Sequência.** `tools/ah open frete-arredondado --tickets 12` → `systematic-debugging` (achar a causa antes de mexer) → `test-driven-development` (o teste que falha e o conserto) → `verification-before-completion` (comando e saída no ticket) → commit → integrar e fechar como em `docs/agents/sessoes-paralelas.md`, passos 4 e 5 (o merge, o push e o `tools/ah close`).
- **Fica escrito.** Um commit com o teste de regressão, o comando e a saída no ticket e uma linha no histórico das frentes.

### Plano de partida: cupom de desconto

- **Pedido.** Carla quer cupons no carrinho. O desenho do sistema não muda (ticket 15).
- **O que dizer.** "Planeje o ticket 15." Depois, numa sessão nova, cole a linha de partida que está no topo do plano.
- **Sequência.** `tools/ah open cupom --tickets 15` → `writing-plans` (cada tarefa com `Nível: …` e a linha de partida no topo) → commit do plano e `tools/ah handoff` → na sessão nova, a linha de partida: `tools/ah open cupom --plano <arquivo do plano>` e "execute o plano" → `subagent-driven-development` com `test-driven-development` (com a extensão modelo ligada, `tools/ah modelo medio` imprime o modelo de cada subagente) → a revisão final, que a própria skill de execução faz → `tools/ah registros guardar`, no lugar do passo em que a skill apagaria a pasta do plano → `verification-before-completion` → integrar e fechar como em `docs/agents/sessoes-paralelas.md`, passos 4 e 5 (com o `tools/ah close`).
- **Fica escrito.** O plano, os commits de cada tarefa, o diário da execução no ticket e a linha do histórico.

### Spec e plano: pagamento parcelado

- **Pedido.** Carla quer pagamento parcelado. O contrato com o meio de pagamento e o dado do pedido mudam (ticket 20).
- **O que dizer.** "Vamos desenhar o parcelamento do ticket 20."
- **Sequência.** `tools/ah open parcelado --tickets 20` → `grilling`, o levantamento de requisitos (perguntas em rodadas, cada uma com a resposta recomendada), e `domain-modeling` ("parcela" entra no `GLOSSARY.md`, a decisão vira registro de decisão de arquitetura (ADR) em `docs/adr/`) → o agente registra as decisões no ticket 20 → `brainstorming`, a preparação da spec, em que o agente parte do ticket, do glossário e do ADR e pergunta só o que ficou em aberto → spec → `writing-plans`, com a tarefa de atualizar `docs/arquitetura/` com a skill `arquitetura` → o resto como no cupom (`tools/ah handoff`, a linha de partida na sessão nova), até integrar e fechar (`tools/ah close`).
- **Atenção.** O `grilling` não grava nada: as decisões ficam só na conversa. Se o agente não as registrou no ticket ou num documento antes do `brainstorming`, peça que registre. O que fica só na conversa se perde quando a sessão termina.
- **Fica escrito.** As decisões no ticket, a spec, o glossário, o ADR, o plano e os commits.

### Investigação longa: venda também num marketplace

- **Pedido.** Ana não sabe se vale vender num marketplace, nem em qual.
- **O que dizer.** "Investigue se vale vender num marketplace; não escreva código ainda." O agente vai pedir que o desenvolvedor chame o `wayfinder` (no Claude Code, `/wayfinder`), porque essa skill só o desenvolvedor chama. O agente faz o mesmo pedido no meio de qualquer trilha quando percebe que o trabalho não cabe numa sessão.
- **Sequência.** `wayfinder` (um mapa de tickets de decisão) → `research` (relatório no repositório, com as fontes, numa frente aberta antes do relatório: `tools/ah open marketplace --tickets <n>`) → `prototype` (protótipo descartável da integração, para responder uma pergunta de desenho, numa frente própria que nunca entra no ramo de integração) → `grilling` com Ana nas decisões. O relatório entra no ramo de integração quando a frente dele é integrada e fechada (`tools/ah close`). Os tickets que saem voltam à escolha da trilha.
- **Fica escrito.** O mapa, o relatório em `docs/research/` e os tickets.

## 5. Ligar as extensões opcionais

Diga ao agente: "ligue a extensão <nome>". Ele acrescenta `extensoes.<nome>` no `.harness/config.json`, roda `tools/ah metodo instalar` (que instala as skills dela, quando ela tem), faz o commit indicado e roda `tools/ah doctor`.

As extensões são wiki, orquestracao, ambiente, migracao, prova e identidade. A identidade se liga pela seção 2, junto com o repositório de identidade do grupo. O que cada uma resolve e o comando dela estão no `docs/agents/metodo.md`, seção "Extensões opcionais". Se a extensão não existe na versão instalada do harness, o `tools/ah doctor` mostra que ela não carregou. A referência de cada uma está em `.harness/nucleo/docs/referencia/comandos.md`.

## 6. Resolver falhas e recusas

Primeiro, rode `tools/ah doctor`: o "Faça" está em cada aviso e em cada falha. O motivo e o próximo passo estão em cada recusa do harness. Siga esse passo.

- **Skill mudada à mão ou ausente:** `tools/ah metodo instalar`. O `--forcar` descarta a mudança, então use só sabendo o que vai perder.
- **O agente não acha uma skill:** confira a pasta do agente (`.claude/skills/` no Claude Code, `.agents/skills/` no Codex, no OpenCode e no Antigravity) e peça a skill `preparar-projeto`, que repara a instalação.
- **O `tools/ah close` recusa item ignorado e a recusa aponta o `tools/ah registros guardar`:** é o diário da execução por subagentes. Rode o guardar e o `tools/ah close` de novo.
- **Uma trava recusou um comando:** o motivo está na recusa. As travas estão em `docs/agents/sessoes-paralelas.md`.

Para ler mais: `docs/agents/metodo.md`, `docs/agents/sessoes-paralelas.md` e `.harness/nucleo/docs/referencia/comandos.md`.
