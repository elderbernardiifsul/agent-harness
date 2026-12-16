# Registros e números

O harness grava o que acontece nas frentes: abertura, fechamento, passagem, recusa de trava e comando pesado. O `tools/ah close` grava também o histórico das frentes, no repositório. Os números de uso saem dos eventos da máquina. Os números servem para o time conversar sobre o próprio processo.

Depois da etapa:

- cada frente fechada tem uma linha no histórico;
- o diário da execução de um plano está no ticket;
- os números do período foram lidos junto com os tickets.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Evento | Um fato gravado pelo harness, com o tipo e o horário |
| Mediana | O valor do meio de uma lista em ordem. Metade dos casos fica abaixo dela |
| Liberação | O uso do prefixo `AH_GUARD=off` num comando que a trava recusaria |
| Continuação | A sessão que segue uma conversa já começada, depois de limpar, compactar ou retomar a conversa |
| Tomada | O uso de `tools/ah takeover` para assumir a frente de uma sessão que parou |

Versão conferida: 0.7.2.

## Desafio tratado

Um mês depois, ninguém lembra por que o frete mudou nem quanto tempo a frente levou. A conversa do agente foi apagada. Na falta de registro, o time avalia o processo pela impressão, que pode estar errada.

| Problema | Resposta da etapa |
|---|---|
| Frente antiga sem rastro | Uma linha por frente no histórico, com o ticket |
| Decisão tomada no meio da execução | O diário vai para o ticket, com a extensão `registros` |
| Trava que atrapalha ou é sempre liberada | Contagem de recusas e de liberações por trava |
| Impressão sobre o tempo de trabalho | Tempo médio e mediano das frentes fechadas |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Quando | O registro é feito em todas as etapas. A leitura é feita no fim de um período |
| Entrada | Os eventos da máquina e o histórico do repositório |
| Quem age | O harness grava. O time lê |
| Saída | Uma conversa sobre o processo, com tickets para o que precisa mudar |
| Etapa seguinte | Triagem desses tickets |

## Funcionamento

### Registros e local de cada um

| Registro | Local | Alcance |
|---|---|---|
| Histórico das frentes | `docs/agents/historico-das-frentes.md` | Todo o time, depois do push |
| Marcadores de abertura, passagem e fechamento | Comentários do ticket | Todo o time |
| Diário e resumo da execução do plano | Comentários do ticket, com a extensão `registros` | Todo o time |
| Eventos | `eventos.jsonl`, no estado local do harness | Só aquela máquina |

Três linhas do histórico da loja:

```
- 2026-12-16 · as-2 · verificacao-de-seguranca · @ana-souza · — · chore(ci): verificação de segurança
- 2026-12-16 · as-3 · onboarding · @ana-souza · #17 · docs(onboarding): pacote da loja
- 2026-12-16 · cd-1 · aviso-de-estoque · @carla-dias · #18 · estoque mínimo por produto
```

O último campo é o texto de `--resumo` no `tools/ah close`. Sem a opção, entra o título do último commit, como nas duas primeiras linhas.

### Números de um período

O `tools/ah board --numeros` soma os eventos da máquina. A saída abaixo usa o registro de exemplo dos testes do harness:

```
$ tools/ah board --numeros --desde 2026-11-09 --ate 2026-11-11
Números de 2026-11-09 a 2026-11-11 (fuso America/Sao_Paulo)
Frentes: 3 abertas, 3 fechadas (1 só local)
Tempo por frente fechada: médio 7 h 0 min, mediano 6 h 0 min (3 frentes)
Passagens de bastão: 1; tomadas: 1; retomadas: 1
Sessões iniciadas: 4 (modelo-a 2, modelo-b 1, não informado 1); continuações: 2
Recusas por trava: T2 2, revisao/gerados 1
Liberações por trava: T5 1
Recusas de comando: open 2, close 1
Pesado: 2 execuções; espera média 2 s, máxima 3 s; duração média 1 min 30 s
Linhas ilegíveis em eventos.jsonl: 1 (fora da conta)
```

O fechamento "só local" é o de uma frente que continuou em outra máquina. Ele não grava linha no histórico.

Nada é enviado para fora da máquina. A opção `--json` gera o mesmo conteúdo para um programa.

### Leitura dos números

| Número | Pergunta que ele ajuda a fazer |
|---|---|
| Frentes abertas muito acima das fechadas | O trabalho está parado em algum ponto? |
| Média bem maior que a mediana | Que frente demorou tanto, e por quê? |
| Muitas tomadas | As sessões estão terminando sem passagem? |
| Muitas recusas da mesma trava | Falta uma instrução no `AGENTS.md`? |
| Muitas liberações da mesma trava | A trava não serve a este projeto, ou a ordem virou hábito? |
| Espera alta em comando pesado | A máquina tem sessões demais ao mesmo tempo? |

O número só indica onde olhar. A resposta está nos tickets e no histórico. Duas frentes com o mesmo tempo podem ter tamanhos e riscos muito diferentes.

### Números de todo o time

Cada máquina tem os próprios eventos. Para o time inteiro, o histórico do repositório é a fonte comum. O exemplo conta as frentes fechadas em dezembro de 2026, pela pessoa que abriu cada uma:

```
$ awk -F ' · ' '/^- 2026-12/ {print $4}' docs/agents/historico-das-frentes.md | sort | uniq -c
      3 @ana-souza
      1 @carla-dias
```

Quem retoma e fecha a frente de outra pessoa não aparece nessa contagem. A contribuição de uma pessoa não é medida por ela. Uma frente pode ser uma linha de código ou uma semana de investigação.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A impressão sobre o ganho com inteligência artificial (IA) pode estar errada | [Becker et al., 2025](https://arxiv.org/abs/2507.09089) | Depois das tarefas, os desenvolvedores estimaram que a IA tinha reduzido o tempo em 20%. Na medição, o tempo aumentou 19% | 16 desenvolvedores experientes e 246 tarefas em projetos que eles já conheciam, com ferramentas de fevereiro a junho de 2025. Os autores não estendem o resultado a outros casos |
| Produtividade não se mede pelo volume | [Fowler, 2003](https://martinfowler.com/bliki/CannotMeasureProductivity.html) | Linhas de código não medem a produção, porque o mesmo resultado pode ter tamanhos diferentes | Opinião de um autor |
| Número como meta pode distorcer o trabalho | [DORA, métricas de entrega](https://dora.dev/guides/dora-metrics/) | Entre os erros comuns estão usar a métrica como meta, usar uma só e comparar aplicações muito diferentes | Recomendação apoiada na pesquisa do DORA, que não foi lida |
| Métricas de entrega | [DORA, métricas de entrega](https://dora.dev/guides/dora-metrics/) | As cinco métricas medem tempo até a produção, frequência, recuperação, falha e retrabalho da implantação | O harness não mede nenhuma delas, porque termina antes da implantação |

O tempo por frente do harness também não mede o tempo de trabalho. Ele vai da abertura ao fechamento e inclui a noite e a espera por uma resposta.

## Limites

- **Os eventos são de uma máquina.** Não há comando que junte os de várias.
- **O custo não é medido.** O harness não registra tokens, dinheiro nem horas de pessoa.
- **A qualidade não é medida.** Nenhum número indica defeito encontrado depois da integração.
- **Só entra o que passou pelo harness.** O trabalho feito fora de uma frente não aparece. Nos agentes sem ganchos, as recusas de trava também não.
- **O registro tem dados do trabalho.** O `eventos.jsonl` guarda comandos recusados e caminhos. Convém ler o arquivo antes de partilhá-lo.
- **Um período curto dá média instável.** Com três frentes, uma delas muda o resultado.

## Conferência

1. Veja os números de toda a máquina neste projeto:

   ```
   $ tools/ah board --numeros
   ```

2. Compare com o histórico. O primeiro comando conta as frentes fechadas pelo time. O total pode ser maior que o da máquina:

   ```
   $ grep -c "^- 20" docs/agents/historico-das-frentes.md
   ```

3. Peça um período com as datas trocadas. A resposta esperada é uma recusa com o conserto:

   ```
   $ tools/ah board --numeros --desde 2026-11-11 --ate 2026-11-09
   Recusado: período invertido: --desde 2026-11-11 vem depois de --ate 2026-11-09
   Faça: troque as datas de lugar
   ```

4. Escolha uma frente antiga no histórico e siga o ticket dela. O pedido, as decisões e a evidência devem estar lá.
