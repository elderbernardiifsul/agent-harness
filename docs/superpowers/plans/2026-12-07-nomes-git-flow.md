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

(preenchido durante a execução)
