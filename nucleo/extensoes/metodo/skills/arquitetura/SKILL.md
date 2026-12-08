---
name: arquitetura
description: Use para criar ou atualizar a documentação de arquitetura do sistema (docs/arquitetura/README.md), quando uma spec ou um plano prevê mudança de componente, fronteira, fluxo de dados ou integração externa, ou quando perguntarem como o sistema está organizado.
---

# Arquitetura do sistema

Resultado esperado: `docs/arquitetura/README.md` existe; o que está descrito nele é o código do ramo de integração, não o planejado; e cada caminho citado nele existe no repositório. Quem chega ao projeto, pessoa ou agente, acha ali os componentes, as fronteiras entre eles, os fluxos que os atravessam e as integrações externas, cada um com o caminho no código.

## Local

- Um documento só: `docs/arquitetura/README.md`.
- Sistema com mais de um subsistema grande: uma página por subsistema na mesma pasta (`docs/arquitetura/pagamentos.md`, por exemplo), cada uma ligada a partir do `README.md`. A visão geral e a tabela de componentes continuam no `README.md`.

## Seções, nesta ordem

1. **Visão geral.** O que o sistema faz e para quem, em até um parágrafo, e o diagrama de contexto: o sistema, quem o usa e os serviços externos.
2. **Componentes.** Tabela com três colunas: componente, responsabilidade, caminho no repositório.
3. **Fronteiras e contratos.** Cada fronteira entre componentes ou com o exterior (API, esquema do banco, formato de arquivo, evento): quem chama quem e o caminho onde o contrato está definido.
4. **Fluxos principais.** Um diagrama por fluxo que cruza componentes (uma compra, um login), com o caminho do ponto de entrada.
5. **Integrações externas.** Serviço, para quê e onde está a configuração. O nome da variável de ambiente entra; o valor de segredo, nunca.
6. **Decisões.** Lista de ponteiros para os ADRs (registros de decisão de arquitetura) de `docs/adr/` que afetam a estrutura, com o título de cada um.
7. **Conferência.** Data da última conferência e o commit conferido (hash curto do ramo de integração).

## Evidência

- Ao lado de todo componente, fronteira e fluxo está o caminho dele no repositório (arquivo ou pasta).
- Só entra o que está no código do ramo de integração. O planejado fica na spec até o código chegar ao ramo de integração; só então entra na arquitetura.
- Quando o código e um documento antigo divergem, vale o código, e a divergência é relatada ao desenvolvedor.

## Diagramas

Mermaid (linguagem de diagramas escrita como texto) dentro do Markdown, num bloco cercado com a linguagem mermaid: o diff é legível, o GitHub desenha o diagrama e o projeto não ganha dependência. Para o contexto e os componentes, use um diagrama flowchart; para os fluxos, um sequenceDiagram. Cada nó de componente tem o nome que está na tabela de componentes, para o leitor achar o caminho. O nó de serviço externo tem o nome que está em Integrações externas, e o nó de quem usa o sistema tem o nome do papel (Cliente, por exemplo).

Contexto da loja:

```mermaid
flowchart LR
  Cliente([Cliente]) --> Vitrine[Vitrine web]
  Vitrine --> API[API de pedidos]
  API --> Banco[(Banco de pedidos)]
  API --> Pagamentos{{Serviço de pagamentos}}
```

Fluxo da compra na loja:

```mermaid
sequenceDiagram
  participant V as Vitrine web
  participant A as API de pedidos
  participant P as Serviço de pagamentos
  V->>A: POST /pedidos
  A->>P: cobrança do pedido
  P-->>A: pagamento aprovado
  A-->>V: pedido confirmado
```

## O que fica onde

Na arquitetura fica só o estado atual do código; o resto fica no lugar próprio e entra na arquitetura como ponteiro, sem repetição.

| Conteúdo | Lugar | Na arquitetura |
|---|---|---|
| Termo e definição | `GLOSSARY.md` | o termo é usado, não definido |
| Motivo de uma decisão | ADR em `docs/adr/` | ponteiro na seção Decisões |
| Conhecimento do domínio com fonte | wiki do projeto, quando a extensão estiver ligada | ponteiro, quando ajudar o leitor |
| Proposta, o que ainda não existe | spec | nada, até o código chegar |

## Quando atualizar

- **Primeira vez:** na frente aceita pelo desenvolvedor na triagem. Antes da escrita, leia no ramo de integração os pontos de entrada, as pastas de topo, a configuração e os manifestos de dependências.
- **Mudança de componente, fronteira, fluxo ou integração:** na tarefa do plano que pede a atualização, depois do código e no mesmo ramo, para a arquitetura chegar ao ramo de integração junto com o código.
- **Em toda atualização:** confira cada caminho citado, não só os novos, e atualize a data e o commit conferido.

## Pronto quando

- cada caminho citado existe: um comando lista os caminhos do documento e confere cada um, e o comando e a saída são mostrados ao desenvolvedor (por exemplo, extrair os caminhos em código inline e testá-los com `test -e`);
- cada componente da tabela aparece num diagrama ou num fluxo;
- nada no documento é só planejado;
- a data e o commit conferido estão atualizados;
- a revisão da skill `documentar` foi feita.
