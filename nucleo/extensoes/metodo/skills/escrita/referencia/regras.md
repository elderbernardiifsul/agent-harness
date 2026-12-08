# Regras de escrita

As regras valem para o texto do projeto escrito por pessoa ou por agente. O autor do harness aprovou as regras em 07/12/2026. A origem de cada regra está no fim da seção dela: palavras do autor com a data, ou a fonte. O uso de cada fonte está em `fontes.md`.

## Origem e alcance

### Palavras do autor

Em 04/12/2026, o autor fixou as regras com estas palavras, com a grafia normalizada:

> Utilize uma linguagem própria para a forma como o português brasileiro se comunica, então evite voz ativa em objetos, como por exemplo "o que o Harness fala", "o que a nota traz", "o que o documento traz". Evite isso e prefira, por exemplo, "x é explicado pelo Harness", "o dado está na nota", "o assunto é explicado no documento"; uma voz passiva para os objetos, para que não soe nada como um slop de IA; títulos objetivos, descritivos e sumarizáveis. Texto que não demande esforço cognitivo para interpretar maior do que o conteúdo que entrega. Seja profissional. Se precisar, pode se apoiar na ASD-STE100 para domar a escrita dos seus agentes, usando-a até 80%.

Decisões do autor em 04/12/2026:

1. **Voz.** A voz ativa vale para pessoa e para agente. A voz passiva e a forma "estar em" valem para objeto.
2. **Comando como sujeito.** Comando e programa podem ser sujeito de verbo de operação: "o `ah.mjs init` copia o núcleo", "o gancho recusa o comando".
3. **Gênero.** O sujeito masculino ou feminino é usado conforme o costume da escrita. O masculino plural vale como forma genérica, inclusive "todos". O desdobramento ("as servidoras e os servidores") e a troca por forma coletiva não são exigidos.

Decisões do autor em 07/12/2026:

1. **Tratamento do leitor.** Procedimento fica no imperativo. Descrição fica sem tratamento direto ao leitor. "Você" fica fora do texto novo ou mudado.
2. **Idioma.** A skill `escrita` é instalada em todo projeto, e as regras valem para texto em português.
3. **Alcance.** As regras valem para texto novo e também para os textos já escritos. A revisão dos textos já escritos é feita numa frente própria.

### Idioma

Em texto de outra língua, valem só as regras que independem do idioma: planejamento (regra 1), títulos (regra 3), organização visual (regra 6) e revisão (regra 8). As demais regras dependem do português.

## 1. Planejamento do documento

Antes da escrita, oito perguntas são respondidas em uma linha cada uma.

Sobre o leitor:

1. Quem lê o documento?
2. O que o leitor já sabe sobre o assunto?
3. O que o leitor precisa saber?
4. Que dúvidas o leitor tem?

Sobre o documento:

5. Por que o documento é escrito?
6. Que resultado é esperado da leitura?
7. Que assuntos entram no documento?
8. Em que ordem os assuntos ficam?

Regras que decorrem das respostas:

- A informação mais importante vem primeiro, no documento e em cada seção.
- A ideia principal de cada seção é escrita. A ideia secundária entra quando ajuda a entender a principal. O resto é cortado.
- Depois da leitura, o leitor sabe o que fazer.

Origem: Unicamp, páginas "Planeje" e "Objetividade". Informação mais importante primeiro: Lei nº 15.263/2025, art. 5º, X.

## 2. Sujeito e voz

Quando quem age é pessoa ou agente, a frase fica na ordem direta e na voz ativa. Exemplos: "o agente abre a frente", "o desenvolvedor decide a publicação". Documento, nota, tabela e seção não agem.

| Nº | Regra | Evitar | Preferir |
|---|---|---|---|
| 2.1 | Verbo de ação humana (falar, dizer, trazer, mostrar, ensinar, explicar, querer, decidir) tem pessoa ou agente como sujeito. | "O documento traz os limites." | "Os limites estão no documento." |
| 2.2 | Para localizar uma informação, usa-se "estar em", "ficar em" ou "constar em". Esta é a primeira opção para objeto, porque mantém a ordem direta. | "A tabela mostra as etapas." | "As etapas estão na tabela." |
| 2.3 | A voz passiva é a segunda opção para objeto. | "A nota explica o motivo." | "O motivo é explicado na nota." |
| 2.4 | Quem age é nomeado quando o leitor precisa saber. Com pessoa como agente, a frase volta à voz ativa. | "A publicação é decidida pelo desenvolvedor." | "O desenvolvedor decide a publicação." |
| 2.5 | Comando e programa podem ser sujeito de verbo de operação. | "O `ah.mjs init` explica o erro." | "O `ah.mjs init` copia o núcleo." |
| 2.6 | Em procedimento, a instrução é dirigida a quem executa, no imperativo. | "O `tools/ah doctor` deve ser rodado." | "Rode `tools/ah doctor`." |
| 2.7 | Em descrição, o leitor fica sem tratamento direto. "Você" fica fora do texto novo ou mudado. | "Você encontra os limites no fim." | "Os limites estão no fim do documento." |

Origem: palavras do autor e decisões 1 e 2 de 04/12/2026 (regras 2.1, 2.2, 2.3 e 2.5). Ordem direta e voz ativa para pessoa: Unicamp, "Escreva", e Lei nº 15.263/2025, art. 5º, I e XII (regra 2.4). Imperativo e tratamento do leitor: decisão do autor de 07/12/2026 (regras 2.6 e 2.7).

## 3. Títulos

- O título nomeia o objeto da seção: o termo, o recurso, o documento ou a ação.
- Formas aceitas: sintagma nominal ("Critério de pronto e verificação") e infinitivo com objeto ("Abrir uma frente").
- Teste do sumário: lidos em sequência, sem o corpo, os títulos bastam como resumo do documento.
- Títulos do mesmo nível têm a mesma forma.
- Não entram em título: metáfora, slogan, pergunta retórica, expressão idiomática e palavra que depende do texto vizinho ("isso", "aqui").

Origem: palavras do autor de 04/12/2026 ("títulos objetivos, descritivos e sumarizáveis").

## 4. Frase e parágrafo

- Frase com até 20 palavras. Frase com mais de 25 palavras é dividida, salvo quando leva uma enumeração.
- Ordem direta: quem age, ação e complemento.
- Uma instrução por frase.
- Oração intercalada longa vira frase própria.
- Frase curta não dispensa o conectivo. A relação entre duas frases é escrita com "porque", "por isso", "mas" ou "depois".
- Um assunto por parágrafo. Parágrafo com até 6 frases.
- Frase completa, com sujeito, verbo e artigo. Estilo telegráfico não é aceito fora de lista, rótulo e legenda.
- Tempos simples: presente, pretérito perfeito e futuro. O tempo verbal é o mesmo no documento inteiro. Locução verbal empilhada ("vai estar sendo feito") não é aceita.
- Ponto e vírgula fica restrito à separação de itens de lista.

Origem: ASD-STE100 (uma instrução por frase, limite de palavras, parágrafo de até 6 frases, frase sem elipse, tempos simples, ponto e vírgula). Unicamp, "Escreva" e "Os três cês" (frase curta, ordem direta, conectivo, tempo verbal uniforme). Lei nº 15.263/2025, art. 5º, I, II, III e XIII. O limite de 20 palavras foi confirmado na medida de 04/12/2026, descrita em `fontes.md`.

## 5. Vocabulário

- Um termo para cada coisa, com o mesmo sentido no documento inteiro. O termo do glossário do projeto prevalece. A repetição do termo é preferida à troca por sinônimo.
- Termo técnico é definido na primeira ocorrência.
- Sigla vem depois do nome completo na primeira ocorrência: "registro de decisão de arquitetura (ADR)".
- Palavra em português quando existe equivalente corrente: "implantação", "ramo", "passagem de bastão". Nome de comando, de ferramenta e de skill não é traduzido. Termo estrangeiro de uso corrente na área é mantido ("commit", "merge", "pull request").
- Palavra comum no lugar da rebuscada: "citado", e não "supracitado"; "porque", e não "devido ao fato de que"; "geralmente", e não "via de regra".
- Palavra precisa: o número, o nome ou o prazo, e não "alguns", "diversos" ou "em breve".
- Verbo no lugar de substantivo derivado de verbo: "analisar o registro", e não "realizar a análise do registro".
- Cadeia nominal com até três substantivos ligados por preposição.
- Adjetivo de propaganda não é aceito ("robusto", "poderoso", "fluido", "inovador"). No lugar dele, vai a medida ou o fato.
- A modalidade do original é preservada: "pode ter falhado" não vira "falhou". Atenuadores não se acumulam na mesma frase.
- Decalque do inglês não é aceito: "no fim do dia", "endereçar um problema", "acionável", "jornada" por percurso.
- Termo pejorativo ou discriminatório não é aceito. Exemplos: "lista de bloqueio", e não "lista negra"; "pessoa com deficiência", e não "deficiente".
- O gênero segue o costume da escrita em português: "o desenvolvedor", "a autora". O masculino plural vale como forma genérica: "todos", "os leitores", "os desenvolvedores". Formas novas de flexão de gênero não são usadas.

Origem: ASD-STE100 (um termo e um sentido, verbo no lugar de nominalização, cadeia nominal, modalidade). Unicamp, "Escreva", "Verbosidade", "Siglas", "Os três cês" e "Exemplos de termos não ofensivos". Lei nº 15.263/2025, art. 5º, IV a VIII, XI, XIV, XV e XVI. Gênero: decisão 3 do autor, de 04/12/2026. Decalque: palavras do autor de 04/12/2026 ("linguagem própria para a forma como o português brasileiro se comunica").

## 6. Organização visual

- Sequência de 3 ou mais passos ou condições vai em lista vertical.
- Informação comparável vai em tabela.
- Fluxo, ciclo e relação entre partes vão em diagrama.
- Hierarquia de títulos uniforme: o mesmo nível tem o mesmo estilo.

Origem: ASD-STE100 (lista vertical para sequência). Unicamp, "Escreva". Lei nº 15.263/2025, art. 5º, IX.

## 7. Padrões recusados

- Frase de efeito ou aforismo.
- Contraste fabricado ("não é X, é Y").
- Anúncio do que vai ser dito ("é importante destacar").
- Tríade automática de adjetivos.
- Pergunta retórica.
- Metáfora no lugar do termo definido.
- Frase de fecho que repete o parágrafo.
- Chavão e fórmula de abertura ou de encerramento ("vimos por meio desta", "sem mais para o momento").

Origem: palavras do autor de 04/12/2026 ("para que não soe nada como um slop de IA" e "Seja profissional"). Chavão e fórmula: Unicamp, "Chavões".

## 8. Revisão e teste de leitura

Teste de custo de leitura: cada frase entrega um fato, uma instrução ou um motivo. A frase é reescrita ou cortada em dois casos:

- o leitor precisa decifrar uma imagem ou completar uma elipse para entendê-la;
- nada novo é entregue por ela.

Lista de revisão, com resposta "sim" em todos os itens que se aplicam:

- [ ] O objetivo do documento está escrito e é cumprido?
- [ ] Todas as informações de que o leitor precisa estão no texto?
- [ ] O leitor sabe o que fazer depois da leitura?
- [ ] A ordem das informações facilita a compreensão?
- [ ] Títulos e subtítulos organizam o documento?
- [ ] Listas, tabelas e diagramas foram usados onde cabem?
- [ ] As frases são curtas e estão na ordem direta?
- [ ] Siglas e termos técnicos estão explicados?
- [ ] Os verbos indicam a ação?
- [ ] Ortografia, gramática e pontuação estão corretas?

Teste com leitor:

- Documento para pessoa: duas pessoas do público leem o texto, uma por vez. Uma conhece o assunto, e a outra não. Depois da leitura, cada uma responde a perguntas sobre o conteúdo.
- Texto para agente: um agente sem contexto segue o texto num projeto descartável. O que faltou fica registrado.

Origem do teste de custo de leitura: palavras do autor de 04/12/2026 ("Texto que não demande esforço cognitivo para interpretar maior do que o conteúdo que entrega"). Origem da lista e do teste com leitor: Unicamp, "Leia e revise" e "Avalie", e Lei nº 15.263/2025, art. 5º, XVIII.

## 9. Convenções de grafia

- Sigla com até três letras em maiúsculas (ADR, PR). Sigla lida como palavra só com a inicial maiúscula (Unicamp, Anvisa). Plural com "s" minúsculo, sem apóstrofo (PRs, ADRs).
- Unidade de medida com espaço depois do número, sem ponto e sem "s" de plural: 10 cm, 50 kg.
- Hora com "h" e "min", sem espaço: 8h45min, 14h.
- Data em texto corrido: 4 de dezembro de 2026 ou 04/12/2026. Data em nome de arquivo e em registro: 2026-12-04.

Origem: Unicamp, páginas sobre a grafia de siglas, de unidades e de horas. Forma da data: uso do harness, aprovado pelo autor em 07/12/2026, no lugar do ponto da ABNT NBR 5892:2019.
