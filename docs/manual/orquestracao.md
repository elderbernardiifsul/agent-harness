# Orquestração de várias frentes

Na orquestração, uma só sessão distribui vários tickets a subagentes e a outras sessões. A sessão orquestradora escolhe os tickets prontos, entrega cada um a quem executa, confere o resultado e faz o merge. Ela não escreve o código das tarefas e não publica sem ordem. A etapa é opcional e usa a extensão `orquestracao`.

Depois de uma rodada:

- cada frente foi integrada e fechada, ou está passada, com o motivo anotado;
- as decisões que cabem ao desenvolvedor estão num ticket só;
- o relatório da rodada está nesse mesmo ticket.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Orquestradora | A sessão que distribui os tickets e confere as entregas |
| Executor | O subagente ou a sessão que faz o trabalho de uma frente |
| Ticket de decisões | O ticket com as perguntas ao desenvolvedor, cada uma com a decisão padrão já aplicada |
| Candidato | Um ticket aberto, com o rótulo de pronto, sem bloqueio, sem frente e sem decisão pendente |

Versão conferida: 0.7.2.

## Desafio tratado

Com muitos tickets prontos, o desenvolvedor passa o dia entregando trabalho às sessões e conferindo respostas. Se um agente faz essa distribuição sem regra, surgem outros problemas.

| Problema | Resposta da etapa |
|---|---|
| Ticket bloqueado ou já começado é escolhido | `tools/ah candidatos` separa os livres e lista os outros com o motivo |
| Instrução curta demais, e o executor sai do combinado | Um texto fixo de 11 itens, copiado inteiro |
| Entrega aceita só pela palavra do executor | A orquestradora roda os testes e lê os commits |
| Pergunta ao desenvolvedor parada numa sessão | O ticket de decisões, com um padrão aplicado |
| Pedido malicioso escrito num ticket público | O texto de quem não tem acesso ao repositório é tratado só como informação |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Triagem, com tickets no rótulo `ready-for-agent` |
| Entrada | Tickets independentes, que mudam arquivos diferentes |
| Quem age | O desenvolvedor pede a orquestração e responde às decisões. A orquestradora distribui. Os executores fazem o trabalho |
| Saída | Frentes integradas e o relatório |
| Etapa seguinte | Publicação, quando o desenvolvedor a ordena |

A orquestração repete o fluxo de uma frente para cada ticket. As etapas de execução, revisão, verificação e fechamento continuam as mesmas.

## Funcionamento

O desenvolvedor pede ao agente: "Orquestre os tickets prontos." O agente carrega a skill `orquestrar`, com o roteiro da rodada.

### Começo da rodada

Toda sessão começa como executora, com uma frente só. A mudança de papel permite várias:

```
$ tools/ah papel orquestrador
Sessão ana-orq: orquestrador.
```

A orquestradora confere o quadro e roda `tools/ah sweep`, que lista o que ficou fora do lugar. Depois, abre o ticket de decisões ou retoma o da rodada anterior.

### Escolha dos tickets

```
$ tools/ah candidatos
Candidatos (rótulo ready-for-agent, sem "A decidir"):
#20 Pagamento parcelado
Fora:
#19 Frete grátis por região: "A decidir" num comentário de carla-dias
#18 Aviso de estoque baixo: com o rótulo em-andamento (frente em outra máquina?)
#17 Página de ajuda: sem o rótulo ready-for-agent
```

O comando dá os dados, e a orquestradora decide. Ela deixa de fora o ticket que depende do desenvolvedor e o que mexeria nos arquivos de uma frente aberta. Um ticket sem o rótulo não é mudado por ela: ele vira uma linha no ticket de decisões.

Uma linha do ticket de decisões, com texto inventado:

```
- Ticket 20: qual é o número máximo de parcelas? Apliquei 10, o limite do contrato atual.
  Troca numa constante se a resposta for outra.
```

Sem resposta, vale o padrão aplicado. Publicação, credencial, custo e decisão de desenho sempre esperam a ordem do desenvolvedor.

### Entrega a quem executa

| Executor | Como a frente é aberta | Cuidado |
|---|---|---|
| Subagente da orquestradora | `tools/ah open parcelado --tickets 20` | O harness não separa o subagente das outras frentes da mesma sessão |
| Outra sessão, já aberta | `tools/ah open estoque-minimo --para ana-ocio` | Só a sessão dona mexe na frente. No fim, ela passa a frente com `tools/ah handoff` |

```
$ tools/ah open estoque-minimo --para ana-ocio
Frente as-8 estoque-minimo aberta.
Dona: sessão ana-ocio (aberta por esta sessão).
Trabalhe em: <worktrees>/estoque-minimo
```

O executor recebe o texto de `executor.md`, que fica na pasta da skill. Entre os itens estão trabalhar só no worktree dado, escrever o teste primeiro e deixar o merge com a orquestradora. No fim, o executor informa os commits e a saída dos testes.

Com a extensão `modelo` ligada, o modelo de cada subagente vem do nível marcado no plano, traduzido por `tools/ah modelo <nível>`. Sem nível marcado, vale `medio`.

### Conferência e fechamento

A orquestradora não aceita "pronto" sem comando e saída. Ela lê os commits e roda os testes no worktree. Em seguida, confere se a mudança pede um revisor novo:

```
$ tools/ah pede-revisao feature/parcelado
feature/parcelado pede revisão: toca src/pagamento/parcelas.js (extensoes.orquestracao.revisao).
$ tools/ah pede-revisao feature/ajuda
feature/ajuda não pede revisão: nenhum arquivo do diff casa com extensoes.orquestracao.revisao.
```

O projeto lista em `extensoes.orquestracao.revisao` as pastas que sempre pedem revisão. Na loja, é a do pagamento.

O fechamento segue uma ordem fixa, uma frente por vez:

1. Revisão, quando o ramo pede.
2. Merge do ramo de integração no worktree, com os testes de novo.
3. Guarda do diário da execução, com a extensão `registros`.
4. Prova do teste, com a extensão `prova`.
5. Merge da frente no ramo de integração.
6. Push, `tools/ah close`, novo push e ticket fechado com o commit do merge.

Os detalhes estão em [Verificação](verificacao.md) e [Integração e fechamento](integracao-e-fechamento.md).

### Fim da rodada

O relatório vai para o ticket de decisões, em quatro partes:

- o que entrou;
- o que ficou, com o motivo;
- os tickets novos;
- o que espera o desenvolvedor.

A orquestradora fecha ou passa as frentes que restaram e volta ao papel de executora.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A distribuição custa caro | [Anthropic, sistema de pesquisa com vários agentes](https://www.anthropic.com/engineering/multi-agent-research-system) | Um agente gastou cerca de 4 vezes os tokens de uma conversa. O sistema com vários agentes gastou cerca de 15 vezes. Token é a unidade de texto cobrada pelo modelo | Dados do fabricante, com tarefas de pesquisa |
| Instrução detalhada ao executor | A mesma página | Sem descrição detalhada da tarefa, os subagentes repetiam trabalho e deixavam lacunas | Relato do fabricante, sem medida isolada |
| Sistemas com vários agentes têm falhas conhecidas | [Cemri et al., 2025](https://arxiv.org/abs/2503.13657) | São 14 modos de falha em três categorias: desenho do sistema, desalinhamento entre agentes e verificação da tarefa | Mais de 1600 registros de 7 sistemas, com modelos anteriores aos atuais. Só o resumo foi lido |
| Arquivos diferentes para cada um | [Documentação do Claude Code, times de agentes](https://code.claude.com/docs/en/agent-teams) | Dois agentes no mesmo arquivo causam sobrescrita. Para tarefas em sequência ou com muitas dependências, uma sessão ou subagentes são mais eficazes | Recomendação do fabricante, sem medida de efeito |

Segundo a Anthropic, a maioria dos trabalhos de código tem menos partes paralelas que os de pesquisa. Por isso, a orquestração é opcional e serve a tickets independentes, que mudam arquivos diferentes. Não foi encontrado estudo que compare a orquestração com uma sessão por vez em tickets de um projeto real.

## Limites

- **O subagente não tem trava própria.** Para o harness, ele é a mesma sessão da orquestradora. Nenhuma trava o impede de escrever noutra frente dela.
- **A orquestradora pode errar a escolha.** O `tools/ah candidatos` lê rótulos e marcas. Ele não sabe que arquivos cada ticket vai mudar.
- **A marca precisa ser escrita.** Uma decisão pendente sem o texto `A decidir` no começo de uma linha passa como candidata.
- **O padrão aplicado pode desagradar.** Se o desenvolvedor demora a ler o ticket de decisões, mais código depende do padrão.
- **A lista tem teto.** O comando lê até 200 tickets e avisa quando a lista fica incompleta.
- **A mensagem entre sessões depende do agente.** Sem esse recurso, a orquestradora só distribui a subagentes.

## Conferência

Rode os passos no checkout principal de um projeto com a extensão `orquestracao` ligada e acesso ao GitHub.

1. Liste os candidatos. Cada ticket em `Fora:` tem o motivo ao lado:

   ```
   $ tools/ah candidatos
   ```

2. Mude o papel da sessão e confira:

   ```
   $ AH_SESSAO=teste tools/ah papel orquestrador
   Sessão teste: orquestrador.
   ```

3. Confira se um ramo com commits pede revisão. Sem a lista de pastas na configuração, a resposta é sempre que não pede:

   ```
   $ tools/ah pede-revisao feature/cupom
   ```

4. Volte ao papel inicial:

   ```
   $ AH_SESSAO=teste tools/ah papel executor
   Sessão teste: executor.
   ```
