---
name: arquitetura
description: Use para criar ou atualizar a documentação de arquitetura do sistema (docs/arquitetura/README.md), quando há, numa spec ou num plano, mudança de componente, fronteira, fluxo de dados ou integração externa, ou quando perguntarem como o sistema está organizado.
---

# Arquitetura do sistema

Resultado esperado: `docs/arquitetura/README.md` existe. O que está descrito nele é o código do ramo de integração, e não o planejado. Cada caminho citado nele existe no repositório. Quem chega ao projeto, pessoa ou agente, acha ali os componentes, as fronteiras entre eles, os fluxos que os atravessam e as integrações externas, cada um com o caminho no código.

## Local do documento

- Um documento só: `docs/arquitetura/README.md`.
- Sistema com mais de um subsistema grande: uma página por subsistema na mesma pasta (`docs/arquitetura/pagamentos.md`, por exemplo), cada uma ligada a partir do `README.md`. A visão geral e a tabela de componentes continuam no `README.md`.

## Seções, nesta ordem

1. **Visão geral.** O que o sistema faz e para quem, em até um parágrafo, e o diagrama de contexto: o sistema, quem o usa e os serviços externos.
2. **Componentes.** Tabela com três colunas: componente, responsabilidade, caminho no repositório. Armazenamento (arquivo de dados, banco, fila) também é componente e entra na tabela com o caminho do arquivo, da pasta ou da configuração.
3. **Fronteiras e contratos.** Cada fronteira entre componentes ou com o exterior (API, esquema do banco, formato de arquivo, evento): quem chama quem e o caminho onde o contrato está definido. Em cada fronteira entram todas as respostas de erro, com o status e o caso de cada uma. Na fronteira com um provedor externo, o caminho é o do cliente no repositório. Quando houver, entra também o endereço da documentação do provedor.
4. **Fluxos principais.** Um diagrama por fluxo que cruza componentes (uma compra, um login), com o caminho do ponto de entrada.
5. **Integrações externas.** Serviço, para quê e onde está a configuração. O nome da variável de ambiente entra, com o valor padrão quando o código define um. O valor de segredo nunca entra.
6. **Decisões.** Lista de ponteiros para os registros de decisão de arquitetura (ADRs) de `docs/adr/` que afetam a estrutura, com o título de cada um.
7. **Conferência.** Data da última conferência e o commit conferido: o hash curto do último commit do código lido no ramo de integração. O commit que grava o documento não entra, porque o próprio hash dele só existe depois da gravação.

## Evidência

- Ao lado de todo componente, fronteira e fluxo está o caminho dele no repositório (arquivo ou pasta).
- Só entra o que está no código do ramo de integração, o ramo de `git.base` no `.harness/config.json`. O planejado fica na spec e só entra na arquitetura quando o código chega ao ramo de integração.
- Arquivo criado em execução, como um arquivo de pedidos que só existe depois da primeira venda, fica fora do código inline. A pasta dele vai em código inline quando está no repositório, com a nota de que o arquivo é criado em execução. Quando a pasta também é criada em execução, vai em código inline a pasta mais próxima que existe no repositório, com a mesma nota. A conferência de caminhos vale só para o que está no repositório.
- Quando o código e um documento antigo divergem, vale o código, e a divergência é relatada ao desenvolvedor.

## Diagramas

Os diagramas ficam em Mermaid (linguagem de diagramas escrita como texto), num bloco cercado com a linguagem mermaid. Assim o diff é legível, o GitHub desenha o diagrama e o projeto não ganha dependência. Para o contexto e os componentes, use um diagrama flowchart. Para os fluxos, use um sequenceDiagram. No diagrama de contexto, o sistema é um nó só, com o nome do projeto, e esse nó não entra na tabela de componentes. Nos outros diagramas, cada nó de componente tem o nome que está na tabela de componentes, para o leitor achar o caminho. O nó de serviço externo tem o nome que está em Integrações externas. O nó de quem usa o sistema tem o nome do papel (Cliente, por exemplo).

Contexto da loja:

```mermaid
flowchart LR
  Cliente([Cliente]) --> Loja[Loja]
  Loja --> Pagamentos{{Serviço de pagamentos}}
```

Componentes da loja:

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

## Lugar de cada conteúdo

Na arquitetura fica só o estado atual do código. O resto fica no lugar próprio e entra na arquitetura como ponteiro, sem repetição.

| Conteúdo | Lugar | Na arquitetura |
|---|---|---|
| Termo e definição | `GLOSSARY.md` | o termo é usado, não definido |
| Motivo de uma decisão | ADR em `docs/adr/` | ponteiro na seção Decisões |
| Conhecimento do domínio com fonte | wiki do projeto, quando a extensão estiver ligada | ponteiro, quando ajudar o leitor |
| Proposta, o que ainda não existe | spec | nada, até o código chegar |

## Atualização do documento

- **Primeira vez:** na frente aceita pelo desenvolvedor na triagem. Antes da escrita, leia no ramo de integração os pontos de entrada, as pastas de topo, a configuração e os manifestos de dependências.
- **Mudança de componente, fronteira, fluxo ou integração:** na tarefa de atualização da arquitetura que está no plano. A atualização vem depois do código, no mesmo ramo. Assim a arquitetura chega ao ramo de integração junto com o código.
- **Em toda atualização:** confira cada caminho citado, não só os novos, e atualize a data e o commit conferido.

## Critério de pronto

- cada caminho citado existe: o item `Caminhos da arquitetura (metodo)` do `tools/ah doctor`, rodado de dentro do worktree da frente, está sem aviso, com o comando e a saída mostrados ao desenvolvedor. O item não confere caminho sem barra, como `package.json`, nem caminho cuja pasta de topo não existe mais. Para esses, e fora do harness, vale o comando manual: um comando lista os caminhos do documento e confere cada um, por exemplo com `test -e`;
- cada componente da tabela aparece num diagrama ou num fluxo;
- nada no documento é só planejado;
- a data e o commit conferido estão atualizados;
- a revisão da skill `documentar` foi feita.
