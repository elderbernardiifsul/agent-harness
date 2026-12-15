# Decisões e pendências do `close` que confere o servidor: plano e registro

Data: 15/12/2026. Origem: [passagem de 15/12/2026](2026-12-15-passagem.md), caminho "confirmar as cinco decisões do `close` e tratar as pendências do registro", escolhido pelo autor. Desenho: `docs/superpowers/specs/2026-12-15-close-confere-o-servidor-design.md`. Registro anterior: [`2026-12-15-close-confere-o-servidor.md`](2026-12-15-close-confere-o-servidor.md).

## Decisões do autor

As cinco decisões do desenho foram levadas ao autor, uma de cada vez. Ele manteve todas.

| Decisão | Resposta do autor |
|---|---|
| 1. Consulta ao servidor que não roda | Recusa, como está. |
| 2. Ramo com outro topo no servidor | Recusa com `git fetch`, como está. |
| 3. Referência antiga com o topo do PR integrado | Apagada pelo `close`, como está. |
| 4. Prazo da consulta | 20 s fixos, o mesmo do push, sem variável de ambiente. |
| 5. PR que termina à frente do ramo local, com o ramo apagado no servidor | Recusa, como está. A prova continua a ser a igualdade de topo. |

A seção do desenho passou a se chamar "Decisões confirmadas pelo autor".

## Pendências do registro anterior

| Pendência | Resultado |
|---|---|
| PR que termina à frente do ramo local | Encerrada pela decisão 5. |
| Prazo de 20 s sem troca por variável | Encerrada pela decisão 4. A constante `PRAZO_DO_PUSH_MS` tem a decisão no comentário. |
| A consulta não desliga o pedido de senha do git | Tratada. Tarefa 1. |
| Aviso com `git push --delete` que falha | Tratada. Tarefa 2. |
| Casos sem teste | Tratada. Tarefa 3. |
| HEAD solto do worktree conferido só com as referências locais | Mantida como limite. Motivo abaixo. |

**HEAD solto.** A conferência do HEAD solto conta com as referências locais de todos os ramos do remoto. Só haveria perda com três condições juntas: commit feito com o HEAD solto, guardado apenas num ramo remoto, e esse ramo apagado no servidor sem integração. Para fechar o caso, o `close` precisaria listar todos os ramos do servidor e refazer a conferência com os confirmados, com uma consulta de rede a mais. O caso não apareceu em uso. O limite continua registrado em `docs/referencia/comandos.md`. A decisão de manter o limite é do agente, para o autor corrigir.

## Tarefas

1. **Sem pedido de senha.** `nucleo/lib/git.mjs` ganhou `semPedidoDeSenha(env)`, que acrescenta `GIT_TERMINAL_PROMPT=0` ao ambiente. O `ramoNoServidor` e o push que apaga o ramo remoto, em `nucleo/comandos/close.mjs`, usam esse ambiente. O `init` e as extensões `metodo` e `identidade` já desligavam o pedido nas chamadas de rede deles, com o valor forçado. Testes que falhavam antes: `ramoNoServidor desliga o pedido de senha do git no terminal` e `a consulta ao servidor e o push que apaga o ramo remoto rodam sem pedido de senha no terminal`. A recusa da consulta que não roda passou a dizer que o `ah close` não pede senha e a indicar `gh auth setup-git` (achado 2 da revisão).
2. **Aviso da base não enviada.** O `Faça:` do aviso ganhou `(se o git responder que o ramo não existe no servidor, ele já foi apagado lá: git fetch --prune origin)`. O `close` continua sem consulta nesse caminho, que é o do merge local e fecha sem rede. Teste que falhava antes: `develop ainda não enviada e ramo já apagado no servidor: o aviso diz o que fazer quando o push --delete falha`. O teste segue o aviso até o fim e abre a frente de novo. As asserções de `teste/close-handoff.test.mjs` e `teste/close.test.mjs` sobre essa frase mudaram junto.
3. **Casos sem teste.** Sete testes novos em `teste/close-servidor.test.mjs`, todos com o ramo apagado no servidor e a referência antiga: frente passada com PR; frente passada que outra máquina retomou, com PR e sem PR; frente sem worktree, com PR e sem PR; `gh` falhando na conferência do PR. O sétimo veio da revisão: com a base não enviada, o `close` não chama `ls-remote`, `push`, `fetch` nem `pull`. Os sete passaram sem mudança de código. A revisão independente conferiu os seis primeiros por mutação: cada um falha com a linha que protege quebrada.
4. **Referência.** `docs/referencia/comandos.md`, seção do `close`: o aviso novo, o prazo fixo, o `GIT_TERMINAL_PROMPT=0` e o limite do `ssh` e do `askpass`.
5. Revisão independente do diff por um agente sem o contexto da sessão.
6. `ferramentas/verifica.mjs` nos dois Node, varredura de termos, commit e merge local na `dev`.

Um teste antigo mudou: `frente integrada na base local fecha sem consultar o servidor` proibia a palavra "servidor" em toda a saída de erro. O aviso novo usa a palavra. O teste passou a exigir um aviso só, o da base não enviada, e nenhum "não consegui".

## Conferência com o comando mudado

Sem ensaio de ponta a ponta (pedido do autor de 14/12): o `close` foi rodado em dois projetos descartáveis do apoio de teste.

Base ainda não enviada, ramo apagado no servidor, referência local antiga. O aviso foi seguido até o fim:

```
$ tools/ah close   (código 0)
Frente as-1 carrinho fechada.
Falta: git push origin develop
Aviso: o ramo remoto feature/carrinho ficou porque a develop ainda não foi enviada (o trabalho dele está só na develop local); enquanto ele existir, o nome carrinho não abre de novo.
Faça: git push origin develop e depois git push origin --delete feature/carrinho (se o git responder que o ramo não existe no servidor, ele já foi apagado lá: git fetch --prune origin)

$ git push origin develop   (código 0)

$ git push origin --delete feature/carrinho   (código 1)
error: unable to delete 'feature/carrinho': remote ref does not exist
error: failed to push some refs to '<pasta>/remoto.git'

$ git fetch --prune origin   (código 0)

$ tools/ah open carrinho   (código 0)
Frente as-2 carrinho aberta.
Trabalhe em: <pasta>/wt/carrinho
```

Servidor http local que responde 401 (pede senha), com os commits só no ramo remoto e sem credencial guardada:

```
$ tools/ah close   (código 1, 129 ms)
Recusado: Não fechei carrinho: há commits do ramo feature/carrinho que não estão na develop, e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe (fatal: could not read Username for 'http://127.0.0.1:<porta>': terminal prompts disabled).
Faça: resolva o que o git descreve (rede, acesso ao remoto origin; o ah close não pede senha no terminal, e a credencial do git precisa estar guardada: gh auth setup-git) e repita ah close carrinho; nada foi apagado
```

A recusa saiu em 129 ms. Antes, o git esperava o nome de usuário no terminal até o prazo de 20 s.

## Revisão independente

Um agente sem o contexto da sessão leu o diff, rodou roteiros descartáveis fora do repositório e fez 16 mutações numa cópia da árvore. Ele não achou caminho em que o `GIT_TERMINAL_PROMPT=0` troque um resultado. As três chamadas de rede do git no `close` passam por `semPedidoDeSenha`. A afirmação sobre o `ssh` e o `askpass` foi conferida na documentação do git e num ensaio com programas falsos.

Achados tratados nesta rodada:

- **Aviso preso ao idioma do git.** A primeira versão do aviso citava a resposta `remote ref does not exist`. Com o git em português, a resposta é outra, e o teste novo falhava com `LANGUAGE=pt_BR`. O aviso passou a dizer "se o git responder que o ramo não existe no servidor", e o teste deixou de conferir o texto do git. As quatro suítes do `close` e do `git` passam com `LANGUAGE=pt_BR`.
- **Recusa sem saída para quem digita a senha.** Com remoto HTTPS que pede senha e sem credencial guardada, a recusa mandava repetir o `close`, que recusava de novo. O `git ls-remote` à mão pedia a senha e funcionava, e nada dizia que o harness tinha desligado o pedido. O `Faça:` passou a dizer que o `ah close` não pede senha e a indicar `gh auth setup-git`. A referência diz o mesmo.
- **Frase da referência sobre o prazo.** "A espera termina no prazo de 20 s" não valia para o push: depois do push sem resposta, o `close` ainda consulta o servidor, e a espera medida foi de 40 s. A frase foi corrigida.
- **Lacunas de teste.** Entraram o valor `GIT_TERMINAL_PROMPT=1` vindo do ambiente, a chamada sem ambiente dado e o teste que prova a ausência de rede com a base não enviada.

Achados registrados e não tratados estão em "Pendências".

## Verificação final

Depois dos consertos da revisão, no ramo `close-pendencias`:

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1716 testes, 1715 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1716 testes, 1715 passaram, 0 falharam, 1 pulados
ok      varredura de termos
Sistema: linux. Windows e macOS não são verificados aqui (o repositório não tem CI).
```

Código de saída 0. Antes desta rodada a suíte tinha 1706 testes. Os dez novos são nove de `teste/close-servidor.test.mjs` e um de `teste/git.test.mjs`.

## Pendências

Tratadas no mesmo dia, a pedido do autor, com registro em [`2026-12-15-rede-do-git.md`](2026-12-15-rede-do-git.md). A lista abaixo fica como histórico.

- A conferência do HEAD solto do worktree continua a ler as referências locais do remoto (ver "HEAD solto", acima).
- O `handoff` (`git push -u`) e o `open` (`git fetch`, em três pontos) também falam com o remoto pelo git sem desligar o pedido de senha e sem prazo. Não foram mexidos: a pendência tratada era a do `close`. O `init` e as extensões `metodo` e `identidade` desligam o pedido com literal próprio, sem usar `semPedidoDeSenha`.
- O pedido do `ssh` (frase-senha, confirmação do servidor) e o de um programa de `askpass` não são desligados pelo `GIT_TERMINAL_PROMPT=0`. Nesses casos, cada chamada espera até o prazo de 20 s.
- Depois do push que estoura o prazo, o `close` ainda consulta o servidor, e a espera soma 40 s. O aviso desse push traz `spawnSync git ETIMEDOUT`, e não "o servidor não respondeu em 20 s". Os dois comportamentos são anteriores a esta rodada. Sem troca do prazo por variável (decisão 4), o teste do caso levaria 20 s.
- O prazo encerra o git, mas não o processo que ele chamou (`ssh` ou `askpass`), que pode continuar vivo. Visto pela revisão com programas falsos; não ensaiado com `ssh` de verdade.
- `ramoNoServidor` procura a linha `fatal:` ou `error:` do git. Com o git em português, a linha de erro começa por `erro:`, e a recusa mostra a primeira linha da saída, que pode ser um aviso do `ssh`.
- O `git fetch --prune <remoto>` dos avisos tira todas as referências antigas do remoto, e não só a da frente. `git branch -dr <remoto>/<ramo>` tiraria só ela. Os três avisos do `close` usam o `fetch --prune`; nenhum foi trocado.
- Os testes com git espião procuram o git real em três caminhos fixos e falham, em vez de pular, numa máquina com o git noutro lugar. O padrão já existia no arquivo.
