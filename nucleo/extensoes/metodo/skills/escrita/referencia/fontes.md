# Fontes das regras

As regras de `regras.md` vêm das palavras do autor e de três fontes. As fontes são a norma ASD-STE100, o site de linguagem simples da Unicamp e a Lei nº 15.263/2025. O que foi adotado, adaptado ou recusado de cada fonte está registrado nas tabelas. As fontes foram lidas em 04/12/2026, e o autor aprovou as regras em 07/12/2026.

## ASD-STE100

A ASD-STE100 (Simplified Technical English) é uma norma de linguagem controlada da indústria aeroespacial, escrita para o inglês. As categorias de regra da Issue 9 da norma, de janeiro de 2025, estão resumidas na [skill de referência](https://github.com/danyuchn/asd-ste100-skill). A skill tem licença MIT e foi consultada na versão 0.4.1, em 04/12/2026. O dicionário da norma não é reproduzido pela skill, porque a redistribuição depende de autorização da ASD.

Nas palavras do autor, a norma serve de apoio "até 80%". As regras do inglês sem equivalente em português ficaram de fora.

| Regra da STE100 | Uso nas regras |
|---|---|
| Uma instrução por frase | Adotada (regra 4) |
| Limite de palavras por frase (20 em instrução, 25 em descrição) | Adotada como 20 e 25, sem distinção entre instrução e descrição |
| Um assunto por parágrafo, até 6 frases | Adotada |
| Lista vertical para sequência | Adotada |
| Proibição de elipse | Adotada |
| Tempos verbais simples | Adaptada aos tempos do português |
| Um termo, um sentido | Adotada, com o glossário do projeto no lugar do dicionário da norma |
| Verbo no lugar de nominalização | Adotada |
| Cadeia nominal de até 3 palavras | Adaptada: três substantivos ligados por preposição |
| Proibição do ponto e vírgula | Adaptada: permitido entre itens de lista |
| Preservação da modalidade | Adotada |
| Voz ativa obrigatória | Adotada para pessoa e agente. Não adotada para objeto: prevalece a decisão 1 do autor |
| Proibição de verbo frasal (*phrasal verb*) | Não se aplica ao português. A regra equivalente é a do decalque |
| Dicionário de palavras aprovadas e uma classe gramatical por palavra | Não adotada: não existe dicionário equivalente em português |
| Linter `ste-lint.py` | Não aproveitado: as regras dele são do inglês |

## Linguagem simples: Unicamp e Lei nº 15.263/2025

Fontes lidas em 04/12/2026:

- Site [Linguagem Simples da Unicamp](https://linguagemsimples.unicamp.br/): as 60 páginas, pela interface pública do site.
- Guia de Linguagem Simples da Unicamp, versão em texto, citado na página "Estude".
- [Lei nº 15.263, de 14/11/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15263.htm), art. 5º, com 18 técnicas de linguagem simples.

O site foi escrito para a comunicação administrativa da universidade com o público geral. Texto técnico e texto lido por agente não são tratados nele. A Lei nº 15.263 obriga a administração pública na comunicação com o cidadão. Para o projeto, ela é referência, e não obrigação.

| Diretriz | Fonte | Uso nas regras |
|---|---|---|
| Planejar antes de escrever: perguntas sobre o público e sobre o documento | Unicamp, "Planeje" | Adotada (regra 1) |
| Ideia principal, ideia secundária e corte da terciária | Unicamp, "Objetividade" | Adotada (regra 1) |
| Informação mais importante primeiro | Lei, art. 5º, X | Adotada (regra 1) |
| Frase curta: evitar mais de 20 palavras, como recomendação | Unicamp, "Escreva"; Lei, II | Adotada, com 25 como limite (regra 4) |
| Frase em ordem direta | Unicamp, "Escreva"; Lei, I | Adotada (regras 2 e 4) |
| Voz ativa de preferência; passiva com agente como exemplo a evitar ("O curso será oferecido pela Educorp") | Unicamp, "Escreva"; Lei, XII | Adotada para pessoa e agente (regra 2.4). Para objeto, vale a decisão 1 do autor, com "estar em" como primeira opção |
| Evitar frase intercalada | Lei, XIII | Adotada (regra 4) |
| Uma ideia por parágrafo | Lei, III | Adotada (regra 4) |
| Conectivo para ligar frases e parágrafos | Unicamp, "Os três cês" | Adotada (regra 4) |
| Uniformidade do tempo verbal | Unicamp, "Os três cês" | Adotada (regra 4) |
| Verbo no lugar de substantivo | Unicamp, "Escreva"; Lei, XIV | Adotada (regra 5) |
| Palavra comum; sem jargão, palavra difícil e rebuscamento | Unicamp, "Escreva" e "Verbosidade"; Lei, IV e XV | Adotada (regra 5) |
| Palavra precisa | Lei, XVI | Adotada (regra 5) |
| Nome completo antes da sigla | Unicamp, "Siglas"; Lei, VIII | Adotada (regra 5) |
| Palavra estrangeira só de uso corrente | Unicamp, "Os três cês"; Lei, VI | Adaptada: nome de comando e termo corrente da área são mantidos (regra 5) |
| Termo técnico explicado no texto | Unicamp, "Escreva"; Lei, V | Adotada (regra 5) |
| Sinônimo para evitar repetição de palavra | Unicamp, "Os três cês" | Não adotada: contraria a regra de um termo para cada coisa. Em texto técnico, o sinônimo sugere outra coisa |
| Termo pejorativo ou discriminatório | Unicamp, "Exemplos de termos não ofensivos"; Lei, VII | Adotada (regra 5) |
| Linguagem não sexista: forma coletiva ou desdobramento, com o feminino primeiro | Unicamp, "Exemplos práticos de linguagem não-sexista" | Não adotada, por decisão do autor (decisão 3 de 04/12/2026). Vale o costume da escrita |
| Sem formas novas de flexão de gênero | Lei, XI | Adotada (regra 5) |
| Listas, tabelas, diagramas, títulos e subtítulos | Unicamp, "Escreva"; Lei, IX | Adotada (regra 6) |
| Chavões de abertura e de fecho | Unicamp, "Chavões" | Adotada em parte (regra 7). As fórmulas são de correspondência oficial e raras em texto técnico |
| Lista de perguntas de revisão e de avaliação | Unicamp, "Leia e revise" e "Avalie" | Adaptada para dez perguntas (regra 8) |
| Teste com o público: uma pessoa por vez, uma que conhece o assunto e outra que não | Unicamp, "Avalie"; Lei, XVIII | Adotada, com o equivalente para texto lido por agente (regra 8) |
| Grafia de siglas, de unidades e de horas | Unicamp, páginas de mesmo nome | Adotada (regra 9) |
| Data numérica com ponto (04.12.2026), pela ABNT NBR 5892:2019 | Unicamp, "Local e data do documento" | Não adotada: o harness usa barra no texto e a forma 2026-12-04 em nomes de arquivo |
| Tom amigável, com "você" nos exemplos | Unicamp, "Por quê?" e exemplos | Não adotada, por decisão do autor de 07/12/2026: procedimento no imperativo e descrição sem tratamento direto (regras 2.6 e 2.7) |
| Formatação em papel, formas de tratamento, endereçamento, fecho, modelos de atos e mensagens eletrônicas | Unicamp, menus "Redação Oficial", "Atos Administrativos" e "Atos Normativos" | Não se aplicam: tratam de correspondência oficial |

## Medida do limite de palavras por frase

A medida foi feita em 04/12/2026 sobre textos do harness, em frases de prosa e de item de lista. Tabelas e blocos de código ficaram fora.

| Documento | Frases | Mediana | 90% das frases têm até | Acima de 20 | Acima de 25 |
|---|---|---|---|---|---|
| Primeira versão das regras | 108 | 10 | 20 palavras | 8% | 3% |
| Proposta da documentação de apoio do método | 177 | 11 | 19 palavras | 6% | 1% |
| Documento do método, revisto | 146 | 11 | 23 palavras | 14% | 7% |
| Guia de estudo do harness | 73 | 14 | 25 palavras | 21% | 8% |
| Guia "Como começar" | 73 | 14 | 30 palavras | 34% | 16% |
| README do harness | 188 | 14 | 31 palavras | 31% | 20% |

Nos dois primeiros textos, escritos sob as regras, mais de 90% das frases têm até 20 palavras. Por isso, a adaptação dos limites para 25 e 30 palavras, cogitada na primeira versão das regras, não se mostrou necessária. O valor de 20 palavras é o mesmo da recomendação da Unicamp e da STE100.

## Outras referências

| Fonte | Relação com as regras | Situação em 04/12/2026 |
|---|---|---|
| ASD-STE100, Issue 9 (janeiro de 2025), https://www.asd-ste100.org/ | Origem das regras de frase, parágrafo e vocabulário | Vista só em resultado de busca. A norma é gratuita, mediante pedido por formulário |
| ISO 24495-1:2023, *Plain language*, parte 1, e ABNT NBR ISO 24495-1:2024 | Critério de linguagem simples: o leitor encontra, entende e usa a informação | Vistas só em resultado de busca |
| Kobak et al. (*Science Advances*, 2025); Reinhart et al. (*PNAS*, 2025); Juzek e Ward (COLING 2025) | Marcas de vocabulário e de estrutura em texto de modelo de linguagem | Conferidas. Os três estudos tratam de texto em inglês |
