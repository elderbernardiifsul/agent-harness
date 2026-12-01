# Projeto 3, frente motor: registro da execução

Plano: `docs/superpowers/plans/2026-11-27-identidade-motor.md`. Repositório de identidade, ramo `p3-motor`, worktree `~/projetos/agent-harness-identidade-motor`, a partir de `p3` (`3d52529`). Executado na própria sessão, tarefa por tarefa, com testes primeiro (cada teste novo visto falhando antes do conserto).

## Commits

| Tarefa | Commit | O quê |
|---|---|---|
| 1 | `6decb84` | registro de saídas (`geradores/lib/saidas.mjs`), `geradores/binarios.json`, `--conferir` recursivo, `--estrito` |
| 2 | `bffdde8` | release com o zip do `dist/` e do livro; testes do instalador e da CI pelo registro; `.gitattributes` |
| 3 | `c0402cb` | tokens da seção 4.1, o tipo `duration`, a amostra; decisões 13 a 15 (fim da parte 1, integrada em `p3`) |
| 4 | `4dc7e1b` | escalas: a mistura em `$extensions`, `misturar()`, `teste/escalas.test.mjs`; decisão 16 |
| 5 | `02056a9` | `dist/identidade.d.ts` e a sugestão de tom no contraste que falha |
| revisão da parte 1 (Important) | `6836d65` | a raiz do modelo é o padrão do contexto; `gerar.mjs` reexporta o registro (integrada em `p3`, merge 4e9b690) |
| 6 | `b22a736` | cliente: contrato, `derivarCliente`, `dist/clientes/`, exemplo em `exemplos/clientes/loja/`; decisão 17 |
| 7 | `f86dcda` | `ferramentas/conferir-cores.mjs`; decisão 18 |
| 8 | `06d5bbe` | `mudanca.mjs` com os arquivos de `dist/` e o `viewBox` da marca; decisão 19 e `docs/versoes.md` |
| revisão da parte 1 (menores) | `d42e967` | os nove menores |
| pedido do orquestrador | `7bf6fea` | `texto.principal` e `texto.link` sobre `agente.fundo` |

## Verificação final (27/11, no `7bf6fea`)

- `npm test`: 88 testes, 88 passaram, 0 falharam, no Node 26.13.1 e no 22.23.5.
- `npm run gerar` não muda nada; `node geradores/gerar.mjs --conferir`: em dia (5 gerados, 0 binários).
- `node ferramentas/mudanca.mjs`: "desde v0.1.0: menor", com `identidade.d.ts` como arquivo acrescentado; próxima versão `v0.2.0`.
- `node ~/.config/agent-harness/varre-identidade.mjs`: código 0, depois do `git add` de cada commit.

## Decisões de forma e contratos fixados com o orquestrador

- Registro: `GERADORES` com `gerar(id, contexto)`; `gerarTudo(id, contexto)` recusa caminho repetido (sem distinguir maiúsculas) e fora de `dist/`; `contexto.raiz` é, por padrão, a raiz do repositório onde `saidas.mjs` está.
- `binarios.json` e `dist/marca/png.json`: o conferidor confere que o binário existe, as dimensões do PNG (IHDR de 13 bytes, > 0) e o sha256 do SVG de origem; PNG desatualizado é aviso, e só `--estrito` (a release) o recusa. Caminho gerado que também está em `binarios.json` é conflito.
- Release: um zip com o `dist/` inteiro e o `livro.html`; com o script `livro`, o livro tem de existir.
- `derivarCliente(cliente, temas, primitivos)`, com o `primitivos` para o `cor.cinza.950`.
- `conferir-cores.mjs`: pasta e `--ignorar` resolvidos a partir do diretório atual; pastas padrão pelo nome; achados relativos à pasta da aplicação.
- Vocabulário: "selo do cliente no cabeçalho" (a palavra antiga está na lista de termos).

## Desvios do plano

- `conferirEscalas` e `sugestaoParaPar` moram em `geradores/lib/tokens.mjs`, e não num módulo novo: `escalas.mjs` não estava na lista de arquivos da frente.
- O teste de presença dos nomes da 4.1 ficou num arquivo novo, `teste/contrato.test.mjs`.
- O teste do cliente foi escrito antes da revisão da parte 1 chegar; para o commit do Important sair com o `npm test` verde, ele ficou fora da árvore durante aquele commit e voltou em seguida.
- Defeito meu, achado pelo próprio teste: a descrição de grupo que justifica a origem de um tom era herdada da raiz `cor` (que tem descrição), e qualquer tom passaria. Corrigido para valer só o grupo da família.

## Pendências

- Nenhuma da frente. O livro (frente f4) consome `derivarCliente` e o `exemplos/clientes/loja/`; a marca (frente 67) registra o gerador e os binários dela pelo contrato acima.

## Consertos da revisão da parte 2

Worktree `agent-harness-identidade-motor`, branch `p3-motor`. Assumido de uma sessão interrompida: o item 1 já estava em `56831ad`; o item 2 estava em andamento, sem commit, em `ferramentas/conferir-cores.mjs` e no teste dele.

Commits:

- `56831ad` tipos: `dist/identidade.d.mts` no lugar do `.d.ts` (herdado; conferido: nenhum `.d.ts` em `dist/`, no registro nem nos docs, fora do teste que garante a ausência e da decisão 13 que explica por quê; sem `tsc` na máquina, o teste opcional fica pulado).
- `97f7046` conferir-cores: hex em posição de valor, sem exceção de dígitos no CSS. Mantido o diff herdado (posição de valor em CSS, dígitos só em valor na marcação, `rgb(var(`/`hsl(var(` fora, `to=` como âncora, limites no topo). Acrescentado: `\b` antes de `href|to` (sem ele, `photo="#fff"` passava como âncora); `ignorada()` exportada, com `--ignorar` comparado sem distinguir maiúsculas no win32 (testado com caminhos do Windows no Linux). Decisão 18 reescrita.
- `6e964e8` mudanca: sha256 de cada arquivo de `dist/` (tag pelo `git show` em bytes, disco pelos bytes); conteúdo mudado com contrato igual é correção, em "arquivos alterados". `git ls-tree -z`; `viewBox` comparado com `Number`; SVG de marca que perde o `viewBox` é maior (também `logotipo*`/`sigla*`, porque perder o viewBox perde a altura). Teste ponta a ponta: cliente `loja` em `clientes/`, mudança de cor → correção; arquivo `marca/função.bin` sem falso "removido". `maxBuffer` de 256 MB no git da ferramenta. Decisão 19 e `versoes.md` atualizados.
- `5b06f62` clientes: nome do logotipo `^[a-z0-9-]+\.svg$`; `cliente.json` `null`, lista, número, texto ou booleano é erro de contrato; sem `cor.cinza.950`, `derivarCliente` para e diz que o texto escuro sobre o destaque precisa dele; o caso impossível mostra também a melhor tentativa (a de maior folga mínima, razão/mínimo). Razões com três casas arredondadas para baixo (`razaoEmTexto` em `geradores/lib/cor.mjs`), nas mensagens do cliente, no teste de contraste dos tokens e na sugestão `tente {…}`. `clientes/LEIA-ME.md`, decisão 17 e o exemplo de `trocar-a-identidade.md` (agora `3.449 < 4.5; … 4.849`) atualizados.
- `7c9ac08` escalas: o caso "sem origem" usa famílias de teste acrescentadas à cópia (não depende de a identidade declarar mistura); `conferirEscalas` exige que a base seja um tom da mesma família sem mistura. Decisão 16 atualizada.
- `e3dce30` instalar: chave de `arquivos` absoluta (posix, `C:`, UNC) ou com segmento `..` (com `/` ou `\`) torna a trava ilegível, no `--conferir` e no atualizar; com `--forcar` a trava é substituída sem apagar o que ela listava. Teste com um arquivo de fora cujo hash está na trava: continua lá. Decisão 8 ganhou o acréscimo.
- `3201ff8` docs: release em zip em `desenho.md`, `versoes.md` e `trocar-a-identidade.md`; `--ignorar <destino>` no conferidor quando a identidade é instalada fora de `identidade/`; `identidade.d.mts` na lista de `dist/` do `desenho.md`.

Verificação: `npm test` (Node 26.13.1) 100 testes, 99 passam, 1 pulado (o do `tsc`); Node 22.23.5, o mesmo. `node geradores/gerar.mjs --conferir`: em dia. `varre-identidade.mjs`: saída 0 antes de cada commit.

Pendências para o orquestrador:

- `README.md` (não mexido): linha 25 mostra `3.45 < 4.5`, que agora sai `3.449 < 4.5`; linha 42 ainda diz "release com o `dist/` anexado".
- `teste/escalas.test.mjs`, teste "as escalas do repositório batem…": ainda afirma `comMistura.length > 0` ("o exemplo declara as misturas"). Uma identidade que descreve todos os tons à mão, sem mistura, falha ali (conferido numa cópia). Fora do escopo pedido (linhas 42–50); decidir se fica.
- Conferidor de cores: um seletor com pseudo-classe numa linha sem `{` (`a:hover #cafe,` com o `{` na linha seguinte) parece declaração e é achado. Não declarado nos limites.
- Mudança de cor de cliente sai como correção, como o desenho pede; a ferramenta continua sugerindo menor quando a aparência muda de propósito.
