# Onboarding de desenvolvedor novo no método (issue #2)

Data: 2026-12-14. Ramo: `onboarding`, a partir da `dev` em `ea2c903`.

**Situação: aprovado.** Em 14/12/2026 o autor aprovou as cinco recomendações da seção 5 ("esta ok") e pediu a leitura do pacote do projeto de origem (4.3). As decisões da seção 6 em diante são do agente, para o autor corrigir.

## 1. Intenção

O método instalado organiza o trabalho de quem já está no projeto: triagem, frentes, specs, planos, execução e revisão. A entrada de um desenvolvedor novo não é tratada: preparo da máquina, acessos, leitura do sistema e do método, e o primeiro ticket até o merge.

Sem procedimento, a entrada depende de conversa com quem já está no projeto, o que falta na máquina aparece aos poucos, e o material de entrada se afasta do código e das ferramentas.

A frente entrega ao projeto que recebe o harness um meio de gerar o pacote de onboarding, de mantê-lo em dia e de acompanhar o desenvolvedor novo na entrada.

## 2. Objetivos, não objetivos e anti-objetivos

Objetivos:

- uma skill própria do harness, `onboarding`, sempre instalada com o método, com dois usos: gerar ou atualizar o pacote e acompanhar a entrada;
- o esqueleto do pacote e o formato da pesquisa na pasta da skill (`referencia/`);
- dois itens de aviso no `tools/ah doctor`, pela extensão `metodo`: o pacote de onboarding e os caminhos citados na arquitetura;
- `metodo.md` com a entrada na triagem e a linha na tabela "Etapas, skills e motivos";
- testes das conferências e das partes essenciais dos textos;
- ensaio com agentes sem contexto num projeto descartável, registrado.

Não objetivos:

- documentação de arquitetura: é a skill `arquitetura` (#1). O mapa do sistema do pacote aponta para `docs/arquitetura/README.md` e não o repete;
- manual do método (#5);
- cofre de segredos: o harness não escolhe nem instala um.

Anti-objetivos (falha mesmo com os testes verdes):

- pacote que descreve como existente o que só está planejado, ou que afirma fato de domínio em vez de apontar o documento que o contém;
- pacote que repete o `metodo.md`, o `sessoes-paralelas.md`, a arquitetura, o glossário ou os ADRs em vez de apontar para eles;
- valor de segredo em arquivo do pacote, ticket, PR ou conversa;
- dependência nova no projeto (npm, Python, navegador) só para o onboarding;
- passo de preparo da máquina sem comando de verificação.

## 3. Restrições

- Skills do harness em `nucleo/extensoes/metodo/skills/<nome>/SKILL.md`, registradas em `colecoes.json` (coleção `agent-harness`). Sem entrada em `extensoes`, a skill é sempre instalada.
- O `metodo.md` tem 156 linhas e o teto é 160 (`teste/metodo-principios.test.mjs`). Cabem poucas linhas novas.
- Toda skill citada em código inline nos textos do método existe numa coleção ou está na tabela "Skill citada" do trecho do `AGENTS.md`.
- Comando e item do `doctor` que não são do núcleo pertencem a uma extensão (`nucleo/extensoes/<nome>/extensao.mjs`), e o comando leva o nome dela, como o `ah wiki conferir`. A extensão só carrega com a chave ligada em `extensoes`. A `metodo` é ligada na preparação do projeto.
- Textos em português, pelas regras de `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`: "desenvolvedor" para a pessoa, "ramo de integração" para `git.base`, imperativo em procedimento, sem "você".
- Node 22 ou mais novo, sem dependências. Testes sem rede.

## 4. Pesquisa das skills existentes (critério de aceite 1)

### 4.1 Skills públicas de onboarding

Lidas em 14/12/2026, nas páginas públicas. Colunas de cobertura: (a) preparo da máquina com verificação por passo; (b) tabela de acessos e segredos; (c) método de trabalho do time, do ticket ao PR; (d) primeiro ticket ou primeiro PR; (e) manutenção do material; (f) pesquisa registrada antes da escrita; (g) perguntas ao dono do projeto.

| Skill | Origem e licença | Saída | Dependência além do agente | a | b | c | d | e | f | g |
|---|---|---|---|---|---|---|---|---|---|---|
| `understand-onboard` | TerminalSkills/skills, Apache-2.0 | `docs/UA_ONBOARDING.md` | Node, `jq` e o grafo de conhecimento de outro plugin | parcial | parcial | parcial | parcial | parcial | parcial | parcial |
| `wiki-onboarding` | microsoft/skills (plugin `deep-wiki`), MIT | `onboarding/` com quatro guias por público, de 400 a 2500 linhas | plugin `deep-wiki` | parcial | não | parcial | parcial | não | não | não |
| `wiki-onboarding` | sickn33/antigravity-awesome-skills, licença não vista | dois guias, sem caminho fixo | nenhuma | parcial | não | parcial | parcial | não | não | não |
| `codebase-onboarding-skill` | eabait, Apache-2.0 | `wiki/` com páginas numeradas | Python 3 e bibliotecas opcionais | parcial | não | não | não | não | parcial | parcial |
| `codebase-onboarding` | affaan-m/ECC, licença não vista | guia no chat e `CLAUDE.md` inicial | nenhuma | não | não | parcial | não | não | parcial | não |
| `codebase-onboarding` | alirezarezvani/claude-skills, licença não vista; lida só em parte | não especificada | Python 3 | parcial | não | não | não | parcial | parcial | não |
| `onboard-developer` | flitzrrr/opencode-processing-skills, repositório fora do ar (404) | `docs/onboarding.md` | subagente de outra skill da coleção | não visto | não visto | não visto | não visto | não visto | não visto | não visto |

Conclusões:

- Nenhuma cobre a tabela de acessos e segredos, o registro da pesquisa antes da escrita nem a manutenção com dono e conferência de links.
- Todas partem da leitura do código. Nenhuma lê o histórico das frentes e dos tickets para descrever o método praticado, que é o segundo relatório da referência da issue.
- Todas têm instruções e modelos em inglês. Três pedem Python, grafo ou plugin que o método não exige.
- A que chega mais perto, `understand-onboard`, depende de um grafo gerado por outro plugin.

**Decisão proposta:** nenhuma é instalada. O procedimento é próprio, em português. Ideias aproveitadas:

- critério de sucesso em cada passo do preparo da máquina (`understand-onboard`, `wiki-onboarding` da Microsoft);
- conferência de cada caminho e comando citado antes de gravar (`understand-onboard`);
- marca de lacuna no texto em vez de invenção, quando a pesquisa não acha a resposta (`codebase-onboarding-skill`);
- convenções de ramo, commit e PR observadas no histórico do git, e não presumidas (`codebase-onboarding` da ECC);
- critérios do primeiro ticket: pequeno, com teste ligado e longe das partes que todos usam (`understand-onboard`);
- nome de variável de ambiente no texto, nunca o valor (`understand-onboard`).

### 4.2 Skills das coleções já fixadas no método

| Skill | Coleção | Papel no onboarding | Decisão proposta |
|---|---|---|---|
| `research` | mattpocock-skills, já instalada | Conduz os dois relatórios de `docs/research/onboarding/` (máquina nova e método praticado) | **Usada**, citada pelo procedimento |
| `documentar` e `escrita` | agent-harness, já instaladas | Escrita e revisão das páginas do pacote | **Usadas**, citadas pelo procedimento |
| `arquitetura` | agent-harness, já instalada | Fonte do mapa do sistema | **Usada** por ponteiro |
| `wizard` | mattpocock-skills, fora da lista instalada | Gera um script bash que conduz a pessoa por passos que só ela faz (credenciais, painéis de terceiros) | **Fora por ora.** O preparo da máquina é acompanhado pelo agente do desenvolvedor novo. Fica como opção se o ensaio mostrar passos manuais longos |
| `teach`, `to-questionnaire`, `handoff` | mattpocock-skills, fora da lista instalada | Ensino em várias sessões, questionário para outra pessoa, passagem de sessão | **Fora.** Só o desenvolvedor as chama, e nenhuma trata de pacote versionado no repositório |

A coleção superpowers (7.0.2) não tem skill de onboarding nem de guia.

### 4.3 Pacote de onboarding do projeto de origem

Lido em 14/12/2026, a pedido do autor, no repositório privado que serve de referência à issue. Só a forma foi observada: nenhum nome, texto ou dado de lá entra aqui. O que a leitura acrescenta à descrição da issue:

| Prática observada | Efeito neste desenho |
|---|---|
| As decisões de conteúdo vieram de tickets (um mapa com pesquisas e decisões do dono), e cada página cita o ticket da decisão | As respostas do dono do projeto ficam no ticket da frente, e a página cita o ticket (6.1) |
| Os princípios ficam só no `AGENTS.md`; o passo 1 é um ponteiro, porque o agente carrega o `AGENTS.md` em toda sessão | Princípios num lugar só (6.1, passo 3) |
| A frente também criou a seção de princípios, o modelo de PR e o ponteiro no `README.md` da raiz | Ligações fora da pasta (6.1, passo 5) |
| Arquivos numerados com dois dígitos, um por passo; passo curto fica curto | Nomes dos arquivos (6.3) |
| O passo 3 segue a ordem do relatório e tem, em cada item, o que já vem no clone e o "Confira". Tem também uma conferência final e a seção "Conhecido e ainda não resolvido", com ticket | Conteúdo do `03-maquina.md` (6.3) |
| O relatório da máquina é uma tabela (item, versão vista, onde está, fonte), com ordem de instalação e lacunas numeradas; declara que nenhum valor de segredo foi lido | Formato do relatório (6.1, passo 2) |
| O relatório do método parte do git, dos planos e dos tickets: resumo em cinco linhas, ciclos reais com commit, princípios com a origem, hábitos com contagem | Formato do relatório (6.1, passo 2) |
| O pacote separa princípio (obrigatório) de metodologia (sugestão) e nunca afirma fato de domínio: aponta os documentos que existem | Conteúdo do `01`, do `04` e do `05`; pergunta da revisão (6.1) |
| A conferência cobria as páginas, o `README.md` da raiz e a seção de princípios; tinha lista de caminhos proibidos (documento aposentado que ainda existe); listava `arquivo:linha` | Itens 5, 6 e 7 da conferência e formato do detalhe (7.1) |
| A conferência era um comando próprio, que falhava com código 1 | Diferença mantida: aqui é aviso do `doctor` (5.3 e 11) |
| O projeto adotou um cofre depois, e o pacote ganhou um guia do cofre para o agente | Página `cofre.md`, só em projeto com cofre (6.3). O harness não traz guia de um cofre específico (5.4) |
| A verificação da frente incluiu o diff sem valor de segredo e a revisão com ênfase em "não afirma fato de domínio" | Critério de pronto (6.1) |

## 5. Questões em aberto da issue, com recomendação

As recomendações são do agente. O autor aprovou as cinco em 14/12/2026, e cada uma vale como decisão. A leitura do projeto de origem (4.3) acrescentou notas a 5.3 e a 5.4, sem mudar a decisão.

### 5.1 Skill própria, extensão separada ou trilha no `metodo.md`

**Recomendação:** skill própria, sempre instalada, em `nucleo/extensoes/metodo/skills/onboarding/`, com dois usos no mesmo texto: gerar ou atualizar o pacote (dono do projeto) e acompanhar a entrada (agente do desenvolvedor novo). No `metodo.md` entram uma linha na tabela "Etapas, skills e motivos" e um item na triagem, como foi feito com a `arquitetura`.

Motivos: todo projeto com mais de uma pessoa recebe gente nova; a skill só é carregada quando a etapa chega; uma extensão opcional exigiria que alguém soubesse ligá-la antes de precisar dela. Trilha nova não cabe: gerar o pacote é uma frente comum, na trilha Plano de partida.

Alternativas: extensão `onboarding` desligada por padrão, como a wiki (justifica-se só se houver comando próprio, ver 5.3); duas skills separadas, uma por uso.

### 5.2 Modelo fixo ou pesquisa em cada projeto

**Recomendação:** fixo só o esqueleto, e dentro da pasta da skill (`referencia/`), não em `modelos/`: o índice, os sete passos numerados com os títulos e a ordem, a tabela de acessos sem valores e a lista de perguntas ao dono do projeto. As partes que o harness já conhece (Node, `gh`, ganchos, `tools/ah`, skills instaladas, regras de sessões e frentes) entram como ponteiros para os documentos que o projeto já tem (`docs/agents/metodo.md`, `docs/agents/sessoes-paralelas.md`, `tools/ah doctor`). O resto vem dos dois relatórios de pesquisa, feitos em cada projeto.

Motivos: o `init` não deve criar `docs/onboarding/` num projeto que não pediu; texto copiado de modelo envelhece junto com o harness, e o ponteiro não.

### 5.3 Forma da conferência do pacote

**Recomendação:** item novo de aviso no `tools/ah doctor`, pela extensão `metodo`, ativo só quando `docs/onboarding/` existe. Confere os links relativos, os caminhos citados e a ordem dos passos no índice. A mesma conferência de caminhos passa a cobrir `docs/arquitetura/README.md`, pendência registrada no desenho da #1 (seção 5.5). A skill manda rodar o `doctor` antes do PR. Sem comando novo e sem trava em gancho.

Motivos: aviso não interrompe trabalho alheio ao pacote; o `doctor` já é o lugar das conferências do método; um comando `tools/ah onboarding conferir` pediria uma extensão só para ele.

Alternativas: comando próprio, numa extensão `onboarding`; só a instrução na skill, sem código.

Nota de 4.3: no projeto de origem, a conferência era um comando que falhava com código 1 e listava `arquivo:linha`. A decisão aprovada continua (aviso do `doctor`), e o detalhe do aviso passa a listar `arquivo:linha`. O comando com código de saída fica registrado na seção 11.

### 5.4 Acessos e segredos

**Recomendação:** o harness gera só a tabela de acessos, sem valores (o que o desenvolvedor recebe, de quem, como chega, onde fica na máquina, se entra no git), e aponta o cofre que o projeto já usa. A skill pergunta ao dono do projeto qual é o cofre e proíbe valor de segredo no pacote, em ticket, em PR e na conversa. Sem guia de cofre específico.

Nota de 4.3: em projeto com cofre, o pacote tem a página `cofre.md`, escrita a partir da pesquisa no próprio projeto (6.3). O harness continua sem trazer guia de um cofre específico.

### 5.5 Vídeos

**Recomendação:** fora do escopo. O modelo de cada passo aceita uma linha opcional com o endereço de um vídeo, e o texto prevalece sobre a fala. O gerador de `docs/video/` é ferramenta deste repositório e não é instalado nos projetos.

## 6. Skill `onboarding` (decisões do agente)

Pasta `nucleo/extensoes/metodo/skills/onboarding/`, com três arquivos:

| Arquivo | Conteúdo |
|---|---|
| `SKILL.md` | Resultado esperado, os dois usos em passos e o critério de pronto de cada um |
| `referencia/pesquisa.md` | Perguntas ao dono do projeto e formato dos dois relatórios |
| `referencia/pacote.md` | Esqueleto do pacote: arquivos, conteúdo de cada página, índice, acessos, cofre e manutenção |

A referência é carregada quando a etapa dela chega, como na skill `escrita`.

### 6.1 Uso 1: gerar ou atualizar o pacote

Feito numa frente comum, na trilha Plano de partida. Passos:

1. **Perguntas ao dono do projeto.** As respostas ficam registradas no ticket da frente, cada pergunta com a resposta. Cada página cita o ticket da decisão que usa. Lista em `referencia/pesquisa.md`:
   - público e meta da primeira semana;
   - quem decide, e como falar com essa pessoa;
   - o que o desenvolvedor novo faz e o que fica só com quem decide (merge, push, publicação);
   - acessos: o que a pessoa recebe, de quem, por onde chega e por onde ela pede cada acesso;
   - cofre de segredos em uso, se houver: quem dá o acesso, como listar os nomes dos itens sem mostrar valor e quem cadastra variável nova;
   - fluxo do PR: quem revisa, quem faz o merge e quem fecha a frente e o ticket depois do merge, e quem envia ao remoto o commit do histórico que o `close` grava;
   - primeiro ticket, escolhido de antemão;
   - trilha de leitura do domínio: documentos e ordem;
   - modelo de PR: a caixa do onboarding entra no modelo que existe, ou o modelo é criado;
   - vídeos: existem ou não;
   - princípios: o que vale sempre no projeto, para pessoa e para agente, e o que nunca se faz;
   - quem responde pela manutenção do pacote.
2. **Dois relatórios**, com a skill `research`, em `docs/research/onboarding/`:
   - `<data>-maquina-nova.md`: tabela por item (item, versão vista, onde está, fonte), ordem de instalação e lacunas numeradas. "Onde está" tem três valores: repositório (o item vem no clone), máquina (é preciso instalar ou pedir) e misto. De variável de ambiente, só o nome. O relatório declara que nenhum valor de segredo foi lido. A conferência é feita num clone novo, no ramo de integração (`git clone --branch <ramo de integração>`), com `AH_ESTADO` e `XDG_CACHE_HOME` em pastas vazias, para a máquina de quem gera o pacote não esconder o que falta;
   - `<data>-metodo-praticado.md`: resumo em cinco linhas, um ou dois ciclos reais com ticket e commit, skill por etapa, princípios com a origem de cada um, hábitos com a contagem no git, lacunas e cuidados para quem chega. Fontes: o git, os tickets, os planos e o histórico das frentes.
3. **Princípios num lugar só.** Os princípios ficam na seção "Princípios" do `AGENTS.md`, fora das marcas do harness. O passo 1 do pacote aponta para ela e não a repete. Sem a seção, depois do relatório do método, o agente propõe a seção num comentário do ticket, cada princípio com a origem. A seção entra no `AGENTS.md` com a resposta do dono do projeto; sem a resposta, não entra, e `01-principios.md` fica com a lacuna. Uma seção "Princípios" que já existe sem aprovação registrada vai ao dono do projeto como a proposta, sem ser apagada nem reescrita antes da resposta.
4. **Páginas** escritas com `documentar` e `escrita`, pelo esqueleto de `referencia/pacote.md`.
5. **Ligações fora da pasta.** O `README.md` da raiz aponta `docs/onboarding/README.md`. O modelo de PR ganha a caixa "Mudou algo citado em `docs/onboarding/`? A página foi atualizada neste PR."
6. **Conferência.** `tools/ah doctor`, rodado de dentro do worktree da frente, sem aviso no item do pacote; `git diff` da frente sem valor de segredo; cada comando de conferência do passo 3 executado, com a saída real copiada para a página e registrada no ticket ou no PR. Conferência que depende de acesso ausente na máquina de quem gera o pacote fica registrada como não executada nesta máquina, com o motivo. O item "Harness nesta máquina" é conferido no clone novo do passo 2, e não no worktree da frente, onde o `init` já rodou. No clone novo, o `init` roda com `AH_ESTADO` e `XDG_CACHE_HOME` apontadas para pastas vazias no mesmo comando; sem `AH_ESTADO`, o `init` trocaria a sigla da máquina de quem gera o pacote (revisão final). As outras conferências de `03-maquina.md` rodam no mesmo clone novo (retoque final).

Critério de pronto: os seis itens acima, mais a revisão da `documentar` com a pergunta "alguma página afirma fato de domínio ou descreve o planejado como existente?". Sobre os princípios, a seção "Princípios" do `AGENTS.md` é o texto que vale; no relatório do método fica a origem de cada princípio; as páginas do pacote não repetem os princípios.

Atualização do pacote: as respostas ficam no ticket da frente que gerou ou atualizou o pacote, e o índice do pacote, na seção "Manutenção", lista esses tickets. O agente compara a tabela de perguntas com as respostas registradas em todos os tickets listados (pergunta sem resposta, resposta que mudou) e cada página com o esqueleto. Pergunta respondida com lacuna conta como sem resposta. Com um PR aberto que muda `docs/onboarding/`, o dono do projeto é avisado antes, porque as duas correções caem nas mesmas páginas. O agente segue a decisão dele (esperar o merge desse PR ou seguir) e a registra no ticket. Corrigido no ensaio (rodada 3): antes, "refaça só o que mudou" não dizia como achar o que mudou.

Ordem dos passos: só o passo 1 é feito na sessão do plano, com o dono do projeto, antes do plano. Os passos 2 a 6 viram tarefas do plano. Corrigido no ensaio: a regra anterior, da revisão da tarefa 2, punha os passos 1 e 3 antes do plano, mas o passo 3 depende do relatório do método, que é tarefa do plano.

### 6.2 Uso 2: acompanhar a entrada

Para o agente do desenvolvedor novo. Antes de concluir que o pacote não existe, o agente confere o ramo do checkout. Sem `.harness/config.json`, o clone pode estar no ramo padrão do remoto, e o agente troca para o ramo de integração (`git branch -r`). Com o harness, o ramo de integração é o `git.base`. No pacote, o endereço do repositório vai sempre com o ramo de integração (retoque final).

Passos:

1. Leia o índice. Comece o passo 3 logo depois do passo 0, junto com a leitura dos passos 1 e 2: a instalação demora e não depende da leitura.
2. No passo 3, execute a conferência de cada item e mostre o comando e a saída. O que falhar entra numa lista de achados do pacote. A lista fica na conversa até o passo 4 desta lista, em que a frente abre. Na conferência de segredo aparece só o nome ou a presença, nunca o valor.
3. Segredo: peça o acesso pela via que está em `acessos.md`. Nunca peça, cole nem repita o valor na conversa.
4. Depois da máquina, siga os passos 4 a 6 do pacote, na ordem do índice. Primeiro ticket: abra a frente com `tools/ah open <nome> --tickets <número>`, como em qualquer trabalho. Registre a lista de achados num comentário do ticket.
5. Primeiro PR: inclui a correção de cada achado na página do pacote, num commit próprio, na frente do primeiro ticket, mesmo quando a trilha é Um commit. Sem achado, fica no PR a nota de que o pacote foi seguido sem correção.

O trabalho do desenvolvedor novo vai até o PR aberto, e o merge fica com quem decide. O ciclo termina por um de dois caminhos, conforme a resposta 6 do dono do projeto. O caminho que vale fica em `06-primeiro-pr.md`:

- padrão: depois do merge, o desenvolvedor novo atualiza o ramo de integração e roda `tools/ah close <nome> --resumo "<o que o ticket entregou>"` na frente dele, porque sem `--resumo` o histórico leva o título do último commit (retoque final). O `close` grava a linha do histórico num commit no ramo de integração, e fica na página quem envia esse commit ao remoto;
- outra pessoa fecha a frente: o desenvolvedor novo roda `tools/ah handoff <nome>` depois de abrir o PR. Essa pessoa retoma a frente com `tools/ah open <nome>` antes do merge e a fecha com `tools/ah close <nome>`. Na máquina do desenvolvedor novo, a frente fica passada desde o `handoff`, e o `close` dali tira só o registro e o worktree locais.

Corrigido na revisão final: a regra anterior punha a integração e o `tools/ah close` com quem faz o merge. Isso não se cumpria: a frente está ativa na máquina do desenvolvedor novo, e de outra máquina o `open` e o `takeover` recusam. A retomada de outra máquina acha a passagem nos tickets, e por isso a frente do primeiro ticket abre com `--tickets`.

Critério de pronto: a conferência final do passo 3 passou, e o primeiro PR foi aberto com os achados tratados.

Corrigido no ensaio (rodada 2): o "passo 4" do item 2 era ambíguo (o da skill ou o do pacote); a trilha Um commit não previa o commit das correções; o último passo da trilha mandava integrar, o que o desenvolvedor novo não faz. O fechamento da frente segue os dois caminhos acima.

### 6.3 Esqueleto do pacote (`referencia/pacote.md`)

Arquivos de `docs/onboarding/`, com dois dígitos no nome, como no projeto de origem:

| Arquivo | Conteúdo |
|---|---|
| `README.md` | Índice: para que serve o pacote, a tabela dos passos na ordem, o aviso de começar o passo 3 logo depois do passo 0, junto com a leitura do 1 e do 2, "O que este pacote não é" e "Manutenção" |
| `00-boas-vindas.md` | Meta da primeira semana, roteiro por dia escrito a partir da meta (sugestão), quem decide, como falar com essa pessoa, o que o desenvolvedor novo faz e o que não faz |
| `01-principios.md` | Ponteiro para a seção "Princípios" do `AGENTS.md`; diferença entre princípio (obrigatório) e método (sugestão) |
| `02-mapa-do-sistema.md` | Ponteiro para `docs/arquitetura/README.md`; tabela "o quê, onde" (glossário, ADRs, wiki, specs e planos, regras das sessões) |
| `03-maquina.md` | Itens na ordem do relatório da máquina nova; em cada item, o que já vem no clone, o que instalar e a conferência; conferência final; "Conhecido e ainda não resolvido", com o ticket |
| `04-metodologia.md` | Ponteiro para `docs/agents/metodo.md` e `docs/agents/sessoes-paralelas.md`; o que é próprio do projeto no relatório do método, com a data do relatório; contagem que muda a cada commit fica no relatório |
| `05-trilha-de-leitura.md` | Documentos do domínio na ordem, com o que tirar de cada um e o aviso do que é proposta |
| `06-primeiro-pr.md` | O primeiro ticket; antes do código; frente e ramo; commits; verificação local; abertura do PR; revisão e merge; quem faz o merge e quem fecha a frente e o ticket depois do merge (qual dos dois fins de ciclo de 6.2 vale); o que o desenvolvedor novo nunca faz; "Achados do pacote". A trilha é escolhida pelo agente, como no `metodo.md`; o formato de commit e de ramo vem do `git log` e da configuração |
| `acessos.md` | Tabela sem valores: o quê, quem dá, como chega, onde fica na máquina, entra no git ou não. Aviso no topo: nenhum valor entra no git |
| `cofre.md` | Só em projeto com cofre: como o agente confere o acesso sem mostrar valor, o que o agente não faz, máquina nova, variável nova |

O projeto pode ter outras páginas de apoio, ligadas a partir do índice ou de um passo. A página de apoio fica na própria pasta, sem subpasta, porque o `doctor` não lê subpasta.

Seção "Manutenção" do índice: o responsável pela manutenção (pergunta 12); gatilhos (o PR que muda algo citado, o primeiro PR de cada pessoa nova, o `tools/ah doctor`, a atualização do harness no projeto); a caixa do modelo de PR; os tickets das frentes que geraram ou atualizaram o pacote.

Ferramentas: toda ferramenta que a máquina precisa ter (git, Node, gh) é item de `03-maquina.md`, com instalação, entrada na conta quando houver (`gh auth login`) e conferência. Por ponteiro, sem pesquisa, vem só a explicação do que é do harness: ganchos (`tools/ah doctor`; a instalação na máquina fica no item "Harness nesta máquina"); skills e coleções (`tools/ah metodo instalar`); regras de frentes e sessões (`docs/agents/sessoes-paralelas.md`); o método (`docs/agents/metodo.md`). Corrigido no ensaio (rodada 2): a regra anterior punha Node e gh por ponteiro, e o gh ficou fora da página; o `doctor` só confere, sem ensinar a instalar nem a entrar na conta.

Item fixo "Harness nesta máquina", em `03-maquina.md`, logo depois do clone do repositório. Num clone novo, faltam a sigla da máquina e os ramos locais, e o `tools/ah init` recusa na cópia instalada. O item manda clonar o agent-harness e pô-lo no commit do campo commit de `.harness/nucleo/MANIFEST.json` (`git -C <cache> checkout --detach <commit>`, com a `<cache>` nomeada pelos 12 primeiros caracteres do commit), rodar o `init` desse clone na pasta do projeto com `--sigla` e `--sem-protecao` e conferir com `git status --short` vazio e `tools/ah doctor` sem falha. A proteção dos ramos no servidor é do dono do projeto. O resultado esperado do `init` é o código 0, sem "Não sobrescrevi"; os ramos em "Criei" dependem do que o clone já tem, e a saída pode ter outras linhas, como a da CI. Com "Não sobrescrevi" ou outro código, o desenvolvedor novo para e fala com o dono do projeto, sem `--sobrescrever`. A sigla é da máquina, e não do projeto: sem a falha da sigla no `doctor`, o `init` roda sem `--sigla` e mantém a sigla gravada. A sigla não é fixada na página: o desenvolvedor novo escolhe 2 a 4 letras minúsculas ainda não usadas no histórico das frentes. O histórico só tem a sigla de quem já fechou frente, e por isso a escolha é conferida com o dono do projeto quando há outra pessoa nova. O projeto não registra o endereço do agent-harness: quem gera o pacote escreve na página o endereço que a máquina dele usou (`git remote get-url origin` na origem de `origem.json`). Endereço que só vale na máquina de quem gera o pacote, ou que não é o da equipe, vira pergunta ao dono do projeto, com a resposta no ticket. Os dois endereços da página, o do repositório do projeto e o do agent-harness, ficam sem usuário, senha ou token. Corrigido na revisão final: antes, o item clonava pela tag `v<versao>`, e o projeto instalado de um commit sem tag ficava sem caminho; agora vale o commit do manifesto, e a atualização do harness no projeto é gatilho de atualização do item. O `doctor` exige zero falha; aviso que depende de decisão do dono do projeto vai para "Conhecido e ainda não resolvido", e o desenvolvedor novo não segue o "Faça" dele. O relatório da máquina nova é conferido num clone novo, com `AH_ESTADO` e `XDG_CACHE_HOME` em pastas vazias. O clone do repositório, em `03-maquina.md`, é feito no ramo de integração (`git clone --branch <ramo de integração>`), porque o ramo padrão do remoto pode não ter o que está só nele. As skills vêm no clone: o desenvolvedor novo não roda `tools/ah metodo instalar`.

Quando um item pode esperar um acesso (a chave do cofre), fica no "Confira" também a saída vista durante a espera.

No preparo da máquina, a saída esperada de cada "Confira" é copiada da execução real do passo 6, com a versão da ferramenta quando a saída muda com ela. Nos exemplos, Carla é a dona do projeto e Ana Souza, a desenvolvedora nova.

## 7. Conferências do `doctor` (decisões do agente)

Módulo novo `nucleo/extensoes/metodo/caminhos.mjs`, com dois itens acrescentados a `doctor.mjs`. Os dois são aviso. Os dois conferem o checkout em que o comando roda, como o `ah wiki conferir`: dentro do worktree de uma frente, valem as páginas do worktree. A lista `onboarding.proibidos` vem da configuração do projeto. (Corrigido no ensaio: antes, os dois conferiam o checkout principal, e o aviso só aparecia depois do merge.)

### 7.1 `Pacote de onboarding (metodo)`

Sem a pasta `docs/onboarding/`, o item fica `ok`. Com a pasta, confere:

1. o índice `docs/onboarding/README.md` existe;
2. há uma página para cada prefixo de `00-` a `06-`, e o índice liga as sete em ordem crescente. Vale a ordem como subsequência dos links do índice: o aviso antes da tabela, que cita o passo 3 e o passo 0, não conta. Prefixo repetido dá um achado que cita os dois arquivos;
3. todo link relativo das páginas `.md` da pasta aponta para arquivo ou pasta que existe (a âncora é ignorada; endereço com esquema, como `https:`, fica fora);
4. todo caminho citado em código inline existe (regra em 7.3);
5. o `README.md` da raiz cita `docs/onboarding/`;
6. os links relativos da seção "Princípios" do `AGENTS.md`, quando a seção existe;
7. nenhum caminho da lista `extensoes.metodo.onboarding.proibidos` aparece nas páginas, como trecho do texto da linha ou como alvo de link relativo resolvido a partir da raiz (`../velho.md` numa página do pacote é `docs/velho.md`). A lista é opcional e serve para documento aposentado que ainda existe.

No detalhe do aviso ficam os achados como `arquivo:linha: motivo`, os que cabem em 280 caracteres (até cinco, ao menos um, e o primeiro cortado com `…` se sozinho passar do limite), e a contagem do resto. No conserto fica a ordem de corrigir a página no mesmo PR.

### 7.2 `Caminhos da arquitetura (metodo)`

Sem `docs/arquitetura/README.md`, o item fica `ok`. Com ele, confere os itens 3 e 4 de 7.1 nas páginas `.md` de `docs/arquitetura/`. Fecha a pendência da seção 5.5 do desenho da #1.

### 7.3 Caminho citado em código inline

Conta como caminho o código inline que:

- não tem espaço e tem ao menos uma barra;
- não começa com `/`, `~`, `-`, `@` nem com esquema (`https:`);
- não tem `<`, `>`, `*`, `$`, `{`, `}`, `(`, `)`, `=`, `,` nem `...`;
- tem o primeiro segmento presente na raiz do repositório.

O sufixo de linha (`:12`, `:12-20`, `:12:5`) e a âncora (`#secao`, só no último segmento: `docs/c#/guia.md` fica inteiro) são retirados antes da conferência, e o achado cita o caminho sem eles. O caminho é procurado a partir da raiz. Bloco de código cercado fica fora.

A última condição evita aviso falso em nome de ramo (`origin/develop`, `feature/pix`) e em rota (`pedidos/123`). O custo é conhecido: caminho cuja pasta de topo foi removida ou renomeada não é acusado.

## 8. `metodo.md` (decisões do agente)

Duas linhas novas (156 → 158, teto 160):

- em "Triagem antes da trilha": **Desenvolvedor novo no projeto.** Quando o desenvolvedor avisa que uma pessoa vai entrar no projeto, ou que ele mesmo acabou de entrar, carregue a skill `onboarding`. Sem `docs/onboarding/README.md`, sugira a frente que gera o pacote, com o dono do projeto, na trilha Plano de partida;
- na tabela "Etapas, skills e motivos": linha "Entrada de desenvolvedor novo", com as skills `onboarding`, `research` e `documentar`, o que fica escrito (`docs/onboarding/` e os relatórios em `docs/research/onboarding/`) e o motivo.

## 9. Mudanças nos arquivos

- `nucleo/extensoes/metodo/skills/onboarding/` (novo, três arquivos);
- `nucleo/extensoes/metodo/colecoes.json`: `onboarding` na coleção `agent-harness`, sem entrada em `extensoes`;
- `nucleo/extensoes/metodo/caminhos.mjs` (novo) e dois itens em `doctor.mjs`;
- `nucleo/extensoes/metodo/extensao.mjs`: a chave opcional `onboarding.proibidos` em `validarConfig`;
- `nucleo/extensoes/metodo/modelos/metodo.md`: seção 8;
- `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md`: o critério de pronto cita o item do `doctor`;
- testes: `teste/metodo-caminhos.test.mjs` (novo, as duas conferências), `teste/metodo-onboarding.test.mjs` (novo, partes essenciais dos textos), `teste/metodo-origem.test.mjs` e `teste/metodo-principios.test.mjs` (listas);
- `docs/referencia/comandos.md`: os dois itens na tabela "Conferências do `doctor`" do `metodo` e a chave `onboarding.proibidos`;
- `README.md` (onze skills do harness) e `docs/guia/comecar.md` (item da triagem);
- registro em `docs/superpowers/plans/`, com o ensaio.

## 10. Ensaio (critério de aceite 6)

Numa loja descartável com o harness e o método instalados e o `gh` falso:

1. um agente sem contexto recebe o pedido de gerar o pacote, com as respostas do dono do projeto num arquivo;
2. outro agente sem contexto faz o papel do desenvolvedor novo e segue o pacote até abrir o primeiro PR;
3. no registro ficam o que faltou na skill e no esqueleto, e os consertos.

Feito com subagentes desta sessão. O ensaio com agente instalado no laboratório depende do login de laboratório do autor.

## 11. Fora desta frente

- comando com código de saída para a CI (`tools/ah onboarding conferir`). No projeto de origem, a conferência era um comando que falhava com código 1. Aqui ela é aviso do `doctor`, por decisão do autor (5.3);
- skill `wizard` para os passos manuais do preparo da máquina;
- vídeos (5.5).

## 12. Correção do núcleo achada no ensaio

Na rodada 2 do ensaio, a desenvolvedora nova clonou a loja já instalada. No clone novo, só o ramo de integração existe localmente, e o passo 5 do `init` criava `stage` e `main` a partir dele: os dois ficavam diferentes de `origin/stage` e `origin/main`. Conserto: o ramo local que falta nasce de `<remoto>/<ramo>` quando ele existe no remoto. Na revisão final, a regra ganhou a ordem completa, porque com `origin/main` e sem `origin/stage` a `stage` local nascia do ramo atual, com trabalho não publicado: `<remoto>/<ramo>`; o primeiro protegido local; o primeiro protegido do remoto (`<remoto>/<protegido>`); o ramo atual. Nada é empurrado nem trocado de ramo. O teste da segunda máquina, em `teste/init.test.mjs`, mostra também que o `init` rodado do clone na mesma versão grava a sigla e não muda arquivo rastreado.

Na rodada 3, a repetição do ensaio achou outra falha do `init` rodado de novo: o histórico das frentes (`docs/agents/historico-das-frentes.md`) difere do modelo depois do primeiro `close`. O `init` parava nele com "Não sobrescrevi" e código 1, e o "Faça" mandava o `--sobrescrever`, que apagava o histórico. Conserto: o histórico é dado do projeto, como `.harness/config.json`. O `init` o cria quando falta e nunca o troca, nem com `--sobrescrever`.

## 13. Decisões das pendências (14/12, depois da entrega)

Depois do merge da #2, o autor decidiu as sete pendências do registro, uma a uma.

1. **Segunda máquina.** O `tools/ah init` passa a funcionar na cópia instalada, num modo restrito: grava a sigla e cria os ramos locais que faltam, sem mudar arquivo do projeto nem a proteção dos ramos. O `tools/ah doctor` e o `tools/ah open` já mandavam rodar `ah init --sigla <sigla>`, e na cópia instalada o conselho levava à recusa. O item "Harness nesta máquina" do pacote cai para um comando, sem clone do agent-harness.
2. **Endereço do agent-harness.** O projeto continua sem registrar o endereço. Com a decisão 1, o desenvolvedor novo não precisa dele, e a skill deixa de mandar escrevê-lo na página. Gravar o endereço no manifesto mudaria o arquivo entre máquinas com endereços diferentes (SSH e HTTPS).
3. **Fim do ciclo do desenvolvedor novo.** A escolha entre os dois fins sai de um fato do projeto, perguntado ao dono na pesquisa: o ramo de integração aceita push direto do desenvolvedor novo? Aceita: ele fecha a própria frente e envia o ramo de integração. Não aceita: ele passa a frente com `tools/ah handoff`, e quem a fecha envia. Sem a resposta, vale o segundo fim, com a lacuna marcada.
4. **Merge por squash.** O `tools/ah close` reconhece a frente integrada por um PR: quando só restam commits do ramo fora do ramo de integração e do remoto, ele procura no GitHub um PR integrado desse ramo com o mesmo commit no topo. A igualdade do topo é a prova, em qualquer data e modo de integração (squash, merge ou rebase). Achado o PR, a frente fecha. O ramo local sai com `git branch -D`, depois de uma reconferência do topo feita com o worktree já removido. Sem rede ou sem PR, a recusa continua, com saídas próprias para cada caso.
5. **Três commits `fix(init)`** (`ac080d3`, `c18da35`, `8d056ff`): mantidos.
6. **Conferência do pacote.** Continua aviso do `tools/ah doctor` (5.3). O `doctor` inteiro não serve à CI, porque confere itens da máquina. Uma opção do `doctor` só para a documentação cabe depois, se um projeto pedir.
7. **Página `cofre.md`.** Só em projeto com cofre. A regra geral dos segredos fica em `acessos.md`, e o harness não escolhe ferramenta de segredo.

As decisões 1 e 4 mudam o núcleo e estão em `docs/referencia/comandos.md`. As decisões 2 e 3 mudam a skill `onboarding` (`referencia/pesquisa.md` e `referencia/pacote.md`). As seções 6.1 a 6.3 deste desenho descrevem o item "Harness nesta máquina" e o fim do ciclo como eram antes destas decisões.
