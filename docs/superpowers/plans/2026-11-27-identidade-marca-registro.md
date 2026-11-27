# Projeto 3, frente marca: registro de execução

Execução do plano `2026-11-27-identidade-marca.md` no ramo `p3-marca` do repositório de identidade (worktree `~/projetos/agent-harness-identidade-marca`), em 27/11/2026. Quem executou: uma sessão secundária do Claude Code (Opus 5.5), na própria conversa (`executing-plans`), com um revisor novo (subagente) sobre o ramo inteiro no fim.

## Decisões do orquestrador (27/11)

| # | Decisão |
|---|---|
| M1 | `marca/marca.json` com `sigla` e os parâmetros do logotipo; o nome vem do `identidade.config.json` |
| M2 | Ícones na grade 32 (`rx 7`, símbolo em `translate(6 6) scale(1.25)`; zona segura: 12,37 < 12,8). Favicon na grade 16, com `rx 1.5` no lugar do `rx 3` aprovado antes. Com `rx 3`, o canto branco encostava no arredondamento a 32 e 48 px (comparação feita em imagem) |
| M3 | `icone-mono` com o símbolo vazado por máscara; o `icone-180` sai do maskable |
| M4 | Instâncias estáticas com `fontTools.varLib.instancer`, commit `5026800714d07231937d92eb4cceabf06e05d74e` |
| M5 | Kerning do GPOS, sem modelagem |
| M6 | Nada em `dist/` antes do registro de saídas do motor |
| Acréscimo | `sigla-negativo.svg` (22 arquivos em `dist/marca/`) |
| Decisão 24 | O ladrilho dos ícones segue `simbolo.cor`, e não o primitivo `cor.verde.700` |
| Ramo refeito | Ver "O nome da marca" abaixo |

## Commits (ramo `p3-marca`, sobre `p3` em 7c9b8f4)

| Commit | Conteúdo |
|---|---|
| 1a49b2a | Task 1: lista das fontes, `fontes.css` e vendorização; a mono passa a começar pela Source Code Pro |
| b1d652d | Task 2: atlas de glifos |
| 121a5b6 | Task 3: símbolo, sigla, logotipo e ícones compostos em Node |
| 7509284 | Task 4: rasterizar PNG e montar o ICO em Node |
| 46e0c3a | Favicon com `rx 1.5` e sigla negativa |
| 9c6602f | Task 5: marca e fontes no registro de saídas, PNG e ICO; testes do nome |
| f2ef1d2 | Task 6: documentos e decisões 20 a 26 |
| 212c398 | Documentos: data fixa do fontTools e os testes do nome |

## Achados e desvios

- **Kerning vazio.** A Open Sans variável do google/fonts (commit fixado) não tem a feature `kern` no GPOS: tem só `mark` e `mkmk`, e não há tabela `kern`. A Source Code Pro é monoespaçada. O atlas sai sem pares nas duas fontes. A leitura do GPOS do extrator (PairPos formatos 1 e 2, extensão) foi conferida à parte, na Noto Sans do sistema: `AV −40`, `TA −70`. O teste do atlas não supõe kerning. Registrado na decisão 21.
- **O nome da marca.**
  - O que aconteceu: o `identidade.config.json` ainda tinha o nome do modelo (o da instituição do manual), e o primeiro commit da Task 5 (`2c8c1a2`, só local) gravou o logotipo com a palavra dela ao lado do símbolo, e os títulos dos SVG com o mesmo nome. É o que a seção 5 proíbe. A varredura não pegava: a palavra está em contorno, e o título não está nas listas.
  - O conserto: o orquestrador trocou o nome em `p3` (7c9b8f4). O ramo foi refeito a partir do `p3` novo, com cherry-pick das Tasks 1 a 4 e a Task 5 refeita. A ponta antiga ficou em `p3-marca-descartado`.
  - A conferência: `git log -p p3-marca -- dist/marca` não tem o nome da instituição em nenhuma linha de conteúdo; a única ocorrência é o e-mail sem resposta do autor nos cabeçalhos.
  - Dois testes novos prendem o nome: o logotipo e o título de cada SVG seguem o `identidade.config.json`, e o nome nunca é o da instituição. Os dois falharam contra o `dist/` antigo antes da regeneração.
- **WOFF2 com bytes diferentes a cada rodada.** O fontTools grava a data da rodada na tabela `head`. A ferramenta passa `SOURCE_DATE_EPOCH` na data do commit das fontes. Duas rodadas dão os mesmos bytes, e o atlas extraído de `dist/fontes/` é igual ao commitado (o teste roda o extrator quando há python3 com o fontTools).
- **Licença com CRLF.** A da Source Code Pro vem do google/fonts com CRLF; a ferramenta grava as duas licenças com LF.
- **Uma função de teste com nome que casava com um termo proibido** (o nome dela continha, sem diferenciar maiúsculas, um termo da lista). A varredura pegou depois do `git add`, e a função foi renomeada.
- **`ferramentas/__pycache__/`.** Ficou da conferência do kerning feita com o importador do Python e foi apagado antes de cada commit. Não há `.gitignore` para ele no repositório (o `.gitignore` não é desta frente).
- **O ICO no `png.json`.** O conferidor do motor só checa se está velho o que tem `png` no `binarios.json`, e o ICO entra lá só com a `ferramenta`. O teste desta frente confere o `png.json` inteiro, com o ICO.

## Conferência

- `npm test`: 98 testes, 98 passaram, 0 pulados (no ramo, depois do último commit).
- `node geradores/gerar.mjs --conferir`: em dia (28 gerados, 14 binários).
- `node ~/.config/agent-harness/varre-identidade.mjs`: código 0 em cada commit, rodado depois do `git add`.
- Rasterizador conferido com os três caminhos (rsvg-convert 2.63, ImageMagick 7.1 e Chromium 155): lados certos e canto transparente nos três.
- Prancha de conferência, fora do repositório: os quatro estados do símbolo de 16 a 128 px, o logotipo, a sigla e os ícones nos dois temas, com as versões mono inline e com `color` em cada tema. Arquivo `conferencia-marca.png` na pasta de rascunho da sessão executora (caminho no relato ao orquestrador).

## Revisão final

(a acrescentar quando o revisor terminar)

## Limitações

- Não ensaiado no Windows nem no macOS: as ferramentas procuram `python3`, `python.exe` e `py.exe` no PATH, mas só o Linux foi exercitado.
- A comparação com marcas registradas (INPI, USPTO) e com o logotipo de uma empresa chamada Harness segue pendente com o autor (seção 5.4).

## Consertos da revisão (27/11)

Feitos por uma sessão que retomou a frente depois do fim da sessão executora, no mesmo worktree e ramo. Cada item com o teste escrito antes e visto falhar.

| Item | Commit | O que mudou |
|---|---|---|
| 1. Contrato com o livro (crítico) | `93ca9b2` | `PARTES_DO_ESTADO` passa a ter a classe de cada parte: a peça (quadrado ou losango) com `class="ah-peca"`, os cantos ou a moldura da trava com `class="ah-moldura"`. Vale nos 12 `simbolo*.svg` e no símbolo dos 3 `logotipo*.svg`. O teste confere parte a parte, em cada estado e variante. Ícones e favicon seguem sem classe. Documentado em `docs/marca.md`. |
| 2. ICO desatualizado passava no `--estrito` | `3a48a92` | `binarios.json`: o `favicon.ico` ganha `"origem": "marca/favicon.svg"`. `lerBinarios` valida o campo. `conferirDist` confere o sha256 de todo binário com `png.origem` ou `origem`; no ICO, lê do diretório as camadas 16, 32 e 48 (`LADOS_DO_ICO`; um teste confere que é igual a `ICO.lados` do rasterizador). Mensagem "ICO desatualizado (marca/favicon.svg mudou)". O `png.json` já trazia a entrada do ICO; o `rasterizar.mjs` foi rodado de novo e deu os mesmos bytes. |
| 3. Logotipo medido na tinta | `ca1993f` | A tinta do símbolo (14/16 da caixa) mede 1,25 maiúscula e fica centrada nas maiúsculas; o espaço entre as tintas é meia tinta; a margem do `viewBox` é uma unidade da grade (1/14 da tinta) nos quatro lados. O teste mede as razões no `viewBox` e no `transform`. Regra em `docs/marca.md` e na decisão 24 (título ampliado). |
| 5. Sigla com linha de base fixa | `ca1993f` | A linha de base põe a altura das maiúsculas centrada em 8. Teste com "ag" e "ah": a mesma linha de base. Na sigla real, as letras sobem 0,19 unidade. |
| 4. Densidade do ImageMagick | `58cc53c` | `-density ceil(96 · lado / largura do viewBox)`; `larguraDoViewBox` exportada e testada. Rodado com só o `magick` no PATH: o favicon de 16 px sai igual ao do rsvg-convert (AE 0,007). |
| 6. Python achado | `83ae6f2` | `interpretador()` procura `python3`, `python` e `py`, nessa ordem; `comandos()` e a conferência dos módulos usam o achado. Teste com um `python` falso no PATH. |
| 7. Licença da Source Code Pro | `4179c56` | `docs/fontes.md` deixa de dizer que a OFL aceita o subconjunto com o nome. Agora cita o OFL-FAQ 1.1-update8, itens 2.6 e 2.7 (subconjunto para a web é modificação e normalmente não autoriza o nome reservado, salvo quando a fonte mantém tudo o que a original faz, ou com acordo), e marca o ponto como pendente com o autor. |
| 8. Testes | `a123251` (e `ca1993f`) | `CAMINHO` exige espaço entre números (`M10-20` recusado). A pasta temporária do teste do atlas é apagada. "Agent Harness" com o atlas real cabe no `viewBox`, pontos de controle incluídos (em `ca1993f`). |

Conferência: `npm test` com 108 testes, todos passando e nenhum pulado, no Node 26.13 e no Node 22.23. `gerar --conferir --estrito` sai com 0. O `varre-identidade` sai com 0 antes de cada commit. No item 7, a primeira redação usava um termo da lista proibida, trocado antes do commit. Prancha `conferencia-final.png` (os quatro estados a 16, 32 e 128 px nos dois temas, ampliados em pixel; o logotipo e a sigla no claro e no negativo; ícone, maskable com o círculo de 80 %, mono e favicon a 16 e 32 px) na pasta de rascunho desta sessão, `render/`.

Pendências abertas por estes consertos:

- **Licença (para o autor decidir):** pelo OFL-FAQ 2.6, os WOFF2 da Source Code Pro, que são instância estática mais subconjunto, são versão modificada. Manter o nome "Source Code Pro" contraria o nome reservado "Source", salvo acordo. As saídas possíveis são renomear a família no subconjunto (tabela `name` e `fontes.css`), distribuir a fonte inteira sem alteração ou obter acordo com a Adobe. O código ficou como estava.
- A especificação (seção 5.4) ainda diz "espaço de meio símbolo", sem dizer que a medida é na tinta. `docs/marca.md` agora diz que é.
