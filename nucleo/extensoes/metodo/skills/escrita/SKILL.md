---
name: escrita
description: Use para escrever ou revisar texto em português do projeto (documentação, spec, plano, relatório, ADR, glossário, ticket, artigo de wiki, skill) com as regras de escrita aprovadas, ou quando pedirem para conferir a forma de um texto.
metadata:
  version: 1.0.1
---

# Escrita

Resultado esperado: o texto cumpre as regras de `referencia/regras.md`. Na lista de revisão da regra 8, a resposta é "sim" em todos os itens que se aplicam. O leitor entende o texto sem esforço maior que o conteúdo entregue.

Ao carregar a skill, leia `referencia/regras.md` inteiro. Os pares de antes e depois estão em `referencia/exemplos.md`. As fontes de cada regra estão em `referencia/fontes.md`.

## Situações de uso

- Texto novo ou mudado do projeto, escrito em qualquer etapa do método: documentação, spec, plano, relatório, ADR, glossário, ticket, artigo de wiki.
- Texto escrito sob skill de terceiros: o conteúdo segue a skill de terceiros, e a forma do texto segue estas regras.
- Texto lido por agente (skill, `AGENTS.md`, instrução de sessão): carregue também `writing-for-agents`. A estrutura do texto vem dela, e a frase segue estas regras.
- Texto em outra língua: valem só as regras 1, 3, 6 e 8, que independem da língua.

## Modo escrever

1. Planeje: responda às oito perguntas da regra 1, uma linha para cada pergunta.
2. Escreva com as regras 2 a 7 e 9. Em procedimento, use o imperativo. Em descrição, escreva sem tratamento direto ao leitor.
3. Confira o texto com o teste de custo de leitura e com a lista de revisão da regra 8.
4. Reescreva cada trecho que falhou na conferência e confira de novo.

## Modo revisar

1. Leia o texto inteiro antes do primeiro achado.
2. Registre cada achado com o trecho, o número da regra e a proposta de troca:

   | Trecho | Regra | Proposta |
   |---|---|---|
   | "A tabela mostra as etapas." | 2.2 | "As etapas estão na tabela." |

3. Em texto de outra pessoa, entregue os achados e espere a aprovação dela antes da troca. Em texto escrito na mesma tarefa pelo próprio agente, faça a troca direto.
4. Feche a revisão com a lista de revisão da regra 8.

As regras são conferidas na leitura. O método não tem conferidor mecânico de escrita.

## Aplicação das regras

Estas são notas de leitura das regras, feitas a partir do ensaio de 07/12/2026 (`evals/ensaio-2026-12-07.md`). Nenhuma regra nova está nesta seção.

- **Regra 1.** As respostas das oito perguntas ficam fora do texto: na conversa, no ticket ou no plano.
- **Regra 2.5.** Componente, módulo e função contam como programa. Arquivo de dados não opera: para ele vale a regra 2.2 ("estar em", "ficar em"). Exemplos de verbo de operação: gravar, guardar, ler, calcular, responder, lançar erro e chamar.
- **Regras 2.6 e 2.7 em texto misto.** O imperativo fica só nos passos. O resto do texto é descrição.
- **Regra 4, tamanho da frase.** A meta é 20 palavras, e o limite é 25. A frase de 21 a 25 palavras fica quando a divisão piora a leitura. A frase com mais de 25 palavras que leva uma enumeração fica inteira, como está na regra 4. A contagem vale fora de tabela e de bloco de código. Em célula de tabela, o rótulo pode ficar em estilo telegráfico. A frase da célula segue a regra 4, salvo a contagem de palavras.
- **Regra 4, tempo verbal.** Na spec, o comportamento proposto é descrito no presente. A situação ("proposta") fica no cabeçalho.
- **Regra 5.** Termo de uso corrente na área (HTTP, JSON, API) fica sem definição quando o leitor da regra 1 o conhece. O ponteiro para o glossário vale como definição.
- **Regra 8.** Em documento de referência, o item "O leitor sabe o que fazer depois da leitura?" vale como "O leitor acha a informação que procura?".

## Erros comuns

Os erros abaixo apareceram no ensaio de 04/12/2026 (`evals/ensaio-2026-12-04.md`) ou são os mais frequentes em texto gerado.

| Erro | Regra | Conserto |
|---|---|---|
| Objeto como sujeito de verbo de ação humana: "cada recusa informa o motivo" | 2.1 | "O motivo está em cada recusa." |
| Frase sem sujeito depois do ponto: "Mas não recusa a gravação." | 4 | "Mas o gancho não recusa a gravação." |
| Fato do original perdido na simplificação | 8 | Compare a lista de fatos do original com a do texto novo. |
| Ponto e vírgula entre duas orações | 4 | Duas frases, ligadas por conectivo. |
| Sinônimo para variar o termo | 5 | O mesmo termo do começo ao fim. |
| "Você" em descrição | 2.7 | Frase sem tratamento direto. |
| Frase de fecho que repete o parágrafo | 7 | Corte da frase. |
