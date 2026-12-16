# Verificação e critério de pronto

Verificação é a execução dos comandos que provam que o trabalho atende ao pedido. O agente roda o comando, lê a saída e só então declara o resultado. Uma tarefa está pronta quando o comando e a saída estão no ticket ou no pull request. A etapa existe em todas as trilhas.

Depois da etapa:

- cada requisito do ticket, da spec ou do plano tem uma conferência executada;
- o comando e a saída estão num lugar que outra pessoa consegue ler;
- os textos que descrevem o comportamento mudado estão atualizados.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Evidência | O comando executado e a saída dele, cortada no que for longo |
| Código de saída | O número que um comando devolve ao terminar. O valor 0 indica sucesso |
| Árvore | O identificador do Git para o conteúdo completo de um commit |
| Prova | O registro de que um teste passou numa árvore, gravado pela extensão `prova` |
| Teste de ponta a ponta | O teste que usa o sistema inteiro, como um usuário faria |

Versão conferida: 0.7.2.

## Desafio tratado

O agente pode escrever "os testes passam" sem ter rodado os testes. A frase vem com o mesmo tom, seja ela verdadeira ou não. Quem lê não tem como distinguir os dois casos sem a saída do comando.

| Problema | Resposta da etapa |
|---|---|
| Afirmação sem execução | Comando rodado depois da última mudança, com a saída lida |
| Teste verde, com requisito esquecido | Conferência item a item contra o pedido |
| Documento com o comportamento antigo | A documentação muda no mesmo trabalho |
| Teste demorado repetido sem necessidade | A prova por árvore, com a extensão `prova` |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Revisão do código. Na trilha Um commit, a execução |
| Entrada | Os commits da frente e a lista do que foi pedido |
| Quem age | O agente roda e registra. O desenvolvedor lê a evidência |
| Saída | Um comentário no ticket ou no pull request, com comando e saída |
| Etapa seguinte | Integração e fechamento |

A verificação ocorre também dentro de outras etapas. Cada tarefa do plano termina com uma, e os testes rodam de novo depois do merge.

## Funcionamento

### Evidência para cada afirmação

A skill `verification-before-completion` pede quatro passos antes de qualquer "pronto":

1. Escolher o comando que prova a afirmação.
2. Rodar o comando inteiro.
3. Ler a saída e o código de saída.
4. Comparar a saída com o que será afirmado.

| Afirmação | Evidência | O que não basta |
|---|---|---|
| Os testes passam | A saída da suíte, com zero falhas | Uma execução anterior à última mudança |
| O defeito foi corrigido | O teste que reproduz o defeito passa | O código mudou |
| O programa compila | O código de saída 0 da compilação | O verificador de estilo passou |
| O subagente terminou | O diff no ramo da frente | O relato do subagente |
| O pedido foi atendido | A lista de requisitos, item a item | Os testes passam |

Os testes cobrem o que foi escrito neles. Um requisito sem teste só aparece na comparação com o ticket ou com a spec.

### Registro no ticket

O agente comenta a evidência no ticket do frete. O texto é um exemplo inventado, com a saída real dos testes:

````
Verificação da frente frete, commit e9661a6.

- Frete de 1.500 g a R$ 12,91 por quilo: R$ 19,37. Teste "o frete arredonda para o centavo mais próximo".

```
$ npm test
ℹ tests 3
ℹ pass 3
ℹ fail 0
```

Documentação: o README não cita o arredondamento, e nada mudou nele.
Revisão de segurança dispensada: a mudança só altera um cálculo interno.
````

Outra pessoa pode trazer o commit citado e repetir o comando.

### Documentação no mesmo trabalho

Se o comportamento mudou, o agente procura os textos que o descrevem: README, guia, referência e `AGENTS.md`. Cada um é atualizado na mesma frente, com a skill `documentar`. Um texto desatualizado leva o próximo agente a seguir a regra antiga.

### Prova por árvore

Um teste de ponta a ponta pode levar muitos minutos. Depois do merge de uma frente, o conteúdo do ramo de integração pode ser idêntico ao que já foi testado no worktree. Isso acontece quando nenhuma outra frente entrou no meio.

Com a extensão `prova` ligada, o agente grava a prova na frente já atualizada com o ramo de integração:

```
$ tools/ah prova testes
…
Prova gravada: testes na frente as-2 frete, árvore 4679045 (commit e9661a6).
```

Depois do merge, ele confere se o ramo de integração tem a mesma árvore:

```
$ tools/ah prova --confere develop
Árvore 4679045 de develop provada pela frente as-2 frete (testes, commit e9661a6, em 2026-12-16T16:13:05.237Z): não precisa repetir o teste.
```

Se outra frente entrou no meio, a árvore é outra. O comando sai com código 3 e manda rodar o teste:

```
Árvore c5c39eb de develop: nenhuma prova. Rode o teste.
```

A gravação é recusada quando há mudança fora do commit. O teste que falha não grava nada.

### Critério de pronto do projeto

O método fixa o mínimo: comando e saída. O time pode exigir mais, como uma captura de tela nas mudanças de interface ou um teste de desempenho. Essa regra fica no `AGENTS.md` do projeto, que todo agente lê no começo da sessão.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| O agente precisa de uma conferência que ele mesmo rode | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | A recomendação é pedir a evidência, como o comando e a saída, no lugar da afirmação de sucesso | Recomendação do fabricante, sem medida de efeito |
| O agente declara pronto cedo demais | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | Sem instrução expressa, o agente não percebia que a funcionalidade falhava de ponta a ponta | Relato do fabricante, com uma aplicação web |
| Teste verde não basta | [Wang, Pradel e Liu, 2025](https://arxiv.org/abs/2503.15223) | 7,8% das soluções contadas como corretas falhavam na suíte completa dos desenvolvedores | Correções de agentes para defeitos de projetos abertos, no conjunto SWE-bench Verified. Foram lidos o resumo e a seção desse resultado |
| Critério de pronto igual para o time | [Guia do Scrum, 2020](https://scrumguides.org/scrum-guide.html) | O trabalho que não atende à definição de pronto não pode ser entregue | Definição de um método de gestão, sem medida |
| Testes rápidos e confiáveis | [DORA, automação de testes](https://dora.dev/capabilities/test-automation/) | A recomendação é ter resposta dos testes em menos de dez minutos | Recomendação apoiada nos relatórios do DORA, que não foram lidos |

Não foi encontrado estudo que meça quanto a exigência de comando e saída reduz as afirmações falsas de agentes.

## Limites

- **A evidência pode ser inventada.** O agente pode colar uma saída que não existiu. O commit no comentário permite a repetição, e a extensão `prova` grava o resultado por programa.
- **Nenhuma trava exige a verificação.** O `tools/ah close` só confere perda de trabalho.
- **O teste pode não cobrir o pedido.** A conferência item a item depende de um ticket ou de uma spec com requisitos claros.
- **A prova não cobre o ambiente.** Com outra versão do banco ou do sistema, o mesmo conteúdo pode dar outro resultado.
- **A prova não vale depois do fechamento.** O commit do histórico muda a árvore do ramo de integração.
- **A prova é da máquina.** O registro fica no estado local do harness. Outro computador não o vê.
- **A saída pode ter dado sensível.** O agente corta senha, chave e dado pessoal antes de comentar no ticket.

## Conferência

Rode os passos no worktree de uma frente. Troque o comando de teste pelo do projeto.

1. Rode a suíte e veja o código de saída. A resposta esperada é `0`:

   ```
   $ npm test; echo $?
   ```

2. Confira no ticket o comando e a saída:

   ```
   $ gh issue view 12 --comments
   ```

3. Procure nos textos do projeto o comportamento que mudou. Troque a palavra pela da mudança:

   ```
   $ git grep -n -i "frete" -- "*.md" ":!.harness" ":!.claude"
   ```

4. Com a extensão `prova` ligada e tudo commitado, peça ao agente da frente que grave uma prova. Só a sessão dona da frente pode gravá-la. A resposta contém `Prova gravada`:

   ```
   $ tools/ah prova testes -- npm test
   ```

5. No checkout principal, confira a prova depois do merge e antes do `tools/ah close`. O fechamento grava um commit no histórico, e a árvore muda. O código `0` indica que a árvore é a mesma, e o `3`, que o teste precisa rodar:

   ```
   $ tools/ah prova --confere develop; echo $?
   ```
