# Projeto 3: registro da orquestração

Registro de como o projeto 3 (identidade visual) foi construído em paralelo, a partir de 27/11/2026. Serve a quem executa (o que cada um faz, em que ramo, o que não pode tocar) e a quem estuda depois (como o trabalho foi dividido e integrado, e por que se decidiu o que se decidiu).

Desenho: `docs/superpowers/specs/2026-11-27-identidade-design.md`.

## Objetivo dado pelo autor (27/11)

> Faça a orquestração para tocar o projeto 3, que deveria ter sido incluído no goal anterior.

O goal anterior: finalizar para o autor testar em projeto real; documentação com guia de como começar; tudo acessível por agentes; subir `dev` para `main` ao final; decisões tomadas pelo orquestrador com evidência e especialista, e registradas.

Ordens do autor nesta data, na ordem em que vieram:

1. Tomar como modelo o repositório de identidade do projeto de origem, mantendo o anonimato, num repositório novo, com a marca Agent Harness.
2. Aproveitar o `identidade-modelo` e manter as cores e o tema do IFSul; enriquecer com o formato e os modelos de peças e artefatos do repositório de origem, sem identificá-lo. Fica a critério do orquestrador trabalhar no `identidade-modelo` e publicar com outro nome, ou fazer tudo num repositório novo. Autorizada a publicação como repositório público.

**Pronto quando:** a seção 12 do desenho.

## Papéis

- **Orquestrador:** a sessão que escreveu o desenho. Divide, distribui, revisa, decide, integra e publica. Consulta especialista (subagente do modelo mais capaz) nas decisões difíceis e registra aqui a decisão e a evidência.
- **Executores:** sessões secundárias e subagentes. Cada um trabalha só no próprio worktree e ramo, escreve o plano da sua frente (`superpowers:writing-plans`), manda ao orquestrador, executa depois do ok (testes primeiro) e relata com os commits e a saída dos testes. Decisão fora do desenho vai ao orquestrador com a opção recomendada e a evidência.

## Ramos e worktrees

| Frente | Quem | Repositório e ramo | Worktree | Desenho |
|---|---|---|---|---|
| motor | sessão `programacao-agentica-9a` | identidade, `p3-motor` | `~/projetos/agent-harness-identidade-motor` | seções 4, 7, 8.1, 8.2 |
| marca | sessão `programacao-agentica-67` | identidade, `p3-marca` | `~/projetos/agent-harness-identidade-marca` | seção 5 |
| normas e livro | sessão `programacao-agentica-f4` | identidade, `p3-livro` | `~/projetos/agent-harness-identidade-livro` | seção 6 |
| harness | orquestrador, com subagentes | agent-harness, `p3-identidade` | `~/projetos/agent-harness-p3` | seções 8 e 9 |
| integração | orquestrador | identidade `p3` (depois `main`); agent-harness `p3-identidade` (depois `dev`) | `~/projetos/agent-harness-identidade`, `~/projetos/agent-harness-p3` | seções 10 a 12 |

Todas as frentes do repositório de identidade partem de `p3` (= `3d52529`, o `v0.1.0`). O orquestrador integra cada uma em `p3` com `git merge --no-ff` depois de revisar, e regenera o `dist/` depois de cada merge.

## Quem toca o quê

| Ramo | Pode editar |
|---|---|
| `p3-motor` | `geradores/lib/tokens.mjs`, `geradores/lib/formato.mjs`, `geradores/lib/cor.mjs`, `geradores/lib/saidas.mjs` (novo), `geradores/lib/gerar.mjs`, `geradores/gerar.mjs`, `geradores/binarios.json` (novo), `geradores/clientes.mjs` (novo), `geradores/amostra.mjs`, `tokens/**` exceto `tokens/primitivos/tipografia.json`, `clientes/**`, `exemplos/**`, `ferramentas/mudanca.mjs`, `ferramentas/conferir-cores.mjs` (novo), `ferramentas/instalar.mjs`, `.github/workflows/ci.yml`, `.gitattributes`, `teste/*` das suas peças e os testes que contam arquivos (`geradores.test.mjs`, `instalar.test.mjs`, `ci.test.mjs`), `docs/versoes.md`, `docs/trocar-a-identidade.md` (tokens e clientes); em `docs/decisoes.md`, só as decisões 13 a 19 |
| `p3-marca` | `marca/**` (novo), `geradores/marca.mjs` e `geradores/fontes.mjs` (novos, registrados em `saidas.mjs` com uma linha cada), `tokens/primitivos/tipografia.json`, `ferramentas/rasterizar.mjs`, `ferramentas/vendorizar-fontes.mjs`, `ferramentas/extrair-glifos.py` (novos), `geradores/binarios.json` (só as entradas dos seus arquivos), `dist/marca/`, `dist/fontes/`, `teste/marca.test.mjs`, `teste/fontes.test.mjs`, `docs/fontes.md`, `docs/marca.md` (novo), `docs/trocar-a-identidade.md` (marca e fontes); em `docs/decisoes.md`, as decisões 20 a 26 (uma delas substitui a 11); o texto da regra 6 do `AGENTS.md` vai no relatório |
| `p3-livro` | `docs/normas/**` (novo), `docs/interface.md` (novo), `livro/**` (novo), `geradores/livro.mjs` (novo), `teste/livro.test.mjs`, `teste/normas.test.mjs`, `.gitignore` (`livro/dist/`), `package.json` (só o script `livro`), `docs/trocar-a-identidade.md` (livro); em `docs/decisoes.md`, só as decisões 27 a 33 |
| `p3-identidade` (harness) | `nucleo/extensoes/identidade/**`, `nucleo/extensoes/metodo/skills/identidade/**`, `nucleo/extensoes/metodo/colecoes.json`, `nucleo/extensoes/metodo/skills/preparar-projeto/**`, `nucleo/extensoes/metodo/modelos/metodo.md`, `teste/identidade-*`, `README.md`, `AGENTS.md`, `docs/referencia/comandos.md` (seção nova `identidade`), `docs/guia/comecar.md`, `nucleo/versao.mjs`, `package.json` |

O `README.md` e o `AGENTS.md` do repositório de identidade são do orquestrador, na integração: cada frente manda no relatório o texto que quer neles. O `dist/` nunca é resolvido à mão num conflito: `npm run gerar`.

## Regras comuns a todos os executores

- Leia antes: o desenho inteiro, o `AGENTS.md` e os `docs/` do repositório de identidade, e o inventário do repositório de origem (`~/.config/agent-harness/estudo-identidade-origem.md`, seções da sua frente). Não abra o repositório de origem: o inventário basta, e é o que garante o anonimato.
- Node 22 ou mais novo, módulos ES, sem dependências de npm; testes primeiro (veja falhar antes de consertar); nenhum teste usa rede.
- Antes de cada commit, nesta ordem: `npm test` verde; `git add` dos arquivos; `node ~/.config/agent-harness/varre-identidade.mjs` com código 0 (código 2: pare e avise o orquestrador). No harness, `npm test` e `node ferramentas/varre-termos.mjs`.
- Textos em português, para aprendizes: cada peça legível por um concluinte de Ciência da Computação, com a dor que resolve escrita ao lado. Exemplos com nomes inventados (a loja, Ana Souza, Carla).
- Mensagens de erro dizem o motivo e o próximo passo.
- Plano e registro de execução em `~/projetos/agent-harness-p3/docs/superpowers/plans/2026-11-27-identidade-<frente>.md` e `…-<frente>-registro.md`. Escreva o arquivo, não faça commit nesse worktree: o orquestrador commita.
- Subagente nunca faz checkout de outro commit no worktree compartilhado.
- Sem push. Sem merge fora do seu ramo. Mensagens de commit terminam com a linha `Co-Authored-By` do seu agente.
- Ao terminar ou travar: mensagem ao orquestrador com o ramo, os commits, a saída do `npm test` e da varredura, as pendências e o texto proposto para o README e o `AGENTS.md`.

## Decisões da orquestração

| Data | Decisão | Evidência | Quem |
|---|---|---|---|
| 27/11 | Base: clone do `identidade-modelo` em `~/projetos/agent-harness-identidade`, com o e-mail dos commits e da tag trocado pelo endereço sem resposta do GitHub; o `identidade-modelo` fica intacto | os 15 commits usavam o e-mail pessoal do autor; o `agent-harness` público usa o sem resposta | orquestrador |
| 27/11 | Lista ampliada de termos proibidos (`termos-proibidos-identidade.txt`) e o varredor `varre-identidade.mjs`, os dois fora dos repositórios | a lista do harness não cobria o nome do cliente, as cores, as fontes nem os valores da paleta de origem; o `varre-termos.mjs` só varre o próprio repositório | orquestrador |
| 27/11 | Símbolo, logotipo, ícones, fontes, livro e contrato de cliente entram, contra a recomendação do inventário de deixá-los fora | ordem do autor: enriquecer com os modelos de peças e artefatos, com a marca Agent Harness | orquestrador |
| 27/11 | Direção de marca: Gabarito | prancha com três direções nos dois temas, de 16 a 128 px; as outras se leem como "UU" e como ♂ | orquestrador, com especialista |
| 27/11 | Monoespaçada: Source Code Pro | especialista: OFL, proporções próximas às da Open Sans, caracteres distintos | orquestrador, com especialista |
| 27/11 | Revisão do desenho por construtor independente antes da execução: 20 achados, todos resolvidos no próprio desenho (cada regra num lugar só) | relatório do revisor, com cálculos e `arquivo:linha` | orquestrador |
| 27/11 | Destaque do cliente: critério de objeto gráfico (3:1), texto sobre ele branco ou `cor.cinza.950` | o critério de texto 4,5:1 no tema escuro é impossível com qualquer cor (luminância ≥ 0,228 e ≤ 0,169); o destaque não pinta texto corrido | orquestrador |
| 27/11 | O grupo começa as próprias versões em `v0.1.0`, com as tags do modelo apagadas | `gh repo create --template` não copia tags; o instalador exige uma; o `trocar-a-identidade.md` já mandava apagar | orquestrador |
| 27/11 | Palavra do logotipo composta em Node a partir de um atlas de glifos commitado | trocar o nome da marca não pode exigir ferramenta de sistema | orquestrador |
| 27/11 | PNG desatualizado: o teste pula com diagnóstico; só a release recusa | `npm test` não pode depender de ferramenta de sistema; versão publicada não leva ícone velho | orquestrador |
| 27/11 | Livro fora do git, anexado à release | base64 das fontes daria achados falsos na varredura e ficaria no histórico | orquestrador |
| 27/11 | Cliente de exemplo em `exemplos/`, fora do `dist/` | o instalador copiaria um cliente inventado para toda aplicação | orquestrador |
| 27/11 | `acao.destrutiva.*` separado de `acao.destaque` | "um destaque por tela" contradizia "apagar" em toda linha | orquestrador |
| 27/11 | O `doctor` confere a trava em Node, sem rede e sem rodar código da origem; o `conferir` completo roda o instalador | o doctor roda sempre e para todos os colegas; código baixado só com o "sim" | orquestrador |
| 27/11 | A extensão roda o instalador da tag pedida, de um clone completo próprio com `fetch --tags --force` | o cache das coleções é raso e sem tags; tag movida precisa aparecer | orquestrador |
| 27/11 | Ordem: motor parte 1 (registro de saídas) integrado antes da marca; normas já; livro depois de motor e marca; harness em paralelo | colisões certas em `gerar.mjs`, nos testes "em dia" e na CI | orquestrador |
| 27/11 | Plano da frente normas e livro aprovado; `derivarCliente(cliente, temas)` fixado em `geradores/clientes.mjs` como a interface entre motor e livro; versão no livro pelo `git describe` | plano `2026-11-27-identidade-livro.md`, seção "Decisões que peço" | orquestrador |
| 27/11 | Plano da frente motor aprovado: registro `GERADORES`, `binarios.json` e `png.json` com `--estrito` só na release, release em zip, `derivarCliente(cliente, temas, primitivos)` | plano `2026-11-27-identidade-motor.md`; o texto escuro sobre o destaque é primitivo (`cor.cinza.950`) | orquestrador |
| 27/11 | Plano da frente marca aprovado: `marca/marca.json` (sigla e parâmetros do logotipo); ícone em grade 32 com o símbolo a 1,25×; fontes estáticas instanciadas das variáveis do `google/fonts` no commit `5026800`; kerning só por pares | plano `2026-11-27-identidade-marca.md`; canto mais distante a 12,37 do centro, dentro do círculo seguro de raio 12,8 | orquestrador |
| 27/11 | O nome da peça do cliente no cabeçalho passa a "selo do cliente"; a spec e os planos são varridos também com a lista ampliada antes de cada commit | a frente normas e livro achou na spec um termo da lista ampliada, que a varredura do harness não usa | orquestrador |
| 27/11 | Motor, parte 1 (`c0402cb`) integrado em `p3` (553fac0) antes da revisão independente, que corre em paralelo; consertos entram antes da publicação | destrava a marca sem esperar; `p3` não é publicado | orquestrador |
| 27/11 | Favicon com cantos de raio 1,5 (não 3); `sigla-negativo.svg` acrescentada | prancha da frente marca a 16, 32 e 48 px: com raio 3 o canto branco encosta no arredondamento; no escuro, a sigla em cor saía com o texto escuro sobre fundo escuro | orquestrador |
| 27/11 | Kerning vazio no atlas da Open Sans | a Open Sans variável do `google/fonts` não tem a feature `kern` no GPOS; o formato do atlas prevê os pares | orquestrador |
| 27/11 | Revisão da parte 1 do motor: um achado importante (`contexto.raiz` sem padrão e `gerarTudo` sem reexportação) consertado antes da marca se registrar; nove menores com a parte 2 | revisor independente reproduziu a parte 1 em pasta extraída (58/58) e apontou a quebra futura em `geradores.test.mjs:17` | orquestrador |
| 27/11 | `instalar`, `conferir` e `cores` agem no worktree de onde são chamados; o `doctor`, na raiz | numa frente, o agente confere e atualiza o próprio worktree, e a mudança chega à `dev` por merge; o primeiro desenho apontava para a raiz e conferiria a `dev` em vez do trabalho da frente | orquestrador |
| 27/11 | Contrato do `conferir-cores.mjs`: pasta e `--ignorar` relativos à cwd; pastas padrão ignoradas por nome em qualquer nível | a extensão do harness chama o conferidor antes de ele existir | orquestrador |
| 27/11 | Nome da marca de exemplo trocado para "Agent Harness" em `p3` (7c9b8f4); o ramo `p3-marca` é refeito para o histórico não ter um logotipo com o nome da instituição; teste novo amarra o logotipo ao `nome` | a frente marca achou o logotipo composto com o nome antigo do `identidade.config.json`; a varredura não pega texto contornado | orquestrador |
| 27/11 | O ladrilho dos ícones segue `simbolo.cor` do tema claro | o ícone acompanha a troca de cor da marca; hoje o valor é o mesmo | orquestrador, a pedido da frente marca |
| 27/11 | Revisão da parte 2 do motor: `identidade.d.mts` no lugar de `.d.ts`; o conferidor conta `#000`/`#333` em CSS e só posição de valor; `mudanca` vê conteúdo mudado (correção) | `tsc` ignora `.d.ts` ao lado de `.mjs` (TS7016); sondagem do conferidor; `docs/versoes.md` já dizia que `dist/` diferente é ao menos correção | orquestrador |
| 27/11 | Frente normas e livro integrada em `p3` (9cebe7d) depois de duas rodadas de revisão | 118/118; o livro em rascunho espera só as peças da marca | orquestrador |
| 27/11 | As sessões secundárias terminaram com a sessão do orquestrador; o trabalho restante segue com subagentes: consertos do motor no worktree dele (herdando a mudança não commitada do conferidor), revisão independente da marca, tarefa 5 do harness recomeçada | nada commitado se perdeu; a tarefa 5 não tinha deixado alteração | orquestrador |
| 27/11 | Revisão da marca: classes `ah-peca`/`ah-moldura` (crítico, contrato com o livro); o `favicon.ico` com origem registrada e conferida como os PNG; logotipo medido pela parte desenhada do símbolo, com margem igual nos quatro lados; sigla com linha de base fixa | revisor renderizou os quatro estados de 16 a 128 px nos dois temas e provou que um ICO velho passava o `--estrito` | orquestrador |
| 27/11 | Motor encerrado: consertos da segunda revisão aprovados (31 sondas do conferidor) e integrados em `p3` (29495e2); 131 testes | revisão restrita de 7bf6fea..69ad834 | orquestrador |
| 27/11 | Source Code Pro distribuída sem modificação (variável inteira, só convertida sem perda para WOFF2); atlas de glifos como obra derivada sob a OFL, sem o nome reservado | a licença reserva o nome "Source"; pelo OFL-FAQ 2.6–2.8, recorte e instância são modificação e não podem usar o nome; o repositório será público | orquestrador |
| 27/11 | Consertos da revisão da marca concluídos (classes, ICO conferido, logotipo medido pela tinta, sigla com linha de base, densidade do ImageMagick, interpretador Python) | 108/108 nos dois Node; `--conferir --estrito` 0; prancha de conferência olhada | orquestrador |
| 27/11 | A conversão da Source Code Pro para WOFF2 descarta o `DSIG` vazio (8 bytes, nenhuma assinatura) e marca o bit de conversão sem perda; as outras 21 tabelas ficam idênticas, provado por teste. Tratado como o caso que o OFL-FAQ 2.8 admite para conversão sem perda | todo codificador WOFF2 descarta o `DSIG`; o `glyf`/`loca` vão sem transformação | orquestrador; registrado como ponto para o autor conferir |
| 27/11 | Frente harness concluída (tarefas 1 a 5, cada uma revista; 1397 testes; `verifica.mjs` 0) | registro SDD do plano da frente harness | orquestrador |
| 27/11 | Marca (a6b2bd5), documentos de entrada (ef004e1) e livro (001b955) integrados em `p3`; 181 testes, `--estrito` 0, livro de 326 KB sem peça faltando, "menor" contra `v0.1.0` | conflitos do merge da marca resolvidos juntando as duas semânticas e regenerando `dist/` | orquestrador |
| 27/11 | Histórico do `p3-identidade` reescrito (filter-branch nos 19 commits, árvore final idêntica) para tirar um termo da lista ampliada que entrou num commit da spec e saiu no seguinte; cópia anterior guardada em bundle fora do repositório | a revisão final achou o termo no histórico com o varredor da lista ampliada; o ramo nunca foi enviado | orquestrador |
| 27/11 | O hash que amarra PNG e ICO ao SVG ignora o `<title>` | o nome da marca vai no título; trocar o nome deixava os ícones "desatualizados" e a primeira release do grupo recusada, sem nenhum pixel mudado | orquestrador |
| 27/11 | Publicação do repositório de identidade: a `v0.1.0` com o histórico dela e o projeto 3 num commit só de `v0.2.0`, cuja mensagem aponta para os planos e registros no harness; o histórico detalhado fica num bundle privado | a revisão final achou, em 14 commits intermediários, os WOFF2 da Source Code Pro recortados com o nome reservado e o atlas sem os avisos da licença; publicados, não teriam volta | orquestrador |
| 27/11 | Repositório de identidade publicado (público, modelo, `main` e `v0.1.0`); a primeira CI falhou no Windows (`os.devNull` como configuração do git) e no macOS (guarda de chamada direta sem resolver o link `/var` → `/private/var`); consertado com teste que reproduz o caso do macOS no Linux | log da CI do push; `teste/chamada-direta.test.mjs` | orquestrador |
| 27/11 | Ensaio com agente real (§12.4) parado: o classificador de permissões negou ler o token de acesso para o Claude Code isolado; não contornado, levado ao autor | projeto do ensaio pronto em `/tmp/ah-lab-p3` (harness e método instalados, `doctor` 0 falhas) | orquestrador |
| 27/11 | Segunda CI: Windows ainda falhava (o realpath em JavaScript não expande nomes curtos como `RUNNER~1`); consertado com `realpathSync.native` no repositório de identidade e na extensão do harness. CI verde nos três sistemas; tag `v0.2.0` publicada; release com `identidade-v0.2.0.zip` (386 KB) | runs da CI no GitHub | orquestrador |
| 27/11 | Ensaio com o Claude Code isolado (§12.4) feito depois da liberação do autor: caso sem `gh`, modelo publicado, repositório "Loja" com `v0.1.0`, instalado, `conferir` 0, `doctor` sem falha. Achados: teste do livro falhava com marca chamada "Loja" (consertado no modelo, CI verde) e a ordem de busca do README na `preparar-projeto` (consertada com a documentação) | saída do ensaio em `/tmp/ah-lab-p3/ensaio-saida.txt` | orquestrador |
| 27/11 | Pedido do autor: a tarefa de criar ou referenciar o repositório de identidade no fluxo sugerido e documentação explicativa para agentes (`docs/referencia/identidade-visual.md`, que chega a todo projeto) | commit 8cb177f; revisão independente em curso | autor; orquestrador |
| 27/11 | Nome da marca: "Baia Harness" (autor). "Baia": expressão gaúcha para o animal de pelo pardo, como o leão baio (puma); também o lugar onde os animais ficam, organização e controle. Mascote: a puma programadora Baia, que segura as rédeas dos agentes. Repositórios continuam `agent-harness` e `agent-harness-identidade`; sigla `[ah]` e comando `tools/ah` continuam | busca: nenhum software "Baia Harness" ou "Baia" na área; "Agent Harness" colidia com a marca HARNESS registrada da Harness Inc. e é termo técnico genérico; "Exocortex" tinha pedido pendente nas classes 41 e 42 | autor |
| 27/11 | Mascote: direção A (cabeça de frente nos cantos do Gabarito, nariz em losango) com o corpo da C para cenas; o autor preferiu a cara da primeira rodada à refinada; pelo na escala nova `baio` (âncora `#ad8146`) e o nariz com a cor do estado (verde em repouso, azul com o agente trabalhando) | prancha `~/.config/agent-harness/mascote-baia.png` | autor |
| 27/11 | Source Code Pro: o WOFF2 oficial publicado pela Adobe, sem conversão nossa | OFL-FAQ 2.2.1; a Adobe publica WOFF2 no próprio repositório; o arquivo é do dono do nome reservado | autor, com a recomendação do orquestrador |
| 27/11 | Altura do logotipo fixa pelo atlas (descendente mais baixo da fonte), para a troca de nome não virar versão maior | a troca para "Baia Harness" mudava a altura (o "g" de "Agent"), e o `mudanca.mjs` pedia v1.0.0 | orquestrador |
| 27/11 | Voz da Baia (extensão `baia`, ramo `p3-baia`) e abertura do `init` com a mascote e o letreiro em ASCII | pedidos do autor; desenho em `2026-11-27-baia-design.md` | autor; orquestrador |

## Como terminou (01/12/2026)

- **Repositório de identidade:** `github.com/elderbernardiifsul/agent-harness-identidade`, público e marcado como modelo, `main` em `c5fa046`, tags `v0.1.0`, `v0.2.0` e `v0.3.0`; CI verde em Linux, macOS e Windows; release `v0.3.0` com `identidade-v0.3.0.zip`. Marca Baia Harness, mascote Baia (puma do IFSul – Câmpus Passo Fundo), escala `baio`, Source Code Pro da Adobe sem conversão. O histórico de trabalho das frentes (antes do commit único da `v0.2.0`) fica num bundle privado, `~/.config/agent-harness/identidade-p3-historico.bundle`.
- **Harness 0.4.0:** `dev`, `stage` e `main` em `1bdb14c` no GitHub: extensão `identidade`, documentação para agentes (`docs/referencia/identidade-visual.md`), extensão `baia` (voz e abertura do `init`), marca Baia Harness no README, P6 e P7 do projeto 2 com o caso do `gh` sem `authorAssociation`. `verifica.mjs` com código 0 (1452 testes nos dois Node).
- **Ensaios:** Claude Code isolado criou e instalou a identidade de ponta a ponta (27/11). Pendentes, decididos pelo autor e esperando executor: Codex sem sandbox no laboratório, OpenCode com o DeepSeek Flash gratuito, e a fatia 5 (orquestração) com o Claude Code.
- **Incidentes, para quem estuda:** a sessão do orquestrador caiu uma vez e levou as sessões secundárias; o trabalho seguiu com subagentes, sem perda, porque cada passo estava commitado e registrado. Um termo da lista ampliada entrou na spec e foi tirado do histórico antes do primeiro push. Os commits intermediários da identidade tinham a fonte com o nome reservado: publicou-se um commit único. A primeira CI no Windows e no macOS achou três defeitos de caminho que o Linux não mostrava.
- **Fica com o autor:** a busca formal da marca no INPI e no USPTO, se for registrá-la; o executor dos três ensaios; a revisão do texto de `docs/agents/metodo.md` (pendência do projeto 2).
