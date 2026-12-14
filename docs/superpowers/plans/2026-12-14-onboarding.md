# Onboarding de desenvolvedor novo no método (#2): plano de implementação

> **Para quem executa:** use `superpowers:subagent-driven-development` (ou `superpowers:executing-plans`) e siga tarefa por tarefa. Os passos usam caixas (`- [ ]`).

**Objetivo:** o projeto que recebe o harness ganha a skill `onboarding` (gerar o pacote e acompanhar a entrada) e dois avisos no `tools/ah doctor` (pacote de onboarding e caminhos da arquitetura).

**Arquitetura:** a skill é texto, na pasta de skills da extensão `metodo`, sempre instalada. As conferências ficam num módulo novo da mesma extensão, `caminhos.mjs`, sem estado, e entram no `doctor` como dois itens de aviso. O `metodo.md` ganha duas linhas.

**Tecnologia:** Node 22 ou mais novo, módulos ES, sem dependências; executor de testes do Node.

**Desenho:** `docs/superpowers/specs/2026-12-14-onboarding-design.md`. Quem executa lê o desenho inteiro antes da tarefa.

## Regras de todas as tarefas

- Teste primeiro: veja o teste falhar antes do código ou do texto.
- Antes de cada commit: `npm test` verde e `node ferramentas/varre-termos.mjs` com código 0. Sem a lista de termos (código 2), pare e avise.
- Com outra suíte rodando ao mesmo tempo, testes de relógio falham à toa: rode de novo antes de concluir que quebrou.
- Textos em português, pelas regras de `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`: "desenvolvedor" para a pessoa, "ramo de integração" para `git.base`, imperativo em procedimento, sem "você", frase de até 25 palavras, objeto não é sujeito de verbo de ação humana.
- Em skill e no `metodo.md`, código inline de uma palavra só, em minúsculas, é lido como nome de skill. Comando vai inteiro (`tools/ah doctor`).
- Exemplos com nomes inventados (a loja, Ana Souza, Carla). Nenhum nome de projeto real.
- Recusa e aviso dizem o motivo e o que fazer.
- Commits no ramo `onboarding`, sem push. Mensagem em português, terminada por `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (ou o modelo que executou).
- O `metodo.md` não passa de 160 linhas.

## Pontos de atenção da revisão

Casos que o desenho implica e que precisam de teste na tarefa dona do código:

1. Link com âncora (`pagina.md#secao`), com `%20`, com esquema (`https:`, `mailto:`) ou só âncora (`#topo`): só o caminho relativo é conferido. Tarefa 1.
2. Código inline que parece caminho e não é: `origin/develop`, `feature/pix`, `tools/ah open <nome>`, `POST /pedidos`. Nenhum vira achado. Código dentro de bloco cercado (com crases ou com tis) fica fora. Tarefa 1.
3. `docs/onboarding` que é arquivo, link simbólico quebrado ou pasta com página ilegível: o `doctor` não quebra; o item sai com aviso que diz o caminho. Tarefa 1.
4. Link ou caminho que sai da raiz do repositório (`../../fora.md`): achado de link quebrado, sem ler fora da raiz. Tarefa 1.
5. `onboarding.proibidos` malformado (não é lista, item que não é texto, texto vazio): o `validarConfig` recusa e diz o formato. Tarefa 1.
6. Dois arquivos com o mesmo prefixo (`03-a.md` e `03-b.md`) e arquivo com CRLF: achado de passo repetido; número de linha certo com CRLF. Tarefa 1.

---

### Tarefa 1: conferências de caminhos no `doctor`

**Arquivos:**
- Criar: `nucleo/extensoes/metodo/caminhos.mjs`
- Criar: `teste/metodo-caminhos.test.mjs`
- Mudar: `nucleo/extensoes/metodo/doctor.mjs` (dois itens no fim de `verificacoes`)
- Mudar: `nucleo/extensoes/metodo/extensao.mjs` (`validarConfig` aceita `onboarding`)
- Mudar: `docs/referencia/comandos.md` (seção "metodo": configuração e tabela "Conferências do `doctor`")

**Interfaces (o que a tarefa entrega):**

```js
// caminhos.mjs. Achado: { arquivo, linha, motivo }, com `arquivo` relativo à raiz, em barras normais.
export function achadosDoTexto(raiz, arquivoRel, { secao = null, proibidos = [] } = {}) // → Achado[]
export function conferirPacote(raiz, { proibidos = [] } = {})   // → null (sem docs/onboarding/) | Achado[]
export function conferirArquitetura(raiz)                        // → null (sem docs/arquitetura/README.md) | Achado[]
```

Motivos, com o texto exato:

| Situação | `motivo` |
|---|---|
| link relativo sem alvo | `link quebrado: <alvo como está no texto>` |
| caminho em código inline sem alvo | `caminho citado não existe: <caminho>` |
| caminho proibido na linha | `caminho proibido: <caminho>` |
| falta o índice | `falta o índice docs/onboarding/README.md` (linha 1, arquivo `docs/onboarding/README.md`) |
| falta a página de um prefixo | `passo ausente: <NN>-` |
| dois arquivos com o mesmo prefixo | `passo repetido: <NN>-` |
| índice sem os sete links em ordem | `o índice não liga os passos em ordem, de 00 a 06` |
| `README.md` da raiz sem a citação | `o README.md da raiz não cita docs/onboarding/` |
| página que não se lê | `não consegui ler a página (<código do erro>)` |
| `secao` pedida e ausente | nenhum achado (a seção é opcional) |

`conferirPacote` cobre os sete itens da seção 7.1 do desenho: além das páginas `.md` da pasta, lê o `README.md` da raiz (só a citação de `docs/onboarding/`) e a seção `## Princípios` do `AGENTS.md` (só os links relativos, quando a seção existe).

Regras de `achadosDoTexto`: as do desenho, seções 7.1 (itens 3, 4 e 7) e 7.3. Com `secao` (por exemplo `## Princípios`), só as linhas da seção até o próximo título de mesmo nível contam.

Itens do `doctor` (nome, estado, detalhe, conserto):

| Item | `ok` | Aviso: detalhe | Conserto |
|---|---|---|---|
| `Pacote de onboarding` | `conferirPacote` devolve `null` ou lista vazia | `<n> achado(s): <arquivo>:<linha>: <motivo>; …` com os cinco primeiros e ` e mais <k>` | `corrija a página no mesmo PR e rode tools/ah doctor de novo (skill onboarding)` |
| `Caminhos da arquitetura` | `conferirArquitetura` devolve `null` ou lista vazia | mesmo formato | `atualize docs/arquitetura/ com a skill arquitetura e rode tools/ah doctor de novo` |

Configuração: `extensoes.metodo.onboarding.proibidos`, lista opcional de textos não vazios. O `validarConfig` recusa outro campo dentro de `onboarding` e lista malformada, com a mensagem `onboarding.proibidos deve ser uma lista de caminhos (textos não vazios)`.

- [ ] **Passo 1: teste que falha.** Em `teste/metodo-caminhos.test.mjs`, testes de unidade de `caminhos.mjs` sobre pasta temporária (`fs.mkdtempSync`), um por linha da tabela de motivos e um por ponto de atenção de 1 a 4 e 6. Um pacote completo e correto devolve lista vazia. Teste do `doctor` com o `cenario` de `teste/metodo-doctor.test.mjs` como modelo (copie a função de apoio ou extraia-a para `teste/apoio/`): sem a pasta, `ok`; com link quebrado, `aviso` com `docs/onboarding/03-maquina.md:<linha>: link quebrado: sumiu.md`; com sete achados, detalhe terminado em ` e mais 2`; arquitetura com caminho ausente, `aviso`. Teste do `validarConfig` para o ponto de atenção 5.
- [ ] **Passo 2: rodar e ver falhar.** `node --test teste/metodo-caminhos.test.mjs` → falha por módulo ausente.
- [ ] **Passo 3: implementar** `caminhos.mjs`, os dois itens em `doctor.mjs` e a validação em `extensao.mjs`. Código curto e comentado em português, no estilo de `doctor.mjs`.
- [ ] **Passo 4: rodar e ver passar.** `node --test teste/metodo-caminhos.test.mjs teste/metodo-doctor.test.mjs` → tudo passa.
- [ ] **Passo 5: referência.** Em `docs/referencia/comandos.md`, seção "metodo": a chave `onboarding.proibidos` na configuração; duas linhas na tabela "Conferências do `doctor`", com o que cada item confere, a regra do caminho em código inline e o limite conhecido (pasta de topo removida não é acusada). Confira com `git grep -n "só vale agentes"` se a mensagem do `validarConfig` é citada em outro lugar.
- [ ] **Passo 6: commit.** `npm test`, `node ferramentas/varre-termos.mjs`, e `git commit -m "feat(metodo): avisos do doctor para o pacote de onboarding e os caminhos da arquitetura (#2)"`.

### Tarefa 2: skill `onboarding`

**Arquivos:**
- Criar: `nucleo/extensoes/metodo/skills/onboarding/SKILL.md`, `.../onboarding/referencia/pesquisa.md`, `.../onboarding/referencia/pacote.md`
- Criar: `teste/metodo-onboarding.test.mjs`
- Mudar: `nucleo/extensoes/metodo/colecoes.json` (`"onboarding": "onboarding"` na coleção `agent-harness`, sem entrada em `extensoes`)
- Mudar: `teste/metodo-origem.test.mjs` (lista das skills do harness; `onboarding` sempre instalada)
- Mudar: `README.md` (onze skills do harness, com a `onboarding` na lista) e todo outro texto que conte ou liste as skills do harness (`git grep -n "dez skills"`, `git grep -n "wiki-conferir" -- docs README.md`)

**Interfaces:** usa os nomes dos itens do `doctor` da tarefa 1 (`Pacote de onboarding`). Entrega os nomes de arquivo do pacote, usados pela tarefa 3 e pelo ensaio: `README.md`, `00-boas-vindas.md`, `01-principios.md`, `02-mapa-do-sistema.md`, `03-maquina.md`, `04-metodologia.md`, `05-trilha-de-leitura.md`, `06-primeiro-pr.md`, `acessos.md`, `cofre.md`.

Conteúdo: seção 6 do desenho, inteira. O `SKILL.md` tem o resultado esperado, a seção de cada uso em passos numerados e o critério de pronto de cada uso, com cerca de 60 linhas. A descrição (frontmatter) diz os gatilhos: pessoa nova no projeto, gerar ou atualizar `docs/onboarding/`, acompanhar a entrada.

- [ ] **Passo 1: teste que falha.** `teste/metodo-onboarding.test.mjs`, no modelo de `teste/metodo-documentacao.test.mjs`:
  - frontmatter `name: onboarding` e descrição com "onboarding" e "desenvolvedor novo";
  - o `SKILL.md` cita `research`, `documentar`, `escrita`, `arquitetura`, `referencia/pesquisa.md`, `referencia/pacote.md`, `tools/ah doctor`, `tools/ah open`, `docs/onboarding/`, `docs/research/onboarding/` e `AGENTS.md`;
  - o `SKILL.md` tem as duas seções de uso e, em cada uma, um critério de pronto;
  - o `SKILL.md` e o `pacote.md` dizem que valor de segredo não entra (`/valor de segredo/`);
  - o `pacote.md` cita os dez arquivos da lista de interfaces, os sete numerados em ordem;
  - o `pesquisa.md` cita `maquina-nova.md` e `metodo-praticado.md`, as colunas do relatório da máquina (versão vista, onde está, fonte) e as dez perguntas ao dono do projeto (uma asserção por assunto: meta da primeira semana, quem decide, acessos, cofre, quem revisa e quem mescla, primeiro ticket, trilha de leitura, modelo de PR, vídeos, o que fica só com quem decide);
  - nos três arquivos, nenhuma ocorrência de `você`, `aluno` nem ` dev ` como pessoa;
  - toda skill citada em código inline nos três arquivos é conhecida (`skillsCitadas` e `skillsConhecidas`, como no teste de documentação).
- [ ] **Passo 2: rodar e ver falhar.** `node --test teste/metodo-onboarding.test.mjs teste/metodo-origem.test.mjs`.
- [ ] **Passo 3: escrever** os três arquivos e mudar `colecoes.json`. Carregue as regras de escrita antes. O esqueleto do `pacote.md` descreve o conteúdo de cada página; não traz texto pronto para copiar, salvo a caixa do modelo de PR e o aviso do topo de `acessos.md`.
- [ ] **Passo 4: rodar e ver passar**, e rodar a suíte inteira: outros testes conferem contagem de skills, trava e instalação (`teste/metodo-instalar.test.mjs`, `teste/metodo-doctor.test.mjs`).
- [ ] **Passo 5: revisão do texto** contra as regras 2 a 7 e 9 e a lista da regra 8 da `escrita`, numa passada separada da escrita. Conserte o que falhar.
- [ ] **Passo 6: README e contagens**, depois commit: `feat(metodo): skill onboarding, com o esqueleto do pacote e o formato da pesquisa (#2)`.

### Tarefa 3: `metodo.md`, skill `arquitetura` e guia

**Arquivos:**
- Mudar: `nucleo/extensoes/metodo/modelos/metodo.md` (duas linhas, seção 8 do desenho)
- Mudar: `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md` ("Critério de pronto": o item `Caminhos da arquitetura` do `tools/ah doctor` confere os caminhos; o comando manual continua como alternativa fora do harness)
- Mudar: `teste/metodo-principios.test.mjs`, `teste/metodo-documentacao.test.mjs` (asserções novas)
- Mudar: `docs/guia/comecar.md` (item da triagem, ao lado do item da arquitetura)

**Interfaces:** usa `onboarding` (tarefa 2) e os nomes dos itens do `doctor` (tarefa 1).

- [ ] **Passo 1: teste que falha.** Em `teste/metodo-principios.test.mjs`: a seção "Triagem antes da trilha" cita `onboarding` e `docs/onboarding/README.md` na mesma linha, com "Plano de partida"; a tabela "Etapas, skills e motivos" tem a linha `Entrada de desenvolvedor novo` com `onboarding`, `research` e `documentar`, `docs/onboarding/` e `docs/research/onboarding/`. Em `teste/metodo-documentacao.test.mjs`: a skill `arquitetura` cita `tools/ah doctor` no critério de pronto.
- [ ] **Passo 2: rodar e ver falhar.**
- [ ] **Passo 3: escrever** as duas linhas do `metodo.md` (texto base na seção 8 do desenho; frases de até 25 palavras), a frase da `arquitetura` e o item do guia.
- [ ] **Passo 4: rodar a suíte inteira.** Testes que fixam listas de skills por seção e o teto de 160 linhas passam; ajuste a lista esperada só onde o desenho manda (`onboarding` não entra nas linhas **Skills:** das trilhas nem na linha **Skills (o desenvolvedor chama)** da triagem).
- [ ] **Passo 5: commit.** `feat(metodo): entrada de desenvolvedor novo na triagem e na tabela de etapas (#2)`.

### Tarefa 4: ensaio num projeto descartável

**Arquivos:**
- Criar: `docs/superpowers/plans/2026-12-14-onboarding-registro.md`

Roteiro: seção 10 do desenho. Modelo de registro e de montagem: `docs/superpowers/plans/2026-12-07-documentacao-no-metodo-registro.md`, seção do ensaio.

- [ ] **Passo 1: montar a loja** numa pasta temporária, com o harness e o método instalados e o `gh` falso de `teste/apoio/`: dois componentes, uma variável de ambiente com segredo (só o nome), um `README.md` e o `docs/arquitetura/README.md`. Um arquivo `respostas-do-dono.md`, fora do repositório da loja, traz as respostas às dez perguntas.
- [ ] **Passo 2: agente sem contexto no papel de quem gera o pacote.** Recebe a skill instalada, o `metodo.md` e o pedido "gere o pacote de onboarding", com o arquivo de respostas. Guarde o que ele perguntou e o que não soube decidir.
- [ ] **Passo 3: conferir o resultado.** `tools/ah doctor` na loja, sem aviso no item `Pacote de onboarding`; nenhuma página com valor de segredo; os dois relatórios existem.
- [ ] **Passo 4: agente sem contexto no papel do desenvolvedor novo.** Recebe só o repositório da loja e o pedido "acabei de entrar no projeto". Segue o pacote até abrir o primeiro PR pelo `gh` falso. Guarde os achados dele.
- [ ] **Passo 5: consertar** a skill e o esqueleto onde o ensaio mostrou ambiguidade, com teste que fixa cada conserto, e repetir o trecho do ensaio afetado.
- [ ] **Passo 6: registro e commit.** O registro traz o que cada agente fez, comandos e saídas cortadas, o que faltou, os consertos e o que ficou pendente. `docs: registro do ensaio do onboarding (#2)`.

### Tarefa 5: revisão final e integração

- [ ] **Passo 1: revisão independente** do ramo inteiro contra o desenho e este plano, por um revisor sem o contexto da execução: código, testes, textos (regras da `escrita`) e os anti-objetivos da seção 2 do desenho.
- [ ] **Passo 2: consertos** da revisão, num commit próprio.
- [ ] **Passo 3: verificação completa.** `node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"` com código 0.
- [ ] **Passo 4: registro** atualizado com a revisão, a verificação e as pendências; critérios de aceite da issue marcados um a um.
- [ ] **Passo 5: merge local** do ramo `onboarding` na `dev`, com `--no-ff`. Sem push: o push e o fechamento da issue dependem de ordem do autor.
