# Sessões em paralelo

Sessões em paralelo são duas ou mais conversas de agente que trabalham ao mesmo tempo no mesmo repositório. Cada uma tem a própria frente. O harness separa os arquivos e avisa quando duas frentes mudam o mesmo arquivo. Ele também recusa comandos que atingem o trabalho de outra sessão. Este capítulo trata de uma máquina com várias sessões. A distribuição do trabalho está no capítulo [Orquestração de várias frentes](orquestracao.md).

Enquanto as sessões trabalham:

- cada frente tem o próprio worktree e o próprio ramo;
- o quadro lista as frentes da máquina e os arquivos em comum;
- os comandos pesados esperam a vez numa fila.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Quadro | A lista das frentes da máquina, mostrada por `tools/ah board` |
| Sinal de vida | A marca de tempo que o gancho renova a cada ação da sessão |
| Comando pesado | Um comando que ocupa muita memória ou processador, como a compilação do projeto |
| Classe | O grupo de um comando pesado, com o número de vagas que ele ocupa |
| Migração de banco | Um arquivo numerado que muda a estrutura do banco de dados |

Versão conferida: 0.7.2.

## Desafio tratado

O worktree separa arquivos, mas o resto da máquina continua comum. Banco de dados, porta, memória e checkout principal são disputados por todas as sessões.

| Problema | Resposta do harness |
|---|---|
| Uma sessão muda o checkout principal de todas | Travas T1, T2 e T3 |
| Uma sessão escreve no worktree de outra | Trava T4 |
| Duas frentes mudam o mesmo arquivo sem saber | Coluna `SOBREPÕE` do quadro |
| Vários comandos pesados esgotam a memória | Fila do `tools/ah pesado` e trava T6 |
| Duas frentes usam a mesma porta ou o mesmo banco | Extensões `ambiente` e `recursos` |
| Duas frentes criam a migração de banco com o mesmo número | Extensão `migracao` |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Abertura de cada frente |
| Entrada | Tickets que mudam arquivos diferentes |
| Quem age | O desenvolvedor abre as sessões. Cada agente trabalha na própria frente |
| Saída | Frentes prontas para a revisão, uma por vez |
| Etapa seguinte | Revisão do código de cada frente |

O paralelismo acompanha as etapas de execução e de revisão. Antes de abrir a segunda frente, convém conferir se os dois tickets mexem em partes diferentes do projeto.

## Funcionamento

### Quadro das frentes

Ana mantém três sessões na loja, nas frentes do cupom, do frete e do estoque. A saída abaixo não tem as colunas das extensões nem a marca `sem processo`, das sessões abertas num terminal:

```
$ tools/ah board
ID    NOME     DONA      ESTADO  TICKETS  SOBREPÕE  PLANO  ÚLTIMA NOTA
as-1  cupom    ana-cupo  ativa   #15      as-3      —      o total do carrinho passa a receber o c…
as-2  frete    ana-fret  ativa   #12      —         —      —
as-3  estoque  ana-esto  ativa   #18      as-1      —      —
Sobreposições:
  src/carrinho/total.js: as-1, as-3
Sessões vivas: ana-cupo (executor, cupom); ana-fret (executor, frete); ana-esto (executor, estoque)
```

A sobreposição é calculada pelo que cada ramo e cada worktree já mudou. A nota é um recado que a sessão deixa para as outras, com `tools/ah nota "<texto>"`. O agente também recebe um resumo das outras frentes no começo da sessão.

A sobreposição é um aviso, e o trabalho continua. Ana tem três saídas:

- esperar a frente do cupom entrar no ramo de integração;
- deixar a mudança do arquivo com uma das frentes;
- aceitar o conflito e resolvê-lo na integração.

### Travas

O gancho confere cada comando e cada edição do agente antes da execução:

| Trava | Recusa |
|---|---|
| T0 | Comando com Git ou `gh` que o harness não consegue ler |
| T1 | Troca de ramo no checkout principal |
| T2 | Adicionar ou commitar tudo no checkout principal |
| T3 | Descartar ou esconder mudanças no checkout principal, como `git stash` |
| T4 | Escrita no worktree ou no ramo de outra sessão viva |
| T5 | Push para ramo protegido e merge de pull request com destino nele |
| T6 | Comando pesado fora da fila |

Toda recusa vem com o motivo e com a saída:

```
Recusado (T1): trocar o ramo do checkout principal muda o chão das outras sessões
Faça: trabalhe no worktree de uma frente (tools/ah open <nome>); o checkout principal fica em develop
```

O prefixo `AH_GUARD=off` libera as travas T1 a T6 num comando só, e o harness registra o uso. Ele serve à ordem expressa do desenvolvedor, como no merge de uma publicação.

### Sessão viva

A trava T4 protege só o worktree de uma sessão viva. Uma sessão conta como viva quando atende a três condições:

- ela não foi encerrada;
- o sinal de vida tem menos de 120 minutos;
- o processo do agente ainda existe.

O projeto muda o prazo em `sessoes.prazoDoSinalMin`. A frente de uma sessão morta aparece como `órfã` no quadro. A retomada dela está em [Passagem e retomada](passagem-e-retomada.md).

### Fila de comandos pesados

O projeto declara os comandos pesados em `pesado.classes`, no `.harness/config.json`. Na loja, `npm run build` é da classe `grande`. Fora da fila, o agente recebe a recusa da T6. Dentro dela, o comando espera a vez:

```
$ tools/ah pesado -- npm run build
ah pesado: esperando a vez (senha 3, classe grande): memória livre 3540 MB, abaixo do mínimo de 4096 MB para rodar ao lado de outro
ah pesado: na vez depois de 3 s (senha 3)
ah pesado: rodando (classe grande, 1 de 2 vaga(s))
```

A fila é da máquina e vale para todos os projetos com o harness. O padrão é de 2 vagas, com 4096 MB livres para um comando começar ao lado de outro. Uma classe pode ocupar uma vaga ou todas. A senha é o número do comando na fila. A ordem de chegada é estrita: um comando leve não passa à frente de um que espera todas as vagas.

### Porta, banco e migração

Três extensões opcionais tratam do que o worktree não separa:

| Extensão | O que faz |
|---|---|
| `ambiente` | Reserva portas na abertura da frente. Se o projeto informar os comandos, cria também um banco por frente. Desfaz os dois no fechamento |
| `recursos` | Registra à mão qualquer recurso de uma frente, para outra não usar o mesmo |
| `migracao` | Reserva o número da próxima migração de banco |

Com a `ambiente` ligada, cada worktree recebe um arquivo com a própria porta, que o programa lê:

```
$ cat .env.frente
# gerado por ah ambiente para esta frente; não edite: refaça com tools/ah ambiente preparar
PORTA_WEB=4100
```

Com a `migracao`, as frentes do cupom e do estoque pedem um número cada uma:

```
$ tools/ah migracao reservar
Frente as-1 cupom: migração reservada: 0003 (a última da develop é a 0002).

$ tools/ah migracao reservar
Frente as-3 estoque: migração reservada: 0004 (a última da develop é a 0002).
```

Se uma frente criou o arquivo com um número já usado, ela traz o ramo de integração e roda `tools/ah migracao renumerar`. Na loja, o comando trocou `0003_aviso.sql` por `0004_aviso.sql`.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Dois agentes no mesmo arquivo perdem trabalho | [Documentação do Claude Code, times de agentes](https://code.claude.com/docs/en/agent-teams) | Dois agentes que editam o mesmo arquivo causam sobrescrita. A recomendação é dar arquivos diferentes a cada um | Recomendação do fabricante, sem medida de efeito |
| Poucas sessões por vez | A mesma página | A sugestão é começar com 3 a 5 agentes, porque a coordenação e o custo crescem com o número | Recomendação do fabricante, para agentes do mesmo time |
| Conflito de merge é frequente | [Ogenrwot e Businge, 2026](https://arxiv.org/abs/2604.03551) | 27,67% de mais de 107 mil pull requests de agentes tiveram conflito | Conflito de texto, medido por simulação. Só o resumo foi lido |
| O aviso da mudança alheia ajuda | [Xia, Wu e Park, 2026](https://arxiv.org/abs/2609.25396) | Com uma mensagem sobre a mudança concluída pelo outro agente, 82% das execuções deram certo. Sem ela, 97% falharam | Tarefas construídas para falhar, com uma mensagem que descrevia a mudança exata. Em pares de mudanças reais, a falha apareceu em uma de 834 execuções. Só o resumo foi lido |
| Poucos ramos ativos | [DORA, desenvolvimento no tronco](https://dora.dev/capabilities/trunk-based-development/) | Times com até três ramos ativos e merge diário têm melhor desempenho de entrega | Associação em questionários, e não prova de causa |

A mensagem do estudo de Xia, Wu e Park descreve uma mudança concluída. O `tools/ah nota` é um recado livre, e o efeito dele não foi medido. O prazo de 120 minutos, as 2 vagas e os 4096 MB são escolhas do autor do harness. Cada projeto e cada máquina podem mudá-los.

## Limites

- **O quadro é da máquina.** As frentes de outro computador não aparecem nele. Entre máquinas, o aviso é a reserva do ticket no GitHub.
- **A sobreposição só vê arquivos.** Uma frente pode mudar uma função que outra frente chama, em arquivos diferentes. O erro só aparece no teste depois do merge.
- **As travas leem o texto do comando.** Um programa que grava arquivos por conta própria passa. Um script que chama `npm run build` também passa pela T6.
- **As travas dependem do agente.** Elas valem no Claude Code e no Antigravity. No Codex e no OpenCode, restam as recusas dos comandos `tools/ah` e a proteção de ramo no GitHub.
- **A fila não mede o consumo.** Ela confere a memória livre no começo do comando. Um comando que cresce depois pode esgotar a máquina.
- **Sem classe, a T6 não recusa nada.** O projeto precisa declarar os comandos pesados.
- **A atenção do desenvolvedor é dividida.** Cada sessão pede respostas e revisão da mesma pessoa.

## Conferência

Use um projeto descartável, como no [laboratório do README](../../README.md#laboratório), no Linux, no macOS ou no WSL2. Rode os passos no checkout principal. A variável `AH_SESSAO` dá um nome à sessão no terminal.

1. Abra duas frentes, uma por sessão:

   ```
   $ AH_SESSAO=sessao-a tools/ah open ensaio-a
   $ AH_SESSAO=sessao-b tools/ah open ensaio-b
   ```

2. Acrescente uma linha ao mesmo arquivo rastreado nos dois worktrees. O `AGENTS.md` serve. O caminho de cada worktree está na resposta do passo 1.

3. Confira o quadro. As duas frentes aparecem na coluna `SOBREPÕE`, e o arquivo fica em `Sobreposições:`:

   ```
   $ tools/ah board
   ```

4. Confira a trava T1. O comando abaixo entrega ao gancho o mesmo aviso que o agente entrega, e a resposta esperada é a recusa:

   ```
   $ echo '{"session_id":"sessao-a","hook_event_name":"PreToolUse","cwd":"'"$PWD"'","tool_name":"Bash","tool_input":{"command":"git switch main"}}' | tools/ah gancho claude-code
   Recusado (T1): trocar o ramo do checkout principal muda o chão das outras sessões
   ```

5. Desfaça a linha do passo 2 em cada worktree e feche as duas frentes:

   ```
   $ AH_SESSAO=sessao-a tools/ah close ensaio-a
   $ AH_SESSAO=sessao-b tools/ah close ensaio-b
   ```
