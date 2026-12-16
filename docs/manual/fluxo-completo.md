# Fluxo completo

O fluxo vai do pedido à publicação. O pedido vago, externo ou sem ticket passa antes pela triagem. Depois, o agente escolhe a trilha, a sequência de etapas adequada ao trabalho.

O trabalho que muda o projeto é feito numa frente, que termina com a integração e o fechamento. A identidade visual e a instalação ou atualização do harness são feitas sem frente, no ramo de integração. A frente de um protótipo é fechada sem integração, depois do envio do ramo ao GitHub.

Os termos do método estão no [glossário](glossario.md).

Versão conferida: 0.7.1.

## Visão do fluxo

```mermaid
flowchart TD
    P[Pedido] -->|vago, externo<br/>ou sem ticket| T[Triagem<br/>ticket com rótulo]
    P -->|ticket pronto| E{Escolha da trilha}
    T --> E
    E -->|Investigação longa| I[Mapa, relatório<br/>ou protótipo]
    I -->|tickets novos| E
    E -->|Um commit| A1[Abertura da frente]
    E -->|Plano de partida| A2[Abertura da frente]
    E -->|Spec e plano| A3[Abertura da frente]
    A3 --> S[Decisões e spec]
    S --> L[Plano]
    A2 --> L
    L -->|sessão nova| X[Execução com teste<br/>e revisão do código]
    A1 --> C[Teste que falha<br/>e conserto]
    X --> V[Verificação<br/>comando e saída]
    C --> V
    V --> M[Integração<br/>e fechamento]
    M --> B[Publicação<br/>por ordem do desenvolvedor]
```

Na Investigação longa, o mapa e os tickets ficam no GitHub e dispensam a frente. O relatório e o protótipo são arquivos, e a frente é aberta antes deles.

## Escolha da trilha

O agente responde a três perguntas, em ordem. A primeira que decide vale:

1. Já se sabe o que fazer? Se não, a trilha é Investigação longa.
2. Muda contrato, dado ou fronteira entre partes do sistema? Se sim, a trilha é Spec e plano.
3. Cabe num commit, sem decisão de desenho? Se sim, a trilha é Um commit. Se não, é Plano de partida.

Exemplos de uma loja fictícia:

| Trilha | Ticket | Motivo da escolha |
|---|---|---|
| Um commit | 12: frete com arredondamento errado | Um comportamento, sem decisão de desenho |
| Plano de partida | 15: cupom de desconto | Várias tarefas, e o desenho do sistema não muda |
| Spec e plano | 20: pagamento parcelado | O contrato com o meio de pagamento e o dado do pedido mudam |
| Investigação longa | Venda num marketplace | Ana Souza, a desenvolvedora, ainda não sabe se vale a pena |

O agente informa a trilha em uma linha antes de começar. A troca no meio do trabalho é aceita, com o motivo no ticket.

## Etapas de cada trilha

A Investigação longa fica fora da tabela, porque não segue uma sequência fixa. Cada pergunta dela pede um mapa de decisões, um relatório, um protótipo ou uma decisão do desenvolvedor.

| Etapa | Um commit | Plano de partida | Spec e plano |
|---|---|---|---|
| Abertura da frente | Sim | Sim | Sim |
| Decisões, vocabulário e spec | — | — | Sim |
| Plano e passagem para uma sessão nova | — | Sim | Sim |
| Execução com teste antes do código | Sim | Sim | Sim |
| Revisão do código | — | Sim | Sim |
| Revisão de segurança | Quando a mudança pede | Quando a mudança pede | Quando a mudança pede |
| Documentação | Quando o comportamento muda | Quando o comportamento muda | Quando o comportamento muda |
| Verificação com comando e saída | Sim | Sim | Sim |
| Integração e fechamento | Sim | Sim | Sim |

A revisão de segurança é pedida quando a mudança toca um destes itens: entrada externa, login, permissão, segredo, dado pessoal, dependência nova, execução de comando ou arquivo enviado. Sem nenhum deles, o agente escreve no ticket o motivo da dispensa.

## Exemplo do cupom de desconto

O ticket 15 pede cupons no carrinho, e a trilha é Plano de partida. O trabalho usa duas sessões.

Na primeira sessão:

1. Ana diz ao agente: "Planeje o ticket 15."
2. O agente abre a frente com `tools/ah open cupom --tickets 15`.
3. O agente escreve o plano e faz o commit no ramo da frente.
4. O agente passa a frente com `tools/ah handoff`.
5. Ana lê o plano e o aprova.

Na segunda sessão:

1. Ana cola a linha que está no topo do plano: `tools/ah open cupom --plano <arquivo do plano>`, seguida de "execute o plano".
2. O agente executa cada tarefa, com o teste escrito antes do código.
3. Um revisor com contexto novo lê o código da frente, e o agente conserta os achados.
4. Um revisor com contexto novo faz a revisão de segurança, porque o código do cupom é entrada externa.
5. Com a extensão `registros` ligada, o agente leva o diário da execução ao ticket, com `tools/ah registros guardar`.
6. O agente registra no ticket o comando de teste e a saída.
7. O agente faz o merge no ramo de integração e envia o ramo ao GitHub.
8. O agente fecha a frente com `tools/ah close` e envia de novo, porque o fechamento grava um commit.

O `tools/ah close` não fecha o ticket. Na orquestração, a orquestradora o fecha depois do push. Nos outros casos, o time define quem fecha.

A sessão nova começa sem as tentativas e os desvios da conversa do planejamento. Em troca, ela só conhece o que está no plano, no ticket e no repositório.

## Ramos e publicação

```mermaid
flowchart LR
    F[feature/cupom] -->|merge local| D[develop]
    D -->|PR, com ordem| S[stage<br/>ambiente de teste]
    S -->|PR, com ordem| M[main<br/>produção]
    M --> I[Implantação<br/>fora do harness]
```

O agente integra na `develop` sem pedir ordem. O PR para `stage` e o PR para `main` só são mesclados com ordem do desenvolvedor. Com a CI exigida na proteção de ramo, o GitHub só mescla o PR com as verificações verdes.

## Fundamentação

As fontes foram consultadas em 15/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Trabalho em partes pequenas | [DORA, partes pequenas](https://dora.dev/capabilities/working-in-small-batches/) | Mudança grande é difícil de revisar, testar e integrar. Uma parte que leva mais de uma semana é grande demais | Recomendação apoiada nos relatórios do DORA, que não foram lidos |
| Plano executado numa sessão nova | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Com a spec escrita, abrir uma sessão nova para construir, com contexto limpo e o critério de pronto por escrito | Recomendação do fabricante, sem medida de efeito |
| Etapas só quando o trabalho pede | [Anthropic, agentes eficazes](https://www.anthropic.com/engineering/building-effective-agents) | Aumentar a complexidade só quando ela melhora o resultado | Recomendação do fabricante sobre a construção de agentes |

Não foi encontrado estudo que compare as quatro trilhas. A divisão em trilhas é decisão do autor do harness. O harness não mede tokens nem horas por trilha, e por isso este capítulo não tem o custo de cada uma.

## Limites

- **A sequência é orientação.** O harness recusa ações sobre ramos e worktrees, e não a etapa omitida. O desenvolvedor percebe a falta pelo que não está no ticket.
- **A trilha pode ser escolhida errado.** Uma mudança de contrato descoberta no meio da execução pede a troca para Spec e plano. O código já escrito pode ser perdido.
- **O plano precisa da resposta do desenvolvedor.** Sem ela, a frente fica passada, com a reserva do ticket mantida.
- **O fluxo supõe o GitHub.** Sem remoto, as frentes funcionam numa máquina só, sem reserva de ticket, PR nem proteção de ramo.

## Conferência

O fechamento de cada frente fica registrado no histórico do Git. Num projeto com ao menos uma frente fechada, rode no checkout principal, no ramo de integração:

1. Liste as frentes fechadas. A resposta esperada tem uma linha por frente, como neste exemplo com valores inventados:

   ```
   $ tail -n 2 docs/agents/historico-das-frentes.md
   - 2026-12-15 · as-2 · frete · @ana-souza · #12 · arredondamento do frete
   - 2026-12-15 · as-1 · cupom · @ana-souza · #15 · cupom de desconto no carrinho
   ```

2. Liste os commits do primeiro nível. Cada frente integrada por merge local tem um commit de merge e um de fechamento:

   ```
   $ git log --oneline --first-parent -4
   ```

3. Abra no GitHub um dos tickets listados. Nele estão o comentário de abertura, o comando de teste com a saída e o comentário de fechamento.
