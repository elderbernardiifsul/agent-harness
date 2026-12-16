# Spec

Spec é o documento com o desenho aprovado de uma mudança: a intenção, os objetivos, as restrições e a abordagem escolhida. O agente a escreve com a skill `brainstorming`, a partir das decisões já registradas. A etapa existe na trilha Spec e plano, usada quando a mudança altera contrato, dado ou fronteira.

Depois da etapa:

- a spec está em `docs/superpowers/specs/`, commitada no ramo da frente;
- as abordagens consideradas estão nela, com o motivo da escolha;
- o desenvolvedor aprovou o documento, e o plano pode ser escrito.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Abordagem | Uma forma de construir a mudança, com o que ela ganha e o que ela perde |
| Objetivo excluído | Um resultado que a mudança não busca, escrito para evitar trabalho a mais |
| Conferência do construtor | A leitura da spec por um subagente que não viu a conversa |

Versão conferida: 0.7.2.

## Desafio tratado

Quando a mudança altera um contrato, várias partes do sistema dependem da mesma escolha. O agente que começa pelo código decide o contrato no primeiro arquivo e repete a escolha nos seguintes. O desenvolvedor recebe a decisão pronta, espalhada em muitos arquivos.

| Problema | Resposta da etapa |
|---|---|
| Decisão de desenho espalhada no código | Um documento, lido antes do código |
| Uma solução só, sem comparação | De duas a três abordagens, com a recomendação do agente |
| Suposição do agente apresentada como pedido | Na spec, a escolha do agente aparece como dele |
| Trabalho além do pedido | Objetivos excluídos por escrito |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Decisões, vocabulário e registro de decisão de arquitetura (ADR) |
| Entrada | Decisões no ticket, glossário do projeto, ADRs, relatórios de pesquisa e o código |
| Quem age | O agente propõe e escreve. O desenvolvedor escolhe a abordagem e aprova |
| Saída | Um arquivo em `docs/superpowers/specs/`, com commit |
| Etapa seguinte | Plano, na mesma frente |

## Funcionamento

### Sequência da etapa

```mermaid
flowchart LR
    R[Leitura do projeto<br/>e das decisões] --> Q[Perguntas em aberto]
    Q --> A[Abordagens e<br/>recomendação]
    A -->|o desenvolvedor escolhe| E[Escrita da spec]
    E --> C[Conferência do<br/>construtor]
    C --> P{Aprovação do<br/>desenvolvedor}
    P -->|ajuste| E
    P -->|aprovada| L[Plano]
```

1. **Leitura.** O agente lê o código ligado ao pedido e os registros da etapa anterior. Ele não pergunta o que já está respondido ali.
2. **Perguntas.** O agente pergunta, uma por vez, só o que muda o resultado e continua em aberto.
3. **Abordagens.** O agente apresenta duas ou três formas de construir, com a recomendação e o motivo. O desenvolvedor escolhe uma.
4. **Escrita.** O agente escreve a spec e faz o commit no ramo da frente.
5. **Conferência do construtor.** Um subagente lê só a spec e devolve as perguntas que ainda faria para planejar o trabalho. O agente responde às simples e leva ao desenvolvedor as que mudam o resultado.
6. **Aprovação.** O desenvolvedor lê o documento e o aprova. Nenhum código do produto é escrito antes disso.

Numa mudança pequena de contrato, a spec tem poucas linhas, e o passo 5 é dispensado.

### Exemplo do pagamento parcelado

As decisões do ticket 20 já estão registradas. O agente pergunta só o que falta e apresenta as abordagens:

| Abordagem | Ganho | Perda |
|---|---|---|
| Gravar as parcelas no pedido (recomendada) | O valor da compra não muda depois | Um campo novo no dado do pedido |
| Calcular as parcelas na consulta | Sem mudança no dado | O valor muda quando a taxa muda |
| Deixar o parcelamento para o meio de pagamento | Menos código na loja | A cliente só vê as parcelas no fim da compra |

Ana escolhe a primeira. A escolha é difícil de reverter, e por isso o agente também grava um ADR. O arquivo `docs/superpowers/specs/2026-12-16-parcelado-design.md` tem esta organização, com texto resumido:

```
# Pagamento parcelado

## Intenção
A cliente divide a compra sem sair da loja.

## Objetivos
- De 2 a 12 parcelas. A loja paga os juros até 3.

## Objetivos excluídos
- Parcelar pedido já pago.

## Restrições
- Pedido antigo, sem parcelas, continua legível.

## Abordagens
(a tabela acima, com a escolha de Ana e o motivo)

## Decisões do desenvolvedor
(as respostas do ticket 20)

## Escolhas deixadas para a construção
- Nome interno dos campos.
```

O título das seções é livre. O conteúdo é que precisa estar presente.

### Spec depois da entrega

Na spec está só a mudança. Depois da entrega, a organização atual do sistema fica em `docs/arquitetura/README.md`, que é atualizado na mesma frente. A spec fica no repositório como registro do que foi decidido naquela data.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A spec ajuda a esclarecer a intenção, com custo | [Agarwal et al., 2026](https://arxiv.org/abs/2608.25202) | A maioria dos entrevistados relatou trabalho mais confiável do agente, sem conseguir separar esse ganho da melhora dos modelos. O custo passa para o planejamento. Uma equipe mediu de duas a três vezes mais tokens, a unidade de texto cobrada pelo modelo | Percepção de 21 entrevistados e de participantes do Reddit |
| Detalhe de implementação envelhece | O mesmo estudo | O detalhe pode ajudar o agente, mas deixa a spec mais sujeita a ficar desatualizada | O mesmo alcance |
| Não há redução de defeitos demonstrada | [Hill, 2026](https://doi.org/10.4230/LIPIcs.ESEM.2026.84) | Em 88.052 PRs de 119 repositórios, não houve diferença detectável de defeitos entre PRs com e sem spec, depois do ajuste por risco | O estudo mede quase sempre a referência a uma issue, e não uma spec escrita antes do código |
| Documento demais cansa quem revisa | [Böckeler, 2025](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html) | Os arquivos gerados por uma ferramenta eram repetitivos, e o agente ainda deixou de seguir parte das instruções | Relato de uma pessoa, com três ferramentas |
| Corrigir tarde nem sempre custa mais | [Menzies et al., 2016](https://arxiv.org/abs/1609.04886) | Em 171 projetos, resolver um problema em fase posterior não custou mais de forma consistente | Todos os projetos usavam o mesmo processo, o Team Software Process (TSP), e foram medidos antes da entrega |

As duas fontes com medida não sustentam a spec como regra geral. Por isso, o método a pede só quando a mudança altera contrato, dado ou fronteira. Esse recorte é decisão do autor do harness e não foi testado em estudo.

## Limites

- **A spec não garante o código.** O agente pode se afastar dela durante a execução. O plano, os testes e a revisão conferem o resultado.
- **A aprovação depende de leitura.** Uma spec aprovada sem leitura só formaliza as suposições do agente.
- **O harness não confere a aprovação.** Nenhuma trava recusa o plano ou o código sem spec aprovada. A regra está na skill.
- **A spec envelhece.** Depois da entrega, ela não acompanha o código. Quem procura o comportamento atual lê a arquitetura, a referência ou o próprio código.
- **A conferência do construtor tem alcance limitado.** O subagente aponta o que falta no texto. Ele não avalia se a decisão é boa.
- **Um pedido grande pode conter mais de uma spec.** Partes independentes pedem specs separadas, ou a skill `to-tickets`.

## Conferência

Rode os passos na pasta da frente, depois do commit da spec. Os exemplos usam a frente do parcelamento.

1. Confira que a spec está commitada no ramo da frente. Se o projeto usa `dev`, troque `develop` nos comandos:

   ```
   $ git log --oneline develop..HEAD -- docs/superpowers/specs/
   ```

   A resposta esperada é o commit da spec. A resposta vazia indica que o arquivo não foi commitado.

2. Abra o arquivo e confira quatro pontos:

   - há mais de uma abordagem, ou o motivo de existir uma só;
   - os objetivos excluídos estão escritos;
   - as decisões do ticket aparecem sem alteração;
   - as escolhas feitas pelo agente estão identificadas.

3. Confira que nenhum código do produto entrou antes da aprovação. A resposta esperada lista só documentos:

   ```
   $ git diff --name-only develop...HEAD
   ```
