---
name: preparar-projeto
description: Use quando pedirem "prepare meu projeto", para instalar o harness, ligar o método de trabalho, dar ao projeto uma identidade visual ("quero uma identidade visual para este projeto") ou ligá-lo a uma que já existe ("a identidade do projeto está em <URL>"), ou reparar a instalação do harness num projeto.
---

# Preparar o projeto

O projeto fica preparado quando tem o núcleo do harness instalado e commitado no ramo de integração, as extensões do método ligadas, as skills copiadas com a trava e um `tools/ah doctor` sem falha, com cada aviso relatado ao desenvolvedor. Depois do `nucleo/bin/ah.mjs init`, a abertura que o comando imprimiu está na primeira resposta ao desenvolvedor, tal como saiu, num bloco de código, sem resumo.

O procedimento fica num lugar só: a seção "Instalar num projeto (instruções para o agente)" do README do agent-harness. Leia-a e siga-a, sem resumir nem pular passo. Ela está, nesta ordem de preferência:

1. na origem que o projeto registrou na instalação, o clone ou a cache de onde o `nucleo/bin/ah.mjs init` ou o último `tools/ah atualizar` rodou. Essa origem fica no campo clone de `<estado>/<projeto>/origem.json`, fora do `.harness/` e do git, porque é da máquina. `<projeto>` é o campo projeto do `.harness/config.json`. `<estado>` é o `AH_ESTADO` ou, sem ele, `${XDG_STATE_HOME:-$HOME/.local/state}/agent-harness` no Linux, `~/Library/Application Support/agent-harness` no macOS e `%LOCALAPPDATA%\agent-harness\estado` no Windows. Antes da instalação, ou sem esse registro nesta máquina, no clone que o desenvolvedor indicou;
2. na cópia que a própria instalação baixou para a pasta de cache da máquina, `${XDG_CACHE_HOME:-$HOME/.cache}/agent-harness/<versão>/README.md`. `<versão>` é a letra v mais o campo versao do `.harness/nucleo/MANIFEST.json` (ou `main-` e os 7 primeiros caracteres do campo commit dele). A pasta `colecoes/` ao lado é das skills e não tem README;
3. no endereço do repositório: https://github.com/elderbernardiifsul/agent-harness (a main pode estar atrás da versão instalada).

Para criar ou referenciar a identidade visual depois da instalação, siga o passo "Identidade visual: criar ou referenciar (projeto com interface)" da mesma seção, e depois o passo de conferir. Faça-o no checkout principal, na develop, mesmo com uma frente aberta. O motivo está na seção "Onde fazer a tarefa" de `.harness/nucleo/docs/referencia/identidade-visual.md`. No mesmo documento estão o que é o repositório de identidade, como decidir entre criar e referenciar e quando pedir o "sim" do desenvolvedor.

Quando o harness já está no projeto e algo parou de funcionar, rode `tools/ah doctor` na pasta do projeto. Siga o "Faça" de cada item que não estiver ok. Leve ao dono do projeto, pelo desenvolvedor, o item que depende da decisão dele, como proteção de ramo e CI. Não siga o "Faça" desse item por conta própria. Sem "Faça", ou se o item continuar errado, pare e relate ao desenvolvedor o comando, a saída e o que tentou.
