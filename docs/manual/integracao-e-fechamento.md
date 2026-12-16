# Integração e fechamento

Integração é o merge do ramo da frente no ramo de integração, feito no checkout principal. Fechamento é a retirada da frente com `tools/ah close`: o comando confere se algum trabalho se perderia, libera o ticket e apaga o worktree e o ramo. A etapa existe em todas as trilhas, e publicar é outra etapa.

Depois da etapa:

- o código da frente está no ramo de integração, na máquina e no GitHub;
- o ticket está sem a reserva, com o comentário de fechamento;
- o worktree e o ramo da frente não existem mais;
- o histórico das frentes tem uma linha nova.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Merge | A junção de um ramo em outro |
| Reintegração | O merge do ramo de integração no worktree da frente, antes do merge final |
| Squash | A forma de integrar um pull request que junta os commits dele num só |
| Histórico das frentes | O arquivo `docs/agents/historico-das-frentes.md`, com uma linha por frente fechada |

Versão conferida: 0.7.2.

## Desafio tratado

O trabalho terminado num ramo ainda não chegou ao time. Quanto mais tempo ele espera, mais o ramo de integração muda. Depois do merge, sobra outro problema: ramos e worktrees antigos se acumulam, e ninguém sabe quais podem ser apagados.

| Problema | Resposta da etapa |
|---|---|
| Ramo antigo, com conflitos | Reintegração antes do merge, e merge logo depois da verificação |
| Frentes que passam sozinhas e falham juntas | Testes depois do merge |
| Worktree apagado com trabalho dentro | O `close` recusa e lista o que se perderia |
| Ticket que continua reservado | O `close` retira a reserva |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Verificação |
| Entrada | A frente revisada e verificada, com tudo commitado |
| Quem age | O agente integra e fecha a frente. O time define quem fecha o ticket |
| Saída | Um commit de merge e um commit de histórico no ramo de integração |
| Etapa seguinte | Publicação, só com ordem do desenvolvedor |

## Funcionamento

### Sequência

```mermaid
flowchart LR
    P[Pull no<br/>checkout principal] --> A[Reintegração<br/>no worktree] --> B[Testes<br/>no worktree]
    B --> C[Merge no<br/>checkout principal]
    C --> D[Testes]
    D --> E[Push]
    E --> F[tools/ah close]
    F --> G[Push do<br/>histórico]
```

A frente do frete está verificada. No checkout principal, o agente atualiza o ramo de integração, porque outra pessoa pode ter enviado uma frente. Depois, leva esse ramo ao worktree e roda os testes:

```
$ git pull origin develop
…
$ git -C <worktrees>/frete merge develop
Already up to date.
```

A resposta indica que o worktree já tinha tudo o que está no ramo de integração. Se houver conflito, ele é resolvido no worktree, onde não atrapalha as outras sessões.

No checkout principal, o agente faz o merge, roda os testes e envia:

```
$ git merge --no-ff feature/frete -m "Merge da frente frete (#12)"
Merge made by the 'ort' strategy.
 src/frete/frete.js  | 2 +-
 teste/frete.test.js | 3 +++
$ npm test
…
$ git push origin develop
```

Com `--no-ff`, o Git sempre cria um commit de merge. A frente inteira pode ser desfeita a partir dele. O push no ramo de integração não publica nada: o teste do cliente usa o ramo `stage`, e a produção usa o `main`.

Por fim, o agente fecha a frente e envia o commit do histórico:

```
$ tools/ah close --resumo "arredondamento do frete"
Frente as-2 frete fechada.
Falta: git push origin develop
$ git push origin develop
```

O histórico do ramo fica assim:

```
$ git log --oneline --first-parent -3
31b2722 docs(frentes): fecha as-2 frete
c1071ae Merge da frente frete (#12)
01194cd chore: loja com o harness e o método
```

### Passos do fechamento

1. Confere commits fora do ramo de integração, mudanças sem commit, arquivos ignorados e operação do Git em andamento.
2. Comenta no ticket e retira a reserva: o responsável e o rótulo `em-andamento`.
3. Remove o worktree e o ramo local. O ramo no GitHub também sai, quando o conteúdo dele já está integrado.
4. Grava a linha no histórico das frentes, com um commit.

A linha do frete no histórico:

```
- 2026-12-16 · as-2 · frete · @ana-souza · #12 · arredondamento do frete
```

O `close` não fecha o ticket. Na [orquestração](orquestracao.md), a orquestradora o fecha depois do push. Nos outros casos, o time define quem fecha. O comentário com o commit do merge ajuda quem vai conferir.

### Recusas do fechamento

**Frente sem merge e sem envio.** O commit ainda não está em lugar seguro:

```
$ tools/ah close frete
Recusado: Fechar a frente as-2 frete perderia trabalho.
Faça: - commits do ramo feature/frete que não estão na develop nem no remoto (1), e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature/frete na develop, ou git push -u origin feature/frete
    e9661a6 fix(frete): arredonda para o centavo mais próximo
```

**Arquivos ignorados pelo Git.** O worktree pode ter dependências instaladas ou um arquivo de configuração. O Git não os guarda, e o comando pede uma decisão:

```
Faça: - itens ignorados no worktree (1; pasta inteira conta como um), que o git não guarda; saída: copie o que importa de <worktrees>/rodape-novo, ou repita com --descartar-ignorados
    node_modules/
```

A opção `--descartar-ignorados` apaga esses itens. Ela só é usada depois da leitura da lista.

**Comando dentro do worktree.** O fechamento apaga a pasta da frente. Por isso, ele só roda no checkout principal.

### Integração por pull request

O time pode integrar por pull request no GitHub, para ter revisão humana ou a integração contínua (CI) antes do merge. O `close` reconhece esse caso, inclusive com squash, que troca os commits do ramo por um commit novo:

```
$ tools/ah close --resumo "rodapé"
Frente as-3 rodape fechada.
O PR #31 integrou o ramo feature/rodape na develop.
Falta: git push origin develop
```

O `close` grava o histórico no ramo de integração da máquina, que ainda não tem o commit do pull request. Por isso, o agente roda `git pull origin develop` antes do push. O comando avisa quando esse passo falta.

O comando compara o último commit do ramo local com o último commit do pull request. Se a máquina tem um commit a mais, ele recusa.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Integrar pelo menos uma vez por dia | [DORA, integração contínua](https://dora.dev/capabilities/continuous-integration/) | Os testes rodam a cada integração, em até cerca de dez minutos, e a falha é corrigida na hora | Recomendação apoiada nos relatórios do DORA, que não foram lidos |
| O conflito de merge é frequente | [Ogenrwot e Businge, 2026](https://arxiv.org/abs/2604.03551) | 27,67% de mais de 107 mil pull requests de agentes tiveram conflito | Conflito de texto, medido por simulação. Só o resumo foi lido |
| Testar contra a versão mais nova | [GitHub, fila de merge](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) | A fila confere cada pull request sobre a versão mais nova do ramo de destino | Definição da ferramenta. Só em repositório de organização |
| Commit de merge sempre criado | [Documentação do Git, `git merge`](https://git-scm.com/docs/git-merge) | Com `--no-ff`, o merge cria um commit mesmo quando o Git poderia só avançar o ramo | Definição da ferramenta |

A reintegração com testes tem o mesmo objetivo da fila de merge do GitHub. A diferença é que o harness não a executa: ela é um passo do agente.

O merge local no ramo de integração, sem pull request, é escolha do autor do harness. Nenhuma das fontes compara as duas formas para times com agentes.

## Limites

- **Duas integrações podem se cruzar.** Duas sessões da mesma máquina usam o mesmo checkout principal. Convém fechar uma frente por vez. Entre máquinas, o GitHub recusa o push de quem está atrasado. A saída é outro `git pull`, com os testes de novo.
- **O `close` não exige o merge.** Se os commits estão no ramo enviado ao GitHub, nada se perde, e a frente fecha sem integração. O comando só avisa que o ramo remoto ficou.
- **O `close` não roda os testes.** Ele confere perda de trabalho. Um merge que quebrou o projeto é fechado do mesmo jeito.
- **O comando não envia o ramo de integração.** Os dois pushes são passos do agente. Sem eles, o time não recebe o código.
- **Conflito de sentido não aparece no merge.** O Git junta duas mudanças incompatíveis em arquivos diferentes. O erro só aparece no teste.
- **Sem rede, o ticket fica atrasado.** O comentário de fechamento espera numa fila. O próximo comando com rede o envia.
- **Desfazer é manual.** O `git revert -m 1 <commit do merge>` desfaz a frente no código. O ticket e uma migração já aplicada no banco pedem outro tratamento.

## Conferência

Rode os passos no checkout principal, depois de fechar uma frente. Troque os nomes pelos do projeto.

1. Confira os dois commits da frente, o do merge e o do histórico:

   ```
   $ git log --oneline --first-parent -3
   ```

2. Confira que nada ficou sem push. A resposta esperada é vazia:

   ```
   $ git fetch origin
   $ git log --oneline origin/develop..develop
   ```

3. Confira que o worktree e o ramo saíram. O nome da frente não deve aparecer:

   ```
   $ git worktree list
   $ git branch -a
   ```

4. Confira a linha no histórico:

   ```
   $ tail -n 1 docs/agents/historico-das-frentes.md
   ```

5. Confira que o ticket não tem mais o rótulo `em-andamento`:

   ```
   $ gh issue view 12
   ```

Se o ramo de integração do projeto não é `develop`, troque o nome no passo 2.
