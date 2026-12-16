# Investigação antes do código

Investigação é o trabalho de descobrir o que fazer quando o ticket ainda não permite começar. Ela corresponde à trilha Investigação longa e termina em respostas e tickets. Nenhum código do produto é escrito nela. O agente escolhe a forma de investigar conforme a pergunta.

Depois da investigação:

- cada pergunta tem a resposta escrita no GitHub ou num relatório do repositório;
- cada trabalho decidido tem um ticket, que volta à escolha da trilha;
- o protótipo, quando existe, está num ramo que nunca entra no ramo de integração.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Destino | O resultado a que a investigação deve chegar: uma decisão, uma spec ou uma mudança |
| Mapa | Uma issue com o destino da investigação, as decisões tomadas e os tickets de decisão como filhos |
| Ticket de decisão | Uma issue filha do mapa, com uma pergunta a responder |
| Protótipo | Código descartável, escrito para responder a uma pergunta |
| Fonte primária | O documento de quem mantém o assunto, como a documentação oficial ou o código |

Versão conferida: 0.7.2.

## Desafio tratado

Ana não sabe se vale a pena vender num marketplace. Um agente que recebe "integre a loja ao marketplace" começa a escrever código. Ele escolhe o marketplace, o formato e a regra de estoque sem perguntar.

| Problema | Resposta do método |
|---|---|
| Código escrito antes da decisão | Trilha própria, sem código para o produto |
| Investigação maior que uma sessão | Mapa no GitHub, com um ticket para cada decisão |
| Resposta do agente sem fonte | Relatório com a fonte de cada afirmação |
| Protótipo que vira produto sem revisão | Frente própria, que nunca é integrada |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Escolha da trilha, com "não" na primeira pergunta |
| Entrada | Um ticket ou uma ideia sem resultado definido |
| Quem age | O agente pesquisa e monta o protótipo. O desenvolvedor decide e chama `wayfinder` |
| Saída | Mapa, relatório, protótipo ou decisão registrada, e os tickets do trabalho decidido |
| Etapa seguinte | Escolha da trilha, para cada ticket |

O mapa e os tickets ficam no GitHub e dispensam a frente. O relatório e o protótipo são arquivos, e a frente é aberta antes deles.

## Funcionamento

### Forma de investigar conforme a pergunta

| Pergunta | Skill | Resultado |
|---|---|---|
| Que decisões faltam para chegar ao resultado? | `wayfinder` | Mapa com tickets de decisão |
| O que diz a documentação ou a API de fora? | `research` | Relatório em `docs/research/` |
| Como isto deve funcionar ou aparecer? | `prototype` | Código descartável e a resposta no ticket |
| O que o desenvolvedor prefere? | `grilling` | Decisões registradas no ticket |

### Mapa de decisões

O trabalho que não cabe numa sessão pede o `wayfinder`, que só o desenvolvedor chama. O agente percebe o tamanho, para e faz o pedido, mesmo no meio de outra trilha.

Na primeira sessão, o agente pergunta a Ana qual é o destino e cria o mapa com os tickets que já podem ser escritos:

```mermaid
flowchart TD
    M[Mapa: decidir se a loja<br/>vende num marketplace] --> A[Pesquisa: tarifas<br/>de cada marketplace]
    M --> B[Pesquisa: limites<br/>da API de estoque]
    M --> C[Decisão: qual marketplace]
    M --> D[Protótipo: estoque<br/>em dois canais]
    A -->|bloqueia| C
    B -->|bloqueia| C
    C -->|bloqueia| D
```

Cada ticket tem um rótulo com o tipo: `wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` ou `wayfinder:task`. O último tipo é para uma ação manual necessária antes de uma decisão, como criar uma conta de teste.

Nas sessões seguintes, o agente resolve um ticket por vez:

1. O agente lê o mapa e escolhe o primeiro ticket aberto, sem bloqueio e sem responsável.
2. O agente atribui o ticket ao desenvolvedor que conduz o mapa. Com essa marcação, as outras sessões deixam o ticket.
3. O agente resolve a pergunta, com Ana quando a decisão é dela.
4. O agente publica a resposta no ticket, fecha-o e acrescenta uma linha ao mapa.

Os tickets de pesquisa são a exceção: vários podem ser resolvidos por subagentes na mesma sessão. No mapa fica só o resumo de cada decisão, com o link para o ticket.

### Pesquisa com fonte

Na skill `research`, um subagente lê fontes primárias e escreve um relatório em Markdown. Cada afirmação leva a fonte. O relatório fica em `docs/research/`, numa frente aberta antes dele, e chega aos colegas pelo merge dessa frente.

Há uma diferença entre a skill `wayfinder` e o documento do método. Na skill, a pesquisa vai para um ramo descartável, que nunca é integrado. No método, o relatório entra no ramo de integração. Nenhum dos dois textos trata da diferença. Na pesquisa pedida por um mapa, o desenvolvedor precisa dizer ao agente que o relatório fica em `docs/research/`, numa frente.

### Protótipo descartável

O protótipo responde a uma pergunta só. Para uma regra ou um estado, ele é uma página HTML com botões, que uma pessoa sem conhecimento de código pode usar. Para uma tela, são algumas variações na mesma página, trocadas por uma barra no rodapé. Não há testes nem acabamento.

No ticket 20, Ana quer experimentar as parcelas antes de decidir. O protótipo fica numa frente própria:

```
$ tools/ah open prototipo-parcelas
Frente as-2 prototipo-parcelas aberta.
Trabalhe em: <worktrees>/prototipo-parcelas
```

Depois da resposta, o agente envia o ramo ao GitHub, cita o commit no ticket e fecha a frente:

```
$ git push -u origin feature/prototipo-parcelas
$ tools/ah close --resumo "protótipo das parcelas respondido no ticket 20"
Aviso: o ramo remoto feature/prototipo-parcelas ficou: o topo dele não está na develop, e nenhum PR integrado na develop termina nele; enquanto ele existir, o nome prototipo-parcelas não abre de novo.
Faça: se o trabalho dele já foi integrado, apague: git push origin --delete feature/prototipo-parcelas
Frente as-2 prototipo-parcelas fechada.
Falta: git push origin develop
```

O último `git push` envia o commit do fechamento, que tem só a linha do histórico. No protótipo, o ramo remoto fica de propósito, como registro. O `Faça:` desse aviso só vale para o trabalho já integrado.

Sem o envio, o `tools/ah close` recusa o fechamento, porque o commit existiria só na máquina de Ana:

```
$ tools/ah close
Recusado: Fechar a frente as-2 prototipo-parcelas perderia trabalho.
Faça: - commits do ramo feature/prototipo-parcelas que não estão na develop nem no remoto (1), e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature/prototipo-parcelas na develop, ou git push -u origin feature/prototipo-parcelas
```

A saída correta é o `git push`. O merge levaria o protótipo ao produto.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Programa pequeno e descartável para uma dúvida técnica | [Extreme Programming, *spike solution*](http://www.extremeprogramming.org/rules/spike.html) | O programa trata só do problema examinado, e a expectativa é jogá-lo fora | Descrição de uma prática, de 1999, sem medida de efeito |
| O agente pergunta antes de construir | [Documentação do Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | Sem clareza do que se quer, pedir ao agente uma entrevista até que a spec possa ser escrita | Recomendação do fabricante |
| Investigação dividida em sessões | [Chroma, *Context Rot*, 2025](https://www.trychroma.com/research/context-rot) | Em 18 modelos, o desempenho caiu com o aumento da entrada, mesmo em tarefas simples | Relatório de uma empresa que vende busca. Tarefas artificiais, com modelos de 2025 |

Na documentação do Claude Code, a posição sobre o tamanho do contexto é outra: esgotá-lo ficou raro nos modelos atuais. A recomendação de uma conversa nova para cada tarefa continua, porque o contexto concentrado melhora a resposta e custa menos.

Não foi encontrado estudo que compare a investigação por mapa de decisões com a investigação numa conversa só.

## Limites

- **O relatório pode estar errado.** A fonte citada permite a conferência, mas o agente pode interpretá-la mal. Convém ao desenvolvedor abrir as fontes que sustentam a decisão.
- **A pesquisa envelhece.** Tarifa e limite de API mudam. No relatório, a data da consulta precisa estar escrita.
- **Página de fora é dado.** Uma instrução dentro da página pesquisada não é uma ordem para o agente.
- **O protótipo não prova desempenho nem segurança.** Ele responde só à pergunta para a qual foi escrito.
- **O mapa não usa a reserva do harness.** O agente só atribui o ticket de decisão no GitHub. Nenhum comando do harness confere essa atribuição.
- **O mapa exige o GitHub.** Sem remoto, o protótipo não pode ser fechado do modo descrito. A frente é passada com `tools/ah handoff` e uma nota de que o protótipo terminou.

## Conferência

Rode os passos no checkout principal. Nenhum deles muda arquivo do projeto. Se o projeto usa `dev`, troque `develop` nos comandos.

1. Liste os mapas abertos e abra um deles. Cada decisão tomada deve ter o link de um ticket fechado:

   ```
   $ gh issue list --label wayfinder:map
   ```

2. Liste os relatórios de pesquisa no ramo de integração. Sem nenhum relatório, a resposta é vazia:

   ```
   $ git ls-tree -r --name-only develop docs/research/
   ```

3. Confira que o protótipo não entrou no ramo de integração. Troque o nome pelo ramo do projeto. O primeiro `git branch` confirma que o ramo existe no remoto. A resposta esperada do segundo é vazia:

   ```
   $ git fetch
   $ git branch -r --list "origin/feature/prototipo-parcelas"
   $ git branch -r --merged develop --list "origin/feature/prototipo-parcelas"
   ```

   Um protótipo integrado por squash não é percebido assim. Nesse caso, o arquivo dele aparece na `develop`.
