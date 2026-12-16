# Plano

Plano é o documento com as tarefas de um trabalho, na ordem de execução. O agente o escreve com a skill `writing-plans`, e o desenvolvedor o aprova antes do primeiro código. Outra sessão executa as tarefas, com a conversa do planejamento encerrada. A etapa existe nas trilhas Plano de partida e Spec e plano.

Depois da etapa:

- o plano está em `docs/superpowers/plans/`, commitado no ramo da frente;
- a frente está passada, com a reserva do ticket mantida;
- a linha que inicia a execução está no topo do plano.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Tarefa | A menor parte do plano que tem o próprio teste e pode ser revisada sozinha |
| Interface | Na tarefa, os nomes e os tipos que ela recebe das anteriores e entrega às seguintes |
| Restrição global | Uma exigência que vale em todas as tarefas |

Versão conferida: 0.7.2.

## Desafio tratado

Um trabalho de várias tarefas pode não caber numa conversa. A sessão seguinte começa sem saber o que foi decidido. Se o que falta saber não está escrito, o agente decide de novo, e a segunda decisão pode contrariar a primeira.

| Problema | Resposta da etapa |
|---|---|
| Sessão nova sem as decisões anteriores | O plano basta sozinho para a execução |
| Tarefas com nomes incompatíveis | As interfaces de cada tarefa ficam escritas |
| Tarefa sem critério de término | O comando do teste e a saída esperada ficam em cada tarefa |
| Plano que só o agente leu | O desenvolvedor aprova antes da execução |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Abertura da frente, na trilha Plano de partida. Spec, na trilha Spec e plano |
| Entrada | O ticket e, quando existe, a spec |
| Quem age | O agente escreve e passa a frente. O desenvolvedor aprova |
| Saída | Um arquivo em `docs/superpowers/plans/`, com commit, e a frente passada |
| Etapa seguinte | Execução com teste antes do código, numa sessão nova |

## Funcionamento

### Conteúdo do plano

Um trecho do plano do cupom, ticket 15, com texto inventado:

````
# Plano do cupom de desconto

Linha de partida: `tools/ah open cupom --plano docs/superpowers/plans/2026-12-16-cupom.md`
e "execute o plano".

**Goal:** a cliente aplica um cupom no carrinho e vê o total com desconto.
**Architecture:** o cálculo fica em `src/carrinho/`, e a tela só mostra o resultado.

## Global Constraints
- Valores em centavos, sem ponto flutuante.

## Review Focus
- Cupom vencido: a cliente vê o motivo, e o total não muda.

### Task 1: Calcular o desconto percentual

Nível: medio

**Files:** criar `src/carrinho/cupom.js`; teste em `teste/cupom.test.js`
**Interfaces:** entrega `aplicarCupom(total, cupom) -> { total, motivo }`

- [ ] Escrever o teste: cupom de 10% sobre 10000 resulta em 9000
- [ ] Rodar `node --test teste/cupom.test.js` e ver a falha
- [ ] Implementar `aplicarCupom`
- [ ] Rodar o teste de novo e ver passar
- [ ] Commit
````

| Parte | Conteúdo |
|---|---|
| Linha de partida | O comando que retoma a frente e o pedido de execução |
| Cabeçalho | Objetivo, abordagem, tecnologias e o caminho da spec, quando existe |
| Restrições globais | Exigências com o valor exato, copiadas da spec |
| Pontos de revisão | Até cinco casos que a spec sugere e que nenhum teste cobria. Cada um ganha um teste numa tarefa |
| Tarefas | Arquivos, interfaces, passos com teste, comando e saída esperada |

O título de cada tarefa segue o formato `### Task N: <nome>`, com `Task` em inglês. As skills de execução só reconhecem esse formato.

O corpo do código fica fora do plano quando a assinatura e o teste já o determinam. Um plano maior que o próprio código indica que o agente escreveu o código no lugar errado.

### Nível de modelo

Cada tarefa tem uma linha `Nível:`, com a capacidade de modelo sugerida:

| Nível | Uso |
|---|---|
| `alto` | Decisão de desenho, peça que protege dados, depuração difícil, revisão final |
| `medio` | Código com interface e testes definidos no plano. É o valor quando a linha falta |
| `leve` | Ajuste mecânico num arquivo, renomeação, conferência |

Com a extensão `modelo` ligada, o comando traduz o nível para cada agente:

```
$ tools/ah modelo medio
medio (claude-code): modelo sonnet, esforço medium
medio (codex): modelo gpt-6.2-sol, esforço medium
medio (opencode): modelo anthropic/claude-sonnet-5-5, esforço padrão do agente
…
```

O nível é uma sugestão. O harness não recusa a execução com outro modelo.

### Passagem para a execução

O agente commita o plano no ramo da frente e passa a frente. A ordem importa, porque a sessão nova lê o plano que está no commit.

```
$ tools/ah handoff --nota "plano pronto, aguarda a revisão de Ana Souza"
Frente as-1 cupom passada.
Para retomar: tools/ah open cupom
```

Ana lê o plano. Se ela pede um ajuste, o agente retoma a frente com `tools/ah open cupom`, muda o plano, faz o commit e passa a frente de novo. Se Ana não está na sessão, o agente comenta no ticket o caminho do plano e espera a resposta ali.

Aprovado o plano, Ana abre uma sessão nova e cola a linha de partida:

```
$ tools/ah open cupom --plano docs/superpowers/plans/2026-12-16-cupom.md
Frente as-1 cupom retomada.
Trabalhe em: <worktrees>/cupom
Plano gravado na frente: docs/superpowers/plans/2026-12-16-cupom.md
```

Se o arquivo não foi commitado, ou se o caminho está errado, a retomada é recusada:

```
$ tools/ah open cupom --plano docs/superpowers/plans/2026-12-16-cupon.md
Recusado: O plano não existe: docs/superpowers/plans/2026-12-16-cupon.md (procurei no checkout principal e no ramo feature/cupom da frente retomada)
Faça: commite o plano no ramo da frente antes do handoff (git add e git commit no worktree dela) ou confira o caminho, relativo à raiz do projeto
```

### Forma de execução

No fim do plano, o agente recomenda uma de duas formas, e o desenvolvedor escolhe:

| Forma | Funcionamento | Custo |
|---|---|---|
| Por subagentes (`subagent-driven-development`) | Um subagente executa cada tarefa, e outro a revisa antes da seguinte | Um contexto novo por tarefa e por revisão |
| Na sessão nova, sem subagentes (`executing-plans`) | A sessão executa todas as tarefas, e um revisor lê o ramo no fim | Menor, com a revisão independente só no fim |

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Execução numa sessão nova | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Com a spec escrita, a construção começa numa sessão nova, com contexto limpo e critério de término por escrito | Recomendação do fabricante, sobre a spec, sem medida de efeito |
| Uma parte por vez | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | O agente tentou fazer tudo de uma vez e deixou uma funcionalidade pela metade. Trabalhar uma funcionalidade por vez foi decisivo no experimento | Relato do fabricante, com uma aplicação web |
| Tarefa pequena e testável | [DORA, partes pequenas](https://dora.dev/capabilities/working-in-small-batches/) | Mudança grande é difícil de revisar, testar e integrar. A recomendação é reforçada para o uso de agentes | Recomendação apoiada nos relatórios do DORA, que não foram lidos |
| O planejamento tem custo | [Agarwal et al., 2026](https://arxiv.org/abs/2608.25202) | Um entrevistado relatou 80% dos tokens, a unidade de texto cobrada pelo modelo, gastos no plano. Outros relataram menos retrabalho em troca | Relatos individuais, sem medida controlada |

Não foi encontrado estudo que compare a execução com plano e sem plano no mesmo trabalho. O nível de modelo por tarefa é decisão do autor do harness, e o efeito dele no custo não foi medido.

## Limites

- **O plano pode estar errado.** O código real pode mostrar que uma tarefa não funciona como escrita. O agente registra a mudança no plano e avisa o desenvolvedor.
- **O que não está escrito se perde.** A sessão nova não recebe a conversa do planejamento. Uma decisão esquecida no plano é tomada de novo.
- **O harness não confere o conteúdo.** O `--plano` verifica só se o arquivo existe. A aprovação do desenvolvedor não é registrada por comando.
- **Parte do formato está em inglês.** O título `### Task N:` e os rótulos do cabeçalho vêm da skill. O resto do plano é escrito em português.
- **A retomada em outra máquina tem duas condições.** A frente precisa de ticket e de remoto. Com o remoto, o `tools/ah handoff` envia o ramo. Sem uma das duas, só a mesma máquina retoma a frente.
- **Os nomes de modelo mudam.** A tabela do `tools/ah modelo` tem a data de 27/11/2026. O projeto pode trocar os nomes no `.harness/config.json`.

## Conferência

Rode os passos 1 e 2 no checkout principal, com uma frente já passada. Troque o nome da frente e o caminho pelos do projeto.

1. Confira que o plano está commitado no ramo da frente:

   ```
   $ git show feature/cupom:docs/superpowers/plans/2026-12-16-cupom.md
   ```

2. Confira que cada tarefa tem o nível. Os dois números da resposta devem ser iguais:

   ```
   $ git show feature/cupom:docs/superpowers/plans/2026-12-16-cupom.md | grep -c "^### Task "
   $ git show feature/cupom:docs/superpowers/plans/2026-12-16-cupom.md | grep -c "^Nível: "
   ```

3. Depois da retomada, confira que o plano está ligado à frente. O caminho aparece na coluna `PLANO`:

   ```
   $ tools/ah board
   ID    NOME   DONA      ESTADO  TICKETS  SOBREPÕE  PLANO                           …
   as-1  cupom  ana-exec  ativa   #15      —         docs/superpowers/plans/2026-1…  …
   ```
