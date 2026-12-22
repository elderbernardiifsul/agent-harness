# Instruções para agentes que trabalham neste repositório

Este repositório é o **código-fonte** do agent-harness. Ele não é um projeto que usa o harness.

## O que não vale aqui

As regras que o harness instala nos projetos não se aplicam ao desenvolvimento deste repositório:

- não há `.harness/`, `tools/ah` nem ganchos de agente; não abra frentes, não rode `ah open`, `ah close` ou `ah handoff` aqui;
- as travas T0 a T6, a reserva de tickets, o papel de executor ou orquestrador e o PR obrigatório para `stage` e `main` são comportamento a construir e testar, não regra de trabalho deste repositório;
- `docs/referencia/comandos.md`, `docs/agentes/`, `modelos/` e os textos que o método instala (`nucleo/extensoes/metodo/skills/` e `nucleo/extensoes/metodo/modelos/`) descrevem o projeto que recebe o harness. Leia-os como especificação, não como instrução para esta sessão.

Para ver o harness em funcionamento, instale-o num projeto descartável (README, seção "Laboratório").

## Como se trabalha aqui

- **Ramos.** O trabalho entra na `dev`. Trabalho maior vai num ramo próprio a partir da `dev`, com merge local na `dev`. `stage` e `main` recebem a `dev` quando o autor decide publicar. Push e publicação só com ordem expressa do autor.
- **Código.** Node 22 ou mais novo, módulos ES, sem dependências externas. Código curto e direto: o repositório também é material de estudo, e cada peça precisa ser legível por um concluinte de Ciência da Computação.
- **Testes primeiro.** Executor de testes do Node (`npm test`), sobre repositórios descartáveis e com o `gh` falso de `teste/apoio/`. Nenhum teste usa rede real. Veja o teste falhar antes do conserto.
- **Verificação local.** O repositório não tem CI no GitHub. Antes de cada commit, integração na `dev` ou publicação, siga a seção "Verificação da mudança".
- **Textos.** Mensagens, documentos e comentários em português. Exemplos com nomes inventados (a loja, Ana Souza, Carla). Nenhum nome do projeto de origem. Regras de escrita: `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`.
- **Recusas.** Toda recusa do harness diz o motivo e o que fazer no lugar (`nucleo/lib/recusa.mjs`).
- **Documentação junto com o código.** Mudança de comportamento atualiza `docs/referencia/comandos.md`. Mudança de decisão atualiza o desenho (`docs/superpowers/specs/`) ou o plano correspondente.
- **Registro.** Planos e registros de execução ficam em `docs/superpowers/plans/`. Pendência encontrada e não tratada é registrada no plano em curso, com o motivo.

## Verificação da mudança

Confira o que entra em cada operação. Antes do commit, leia `git diff --cached`. Antes de integrar ou publicar, confira todos os commits pendentes e o resultado previsto no destino. Confira também o resultado se houver conflito.

**Documentação pontual.** Se a mudança inteira for editorial, dispense a suíte completa nas três operações. Exemplos incluem corrigir a grafia no manual, trocar o logotipo do README ou ajustar um link de leitura.

1. Revise o trecho alterado. Confira os destinos e as âncoras dos links. Confira também os links de entrada ao mover ou excluir uma página ou seção.
2. Para imagens, confira os caminhos, o texto alternativo e a prévia nos temas aplicáveis.
3. Rode os testes de texto que cobrem o trecho, se houver. Para a marca no README, use `node --test teste/baia-textos.test.mjs`. Registre as conferências e os resultados na entrega.
4. Rode a varredura de termos.

**Verificação completa.** Use esta regra se houver código, testes, configuração, instruções para agentes ou mudança no procedimento de instalação. Ela vale também para arquivos distribuídos pelo harness, inclusive `nucleo/`, `modelos/`, `docs/agentes/`, `docs/guia/` e `docs/referencia/`. Em mudança mista ou em caso de dúvida, use a verificação completa.

- Antes do commit, rode `npm test` e a varredura de termos.
- Antes de integrar na `dev` ou publicar, rode `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"`. O comando inclui a varredura.

**Varredura de termos.** Quando não estiver incluída no comando de verificação, rode `node ferramentas/varre-termos.mjs`. A lista do autor fica em `~/.config/agent-harness/termos-proibidos.txt`, fora do repositório. Sem ela, a varredura sai com código 2. Nesse caso, aguarde o autor. Só prossiga se as conferências passarem e os comandos obrigatórios saírem com código 0.

## Mapa

| Pasta | Conteúdo |
|---|---|
| `README.md` | Na seção "Instalar num projeto (instruções para o agente)", o procedimento que um agente segue para instalar o harness e o método num projeto (o único lugar dele) |
| `nucleo/` | O que o `init` copia para `.harness/nucleo/` no projeto: `bin/ah.mjs`, `comandos/`, `lib/`, `adaptadores/`, `extensoes/` |
| `nucleo/extensoes/identidade/`, `nucleo/extensoes/metodo/skills/identidade/` | A extensão e a skill que ligam o projeto ao repositório de identidade visual do grupo, criado do modelo https://github.com/elderbernardiifsul/agent-harness-identidade (repositório à parte, com as regras no `AGENTS.md` dele) |
| `modelos/` | Arquivos que o `init` instala no projeto (configuração, ponto de entrada, ganchos, CI, trecho do `AGENTS.md`) |
| `teste/` | Testes do harness; `teste/apoio/` monta repositórios descartáveis e o `gh` falso |
| `ferramentas/` | Ferramentas deste repositório (varredura de termos) |
| `docs/estudo/` | Guia de estudo: problemas, mecanismos, código, testes e limites; histórico da construção |
| `docs/manual/` | Manual do método em revisão (issue #5), com o índice em `docs/manual/README.md` |
| `docs/guia/` | Guia de como começar, para aprendizes e agentes |
| `docs/referencia/` | Referência dos comandos, capacidades por agente e ensaios |
| `docs/referencia/identidade-visual.md` | Para o agente no projeto (chega a `.harness/nucleo/docs/referencia/`): o repositório de identidade visual, criar ou referenciar, o que perguntar ao aluno; o procedimento fica no passo 6 do README |
| `docs/agentes/`, `docs/extensoes/` | Roteiro de adaptação de agentes e guia de extensão |
| `docs/superpowers/` | Desenho (`specs/`), planos e registros de execução (`plans/`) |
| `docs/aula/`, `docs/video/` | Material da aula e gerador do vídeo de apresentação |
