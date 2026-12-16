# Passagem de sessão em 15/12/2026, depois da beta

Este documento é o ponto de partida da próxima sessão. Ele substitui a [passagem anterior do mesmo dia](2026-12-15-passagem.md), que fica como histórico. Os "Cuidados" de lá continuam valendo.

## Estado do repositório

- A 0.7.0 é a beta candidata a lançamento, com a tag `v0.7.0`. A 0.6.1 foi publicada antes, com os consertos do `close` e da rede do git.
- A 0.7.1, publicada por ordem do autor no mesmo dia, traz três consertos: a demonstração do laboratório, o trecho do `AGENTS.md` que omitia o Antigravity e a regra do texto de ticket na skill `orquestrar`. Motivos em [`2026-12-15-manual-levantamento.md`](../specs/2026-12-15-manual-levantamento.md), seção 3.
- A 0.7.2 leva à `main` o começo do manual do método (Parte 2, capítulo da abertura da frente e glossário), por decisão do autor em 16/12/2026. O resto do manual continua em escrita. Os comandos, as travas e as skills são os da 0.7.1. Traz também a exceção da varredura para o endereço de artigo citado e o conserto de um teste da fila. O teste aceitava a pasta da trava de outro processo, que a apagava antes da gravação do dono: num ensaio da corrida, 59 falhas em 1500 tentativas antes do conserto e nenhuma depois.
- Desenho: [`2026-12-15-beta-design.md`](../specs/2026-12-15-beta-design.md). Plano e registro, com a revisão, o laboratório e os limites: [`2026-12-15-beta.md`](2026-12-15-beta.md).
- O autor aprovou o escopo e pediu a execução autônoma. As escolhas dentro do escopo foram do agente e estão no desenho, para o autor corrigir. A principal é a versão `0.7.0` sem sufixo.

## Issues no GitHub

| Issue | Situação |
|---|---|
| #3 Adaptador do Antigravity | Falta só o ensaio do autor no IDE (2.10.0) e no App (2.40.0). O roteiro está em `docs/referencia/ensaio-antigravity.md`. |
| #5 Manual do método | Liberada pela beta. Levantamento refeito na 0.7.0, com as sete questões decididas pelo autor: [`2026-12-15-manual-levantamento.md`](../specs/2026-12-15-manual-levantamento.md). O autor aprovou o formato do capítulo-piloto. A Parte 2, o glossário e a Parte 3 inteira (da instalação aos registros e números) estão escritos ([índice](../../manual/README.md)). A issue recebeu um comentário de situação em 16/12/2026, antes desse lote. |

## Próxima frente

1. Usar a beta num projeto real no GitHub. O autor informou em 15/12/2026 que iniciou um projeto com ela e seguiu parte do desenvolvimento, com aprovação até esse ponto. O projeto não está nesta máquina. Falta saber se a CI exigida e a skill `seguranca` foram exercitadas: antes, elas só tinham sido conferidas em laboratório. Em 16/12/2026 o autor relatou que a CI rodou em parte localmente e que a skill foi usada em parte. O projeto e as etapas não foram conferidos. Os números do projeto da beta continuam pendentes.
2. Na #5, a Parte 3 está escrita. Faltam a Parte 4 (capítulos 29 a 31), a Parte 1 e o apêndice de comandos por etapa, com a skill `escrita` e a revisão independente. Três lacunas do método esperam decisão do autor (seções 8 e 9 do levantamento).

## Pendências

- As da seção "Limites e pendências" do registro da beta.
- Cinco limites pequenos da rede do git ([`2026-12-15-rede-do-git.md`](2026-12-15-rede-do-git.md)).
- As 11 dificuldades do roteiro de adaptação para agentes com plugin (`docs/referencia/ensaio-roteiro-de-adaptacao.md`).

- Os defeitos pequenos achados no segundo lote do manual (seção 9 do levantamento): o aviso da wiki no `close`, o `EPIPE` do `board` e dois acertos de texto no `metodo.md`. Não foram tratados porque o lote só mudou o manual.
- Os achados no terceiro lote (seção 10 do levantamento): o `gh pr merge` sem a forma do merge nos textos instalados, a proteção que continua exigindo o nome antigo com a CI personalizada e o falso positivo do gitleaks no manifesto. Não foram tratados pelo mesmo motivo.

## Cuidado novo

Ao mudar `modelos/sessoes-paralelas.md`, acrescente o sha256 novo a `SESSOES_PUBLICADAS`, em `nucleo/comandos/init.mjs`, e mantenha os anteriores. Um teste cobra a mudança e dá o valor.

## Ações que dependem de ordem do autor

Fechamento e comentário de issues, push e publicação de versão nova.
