---
name: identidade
description: Use quando pedirem para trocar a identidade visual do projeto (nome, cor, marca), lançar uma versão dela, aplicá-la ou atualizá-la na aplicação, ou conferir se a interface usa só as cores dos tokens.
---

# Identidade visual

Sem um lugar só para a identidade, cada tela fica com uma cor própria, escrita à mão, e trocar a marca exige procurar cada valor hexadecimal no código. Por isso a identidade do grupo fica num repositório próprio, criado do modelo https://github.com/elderbernardiifsul/agent-harness-identidade: os tokens são a fonte, o `dist/` é gerado deles, e cada versão é uma tag `vX.Y.Z`. A aplicação recebe uma versão por vez, numa pasta (`identidade/`, por padrão) travada em `identidade.trava.json`. Os conceitos (o modelo, criar ou referenciar, frente e checkout principal, o que nunca fazer) estão em `.harness/nucleo/docs/referencia/identidade-visual.md`.

Em cada caso abaixo está o **resultado** que precisa existir ao fim. Os comandos `tools/ah identidade` dão os dados e fazem a instalação. O resto cabe ao agente. As regras de trabalho no repositório de identidade estão no `AGENTS.md` dele, e o uso na tela está no `docs/interface.md` e em `docs/normas/` de lá. Leia esses arquivos antes de mexer, porque o conteúdo deles não se repete nesta skill. Sem a extensão ou sem o repositório, o passo "Identidade visual: criar ou referenciar (projeto com interface)" da preparação (skill `preparar-projeto`) cria ou referencia o repositório e liga a extensão.

## Pontos comuns a todos os casos

- **Configuração.** No `.harness/config.json`, em `extensoes.identidade`, `{ "origem": "<URL do repositório de identidade>", "versao": "vX.Y.Z" }`, com o campo destino opcional (padrão `identidade`). O `tools/ah identidade instalar` grava o campo versao. Prefira a URL a um caminho local no campo origem. O caminho local só vale na máquina de quem o gravou, e o `tools/ah doctor` dos colegas avisa.
- **Código baixado.** Rodar `tools/ah identidade instalar`, `tools/ah identidade conferir` ou `tools/ah identidade cores` é executar código da tag (o instalador ou o conferidor de cores), baixado da origem. Por isso, antes da primeira execução de cada origem nova, e nos outros momentos de pedir o "sim" do desenvolvedor, siga a lista de `.harness/nucleo/docs/referencia/identidade-visual.md`.
- **Onde age.** Em que worktree cada comando age, o que o `tools/ah doctor` confere, as opções, as recusas e os códigos de saída: `.harness/nucleo/docs/referencia/comandos.md`, seção `identidade`.

## Trocar a marca

Quando: o nome, a cor principal, a letra ou o logotipo do grupo mudam.

Resultado:

- a mudança foi feita no repositório de identidade, seguindo o `docs/trocar-a-identidade.md` e as regras do `AGENTS.md` de lá. Nada mudou à mão na pasta da identidade da aplicação;
- os testes do repositório de identidade passam, com o comando e a saída mostrados ao desenvolvedor;
- a aplicação só vê a troca depois de uma versão nova (próximo caso) e da atualização (penúltimo caso).

## Lançar uma versão

Resultado:

- existe uma tag `vX.Y.Z` nova no repositório de identidade, com o nível (maior, menor ou correção) que corresponde à mudança, conforme o `docs/versoes.md` de lá. As regras de tag do `AGENTS.md` de lá foram seguidas;
- as versões são do grupo e começam da `v0.1.0` dele: as tags do modelo não passam para o repositório do grupo;
- com a origem numa URL, a tag está no remoto, porque a aplicação baixa de lá. Enviá-la é publicar a versão, e só acontece com o "sim" do desenvolvedor.

## Aplicar a identidade na aplicação

Quando: a primeira vez num projeto, ou numa tela nova.

Resultado:

- `tools/ah identidade versoes` mostra a versão como instalada, e a pasta da identidade, a trava e o `.harness/config.json` com o campo versao estão no commit que o `tools/ah identidade instalar` indicou;
- a interface usa os tokens da pasta da identidade, nunca uma cor escrita à mão. O papel de cada token está no `docs/interface.md` do repositório de identidade;
- a tela segue as normas de `docs/normas/` de lá (telas de computador; conteúdo de que um agente participou), cada uma conferida conforme a própria norma;
- `tools/ah doctor` não tem falha nos itens da identidade.

## Atualizar a versão na aplicação

Resultado:

- `tools/ah identidade instalar --versao <nova>` saiu com 0, e o commit que ele indicou está feito;
- numa versão maior, cada token ou arquivo de `dist/` que saiu, mudou de nome ou de `viewBox` foi ajustado na aplicação, e os testes da aplicação passam. O que conta como versão maior está no `docs/versoes.md` do repositório de identidade;
- arquivo da identidade mudado à mão na aplicação não é sobrescrito por iniciativa do agente. A mudança vai para os tokens do repositório de identidade, e o `--forcar` só é usado com o "sim" do desenvolvedor.

## Conferir cores

Resultado:

- `tools/ah identidade cores` (ou `tools/ah identidade cores <pasta>`) sai com 0: nenhuma cor escrita à mão fora da pasta da identidade;
- cada achado foi trocado pela variável do token. O que não pode usar token (uma cor de terceiro, um teste que precisa do valor) tem na linha o comentário `cor-permitida: <motivo>`, com o motivo começando por letra ou número;
- `tools/ah identidade conferir` sai com 0: a pasta da identidade é igual à da versão travada.
