# Sessões paralelas

Várias sessões de agente trabalham ao mesmo tempo neste repositório. Cada sessão tem uma frente, isto é, um trabalho com nome, tickets e worktree próprios. O quadro que registra quem faz o quê fica no estado local, fora do git. Todos os comandos abaixo são chamados por `tools/ah`, e `tools/ah <comando> --help` mostra o uso de cada um.

Nos comandos desta página, `<base>` é o ramo de integração (`git.base` no `.harness/config.json`, `develop` no padrão). `<prefixo>` é o prefixo do ramo de cada frente (`git.prefixo`, `feature/` no padrão).

## O ciclo de uma frente

1. `tools/ah open <nome> --tickets 1,2` abre a frente (id como `as-1`, para a sigla `as`), cria o ramo `<prefixo><nome>` a partir de `<base>` e o worktree correspondente, e reserva os tickets (comentário, responsável e rótulo `em-andamento`). O comando recusa ticket reservado por outra frente. Nesse caso, é preciso combinar com a frente que o detém.
2. Faça o trabalho e os commits dentro do worktree da frente. `tools/ah nota "<texto>"` deixa um recado que as outras sessões leem no quadro e no `open` delas.
3. `tools/ah board` mostra as frentes, as donas, o estado de cada uma (`ativa`, `órfã`, `passada`), os arquivos em comum com outras frentes e as sessões vivas.
4. Integre no checkout principal, na `<base>`: `git merge --no-ff <prefixo><nome>` e `git push origin <base>`.
5. `tools/ah close` confere que nenhum trabalho se perde, comenta o fechamento nos tickets e retira a reserva, remove o worktree e o ramo e grava a linha do histórico com um commit na `<base>`. Em seguida, rode `git push origin <base>` outra vez.

Para interromper o trabalho sem fechar a frente, use `tools/ah handoff [--nota "<onde parei>"]`, com o worktree já commitado (um commit `wip:` é suficiente). O comando envia o ramo ao remoto, comenta a passagem nos tickets e deixa a frente no estado `passada`, sem dona e com a reserva mantida. A sessão que continua o trabalho, na mesma máquina ou em outra, executa `tools/ah open <nome>` e retoma do ponto de parada.

Se a sessão dona morreu (a frente consta como `órfã` no quadro), outra sessão pode assumi-la com `tools/ah takeover <nome>`. O comando exige `--confirmado`, que só se usa com ordem de quem decide. Uma conversa nova depois de um `/clear`, ou uma conversa retomada no mesmo processo do agente, herda a frente automaticamente.

`tools/ah papel orquestrador` permite que a sessão tenha várias frentes e abra frente para outra sessão (`tools/ah open <nome> --para <id curto>`). Toda sessão começa no papel `executor`, com uma frente só. `tools/ah sweep` lista o que está fora do lugar (frente órfã, worktree ausente ou sem frente, sessão morta, comentários pendentes), e `tools/ah sweep --reparar` corrige o estado sem apagar worktree nem ramo.

## As travas desta versão

O gancho do agente lê cada comando, e cada edição de arquivo, antes da execução e recusa:

- T0: comando que menciona git ou gh e não pode ser lido com segurança (aspas sem fechamento, nome do comando vindo de variável ou de crase).
- T1: troca do ramo do checkout principal (`git switch`, `git checkout <ramo>`, `-b`, `-`, `gh pr checkout`). O checkout principal permanece na `<base>`. O trabalho é feito no worktree.
- T2: no checkout principal, `git add` ou `git commit` que abrange tudo (`-A`, `.`, `-u`, `*`, a raiz, `commit -a`) ou cujos caminhos não podem ser lidos (variável, `$( … )`). A alternativa é adicionar por caminho ou trabalhar no worktree.
- T3: no checkout principal, `git reset --hard`, `git clean -f`, `git checkout .`, `git restore .`, `git stash` e `git rebase`, que descartam ou ocultam trabalho de outra sessão.
- T4: escrita no worktree ou no ramo da frente de outra sessão viva (git, `rm`, `mv`, `cp`, `sed -i`, redirecionamento, edição de arquivo). A alternativa é pedir à dona um `handoff` ou, se ela morreu, usar `takeover`.
- T5: push para `stage` ou `main` (com destino explícito; sem destino, quando o ramo protegido está em uso; depois de um `git checkout`/`git switch` para ele; `--all`; `--mirror`) e `gh pr merge` cuja base é protegida.
- T6: comando de uma classe de trabalho pesado (`pesado.classes` no `.harness/config.json`) fora da fila. A forma aceita é `tools/ah pesado -- <comando>`. Sem classes configuradas, nada é recusado.

As travas detectam enganos e não protegem contra má-fé: programas que escrevem por conta própria (`find -delete`, um script) passam por elas. A gravação de arquivo fora do worktree da própria frente (no checkout principal, por exemplo) não é recusada. A recusa vale só para o worktree de outra sessão viva. Um script que chama o comando pesado internamente também passa pela T6.

O motivo e o próximo passo estão em cada recusa. O prefixo `AH_GUARD=off` no começo do comando libera as travas T1 a T6 apenas para aquele comando, e a liberação fica registrada. A T0 nunca é liberada. O prefixo só se usa com ordem de quem decide.

Nas mensagens do harness, "trava" tem mais dois sentidos. A trava do estado ou da fila do `pesado` impede que dois comandos `ah` mexam no mesmo registro ao mesmo tempo: "trava presa" pede esperar o outro comando terminar. A trava de versão, como `.harness/skills.lock.json`, é o arquivo que registra as skills instaladas.

## Fluxo de ramos

A `<base>` recebe o trabalho novo e é livre. `stage` publica no ambiente de teste. `main` é a produção. As frentes entram na `<base>` por merge local no checkout principal (passo 4 acima). Levar a `<base>` para `stage` e `stage` para `main` equivale a publicar e só ocorre com ordem de quem decide, por PR mesclado com `AH_GUARD=off gh pr merge <número>`. Com a CI exigida na proteção dos ramos, o PR só é mesclado com as verificações verdes. O harness termina no merge em `main`: a implantação é do projeto.
