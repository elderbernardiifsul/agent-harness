# Execução com teste antes do código

Execução é a etapa em que o agente escreve o código de uma mudança. Cada comportamento começa por um teste automatizado que falha. Só depois o agente escreve o código que faz o teste passar. A etapa existe nas trilhas Um commit, Plano de partida e Spec e plano.

Depois da etapa:

- cada comportamento novo ou corrigido tem um teste que falhou antes do código;
- os commits estão no ramo da frente;
- na execução de um plano, o andamento das tarefas e as decisões estão no diário da execução.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| TDD | Desenvolvimento orientado a testes (*test-driven development*): o ciclo de teste que falha, código e limpeza |
| Suíte | O conjunto de testes do projeto |
| Teste de regressão | O teste que reproduz um defeito corrigido e falha se ele voltar |
| Refatoração | A mudança na forma do código sem mudança no comportamento |
| Teste de ponta a ponta | O teste que usa o sistema inteiro, como um usuário faria |

Versão conferida: 0.7.2.

## Desafio tratado

O agente escreve código rápido e pode declarar que ele funciona sem ter executado nada. Um teste escrito depois do código tem outro problema: ele pode confirmar o que o código faz, inclusive o erro.

| Problema | Resposta da etapa |
|---|---|
| Código sem prova de que atende ao pedido | O teste vem do pedido e é escrito antes do código |
| Teste que passaria de qualquer jeito | O agente roda o teste e vê a falha antes de escrever o código |
| Conserto por tentativa, sem a causa | A skill `systematic-debugging` exige a causa antes do conserto |
| Plano longo, com decisões tomadas no caminho | As decisões ficam no diário da execução |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Plano aprovado. Na trilha Um commit, a abertura da frente |
| Entrada | O ticket ou o plano, e o worktree da frente |
| Quem age | O agente. O desenvolvedor responde quando a execução para |
| Saída | Commits no ramo da frente, com os testes |
| Etapa seguinte | Revisão do código. Na trilha Um commit, a verificação |

## Funcionamento

### Ciclo de um comportamento

O ticket 12 da loja relata que o frete perde um centavo. O valor é calculado em centavos, e 1.500 g a R$ 12,91 por quilo dão 1936,5. O código arredonda para baixo. A cliente deveria pagar 1937.

O agente escreve o teste no worktree da frente `frete`, a partir do ticket:

```js
test('o frete arredonda para o centavo mais próximo', () => {
  assert.equal(frete(1500, 1291), 1937);
});
```

Depois, ele roda o teste e lê a falha:

```
$ node --test teste/frete.test.js
✔ o frete de um quilo é o preço por quilo (0.425897ms)
✖ o frete arredonda para o centavo mais próximo (0.541738ms)
…
  1936 !== 1937
```

O motivo da falha importa. Aqui ele é o do ticket: o resultado ficou um centavo abaixo. Uma falha por erro de digitação ou por arquivo ausente não prova nada sobre o arredondamento.

O conserto troca `Math.floor` por `Math.round`. O agente roda o teste do arquivo e, em seguida, a suíte inteira:

```
$ npm test
✔ o frete de um quilo é o preço por quilo (0.447361ms)
✔ o frete arredonda para o centavo mais próximo (0.09651ms)
✔ o total soma preço vezes quantidade (0.454167ms)
…
ℹ pass 3
ℹ fail 0
```

Com a suíte verde, o agente pode refatorar e faz o commit. Estas regras estão na skill `test-driven-development`:

- código escrito antes do teste é apagado e refeito a partir do teste;
- o código é o mínimo para o teste passar;
- protótipo descartável, código gerado e arquivo de configuração podem ficar sem teste, com o acordo do desenvolvedor.

Em tarefa só de texto, o método usa a conferência que o projeto tiver, como um verificador de links. Sem nenhuma, o agente registra no plano que a tarefa é só de texto e não inventa um teste.

### Defeito com causa desconhecida

No frete, a causa estava visível. Quando ela não está, o agente usa a skill `systematic-debugging`, em quatro fases:

1. Achar a causa: ler o erro, reproduzir o defeito e ver o que mudou.
2. Comparar com um trecho parecido que funciona.
3. Formular uma hipótese e testá-la com a menor mudança possível.
4. Escrever o teste de regressão e consertar a causa.

Depois de três consertos que não resolvem, o agente para. Na skill, a repetição é sinal de problema no desenho, que é assunto para o desenvolvedor.

### Execução de um plano

O desenvolvedor escolhe uma das duas formas no fim do [plano](plano.md):

| Item | Por subagentes (`subagent-driven-development`) | Na própria sessão (`executing-plans`) |
|---|---|---|
| Quem escreve o código | Um subagente novo por tarefa, um por vez | A sessão |
| Revisão | Um revisor novo por tarefa, e outro no ramo inteiro | Um revisor novo no ramo inteiro |
| Conserto de achado | Até cinco rodadas por tarefa. As duas últimas usam outro subagente, com modelo mais capaz | Uma passada de consertos, feita pela própria sessão |

Nas duas formas, a execução segue de uma tarefa para a outra sem pedir confirmação. Ela para em quatro casos:

- operação irreversível ou destrutiva;
- ação sensível de segurança;
- efeito fora do worktree da frente;
- plano quebrado a ponto de impedir a continuação.

Nas outras dúvidas, o agente decide, anota e segue.

### Diário da execução

O diário é o arquivo `progress.md`, em `.superpowers/sdd/<plano>/`, dentro do worktree. O Git ignora essa pasta. O trecho abaixo é do plano do cupom. A primeira linha foi gravada por um programa da skill, e a decisão é inventada:

```
Task 1: complete (commits 2b9253b..d5dfe83, tests: node --test teste/cupom.test.js → …)
Task 2: Ruling: a tela mostra o desconto em reais — o formato não está na spec — trocar uma linha se estiver errado
```

A linha com `Ruling:` tem a decisão, o motivo e o custo de voltar atrás. O desenvolvedor lê essas linhas no fim e contesta o que for preciso.

Depois da revisão final, a skill apaga o diário e lista as decisões na última mensagem. Com a extensão `registros` ligada, o agente leva o diário ao ticket em vez de apagá-lo:

```
$ tools/ah registros guardar --frente cupom
Diário de 1 plano guardado em <estado>/loja/registros/as-1; comentado em #15.
```

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| O ganho do TDD pode vir dos ciclos curtos | [Fucci et al., 2017](https://arxiv.org/abs/1611.05994) | Qualidade e produtividade ficaram associadas a ciclos curtos e uniformes. A ordem entre teste e código não teve influência importante. O esforço de refatoração ficou associado a resultados piores | 82 observações de 39 profissionais, sem agentes. Só o resumo foi lido |
| Teste junto do pedido ajuda o modelo | [Mathews e Nagappan, 2024](https://arxiv.org/abs/2402.13521) | Com testes no enunciado, o GPT-4 resolveu mais 12% dos problemas do MBPP e mais 8,5% dos do HumanEval | Dois conjuntos de problemas do tamanho de uma função. Os testes já vinham prontos, e o modelo não os escreveu |
| O agente declara pronto sem testar | [Anthropic, trabalho em várias sessões](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | Sem instrução expressa, o agente marcava funcionalidades como prontas sem o teste de ponta a ponta | Relato do fabricante, com uma aplicação web |
| Recomeçar depois de correções falhas | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Depois de duas correções sem efeito, a recomendação é limpar a conversa e escrever um pedido melhor | Recomendação do fabricante, sem medida de efeito |

O estudo de Fucci et al. contraria em parte a regra da skill. Para pessoas, a ordem importou menos que o tamanho do ciclo. O método mantém o teste antes por outro motivo: a falha confirma que o teste detecta a falta do comportamento. Não foi encontrado estudo que compare as duas ordens com agentes num projeto real.

O limite de três consertos e o de cinco rodadas são escolhas das skills, sem medida publicada.

## Limites

- **O teste pode estar errado.** O agente escreve o teste e o código. Se ele entendeu mal o pedido, os dois concordam no erro. A revisão confere o teste contra o ticket ou a spec.
- **Nenhuma trava exige o teste.** O harness não recusa commit sem teste. A regra depende da skill e da revisão.
- **O teste cobre só o que foi escrito.** Desempenho, uso da tela e segurança pedem outras conferências.
- **O projeto sem testes precisa de uma base.** A primeira tarefa é escolher a ferramenta de testes e escrever um teste.
- **O custo dos subagentes é maior.** Cada tarefa e cada revisão abrem um contexto novo.
- **As decisões do diário são do agente.** Uma decisão de desenho que o desenvolvedor não leu vale até alguém a contestar.

## Conferência

Rode os passos no worktree de uma frente com testes. Troque os nomes pelos do projeto.

1. Confira que os commits da frente têm testes. Os arquivos de teste aparecem na lista:

   ```
   $ git diff --stat develop...HEAD
   ```

2. Confira que o teste falha sem o código. Com tudo commitado, traga de volta a versão anterior do arquivo corrigido e rode o teste. A resposta esperada é a falha:

   ```
   $ git restore --source=develop -- src/frete/frete.js
   $ node --test teste/frete.test.js
   ```

3. Desfaça o passo 2 e rode a suíte. A resposta esperada é nenhuma falha:

   ```
   $ git restore -- src/frete/frete.js
   $ npm test
   ```

4. Durante a execução de um plano, procure as decisões no diário. Depois da revisão final, elas estão no ticket, com a extensão `registros`, ou na última mensagem do agente:

   ```
   $ grep -r "Ruling:" .superpowers/sdd/
   ```

Se o ramo de integração do projeto não é `develop`, troque o nome nos passos 1 e 2.
