# Nomes de ramo no padrão git-flow — desenho

Data: 07/12/2026. Situação: decidido pelo autor em 04/12/2026; escolhas de execução marcadas como "escolha do agente".

## Intenção

O projeto que recebe o harness passa a usar, por padrão, os nomes do git-flow: o ramo de integração é `develop` e o ramo de cada frente leva o prefixo `feature/`. São os nomes que o desenvolvedor encontra em material de estudo e em outros projetos; `dev` e `feat/` eram nomes próprios do projeto de origem.

O texto que o projeto recebe chama `git.base` de "ramo de integração" (termo decidido pelo autor em 04/12/2026; para ele, "base" é a `main`) e a pessoa de "desenvolvedor".

## Decisões do autor (04/12/2026)

- `git.base` padrão: `develop`.
- `git.prefixo` padrão: `feature/`.
- `main` continua a produção; `stage` continua protegido antes da `main` (`git.protegidos` = `["stage", "main"]`).
- Sem `release/*` nem `hotfix/*` por ora.
- Este repositório continua com `dev`, `stage` e `main`: a mudança vale para os projetos que recebem o harness.
- Mensagens do harness: "ramo base" passa a "ramo de integração".

## Fora do escopo

- Ramos `release/*` e `hotfix/*`, e qualquer trava nova para eles.
- Migração de projetos já instalados: o `.harness/config.json` deles traz `git` por extenso (`modelos/config.json`), e os valores gravados continuam valendo. Nada é renomeado no repositório do desenvolvedor.
- Material histórico (`docs/aula/`, `docs/video/`, `docs/estudo/historico-das-fatias.md`, ensaios e registros em `docs/superpowers/`): registra o que aconteceu com os nomes da época.

## Mudanças

1. **Padrão.** `PADROES.git` em `nucleo/lib/config.mjs` e `modelos/config.json`: `base: 'develop'`, `prefixo: 'feature/'`.
2. **Recaídas fixas.** As extensões que caem em `'dev'` quando falta a configuração (`metodo/sincronizar.mjs`, `migracao/extensao.mjs`, `orquestracao/extensao.mjs`, `identidade/instalar.mjs`) passam a cair em `PADROES.git.base`, para não haver um segundo lugar com o padrão.
3. **Mensagens.** "ramo base" vira "ramo de integração" nas recusas, nos avisos e no item do `doctor` ("Harness no ramo de integração"), e na validação da configuração ("o ramo de integração não pode estar entre os protegidos").
4. **Projeto de teste das extensões** (`nucleo/lib/extensoes-teste.mjs`): cria `develop` e `stage`, como o `init`.
5. **Texto instalado.** `modelos/sessoes-paralelas.md` deixa de citar `dev` e `feat/` como fixos. Escolha do agente: o texto fala do "ramo de integração (`git.base` no `.harness/config.json`, `develop` por padrão)" e usa `<base>` nos comandos, como o `metodo.md` já faz, em vez de o `init` preencher o texto com os valores da configuração. Motivo: o arquivo é copiado tal como está e o `doctor` o compara com o modelo; um modelo preenchido exigiria outro caminho de comparação para um ganho pequeno. A frente é citada como `feature/<nome>` com o prefixo padrão.
6. **Documentação.** `README.md` (instalação), `docs/referencia/comandos.md`, `docs/guia/`, `docs/agentes/`, `docs/extensoes/`, `docs/referencia/identidade-visual.md` e a skill `preparar-projeto`: `develop` e `feature/` nos exemplos, "ramo de integração" no lugar de "ramo base", "desenvolvedor" no lugar de "aluno" nos textos que o projeto recebe.
7. **Testes.** O apoio (`teste/apoio/repo.mjs`) cria `main`, `develop` e `stage`, e os testes passam a esperar `develop` e `feature/`. Um teste novo confirma que uma configuração com `git.base` = `dev` e `git.prefixo` = `feat/` continua valendo (projetos já instalados).

## Abordagens consideradas

- **Trocar o padrão e manter tudo lendo `git.base` (escolhida).** O núcleo já lê o ramo da configuração; a troca é de padrão, textos e testes.
- **Detectar no `init` um repositório que já tem `dev` e adotá-lo.** Escolha do agente: fica de fora. Um projeto existente que queira `dev` muda `git.base` antes do `init`; detectar exigiria regra nova (e se houver `dev` e `develop`?) sem pedido do autor. Registrado como pendência no plano.
- **Preencher `sessoes-paralelas.md` com os valores da configuração.** Descartada pelo motivo do item 5.
