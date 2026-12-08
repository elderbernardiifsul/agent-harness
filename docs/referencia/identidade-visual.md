# Identidade visual: o repositório do grupo e a aplicação

Este documento é para o agente de código que opera o projeto de um desenvolvedor e para o desenvolvedor que quer entender o que o agente faz. No projeto, este documento está em `.harness/nucleo/docs/referencia/identidade-visual.md`.

As explicações e os critérios para decidir estão neste documento. O procedimento não está nele. Os comandos para criar ou referenciar a identidade estão num lugar só: o passo 6, "Identidade visual: criar ou referenciar (projeto com interface)", da seção "Instalar num projeto (instruções para o agente)" do README do agent-harness. Onde achar o README está indicado na skill `preparar-projeto`. O trabalho de todo dia (trocar a marca, lançar uma versão, aplicar, atualizar, conferir cores) é da skill `identidade`. Opções, recusas e códigos de saída dos comandos: `comandos.md`, seção `identidade`, nesta mesma pasta.

## Problemas resolvidos pela identidade visual

| Problema | Solução |
|---|---|
| Cada tela tem a própria cor, escrita à mão, e trocar a marca exige procurar cada hex no código | Os tokens como fonte única, e `tools/ah identidade cores`, que acha a cor escrita à mão |
| A aplicação não sabe que versão da identidade usa, e alguém edita um arquivo gerado | A versão por tag, a trava `identidade.trava.json` e as conferências (`tools/ah identidade conferir` e o `tools/ah doctor`) |
| O agente que escreve a tela não tem regra que consiga seguir e conferir | O `docs/interface.md` e as normas de `docs/normas/` do repositório de identidade, cada regra com o seu "Conferir" |
| Quem usa a aplicação não sabe o que um agente sugeriu, ou lê a marca de agente como "aprovado" | A norma de participação de agente e os tokens `agente.*` |
| Ícone, favicon e logotipo refeitos à mão em cada projeto | O `dist/marca/`, gerado do símbolo |

A identidade fica num repositório próprio, separado da aplicação, porque tem histórico, testes, CI e versões próprios: a marca muda sem mexer no código da aplicação, e a aplicação recebe uma versão por vez.

## O modelo e o que ele contém

O modelo é https://github.com/elderbernardiifsul/agent-harness-identidade. Ele vem com uma identidade de exemplo (a marca Baia Harness), que o grupo troca pela do projeto. O modelo contém:

- `tokens/`: a fonte única (cores, tipografia, espaço, raio, sombra, medidas de tela, durações), primitivos e os papéis dos temas claro e escuro;
- `marca/`: as partes do símbolo e as proporções do logotipo (o nome da marca fica em `identidade.config.json`); `clientes/`: o cliente da aplicação, quando houver (vazio no modelo);
- `geradores/`: leem os tokens e a marca e escrevem `dist/` e o livro da identidade;
- `dist/`: gerado e versionado, é o que vai para a aplicação (`identidade.css`, `identidade.json`, `identidade.mjs`, `fontes.css` e as fontes, `marca/` com símbolo, logotipo e ícones, e a `amostra.html`); a lista completa: seção "O que `dist/` contém" do README do repositório de identidade;
- `ferramentas/`: o `instalar.mjs` (leva uma versão à aplicação e confere), o `conferir-cores.mjs` (cor escrita à mão) e o `mudanca.mjs` (que versão a mudança pede);
- `docs/`: o `trocar-a-identidade.md` (o passo a passo da troca), o `versoes.md` (o que cada mudança pede de versão), o `interface.md` e as normas de `docs/normas/`; e o `AGENTS.md` com as regras para o agente que trabalha no repositório de identidade, os testes e a CI.

## Como a aplicação se liga ao repositório de identidade

O caminho é sempre o mesmo: tokens → `dist/` (gerado pelos testes e geradores do repositório de identidade) → uma tag `vX.Y.Z` → instalada na aplicação.

- **Versão só por tag.** A aplicação não lê a pasta de trabalho do repositório de identidade: lê uma tag. Mudança sem tag nova não chega à aplicação, e o `dist/` copiado à mão, sem o `instalar`, fica sem trava e sem conferência.
- **A instalação.** `tools/ah identidade instalar` executa o `ferramentas/instalar.mjs` da tag pedida. O `ferramentas/instalar.mjs` copia o `dist/` dessa tag para a pasta `identidade/` da aplicação (ou o `destino` configurado) e grava `identidade.trava.json`, com a versão, o commit da tag e o sha256 de cada arquivo. O `instalar` grava a versão no `.harness/config.json` e indica o commit.
- **Nunca edite os arquivos instalados.** A pasta da identidade e a trava são cópia de uma tag. Mudança à mão faz o próximo `instalar` recusar. Quem a acusa é o `tools/ah identidade conferir` (e o `tools/ah doctor`, no checkout principal). A mudança vai para os tokens do repositório de identidade, vira versão nova e é instalada.

## Decidir: criar ou referenciar (em ordem)

1. **O projeto tem interface** (tela, página, aplicativo)? Não: nada a fazer. A extensão fica desligada. Uma API ou uma ferramenta de linha de comando não pede identidade.
2. **O grupo já tem um repositório de identidade?** Pergunte sempre, mesmo depois de "quero uma identidade visual para este projeto": um colega pode já ter criado o do grupo. Confira também se a pasta irmã `../<pasta do projeto>-identidade` existe. Com uma URL ("a identidade do projeto está em <URL>") ou um repositório existente: referenciar. Sem nenhum: criar.
3. **Onde ele está, ou vai estar?** Numa URL (o GitHub do grupo) ou num caminho desta máquina. Grave a URL na `origem` sempre que houver uma, porque o caminho local só vale na máquina de quem o gravou. Com o caminho local, o `tools/ah doctor` dos colegas avisa que a origem não existe. Repositório privado: o git desta máquina precisa ter acesso a ele sem pedir senha (o procedimento está no passo 6 do README). Sem remoto ainda, o caminho relativo `../<pasta do projeto>-identidade` serve até o grupo ter um.

## Criar o repositório de identidade

O repositório do grupo é criado a partir do modelo:

- **Com o `gh` autenticado**, do modelo usado como template, no GitHub do desenvolvedor ou da organização do grupo (pergunte o dono). Esse caminho já vem sem as tags do modelo.
- **Sem o `gh`**, de um clone do modelo, sem as tags e sem o remoto dele. O repositório fica local até o grupo ter um.
- **Ao lado do projeto, nunca dentro dele**, numa pasta irmã `<pasta do projeto>-identidade`. Dentro, o git do projeto o registraria como repositório embutido (o clone dos colegas recebe a pasta vazia), os worktrees das frentes não o teriam, e o `tools/ah identidade cores` varreria os hex dos tokens dele.
- **A primeira versão é a `v0.1.0` do grupo.** As tags do modelo não são versões do grupo. As versões do grupo começam do zero, e o `mudanca.mjs` compara com a última tag do próprio repositório.
- **Agora, só o nome.** Grave o nome e a descrição do projeto em `identidade.config.json` (e a cor principal, se o desenvolvedor já quiser). As cores, o símbolo e as fontes vêm depois, pelo `docs/trocar-a-identidade.md` do repositório de identidade (skill `identidade`, "Trocar a marca"). Até lá, a aplicação mostra a marca do exemplo: diga isso ao desenvolvedor.

## Referenciar um repositório que já existe

- A URL dele vai na `origem` da extensão.
- A versão é a mais nova que `tools/ah identidade versoes` listar (o comando funciona depois de ligar a extensão).
- Sem nenhuma tag: lance a primeira, `v0.1.0`, no repositório de identidade, e instale-a. Com a origem numa URL, a tag precisa estar no remoto.
- Lance tag e leia os documentos num clone ao lado do projeto, nunca no clone que o harness guarda no cache. Esse clone é atualizado com `--force --prune` a cada comando, e por isso uma tag ainda não enviada some.
- O repositório precisa ter vindo do modelo: o `instalar` executa o `ferramentas/instalar.mjs` da tag, e o `cores`, o `ferramentas/conferir-cores.mjs`. Uma versão de antes do conferidor de cores é instalada, mas o `cores` recusa e diz o que fazer. Confira antes, no clone: a tag tem `ferramentas/instalar.mjs` e não é uma tag do modelo (o commit dela não está no histórico do modelo).

## Onde fazer a tarefa

Crie ou referencie a identidade no checkout principal, no ramo de integração, como na preparação, mesmo com uma frente aberta, por dois motivos. O comando `tools/ah identidade` só existe quando a extensão está ligada no `.harness/config.json` do checkout principal. Numa frente, a configuração do worktree não basta, e o `tools/ah` responde "comando desconhecido". Além disso, o `tools/ah metodo instalar`, que traz a skill `identidade`, age sempre no checkout principal. A frente que já existia recebe a extensão quando a `develop` chegar a ela. Depois disso, instalar uma versão nova numa frente é normal (onde cada comando age: `comandos.md`, seção `identidade`).

O `tools/ah doctor` confere só o checkout principal. Até o merge da frente, ele continua conferindo a versão que está lá (item `ok`, sem número de versão). Por isso, o `doctor` não vê mudança à mão feita na frente: ali, quem confere é `tools/ah identidade conferir`.

## O que perguntar ao desenvolvedor e quando pedir o "sim"

Pergunte, nesta ordem: se o projeto tem interface; se já há repositório de identidade e onde; para criar, o dono no GitHub (login dele ou organização do grupo) e se ele quer já escolher a cor principal.

Peça o "sim", mostrando o que vai acontecer (sem ele, pare e diga ao desenvolvedor o que ficou por fazer), antes de:

- **criar um repositório**, no GitHub ou numa pasta da máquina;
- **executar o instalador baixado de uma origem nova**: `instalar`, `conferir` e `cores` executam código da tag, por isso mostre a origem e a versão, uma vez por origem nova;
- **enviar uma tag ao remoto**: enviar a tag é publicar a versão para quem usa o repositório;
- **sobrescrever** arquivo da identidade mudado à mão na aplicação (`--forcar`).

## Onde cada coisa fica

| O quê | Onde |
|---|---|
| A configuração | `.harness/config.json`, objeto `extensoes.identidade`: `origem`, `versao` (gravada pelo `instalar`) e `destino` (padrão `identidade`) |
| A trava | `identidade.trava.json`, na raiz da aplicação |
| Os arquivos da identidade | a pasta `identidade/` (ou o `destino`) |
| A skill `identidade` | na pasta de cada agente de `extensoes.metodo.agentes` (`.claude/skills/` no Claude Code, `.agents/skills/` no Codex, no OpenCode e no Antigravity), trazida pelo `tools/ah metodo instalar` com a extensão ligada |
| O repositório de identidade | a pasta irmã `<pasta do projeto>-identidade` e o remoto do grupo |
| O clone da origem numa URL | o cache da máquina (`agent-harness/identidade/<hex>`), fora do git do projeto |

A pasta da identidade, a trava e o `.harness/config.json` entram juntos no commit que o `instalar` indica. Os documentos do repositório de identidade não vêm para a aplicação: leia-os na pasta irmã ou no endereço do repositório, na tag instalada.

## Atualizar e escrever interface

Atualizar e escrever interface são casos da skill `identidade` ("Atualizar a versão na aplicação", "Aplicar a identidade na aplicação", "Conferir cores"). As regras de tela ficam no `docs/interface.md` e em `docs/normas/` do repositório de identidade, na tag instalada. Não as copie para o projeto: a cópia fica desatualizada.

## Quando o harness recusa

Cada recusa e o próximo passo dela: `comandos.md`, seção `identidade` (no projeto, `.harness/nucleo/docs/referencia/comandos.md`). Quando parar e relatar: passo 8 do README.
