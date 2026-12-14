# Onboarding de desenvolvedor novo no método: registro de execução

Issue #2. Ramo `onboarding`, a partir da `dev` em `ea2c903` (0.5.0). Desenho: `docs/superpowers/specs/2026-12-14-onboarding-design.md`. Plano: `docs/superpowers/plans/2026-12-14-onboarding.md`.

Execução por subagentes (implementador por tarefa e revisor novo depois de cada uma). Em 14/12/2026 o autor aprovou as cinco recomendações do desenho ("esta ok") e pediu a leitura do pacote do projeto de origem, que entrou na seção 4.3 do desenho, sem nomes.

## Tarefas

| Tarefa | Commits | Revisão |
|---|---|---|
| 1. Conferências no `doctor` | `5b9e026`, `f2502fa`, `9c1cd75` | aprovada; 3 menores consertados em `9c1cd75` |
| 2. Skill `onboarding` | `6019da6`, `61a433b` | 3 importantes e 7 menores; consertados na rodada 1 (`61a433b`); re-revisão limpa |
| 3. `metodo.md`, skill `arquitetura` e guia | `370c212` | aprovada |
| 4. Ensaio e consertos | `6ed0b51`, `9c17741`, `ac080d3`, `66ecc43`, `c18da35`, `52eb08e` | ver "Ensaio" |

Commits só de documentação: `bcc42f1` e `f702f70` (desenho), `c88ec05` (plano).

## Desvios do plano e motivos

- **Detalhe do `doctor` em 280 caracteres.** O núcleo corta o detalhe de cada item em 300 caracteres e cortaria o sufixo ` e mais <k>`. O núcleo ficou como está; os dois itens novos limitam o próprio detalhe (`f2502fa`).
- **Ordem dos passos do uso 1.** A revisão da tarefa 2 levou a pôr o passo dos princípios antes do plano. O ensaio mostrou que a ordem era impossível: os princípios dependem do relatório do método, que é tarefa do plano. Vale agora: só as perguntas antes do plano; os princípios são propostos no ticket depois do relatório e entram no `AGENTS.md` com a resposta do dono do projeto.
- **Dois consertos no `init`, fora do escopo estrito da issue.** O ensaio mostrou dois defeitos do núcleo que impedem a entrada numa segunda máquina. Cada um está num commit próprio, para o autor poder separá-los: `ac080d3` (os ramos locais que faltam nascem do remoto) e `c18da35` (o histórico das frentes nunca é sobrescrito). Desenho, seção 12.
- **Doze perguntas, e não dez.** O ensaio mostrou o que o esqueleto pedia e nenhuma pergunta coletava: os princípios e o responsável pela manutenção. Duas perguntas existentes foram ampliadas (cofre; quem fecha a frente e o ticket).
- **Títulos do plano.** O script `task-brief` do `subagent-driven-development` só aceita títulos "Task". O plano ficou em português, e os resumos das tarefas foram extraídos à mão.

## Ensaio

Laboratório fora do repositório: a loja (dois componentes, sete testes, um segredo só pelo nome, glossário, um ADR, a arquitetura), com o harness e o método instalados por `tools/ah metodo instalar`, ramo de integração `develop`, remoto local e um `gh` falso que grava os PRs num arquivo. As respostas da dona do projeto, Carla Dias, ficaram num arquivo fora da loja. Três agentes sem contexto, sem acesso ao desenho nem ao plano, cada um com um diário:

1. **Quem gera o pacote** (pedido: "gere o pacote de onboarding", ticket #11). Abriu a frente, fez as perguntas, escreveu os dois relatórios, as dez páginas, a seção "Princípios" do `AGENTS.md`, o ponteiro no `README.md` e o modelo de PR com a caixa. Integrou e fechou a frente. Depois do merge, `tools/ah doctor`: `ok Pacote de onboarding (metodo)`, `0 falha(s), 1 aviso(s).` (o aviso é o da CI sem comando de teste). Busca por valor de segredo no diff do pacote: só o nome da variável. O diário trouxe 22 tropeços.
2. **A desenvolvedora nova**, Ana Souza (pedido: "acabei de entrar no projeto"), num clone novo, com o estado do harness vazio. Leu o pacote na ordem, conferiu a máquina, abriu a frente do ticket #12, escreveu o teste e o código do frete no resumo do pedido e abriu o PR pelo `gh` falso (`https://github.com/exemplo/loja/pull/101`, base `develop`). Oito achados do pacote, registrados no ticket e corrigidos no mesmo PR, num commit próprio. Não fez merge. O diário trouxe 18 tropeços.
3. **Repetição, depois dos consertos** (pedido: "atualize o pacote de onboarding", ticket #13). A loja recebeu o harness consertado pelo `atualizar`. O agente perguntou só o que a skill passou a pedir, atualizou sete páginas e os relatórios, executou cada conferência de `03-maquina.md` num clone novo e integrou. O diário trouxe 23 tropeços, a maioria de outras skills.

### O que faltou e o conserto

| Achado (agente) | Conserto |
|---|---|
| O item `Pacote de onboarding` do `doctor` lia o checkout principal; no worktree da frente dava `ok` sem conferir nada (1) | Os dois itens novos conferem o checkout em que o comando roda (`6ed0b51`); a skill manda rodar o `tools/ah doctor` de dentro do worktree. Na repetição, o item acusou um caminho inexistente posto de propósito no worktree |
| Os princípios vinham antes do plano e dependiam de um relatório feito dentro do plano (1) | Só as perguntas antes do plano; princípios propostos no ticket e aprovados pelo dono do projeto |
| O esqueleto pedia o que nenhuma pergunta coletava (1) | Perguntas 11 e 12; perguntas 5 e 6 ampliadas; o roteiro por dia vem da meta da primeira semana, como sugestão |
| A conferência do segredo não passa na máquina de quem gera o pacote (1) | Conferência que depende de acesso ausente é registrada como não executada, com o motivo |
| Saída esperada escrita de memória estava errada (1) | A saída de cada "Confira" é copiada da execução real, com a versão da ferramenta quando a saída muda com ela |
| No exemplo, Ana Souza dava a chave e também era quem entrava (1) | Carla é sempre a dona do projeto; Ana Souza, a desenvolvedora nova |
| Num clone novo, o `doctor` falhou (máquina sem sigla, ramos locais ausentes), e o `tools/ah init` recusa na cópia instalada; nenhuma página dizia de onde vem o clone do agent-harness (2) | Item fixo "Harness nesta máquina" no esqueleto de `03-maquina.md`; a conferência do relatório da máquina nova é feita num clone novo, com o estado vazio |
| O `init` na segunda máquina criaria `stage` e `main` locais no commit do ramo de integração (2) | `ac080d3`: o ramo local que falta nasce de `<remoto>/<ramo>` quando ele existe |
| A página não tinha item para o gh, porque "o que o harness confere vem por ponteiro" (2) | Toda ferramenta que a máquina precisa ter é item da página, com instalação, entrada na conta e conferência |
| "Siga o Faça de cada aviso" contra um aviso que depende do dono do projeto (2) | Zero falha é o critério; aviso que depende do dono do projeto vai para "Conhecido e ainda não resolvido" |
| A página do primeiro PR invertia o método na escolha da trilha e inventava o formato do commit (2) | A página aponta para o método; o formato vem do `git log` e da configuração |
| Fatos datados na página da metodologia (2) | Contagens ficam no relatório, com a data; a página aponta para ele |
| "Até o passo 4" ambíguo; correções do pacote não cabiam na trilha Um commit; a trilha mandava integrar (2) | Uso 2 da skill: passo citado sem ambiguidade, commit próprio para as correções, o trabalho termina no PR aberto |
| O `init` rodado de novo saía com código 1 e sugeria `--sobrescrever`, por causa do histórico das frentes (3) | `c18da35`: o `init` nunca sobrescreve o histórico das frentes |
| O clone sem ramo caía no `main`, sem o `tools/ah` (3) | O item do clone usa o ramo de integração |
| "Refaça só o que mudou" não dizia como achar o que mudou quando a skill muda (3) | Atualização: perguntas sem resposta registrada e páginas comparadas com o esqueleto |

### O que escapou

- O pacote gerado na primeira rodada afirmava contagens que mudam a cada commit e uma saída esperada escrita de memória. As duas regras entraram no esqueleto.
- A seção "Princípios" foi escrita no `AGENTS.md` na primeira rodada sem a aprovação da dona do projeto. A regra nova exige a resposta.
- Nenhum agente abriu subagente: a revisão de escrita da `documentar` e a revisão final do `executing-plans` foram feitas na mesma sessão, em passada separada. O ensaio não mede a revisão por subagente.
- O `gh` do laboratório é falso: não imprime versão nem situação da conta, e todos os comentários saem com um só login. As saídas do gh nas páginas ficaram como lacuna.

## Pendências

Para o autor decidir:

- **Segunda máquina sem caminho curto.** O `tools/ah init` recusa na cópia instalada, e o desenvolvedor novo precisa de um clone do agent-harness só para gravar a sigla e criar os ramos locais. Um comando da cópia instalada que prepare só a máquina dispensaria o clone. É decisão de desenho do núcleo.
- **O projeto não registra o endereço do agent-harness.** O manifesto tem a versão e o commit. A skill manda quem gera o pacote escrever o endereço na página.
- **Instalação feita de um commit sem tag.** A tag `v<versão>` dá outro commit, e o `init` dele mudaria arquivos rastreados. A página manda conferir o commit e parar. O caso não foi ensaiado.
- **Conferência com código de saída para a CI** (desenho, seção 11): na origem, a conferência do pacote era um comando que falhava; aqui é aviso do `doctor`.
- **Página `cofre.md` só em projeto com cofre**: adotado sem confirmação do autor.

Achadas no ensaio, fora do escopo da #2:

- o `executing-plans` e o `task-brief` recusam títulos "Tarefa": plano em português precisa de títulos "Task";
- o `executing-plans` exige a `test-driven-development` e um teste que falha em trabalho só de texto;
- `tools/ah registros guardar` deixa no worktree os arquivos de teste do `executing-plans`, e o `tools/ah close` recusa até a segunda chamada;
- as linhas do diário do `executing-plans` escritas à mão, fora do formato, só são acusadas no `registros guardar`;
- a trilha Plano de partida pede sessão nova e revisão do plano pelo dono do projeto, sem dizer o que fazer quando ele não está na sessão;
- `tools/ah open --plano` não diz que leu o plano;
- o comentário de abertura da frente é assinado pelo login do `gh`, que pode não ser quem conduz a sessão;
- o `gh` falso do laboratório trava ou grava corpo vazio com `--body-file` e trava com `--jq`.
