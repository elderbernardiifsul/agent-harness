# Rede do git: plano e registro

Data: 15/12/2026. Origem: as pendências de [`2026-12-15-close-pendencias.md`](2026-12-15-close-pendencias.md). O autor autorizou o push da `dev` e pediu, antes dele, para "corrigir o que foi encontrado".

## Resultado por pendência

| Pendência | Resultado |
|---|---|
| HEAD solto conferido só com as referências locais | Corrigida. Tarefa 1. |
| `handoff` e `open` com pedido de senha e sem prazo | Corrigida. Tarefa 2. O push do `handoff` fica sem prazo, com motivo. |
| Pedido do `ssh` e do `askpass` | `ssh` corrigido nas chamadas com prazo (tarefa 3). `askpass` mantido, com motivo. |
| Prazo não encerra o processo que o git chamou | Corrigida. Tarefa 3. |
| Espera de 40 s depois do push sem resposta | Corrigida. Tarefa 4. |
| `ramoNoServidor` com o git em português | Corrigida. Tarefa 5. |
| `git fetch --prune` mais largo que o necessário | Corrigida. Tarefa 6. |
| Caminhos fixos do git real nos testes | Corrigida. Tarefa 7. |

## Tarefas

1. **HEAD solto.** Quando só uma referência do remoto guarda commits do HEAD do worktree, o `close` pergunta ao servidor os topos dos ramos. A consulta é feita na fase 2, fora da trava. Só conta a referência que o servidor confirma com o mesmo topo. Sem confirmação ou sem resposta, o `close` recusa e manda guardar os commits num ramo. Na fase 3 valem os topos confirmados, e não as referências locais. O fechamento comum, com o HEAD num ramo, continua sem essa consulta.
2. **Uma função para a rede.** `gitDeRede`, em `nucleo/lib/git.mjs`, desliga o pedido de senha e traduz o prazo estourado para `o git não terminou em N s (servidor lento ou sem resposta)`. Usam a função: `close`, `open`, `handoff` e `init`. Prazos: 20 s nas consultas e no push que apaga o ramo, 60 s em cada `fetch` do `open`. Quando o primeiro `fetch` passa do prazo, o `open` não tenta o segundo: pergunta ao servidor o topo do ramo da frente (`ls-remote`, 20 s). Se o servidor tem o ramo num topo que não está nesta máquina, o `open` recusa e manda `git fetch` à mão.
3. **O prazo encerra o grupo.** `git()` com prazo nasce em grupo de processos próprio (`detached`), e o prazo manda SIGKILL ao grupo. Vale também para as extensões, que chamam a mesma função. Nesse grupo o `ssh` não tem terminal e falha na hora, em vez de pedir a frase-senha.
4. **Push sem resposta.** `apagarRamoNoServidor` reúne o push e a consulta que vinha depois dele. Com o prazo estourado, a consulta não é feita. O aviso diz o que fazer se o ramo já tiver sido apagado no servidor.
5. **Idioma.** O `ls-remote` roda com `LC_ALL=C`. `linhaDoErro` pula avisos e endereços e mostra a causa: a linha `! [rejected]` do push, ou a primeira linha que não é aviso.
6. **Referência antiga.** Os avisos do `close` mandam `git branch -dr origin/feature/carrinho`, que tira só a referência da frente.
7. **Testes.** `GIT_REAL`, em `teste/apoio/repo.mjs`, acha o git pelo `PATH`. Ele substitui sete listas de caminhos fixos.

## O que ficou como está, com o motivo

- **Push do `handoff` sem prazo.** Ele leva os commits da frente e executa o `pre-push` do projeto, que pode rodar uma suíte inteira. Um prazo interromperia um push legítimo. O pedido de senha está desligado.
- **`askpass`.** Há editores que entregam a credencial por um programa de `askpass`, sem perguntar nada. Desligá-lo tiraria o acesso de quem depende disso. Se o programa abre uma janela, a chamada espera até o prazo, e o prazo encerra o programa.
- **Ctrl+C.** O git com prazo está fora do grupo do terminal. O Ctrl+C encerra o `ah`, e o git fica sem prazo: com servidor mudo, só termina quando a conexão acaba. A troca foi aceita porque o prazo estourado é o caso do agente, e o Ctrl+C, o de uma pessoa no terminal.
- **Windows.** O grupo de processos não existe lá, e o prazo encerra só o git.

## Conferência com os comandos mudados

Antes do conserto, com um servidor local que aceita a conexão e não responde, o `ssh` e o `git remote-http` continuavam vivos depois do prazo, no Node 22 e no 26.

Depois do conserto, em projetos descartáveis, com o mesmo servidor:

| Comando | Código | Tempo | Processos de rede vivos depois |
|---|---|---|---|
| `ah close`, consulta por http | 1 (recusa) | 20,1 s | 0 |
| `ah close`, consulta por `ssh` | 1 (recusa) | 20,1 s | 0 |
| `ah close`, push que apaga o ramo remoto | 0 (aviso) | 20,2 s (antes, 40 s) | 0 |
| `ah open` | 0 (aviso) | 60,2 s (com os dois `fetch`, 120,2 s) | 0 |

Num pseudoterminal, com um `ssh` de ensaio que diz se tem terminal:

```
$ git ls-remote origin
fatal: o ssh tem terminal para perguntar

$ tools/ah close
Recusado: Não fechei carrinho: há commits do ramo feature/carrinho que não estão na develop, e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe (fatal: o ssh esta sem terminal).
Faça: resolva o que o git descreve (rede, acesso ao remoto origin; o ah roda o git sem pedir senha no terminal, e a credencial precisa estar guardada: gh auth setup-git no https, ssh-add no ssh) e repita ah close carrinho; nada foi apagado
```

A tabela e a saída acima são de antes dos ajustes da revisão. Depois deles, a frase do prazo passou a ser `o git não terminou em 20 s (servidor lento ou sem resposta)`, e o `open` com servidor mudo soma até 20 s da consulta, com 80 s no total.

## Revisão independente

Um agente sem o contexto da sessão leu o diff, reproduziu cenários numa cópia da árvore e fez 24 mutações. Ele não achou caminho em que o `close` perca trabalho.

| Achado | Tratamento |
|---|---|
| `fetch` lento, mas em andamento, morria no prazo, e o `open` abria uma frente nova com o nome de uma passada em outra máquina | Corrigido: consulta leve e recusa (tarefa 2). |
| `linhaDoErro` escondia a causa do `ssh` e do `pre-push` atrás da frase genérica do git | Corrigido (tarefa 5). |
| HEAD solto em `origin/develop` com o servidor à frente: recusa que afirmava perda | Corrigido: a base do remoto conta sem consulta. Nos outros ramos que mudaram no servidor, a recusa fala em atualizar as referências, e não em perda. |
| Aviso do `open` falso quando a base não está no servidor | Corrigido: o texto ficou condicional e cita a base não enviada. |
| Ctrl+C deixa o git sem prazo | Mantido como limite. Os textos foram corrigidos. |
| `git()` lançava com prazo fracionado | Corrigido. |
| Seis mutações que os testes não pegavam | Testes novos para as seis. |

## Verificação final

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1741 testes, 1740 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1741 testes, 1740 passaram, 0 falharam, 1 pulados
ok      varredura de termos
```

Código de saída 0. Antes desta rodada a suíte tinha 1716 testes.

## Pendências

- Com uma referência do remoto fora de `refs/heads/` (um refspec de `refs/pull/*`, por exemplo), o HEAD solto nela é sempre recusado, e a saída é guardar num ramo.
- Com o HEAD solto e o ramo da frente fora da base, o `close` faz duas consultas seguidas, e a espera pode somar 40 s.
- Um git que ignora o SIGTERM segura o comando além do prazo. Visto só com um programa falso.
- Os topos confirmados vão na linha de comando. No Windows, com centenas de referências, o limite de tamanho pode ser passado. O efeito é recusa, e não perda. Não ensaiado.
- O `open` sem rede abre uma frente nova mesmo que o nome seja de uma passada em outra máquina. O comportamento é anterior, e o aviso o diz.
