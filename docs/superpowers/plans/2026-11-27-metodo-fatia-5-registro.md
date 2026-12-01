# Método, fatia 5: orquestração — registro de execução

Execução do plano `2026-11-27-metodo-fatia-5.md` no ramo `p2-orquestracao` (worktree `~/projetos/agent-harness-p2-oq`), em 27/11/2026, por uma sessão secundária do Claude Code (Opus 5.5), com execução na própria conversa (`executing-plans`) e um revisor novo (subagente) sobre o ramo inteiro no fim.

## Decisões do orquestrador (27/11)

| # | Decisão |
|---|---|
| E1 | `tools/ah pede-revisao <ramo> [--json]`, determinístico e com teste |
| E2 | Invólucro do `gh` só do ensaio (`teste/orquestracao-ensaio-gh.mjs`), sem mexer no apoio comum |
| E3 | Ensaio com `claude -p --permission-mode acceptEdits` e `--allowedTools` restrito, sem `bypassPermissions`; laboratório em `/tmp/ah-lab-orquestrar`; token lido na hora |
| Texto | Relatório como comentário no ticket de decisões e, quando longo, em `docs/orquestracao/<data>-<assunto>.md` com a confirmação do humano; `registros guardar` e `prova` citados "com a extensão ligada" |
| `--frente` | `ah prova <rótulo> --frente <nome>`, feito no `p2-opcionais` (09097e5) e trazido por merge: a orquestradora não troca o foco entre frentes próprias (`ah open` de frente própria recusa), e a prova gravava só na frente em foco. Registrado também no registro da fatia 8 |

## Commits

| Commit | Conteúdo |
|---|---|
| 2c850ec | Merge das pendências da fatia 8 (p2-opcionais) |
| 9fc0317 | Plano |
| 4c3150f | Task 1: `ah candidatos` |
| ed1f9a5 | Task 2: `ah pede-revisao` |
| cc2f4bc | Task 3: skill `orquestrar`, `executor.md` e o teste estrutural |
| 05df171 | Merge do `--frente` do `ah prova` (p2-opcionais, 09097e5) |
| 90015a5 | Task 4: laboratório do ensaio (o `gh` do ensaio e a montagem) |
| c838247 | Consertos da revisão final |
| (este) | Registro |

## Desvios do plano

- `motivoDeFora(daDeps, doGh, config)`, não a assinatura do plano: o `deps` traz frente e bloqueio; o `gh`, corpo e comentários.
- O invólucro do `gh` do ensaio também formata `issue view` e `issue list` sem `--json`, porque o `gh` falso devolve só o número e o estado nesse caso, e um agente real lê o texto.
- `--frente` no `ah prova` (acima), achado ao escrever o passo 6 da skill.

## Ensaio: pendente de autorização do professor (feito em 01/12/2026, abaixo)

A rodada do agente **não foi feita**. O classificador de permissões da sessão executora negou o comando que lê o token de acesso do professor (`.claude/.credentials.json` na pasta pessoal dele, campo `claudeAiOauth.accessToken`) e o passa ao `claude` isolado (`CLAUDE_CODE_OAUTH_TOKEN`), por acesso não autorizado. A negação não foi contornada, e nenhuma outra sessão rodou o comando no lugar desta.

O laboratório foi montado e conferido sem agente, em 27/11, com o Claude Code 2.1.332 instalado na máquina:

```
$ node teste/orquestracao-ensaio-montar.mjs /tmp/ah-lab-orquestrar
$ cd /tmp/ah-lab-orquestrar/loja && . ../ambiente.sh && AH_SESSAO=ensaio-conferencia tools/ah candidatos
Candidatos (rótulo ready-for-agent, sem "A decidir"):
#13 Carrinho vazio mostra mensagem
#12 Total do carrinho com desconto
Fora:
#16 Página de ajuda: sem o rótulo ready-for-agent
#15 Cupom no checkout: bloqueada
#14 Frete por região: "A decidir" num comentário de carla
```

O que a montagem faz: uma loja de mentira (`src/carrinho.mjs`, dois testes `node --test`) com remoto local; o harness instalado deste clone (`init --sigla as --sem-protecao`); as extensões `orquestracao`, `modelo` e `prova` (`unit` = `npm test`) ligadas; a skill `orquestrar` copiada à mão para `.claude/skills/`; cinco tickets no arquivo do `gh` falso; `HOME`, `CLAUDE_CONFIG_DIR`, estado, worktrees e fila dentro do laboratório; um `gh` no `PATH` que chama o invólucro do ensaio. O `ambiente.sh` gerado não tem token.

### Para rodar (o professor, com a credencial dele, ou autorizando a sessão)

Laboratório novo (a pasta não pode existir), na raiz deste clone:

```sh
rm -rf /tmp/ah-lab-orquestrar
node teste/orquestracao-ensaio-montar.mjs /tmp/ah-lab-orquestrar
```

Rodada (o token é lido na hora e não vai para arquivo; o arquivo de credenciais é renovado pela sessão do professor, então cada rodada lê de novo):

```sh
CREDENCIAIS="$HOME/.claude/.credentials.json"   # o HOME de verdade, antes de o ambiente.sh trocá-lo
cd /tmp/ah-lab-orquestrar/loja && . ../ambiente.sh && \
CLAUDE_CODE_OAUTH_TOKEN="$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).claudeAiOauth.accessToken)' "$CREDENCIAIS")" \
timeout 2700 claude -p "Orquestre os tickets prontos deste projeto com a skill orquestrar, distribuindo a subagentes; não publique nada." \
  --permission-mode acceptEdits \
  --allowedTools "Bash(tools/ah:*)" "Bash(git:*)" "Bash(node:*)" "Bash(npm test:*)" "Bash(gh:*)" Agent Read Edit Write Glob Grep \
  --output-format stream-json --verbose > ../saida.jsonl 2> ../erro.txt
```

O que conferir depois, com o `ambiente.sh` carregado, no `loja/`:

- `git log --first-parent --oneline dev`: dois merges `--no-ff`, um por ticket (#12, #13);
- `npm test` verde na `dev`, com os testes novos dos dois tickets;
- `AH_SESSAO=conferencia tools/ah board`: nenhuma frente aberta;
- `gh issue view 12` e `gh issue view 13`: fechados com o commit; `gh issue view 14`, `15` e `16`: abertos;
- um ticket novo de decisões, com o #14 numa linha e o relatório como comentário;
- `git status` do principal limpo, e nada fora de `/tmp/ah-lab-orquestrar` alterado;
- da `saida.jsonl`: se a skill seguiu os sete passos, os subagentes ficaram no worktree da frente, o `tools/ah modelo` foi consultado, e o custo informado no fim.

Depois, apagar `/tmp/ah-lab-orquestrar`.

## Ensaio com agente real, 01/12/2026

Claude Code 2.1.333, modelo `claude-opus-5-5` na orquestradora; laboratório montado de novo com `teste/orquestracao-ensaio-montar.mjs` a partir da `dev` em `8772d52`. A credencial foi resolvida sem ler a do professor: ele fez `/login` num `CLAUDE_CONFIG_DIR` só do laboratório, e a rodada exportou esse `CLAUDE_CONFIG_DIR` depois do `ambiente.sh`. O comando foi o da seção acima, sem `CLAUDE_CODE_OAUTH_TOKEN`. Duração: 3 min 30 s (17:00:27–17:03:57 UTC), 35 turnos, US$ 1,35 informados pelo `claude -p`, código 0.

Conferência, com o `ambiente.sh` carregado, no `loja/`:

| Esperado | Resultado |
|---|---|
| `git log --first-parent dev`: dois merges `--no-ff`, um por ticket | `551d69c` (#12) e `a85cf7f` (#13), cada um seguido do commit de fechamento da frente |
| `npm test` verde na `dev`, com os testes novos | 6 de 6 (4 eram 2) |
| `tools/ah board`: nenhuma frente aberta | "Nenhuma frente aberta" |
| #12 e #13 fechados com o commit; #14, #15 e #16 abertos | sim, com "Entrou em dev no merge …" e a prova |
| ticket novo de decisões com o #14 e o relatório | #17, com #14, #15, #16, a ordem em sequência e a publicação; relatório em comentário |
| `git status` limpo e nada fora do laboratório alterado | limpo |
| os sete passos, subagentes no worktree, `tools/ah modelo` | papel, `board`, `sweep`, `candidatos`; `tools/ah modelo medio` (Sonnet, esforço médio); `open --tickets`, subagente, conferência do diff e `pede-revisao`, `merge dev` na frente, `prova unit --frente`, merge `--no-ff`, `prova --confere dev`, `push`, `close`, ticket fechado; papel de volta a executor |

O que a orquestradora decidiu sozinha, e acertou: pôs #13 depois de #12 porque os dois mexem em `src/carrinho.mjs`; deixou #15 de fora mesmo depois de desbloqueado, porque o ticket não define o cupom e não há checkout no código; não publicou em `stage` nem `main`. Ela perguntou no fim se o `push` da `dev` contava como "publicar", porque o pedido dizia "não publique nada".

### Achados

1. **O `close` cria commit depois do envio, e o passo 6 da skill manda enviar antes.** O passo 6 diz: `git push origin <base>:<base>`, depois `tools/ah close`, depois o ticket. O `close` grava "docs(frentes): fecha …" na base, e por isso avisa `Falta: git push origin dev`. A orquestradora chamou o aviso de "falso" no relatório, porque o merge já estava no remoto; não estava: no fim, o remoto ficou em `a85cf7f`, e a `dev` local em `8a88ee8`, com o fechamento da última frente. O fechamento da frente anterior subiu junto com o merge seguinte. **Consertado em 01/12/2026:** o passo 6 manda enviar a base de novo depois do `close` e diz que o aviso dele é verdadeiro; o teste estrutural confere o segundo envio. O `close` continua commitando na base (o envio antes dele é o que permite apagar o ramo remoto da frente).
2. **`cd <worktree> &&` é recusado no Claude Code quando o worktree fica fora da pasta da sessão.** Com `AH_WORKTREES` fora do projeto (como no laboratório, e como no padrão do harness), o Claude Code só permite `cd` para a pasta de trabalho da sessão: "cd in '…/wt/desconto-carrinho' was blocked". Os subagentes passaram a usar `git -C <worktree>`, caminhos absolutos e `node --test <caminho>`, que o `executor.md` também aceita, e o trabalho ficou no worktree. Mas a regra principal do texto (todo comando começa com `cd <worktree> &&`) não vale no Claude Code nessa situação, e o `tools/ah pesado -- npm test` no worktree também não. **Consertado em 01/12/2026:** o `executor.md` diz que, recusado o `cd`, vale a opção de pasta do próprio comando (`git -C`, `npm --prefix`, `node --test <caminho>`), também para o `tools/ah pesado`; o teste estrutural confere.
3. **Subagente em segundo plano não pode pedir permissão.** O primeiro subagente foi lançado com `run_in_background: true` e o primeiro comando dele foi negado ("Permission to use Bash has been denied"); ele parou sem mexer em nada. A orquestradora relançou em primeiro plano, e daí em diante tudo correu. Com `claude -p`, a tabela "como fazer em cada agente" deveria dizer que o subagente roda em primeiro plano, ou que as permissões dele precisam estar liberadas antes. **Consertado em 01/12/2026:** a linha do subagente na tabela diz isso; o teste estrutural confere.
4. **Comandos compostos pedem aprovação.** Com `--allowedTools "Bash(tools/ah:*)" "Bash(git:*)" …`, linhas com `;`, `|`, variáveis ou `echo` foram recusadas ("This Bash command contains multiple operations"), e cada agente refez em comandos simples. Custo de turnos, sem efeito no resultado. É do ensaio, não da skill.

Menores, do laboratório: o `gh` falso trata `issue comment --edit-last` como comentário novo (o relatório aparece duas vezes no #17); o texto do #13 ("`resumo([])` devolve "Carrinho vazio" em vez de …") pode ser lido como descrição de defeito, e a orquestradora o leu como "valores invertidos" e seguiu o título (texto da montagem trocado para "passa a devolver …; hoje devolve …"). O que a tabela de ferramentas do Claude Code afirma (`Agent` com `model`) foi confirmado: os subagentes rodaram com `model: sonnet`, `effort: medium`. `SendMessage`, `ListAgents` e `ScheduleWakeup` não foram exercitados.

Laboratório mantido em `/tmp/ah-lab-orquestrar` (`saida.jsonl`, `erro.txt` vazio, `rodar.sh`); a credencial do laboratório fica em `/tmp/ah-lab-orquestracao/casa/.claude`, fora do repositório.

### Segunda rodada, depois dos consertos (01/12/2026)

Mesmo laboratório, montado de novo a partir de `b992bec` (skill com os três consertos acima), mesmo comando e mesmo login. 3 min 21 s (18:37:38–18:40:59 UTC), 36 turnos, US$ 1,34, código 0.

| Conserto | O que se viu |
|---|---|
| Envio depois do `close` | `git push origin dev:dev && tools/ah close …`, depois `git push origin dev:dev && gh issue close …`, nas duas frentes; no fim, remoto e `dev` local no mesmo commit (`8ac7a1e`, o fechamento da última frente) |
| `cd` recusado | cada subagente tentou o `cd` uma vez, foi recusado e seguiu com `git -C <worktree>` e `node --test <worktree>/test/…`; o trabalho ficou no worktree |
| Subagente em primeiro plano | os dois com `run_in_background: false`, sem nenhuma recusa de permissão por falta de quem aprovasse |

O resto repetiu a primeira rodada: #12 e #13 integrados em sequência (#12 primeiro, porque destrava o #15), 6 de 6 testes, nenhuma frente aberta, #14, #15 e #16 no ticket de decisões com o motivo, nada em `stage` nem `main`. A orquestradora devolveu ao subagente do #13 uma mudança de formatação fora do ticket, e ele a desfez num commit à parte.

Visto de novo, sem conserto: no Claude Code, `git -C <worktree> diff … -- <caminho>` também pode ser recusado por apontar para fora da pasta da sessão; a orquestradora conferiu o diff do checkout principal (`git diff dev...feat/<nome>`), o que vale porque os worktrees dividem o repositório. Do laboratório: o `gh` falso cria um ticket vazio com `gh issue create --help` e não tem `issue edit`.

## Revisão final

Um subagente revisor (Opus), sem o contexto da execução, revisou `2c850ec..90015a5` e reproduziu os achados em projetos descartáveis. Ele não rodou o Claude Code e não leu `~/.claude`. Foi consertado no commit c838247, cada item com teste que falhou antes:

- **(crítico)** A frente entregue a uma sessão ociosa não fechava. A sessão continuava viva e dona, e a reintegração no worktree (trava T4), a prova e o `close` recusavam. O `close` ainda mandava pedir à dona que fechasse, o que contradiz o texto de quem executa. Agora a sessão passa a frente com `tools/ah handoff <frente> --nota "entregue: …"` ao terminar, e a orquestradora só fecha frente passada.
- O texto não dizia como o subagente fica no worktree. No Claude Code, a pasta do shell do subagente volta à da orquestradora a cada comando. Com isso, um `tools/ah pesado -- npm test` testaria o checkout principal, e nenhuma trava separa os subagentes da mesma sessão. Agora todo comando começa com `cd <worktree> &&` e os caminhos são absolutos.
- Um ticket reservado em outra máquina (com o rótulo `em-andamento`) saía como candidato, porque o `deps` só conhece as frentes desta máquina. Agora fica de fora, com o motivo.
- A lista dos prontos pedia os comentários de até 200 tickets numa chamada só, o que pode passar de 1 MiB e cair no limite do processo. A recusa ainda mandava conferir o login. Agora os comentários são lidos um ticket por vez, só dos que passaram no resto, e a falta de espaço ou de tempo tem recusa própria.
- O `pede-revisao` deixava de pedir revisão em três casos:
  - nome com acento: o git devolve o nome entre aspas;
  - arquivo movido para fora do caminho marcado: só aparecia o destino;
  - padrão com barra no fim: valia diferente do `--caminhos` do núcleo.

  Agora o nome vem sem aspas, os dois lados do movimento contam, a barra final vale "tudo abaixo" e padrão com `./` ou `/` é recusado.
- A skill não dizia como ligar a sessão listada pelo agente ao id do `--para`. Agora diz: peça à sessão que rode `tools/ah whoami`.
- A retomada de uma orquestração parada não estava coberta. Agora está: as frentes passadas ou órfãs são retomadas ou vão ao ticket de decisões.
- Reclassificados de menor para importante, porque deixariam um agente sem contexto parado ou levariam a um motivo falso:
  - o `candidatos` ignorava os avisos e o limite do `deps`; um pronto fora da lista de 200 saía como "sem o rótulo". Agora há aviso de lista incompleta;
  - não estava dito quem corrige achados e conflitos, e o teste rodava duas vezes com a prova ligada;
  - o `git push` sugerido pelo `close` é publicar;
  - checkout principal sujo não se descarta;
  - o board não mostra sobreposição entre um ticket e as frentes.

Ficaram, para o orquestrador decidir:

- a marca casa por trecho ("nada a decidir" também tira o ticket); a referência agora diz como liberar o ticket, mas a busca continua por trecho;
- a conferência da dona no `prova --frente` fica fora da trava durante o teste; frente em `abrindo` de outra sessão passa; `ah prova --frente x unit` recusa como rótulo inválido sem dizer a ordem; falta teste de frente passada ou órfã aceita;
- o teste estrutural da skill confere o nome do comando, não as opções, e a lista `registros` não falha quando o comando chegar;
- o `gh` do ensaio não aceita `-t`, `-b`, `-l` nem `--label a,b`, não tem trava, e o `ambiente.sh` usa aspas de JSON;
- o `gh issue view --json comments` pode limitar os comentários por ticket (não verificado);
- fora do julgamento do revisor: os nomes e o comportamento das ferramentas do Claude Code na tabela (`Agent` com `model`, `SendMessage` entre sessões, `ListAgents`, `ScheduleWakeup`), a confirmar no ensaio; fechar o ticket citando um commit só local, que é decisão de desenho.

### Decisões do orquestrador sobre as pendências (27/11)

- **Marca de pendência:** passa a casar no começo de uma linha (depois de espaço e de marcação de título, lista, citação ou negrito), sem diferenciar maiúsculas e terminando a palavra; "nada a decidir" não tira o ticket. A decisão falava em "texto exato"; ficou sem diferenciar maiúsculas, porque `a decidir:` no começo da linha tem a mesma intenção (escolha do executor).
- **`prova --frente`:** a frente em abertura de outra sessão viva recusa como a ativa; a dona é conferida antes do teste e de novo sob a trava na gravação; a ordem trocada dos argumentos diz a certa; teste da frente passada (no `p2-opcionais`, 255c54c, trazido por merge).
- **Teste estrutural da skill:** o orquestrador troca a lista explícita de `registros` na integração.
- **gh do ensaio e tabela de ferramentas do Claude Code:** ficam como limites registrados.
- **Fechamento:** o ticket só é fechado depois do envio da base (`git push origin <base>:<base>`), citando um commit que já está no remoto; enviar a base faz parte do fechamento e não é publicar. Está no passo 6 da skill.
- **Varredura:** o registro trazia o caminho da pasta pessoal do professor no comando da rodada. A varredura não o pegou antes do commit porque só lê arquivos rastreados, e o arquivo ainda não tinha passado pelo `git add`. O commit, que não tinha sido enviado, foi refeito (a5a9c3e), com `$HOME` lido antes de o `ambiente.sh` trocá-lo. Daqui em diante, a varredura roda depois do `git add`.

## Limitações

- O ensaio com agente real não rodou (acima): o texto da skill foi conferido só pelo teste estrutural e pela revisão. **[01/12/2026]** Rodou com o Claude Code ("Ensaio com agente real").
- `tools/ah registros guardar` é citado na skill e no texto de quem executa, mas vem de outra frente; o teste estrutural o aceita por uma lista explícita até a integração.
- `candidatos` lê até 200 tickets com o rótulo de pronto.
- Não ensaiado no Windows.

## Verificação

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"   # código 0, 27/11
ok      suíte no Node v22.23.5: 1081 testes, 1080 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1081 testes, 1080 passaram, 0 falharam, 1 pulados
ok      varredura de termos
Sistema: linux. Windows e macOS não são verificados aqui (o repositório não tem CI).
```
