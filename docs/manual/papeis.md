# Papéis

No método há uma pessoa que decide, o desenvolvedor, e quatro papéis de trabalho. O que cada um faz e o limite dele estão na tabela.

| Papel | Quem é | O que faz | Limite |
|---|---|---|---|
| Desenvolvedor | A pessoa que conduz o projeto com o agente | Escolhe o trabalho, toma as decisões, aprova a spec e o plano e ordena a publicação | Na publicação, o PR exigido pela proteção de ramo |
| Sessão executora | Uma conversa de agente, no papel inicial | Abre uma frente, faz o trabalho, integra e fecha | Uma frente por vez |
| Sessão orquestradora | Uma conversa de agente que distribui trabalho | Abre várias frentes, distribui, confere as entregas e integra | Não executa as tarefas, não decide pelo desenvolvedor e não publica sem ordem |
| Subagente | Um agente aberto por uma sessão para uma tarefa | Executa a tarefa no worktree que recebeu | Não integra nem fecha a frente |
| Revisor | Um agente ou uma pessoa que não escreveu o código | Lê o código e aponta achados | Não revisa o que escreveu |

Só dois desses papéis são registrados pelo harness: executor e orquestrador. Os outros são divisões de trabalho do método.

Nas recusas e na referência dos comandos, o desenvolvedor aparece como "executivo". Em `docs/agents/sessoes-paralelas.md`, como "quem decide". Num time, o dono do projeto é o desenvolvedor que responde pela configuração comum a todos, como a proteção de ramo e a CI.

Os termos do método estão no [glossário](glossario.md).

Versão conferida: 0.7.1.

## Relação entre os papéis

```mermaid
flowchart TD
    D[Desenvolvedor] -->|pedido e decisões| E[Sessão executora]
    D -->|pedido e decisões| O[Sessão orquestradora]
    O -->|frente aberta para ela| E
    O -->|tarefa e worktree| S[Subagente]
    E -->|tarefa do plano| S
    E -->|código da frente| R[Revisor]
    O -->|código da frente| R
    R -->|achados| E
    R -->|achados| O
```

O trabalho comum não tem orquestradora. Cada frente tem uma sessão executora por vez e, nas trilhas com plano, um revisor. A orquestradora entra quando há vários tickets prontos para distribuir.

## Divisão das decisões

| Decisão | Quem decide |
|---|---|
| Trilha do trabalho | O agente, que informa a escolha em uma linha |
| Requisitos, desenho, custo e credencial | O desenvolvedor |
| Aprovação da spec e do plano antes da execução | O desenvolvedor |
| Merge no ramo de integração | A sessão dona da frente. Com orquestração, a orquestradora |
| Publicação em `stage` e em `main` | O desenvolvedor |
| Liberação de uma trava (`AH_GUARD=off`) | O desenvolvedor |
| Tomada da frente de uma sessão morta (`tools/ah takeover --confirmado`) | O desenvolvedor |
| Extensão ligada ou desligada | O desenvolvedor |

Três skills só o desenvolvedor chama: `triage`, `to-tickets` e `wayfinder`. O agente diz qual chamar e por quê, e espera.

Na orquestração, a pergunta ao desenvolvedor não para o trabalho. A orquestradora anota a pergunta num ticket de decisões, com a decisão padrão que aplicou. Sem resposta, vale o padrão. A regra não alcança publicação, credencial, custo e decisão de desenho, que esperam a ordem.

## Papel da sessão no harness

Toda sessão começa no papel de executora e tem uma frente por vez. A segunda abertura é recusada:

```
$ tools/ah open frete
Recusado: Esta sessão já tem a frente cupom.
Faça: continue nela ou, antes de abrir outra, encerre com ah close cupom (o orquestrador abre várias: ah papel orquestrador)
```

A sessão muda de papel com `tools/ah papel orquestrador`. Com o novo papel, ela pode:

- abrir, retomar e assumir várias frentes;
- abrir uma frente para outra sessão viva, com `tools/ah open <nome> --para <sessão>`.

A conversa nova que continua a sessão, como a de depois de um `/clear` no Claude Code, herda o papel e a frente. No Windows nativo e no Antigravity, a herança não acontece.

## Subagente e sessão

A orquestradora pode entregar um trabalho a um subagente ou a outra sessão. A diferença está no que o harness reconhece:

| Item | Subagente | Outra sessão |
|---|---|---|
| Identidade no harness | A da sessão que o abriu | Própria |
| Trava T4, que recusa a escrita no worktree de outra sessão | Não o separa das frentes da sessão que o abriu | Vale |
| Quem abre | A sessão que distribui a tarefa | O desenvolvedor |
| Fim do trabalho | Devolve o resultado a essa sessão | Passa a frente com `tools/ah handoff` |

Como nenhuma trava separa os subagentes entre si, a separação depende da instrução. No texto fixo da skill `orquestrar` está a instrução de trabalhar só no worktree recebido.

## Fundamentação

As fontes foram consultadas em 15/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Uma sessão central divide o trabalho e reúne os resultados | [Anthropic, agentes eficazes](https://www.anthropic.com/engineering/building-effective-agents) | O padrão é descrito com o nome *orchestrator-workers*, para tarefas que não se dividem de antemão | Recomendação do fabricante, sem medida de efeito. No harness, os tickets já estão divididos, e a fonte se aplica só em parte |
| Vários agentes custam mais | [Anthropic, sistema de pesquisa com vários agentes](https://www.anthropic.com/engineering/multi-agent-research-system) | Agentes usam cerca de 4 vezes mais tokens que uma conversa, e sistemas com vários agentes, cerca de 15 vezes | Dados internos da empresa, em tarefas de pesquisa |
| Código se divide menos que pesquisa | A mesma fonte | A maioria das tarefas de código tem menos partes paralelas que a pesquisa | Avaliação dos autores em junho de 2025 |
| A divisão entre agentes cria falhas próprias | [Cemri et al., 2025](https://arxiv.org/abs/2503.13657) | São 14 modos de falha em três categorias: desenho do sistema, desalinhamento entre agentes e verificação da tarefa | Mais de 1600 registros de execução de 7 sistemas, com modelos anteriores aos atuais. Só o resumo do artigo foi lido |

As três últimas linhas são motivo para começar com uma sessão executora. A orquestração serve a tickets independentes, que mudam arquivos diferentes. As duas últimas categorias de Cemri et al. correspondem a cuidados da skill `orquestrar`: o texto fixo para quem executa e a conferência de cada entrega com evidência. O efeito desses cuidados não foi medido.

## Limites

- **O papel de orquestradora não pede autorização.** Qualquer sessão muda de papel com um comando. O papel evita que uma sessão executora abra uma segunda frente por engano.
- **O harness não reconhece a pessoa.** O `--confirmado` e o `AH_GUARD=off` registram que a ordem foi dada, mas o comando não confere quem a deu.
- **Aprovação de PR não é exigida.** A proteção de ramo criada pelo harness exige PR para `stage` e `main`, sem revisor obrigatório. O time que quer essa exigência a configura no GitHub.
- **Subagentes dividem a identidade.** No quadro, o trabalho de três subagentes aparece como o de uma sessão só.

## Conferência

Estes passos valem num projeto com o harness instalado. Para não gravar o fechamento das frentes no projeto do time, use um projeto descartável, como no [laboratório do README](../../README.md#laboratório). Rode os passos num terminal, no checkout principal. A variável `AH_SESSAO` dá um nome à sessão.

1. Confira o papel inicial:

   ```
   $ AH_SESSAO=teste tools/ah papel
   Sessão teste: executor.
   ```

2. Mude o papel e abra duas frentes:

   ```
   $ AH_SESSAO=teste tools/ah papel orquestrador
   Sessão teste: orquestrador.
   $ AH_SESSAO=teste tools/ah open ensaio-um
   $ AH_SESSAO=teste tools/ah open ensaio-dois
   ```

3. Tente voltar a executor. A resposta esperada é a recusa, porque a sessão tem duas frentes:

   ```
   $ AH_SESSAO=teste tools/ah papel executor
   Recusado: Executor tem uma frente só, e esta sessão tem 2: ensaio-dois, ensaio-um.
   Faça: fique com ensaio-dois e, nas outras, rode ah handoff ensaio-um ou ah close ensaio-um; depois ah papel executor
   ```

4. Feche as duas frentes e volte ao papel inicial:

   ```
   $ AH_SESSAO=teste tools/ah close ensaio-um
   $ AH_SESSAO=teste tools/ah close ensaio-dois
   $ AH_SESSAO=teste tools/ah papel executor
   Sessão teste: executor.
   ```
