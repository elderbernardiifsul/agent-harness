# Identidade visual: o repositório do grupo e a aplicação

Para o agente de código que opera o projeto de um aluno, e para o aluno que quer entender o que o agente faz. No projeto, este documento está em `.harness/nucleo/docs/referencia/identidade-visual.md`.

Este documento explica e ajuda a decidir; ele não traz o procedimento. Os comandos para criar ou referenciar a identidade estão num lugar só: o passo 6, "Identidade visual: criar ou referenciar (projeto com interface)", da seção "Instalar num projeto (instruções para o agente)" do README do agent-harness (onde achar o README: skill `preparar-projeto`). O trabalho de todo dia (trocar a marca, lançar uma versão, aplicar, atualizar, conferir cores) é da skill `identidade`. Opções, recusas e códigos de saída dos comandos: `comandos.md`, seção `identidade`, nesta mesma pasta.

Os exemplos são da loja de Ana Souza; Carla é a cliente.

## Que dor resolve

| Dor | O que responde |
|---|---|
| Cada tela inventa a própria cor; trocar a marca vira caça a hex no código | Os tokens como fonte única, e `tools/ah identidade cores`, que acha a cor escrita à mão |
| A aplicação não sabe que versão da identidade usa, e alguém edita um arquivo gerado | A versão por tag, a trava `identidade.trava.json` e as conferências (`tools/ah identidade conferir` e o `tools/ah doctor`) |
| O agente que escreve a tela não tem regra que consiga seguir e conferir | O `docs/interface.md` e as normas de `docs/normas/` do repositório de identidade, cada regra com o seu "Conferir" |
| Quem usa a aplicação não sabe o que um agente sugeriu, ou lê a marca de agente como "aprovado" | A norma de participação de agente e os tokens `agente.*` |
| Ícone, favicon e logotipo refeitos à mão em cada projeto | O `dist/marca/`, gerado do símbolo |

A identidade mora num repositório próprio, separado da aplicação, porque tem histórico, testes, CI e versões próprios: a marca muda sem mexer no código da aplicação, a aplicação recebe uma versão por vez, e o mesmo repositório pode servir a mais de uma aplicação do grupo.

## O modelo e o que ele contém

O modelo é https://github.com/elderbernardiifsul/agent-harness-identidade. Ele vem com uma identidade de exemplo (a marca Agent Harness), que o grupo troca pela do projeto. O que tem:

- `tokens/`: a fonte única (cores, tipografia, espaço, raio, sombra, medidas de tela, durações), primitivos e os papéis dos temas claro e escuro;
- `marca/`: as partes do símbolo e as proporções do logotipo; o nome da marca fica em `identidade.config.json`;
- `clientes/`: o cliente da aplicação, quando houver (vazio no modelo);
- `geradores/`: leem os tokens e a marca e escrevem `dist/` e o livro da identidade;
- `dist/`: gerado e versionado, é o que vai para a aplicação (`identidade.css`, `identidade.json`, `identidade.mjs`, `fontes.css` e as fontes, `marca/` com símbolo, logotipo e ícones, e a `amostra.html`);
- `ferramentas/`: o `instalar.mjs` (leva uma versão à aplicação e confere), o `conferir-cores.mjs` (cor escrita à mão) e o `mudanca.mjs` (que versão a mudança pede);
- `docs/`: o `trocar-a-identidade.md` (o passo a passo da troca), o `versoes.md` (o que cada mudança pede de versão), o `interface.md` e as normas de `docs/normas/`;
- o `AGENTS.md` com as regras para o agente que trabalha lá, os testes e a CI.

## Como a aplicação se liga a ele

O caminho é sempre o mesmo: tokens → `dist/` (gerado pelos testes e geradores do repositório de identidade) → uma tag `vX.Y.Z` → instalada na aplicação.

- **Versão só por tag.** A aplicação não lê a pasta de trabalho do repositório de identidade: lê uma tag. Mudança sem tag nova não chega à aplicação.
- **A instalação.** `tools/ah identidade instalar` executa o `ferramentas/instalar.mjs` da tag pedida, que copia o `dist/` dessa tag para a pasta `identidade/` da aplicação (ou o `destino` configurado) e grava `identidade.trava.json`, com a versão, o commit da tag e o sha256 de cada arquivo. O `instalar` grava a versão no `.harness/config.json` e indica o commit.
- **Nunca edite os arquivos instalados.** A pasta da identidade e a trava são cópia de uma tag. Mudança à mão faz o `tools/ah doctor` falhar e o próximo `instalar` recusar. A mudança vai para os tokens do repositório de identidade, vira versão nova e é instalada.

## Decidir: criar ou referenciar

Responda em ordem:

1. **O projeto tem interface** (tela, página, aplicativo)? Não: nada a fazer; a extensão fica desligada. Uma API ou uma ferramenta de linha de comando não pede identidade.
2. **O grupo já tem um repositório de identidade?** Pergunte ao aluno. Se ele disse "a identidade do projeto está em <URL>", a resposta é sim: referenciar. Se não há, ou se ele disse "quero uma identidade visual para este projeto" sem citar um repositório: criar.
3. **Onde ele está, ou vai estar?** Numa URL (o GitHub do grupo) ou num caminho desta máquina. Grave a URL na `origem` sempre que houver uma: o caminho local só vale na máquina de quem o gravou, e o `tools/ah doctor` dos colegas avisa que a origem não existe. Repositório privado: o git desta máquina precisa ter acesso a ele sem pedir senha (o passo 6 diz como). Sem remoto ainda, o caminho relativo `../<projeto>-identidade` serve até o grupo ter um.

## Criar o repositório de identidade

O repositório do grupo nasce do modelo:

- **Com o `gh` autenticado**, do modelo usado como template, no GitHub do aluno ou da organização do grupo (pergunte o dono). Esse caminho já vem sem as tags do modelo.
- **Sem o `gh`**, de um clone do modelo, sem as tags e sem o remoto dele. O repositório fica local até o grupo ter um.
- **Ao lado do projeto, nunca dentro dele**, numa pasta irmã `<projeto>-identidade`. Dentro, o git do projeto veria outro repositório na própria árvore, e a identidade deixaria de ter histórico e versões próprios.
- **A primeira versão é a `v0.1.0` do grupo.** As tags do modelo são do modelo; as versões do grupo começam do zero, e o `mudanca.mjs` compara com a última tag do próprio repositório.
- **Agora, só o nome.** O nome e a descrição do projeto em `identidade.config.json` (e a cor principal, se o aluno já quiser). As cores, o símbolo e as fontes vêm depois, pelo `docs/trocar-a-identidade.md` do repositório de identidade (skill `identidade`, "Trocar a marca"). Até lá, a aplicação mostra a marca do exemplo: diga isso ao aluno.

## Referenciar um repositório que já existe

- A URL dele vai na `origem` da extensão.
- A versão é a mais nova que `tools/ah identidade versoes` listar (o comando funciona depois de ligar a extensão).
- Sem nenhuma tag: lance a primeira, `v0.1.0`, no repositório de identidade, e instale-a. Com a origem numa URL, a tag precisa estar no remoto.
- O repositório precisa ter vindo do modelo: o `instalar` executa o `ferramentas/instalar.mjs` da tag, e o `cores`, o `ferramentas/conferir-cores.mjs`. Uma versão de antes do conferidor de cores instala, mas o `cores` recusa e diz o que fazer.

## O que perguntar ao aluno e quando pedir o "sim"

Pergunte, nesta ordem: se o projeto tem interface; se já há repositório de identidade e onde; para criar, o dono no GitHub (login dele ou organização do grupo) e se ele quer já escolher a cor principal.

Peça o "sim", mostrando o que vai acontecer, antes de:

- **criar um repositório**, no GitHub ou numa pasta da máquina;
- **executar o instalador baixado de uma origem nova**: `instalar`, `conferir` e `cores` executam código da tag; mostre a origem e a versão, uma vez por origem nova;
- **enviar uma tag ao remoto**: enviar a tag é publicar a versão para quem usa o repositório;
- **sobrescrever** arquivo da identidade mudado à mão na aplicação (`--forcar`).

Sem o "sim", pare e diga ao aluno o que ficou por fazer.

## Onde cada coisa fica

| O quê | Onde |
|---|---|
| A configuração | `.harness/config.json`, objeto `extensoes.identidade`: `origem`, `versao` (gravada pelo `instalar`) e `destino` (padrão `identidade`) |
| A trava | `identidade.trava.json`, na raiz da aplicação |
| Os arquivos da identidade | a pasta `identidade/` (ou o `destino`) |
| A skill `identidade` | `.claude/skills/identidade/` e `.agents/skills/identidade/`, trazida pelo `tools/ah metodo instalar` com a extensão ligada |
| O repositório de identidade | a pasta irmã `<projeto>-identidade` e o remoto do grupo |
| O clone da origem numa URL | o cache da máquina (`agent-harness/identidade/<hex>`), fora do git do projeto |

A pasta da identidade, a trava e o `.harness/config.json` entram juntos no commit que o `instalar` indica. Os documentos do repositório de identidade não vêm para a aplicação: leia-os na pasta irmã ou no endereço do repositório, na tag instalada.

## Checkout principal e frente

`instalar`, `conferir` e `cores` agem no worktree da chamada: numa frente, no worktree dela, e a mudança chega à `dev` pelo merge da frente; no checkout principal, na raiz, no ramo base (como na preparação). A configuração lida e gravada é a desse worktree; uma `origem` relativa vale a partir do checkout principal. O `tools/ah doctor` confere o checkout principal: depois de instalar numa frente, ele mostra a versão antiga até o merge, e isso não é defeito.

## Atualizar para uma versão nova

`tools/ah identidade versoes` mostra as tags e marca a instalada. O nível da versão nova diz o que conferir na aplicação (o `docs/versoes.md` do repositório de identidade define cada um):

- **Correção ou menor** (valor consertado, token ou arquivo novo, aparência mudada de propósito com os nomes iguais): instale, rode os testes da aplicação e confira as telas e `tools/ah identidade cores`.
- **Maior** (token ou arquivo de `dist/` que saiu ou mudou de nome, `viewBox` mudado no símbolo ou nos ícones): antes de instalar, veja o que saiu ou mudou de nome em cada tag desde a instalada (no repositório de identidade, `node ferramentas/mudanca.mjs --tag <tag>` compara uma tag com a anterior); depois, ajuste cada uso na aplicação até os testes dela passarem.

Em todo caso, o fim é o mesmo: `tools/ah identidade conferir` com 0, o commit que o `instalar` indicou e o `tools/ah doctor` sem falha nos itens da identidade.

## Escrever interface

- **Só tokens.** A tela usa as variáveis dos tokens semânticos (`var(--acao-primaria-fundo)`), carregadas de `identidade/identidade.css` e `identidade/fontes.css`; nunca um hex, nem o token primitivo.
- **Siga o `docs/interface.md` do repositório de identidade**: o papel de cada token, o que a cor de ação pinta, um destaque por tela.
- **Siga as normas de `docs/normas/`** de lá: telas de computador (densidade, esqueleto, estados, confirmação) e participação de agente. Conteúdo que um agente produziu ou mudou, e que a pessoa vai ler ou usar, leva a marca de agente como essa norma diz: a marca identifica participação, não aprovação.
- **Confira.** Cada regra das normas traz o seu "Conferir"; no fim, `tools/ah identidade cores` com 0. Cor que não pode vir de token (a de um terceiro) leva na linha o comentário `cor-permitida: <motivo>`.

## O que nunca fazer

- Editar a pasta da identidade ou a trava na aplicação.
- Criar o repositório de identidade dentro do projeto.
- Mover ou apagar uma tag publicada, ou reaproveitar as tags do modelo.
- Escrever cor à mão numa tela, ou copiar o `dist/` para a aplicação sem o `instalar`.
- Enviar tag, executar o instalador de uma origem nova ou usar o `--forcar` sem o "sim" do aluno.
- Gravar um caminho local na `origem` quando existe uma URL.
- Repetir aqui ou no projeto as regras do repositório de identidade: elas moram no `AGENTS.md`, no `docs/interface.md` e em `docs/normas/` de lá.

## Quando o harness recusa

Toda recusa traz o motivo e uma linha `Faça:`; siga-a. As mais comuns na preparação:

- **A origem ainda não tem nenhuma tag:** lance a `v0.1.0` no repositório de identidade (com remoto, envie-a, com o "sim") e instale de novo.
- **O clone ou o fetch da origem falhou:** confira a URL na `origem` e, em repositório privado, o acesso do git desta máquina.
- **A aplicação mudou desde a versão travada:** leve a mudança para os tokens do repositório de identidade, lance uma versão e instale-a.
- **O `doctor` acusa a identidade diferente da trava:** `tools/ah identidade conferir` diz o que mudou.

A lista completa, com o próximo passo de cada recusa, está em `comandos.md`, seção `identidade` (no projeto, `.harness/nucleo/docs/referencia/comandos.md`). A mesma recusa duas vezes, ou sem `Faça:`: pare e relate ao aluno o comando, a saída e o que você tentou.
