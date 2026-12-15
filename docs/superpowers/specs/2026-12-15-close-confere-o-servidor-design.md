# O `close` confere o ramo remoto no servidor

Data: 15/12/2026. Origem: pendência "Ramo apagado no servidor sem integração", do registro `docs/superpowers/plans/2026-12-14-onboarding-registro.md`, seção "O que continua aberto".

## Problema

Para o `close`, um commit do ramo da frente está a salvo quando está no ramo de integração local ou "no remoto". Hoje, "no remoto" é a referência local `refs/remotes/<remoto>/<ramo>`, lida sem consulta ao servidor. Essa referência fica antiga quando o ramo é apagado no servidor e ninguém roda `git fetch --prune`.

Consequência: com o ramo apagado no servidor sem integração, o `close` aceita o fechamento e apaga o ramo local. Os commits ficam só na referência antiga e somem no próximo `git fetch --prune`.

O caso comum que leva a esse estado é o GitHub apagar o ramo depois do merge do PR. Nesse caso o trabalho foi integrado, mas o `close` não sabe: ele segue pela referência antiga, tenta apagar no servidor um ramo que já não existe e avisa com um comando que não serve.

## Objetivo

O ramo remoto só conta como lugar seguro depois de o servidor confirmar, na execução do próprio `close`, que o ramo existe lá com o topo que esta máquina conhece.

Fora do objetivo:

- consultar o servidor em todo `close`: a frente integrada na base local continua a fechar sem rede;
- tratar a referência antiga na conferência do HEAD solto do worktree (`--remotes=<remoto>`): fica registrado como limite.

## Alternativas

1. **Consulta com `git ls-remote` só quando o ramo remoto decide (escolhida).** A fase 1, sob a trava, calcula se há commits do ramo fora da base que só a referência do ramo remoto guarda. Só nesse caso a fase 2, fora da trava, consulta o servidor. Custo: uma chamada de rede num caminho que hoje não tem nenhuma. Ganho: nenhuma rede nova no caminho comum (merge local).
2. `git fetch --prune <remoto>` no começo do `close`. Atualiza todas as referências, mas mexe no repositório do desenvolvedor antes de qualquer decisão, põe rede em todo fechamento e roda sob a trava ou exige outra fase.
3. Não apagar o ramo local quando o topo só está no ramo remoto. Não perde nada, mas deixa ramo local sobrando em todo fechamento depois do `handoff`, e o nome da frente não abre de novo.

## Comportamento

A consulta roda na fase 2 (rede, fora da trava), antes da conferência do PR e de qualquer comentário nos tickets. Só acontece quando o ramo tem commits fora da base e a referência local do ramo remoto existe. Vale também quando a referência guarda só parte desses commits: a conferência os contou com ela, e a recusa precisa dizer a verdade sobre o servidor.

| Resposta do servidor | O que o `close` faz |
|---|---|
| O ramo existe, com o mesmo topo da referência local | segue; a referência conta como hoje |
| O ramo não existe | a referência não conta: os commits passam pela conferência do PR integrado (a mesma do squash). Com PR de mesmo topo, fecha. Sem PR, recusa, e a recusa diz que o ramo foi apagado no servidor |
| O ramo existe com outro topo | recusa e manda rodar `git fetch <remoto>` e repetir. Depois do fetch a referência local é a do servidor, e a conferência de sempre decide |
| A consulta não roda (rede, acesso, prazo de 20 s) | recusa com o motivo que o git deu; nada é apagado |

A recusa quando a consulta não roda segue a regra que o `close` já tem: conferência que não consegue rodar é recusa, nunca "nada a perder". A conferência do PR no GitHub já se comporta assim.

Na fase 3 (sob a trava, sem rede), a referência do ramo remoto só conta se ainda existe e ainda aponta para o topo que o servidor confirmou na fase 2. Sem consulta na fase 2 (ramo já contido na base), ela não conta: um commit novo que apareça no ramo entre as fases leva à recusa de sempre, e o `close` seguinte consulta.

Com o ramo apagado no servidor e o fechamento provado pelo PR:

- o `close` não tenta apagar o ramo remoto (ele já não existe);
- a referência local antiga sai (`git update-ref -d`) quando o topo dela é o topo do PR, e o nome da frente volta a abrir;
- se a referência tem commits que o PR não levou, ela fica, com aviso e o que fazer.

Com o ramo todo na base local não há consulta antes do fechamento. Nesse caminho, o `push` que apaga o ramo remoto falha quando o ramo já não existe no servidor. Depois da falha, o `close` consulta o servidor e, sem o ramo lá, apaga só a referência antiga, sem aviso. O trabalho dela está integrado: o `push` só é tentado com o topo dela contido na base do remoto ou num PR integrado.

## Onde muda

- `nucleo/lib/git.mjs`: função `ramoNoServidor(remoto, ramo, opções)`, que devolve `{ oid }` (`null` quando o ramo não existe lá) ou `{ falha }`.
- `nucleo/comandos/close.mjs`: fase 1 calcula a dependência do ramo remoto; fase 2 consulta; fase 3 usa só o que foi confirmado.
- `teste/close-servidor.test.mjs`: os casos da tabela, o fechamento sem rede da frente integrada na base e a referência antiga com commits a mais.
- `docs/referencia/comandos.md`, seção do `close`: a consulta, as duas recusas novas e o aviso novo.

## Decisões confirmadas pelo autor

As cinco decisões abaixo foram tomadas sem consulta, em modo autônomo. O autor leu uma de cada vez em 15/12/2026 e manteve todas.

1. Consulta que não roda é recusa (e não "fecha e mantém o ramo local").
2. Topo diferente no servidor é recusa com `git fetch`, sem decidir pela ancestralidade do commit do servidor. O `close` também não roda o `fetch` sozinho.
3. A referência local antiga é apagada pelo `close` quando o topo dela é o do PR.
4. O prazo da consulta é o mesmo do push que apaga o ramo remoto (20 s), fixo, sem troca por variável de ambiente.
5. A prova pelo PR continua a ser a igualdade de topo. Com o PR terminando à frente do ramo local, num commit que só a referência antiga guarda, o `close` recusa e manda trazer o topo do PR, embora nada se perdesse. Antes da mudança esse caso fechava, por contar com a referência antiga.

## Complemento de 15/12/2026

Feito depois das decisões, com registro em [`2026-12-15-close-pendencias.md`](../plans/2026-12-15-close-pendencias.md). As duas escolhas são do agente, para o autor corrigir.

- A consulta (`git ls-remote`) e o push que apaga o ramo remoto rodam com `GIT_TERMINAL_PROMPT=0`. Sem credencial guardada, o git falha na hora, e o `close` recusa (consulta) ou avisa (push), em vez de esperar 20 s por uma senha que o agente não digita. O `init` e as extensões `metodo` e `identidade` já faziam o mesmo nas chamadas de rede deles. O valor é forçado, como lá: quem digita a senha no terminal a cada chamada precisa de um ajudante de credencial do git.
- Com a base ainda não enviada, o `close` continua sem consultar o servidor, para fechar sem rede no caminho comum. O aviso desse caminho passou a dizer o que fazer quando o `git push --delete` responde que o ramo não existe mais no servidor.

## Segundo complemento de 15/12/2026

Feito a pedido do autor ("procure corrigir o que foi encontrado"), com registro em [`2026-12-15-rede-do-git.md`](../plans/2026-12-15-rede-do-git.md).

- O HEAD solto do worktree deixou de contar com a referência local do remoto. Quando só ela guarda commits do HEAD, a fase 2 pergunta ao servidor os topos dos ramos, e só conta a referência confirmada com o mesmo topo. Na fase 3 valem os topos confirmados. A referência da base do remoto conta sem consulta, como na decisão de apagar o ramo remoto.
- O prazo encerra o grupo de processos do git, e não só o git. Vale para toda chamada com prazo.
- Depois do push que estoura o prazo, o `close` não consulta o servidor de novo.
- Os avisos mandam tirar a referência antiga com `git branch -dr <remoto>/<ramo>`, que não toca nas outras referências.
