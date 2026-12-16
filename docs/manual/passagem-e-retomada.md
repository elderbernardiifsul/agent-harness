# Passagem e retomada

Passagem é a entrega de uma frente aberta a outra sessão, com `tools/ah handoff`. Retomada é a continuação dela, com `tools/ah open`, na mesma máquina ou em outra. A etapa ocorre no meio de qualquer trilha: na parada do trabalho, na troca de pessoa, entre o plano e a execução ou quando a conversa fica longa demais.

Depois da passagem:

- tudo o que foi feito está commitado e, quando o projeto tem remoto, o ramo está no GitHub;
- a reserva do ticket continua valendo;
- o ticket tem um comentário com o estado do trabalho e o comando de retomada.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Frente passada | Uma frente sem sessão dona, à espera de retomada |
| Frente órfã | Uma frente ativa cuja sessão dona não está viva |
| Nota | O recado curto que a sessão deixa na frente |
| Compactação | A troca da conversa por um resumo, feita pelo agente quando ela fica longa |

Versão conferida: 0.7.2.

## Desafio tratado

A conversa do agente não é um lugar seguro para guardar o estado do trabalho. Ela termina, fica longa demais ou existe só na máquina de uma pessoa. A sessão seguinte começa sem saber o que foi feito e o que falta.

| Problema | Resposta do harness |
|---|---|
| Trabalho sem commit numa máquina desligada | O `handoff` recusa a passagem com mudanças soltas e envia o ramo |
| Sessão nova sem saber onde a anterior parou | Nota, últimos commits e plano no comentário do ticket |
| Ticket livre no meio do trabalho | A reserva continua até o fechamento |
| Sessão que morreu sem avisar | Frente órfã no quadro, e `tools/ah takeover` com a ordem do desenvolvedor |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Qualquer uma, com a frente aberta |
| Entrada | Uma frente ativa |
| Quem age | O agente passa e retoma. O desenvolvedor autoriza a tomada de uma frente órfã |
| Saída | A frente passada, ou ativa com outra sessão dona |
| Etapa seguinte | A mesma em que o trabalho parou |

## Funcionamento

### Escolha do comando

| Situação | Comando |
|---|---|
| A sessão vai parar, e outra continua o trabalho | `tools/ah handoff --nota "<o que falta>"` |
| Uma sessão continua uma frente passada | `tools/ah open <nome>` |
| A sessão dona morreu nesta máquina | `tools/ah takeover <nome>`, com a ordem do desenvolvedor |
| A conversa ficou longa, e a mesma pessoa continua | `/clear`, no Claude Code |
| Procura de frente órfã, worktree perdido ou comentário pendente | `tools/ah sweep` |

### Passagem

A frente do estoque, ticket 18, tem uma mudança sem commit. O comando recusa:

```
$ tools/ah handoff
Recusado: O worktree <worktrees>/estoque tem alterações não commitadas (1): M src/carrinho/total.js.
Faça: faça o commit no worktree (git -C <worktrees>/estoque add -A && git -C <worktrees>/estoque commit -m "wip: ..."; um commit wip: serve) e rode ah handoff de novo
```

Um commit com o prefixo `wip:`, de trabalho em andamento, basta. Depois dele, a passagem funciona:

```
$ tools/ah handoff --nota "falta o teste do limite de estoque"
Frente as-3 estoque passada.
Para retomar: tools/ah open estoque
```

O ticket recebe este comentário:

```
Passagem de bastão: frente as-3 (estoque), por @ana-souza.

falta o teste do limite de estoque

Estado deixado: ramo feature/estoque no remoto origin. Últimos commits:
- c79b76a wip: aviso no total
- 2434b1e chore(migracao): renumera
…
Para retomar: tools/ah open estoque
```

A qualidade da passagem depende da nota. Nela ficam o que falta e o que já foi tentado sem sucesso. Uma decisão tomada na conversa vai para o ticket ou para o plano antes da passagem.

### Retomada em outra máquina

Carla Dias tem o projeto em outro computador. Ela retoma a frente pelo nome:

```
$ tools/ah open estoque
Frente as-3 estoque retomada.
Trabalhe em: <worktrees>/estoque
```

O comando acha a passagem no ticket, traz o ramo do GitHub e cria o worktree. O identificador `as-3` continua o mesmo. Se Ana tenta retomar a frente na máquina dela, o comando recusa:

```
Recusado: Não retomei estoque: a frente as-3 está ativa com @carla-dias em outra máquina.
Faça: combine com @carla-dias; o registro desta máquina ficou velho: ah close estoque o tira (só o worktree e o registro daqui; os tickets não mudam)
```

### Diário da execução na passagem

O [diário da execução](execucao.md) não entra no commit, porque o Git o ignora. Com a extensão `registros` ligada, o `handoff` o leva ao ticket, e a retomada o devolve:

```
Registros: devolvi o diário de 1 plano a <worktrees>/parcelas/.superpowers/sdd/ (do ticket).
```

A sessão nova lê no diário as tarefas completas e continua da seguinte.

### Conversa longa

No Claude Code, o `/clear` limpa a conversa sem fechar o programa. A conversa nova herda a frente, e o resumo do começo da sessão informa o worktree:

```
Sessão conversa (executor) no harness.
Sua frente: as-9 banner · worktree: <worktrees>/banner
```

A conversa nova não conhece o que foi dito antes. Por isso, o agente escreve o que importa no plano, no ticket ou numa nota antes do `/clear`.

### Frente órfã

O terminal fechou, e ninguém passou a frente do relatório. O quadro a mostra como `órfã`, e o `sweep` indica a saída:

```
$ tools/ah sweep
- frente-orfa: frente as-6 relatorio, dona ana-rela (processo não existe). Faça: ah takeover relatorio (com a ordem do executivo)
```

"Executivo", nas mensagens do harness, é o desenvolvedor que decide. Sem a confirmação dele, o comando só informa a situação:

```
$ tools/ah takeover relatorio
Recusado: A frente as-6 relatorio é da sessão ana-rela (morta: processo não existe; último sinal há 0 min).
Faça: peça ao executivo que confirme e rode ah takeover relatorio --confirmado
$ tools/ah takeover relatorio --confirmado
Frente as-6 relatorio assumida.
```

Antes de continuar, a sessão nova lê o `git status` do worktree, porque ali pode haver trabalho sem commit. A frente de uma sessão viva não pode ser tomada.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Estado do trabalho fora da conversa | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | Um arquivo de andamento e o histórico do Git permitiram a cada sessão nova entender o estado do trabalho | Relato do fabricante, com uma aplicação web |
| Conversa longa perde precisão | [Anthropic, engenharia de contexto](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | Com mais texto na conversa, o modelo recupera a informação com menos precisão. A compactação pode descartar um detalhe que só faz falta depois | Síntese do fabricante, com testes de terceiros |
| Conhecimento concentrado em pouca gente | [Avelino et al., 2016](https://arxiv.org/abs/1604.06766) | Em 65% dos projetos, a saída de até duas pessoas deixaria mais da metade dos arquivos sem autor principal | 133 projetos populares do GitHub, por estimativa. Foram lidos o resumo e a descrição do cálculo |

O arquivo de andamento do experimento da Anthropic corresponde, no harness, à nota, ao diário e ao plano. Não foi encontrado estudo que meça o efeito da passagem por comentário no ticket.

## Limites

- **A frente sem ticket ou sem remoto fica na máquina.** Outra máquina localiza a passagem pelos tickets e traz o ramo do GitHub. Sem um dos dois, só o mesmo computador retoma a frente.
- **Sem passagem, outra máquina não continua.** Se o computador de Ana quebra com a frente ativa, o trabalho sem push se perde. O `takeover` também não serve, porque só conhece as frentes da própria máquina. Passar a frente a cada parada reduz esse risco.
- **A nota é livre.** O harness não confere se o que falta está nela.
- **A sessão parada conta como viva.** Com o programa do agente aberto, a frente só fica órfã depois de 120 minutos sem atividade.
- **A herança da frente depende do agente.** O `/clear` foi conferido no Claude Code. No Antigravity e no Windows nativo, a conversa nova não herda a frente.
- **O segredo do diário pode chegar ao ticket.** O harness remove os formatos mais comuns de senha e chave, sem garantia.

## Conferência

Use um projeto descartável, como no [laboratório do README](../../README.md#laboratório). Rode os passos no checkout principal.

1. Abra uma frente, passe-a e veja o estado `passada` no quadro:

   ```
   $ AH_SESSAO=sessao-a tools/ah open ensaio-da-passagem
   $ AH_SESSAO=sessao-a tools/ah handoff --nota "falta tudo"
   Frente as-1 ensaio-da-passagem passada.
   $ tools/ah board
   ```

2. Retome a frente com outra sessão:

   ```
   $ AH_SESSAO=sessao-b tools/ah open ensaio-da-passagem
   Frente as-1 ensaio-da-passagem retomada.
   ```

3. Tente tomar a frente da sessão viva. A resposta esperada é a recusa:

   ```
   $ AH_SESSAO=sessao-a tools/ah takeover ensaio-da-passagem
   Recusado: A frente as-1 ensaio-da-passagem é da sessão sessao-b, que está viva.
   ```

4. Feche a frente:

   ```
   $ AH_SESSAO=sessao-b tools/ah close --resumo "ensaio da passagem"
   ```

O número da frente muda de um projeto para outro.
