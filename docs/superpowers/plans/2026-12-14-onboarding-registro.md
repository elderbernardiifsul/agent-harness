# Onboarding de desenvolvedor novo no método: registro de execução

Issue #2. Ramo `onboarding`, a partir da `dev` em `ea2c903` (0.5.0). Desenho: `docs/superpowers/specs/2026-12-14-onboarding-design.md`. Plano: `docs/superpowers/plans/2026-12-14-onboarding.md`.

Execução por subagentes (implementador por tarefa e revisor novo depois de cada uma). Em 14/12/2026 o autor aprovou as cinco recomendações do desenho ("esta ok") e pediu a leitura do pacote do projeto de origem, que entrou na seção 4.3 do desenho, sem nomes.

## Tarefas

| Tarefa | Commits | Revisão |
|---|---|---|
| 1. Conferências no `doctor` | `5b9e026`, `f2502fa`, `9c1cd75` | aprovada; 3 menores consertados em `9c1cd75` |
| 2. Skill `onboarding` | `6019da6`, `61a433b` | 3 importantes e 7 menores; consertados na rodada 1 (`61a433b`); re-revisão limpa |
| 3. `metodo.md`, skill `arquitetura` e guia | `370c212` | aprovada |
| 4. Ensaio e consertos | `6ed0b51`, `9c17741`, `ac080d3`, `66ecc43`, `c18da35`, `52eb08e` | 1 importante e 9 menores; consertados na rodada 1 (`52eb08e`); re-revisão limpa |
| Revisão final do ramo | `ac8292a`, `8d056ff`, `454fa89` | sem crítico; 5 importantes e 17 menores; onda única de consertos; re-revisão limpa |
| Retoque depois da última repetição do ensaio | `58891ac` | re-revisão limpa; 3 menores deixados |

Commits só de documentação: `bcc42f1` e `f702f70` (desenho), `c88ec05` (plano), `6e9ecc0` e o commit final deste registro.

## Desvios do plano e motivos

- **Detalhe do `doctor` em 280 caracteres.** O núcleo corta o detalhe de cada item em 300 caracteres e cortaria o sufixo ` e mais <k>`. O núcleo ficou como está; os dois itens novos limitam o próprio detalhe (`f2502fa`).
- **Ordem dos passos do uso 1.** A revisão da tarefa 2 levou a pôr o passo dos princípios antes do plano. O ensaio mostrou que a ordem era impossível: os princípios dependem do relatório do método, que é tarefa do plano. Vale agora: só as perguntas antes do plano; os princípios são propostos no ticket depois do relatório e entram no `AGENTS.md` com a resposta do dono do projeto.
- **Três consertos no `init`, fora do escopo estrito da issue.** O ensaio e a revisão final mostraram defeitos do núcleo que atrapalham a entrada numa segunda máquina. Cada um está num commit próprio, para o autor poder separá-los: `ac080d3` (os ramos locais que faltam nascem do remoto), `c18da35` (o histórico das frentes nunca é sobrescrito) e `8d056ff` (o ramo ausente no remoto nasce de um protegido, e não do ramo atual). Desenho, seção 12.
- **Doze perguntas, e não dez.** O ensaio mostrou o que o esqueleto pedia e nenhuma pergunta coletava: os princípios e o responsável pela manutenção. Duas perguntas existentes foram ampliadas (cofre; quem fecha a frente e o ticket).
- **Fim do ciclo do desenvolvedor novo.** O desenho dizia que a integração e o `tools/ah close` cabiam a quem faz o merge. A revisão final mostrou que a frente fica ativa na máquina do desenvolvedor novo e não se fecha de outra. Vale agora: por padrão, o desenvolvedor novo fecha a própria frente depois do merge; quando outra pessoa fecha, ele passa a frente com `tools/ah handoff` depois de abrir o PR.
- **O item "Harness nesta máquina" usa o commit do manifesto.** A primeira versão clonava pela tag da versão e parava quando o commit não batia. Projeto instalado de um commit sem tag ficava sem caminho. Vale agora: clone inteiro e `git checkout --detach <commit>`.
- **Retoque depois da onda única.** O `subagent-driven-development` não prevê segunda onda depois da revisão final. A última repetição do ensaio achou lacunas de texto na skill, e elas entraram num commit pequeno, com re-revisão própria.
- **Títulos do plano.** O script `task-brief` do `subagent-driven-development` só aceita títulos "Task". O plano ficou em português, e os resumos das tarefas foram extraídos à mão.

## Ensaio

Laboratório fora do repositório: a loja (dois componentes, sete testes, um segredo só pelo nome, glossário, um ADR, a arquitetura), com o harness e o método instalados por `tools/ah metodo instalar`, ramo de integração `develop`, remoto local e um `gh` falso que grava os PRs num arquivo. As respostas da dona do projeto, Carla Dias, ficaram num arquivo fora da loja. Cinco agentes sem contexto, sem acesso ao desenho nem ao plano, cada um com um diário:

1. **Quem gera o pacote** (pedido: "gere o pacote de onboarding", ticket #11). Abriu a frente, fez as perguntas, escreveu os dois relatórios, as dez páginas, a seção "Princípios" do `AGENTS.md`, o ponteiro no `README.md` e o modelo de PR com a caixa. Integrou e fechou a frente. Depois do merge, `tools/ah doctor`: `ok Pacote de onboarding (metodo)`, `0 falha(s), 1 aviso(s).` (o aviso é o da CI sem comando de teste). Busca por valor de segredo no diff do pacote: só o nome da variável. No diário, 22 tropeços.
2. **A desenvolvedora nova**, Ana Souza (pedido: "acabei de entrar no projeto"), num clone novo, com o estado do harness vazio. Leu o pacote na ordem, conferiu a máquina, abriu a frente do ticket #12, escreveu o teste e o código do frete no resumo do pedido e abriu o PR pelo `gh` falso (`https://github.com/exemplo/loja/pull/101`, base `develop`). Oito achados do pacote, registrados no ticket e corrigidos no mesmo PR, num commit próprio. Não fez merge. No diário, 18 tropeços.
3. **Repetição, depois dos consertos** (pedido: "atualize o pacote de onboarding", ticket #13). A loja recebeu o harness consertado pelo `atualizar`. O agente perguntou só o que a skill passou a pedir, atualizou sete páginas e os relatórios, executou cada conferência de `03-maquina.md` num clone novo e integrou. No diário, 23 tropeços, a maioria de outras skills.
4. **Segunda atualização, com a skill da revisão final** (ticket #14). O agente perguntou o que mudou, refez o item do harness pelo commit do manifesto e executou as conferências num clone novo, com o estado e o cache vazios. No diário, 15 pontos da skill, nenhum impeditivo.
5. **O segundo desenvolvedor novo**, num clone novo. Seguiu `03-maquina.md` ao pé da letra: `tools/ah doctor` com 2 falhas antes do item do harness; `init --sigla <sigla> --sem-protecao` com código 0; `git status --short` vazio; `tools/ah doctor` com `0 falha(s), 1 aviso(s)`. Abriu a frente do ticket #15, escreveu o teste e o código e abriu o PR (`https://github.com/exemplo/loja/pull/102`), com seis achados do pacote corrigidos num commit próprio. Depois do merge, feito pelo controlador no papel da dona do projeto, rodou `git pull`, `tools/ah close itens-no-resumo` e `git push origin develop`, os três com código 0. A frente ficou fechada, e o ramo de integração local, igual ao remoto.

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
| O aviso que o esqueleto manda pôr no índice dava "passos fora de ordem" (revisão final) | `ac8292a`: a ordem vale como subsequência dos links do índice |
| `onboarding.proibidos` não acusava a citação por link relativo (revisão final) | `ac8292a`: o alvo resolvido de cada link também é comparado com a lista |
| O endereço do remoto copiado para a página podia levar credencial (revisão final) | A skill manda escrever o endereço sem usuário, senha ou token |
| O clone só com o endereço caiu no `main`, sem o harness nem o pacote (5) | `58891ac`: a skill manda conferir o ramo antes de concluir que o pacote não existe; o endereço vai sempre com o ramo de integração |
| A linha do histórico das frentes saiu com o título do commit das correções do pacote (5) | `58891ac`: `tools/ah close` com `--resumo` no fim do uso 2 |
| Nenhuma página dizia por onde pedir o acesso ao cofre (5) | `58891ac`: a pergunta 4 pede também por onde se pede cada acesso |

### O que escapou

- O pacote gerado na primeira rodada afirmava contagens que mudam a cada commit e uma saída esperada escrita de memória. As duas regras entraram no esqueleto.
- A seção "Princípios" foi escrita no `AGENTS.md` na primeira rodada sem a aprovação da dona do projeto. A regra nova exige a resposta.
- Nenhum agente abriu subagente: a revisão de escrita da `documentar` e a revisão final do `executing-plans` foram feitas na mesma sessão, em passada separada. O ensaio não mede a revisão por subagente.
- Nas rodadas 3 e anteriores, a loja tinha o harness instalado de um commit sem tag, e a tag da versão foi movida numa cópia do agent-harness só do laboratório, para o procedimento por tag poder rodar. O procedimento pelo commit do manifesto, que substituiu o da tag, foi ensaiado sem esse artifício, nas rodadas 4 e 5.
- O retoque final mudou a skill depois da última repetição. Esses textos passaram por teste e por re-revisão, e não por um agente sem contexto.
- O caminho "outra pessoa fecha a frente" (com `tools/ah handoff`) não foi ensaiado: foi conferido contra a referência dos comandos, na re-revisão.
- O `gh` do laboratório é falso: não imprime versão nem situação da conta, e todos os comentários saem com um só login. As saídas do gh nas páginas ficaram como lacuna.

## Critérios de aceite da issue

- [x] Pesquisa das skills existentes, com relatório da escolha: desenho, seção 4 (sete skills públicas, as coleções fixadas e o pacote do projeto de origem).
- [x] Desenho com as decisões das questões em aberto: seção 5.
- [x] `metodo.md` atualizado: entrada na triagem e linha "Entrada de desenvolvedor novo" na tabela de etapas (`370c212`).
- [x] Modelos do pacote e conferência com teste: `referencia/pacote.md` e `referencia/pesquisa.md` na skill; itens `Pacote de onboarding` e `Caminhos da arquitetura` do `doctor`, com `teste/metodo-caminhos.test.mjs`. Decisão aprovada: aviso do `doctor`, e não comando novo.
- [x] `docs/referencia/comandos.md` atualizado: chave `onboarding.proibidos`, os dois itens do `doctor` com os limites conhecidos, e, no `init`, a segunda máquina, a origem dos ramos locais e o histórico das frentes.
- [x] Ensaio num projeto descartável, com registro do que faltou: seção "Ensaio". Dois agentes no papel de desenvolvedor novo chegaram ao primeiro PR; o segundo fechou a frente depois do merge.

## Pendências

Decididas pelo autor em 14/12, uma a uma, depois do merge da #2 (desenho, seção 13). Trabalho no ramo `pendencias-onboarding`:

| Pendência | Decisão | Onde ficou |
|---|---|---|
| Segunda máquina sem caminho curto | o `tools/ah init` da cópia instalada prepara só a máquina: sigla e ramos locais | `e37d26a`, `189044d`, `e1762f0`; `teste/init-maquina.test.mjs` |
| Endereço do agent-harness | não registrar; a skill deixa de pedir o endereço na página | `9250d68` |
| Commit do histórico no fim do ciclo | o fim do ciclo sai de um fato do projeto: o ramo de integração aceita push direto do desenvolvedor novo? | `9250d68` (pergunta 6 da pesquisa e seção "Primeiro PR" do esqueleto) |
| Merge por squash | o `tools/ah close` reconhece a frente integrada por um PR de mesmo topo | `8d4425d` a `0a0bef9`, merge `ad85f98`, `2613fac`; `teste/close-squash.test.mjs` |
| Três commits `fix(init)` | mantidos | sem mudança |
| Conferência com código de saída para a CI | continua aviso do `tools/ah doctor` | sem mudança |
| Página `cofre.md` só em projeto com cofre | confirmada | sem mudança |

As duas mudanças do núcleo foram feitas por subagentes, com teste primeiro, e revistas por revisores independentes. O `init` passou na primeira revisão, com menores. O `close` passou por três rodadas de conserto:

1. A primeira revisão achou uma corrida: um commit feito no worktree durante a última fase era apagado com o ramo. Achou também três saídas de recusa que não levavam a fechar ou duplicavam trabalho.
2. A segunda achou que o PR de uma frente anterior de mesmo nome era tomado como desta frente. Achou também um aviso que mandava apagar o commit preservado.
3. A terceira corrigiu uma instrução errada do coordenador, que pôs o filtro por data na prova: o PR de topo igual prova em qualquer data, e a data só escolhe o texto da recusa. Trocou também a remoção condicionada do ramo por `git branch -D` depois da reconferência, porque a remoção condicionada apagava um ramo em rebase em outro worktree.

A conferência final não achou caminho em que o `close` apague ramo ou worktree sem os commits estarem num PR integrado, no ramo de integração ou no remoto.

Desvio: os dois worktrees isolados dos subagentes nasceram na ponta da `main`, 49 commits atrás da `dev`. Os dois trabalhos foram rebaseados sobre o ramo certo antes da revisão.

Menores dessas revisões, deixados como estão:

- o modo restrito do `init` não confere `harnessMinimo` nem o choque de sigla com o histórico; quem acusa os dois é o `tools/ah doctor`, rodado em seguida;
- o `uso` do `init` lista opções que a cópia instalada recusa;
- no `close`, a frente não integrada, em projeto com remoto, passa a consultar o GitHub antes de recusar, e a recusa de uma extensão pode sair antes;
- no `close`, a leitura do topo e o `git branch -D` não são um passo só: uma escrita à mão no ramo nesse instante escaparia;
- a recusa do ramo em rebase ou em bisect em outro worktree foi conferida no git 2.56; o harness não declara versão mínima do git.

### Achados do ensaio e menores, resolvidos

Ainda em 14/12, o autor pediu para resolver o que continuava aberto nesta seção. O trabalho ficou no ramo `achados-do-ensaio`, em três frentes de subagentes, com teste primeiro.

**Textos do método** (`5c7ee9d`, `fdfa325`, `e415864`):

| Achado | Conserto |
|---|---|
| O `executing-plans` e o `task-brief` recusam títulos "Tarefa" | o passo 2 do Plano de partida pede o título markdown `### Task N: <nome em português>` |
| O `executing-plans` exige teste que falha em trabalho só de texto | o `metodo.md` diz que o teste que falha é a conferência que o projeto tiver e, sem nenhuma, manda registrar no plano |
| Revisão do plano sem o dono do projeto na sessão | o agente comenta no ticket o caminho do plano commitado e espera a resposta; a sessão de execução lê a resposta antes de começar |
| O "Faça" do `tools/ah doctor` que depende do dono do projeto | exceção no trecho do `AGENTS.md` e na skill `preparar-projeto`: o agente leva o item ao dono do projeto, pelo desenvolvedor |
| Comentário de abertura assinado pelo login do `gh` | sem mudança de código; limite registrado na seção do `open` de `docs/referencia/comandos.md` |
| Triagem do desenvolvedor novo sem registro no ticket | o item da triagem manda registrar a resposta no ticket |
| Os três pontos de polimento da skill `onboarding` | regra para o princípio cuja resposta de origem mudou, nome do relatório refeito no mesmo dia e conferência de falha descrita pelo efeito |
| Critério do ramo de integração no uso 2 da skill | `git fetch`, o ramo em que o `git ls-tree` imprime uma linha e, com mais de um, o `git.base` do `.harness/config.json` |
| Frase de 26 palavras em `referencia/pacote.md` | dividida em duas |
| Asserção frouxa em `teste/metodo-principios.test.mjs` | a busca acha a linha pelo começo do item |

**Resto do núcleo** (`074aae6`, `97a5d75`, `3506968`, `42fea4b`, `a13bad7`, `d5a76ac`, merge `cced105`):

| Achado | Conserto |
|---|---|
| `init` com link simbólico em arquivo que ele nunca sobrescreve | o link fica em "Mantive como estavam", sem ser seguido, e o código de saída é 0 |
| `tools/ah open --plano` não confirmava o plano | linha nova: `Plano gravado na frente: <caminho>` |
| `registros guardar` deixava arquivos do `executing-plans` no worktree | o `task-<N>-tests.log` entra na cópia; a pasta `.superpowers/sdd/` só com o `.gitignore` da skill sai com o worktree |
| Linha do diário fora do formato acusada tarde | item novo do `tools/ah doctor`: "Diário no formato (registros)" |
| O `gh` falso travava com a entrada aberta e gravava corpo vazio | lê a entrada só com `-`, lê o `--body-file`, atende o `--jq` de um campo e recusa o resto com o motivo |
| `raizDoTrabalho` em duas cópias | uma só, em `nucleo/lib/caminhos.mjs` |
| Âncora cortada no primeiro `#` em `metodo/caminhos.mjs` | a âncora é o que vem depois do último `#` do último segmento |

**O `close`** (`a9cf665`, `e269f07`, `223afb6`, merge `5cc6790`, `bc44ff0`):

| Achado | Conserto |
|---|---|
| HEAD solto com commits novos passava pelo `git worktree remove` | o `close` recusa, lista os commits e dá duas saídas; operação do git em andamento no worktree também recusa |
| Ramo local integrado ficava depois do `handoff` | a causa era o `git branch -d`, que compara com o upstream; o `close` reconfere o topo e usa `git branch -D` |
| Avisos imprecisos do caminho do PR | texto próprio para o ramo reescrito e aviso para o topo ilegível |

O ramo remoto que ficou no ensaio não era defeito. O ramo de integração ainda não tinha sido enviado, e o `close` já avisava isso, com o comando.

Revisões independentes:

- **Textos.** A primeira revisão não aprovou: a skill `onboarding` dizia quem revisa o plano, sem dizer o que fazer na ausência dele. Esse achado e oito menores foram consertados em `e415864`.
- **O `close`.** Aprovado. A revisão não achou caminho em que o `git branch -D` apague um ramo sem os commits preservados. Dois menores de texto entraram em `bc44ff0`.
- **Resto do núcleo.** Sem revisor independente. O autor pediu para simplificar a conferência depois do lançamento das outras duas revisões. O coordenador leu a mudança da extensão `registros`, que altera o que o `close` aceita descartar.

### O que continua aberto

Para o autor decidir:

- **Ramo apagado no servidor sem integração.** Resolvido em 15/12/2026: desenho em `docs/superpowers/specs/2026-12-15-close-confere-o-servidor-design.md`, registro em `docs/superpowers/plans/2026-12-15-close-confere-o-servidor.md`. O texto original da pendência segue. Para o `close`, "no remoto" é a referência local `origin/<ramo>`, lida sem consultar o servidor. Se o ramo foi apagado no servidor sem integração, o `close` apaga o ramo local, e os commits ficam sem referência depois do `git fetch --prune`. O defeito é anterior a estas mudanças; a revisão o reproduziu no código antigo e no novo. Correção sugerida: confirmar com `git ls-remote` antes de apagar quando o topo só está no ramo remoto.

Menores da revisão do `close`, deixados como estão:

- um commit feito no HEAD solto entre a reconferência e o `git worktree remove` se perde; a janela é de milissegundos;
- no caminho sem PR, o ramo que some ou fica ilegível depois da remoção do worktree recebe o aviso do topo fora da base;
- o caminho do topo fora da base e do remoto não tem teste; a revisão o conferiu à mão;
- o `bisect` passou a recusar também no `open` e no `handoff`, sem teste próprio e sem citação na referência desses comandos;
- um `git am` em andamento é lido como rebase, e a saída sugerida é a do rebase.

Do resto do núcleo:

- arquivo com `#` no nome, citado sem âncora, é lido sem o trecho depois do `#` (registrado em `docs/referencia/comandos.md`);
- o `--jq` do `gh` falso atende só o filtro de um campo.

Deixados fora desta rodada pelo coordenador, sem consulta ao autor:

- o harness não declara versão mínima do git;
- os testes de texto da skill fixam frases literais: mudar a redação exige mudar o teste;
- limites dos dois itens do `doctor`, registrados em `docs/referencia/comandos.md`: link por referência, título entre aspas simples, link que começa com `/`, cerca de código com recuo de quatro espaços ou mais e subpasta de `docs/onboarding/`.

Nos dois achados com skills de terceiros (títulos "Task" e teste em tarefa de texto), o harness não muda a skill: o método diz o que fazer.

## Verificação final

Depois do retoque (`58891ac`), nesta máquina (Linux):

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1625 testes, 1624 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1625 testes, 1624 passaram, 0 falharam, 1 pulados
ok      varredura de termos
```

Código de saída 0. O commit deste registro muda só este arquivo; a verificação foi repetida depois dele, antes do merge na `dev`, com o mesmo resultado.

Uma rodada anterior, em `454fa89`, feita com dois agentes do ensaio ocupando a máquina, teve uma falha no Node v26.13.1: o teste de tempo `cadeia de eval tem orçamento global`, de `teste/shell.test.mjs`, arquivo em que o ramo não mexe. Rodado sozinho, o teste passou três vezes em três.

Conferência no laboratório, com o harness de `52eb08e` e depois com o de `454fa89`: num clone novo, com pasta pessoal, estado e cache vazios, o `tools/ah doctor` deu `2 falha(s), 1 aviso(s)`; o `init --sigla <sigla> --sem-protecao` saiu com código 0, criou `stage` e `main` nos commits do remoto e manteve o histórico das frentes; `git status --short` saiu vazio; o `tools/ah doctor` deu `0 falha(s), 1 aviso(s)`.

### Depois das pendências decididas

No ramo `pendencias-onboarding`, em `9250d68`, com as duas mudanças do núcleo e os textos da skill:

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1662 testes, 1661 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1662 testes, 1661 passaram, 0 falharam, 1 pulados
ok      varredura de termos
```

Código de saída 0. São os 1625 testes de antes, 7 do `init` da cópia instalada e 30 do `close` com PR. O commit deste trecho muda só o registro e o desenho. Estas mudanças foram ao laboratório só na rodada seguinte, descrita abaixo.

### Depois dos achados do ensaio

No ramo `achados-do-ensaio`, em `bc44ff0`:

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1691 testes, 1690 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1691 testes, 1690 passaram, 0 falharam, 1 pulados
ok      varredura de termos
```

São os 1662 testes de antes e 29 novos. A verificação foi repetida depois do commit deste trecho, antes do merge na `dev`.

O autor dispensou o ensaio completo com agentes a cada mudança. No lugar dele, o coordenador atualizou o harness da loja do laboratório (`tools/ah atualizar`) e rodou só os comandos mudados:

| Cenário | Resultado |
|---|---|
| `tools/ah open etiqueta --plano docs/superpowers/plans/etiqueta.md`, na retomada | `Plano gravado na frente: docs/superpowers/plans/etiqueta.md` |
| `tools/ah close` depois de `handoff`, retomada, commit e merge, com o upstream um commit atrás do topo | código 0, sem aviso; o ramo local e o ramo remoto saíram |
| `tools/ah close` com HEAD solto e um commit novo no worktree | `Recusado: Fechar a frente lj-5 cupom perderia trabalho.`, com o commit listado; depois do `cherry-pick` no ramo da frente e do merge, código 0 |
| `tools/ah close` depois de squash, com o ramo remoto apagado e sem PR no `gh` | recusa: "o GitHub não tem PR do ramo integrado na develop" |
| O mesmo, com o PR #104 integrado e de mesmo topo | código 0 e `O PR #104 integrou o ramo feature/amostra na develop.`; o ramo local saiu |
| `tools/ah init --sigla zz` num clone novo, pela cópia instalada | `Preparei só esta máquina`, ramo `stage` criado, `git status --short` vazio, `tools/ah doctor` com `0 falha(s), 3 aviso(s)` |
| `tools/ah init --sigla zz --sobrescrever` no mesmo clone | recusa: "--sobrescrever é da instalação" |

Um erro do coordenador na primeira montagem do squash: o ramo foi enviado e não apagado, e o `close` passou pelo caminho antigo, do topo no ramo remoto. O cenário foi refeito com o ramo remoto apagado, como o GitHub faz depois do merge.

Não foram exercitados no laboratório: o `init` com link simbólico, o `registros guardar`, o item novo do `doctor` com linha fora do formato e os avisos do ramo reescrito. A prova deles são os testes.
