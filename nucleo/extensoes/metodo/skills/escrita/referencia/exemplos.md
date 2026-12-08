# Exemplos de antes e depois

Os pares estão agrupados pela regra de `regras.md`. A coluna "Antes" contém o texto recusado, e a coluna "Depois" contém a forma aceita. Os pares da regra 2 estão no texto das regras. Os demais pares foram tirados do ensaio de 04/12/2026 (`../evals/ensaio-2026-12-04.md`), sobre a abertura de uma frente na loja de exemplo.

## Regra 2: sujeito e voz

| Regra | Antes | Depois |
|---|---|---|
| 2.1 | "O documento traz os limites." | "Os limites estão no documento." |
| 2.2 | "A tabela mostra as etapas." | "As etapas estão na tabela." |
| 2.3 | "A nota explica o motivo." | "O motivo é explicado na nota." |
| 2.4 | "A publicação é decidida pelo desenvolvedor." | "O desenvolvedor decide a publicação." |
| 2.5 | "O `ah.mjs init` explica o erro." | "O `ah.mjs init` copia o núcleo." |
| 2.6 | "O `tools/ah doctor` deve ser rodado." | "Rode `tools/ah doctor`." |
| 2.7 | "Você encontra os limites no fim." | "Os limites estão no fim do documento." |
| 2.1 | "Cada recusa informa o motivo e o próximo passo." | "O motivo e o próximo passo constam em cada recusa." |
| 2.5 | "Antes dela, `tools/ah deps` mostra os tickets livres." | "Antes da abertura, `tools/ah deps` lista os tickets livres." |

## Regra 4: frase e parágrafo

Frase com mais de 25 palavras, dividida em três:

- Antes: "Quando várias sessões de agente trabalham no mesmo clone, uma interfere na outra: duas editam os mesmos arquivos, o commit de uma cai no checkout que todas usam, ou uma delas troca o ramo desse checkout."
- Depois: "O primeiro problema é a interferência entre sessões. Duas sessões editam os mesmos arquivos, e os commits de uma entram no checkout principal, a pasta que todas usam. Uma sessão também pode trocar o ramo desse checkout."

Ponto e vírgula entre orações, trocado por frases separadas:

- Antes: "Duas aberturas no mesmo segundo podem passar pela primeira leitura; a que comentou depois percebe o conflito ao reler o ticket e desiste."
- Depois: "Duas aberturas no mesmo segundo podem passar pela primeira leitura. O segundo `tools/ah open` detecta o conflito ao reler o ticket, desiste e recusa."

Frase sem sujeito, completada:

- Antes: "Mas não recusa a gravação de arquivo no checkout principal nem a escrita feita por script."
- Depois: "Mas o gancho não recusa a gravação de arquivo no checkout principal nem a escrita feita por script."

## Regra 5: vocabulário

Termos "ticket" e "worktree" sem definição, definidos na primeira ocorrência:

- Antes: "Uma frente é uma unidade de trabalho com nome, ramo e worktree próprios, ligada a zero ou mais tickets."
- Depois: "A frente é uma unidade de trabalho com nome, ramo e worktree próprios, ligada a zero ou mais tickets. O ticket é uma issue do GitHub, e o worktree é uma pasta de trabalho separada do mesmo repositório."

## Regra 6: organização visual

Sequência de passos em prosa, passada para lista vertical:

- Antes: "Depois dela vêm os commits dentro do worktree, o merge no ramo de integração, feito no checkout principal, e o `tools/ah close`, que retira a reserva e remove o worktree e o ramo."
- Depois:
  1. O agente abre a frente com `tools/ah open`.
  2. O agente trabalha e faz os commits no worktree da frente.
  3. O ramo da frente entra no ramo de integração por merge local, no checkout principal.
  4. O agente fecha a frente com `tools/ah close`.

## Regra 8: revisão

Fato perdido na simplificação. No ensaio, o texto escrito com as regras perdeu dois fatos do texto escrito sem elas:

- "Se o `tools/ah open` morre no meio, outro `tools/ah open cupom` conclui a abertura com o mesmo id, e `tools/ah close cupom` a desfaz."
- "O `tools/ah open` não altera o checkout principal: lista os arquivos modificados ali e segue."

A pergunta "Todas as informações de que o leitor precisa estão no texto?" da lista de revisão alcança esse erro. Na revisão, a lista de fatos do original é comparada com a do texto novo.
