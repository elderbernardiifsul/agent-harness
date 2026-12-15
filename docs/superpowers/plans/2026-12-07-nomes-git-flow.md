# Nomes de ramo no padrão git-flow — plano e registro

Desenho: `docs/superpowers/specs/2026-12-07-nomes-git-flow-design.md`. Ramo: `nomes-git-flow`, a partir da `dev` (`66000d3`).

## Tarefas

1. **Testes primeiro.** Trocar, em `teste/`, `dev` por `develop` (ramo) e `feat/` por `feature/` (prefixo), e "ramo base" por "ramo de integração" nas mensagens esperadas. Acrescentar em `teste/config.test.mjs` o padrão novo e a configuração antiga (`dev`, `feat/`) respeitada. Rodar a suíte e ver falhar.
2. **Código.** `PADROES.git`, `modelos/config.json`, recaídas das extensões em `PADROES.git.base`, mensagens "ramo de integração", `nucleo/lib/extensoes-teste.mjs`. Suíte verde.
3. **Textos instalados.** `modelos/sessoes-paralelas.md` e a skill `preparar-projeto`.
4. **Documentação.** README (instalação), `docs/referencia/comandos.md`, `docs/guia/`, `docs/agentes/`, `docs/extensoes/`, `docs/referencia/identidade-visual.md`; "aluno" → "desenvolvedor" nos textos que o projeto recebe.
5. **Revisão independente** por subagente e consertos.
6. **Verificação** (`ferramentas/verifica.mjs` nos dois Node) e merge local na `dev`.

## Escolhas do agente

- `sessoes-paralelas.md` usa "ramo de integração" e `<base>` em vez de valores preenchidos pelo `init` (motivo no desenho, item 5).
- Sem detecção de `dev` existente no `init` (desenho, "Abordagens").

## Registro

- 07/12/2026. Testes trocados primeiro (`dev` → `develop`, `feat/` → `feature/`, "ramo base" → "ramo de integração", por substituição em massa em `teste/`) e o teste novo de compatibilidade em `teste/config.test.mjs`: 402 de 1526 falharam com o código antigo. Uma asserção negativa saiu invertida pela substituição (`metodo-principios.test.mjs`, proibia "ramo de integração") e foi desfeita. Código trocado: 1525 passam.
- Textos instalados e documentação trocados; "aluno" → "desenvolvedor" também nos comentários do núcleo (o projeto recebe o código). Commit `3542599`.
- Revisão independente (subagente, sem alterar arquivos): 3 achados importantes e 4 menores, todos tratados: `sessoes-paralelas.md` tinha ficado com `develop` por extenso, contra o desenho (agora usa `<base>` e `<prefixo>`, com teste); `origin/dev` restante em `comandos.md`; falta do parágrafo dos nomes dos ramos e da compatibilidade em `comandos.md` (seção `init`); nome e comentário do teste de termos trocados por engano; `modelos/sessoes-paralelas.md` e `modelos/agents-trecho.md` entraram na lista dos textos sem "aluno"; comentário truncado em `extensoes-teste.mjs`.

## Pendências registradas

- Repositório que já tem `dev` e recebe o harness pela primeira vez ganha `develop` ao lado (documentado em `comandos.md`, seção `init`). Detectar e adotar a `dev` fica para decisão do autor. Resolvida em 15/12/2026: na primeira instalação, sem `develop`, o `init` adota a `dev` (desenho [`2026-12-15-beta-design.md`](../specs/2026-12-15-beta-design.md), seção 5).
- Configuração escrita à mão sem `git.base` passa a cair em `develop`. Todas as versões de `modelos/config.json` gravaram `git` por extenso, então o risco é de configuração editada à mão.
- `docs/estudo/README.md` (passo da demonstração com `git push origin dev:main`) e as capturas de `docs/video/` continuam com `dev`: registram a demonstração gravada.
