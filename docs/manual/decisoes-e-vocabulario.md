# Decisões, vocabulário e registro de decisão de arquitetura

Nesta etapa, o agente pergunta e o desenvolvedor decide o que o trabalho deve fazer. As decisões, os termos e os motivos são gravados antes da spec. A etapa vem logo depois da abertura da frente, na trilha Spec e plano. Ela também serve a outras trilhas, quando falta uma decisão.

Depois da etapa:

- cada pergunta com a resposta está num comentário do ticket;
- cada termo novo do negócio está no `GLOSSARY.md` do projeto;
- cada decisão que atende às três condições do registro de decisão de arquitetura (ADR) está em `docs/adr/`.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Rodada | Um grupo de perguntas que podem ser respondidas ao mesmo tempo |
| Resposta recomendada | A resposta que o agente propõe em cada pergunta, para o desenvolvedor aceitar ou trocar |
| Glossário do projeto | O arquivo `GLOSSARY.md`, com os termos do negócio. Não é o glossário deste manual |

Versão conferida: 0.7.2.

## Desafio tratado

Parte do que o agente precisa saber não está no código. É o caso da regra do negócio, da preferência do time e do motivo de uma escolha antiga. Sem perguntar, o agente preenche a falta com uma suposição, e o desenvolvedor só a percebe no resultado.

| Problema | Exemplo da loja | Registro que responde |
|---|---|---|
| Decisão tomada pelo agente em silêncio | Juros aplicados a partir da segunda parcela | Comentário no ticket |
| Mesmo nome com dois sentidos | "Parcela" como valor mensal e como quantidade de meses | Glossário do projeto |
| Motivo esquecido | A sessão seguinte troca a tabela de parcelas por um cálculo, porque parece mais simples | ADR |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Abertura da frente, na trilha Spec e plano |
| Entrada | O ticket, o código, o glossário do projeto e os ADRs que já existem |
| Quem age | O agente pergunta e grava. O desenvolvedor decide |
| Saída | Comentário no ticket e, quando for o caso, termos no `GLOSSARY.md` e um ADR |
| Etapa seguinte | Spec |

## Funcionamento

### Perguntas em rodadas

A skill `grilling` organiza as perguntas. O agente separa dois tipos de dúvida:

- **Fato.** A resposta está no código, na configuração ou na documentação. O agente a procura e não pergunta.
- **Decisão.** A resposta depende do desenvolvedor. O agente pergunta e recomenda uma resposta.

As perguntas que não dependem umas das outras vão na mesma rodada. A pergunta que depende de outra espera a rodada seguinte.

Ana diz ao agente: "Vamos desenhar o parcelamento do ticket 20." Na primeira rodada, com texto inventado:

```
Q1 - Quantidade de parcelas: qual é o máximo?
➡️ 12 parcelas, o limite do meio de pagamento atual.

Q2 - Juros: quem paga?
➡️ A loja até 6 parcelas, a cliente acima disso.
```

Ana responde: "Q1 sim. Q2, a loja paga até 3." Na segunda rodada, o agente pergunta a taxa, porque ela só existe acima de 3 parcelas. As rodadas terminam quando não resta decisão aberta e Ana confirma o entendimento.

### Registro no ticket

A skill `grilling` não grava nada. Antes da etapa seguinte, o agente publica as decisões no ticket da frente, cada pergunta com a resposta:

```
Decisões do parcelamento (16/12/2026, com Ana Souza)
1. Máximo de parcelas: 12.
2. Juros: a loja paga até 3 parcelas. Acima disso, a cliente paga.
3. Taxa: a do meio de pagamento, sem acréscimo.
```

Sem esse comentário, as respostas ficam só na conversa e se perdem com ela. Se o agente não o publicou, o desenvolvedor pede o registro antes de seguir.

### Glossário do projeto

A skill `domain-modeling` roda junto com as perguntas. O agente compara cada termo usado com o glossário e com o código, e aponta a diferença na hora. Definido o termo, ele grava a entrada:

```
**Parcela**:
Cada um dos pagamentos mensais em que o total do pedido é dividido.
_Avoid_: prestação, mês
```

A linha `_Avoid_` lista os sinônimos a evitar, e o nome dela é fixo no formato da skill. O agente usa o termo do glossário no código, nos testes e nos tickets. No glossário entram só termos do negócio. Termo geral de programação e detalhe de implementação ficam fora.

### Registro de decisão de arquitetura

O agente propõe um ADR só quando as três condições valem:

1. A decisão é difícil de reverter.
2. Ela surpreende quem não conhece o contexto.
3. Havia alternativas reais, e uma foi escolhida por um motivo.

No parcelamento, as duas primeiras perguntas não geram ADR, porque mudar um limite é simples. A forma de guardar as parcelas gera um. Ana a escolhe na etapa seguinte, quando compara as abordagens da [spec](spec.md), e o agente grava o ADR nesse momento:

```
# Parcelas gravadas no pedido

O valor de cada parcela é gravado no pedido no momento da compra, e não
recalculado a cada consulta. A taxa do meio de pagamento muda com o tempo, e o
valor mostrado à cliente precisa ser o da compra. O cálculo na consulta foi
considerado e recusado por esse motivo.
```

O arquivo é `docs/adr/0001-parcelas-gravadas-no-pedido.md`. Os números seguem em sequência. Uma decisão nova que substitui a antiga ganha outro ADR, e o antigo é marcado como substituído.

### Destino de cada registro

| Informação | Lugar | Quem lê depois |
|---|---|---|
| Resposta sobre este trabalho | Ticket | A sessão que escreve a spec |
| Significado de um termo | `GLOSSARY.md` | Toda sessão que mexe no assunto |
| Motivo de uma decisão duradoura | `docs/adr/` | Quem pensar em mudar a decisão |

O glossário e o ADR são arquivos. Eles são commitados no ramo da frente e chegam aos colegas com o merge.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A conversa com quem pede falha com frequência | [Méndez Fernández et al., 2017](https://arxiv.org/abs/1611.10288) | Falha de comunicação entre a equipe e o cliente é o segundo problema mais citado: 93 de 228 empresas (41%) | Questionário em 10 países, anterior aos agentes de código |
| O motivo se perde com o tempo | [Nygard, 2011](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions) | Sem conhecer o motivo, quem chega aceita a decisão às cegas ou a muda às cegas. A proposta é um texto curto por decisão | Relato de prática, sem medida de efeito |
| Um vocabulário comum entre time e negócio | [Fowler, 2006, sobre Evans](https://martinfowler.com/bliki/UbiquitousLanguage.html) | A linguagem comum precisa ser rigorosa, porque o software não lida bem com ambiguidade | Descrição de uma prática do projeto orientado a domínio |
| As perguntas do agente ajudam a esclarecer a intenção | [Agarwal et al., 2026](https://arxiv.org/abs/2608.25202) | Escrever a spec com o agente ajudou parte dos entrevistados a esclarecer o que queriam. Nenhum descreveu ferramenta que registre a alternativa recusada | Percepção de 21 entrevistados e de participantes do Reddit |

O ADR do método é mais curto que o de Nygard, que tem seções de contexto, decisão, estado e consequências. A skill pede de uma a três frases e deixa as outras seções como opcionais.

Não foi encontrado estudo que meça o efeito do ADR ou do glossário no trabalho de agentes.

## Limites

- **O registro depende do agente.** Nenhuma trava recusa a spec quando falta o comentário no ticket.
- **A resposta recomendada influencia.** O desenvolvedor com pressa aceita todas. Convém ler com atenção as que mudam dinheiro, dado pessoal ou contrato.
- **As perguntas cobram tempo.** Num trabalho sem decisão aberta, a etapa é dispensada.
- **O glossário não é conferido por comando.** O `tools/ah doctor` não compara os termos com o código.
- **Os nomes do formato estão em inglês.** É o caso do arquivo `GLOSSARY.md` e da linha `_Avoid_`. O conteúdo é escrito em português.
- **Duas frentes podem criar o mesmo número de ADR.** O número é escolhido pela leitura da pasta. O Git não acusa a repetição, porque os nomes dos arquivos são diferentes. Convém conferir a pasta depois do merge e trocar um dos números.

## Conferência

Os passos 2 e 3 só leem arquivos. O passo 1 usa o `gh` e só lê o ticket. Rode-os na pasta da frente, ou no checkout principal depois do merge.

1. Leia os comentários do ticket. Um deles deve ter cada pergunta com a resposta:

   ```
   $ gh issue view 20 --comments
   ```

2. Liste os termos do glossário do projeto. Cada linha da resposta é um termo:

   ```
   $ grep -n "^\*\*" GLOSSARY.md
   ```

3. Liste os ADRs. Abra o último e confira se o motivo está escrito:

   ```
   $ git ls-files docs/adr/
   ```

Num projeto novo, o `GLOSSARY.md` e a pasta `docs/adr/` não existem. Os dois são criados com o primeiro termo e com a primeira decisão.
