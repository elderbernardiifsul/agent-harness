# Verificação de mudanças de documentação

Decisão local de 22/12/2026 para a [issue #7](https://github.com/elderbernardiifsul/agent-harness/issues/7). A regra de trabalho fica em [Verificação da mudança](../../../AGENTS.md#verificação-da-mudança). O motivo foi a espera por testes sem relação com uma alteração visual.

## Casos de conferência

| Mudança | Conferência esperada |
|---|---|
| Correção de grafia no manual | Revisão do trecho, testes de texto aplicáveis e varredura |
| Troca dos arquivos do logotipo no README | Conferência dos arquivos, prévia clara e escura, texto alternativo, teste da marca e varredura |
| Troca do destino de um link de leitura | Conferência do caminho e da âncora, testes de texto aplicáveis e varredura |
| Mudança de um comando de instalação no README | Completa, porque o agente segue o procedimento |
| Correção em `docs/referencia/comandos.md` | Completa, porque o `init` copia o arquivo |
| Alteração do logotipo junto com o teste da marca | Completa, porque o commit inclui teste |
| Publicação de um ajuste editorial com código pendente no ramo | Completa, porque o código também chega ao destino |

## Alcance

Em dois projetos descartáveis, o `init` preservou a separação entre as instruções deste repositório e as dos projetos. Nenhum recebeu um gancho Git de pré-commit. Sem comando, o trabalho de testes da CI ficou desligado. Com `--teste "npm test"`, o comando entrou no arquivo da CI. A política de CI dos projetos continua a cargo de cada equipe.

A reprodução local também revelou que os testes do Antigravity herdavam a identificação da sessão do Codex. O conserto ficou em `teste/apoio/repo.mjs`. Os testes continuam podendo indicar o agente de cada caso.

## Revisão do manual

O texto para revisão inclui o capítulo de desafios, os três capítulos de manutenção e o apêndice de comandos. A Parte 3 já estava escrita e foi separada dos capítulos novos para publicação.

A revisão independente corrigiu a descrição do incidente na pasta comum e o limite do isolamento entre pastas. No apêndice, a consulta da classe de um comando foi distinguida da consulta da fila.

Permanecem para outra sessão a leitura por duas pessoas do público e os números da máquina do projeto da beta. O [ensaio do Antigravity no IDE e no App](2026-12-04-adaptador-antigravity-registro.md#roteiro-do-ensaio-no-ide-e-no-app-para-o-autor) exige uma sessão local do autor fora de outros agentes.
