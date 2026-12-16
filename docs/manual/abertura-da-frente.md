# Abertura da frente

Frente é um trabalho com nome, ramo e worktree próprios, ligado a zero ou mais tickets. Worktree é uma segunda pasta de trabalho do mesmo repositório Git, com o próprio ramo em uso. O agente abre a frente com `tools/ah open`, antes de mudar o primeiro arquivo do projeto. O `tools/ah` é o comando do harness instalado no projeto.

Depois da abertura:

- o trabalho tem um worktree e um ramo que nenhuma outra frente usa;
- a frente aparece no quadro desta máquina (`tools/ah board`), com a sessão dona;
- cada ticket aberto passado em `--tickets` está reservado no GitHub, atribuído ao login do `gh` desta máquina.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Sessão | Uma conversa de um agente de código |
| Checkout principal | A pasta original do repositório, comum a todas as sessões da máquina |
| Ramo de integração | O ramo em que as frentes entram por merge, `develop` no padrão |
| Gancho | O programa que o agente chama antes de cada comando e de cada edição, e no começo e no fim da sessão |
| Trava | Uma regra do gancho que recusa uma ação. As travas vão de T0 a T6 |

Versão conferida: 0.7.1.

## Desafio tratado

Num time com agentes, uma pessoa pode manter várias sessões abertas na mesma máquina, sobre o mesmo repositório. Três incidentes do projeto de origem do harness motivaram esta etapa. O projeto é privado, e por isso os incidentes não têm registro público: são relato do autor.

| Incidente | Onde aconteceu | Resposta do harness |
|---|---|---|
| Duas sessões editaram os mesmos arquivos, e commits de uma caíram no checkout principal | Na mesma máquina | Um worktree por frente. A trava T2 recusa adicionar ou commitar tudo no checkout principal. A T4 recusa a escrita no worktree de outra sessão viva |
| Uma sessão trocou o ramo do checkout principal | Na mesma máquina | Um ramo por frente. A trava T1 recusa a troca de ramo no checkout principal |
| Duas pessoas pegaram o mesmo ticket | Entre máquinas | Reserva do ticket no GitHub, que todas as máquinas leem |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Escolha da trilha |
| Entrada | Um nome curto para a frente e, quando existem, os tickets |
| Quem age | O agente executa o comando. O desenvolvedor escolhe o trabalho |
| Saída | Ramo, worktree e registro da frente na máquina. Com `--tickets`, também a reserva |
| Etapa seguinte | O primeiro passo da trilha: causa do defeito, teste que falha, plano ou levantamento de requisitos |

O comando é o mesmo em todas as trilhas. Na Investigação longa, o mapa e os tickets ficam no GitHub e dispensam a frente. A spec e o plano também são arquivos do projeto, e por isso a frente é aberta antes deles. A execução de um plano numa sessão nova é uma retomada da frente, com `tools/ah open <nome> --plano <arquivo>`.

## Funcionamento

### Exemplo do cupom de desconto

Os exemplos são de uma loja fictícia. O ticket 15 pede cupons no carrinho. Ana Souza diz ao agente: "Planeje o ticket 15." O agente escolhe a trilha e abre a frente:

```
$ tools/ah open cupom --tickets 15 --caminhos "src/carrinho/**"
Frente as-1 cupom aberta.
Trabalhe em: <worktrees>/cupom
```

O `as-1` é o identificador da frente: a sigla gravada na máquina de Ana pelo `init` e um número em sequência. Com `--caminhos`, que é opcional, o agente declara os arquivos que pretende mudar.

### Sequência da abertura

```mermaid
flowchart LR
    A[tools/ah open] --> B[Registro local<br/>guarda o nome e o id]
    B --> C[Reserva do ticket<br/>no GitHub]
    C --> D[Ramo e worktree<br/>a partir da develop]
    D --> E[Frente ativa]
    C -- ticket de outra frente --> F[Recusa, sem ramo<br/>nem worktree]
```

1. **Registro local.** O comando grava o nome e o identificador da frente na máquina. Outro `open` com o mesmo nome é recusado enquanto este roda.
2. **Reserva do ticket.** Sem `--tickets`, este passo não existe. O comando comenta no ticket, atribui o responsável e aplica o rótulo `em-andamento`. Depois, ele lê o ticket de novo. Se duas máquinas reservaram o mesmo ticket, vale o comentário que chegou primeiro ao servidor. A outra máquina comenta a desistência, e o `open` dela é recusado.
3. **Ramo e worktree.** O comando cria o ramo `feature/cupom` a partir do ramo de integração, e o worktree da frente.

O checkout principal continua no ramo de integração:

```
$ git worktree list
<projeto>/loja       0d1c03e [develop]
<worktrees>/cupom    0d1c03e [feature/cupom]
```

### Colisões evitadas

**Mesmo ticket em duas máquinas.** Carla Dias, em outro computador, tenta abrir uma frente para o ticket 15:

```
$ tools/ah open desconto --tickets 15
Recusado: Não reservei os tickets: o ticket #15 já está reservado pela frente as-1 (cupom), de @ana-souza.
Faça: combine com @ana-souza, dona da frente as-1, ou escolha outro ticket; se a reserva ficou velha, peça a quem a fez para rodar ah close ou ah handoff
```

**Mesmos arquivos em duas frentes.** Outra sessão de Ana abre a frente do frete e declara os mesmos caminhos. O comando abre a frente e avisa:

```
$ tools/ah open frete --tickets 12 --caminhos "src/carrinho/**"
Frente as-2 frete aberta.
Trabalhe em: <worktrees>/frete
Atenção: as-1 cupom declarou os mesmos caminhos: src/carrinho/**
```

**Edição no worktree de outra sessão.** A sessão do frete tenta editar um arquivo da frente do cupom. O gancho do agente recusa a edição antes de ela acontecer:

```
Recusado (T4): <worktrees>/cupom/src/carrinho/total.js está no worktree da frente as-1 cupom, da sessão ana-term, que está viva
Faça: escreva só no worktree da sua frente; para mexer em cupom, peça à sessão ana-term (ah handoff) ou, se ela morrer, ah takeover cupom
```

**Duas frentes na mesma sessão.** Toda sessão começa no papel de executora e tem uma frente por vez. A segunda abertura é recusada. A sessão que distribui trabalho muda de papel com `tools/ah papel orquestrador` e pode ter várias frentes.

As demais recusas estão na [referência dos comandos](../referencia/comandos.md#open).

## Fundamentação

As fontes foram consultadas em 15/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Um worktree por sessão evita que as edições colidam | [Documentação do Git, `git worktree`](https://git-scm.com/docs/git-worktree) | Cada worktree tem o próprio `HEAD` e o próprio índice, e o resto do repositório é comum. No padrão, o Git recusa o mesmo ramo em dois worktrees | Definição da ferramenta |
| A prática é recomendada para agentes em paralelo | [Documentação do Claude Code, worktrees](https://code.claude.com/docs/en/worktrees) | Cada sessão recebe uma cópia separada dos arquivos que vai editar | Recomendação do fabricante, sem medida de efeito |
| O trabalho de agentes gera conflito de merge com frequência | [Ogenrwot e Businge, 2026](https://arxiv.org/abs/2604.03551) | 27,67% de mais de 107 mil pull requests de agentes tiveram conflito de merge | Conflito de texto, medido por simulação de merge. Só o resumo do artigo foi lido |
| Ramo curto, integrado com frequência | [DORA, desenvolvimento no tronco](https://dora.dev/capabilities/trunk-based-development/) | Times com até três ramos ativos e merge ao menos uma vez por dia têm melhor desempenho de entrega | Associação em questionários de 2016 e 2017, e não prova de causa |

A recomendação do DORA contraria em parte o trabalho em paralelo. O harness não limita o número de frentes abertas, e cada frente é um ramo ativo. Por isso, convém ao time manter poucas frentes abertas e fechar cada uma logo depois do merge.

Não foi encontrado estudo que meça o efeito da reserva de ticket no retrabalho.

## Limites

- **O worktree não evita o conflito de merge.** Duas frentes que mudam a mesma linha entram em conflito na integração. O aviso de `--caminhos` sai só no `tools/ah open`, na abertura e na retomada. Durante o trabalho, o `tools/ah board` lista as frentes da máquina que já mudaram um arquivo em comum, na coluna `SOBREPÕE`. Os arquivos estão abaixo da tabela.
- **Código que passa sozinho pode falhar junto.** Cada frente é testada no próprio worktree. [Xia, Wu e Park (2026)](https://arxiv.org/abs/2609.25396) construíram tarefas em que isso ocorreu em 97% das execuções. Em pares de mudanças reais do Django, o problema apareceu em uma de 834 execuções. Os autores avisam que as taxas não estimam a frequência na prática. Só o resumo do artigo foi lido. Com `ci.comandoDeTeste` configurado, a integração contínua (CI) instalada pelo harness roda os testes a cada push no ramo de integração. Sem esse comando, a conferência depois do merge depende do time.
- **A reserva não garante exclusão.** Em duas aberturas no mesmo segundo, as duas podem desistir. Nesse caso, os dois comandos são recusados, e quem quer o ticket abre de novo.
- **A reserva precisa do GitHub.** Sem rede, o `open` com `--tickets` é recusado. Sem `--tickets`, a frente abre, mas as outras máquinas não têm aviso dela.
- **As travas leem o texto do comando.** Um programa que grava arquivos por conta própria não é percebido.
- **O worktree separa só arquivos.** Banco e porta continuam comuns às frentes da máquina, salvo com as extensões `recursos` ou `ambiente`. A memória só é disputada em ordem pelos comandos que passam pelo `tools/ah pesado`.
- **As travas dependem do agente.** O harness só tem adaptador de ganchos para o Claude Code e o Antigravity. No Codex e no OpenCode, a sessão é informada na variável `AH_SESSAO`, e nenhuma trava vale. Restam as recusas dos comandos `tools/ah` e a proteção de ramo no GitHub.
- **As travas de comando não valem no Windows nativo.** A recomendação é usar o WSL2.
- **A identidade visual é feita sem frente.** A tarefa de criar ou ligar o repositório de identidade visual do projeto ocorre no checkout principal.

## Conferência

Estes passos valem num projeto com o harness instalado. O passo 4 grava um commit no ramo de integração. Para não levar esse commit ao projeto do time, use um projeto descartável, como no [laboratório do README](../../README.md#laboratório).

Rode os passos num terminal, no checkout principal. A variável `AH_SESSAO` dá um nome à sessão, porque no terminal não há agente que a identifique.

1. Abra uma frente sem ticket:

   ```
   $ AH_SESSAO=teste tools/ah open ensaio-do-manual
   Frente as-3 ensaio-do-manual aberta.
   Trabalhe em: <worktrees>/ensaio-do-manual
   ```

2. Confira que o worktree novo está na lista, no ramo `feature/ensaio-do-manual`, e que o checkout principal continua no ramo de integração:

   ```
   $ git worktree list
   ```

3. Tente abrir outra frente na mesma sessão. A resposta esperada é a recusa `Esta sessão já tem a frente ensaio-do-manual.`:

   ```
   $ AH_SESSAO=teste tools/ah open outra
   ```

4. Feche a frente. O fechamento grava um commit com uma linha no histórico das frentes:

   ```
   $ AH_SESSAO=teste tools/ah close --resumo "ensaio do manual"
   Frente as-3 ensaio-do-manual fechada.
   ```

O identificador, o prefixo `feature/` e o nome do ramo de integração mudam de um projeto para outro. Num projeto com remoto, a saída do passo 4 termina com o `git push` que falta.
