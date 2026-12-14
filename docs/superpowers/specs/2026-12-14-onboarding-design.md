# Onboarding de desenvolvedor novo no método (issue #2)

Data: 2026-12-14. Ramo: `onboarding`, a partir da `dev` em `ea2c903`.

**Situação: rascunho.** As seções 1 a 4 estão prontas. A seção 5 lista as questões em aberto da issue, cada uma com a recomendação do agente. As decisões são do autor e ainda não foram tomadas. O desenho (seção 6 em diante) é escrito depois delas.

## 1. Intenção

O método instalado organiza o trabalho de quem já está no projeto: triagem, frentes, specs, planos, execução e revisão. A entrada de um desenvolvedor novo não é tratada: preparo da máquina, acessos, leitura do sistema e do método, e o primeiro ticket até o merge.

Sem procedimento, a entrada depende de conversa com quem já está no projeto, o que falta na máquina aparece aos poucos, e o material de entrada se afasta do código e das ferramentas.

A frente entrega ao projeto que recebe o harness um meio de gerar o pacote de onboarding, de mantê-lo em dia e de acompanhar o desenvolvedor novo na entrada.

## 2. Não objetivos e anti-objetivos

Os objetivos dependem das decisões da seção 5 e entram depois delas.

Não objetivos:

- documentação de arquitetura: é a skill `arquitetura` (#1). O mapa do sistema do pacote aponta para `docs/arquitetura/README.md` e não o repete;
- manual do método (#5);
- cofre de segredos: o harness não escolhe nem instala um.

Anti-objetivos (falha mesmo com os testes verdes):

- pacote que descreve como existente o que só está planejado;
- pacote que repete o `metodo.md`, o `sessoes-paralelas.md`, a arquitetura, o glossário ou os ADRs em vez de apontar para eles;
- valor de segredo em arquivo do pacote, ticket, PR ou conversa;
- dependência nova no projeto (npm, Python, navegador) só para o onboarding;
- passo de preparo da máquina sem comando de verificação.

## 3. Restrições

- Skills do harness em `nucleo/extensoes/metodo/skills/<nome>/SKILL.md`, registradas em `colecoes.json` (coleção `agent-harness`). Sem entrada em `extensoes`, a skill é sempre instalada.
- O `metodo.md` tem 156 linhas e o teto é 160 (`teste/metodo-principios.test.mjs`). Cabem poucas linhas novas.
- Toda skill citada em código inline nos textos do método existe numa coleção ou está na tabela "Skill citada" do trecho do `AGENTS.md`.
- Comando e item do `doctor` que não são do núcleo pertencem a uma extensão (`nucleo/extensoes/<nome>/extensao.mjs`), e o comando leva o nome dela, como o `ah wiki conferir`. A extensão só carrega com a chave ligada em `extensoes`. A `metodo` é ligada na preparação do projeto.
- Textos em português, pelas regras de `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`: "desenvolvedor" para a pessoa, "ramo de integração" para `git.base`, imperativo em procedimento, sem "você".
- Node 22 ou mais novo, sem dependências. Testes sem rede.

## 4. Pesquisa das skills existentes (critério de aceite 1)

### 4.1 Skills públicas de onboarding

Lidas em 14/12/2026, nas páginas públicas. Colunas de cobertura: (a) preparo da máquina com verificação por passo; (b) tabela de acessos e segredos; (c) método de trabalho do time, do ticket ao PR; (d) primeiro ticket ou primeiro PR; (e) manutenção do material; (f) pesquisa registrada antes da escrita; (g) perguntas ao dono do projeto.

| Skill | Origem e licença | Saída | Dependência além do agente | a | b | c | d | e | f | g |
|---|---|---|---|---|---|---|---|---|---|---|
| `understand-onboard` | TerminalSkills/skills, Apache-2.0 | `docs/UA_ONBOARDING.md` | Node, `jq` e o grafo de conhecimento de outro plugin | parcial | parcial | parcial | parcial | parcial | parcial | parcial |
| `wiki-onboarding` | microsoft/skills (plugin `deep-wiki`), MIT | `onboarding/` com quatro guias por público, de 400 a 2500 linhas | plugin `deep-wiki` | parcial | não | parcial | parcial | não | não | não |
| `wiki-onboarding` | sickn33/antigravity-awesome-skills, licença não vista | dois guias, sem caminho fixo | nenhuma | parcial | não | parcial | parcial | não | não | não |
| `codebase-onboarding-skill` | eabait, Apache-2.0 | `wiki/` com páginas numeradas | Python 3 e bibliotecas opcionais | parcial | não | não | não | não | parcial | parcial |
| `codebase-onboarding` | affaan-m/ECC, licença não vista | guia no chat e `CLAUDE.md` inicial | nenhuma | não | não | parcial | não | não | parcial | não |
| `codebase-onboarding` | alirezarezvani/claude-skills, licença não vista; lida só em parte | não especificada | Python 3 | parcial | não | não | não | parcial | parcial | não |
| `onboard-developer` | flitzrrr/opencode-processing-skills, repositório fora do ar (404) | `docs/onboarding.md` | subagente de outra skill da coleção | não visto | não visto | não visto | não visto | não visto | não visto | não visto |

Conclusões:

- Nenhuma cobre a tabela de acessos e segredos, o registro da pesquisa antes da escrita nem a manutenção com dono e conferência de links.
- Todas partem da leitura do código. Nenhuma lê o histórico das frentes e dos tickets para descrever o método praticado, que é o segundo relatório da referência da issue.
- Todas têm instruções e modelos em inglês. Três pedem Python, grafo ou plugin que o método não exige.
- A que chega mais perto, `understand-onboard`, depende de um grafo gerado por outro plugin.

**Decisão proposta:** nenhuma é instalada. O procedimento é próprio, em português. Ideias aproveitadas:

- critério de sucesso em cada passo do preparo da máquina (`understand-onboard`, `wiki-onboarding` da Microsoft);
- conferência de cada caminho e comando citado antes de gravar (`understand-onboard`);
- marca de lacuna no texto em vez de invenção, quando a pesquisa não acha a resposta (`codebase-onboarding-skill`);
- convenções de ramo, commit e PR observadas no histórico do git, e não presumidas (`codebase-onboarding` da ECC);
- critérios do primeiro ticket: pequeno, com teste ligado e longe das partes que todos usam (`understand-onboard`);
- nome de variável de ambiente no texto, nunca o valor (`understand-onboard`).

### 4.2 Skills das coleções já fixadas no método

| Skill | Coleção | Papel no onboarding | Decisão proposta |
|---|---|---|---|
| `research` | mattpocock-skills, já instalada | Conduz os dois relatórios de `docs/research/onboarding/` (máquina nova e método praticado) | **Usada**, citada pelo procedimento |
| `documentar` e `escrita` | agent-harness, já instaladas | Escrita e revisão das páginas do pacote | **Usadas**, citadas pelo procedimento |
| `arquitetura` | agent-harness, já instalada | Fonte do mapa do sistema | **Usada** por ponteiro |
| `wizard` | mattpocock-skills, fora da lista instalada | Gera um script bash que conduz a pessoa por passos que só ela faz (credenciais, painéis de terceiros) | **Fora por ora.** O preparo da máquina é acompanhado pelo agente do desenvolvedor novo. Fica como opção se o ensaio mostrar passos manuais longos |
| `teach`, `to-questionnaire`, `handoff` | mattpocock-skills, fora da lista instalada | Ensino em várias sessões, questionário para outra pessoa, passagem de sessão | **Fora.** Só o desenvolvedor as chama, e nenhuma trata de pacote versionado no repositório |

A coleção superpowers (7.0.2) não tem skill de onboarding nem de guia.

## 5. Questões em aberto da issue, com recomendação

As recomendações são do agente. Cada decisão é do autor.

### 5.1 Skill própria, extensão separada ou trilha no `metodo.md`

**Recomendação:** skill própria, sempre instalada, em `nucleo/extensoes/metodo/skills/onboarding/`, com dois usos no mesmo texto: gerar ou atualizar o pacote (dono do projeto) e acompanhar a entrada (agente do desenvolvedor novo). No `metodo.md` entram uma linha na tabela "Etapas, skills e motivos" e um item na triagem, como foi feito com a `arquitetura`.

Motivos: todo projeto com mais de uma pessoa recebe gente nova; a skill só é carregada quando a etapa chega; uma extensão opcional exigiria que alguém soubesse ligá-la antes de precisar dela. Trilha nova não cabe: gerar o pacote é uma frente comum, na trilha Plano de partida.

Alternativas: extensão `onboarding` desligada por padrão, como a wiki (justifica-se só se houver comando próprio, ver 5.3); duas skills separadas, uma por uso.

### 5.2 Modelo fixo ou pesquisa em cada projeto

**Recomendação:** fixo só o esqueleto, e dentro da pasta da skill (`referencia/`), não em `modelos/`: o índice, os sete passos numerados com os títulos e a ordem, a tabela de acessos sem valores e a lista de perguntas ao dono do projeto. As partes que o harness já conhece (Node, `gh`, ganchos, `tools/ah`, skills instaladas, regras de sessões e frentes) entram como ponteiros para os documentos que o projeto já tem (`docs/agents/metodo.md`, `docs/agents/sessoes-paralelas.md`, `tools/ah doctor`). O resto vem dos dois relatórios de pesquisa, feitos em cada projeto.

Motivos: o `init` não deve criar `docs/onboarding/` num projeto que não pediu; texto copiado de modelo envelhece junto com o harness, e o ponteiro não.

### 5.3 Forma da conferência do pacote

**Recomendação:** item novo de aviso no `tools/ah doctor`, pela extensão `metodo`, ativo só quando `docs/onboarding/` existe. Confere os links relativos, os caminhos citados e a ordem dos passos no índice. A mesma conferência de caminhos passa a cobrir `docs/arquitetura/README.md`, pendência registrada no desenho da #1 (seção 5.5). A skill manda rodar o `doctor` antes do PR. Sem comando novo e sem trava em gancho.

Motivos: aviso não interrompe trabalho alheio ao pacote; o `doctor` já é o lugar das conferências do método; um comando `tools/ah onboarding conferir` pediria uma extensão só para ele.

Alternativas: comando próprio, numa extensão `onboarding`; só a instrução na skill, sem código.

### 5.4 Acessos e segredos

**Recomendação:** o harness gera só a tabela de acessos, sem valores (o que o desenvolvedor recebe, de quem, como chega, onde fica na máquina, se entra no git), e aponta o cofre que o projeto já usa. A skill pergunta ao dono do projeto qual é o cofre e proíbe valor de segredo no pacote, em ticket, em PR e na conversa. Sem guia de cofre específico.

### 5.5 Vídeos

**Recomendação:** fora do escopo. O modelo de cada passo aceita uma linha opcional com o endereço de um vídeo, e o texto prevalece sobre a fala. O gerador de `docs/video/` é ferramenta deste repositório e não é instalado nos projetos.

## 6. Desenho

A escrever depois das decisões da seção 5.
