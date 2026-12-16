# Escolha da trilha

Trilha é a sequência de etapas de um trabalho. O método tem quatro. Três delas servem ao trabalho já definido, da mais leve para a mais pesada: Um commit, Plano de partida e Spec e plano. A quarta, Investigação longa, é usada quando ainda não se sabe o que fazer. O agente escolhe a trilha a partir de três perguntas e a informa em uma linha, antes de abrir a frente.

Depois da escolha:

- o desenvolvedor sabe que etapas o trabalho terá e pode corrigir a escolha;
- o agente sabe qual é o primeiro passo depois da abertura da frente.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Contrato | O formato combinado entre duas partes do sistema, ou entre o sistema e outro |
| Fronteira | O limite entre duas partes do sistema: quem chama quem |
| Decisão de desenho | A escolha entre formas diferentes de organizar o código ou o dado |

Versão conferida: 0.7.2.

## Desafio tratado

Um processo único para todo trabalho erra de duas formas. Com etapas demais, o conserto de uma linha recebe spec, plano e revisão. Com etapas de menos, a mudança no dado do pedido é decidida no meio do código, sem o desenvolvedor.

| Erro | Exemplo da loja | Custo |
|---|---|---|
| Trilha pesada demais | Spec e plano para o arredondamento do frete | Tempo de leitura do desenvolvedor e uso do modelo |
| Trilha leve demais | Um commit para o pagamento parcelado | Código refeito quando o contrato com o meio de pagamento é descoberto |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Triagem, ou nenhuma quando o ticket já está claro |
| Entrada | Um pedido ou um ticket |
| Quem age | O agente escolhe. O desenvolvedor pode mudar a escolha |
| Saída | Uma linha na conversa com a trilha e o motivo |
| Etapa seguinte | Abertura da frente. Na Investigação longa com mapa, a criação do mapa no GitHub |

## Funcionamento

### Perguntas da escolha

A primeira pergunta que decide vale, e as seguintes são dispensadas:

```mermaid
flowchart TD
    A{Já se sabe<br/>o que fazer?} -->|não| I[Investigação longa]
    A -->|sim| B{Muda contrato, dado<br/>ou fronteira?}
    B -->|sim| S[Spec e plano]
    B -->|não| C{Cabe num commit,<br/>sem decisão de desenho?}
    C -->|sim| U[Um commit]
    C -->|não| P[Plano de partida]
```

Na dúvida entre duas das três trilhas do trabalho definido, o agente fica com a mais leve.

### Sinais de cada resposta

| Pergunta | Sinais de "sim" | Sinais de "não" |
|---|---|---|
| Já se sabe o que fazer? | O resultado pode ser descrito em critérios de aceite | O pedido começa com "vale a pena", "qual seria" ou "não sei se" |
| Muda contrato, dado ou fronteira? | Muda uma API, o esquema do banco, um formato de arquivo ou a chamada entre partes | A mudança fica dentro de uma parte, e as outras não percebem |
| Cabe num commit? | Um comportamento, um teste que o comprova e nenhuma escolha de desenho | Há mais de uma tarefa, ou uma depende da outra |

### Exemplos da loja

| Pedido | Trilha | Pergunta que decidiu |
|---|---|---|
| Ticket 12: frete arredondado errado | Um commit | Terceira: um comportamento, sem decisão de desenho |
| Ticket 15: cupom de desconto | Plano de partida | Terceira: várias tarefas, sem mudança de contrato |
| Ticket 20: pagamento parcelado | Spec e plano | Segunda: mudam o contrato com o meio de pagamento e o dado do pedido |
| Venda num marketplace | Investigação longa | Primeira: Ana ainda não sabe se vale a pena |

O aviso ao desenvolvedor tem uma linha: "Trilha Um commit: o ticket 12 é um comportamento só, sem decisão de desenho."

### Troca de trilha

A escolha é feita com a informação do começo, e a troca é aceita em qualquer ponto. O agente registra o motivo no ticket. Há dois casos comuns:

- **Para uma trilha mais pesada.** No cupom, o agente descobre que o dado do pedido precisa de um campo novo. A trilha passa a Spec e plano, e a mesma frente continua.
- **Trabalho maior que uma sessão.** O agente para e pede ao desenvolvedor que chame a skill `wayfinder`, descrita em [Investigação antes do código](investigacao.md).

### Sugestões de preparação

Antes da trilha, o agente confere a situação do projeto. Em quatro casos, ele sugere um trabalho de preparação:

| Situação do projeto | Sugestão |
|---|---|
| Trabalho em tela, sem identidade visual ligada | Criar ou referenciar a [identidade visual](identidade-visual.md) |
| Código sem `docs/arquitetura/README.md` | Frente para documentar a arquitetura |
| Código sem `ci.comandoDeSeguranca` | Frente para preparar a verificação de segurança |
| Pessoa nova no time | Pacote de onboarding |

A sugestão não interrompe o trabalho. A resposta do desenvolvedor é registrada no ticket.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Processo único não serve a todo tamanho | [Böckeler, 2025](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html) | Uma ferramenta de spec transformou um defeito pequeno em 4 histórias e 16 critérios de aceite. A autora recomenda fluxos diferentes por tamanho | Relato de uma pessoa, com três ferramentas |
| Quem usa spec escolhe pelo tamanho | [Agarwal et al., 2026](https://arxiv.org/abs/2608.25202) | A maioria dispensa a spec em tarefa pequena, defeito e script avulso. Ela é usada principalmente em funcionalidade nova | 21 entrevistas, discussões no Reddit e 266 repositórios. Mede o que as pessoas fazem, e não o resultado |
| Complexidade só quando ajuda | [Anthropic, agentes eficazes](https://www.anthropic.com/engineering/building-effective-agents) | Começar pela solução mais simples | Recomendação do fabricante sobre a construção de agentes. Consulta de 15/12/2026 |

Pelo mesmo estudo de Agarwal et al., cada participante tinha o próprio critério de escolha, e nenhum descreveu uma regra do time. No método, as três perguntas são iguais para todos os agentes do projeto.

As perguntas e as quatro trilhas são decisão do autor do harness. Não foi encontrado estudo que compare o resultado delas.

## Limites

- **A escolha não é conferida por comando.** Nenhuma trava recusa a trilha errada. O desenvolvedor a corrige ao ler o aviso.
- **A regra da trilha mais leve tem custo.** Uma mudança de contrato pode ser descoberta tarde, com código já escrito.
- **Mudança pequena também altera contrato.** Trocar o nome de um campo da API cabe num commit, mas a segunda pergunta leva à spec. Nesse caso, uma spec curta basta.
- **A trilha Um commit não tem revisor do código.** Em código que trata dinheiro, dado pessoal ou acesso, convém ao desenvolvedor pedir a revisão.
- **O harness não mede o custo por trilha.** O time não tem número para ajustar a escolha.

## Conferência

O passo 1 confere a instalação. O passo 2 confere a leitura do agente, sem mudar arquivos.

1. Confira que as perguntas estão no documento do método do projeto. A resposta esperada é a linha do título:

   ```
   $ grep -n "^## Escolha da trilha" docs/agents/metodo.md
   ```

2. Numa sessão nova do agente, faça o pedido abaixo, com um ticket real do projeto no lugar do exemplo:

   > Leia o AGENTS.md e me diga que trilha usaria para corrigir o arredondamento do frete. Pode ler arquivos, mas não mude nada.

   A resposta esperada tem o nome da trilha e o motivo. No exemplo, a trilha é Um commit. Se o agente não cita uma das quatro trilhas, rode `tools/ah doctor` e confira os itens do método.
