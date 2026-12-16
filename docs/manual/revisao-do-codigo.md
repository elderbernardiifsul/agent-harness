# Revisão do código

Revisão do código é a leitura da mudança por um agente que não a escreveu. O revisor compara o código com o plano ou com a spec, procura defeitos e dá um veredito. Ele só lê: os consertos são feitos por quem escreveu o código. A etapa existe nas trilhas com plano. Quando a mudança toca a segurança, há uma segunda revisão, em qualquer trilha.

Depois da etapa:

- cada achado grave ou importante foi corrigido ou contestado com motivo;
- o veredito do revisor permite o merge;
- a revisão de segurança foi feita, ou o motivo da dispensa está no ticket.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Revisor | O subagente aberto só para ler a mudança, sem a conversa de quem a escreveu |
| Achado | Um problema apontado pelo revisor, com o arquivo, a linha e a gravidade |
| Diff | A diferença entre duas versões do código |
| Veredito | A resposta do revisor sobre o merge: sim, não ou com consertos |

Versão conferida: 0.7.2.

## Desafio tratado

Um agente que revisa o próprio trabalho na mesma conversa parte das mesmas suposições. O código que passa nos testes também pode estar errado, porque os testes cobrem só o que alguém lembrou de escrever.

| Problema | Resposta da etapa |
|---|---|
| O autor não vê o próprio erro | Um revisor com contexto novo |
| Código correto, mas diferente do pedido | A comparação com o plano ou a spec |
| Lista longa, sem ordem de importância | Três gravidades e um veredito |
| Permissão que falta, com o teste verde | Uma revisão só de segurança |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Execução |
| Entrada | Os commits da frente e o plano ou a spec |
| Quem age | O revisor lê e aponta. O agente que executou corrige ou contesta |
| Saída | Commits de conserto e o veredito |
| Etapa seguinte | Verificação |

| Trilha | Revisão do código | Revisão de segurança |
|---|---|---|
| Um commit | Não há. O teste e a verificação bastam | Quando a mudança toca uma das superfícies |
| Plano de partida, e Spec e plano | Do ramo inteiro. Na execução por subagentes, também por tarefa | Quando a mudança toca uma das superfícies |

## Funcionamento

### Pedido de revisão

A skill `requesting-code-review` abre um subagente com um texto pronto. Ele recebe três informações: o que foi feito, o que era pedido e os dois commits que delimitam a mudança. A conversa da execução não é enviada.

Para a frente do cupom, os commits são achados assim:

```
$ git merge-base develop feature/cupom
$ git rev-parse feature/cupom
```

### Gravidade e veredito

| Gravidade | Na skill | Tratamento |
|---|---|---|
| Grave | `Critical` | Corrigir já |
| Importante | `Important` | Corrigir antes de seguir |
| Leve | `Minor` | Anotar para depois |

Um resultado para o cupom, com texto inventado e resumido:

```
Important
  src/carrinho/cupom.js:2 — cupom acima de 100% deixa o total negativo.
  Os pontos de revisão do plano pedem que o total nunca fique abaixo de zero.

Minor
  teste/cupom.test.js:4 — a regra não está no nome do teste.

Declined to judge
  O texto mostrado à cliente: ele não está no plano.

Ready to merge: With fixes
```

Na parte `Declined to judge` ficam os pontos que o revisor viu e não avaliou. Cada um pede uma resposta do agente ou do desenvolvedor.

O agente corrige o cupom acima de 100% com um teste novo, pelo mesmo ciclo da [execução](execucao.md). O achado leve fica anotado.

### Achado contestado

O revisor erra. Ele pode apontar como defeito um comportamento que a spec pede. Por isso, o agente confere cada achado no código antes de mudar qualquer linha. Se o achado está errado, ele responde com o motivo e a prova. A prova pode ser um teste que passa ou um trecho da spec. Um conserto baseado num achado errado pode criar um defeito.

### Revisão em cada tarefa

Na execução por subagentes, cada tarefa tem um revisor próprio. Ele confere dois pontos: se o código faz o que o plano pede e se está bem escrito. Depois de cada conserto, um revisor confere só o conserto e os achados abertos. O limite é de cinco rodadas. Passado o limite, a sessão principal decide o que fazer com o achado e anota a decisão no diário.

No fim, outro revisor lê o ramo inteiro. Ele encontra o que só aparece na soma das tarefas, como duas funções que fazem a mesma coisa.

### Revisão de segurança

Antes de integrar, o agente confere se a mudança toca uma destas superfícies:

- entrada externa, como formulário, chamada de outro sistema ou texto de ticket;
- login e sessão do usuário;
- permissão;
- segredo, como senha ou chave de acesso;
- dado pessoal;
- dependência nova;
- execução de comando;
- arquivo enviado pelo usuário;
- configuração do sistema e da integração contínua (CI).

Se toca, um revisor de contexto novo procura o caminho de um ataque, com a skill `seguranca`. Se não toca, o agente escreve no ticket o motivo da dispensa, em uma linha. No frete, ela poderia ser: "Revisão de segurança dispensada: a mudança só altera o arredondamento de um cálculo interno."

A busca automática de segredos e de dependências vulneráveis é assunto do capítulo de segurança, ainda em escrita.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A revisão faz mais que achar defeitos | [Bacchelli e Bird, 2013](https://sback.it/publications/icse2013.pdf) | Achar defeitos era a principal motivação, mas só 14% dos comentários tratavam de defeitos. A revisão trouxe outros ganhos, como conhecimento partilhado e soluções alternativas | Estudo na Microsoft, só com revisores humanos |
| Mudança pequena e revisão rápida | [Sadowski et al., 2018](https://sback.it/publications/icse2018seip.pdf) | A mediana foi de 24 linhas por mudança e menos de 4 horas até o fim da revisão | 9 milhões de mudanças no Google, só com revisores humanos |
| Revisão automática ajuda e custa tempo | [Cihan et al., 2024](https://arxiv.org/abs/2412.18531) | 73,8% dos comentários foram marcados como resolvidos. A duração média do pull request subiu de 5h52min para 8h20min | Uma empresa, 4.335 pull requests, 1.568 deles com revisão automática. A duração variou entre os projetos. Houve comentários errados e irrelevantes. Só o resumo foi lido |
| Teste verde não garante o merge | [METR, 2026](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) | Cerca de metade dos pull requests de agentes aprovados no teste automático não seria aceita pelos mantenedores | Nota de pesquisa com 4 mantenedores de 3 repositórios e 296 pull requests. Os agentes não puderam corrigir depois da revisão |
| Revisor sem a conversa do autor | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Um revisor novo ajuda, porque não viu o raciocínio de quem escreveu. Um revisor a quem se pedem problemas sempre acha algum | Recomendação do fabricante, sem medida de efeito |

Nos dois estudos com pessoas, a revisão também serve ao aprendizado do time. Nenhum deles avaliou a revisão por agente. O autor do harness supõe que parte desse ganho se perde quando só um agente revisa. O método não exige que uma pessoa leia o código de cada frente. O time que quer esse ganho pode integrar por pull request, com revisão humana.

Não foi encontrado estudo que compare, em projetos reais, o revisor de contexto novo com a revisão na mesma conversa.

## Limites

- **O revisor pode repetir o erro do autor.** Autor e revisor costumam usar o mesmo modelo. O contexto é novo, mas o treino é o mesmo.
- **Nenhuma trava exige a revisão.** O `tools/ah close` não confere se ela foi feita. Com a extensão `orquestracao`, o `tools/ah pede-revisao` só avisa.
- **A trilha Um commit não tem revisor.** Uma mudança pequena com efeito grande pode passar. Na dúvida, o desenvolvedor pede a revisão.
- **O revisor só julga o que recebe.** Um plano errado leva a um código errado aprovado.
- **O resultado da revisão fica na conversa.** Na execução de um plano, um resumo vai para o diário. Nos outros casos, o agente precisa anotá-lo no ticket ou no pull request.

## Conferência

Rode os passos 1 e 2 no checkout principal. Troque o nome da frente pelo do projeto.

1. Veja o tamanho da mudança que o revisor vai ler:

   ```
   $ git diff --stat develop...feature/cupom
   ```

2. Veja os nomes dos arquivos e compare-os com a lista de superfícies de segurança:

   ```
   $ git diff --name-only develop...feature/cupom
   ```

3. Confira no ticket uma das duas informações: o resultado da revisão de segurança ou a linha da dispensa:

   ```
   $ gh issue view 15 --comments
   ```

4. Se a execução foi por subagentes e o diário ainda está no worktree, confira nele que cada tarefa tem a linha `complete`:

   ```
   $ grep "complete" .superpowers/sdd/*/progress.md
   ```
