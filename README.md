# Baia Harness

**agent-harness**: um agent harness para equipes de agentes de código.

O Baia Harness é um harness para várias sessões de agentes de código no mesmo repositório. Cada sessão trabalha numa frente própria, com ramo e worktree, e um conjunto de comandos coordena os ramos, as travas no gancho do agente, o estado local e os tickets no GitHub. O harness requer Node 22 ou mais novo e não tem dependências.

Para começar a trabalhar com o método depois de instalar, leia o guia [Começar a usar o agent-harness e o método](docs/guia/comecar.md). Os princípios, os papéis e o fluxo completo são explicados no [manual do método](docs/manual/README.md), em escrita.

O nome (lê-se "BAI-a") junta três sentidos: no Rio Grande do Sul, baio (baia, no feminino) é o animal de pelo pardo, como o leão baio, nome gaúcho do puma; baia é também o compartimento onde cada animal fica, a ideia de organização e controle que o harness dá às sessões de agente; e a palavra termina em "ia". A mascote é a Baia, uma puma programadora que segura as rédeas dos agentes para que sigam as determinações e cheguem aos objetivos. Ela é do IFSul – Câmpus Passo Fundo, onde acontece a disciplina de Programação Agêntica. A história completa está no [`docs/marca.md`](https://github.com/elderbernardiifsul/agent-harness-identidade/blob/main/docs/marca.md#o-nome-e-a-mascote) do repositório de identidade.

## Instalar num projeto (instruções para o agente)

Esta seção é para o agente de código que recebeu o endereço deste repositório (https://github.com/elderbernardiifsul/agent-harness), ou um clone dele, com um pedido como "instale o harness daqui" ou "prepare meu projeto". Ela é o único lugar do procedimento. A skill `preparar-projeto`, instalada no projeto, aponta para cá. O desenvolvedor não digita comando: o agente executa cada passo, mostra o resultado e pede licença antes de instalar algo na máquina do desenvolvedor, criar algo no GitHub ou executar código baixado.

1. **Confirmar o alvo.** Confirme com o desenvolvedor a pasta do projeto e se ele já existe. Projeto existente: precisa ser um repositório git com pelo menos um commit. Com alteração solta, peça a ele que a commite ou guarde antes. Projeto novo: `git init -b main` na pasta e um primeiro commit (`git commit --allow-empty -m "começo"`), depois de conferir a identidade do git (passo 2). Com o `gh` autenticado (passo 2) e o "sim" do desenvolvedor, `gh repo create <dono>/<nome> --private --source . --push` (privado, salvo pedido dele). Sem o `gh` autenticado, o projeto fica local, e o repositório no GitHub pode vir depois.
2. **Conferir os requisitos.** `node --version` (22 ou mais novo) e `git --version`. Antes do primeiro commit, confira `git config user.name` e `git config user.email`. Se estiverem vazios, pergunte ao desenvolvedor o nome e o e-mail dele. Grave-os no projeto, com `git config`, ou na máquina, com `--global`, como ele preferir. O `gh` autenticado (`gh auth status`) é opcional: sem ele, o `init` pede `--sigla`, e o projeto fica sem repositório no GitHub, sem proteção de ramo e sem os rótulos de triagem. Faltando Node ou git, diga ao desenvolvedor o que falta e como instalar no sistema dele, e espere o "sim" antes de instalar.
3. **Trazer o harness.** Com um clone dado pelo desenvolvedor, ele é a `<origem>`: siga para o passo 4. Sem clone:
   - Ache a versão. `git ls-remote --tags --sort=-v:refname https://github.com/elderbernardiifsul/agent-harness 'v*'` lista as tags da mais nova para a mais antiga: use a primeira `vX.Y.Z` sem sufixo (pule as de teste, como `v0.3.0-rc1`). Sem tag publicada, use a `main`.
   - Baixe numa pasta de cache da máquina, fora do projeto: `git clone --depth 1 --branch <tag ou main> https://github.com/elderbernardiifsul/agent-harness <pasta temporária>`, e veja o commit baixado com `git -C <pasta temporária> rev-parse HEAD`. A `<cache>` é `${XDG_CACHE_HOME:-$HOME/.cache}/agent-harness/<versão>` (em outro sistema, o equivalente que o agente escolher), com a tag (`v0.3.0`) ou, na `main`, `main-<7 primeiros caracteres do commit que o rev-parse deu>`. Mova a pasta temporária para lá. Uma `<cache>` que já existe só é reaproveitada se `git -C <cache> status --porcelain` sair vazio e o `rev-parse HEAD` dela der o mesmo commit. Se não, baixe de novo noutra pasta.
   - Mostre ao desenvolvedor a origem (o endereço), a versão e o commit, e peça a confirmação antes de executar qualquer coisa da `<cache>`. Sem o "sim", pare.

   Daqui em diante, a `<origem>` é a `<cache>` (ou o clone dado). Mantenha a pasta: o projeto a registra como origem do núcleo, e o `doctor` avisa quando ela some. Para recriá-la, repita este passo com a mesma versão.
4. **Instalar o núcleo.** Na pasta do projeto: `node <origem>/nucleo/bin/ah.mjs init`. Pergunte ao desenvolvedor se ele vai usar o Antigravity (se o agente é o Antigravity, a resposta é sim). Se a resposta é sim, rode `node <origem>/nucleo/bin/ah.mjs init --agentes claude-code,antigravity`, que instala também os ganchos dele, em `.agents/hooks.json`. Se ninguém do grupo vai usar o Claude Code nem o Antigravity, o projeto é só de Codex ou OpenCode, que ainda não têm adaptador de ganchos. Nesse caso, rode `node <origem>/nucleo/bin/ah.mjs init --agentes nenhum`, que não instala ganchos, `.claude/` nem `CLAUDE.md`. Sem o `gh`, acrescente `--sigla` com 2 a 4 letras minúsculas (`--sigla as` para Ana Souza). Na primeira instalação, a saída padrão do `init` começa com a abertura do Baia Harness (a cabeça da Baia e o letreiro, em ASCII). Os avisos saem no erro padrão e, com os dois juntos, podem aparecer antes dela. Na primeira resposta ao desenvolvedor depois do `init`, mostre a abertura tal como saiu, num bloco de código, sem resumir, e os avisos depois. O `init` termina com os comandos do commit: faça-o no ramo de integração, `develop` (`git switch develop`, depois o `git add -- …` e o `git commit` que ele imprimiu). Num repositório que já tem `dev` e não tem `develop`, o `init` adota a `dev` como ramo de integração e diz isso na saída. Nesse caso, onde este procedimento diz `develop`, leia `dev`.
5. **Ligar o método.** Em `.harness/config.json`, no objeto `extensoes` (que o `init` deixa vazio), acrescente as três extensões do método e a `baia`, mantendo as que já estiverem lá:

   ```json
   "extensoes": { "metodo": { "agentes": ["claude-code"] }, "registros": true, "modelo": true, "baia": true }
   ```

   A `baia` é a voz da mascote do harness: uma linha curta ao abrir, fechar e passar uma frente e no começo da sessão. Para desligá-la, `"baia": false` (ou `AH_BAIA=0` no ambiente).

   No campo `extensoes.metodo.agentes` ficam os agentes que o desenvolvedor vai usar, entre os que o método suporta: `claude-code`, `codex`, `opencode` e `antigravity`. O agente que faz a instalação entra sempre, se for um deles. Agente fora dessa lista não entra (escolher o mais parecido não vale). Registre só os suportados e avise o desenvolvedor de que as skills não serão copiadas para o agente dele. Avise também que o roteiro para adaptá-lo está em `docs/agentes/` deste repositório.

   O `agentes` da raiz do `.harness/config.json` é outra lista: os agentes cujos ganchos (as travas automáticas) o `init` do passo 4 instalou. Só o Claude Code e o Antigravity têm adaptador, e a lista fica `["claude-code"]`, `["claude-code", "antigravity"]` ou, num projeto só de Codex ou OpenCode, `[]`, conforme o `--agentes` do passo 4. Com alguém do grupo no Claude Code, ela guarda o `claude-code` mesmo que o desenvolvedor use o Codex ou o OpenCode. Os ganchos, o `.claude/` e o `CLAUDE.md` não atrapalham esses agentes e valem para o colega que usa o Claude Code. Explique isso ao desenvolvedor, que vai ver esses arquivos no projeto. Com a lista vazia (`--agentes nenhum`), esses arquivos não existem, e as travas não valem para ninguém do grupo. Explique isso também. Não mexa nessa lista aqui: o `init` só instala os ganchos quando roda. Se o Antigravity entrar depois, ponha a lista nova em `agentes` e rode o `init` de novo. A mesma instrução está na recusa do `init` a um `--agentes` diferente da configuração.

   Com `codex` na lista, avise o desenvolvedor dos limites do sandbox padrão do Codex (`workspace-write`). Nesse sandbox, as pastas `.git`, `.agents` e `.codex` do projeto ficam somente leitura, e o Node não consegue iniciar o git (`EPERM`). Com isso falham o `git init` e os commits, a cópia das skills para `.agents/skills` e todo `tools/ah`. O desenvolvedor deve abrir o Codex com um sandbox que permita escrever nessas pastas e iniciar o git. A alternativa é aprovar fora do sandbox cada um desses comandos (git, `tools/ah`), não só os `tools/ah`. Se o agente é o Codex, isso vale para ele desde o passo 1.

   Antes de rodar, avise o desenvolvedor do que o `tools/ah metodo instalar` faz e peça o "sim". O comando baixa duas coleções de skills de terceiros (Superpowers e as skills do Matt Pocock) e as copia para o projeto com a licença. O commit de cada coleção está fixado em `nucleo/extensoes/metodo/colecoes.json`. Com o projeto ligado a um repositório no GitHub, o comando também cria nele os rótulos de triagem que faltam. Depois, rode `tools/ah metodo instalar` e faça, na `develop`, o commit que ele indica (ele já leva o `.harness/config.json`).
6. **Identidade visual: criar ou referenciar (projeto com interface).** O que é o repositório de identidade, como decidir entre criar e referenciar e o que perguntar ao desenvolvedor: [`docs/referencia/identidade-visual.md`](docs/referencia/identidade-visual.md) (no projeto, `.harness/nucleo/docs/referencia/identidade-visual.md`). Faça este passo no checkout principal, na `develop`, mesmo com uma frente aberta (o motivo está na seção "Onde fazer a tarefa" do documento). Pergunte ao desenvolvedor se o projeto tem interface (tela, página, aplicativo). Sem interface, pule para o passo 7. Com interface, pergunte se o grupo já tem um repositório de identidade visual (tokens, marca e as ferramentas que os levam à aplicação).
   - **Sem repositório.** Com o "sim" do desenvolvedor, crie o do grupo ao lado do projeto, nunca dentro dele. Rode os comandos abaixo na pasta que contém a do projeto, para o repositório ficar em `<pasta do projeto>-identidade`. Com o `gh` autenticado: `gh repo create <dono>/<pasta do projeto>-identidade --template elderbernardiifsul/agent-harness-identidade --private --clone`, onde `<dono>` é o login do desenvolvedor no GitHub ou a organização do grupo (pergunte a ele). O modelo usado assim não passa as tags dele (se o clone vier vazio, espere alguns segundos e rode `git pull` nele). Sem o `gh`: `git clone https://github.com/elderbernardiifsul/agent-harness-identidade <pasta do projeto>-identidade` e, nele, apague as tags do modelo (`git tag -l 'v*' | xargs git tag -d`) e o remoto (`git remote remove origin`). A forma do PowerShell para apagar as tags está no passo 1 do `docs/trocar-a-identidade.md` de lá. O repositório fica local até o grupo ter um.
   - **No repositório de identidade recém-criado.** O nome e a descrição do projeto em `identidade.config.json` e, se o desenvolvedor quiser já, a cor principal (senão fica a do modelo, para trocar depois pela skill `identidade`); `npm run gerar`, `npm test`, o commit e a primeira tag do grupo, `v0.1.0` (as versões do grupo começam do zero, como está no `docs/trocar-a-identidade.md` de lá). Com remoto e o "sim" do desenvolvedor (enviar a tag publica a versão), envie o commit e a tag (`git push origin HEAD v0.1.0`).
   - **Repositório que já existe.** Use a URL dele na `origem` e, no lugar da `v0.1.0`, a versão mais nova que `tools/ah identidade versoes` listar (depois de ligar a extensão, abaixo). Sem nenhuma tag, lance a primeira, `v0.1.0`, como no item anterior. Para lançar a tag (ou rodar o `mudanca.mjs`), clone-o ao lado do projeto, se ainda não há clone: `git clone <URL>` na pasta que contém a do projeto.
   - **No projeto.** Em `.harness/config.json`, no objeto `extensoes`, acrescente `"identidade": { "origem": "<URL do repositório de identidade>" }`, mantendo as outras. Use a URL. Sem remoto, use o caminho relativo `../<pasta do projeto>-identidade`. Esse caminho vale a partir da pasta do projeto e só nesta máquina, por isso o `doctor` dos colegas avisa. Repositório privado: o git desta máquina precisa ter acesso a ele (com o `gh`, `gh auth setup-git`). Rode `tools/ah metodo instalar`, que traz a skill `identidade`, e faça na `develop` o commit que ele indica. O comando seguinte executa o instalador baixado da tag: mostre ao desenvolvedor a origem e a versão e peça o "sim". Com ele, rode `tools/ah identidade instalar --versao v0.1.0` (ou a versão escolhida acima) e faça na `develop` o commit que ele indica.
7. **Conferir.** `tools/ah doctor`. Relate ao desenvolvedor o que ficou instalado, cada aviso e o que fazer com ele.
8. **Quando algo falha.** O motivo e uma linha `Faça:` com o próximo passo estão em toda recusa do harness. Siga essa linha e repita o passo. Sem `Faça:`, ou quando a mesma recusa volta, pare e relate ao desenvolvedor o comando, a saída e o que tentou.

Para reparar uma instalação que já existe, rode `tools/ah doctor` na pasta do projeto e siga o "Faça" de cada item que não estiver ok.

## Usos deste repositório

1. **Base para iniciar projetos.** O `ah init` instala o harness num repositório novo ou existente, e o método (as skills e o trecho do método no `AGENTS.md`) vem em seguida. A partir daí, as sessões do agente trabalham no projeto sob as regras do harness. Veja "Instalar num projeto (instruções para o agente)" e "Usar o harness depois da instalação".
2. **Laboratório.** Instalado num projeto descartável, o harness permite observar várias sessões em paralelo, as recusas das travas, a passagem de bastão e a fila de trabalho pesado, sem rede e sem tocar em projeto real. Veja "Laboratório".
3. **Objeto de estudo.** O repositório guarda o desenho, os planos de cada etapa, os registros de execução e de revisão e os ensaios com agente real. Com esse material, é possível estudar que problemas o harness trata, com que mecanismo e quais são os limites dele. Veja [`docs/estudo/`](docs/estudo/README.md).

As regras do harness valem nos projetos que o instalam. O desenvolvimento deste repositório não passa por elas: aqui não há frentes, travas nem PR obrigatório ([`AGENTS.md`](AGENTS.md)).

## Situação do harness

Versão 0.7.2, beta candidata a lançamento: o escopo do lançamento está fechado, e a 1.0.0 sai depois do uso em projeto real. A `dev` tem o estado mais recente. `stage` e `main` recebem a `dev` quando o autor publica.

- **Núcleo (projeto 1 do desenho): fechado.** As fatias 0 a 5 estão entregues, e as pendências delas foram tratadas ([registro do fechamento](docs/superpowers/plans/2026-11-26-fechamento-do-nucleo.md)).
- **Método e conhecimento (projeto 2): entregue.** São nove extensões (`recursos`, `metodo`, `registros`, `modelo`, `wiki`, `ambiente`, `migracao`, `prova` e `orquestracao`, descritas na seção "Extensões" de [`docs/referencia/comandos.md`](docs/referencia/comandos.md)) e doze skills do harness (`preparar-projeto`, `arquitetura`, `documentar`, `escrita`, `onboarding`, `seguranca`, `orquestrar`, `wiki-ingerir`, `wiki-consultar`, `wiki-conferir`, `reuniao-ingerir` e `identidade`). As coleções de terceiros vêm com versão fixada: Superpowers 7.0.2 e as skills do Matt Pocock 1.3.2, entre elas a `writing-for-agents`. Para instalar, veja "Instalar num projeto (instruções para o agente)", acima. Para trabalhar com o método depois, veja o guia [Começar a usar o agent-harness e o método](docs/guia/comecar.md).
- **Na 0.4.0, a marca e a Baia.** O harness passou a se chamar Baia Harness. A extensão `baia` dá voz à mascote: uma linha curta ao abrir, fechar e passar uma frente e no começo da sessão. O `init` da primeira instalação abre com a cabeça da Baia e o letreiro em ASCII.
- **Identidade visual (projeto 3): a parte do harness entrou na 0.4.0.** A extensão `identidade` (`versoes`, `instalar`, `conferir` e `cores`, e dois itens do `doctor`) liga o projeto ao repositório de identidade do grupo, criado do modelo [agent-harness-identidade](https://github.com/elderbernardiifsul/agent-harness-identidade). O que precisa ser verdade em cada caso (trocar a marca, lançar uma versão, aplicar, atualizar, conferir cores) está na skill `identidade`. A preparação ganhou o passo 6, "Identidade visual: criar ou referenciar (projeto com interface)", explicado em [`docs/referencia/identidade-visual.md`](docs/referencia/identidade-visual.md).
- **Na 0.5.0, o Antigravity e os nomes git-flow.** O Antigravity ganhou adaptador de ganchos (`init --agentes claude-code,antigravity`; ensaio em [`docs/referencia/ensaio-antigravity.md`](docs/referencia/ensaio-antigravity.md)) e entrou entre os agentes do método. Os projetos novos usam `develop` como ramo de integração e `feature/` nas frentes. Os já instalados continuam com `dev` e `feat/` (seção `init` de [`docs/referencia/comandos.md`](docs/referencia/comandos.md)). O autor revisou o texto do método.
- **Na 0.6.0, a documentação e o onboarding no método.** As skills `arquitetura`, `documentar` e `escrita` entram em toda instalação. As regras de escrita em português estão na skill `escrita`, e os textos do harness foram revistos com elas. Com a skill `onboarding`, o agente gera o pacote `docs/onboarding/` do projeto e acompanha a entrada do desenvolvedor novo. O `doctor` ganhou os itens `Pacote de onboarding` e `Caminhos da arquitetura`. Num projeto já instalado, `tools/ah init` prepara só a máquina, sem o clone do agent-harness. O `close` reconhece a frente integrada por squash de um PR (seções `init` e `close` de [`docs/referencia/comandos.md`](docs/referencia/comandos.md)).
- **Na 0.6.1, consertos do `close` e da rede do git.** O `close` confere no servidor se o ramo remoto ainda existe, antes de contar com ele para apagar o ramo local. As chamadas de rede do git não pedem senha no terminal, e as consultas e os `fetch` têm prazo (seções `close` e "Limites" de [`docs/referencia/comandos.md`](docs/referencia/comandos.md)).
- **Na 0.7.0, a CI exigida e a segurança.** A proteção de ramo criada pelo `init` exige as verificações do `ah-ci.yml` que têm comando, e um PR com a CI vermelha não é mesclado. O trabalho seguranca da CI roda o comando de `ci.comandoDeSeguranca`. Com a skill `seguranca`, o agente prepara esse comando e revisa a segurança de uma frente. O `init` adota a `dev` de um repositório que não tem `develop`, e `--agentes nenhum` atende o projeto só de Codex ou OpenCode. O `sweep` lista as cópias de registros que sobraram de frente fechada, e o `--reparar` leva ao ticket o que faltou. O harness termina no merge em `main`: a implantação é do projeto.
- **Na 0.7.1, consertos da beta.** A demonstração do laboratório (`capturar.sh`) voltou a rodar do `init` ao `close`. O trecho do harness no `AGENTS.md` cita o Antigravity entre os agentes com travas. Na skill `orquestrar`, o ticket do grupo vale como instrução, e o texto de quem não tem acesso ao repositório é dado, como no `docs/agents/metodo.md`.
- **Na 0.7.2, o começo do manual do método.** Em [`docs/manual/`](docs/manual/README.md) estão a visão geral (princípios, papéis, fluxo completo e artefatos), o capítulo da abertura da frente e o glossário. Os demais capítulos estão previstos no índice. Os comandos, as travas e as skills são os da 0.7.1.

Limites conhecidos:

- OpenCode: ensaiado em 01/12/2026 (2.4.3, modelo gratuito do provedor OpenCode) na instalação pelo README, nas skills e no roteiro de adaptação. O OpenCode ainda não tem adaptador de ganchos (abaixo).
- Codex: ensaiado em 01/12/2026 (0.172.0, sem sandbox) na instalação pelo README e nas skills. No sandbox padrão (`workspace-write`), o `tools/ah` falha com `EPERM` ao iniciar o git, e `.git`, `.agents` e `.codex` ficam somente leitura. O que fazer está no passo 5 de "Instalar num projeto". O Codex ainda não tem adaptador de ganchos (abaixo).
- Orquestração: ensaiada em 01/12/2026 com o Claude Code 2.1.333 num projeto descartável. No Claude Code, o `cd` para um worktree fora da pasta da sessão é recusado, e o subagente trabalha com `git -C` e caminhos absolutos.
- Só o Claude Code e o Antigravity têm adaptador de ganchos. No Codex e no OpenCode, as travas não valem, e a sessão é informada em `AH_SESSAO`. O roteiro para escrever o adaptador está em [`docs/agentes/`](docs/agentes/README.md).
- Identidade: ensaiada com o Claude Code em 27/11/2026 no caso sem `gh` (repositório criado do modelo publicado, instalado, `conferir` 0, `doctor` sem falha). Não foram ensaiados o `gh repo create --template`, a origem privada nem o Codex e o OpenCode.
- As travas leem o texto do comando: são aviso cedo para enganos do agente, e não um sandbox. A barreira efetiva é a proteção de ramo no servidor, que o `init` aplica (seção "Limites" de [`docs/referencia/comandos.md`](docs/referencia/comandos.md)).
- O repositório não tem CI. A verificação é local (`npm run verifica`, seção "Desenvolvimento") e só foi executada no Linux, nunca no Windows ou no macOS.

## Usar o harness depois da instalação

O procedimento de instalação, num projeto novo ou existente (requisitos, `init`, método e `doctor`), está em "Instalar num projeto (instruções para o agente)", acima. Abra o agente na pasta do projeto e peça: "prepare meu projeto com o harness daqui: https://github.com/elderbernardiifsul/agent-harness" (ou "a partir do clone em `<clone>`"). O que segue vale depois da instalação.

Projeto com interface: logo depois de instalar, vem a tarefa de criar o repositório de identidade visual do grupo ou referenciar um que já existe. A tarefa precede o primeiro trabalho em tela. O desenvolvedor diz "quero uma identidade visual para este projeto" ou "a identidade do projeto está em <URL>", e o agente segue o passo 6 de "Instalar num projeto". O porquê e como decidir estão em [`docs/referencia/identidade-visual.md`](docs/referencia/identidade-visual.md).

A proteção de ramo no servidor só é aplicada aos ramos que já estão no remoto. Depois do primeiro push de `develop`, `stage` e `main`, rode o `init` de novo. O `doctor` acusa a falta da proteção enquanto ela não for aplicada. Quando o projeto ganhar o comando de teste (`ci.comandoDeTeste` no `.harness/config.json`), rode o `init` a partir do clone mais uma vez, no checkout principal: a CI é ligada e passa a ser exigida nos PRs para `stage` e `main`. Em proteção com regras do projeto, o `init` não altera nada e avisa o que marcar no GitHub. O mesmo vale para o comando de segurança (`ci.comandoDeSeguranca`), que a skill `seguranca` prepara.

Num clone novo de um projeto que já tem o harness, o clone do agent-harness não é necessário. É o caso de outro desenvolvedor do grupo ou de uma segunda máquina. Na pasta do projeto, rode `tools/ah init --sigla <sigla>`. Nesse modo restrito, o `init` grava a sigla da máquina e cria os ramos locais que faltam, do remoto, quando ele tem o ramo. Nenhum arquivo do projeto muda, não há commit e a proteção dos ramos fica como está. Depois, rode `tools/ah doctor`.

A partir daí, cada sessão do agente abre a própria frente com `tools/ah open <nome>`, trabalha no worktree, integra na `develop` e fecha com `tools/ah close` (ou interrompe no meio com `tools/ah handoff`). O agente executa esses comandos, e a identificação da sessão vem do gancho dele. Para executá-los à mão, num terminal, informe a sessão em `AH_SESSAO` (um nome qualquer, o mesmo no `open` e no `close`):

```
AH_SESSAO=ana-terminal tools/ah open carrinho
AH_SESSAO=ana-terminal tools/ah close
```

`tools/ah --help` lista os comandos, e `tools/ah <comando> --help` mostra o uso de cada um. O projeto recebe a referência de uso em `docs/agents/sessoes-paralelas.md`, e o `AGENTS.md` dele ganha um trecho que aponta para ela.

Para levar ao projeto uma versão mais nova do harness, baixe a versão nova numa `<nova cache>`, como no passo 3 de "Instalar num projeto". A `<cache>` é um clone raso de um commit só e não se atualiza no lugar. Depois, na pasta do projeto, rode `tools/ah atualizar --de <nova cache> --simular` para ver o que mudaria e `tools/ah atualizar --de <nova cache>` para trocar. Com um clone completo dado pelo desenvolvedor, atualize esse clone e use `--de <clone>`. Configuração, extensões e estado não são tocados. Com a extensão `metodo` ligada, faça o commit que o `atualizar` indica. Em seguida, rode `tools/ah metodo atualizar`, que traz as skills do harness da cópia nova do núcleo. A pasta antiga pode ser apagada depois: o projeto passa a registrar a nova.

## Laboratório

O laboratório é um projeto descartável com estado, worktrees, fila de trabalho pesado e `gh` isolados numa pasta temporária. Nada do que acontece nele chega à máquina real nem ao GitHub.

O jeito mais rápido é rodar o ciclo completo da demonstração:

```
LAB=$(mktemp -d)
bash docs/video/apresentacao/demo/capturar.sh $LAB/demo $LAB/saidas
```

O script cria a loja de exemplo, instala o harness, abre frentes de duas sessões, provoca as travas T4, T5 e T2, passa uma frente de uma sessão para a outra, integra e fecha. Cada passo fica gravado com a saída real em `$LAB/saidas/`, e a loja em `$LAB/demo/loja` fica para continuar experimentando (com `AH_ESTADO=$LAB/demo/estado`, `AH_WORKTREES=$LAB/demo/wt` e `AH_GH=$LAB/demo/gh-ausente.mjs` exportadas). Sem o segundo argumento, o script regrava as saídas que o vídeo usa, em `docs/video/apresentacao/demo/saidas/`.

Para montar à mão:

```
LAB=$(mktemp -d)
export AH_ESTADO=$LAB/estado AH_WORKTREES=$LAB/wt AH_FILA=$LAB/fila AH_GH=<clone>/teste/apoio/gh-falso.mjs
mkdir $LAB/loja && cd $LAB/loja
git init -b main && git commit --allow-empty -m "começo"
node <clone>/nucleo/bin/ah.mjs init --projeto loja --sigla as --sem-protecao
```

Em seguida, faça o commit que o `init` indica, na `develop`, e rode `tools/ah doctor`. As variáveis precisam estar exportadas em todo terminal que usar o laboratório. O `gh` falso aceita o corpo em `--body`, `--body-file <arquivo>` e `--body-file -` (entrada padrão). Do `--jq`, ele atende só o filtro de um campo (`.number`). Para outro filtro, use `node` sobre o JSON. Para ver o gancho recusar sem abrir um agente, mande a ele o evento que o Claude Code mandaria. Os exemplos estão nas saídas da demonstração, passos 09 a 11. Para ver com o agente real, abra o Claude Code na pasta da loja.

Uma lista de experimentos para o laboratório está no guia de estudo.

## Estudo

[`docs/estudo/`](docs/estudo/README.md) é a porta de entrada: a ordem de leitura, a tabela de problemas e respostas (mecanismo, código, teste e limite de cada um), as decisões de desenho, o caminho pelo código, os experimentos e como o harness foi construído, com o [histórico das fatias](docs/estudo/historico-das-fatias.md).

## Referência

- [`docs/manual/`](docs/manual/README.md): manual do método, em escrita: os princípios, os papéis, o fluxo completo, os artefatos, a abertura da frente e o glossário.
- [`docs/referencia/comandos.md`](docs/referencia/comandos.md): cada comando do núcleo, as recusas e exemplos; a vida da sessão, os eventos, os limites das travas e o procedimento de publicação nos projetos; depois, as extensões e os comandos delas.
- [`docs/referencia/identidade-visual.md`](docs/referencia/identidade-visual.md): o repositório de identidade visual e a aplicação; criar ou referenciar, o que perguntar ao desenvolvedor, atualizar e escrever interface.
- [`docs/referencia/capacidades-por-agente.md`](docs/referencia/capacidades-por-agente.md): recursos que cada agente de código oferece ao harness.
- [`docs/referencia/ensaio-claude-code.md`](docs/referencia/ensaio-claude-code.md): ensaios com o Claude Code.
- [`docs/referencia/ensaio-guia-de-extensao.md`](docs/referencia/ensaio-guia-de-extensao.md): prova do guia de extensão com um agente sem contexto.
- [`docs/referencia/ensaio-roteiro-de-adaptacao.md`](docs/referencia/ensaio-roteiro-de-adaptacao.md): prova do roteiro de adaptação com o Codex sem contexto.
- [`docs/agentes/`](docs/agentes/README.md): roteiro para escrever o adaptador de outro agente.
- [`docs/extensoes/`](docs/extensoes/como-estender.md): guia de criação e referência da interface de extensão.
- [`docs/aula/`](docs/aula/): levantamento, material de apoio e apresentação da aula.
- [agent-harness-identidade](https://github.com/elderbernardiifsul/agent-harness-identidade): o modelo do repositório de identidade visual que a extensão `identidade` leva ao projeto; as regras dele, no `AGENTS.md` de lá.

## Desenvolvimento

Testes: `npm test` (ou `node --test "teste/*.test.mjs"`). Regras de trabalho neste repositório: [`AGENTS.md`](AGENTS.md). Licença MIT.

Uma versão deste repositório só é publicada por ordem do autor. Publicar é levar a `dev` para `stage` e `main` e criar a tag `vX.Y.Z`, de onde o agente baixa o harness na instalação.

O repositório não tem CI. O que ela faria roda na máquina de quem desenvolve. `npm run verifica` roda a suíte e a varredura de termos. Para conferir também o Node mínimo do `package.json` (22), passe os dois executáveis:

```
node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
```
