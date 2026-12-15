# O `close` confere o ramo remoto no servidor: plano e registro

Data: 15/12/2026. Desenho: `docs/superpowers/specs/2026-12-15-close-confere-o-servidor-design.md`. Origem: pendência "Ramo apagado no servidor sem integração", de `docs/superpowers/plans/2026-12-14-onboarding-registro.md`.

A ordem do autor foi "vamos prosseguir com desenvolvimento". Com a 0.6.0 publicada, a #3 à espera do ensaio dele e a #5 à espera da versão beta, esta pendência era o único item de desenvolvimento em aberto. A correção sugerida no registro (`git ls-remote`) foi a adotada. As decisões tomadas sem consulta estão no fim do desenho, para o autor corrigir.

## Tarefas

1. Testes primeiro: `teste/close-servidor.test.mjs`, com sete casos na primeira rodada (cinco falhavam no código antigo) e onze ao fim, e quatro casos de `ramoNoServidor` em `teste/git.test.mjs`. O primeiro caso reproduz o defeito: o `close` saía com código 0 e apagava o ramo local com o ramo apagado no servidor.
2. `nucleo/lib/git.mjs`: função `ramoNoServidor`.
3. `nucleo/comandos/close.mjs`: a fase 1 calcula os commits do ramo fora da base quando a referência do ramo remoto existe; a fase 2 consulta o servidor; a fase 3 conta com a referência só no topo confirmado; a referência antiga sai quando o PR levou tudo.
4. `docs/referencia/comandos.md`, seção do `close`: item "Ramo remoto conferido no servidor", fases, três linhas na tabela de recusas.
5. Revisão independente do diff por um agente sem o contexto da sessão.
6. `ferramentas/verifica.mjs` nos dois Node, varredura de termos, commit e merge local na `dev`.

## Conferência com o comando mudado

Sem ensaio de ponta a ponta (pedido do autor de 14/12): o `close` foi rodado em três projetos descartáveis do apoio de teste.

Ramo apagado no servidor, sem integração, com a referência local antiga:

```
$ tools/ah close   (código 1)
Recusado: Fechar a frente as-1 carrinho perderia trabalho.
Faça: - commits do ramo feature/carrinho que não estão na develop nem no remoto (1), porque o ramo foi apagado no servidor (a referência origin/feature/carrinho desta máquina é antiga), e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature/carrinho na develop, ou git push -u origin feature/carrinho
    bdd9ac8 feat: soma do carrinho
```

O ramo local continuou lá depois da recusa.

Ramo apagado no servidor depois do squash do PR, sem `git fetch --prune`:

```
$ tools/ah close   (código 0)
Frente as-1 carrinho fechada.
O PR #12 integrou o ramo feature/carrinho na develop.
A develop local ainda não tem o commit do PR; antes do push, traga-o: git pull origin develop
Falta: git push origin develop
```

A referência `origin/feature/carrinho` não existia mais depois do fechamento. Antes da mudança, esse caminho terminava com o aviso de que o ramo remoto não tinha sido apagado.

Servidor fora do alcance, com os commits só no ramo remoto:

```
$ tools/ah close   (código 1)
Recusado: Não fechei carrinho: há commits do ramo feature/carrinho que não estão na develop, e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe (fatal: '<pasta>/nao-existe.git' does not appear to be a git repository).
Faça: resolva o que o git descreve (rede, acesso ao remoto origin) e repita ah close carrinho; nada foi apagado
```

## Revisão independente

Um agente sem o contexto da sessão leu o diff e o `close.mjs` inteiro e rodou roteiros descartáveis fora do repositório. Ele não achou caminho em que o `close` apague o ramo local ou a referência deixando commits sem referência nem integração provada. Conferiu também, por mutação, que o teste da consulta fora da trava não é vazio.

Achados tratados nesta rodada, cada um com teste que falhava antes:

- **Fase 3 sem teste.** Com a linha da fase 3 de volta ao comportamento antigo, os sete testes passavam. Teste novo: o ramo avança para a referência antiga entre a consulta e a última fase, e o `close` recusa.
- **Ramo todo na base local, com a referência antiga.** É o caso do PR integrado por commit de merge, com o ramo apagado pelo GitHub e a base já trazida. O `close` fechava com um aviso cujos comandos falhavam (`git push origin --delete` de um ramo que não existe), e o `open` recusava o nome. Agora, depois da falha do push, o `close` consulta o servidor e apaga a referência antiga.
- **Cobertura parcial pela referência.** Com um commit só local além dos que a referência guarda, a fase 2 não consultava o servidor. A recusa mandava um `git push --force-with-lease` que o git rejeita, e contava só os commits fora da referência. Agora a consulta vale sempre que a conferência contou com a referência.
- **Motivo da falha da consulta.** A recusa mostrava a primeira linha do erro, que pode ser um aviso do ssh. Agora mostra a linha `fatal:` ou `error:` do git. No prazo vencido, diz `o servidor não respondeu em 20 s`.
- **Resultado do `git update-ref -d` ignorado.** Agora a falha vira aviso, com `Faça: git fetch --prune <remoto>`.
- **Recusas novas sem a nota do comentário.** As duas recusas novas da fase 2 dizem agora quando os tickets já receberam o comentário de fechamento.

A mensagem da recusa por falta de resposta do servidor mudou de "só estão no ramo remoto" para "há commits … e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe", porque a consulta passou a valer também na cobertura parcial.

Achados registrados e não tratados estão em "Pendências".

## Verificação final

Depois dos consertos da revisão, no ramo `close-confere-o-servidor`:

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1706 testes, 1705 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1706 testes, 1705 passaram, 0 falharam, 1 pulados
ok      varredura de termos
Sistema: linux. Windows e macOS não são verificados aqui (o repositório não tem CI).
```

Código de saída 0. Antes da mudança a suíte tinha 1691 testes; os 15 novos são os onze de `teste/close-servidor.test.mjs` e os quatro de `ramoNoServidor`.

## Pendências

- A conferência do HEAD solto do worktree (`git log HEAD --not --branches --remotes=<remoto>`) ainda lê as referências locais do remoto, sem consulta ao servidor. Motivo de não tratar: exigiria consultar todos os ramos do remoto; o caso (commit do HEAD solto que só existe num ramo remoto apagado) não apareceu em uso. Está registrado como limite em `docs/referencia/comandos.md`.
- PR que termina à frente do ramo local, num commit que só a referência antiga guarda, com o ramo apagado no servidor: o `close` recusa e manda trazer o topo do PR (`git fetch <remoto> pull/<n>/head`), embora nada se perdesse. Antes fechava, por contar com a referência antiga. Motivo de não tratar: aceitar o PR por ancestralidade muda a regra da prova (igualdade de topo), que a referência e o `apagarRamoDoPr` assumem. Decisão do autor.
- Com a base ainda não enviada e a referência antiga, o aviso "a develop ainda não foi enviada" manda um `git push <remoto> --delete` que falha. O `close` não consulta o servidor nesse caminho, para continuar a fechar sem rede. Está registrado como limite em `docs/referencia/comandos.md`.
- Sem teste: frente passada ou fechamento só local com o ramo apagado no servidor; frente sem worktree nesse caso; o caminho apagado com o `gh` falhando. A revisão os leu no código e não achou defeito.
- O prazo da consulta (20 s) não tem troca por variável de ambiente, e o teste do prazo é o de `ramoNoServidor`, com 0,3 s.
- A consulta `git ls-remote` não desliga o pedido de senha do git no terminal; o prazo de 20 s a encerra. O push que apaga o ramo remoto já tinha o mesmo comportamento.

Em 15/12/2026 o autor confirmou as cinco decisões do desenho, e estas pendências foram tratadas ou mantidas como limite. O resultado de cada uma está em [`2026-12-15-close-pendencias.md`](2026-12-15-close-pendencias.md).
