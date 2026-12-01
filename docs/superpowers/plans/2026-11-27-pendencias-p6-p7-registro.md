# Pendências P6 e P7: registro de execução

Registro da execução das pendências P6 e P7 da spec do método (`docs/superpowers/specs/2026-11-26-metodo-design.md`, seção 15), no ramo `p2-pendencias` (worktree `~/projetos/agent-harness-p2pend`, criado a partir da `dev`), em 27/11/2026. Executora: sessão Claude Code (Opus 5.5), a pedido do orquestrador. Sem plano escrito antes: o pedido do orquestrador trazia o escopo, os testes e os documentos a mudar.

## Commits

| Pendência | Commit | O que entrou |
|---|---|---|
| P6 | `ff3244a` | `open --plano` na retomada aceita o plano commitado no ramo da frente; a linha de partida do método volta a usar `--plano` |
| P7 | `105a8a5` | marcador do núcleo só vale de quem tem acesso ao repositório; a extensão `registros` usa a mesma função |
| — | (commit deste registro) | este registro |

## P6. `open --plano` na retomada

**O problema.** O `ah open <nome> --plano <arquivo>` procurava o plano só no checkout principal. O plano escrito dentro da frente só existe no ramo dela, e na retomada o `open` recusava. Por isso a linha de partida do método era `tools/ah open <nome>` seguida de "execute o plano <arquivo>".

**O que mudou** (`nucleo/comandos/open.mjs`):

- `conferirPlano` (linha 59) continua recusando o caminho que sai da raiz, e agora devolve `{caminho, noPrincipal}` em vez de recusar quando o arquivo não existe no checkout principal.
- `planoDaFrenteNova` (linha 79): frente nova exige o plano no checkout principal. A recusa diz que só na retomada o plano pode estar apenas no ramo da frente.
- `planoDaRetomada` (linha 88): na retomada de frente passada (a da máquina, linha 287, ou a da passagem nos tickets, linha 294), se o plano não está no checkout principal, procura com `git ls-tree` no ramo local da frente e depois em `<remoto>/<ramo>`, e aceita só um blob (`100644` ou `100755`). Se não acha em nenhum lugar, recusa dizendo onde procurou: `O plano não existe: <arquivo> (procurei no checkout principal e no ramo feat/<nome> da frente retomada)`, e o próximo passo manda commitar o plano no worktree da frente antes do handoff.
- O `ls-tree` lê o que está commitado no ramo, não o worktree: o plano escrito e não commitado continua recusado. Isso é de propósito, porque em outra máquina só o commit existe.

**Testes** (`teste/open-plano.test.mjs`, 5 testes): plano só no ramo da frente vale; retomada em outra máquina pelo ramo remoto; plano não commitado recusa, e a frente continua passada; `../fora.md` e `/etc/passwd` continuam recusados; frente nova com o plano só no ramo de outra frente recusa.

**Documentos:** `nucleo/extensoes/metodo/modelos/metodo.md` (a linha de partida e a regra do commit antes do handoff), `docs/guia/comecar.md` (a linha de partida), `teste/metodo-principios.test.mjs` (o teste que proibia `--plano` no guia agora exige a linha de partida com ele), `docs/referencia/comandos.md` (seção `open`, o parágrafo do `--plano`), a spec (a tabela da seção 7, a decisão "Linha de partida" e a P6 marcada como feita) e o README (o limite saiu de "Situação").

A skill `orquestrar` já citava o `--plano` na abertura da frente nova (`nucleo/extensoes/metodo/skills/orquestrar/SKILL.md:40`), o que continua certo. Nenhuma skill de terceiros cita a regra.

## P7. Autor dos marcadores do núcleo

**O problema.** Os marcadores de reserva só conferiam que o autor do comentário é o login que o marcador declara. Num repositório público, alguém sem acesso podia comentar um marcador bem formado com o próprio login, reservar um ticket ou bloquear a retomada de uma frente passada ("a frente está ativa com @mallory em outra máquina").

**O que mudou:**

- `nucleo/lib/reserva.mjs:61-62`: `COM_ACESSO` (`OWNER`, `MEMBER`, `COLLABORATOR`) e `comAcesso(comentario)`, exportados. Sem o campo `authorAssociation` (gh antigo), o comentário não tem acesso: a regra mais estrita, a mesma que a `registros` já usava para o diário.
- `marcadoresDosComentarios` (linha 68): o comentário com marcador e sem acesso é ignorado inteiro (não reserva, não libera, não muda o estado da frente) e passa por `aoIgnorar`.
- `avisarDoIgnorado` (linha 93): `lerTicket` avisa por `o.avisar`, uma vez por comentário no processo (o mesmo comando relê o ticket na reserva e na releitura da corrida): `Aviso: ignorei o marcador do harness que @<login> comentou em #<n> (associação NONE): só vale o de quem tem acesso ao repositório (OWNER, MEMBER ou COLLABORATOR).`
- `nucleo/extensoes/registros/extensao.mjs`: a lista local saiu; a extensão importa `comAcesso` (linha 28) e usa a função no diário (linha 251) e nos logins da frente (linha 214).

**Onde sai o aviso, e por quê.** Nos comandos que leem os tickets: `open`, `close` e `takeover`, que já passam `avisar` no objeto do gh (`oGh`). O `doctor` e o `board` não leem os tickets (o `board` usa a leitura guardada do `ah deps`, e o `doctor` só consulta a proteção dos ramos no servidor). Pôr o aviso neles exigiria uma leitura de rede nova. O lugar que já trata os marcadores é o `lerTicket`, e o aviso nasce lá.

**Como o gh falso devolve os comentários.** `teste/apoio/gh-falso.mjs` (`noFormatoDoGh`) dá a cada comentário `authorAssociation` igual ao `associacao` semeado, `OWNER` por padrão. Com `associacao: null`, o campo sai, como num gh antigo. Os comentários que o próprio harness faz entram como `OWNER`. O `gh` 2.104.0 desta máquina traz o campo `authorAssociation` nos comentários.

**Testes** (`teste/marcador-acesso.test.mjs`, 7 testes): a regra (`OWNER`, `MEMBER`, `COLLABORATOR` sim; `NONE`, `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, `FIRST_TIMER`, minúsculas e a falta do campo, não); `lerTicket` ignora o marcador sem acesso e avisa uma vez por comentário; o marcador forjado com `NONE` não reserva o ticket e o `open` avisa; o mesmo marcador de um `COLLABORATOR` reserva; numa frente passada, o `ah:retomada` forjado com `NONE` não bloqueia a retomada em outra máquina; o mesmo marcador de um `COLLABORATOR` conta (a retomada recusa: a frente está com ele); a `registros` usa `comAcesso` e não repete a lista. Os três testes com `NONE` (o do `lerTicket`, o do `open` e o da retomada) falharam antes da mudança; os dois com `COLLABORATOR` já passavam, como esperado.

**Documentos:** `docs/referencia/comandos.md` (seção `open`, o parágrafo do marcador, e a regra do diário na `registros`, que agora aponta para a regra do núcleo), a spec (a P7 marcada como feita e a seção 8, que dizia que o núcleo tinha esse limite) e o README (o limite saiu de "Situação").

## Verificação

- `npm test`: 1327 testes, 1326 passam, 1 pulado (o mesmo de antes), 0 falha.
- `node ferramentas/varre-termos.mjs`: código 0.
- `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"`: resultado na mensagem ao orquestrador.

## Limites e pendências

- **gh sem `authorAssociation`.** Com um gh que não traga o campo nos comentários, o núcleo ignora todos os marcadores, inclusive os do próprio harness: a reserva não vê a frente que abriu, e a retomada pela passagem nos tickets não acha a passagem. O aviso sai a cada comentário ("associação desconhecida: o gh não informou"). A versão mínima do gh que traz o campo não foi apurada; o `doctor` não confere isso. Proposta para o autor: um item do `doctor` que confira a versão do gh, ou uma recusa clara no `open --tickets` quando nenhum comentário trouxer o campo. **Tratada em 1/12/2026** (ramo `p3-identidade`): quando nenhum comentário do ticket traz o campo, o `lerTicket` dá um aviso só por processo, sobre o gh, com `Faça: atualize o gh …`, no lugar de um por comentário; e o `doctor` ganhou o item `gh traz o authorAssociation nos comentários`, que lê o primeiro ticket com comentário pela mesma chamada (`gh issue view <n> --json comments`). A regra continua estrita. Na revisão final, o mesmo dia: o `lerTicket` devolve `semAssociacao`, e quem concluiria "o marcador não está lá" (a releitura da reserva, a retomada nesta máquina e em outra, a confirmação da retomada e o `close` de frente passada) recusa dizendo que o motivo é o gh, com o mesmo `Faça`; o `takeover` assume pelo registro local, como sem rede. Os caminhos que só tiram responsável e rótulo (`desistir`, `liberarTickets`, `desfazerAbertura`) não mudaram.
- **O aviso não chega ao `board` nem ao `doctor`.** Os dois não leem os tickets; ver acima.
- **P6 sem ensaio com agente real.** A linha de partida com `--plano` foi conferida pelos testes, não por uma sessão nova de agente executando um plano.
