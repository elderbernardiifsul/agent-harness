# Revisão do texto do método (01/12/2026)

Revisão de `nucleo/extensoes/metodo/modelos/metodo.md` (no projeto, `docs/agents/metodo.md`), pedida pelo autor. Ramo `revisao-metodo`, a partir da `dev` em `4644804`.

## Problemas levantados

Contradições: "uma etapa, uma skill" contra a tabela (1); escopo "dentro de uma frente" contra a triagem e o mapa, que dispensam frente (2); identidade no checkout principal contra "frente antes do primeiro arquivo", sem dizer que é exceção (3); "desligadas até o aluno pedir" contra a sugestão do agente (4); "carregue só as skills da trilha" contra Spec e plano, que segue o Plano de partida (5); Spec e plano repetindo o `tools/ah open` e sem dizer onde fica a spec (6); `tools/ah board` usado para decidir antes de abrir as frentes (7); guia no GitHub (`main`) ou num `<cache>` indefinido (8); OpenCode sem a forma de chamar as skills do dev (9); `wayfinder` sem a marca de "só o dev chama" (10).

Estrutura: triagem depois da escolha da trilha (11); fronteira vaga entre triagem e investigação (12); "Atritos resolvidos" repetindo o `AGENTS.md` e misturando regras (13); tabela misturando trilha e etapa, coluna Harness quase vazia (14); "Por que" longe das etapas e sem o motivo das duas sessões (15).

Redação: público duplo e "humano"/"aluno" (16); parágrafos sobrecarregados (17); termos sem definição (18); estilo telegráfico e frase de efeito (19); detalhes menores (20).

## Decisões do autor

- 1: permitir várias skills por etapa; o `brainstorming` vem depois do `grilling` e parte das decisões.
- 2: corrigir.
- 4: o agente sugere; a extensão fica desligada até o dev aceitar.
- 10: o `wayfinder` deve ser acionado quando houver complexidade detectada; conferir se o `grilling` o chama. Conferido na 1.3.2 (`d1478fc`): o `grilling` não chama o `wayfinder`, e o `wayfinder` tem `disable-model-invocation: true` (só o dev chama). O `metodo.md` manda o agente parar e pedir a chamada.
- 16: todos viram dev.
- Os demais: corrigir.

## Leitura do autor (04/12/2026)

- `grilling` e `wayfinder` servem ao levantamento de requisitos; o `brainstorming`, à preparação da spec.
- Conferido na 1.3.2: o `grilling` não grava nada (termina quando o dev confirma o entendimento), o `wayfinder` grava as respostas nos tickets dele e o `to-tickets` divide spec, plano ou conversa em tickets de trabalho, sem guardar decisões. O "as decisões vão para o ticket" não dizia quem grava.
- Decisão: o agente registra as decisões do `grilling` num comentário no ticket da frente (novo item em "Ajustes do harness às skills"); o passo do `brainstorming` lista onde estão as decisões (ticket da frente, `wayfinder`, `docs/adr/`, `GLOSSARY.md`, `docs/research/`); a tabela e o guia avisam o dev de que as decisões ficam só na conversa até o registro, e que ele deve pedi-lo quando faltar.

## Escolhas desta sessão (aprovadas pelo autor em 04/12/2026)

- **Um documento só**, escrito para o agente; o motivo de cada etapa fica na coluna "Por que existe", para o dev.
- **"Silêncio = padrão" sai da etapa de decisões.** O `grilling` espera a resposta do dev a cada rodada; manter o padrão por silêncio contrariava a skill. A regra continua no ticket de decisões da skill `orquestrar`.
- **Guia copiado para o núcleo** (`DOCS_COPIADOS` em `nucleo/lib/copia.mjs`), em vez de um link para o GitHub: o projeto lê o guia da versão instalada.
- **Ramo base** no lugar do nome do ramo, para "dev" não ter dois sentidos no `metodo.md`.
- **OpenCode:** a forma de chamar uma skill com `disable-model-invocation` não foi conferida; o texto diz isso e manda o dev pedir a skill pelo nome.

## Respostas do autor às escolhas (04/12/2026)

- Um documento só, para o agente; "silêncio = padrão" fora da etapa de decisões; guia copiado para o núcleo; OpenCode como está, a conferir no próximo ensaio: aprovados.
- **Pessoa:** "desenvolvedor", e não "dev", que também é nome de ramo. Vale para o `metodo.md`, o guia, as skills do harness, `docs/referencia/identidade-visual.md` e a seção "Instalar num projeto" do README (antes "dev", "aluno" e "humano").
- **Ramo:** os textos dizem "ramo de integração" para o ramo onde as frentes entram (`git.base`; `<base>` nos comandos). Para o autor, "base" é a `main`, e o termo antigo confundia.
- **Nomes dos ramos: git-flow.** O padrão de `git.base` passa a `develop` e o prefixo das frentes a `feature/`; `main` fica. O `stage` fica, protegido, antes da `main` (o git-flow não o tem). `release/*` e `hotfix/*` não são criados agora. Este repositório continua com `dev`, `stage` e `main` até o autor decidir. A troca vai num ramo próprio a partir da `dev`, depois do merge deste ramo e do `adaptador-antigravity`, que tocam os mesmos testes e documentos.

## Feito

- `metodo.md` reescrito (150 linhas): triagem antes da trilha, "Complexidade detectada", sequências numeradas, tabela "Etapas, donos e motivos", "Ajustes do harness às skills", regra do "pronto" num lugar só.
- Testes: títulos e seções novos, "dev", OpenCode, `wayfinder`, ordem `grilling` → `brainstorming`, motivo na tabela, guia local, exceção da identidade (`teste/metodo-principios.test.mjs`, `teste/identidade-docs.test.mjs`); guia na cópia (`teste/copia.test.mjs`, `teste/apoio/repo.mjs`).
- Guia (`docs/guia/comecar.md`): ordem `grilling` → `brainstorming` e o pedido do `wayfinder` no meio da trilha.
- Referência (`docs/referencia/comandos.md`, `atualizar`): o conjunto copiado inclui `docs/guia/`.
- Desenho (`docs/superpowers/specs/2026-11-26-metodo-design.md`, seção 7): "Revisão do texto pelo autor".

## Pendências

- **Nomes do git-flow** (ramo próprio, acima): o padrão de `git.base` e do prefixo em `nucleo/lib/config.mjs` e `modelos/config.json`, os testes, `modelos/sessoes-paralelas.md`, o README e `docs/referencia/comandos.md`, inclusive as mensagens do harness que dizem "ramo base dev", que passam a "ramo de integração". Ficaram fora deste ramo porque mudam código e a saída dos comandos.
- **"Aluno" fora dos textos do projeto:** o restante do README, `docs/estudo/`, `docs/aula/` e os nomes de testes falam do aluno no contexto da aula; não foram trocados.

- **OpenCode e as skills do dev:** ensaiar como o dev chama `triage`, `to-tickets` e `wayfinder` no OpenCode e trocar a frase do `metodo.md` e do guia.
