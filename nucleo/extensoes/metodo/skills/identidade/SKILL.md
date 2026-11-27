---
name: identidade
description: Use quando pedirem para trocar a identidade visual do projeto (nome, cor, marca), lançar uma versão dela, aplicá-la ou atualizá-la na aplicação, ou conferir se a interface usa só as cores dos tokens.
---

# Identidade visual

Sem um lugar só para a identidade, cada tela inventa a própria cor, e trocar a marca vira caça a hex no código. Por isso a identidade do grupo mora num repositório próprio, criado do modelo https://github.com/elderbernardiifsul/agent-harness-identidade: os tokens são a fonte, o `dist/` é gerado deles, e cada versão é uma tag `vX.Y.Z`. A aplicação recebe uma versão por vez, numa pasta (`identidade/`, por padrão) travada em `identidade.trava.json`. Os conceitos (o modelo, criar ou referenciar, frente e checkout principal, o que nunca fazer): `.harness/nucleo/docs/referencia/identidade-visual.md`.

Cada caso abaixo diz o **resultado** que precisa existir ao fim. Os comandos `tools/ah identidade` dão os dados e fazem a instalação; o resto é seu. As regras de trabalho no repositório de identidade estão no `AGENTS.md` do repositório de identidade, e o uso na tela, no `docs/interface.md` e em `docs/normas/` de lá: leia-os antes de mexer, porque esta skill não os repete. Sem a extensão ou sem o repositório, o passo "Identidade visual: criar ou referenciar (projeto com interface)" da preparação (skill `preparar-projeto`) cria ou referencia o repositório e liga a extensão.

## Antes de qualquer caso

- **Configuração.** No `.harness/config.json`, `"identidade": { "origem": "<URL do repositório de identidade>", "versao": "vX.Y.Z" }`, com `destino` opcional (padrão `identidade`). A `versao` quem grava é o `tools/ah identidade instalar`. Prefira a URL a um caminho local na `origem`: o caminho local só vale na máquina de quem o gravou, e o `tools/ah doctor` dos colegas avisa.
- **Código baixado.** Rodar `tools/ah identidade instalar`, `conferir` ou `cores` é executar código da tag (o instalador ou o conferidor de cores), baixado da origem: peça o "sim" do aluno antes da primeira execução de cada origem nova, mostrando a origem e a versão. Sem o "sim", pare.
- **Onde age.** `instalar`, `conferir` e `cores` agem no topo do git da pasta onde você está: numa frente, no worktree dela, e a mudança chega à `dev` pelo merge da frente; no checkout principal, na raiz. A configuração lida e gravada é a desse topo; uma `origem` relativa vale a partir do checkout principal. O `tools/ah doctor` confere o checkout principal. Opções, recusas e códigos de saída: `.harness/nucleo/docs/referencia/comandos.md`, seção `identidade`.

## Trocar a marca

Quando: o nome, a cor principal, a letra ou o logotipo do grupo mudam.

Resultado:

- a mudança foi feita no repositório de identidade, seguindo o `docs/trocar-a-identidade.md` e as regras do `AGENTS.md` de lá, e nada mudou à mão na pasta da identidade da aplicação;
- os testes do repositório de identidade passam, com o comando e a saída mostrados ao aluno;
- a aplicação só vê a troca depois de uma versão nova (próximo caso) e da atualização (último caso).

## Lançar uma versão

Resultado:

- existe uma tag `vX.Y.Z` nova no repositório de identidade, com o nível (maior, menor ou correção) que o `docs/versoes.md` de lá pede para a mudança, e as regras de tag do `AGENTS.md` de lá foram seguidas;
- as versões são do grupo e começam da `v0.1.0` dele: o modelo não passa as tags dele adiante;
- com a origem numa URL, a tag está no remoto, porque a aplicação baixa de lá; enviá-la é publicar a versão, e só acontece com o "sim" do aluno.

## Aplicar na aplicação

Quando: a primeira vez num projeto, ou numa tela nova.

Resultado:

- `tools/ah identidade versoes` mostra a versão como instalada, e a pasta da identidade, a trava e o `.harness/config.json` com a `versao` estão no commit que o `instalar` indicou;
- a interface usa os tokens da pasta da identidade, nunca uma cor escrita à mão: o `docs/interface.md` do repositório de identidade diz o papel de cada token;
- a tela segue as normas de `docs/normas/` de lá (telas de computador; conteúdo de que um agente participou), cada uma conferida como a própria norma diz;
- `tools/ah doctor` não tem falha nos itens da identidade.

## Atualizar a versão na aplicação

Resultado:

- `tools/ah identidade instalar --versao <nova>` saiu com 0, e o commit que ele indicou está feito;
- numa versão maior, cada token ou arquivo de `dist/` que saiu, mudou de nome ou de `viewBox` foi ajustado na aplicação (o `docs/versoes.md` de lá diz o que conta como maior), e os testes da aplicação passam;
- arquivo da identidade mudado à mão na aplicação não é sobrescrito por conta sua: a mudança vai para os tokens do repositório de identidade, e o `--forcar` só com o "sim" do aluno.

## Conferir cores

Resultado:

- `tools/ah identidade cores` (ou `tools/ah identidade cores <pasta>`) sai com 0: nenhuma cor escrita à mão fora da pasta da identidade;
- cada achado foi trocado pela variável do token; o que não pode usar token (uma cor de terceiro, um teste que precisa do valor) tem na linha o comentário `cor-permitida: <motivo>`, com o motivo começando por letra ou número;
- `tools/ah identidade conferir` sai com 0: a pasta da identidade é igual à da versão travada.
