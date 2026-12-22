# Comandos por etapa

Este quadro é para consulta em um projeto com o Baia Harness instalado. Cada linha corresponde a uma tarefa. Para acompanhar a sequência de um pedido, consulte o [fluxo completo](fluxo-completo.md).

Na loja de Ana Souza, o ticket 15 trata do cupom. O ramo de integração é a `develop`. Os nomes do ramo e da pasta de trabalho podem ser diferentes em outro projeto.

Os exemplos pressupõem uma sessão identificada pelo gancho do agente. No terminal, no Codex e no OpenCode, a sessão precisa de um nome em `AH_SESSAO`. O nome deve ser exclusivo e permanecer o mesmo durante a sessão. Na loja, Ana usa `export AH_SESSAO=ana-cupom` no terminal antes de abrir a frente.

## Preparação e diagnóstico

| Tarefa | Comando | O que conferir |
|---|---|---|
| [Preparar outra máquina](instalacao.md) | `tools/ah init --sigla as` | O clone já tem o harness. A sigla identifica a máquina |
| [Conferir a instalação](instalacao.md) | `tools/ah doctor` | Falhas e avisos, inclusive os do agente em uso |
| [Identificar a sessão](abertura-da-frente.md) | `tools/ah whoami` | Sessão, papel e frente em foco |
| [Consultar o trabalho local](sessoes-em-paralelo.md) | `tools/ah board` | Frentes e sessões desta máquina |
| [Consultar dependências](triagem.md) | `tools/ah deps 15` | Tickets que bloqueiam o 15 e os que ele bloqueia |

Na primeira instalação, o agente segue o [procedimento do README](../../README.md#instalar-num-projeto-instruções-para-o-agente). O comando da primeira linha é para um projeto já instalado.

## Trabalho na frente

| Tarefa | Comando | Condição ou resultado |
|---|---|---|
| [Abrir uma frente](abertura-da-frente.md) | `tools/ah open cupom --tickets 15` | O agente confere a reserva e trabalha na pasta indicada |
| [Registrar o andamento](sessoes-em-paralelo.md) | `tools/ah nota "falta conferir o frete com cupom"` | A nota fica no quadro local |
| [Consultar a classe do comando](sessoes-em-paralelo.md) | `tools/ah pesado --classe npm test` | Consulta a classe do comando sem executar os testes |
| [Executar pela fila](sessoes-em-paralelo.md) | `tools/ah pesado -- npm test` | Na loja, o comando de teste é `npm test` |
| [Passar a frente](passagem-e-retomada.md) | `tools/ah handoff --nota "conferir o limite de frete grátis"` | O trabalho precisa estar em commits antes da passagem |
| [Retomar a frente passada](passagem-e-retomada.md) | `tools/ah open cupom` | A nova sessão confere o foco e a pasta antes de editar |
| [Retomar com plano](plano.md) | `tools/ah open cupom --plano docs/planos/cupom.md` | Exemplo com o plano já commitado nesse caminho no ramo da frente |
| [Procurar pendências](passagem-e-retomada.md) | `tools/ah sweep` | A consulta lista o que precisa de atenção antes de qualquer reparo |

## Integração e manutenção

| Tarefa | Comando | Condição ou resultado |
|---|---|---|
| [Fechar a frente integrada](integracao-e-fechamento.md) | `tools/ah close --resumo "cupom no carrinho"` | Depois do merge, da verificação e do primeiro push. O agente envia também o commit do histórico |
| [Conferir o período](registros-e-numeros.md) | `tools/ah board --numeros --json` | Os dados vêm dos eventos desta máquina |
| [Simular a atualização](atualizacao.md) | `tools/ah atualizar --de ../agent-harness --simular` | O agente confere a origem e o commit do clone antes da simulação |
| [Consultar a instalação atual](extensao-e-adaptacao.md) | `tools/ah --help` | Lista os comandos disponíveis no projeto |

O fechamento não substitui os [testes do projeto](verificacao.md). A [publicação](integracao-continua-e-publicacao.md) exige a decisão do desenvolvedor.

## Comandos de extensões

Cada linha depende da extensão indicada na primeira coluna. A equipe confere as extensões ligadas em `.harness/config.json`.

| Extensão | Tarefa | Comando |
|---|---|---|
| `metodo` | [Simular a atualização das skills](atualizacao.md) | `tools/ah metodo atualizar --simular` |
| `identidade` | [Conferir a cópia instalada da marca](identidade-visual.md) | `tools/ah identidade conferir` |
| `wiki` | [Conferir os artigos](conhecimento-do-projeto.md) | `tools/ah wiki conferir` |
| `registros` | [Guardar o diário antes do fechamento](registros-e-numeros.md) | `tools/ah registros guardar` |
| `prova` | [Conferir se a árvore da base já foi testada](verificacao.md) | `tools/ah prova --confere develop` |

Para consultar as opções de um comando, use a ajuda específica, como `tools/ah open --help`. As recusas e os próximos passos estão na [referência dos comandos](../referencia/comandos.md).
