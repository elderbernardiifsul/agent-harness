# Documentação de arquitetura e escrita de documentação no método (issue #1)

Data: 2026-12-07. Ramo: `metodo-documentacao`, a partir da `dev` em `8c784a0` (0.5.0).

Modo autônomo, a pedido do autor ("prosseguir com próxima issue"): as decisões abaixo são minhas, marcadas como tal, para o autor corrigir. Nenhuma depende de algo externo ou irreversível.

## 1. Intenção

O método instalado cobre triagem, investigação, decisões, desenho, plano, execução, revisão e verificação. Na documentação, só cobre o vocabulário e as decisões isoladas (`domain-modeling`: `GLOSSARY.md` e `docs/adr/`) e a wiki (extensão opcional). Faltam:

- **documentação de arquitetura do sistema**: visão de conjunto (componentes, fronteiras, fluxos de dados, integrações), mantida em dia com o código;
- **escrita de documentação**: README, guias, referência e textos para agentes, com critério de texto comum e revisão antes do commit.

Sem etapa própria, a arquitetura descrita se afasta do código, e cada sessão de agente escreve com um critério diferente.

## 2. Objetivos, não objetivos e anti-objetivos

Objetivos:

- duas skills próprias do harness, sempre instaladas com o método: `arquitetura` e `documentar`;
- a skill `writing-for-agents` (coleção do Matt Pocock, já no commit fixado) instalada para textos lidos por agentes;
- `metodo.md` com a regra de quando cada uma entra, linhas novas na tabela "Etapas, donos e motivos" e a regra "documentação junto com o código";
- testes que fixam as listas de skills e as partes essenciais dos textos novos;
- ensaio com agente sem contexto num projeto descartável, registrado.

Não objetivos:

- regras completas de escrita em português: são a #4 (aguarda aprovação do autor) e a #6 (skill versionada a partir delas). Aqui entra só o que o autor já decidiu (seção 5.3);
- comando, trava ou verificação automática nova no `tools/ah`;
- onboarding de desenvolvedor novo (#2), que vai apontar para `docs/arquitetura/` sem repeti-lo.

Anti-objetivos (falha mesmo se os testes passarem):

- documento de arquitetura que descreve o planejado como se existisse;
- arquitetura que repete o glossário, os ADRs ou a wiki em vez de apontar para eles;
- critério de texto que contradiz as decisões do autor (voz ativa obrigatória para objeto, "você" no texto, frase de efeito);
- dependência nova para o projeto (npm, Python, navegador) só para documentar.

## 3. Restrições

- Skills do harness em `nucleo/extensoes/metodo/skills/<nome>/SKILL.md`, registradas em `colecoes.json` (coleção `agent-harness`). Sem entrada em `extensoes`, a skill é sempre instalada.
- Toda skill citada em código inline nos textos do método precisa existir numa coleção ou estar na tabela "Skill citada | Quem cita | No lugar" do trecho do `AGENTS.md` (`citadas.mjs`, testes e `doctor`).
- Textos em português, para o agente do projeto; termos fixados pelo autor: "desenvolvedor" para a pessoa, "ramo de integração" para `git.base`.
- Node 22+, sem dependências; testes sem rede.

## 4. Pesquisa das skills candidatas (critério de aceite 1)

Candidatas citadas na issue, lidas nesta máquina em 07/12/2026:

| Skill | Origem e licença | O que faz | Decisão | Motivo |
|---|---|---|---|---|
| `writing-for-agents` | mattpocock/skills, MIT; presente no commit fixado `d1478fc` (1.3.2), em `skills/productivity/writing-for-agents` | Como escrever skill, `AGENTS.md` e documento que um agente lê: ponteiros de contexto, hierarquia da informação, critério de conclusão de cada passo | **Instalada** | Já está na coleção fixada; trata estrutura, não voz, e não conflita com as regras do autor. Cobre a parte "texto para agente" da issue. |
| `stop-slop` | Hardik Pandya, MIT | Remove padrões de texto gerado em prosa inglesa | **Excluída** | Exige voz ativa em toda frase, sujeito humano e "você" ("You beats People"), o oposto das decisões do autor para objeto (#4, decisão 1). Lista de padrões é do inglês. Os padrões úteis (frase de efeito, contraste fabricado) já estão na proposta da #4 e entram pela #6. |
| `revisao-por-criterio` | skill do autor, sem repositório público nesta máquina | Confere texto longo inteiro contra um critério, com leitores e revisores independentes e uma ferramenta em Python | **Excluída da instalação** | Feita para texto longo (livro, manual) e auditoria de uma regra nova; depende de Python, que o método não exige; não está publicada. Fica como opção para o manual do método (#5). |
| `archify` | tt-a1i, MIT | Diagramas de arquitetura, sequência e fluxo em HTML autocontido com SVG, validados em navegador real | **Excluída da instalação** | Pede `npm`, `package.json` com dependências e navegador para a verificação; o HTML gerado não tem diff legível nem aparece no GitHub como diagrama. A escolha do formato está na seção 5.2. |

Outras do commit fixado consideradas: `codebase-design` e `improve-codebase-architecture` tratam de reorganizar o código, não de documentar; ficam de fora.

## 5. Decisões das questões em aberto

### 5.1 Coleção externa ou skill própria (decisão minha)

Skills próprias, em `nucleo/extensoes/metodo/skills/`, sempre instaladas: `arquitetura` e `documentar`. Motivo: o comportamento pedido (onde fica o documento, quando atualizar, como revisar, o critério do texto) é do método e em português; nenhuma candidata externa cobre isso. A externa `writing-for-agents` entra como apoio, citada pela `documentar`.

Sempre instaladas, e não extensão opcional: documentação é parte de todo projeto, e a skill só é carregada quando a etapa chega (o custo permanente é a descrição).

### 5.2 Formato dos diagramas (decisão minha)

Mermaid dentro do Markdown (` ```mermaid `). Motivos: texto versionado com diff legível; o GitHub mostra o diagrama; não pede dependência no projeto; o agente escreve e corrige sem ferramenta. HTML autocontido e SVG ficam de fora (seção 4, `archify`).

### 5.3 Critério do texto (decisão minha, a partir das decisões já tomadas pelo autor)

A `documentar` traz um critério curto, só com o que o autor já decidiu (registrado na #4, "Decisões do autor em 04/12/2026", e na memória do trabalho):

- voz ativa para pessoa e agente; para objeto (documento, nota, tabela, seção), "estar em" ou voz passiva ("os limites estão no documento", e não "o documento traz os limites"); comando e programa podem ser sujeito de verbo de operação ("o `init` copia o núcleo");
- títulos objetivos, descritivos e sumarizáveis: sintagma nominal ou infinitivo com objeto; lidos em sequência, bastam como resumo;
- texto que não demande para ser interpretado esforço maior que o conteúdo que entrega: frase curta, ordem direta, um termo para cada coisa (o do glossário prevalece);
- sem frase de efeito, aforismo, pergunta retórica nem adjetivo de propaganda;
- gênero conforme o costume da escrita; o masculino plural vale como forma genérica.

As regras completas (#4) e a skill versionada (#6) substituem essa seção quando aprovadas; a #6 deve trocar o critério da `documentar` por um ponteiro para a skill de escrita. Essa pendência fica registrada no plano.

### 5.4 Trilha própria ou passo dentro de outra (decisão minha)

Nenhuma trilha nova. Três pontos de entrada no `metodo.md`:

1. **Triar:** projeto sem `docs/arquitetura/README.md` e com código → sugerir ao desenvolvedor uma frente para criá-lo (trilha Plano de partida, skill `arquitetura`). A resposta do desenvolvedor fica no ticket do trabalho, como a da identidade. Com o "não" registrado, a sugestão não volta nesse ticket. O alcance é o ticket porque o projeto não tem um lugar para guardar a recusa de uma vez por todas. O item da identidade tem o mesmo alcance.
2. **Spec e plano:** a trilha já é escolhida quando muda contrato, dado ou fronteira. No plano, entra uma tarefa de atualizar `docs/arquitetura/` com a skill `arquitetura`, salvo quando o motivo de a visão de conjunto não mudar está na spec.
3. **Documentação junto com o código (todas as trilhas):** mudança de comportamento atualiza no mesmo trabalho o texto que o cita (README, guia, referência, `AGENTS.md`); texto novo ou mudado para outra pessoa ou para agente passa pela skill `documentar`, com revisão antes do commit.

Tamanho e listas (decisões minhas, depois da conferência do construtor):

- O `metodo.md` continua com até 160 linhas (teste em `teste/metodo-principios.test.mjs`). O ponto 1 é um item em "Antes da trilha: triar"; o ponto 2 é uma frase no passo 4 de "Spec e plano", sem linha nova; o ponto 3 é um item em "Ajustes do harness às skills"; mais as duas linhas da tabela. Se não couber, a linha "Vocabulário e arquitetura" da tabela é enxugada, sem trocar o limite.
- A `arquitetura` entra na linha **Skills:** de "Spec e plano". A `documentar` e a `writing-for-agents` não entram nas linhas **Skills:** das trilhas: a regra 3 vale para todas e mora em "Ajustes do harness às skills". A linha **Skills (o desenvolvedor chama)** da triagem não muda.
- Revisão proporcional: revisor novo (subagente) para texto novo ou mudança maior que um parágrafo; ajuste pequeno (uma linha, um comando renomeado) é relido na própria sessão contra a lista de revisão. Assim a trilha Um commit continua leve.

### 5.5 Verificação automática (decisão minha)

Nenhuma agora. Acusar "spec que muda fronteira sem atualizar a arquitetura" pede saber o que é fronteira num projeto qualquer, e a regra de texto basta para a primeira versão. Registrado como pendência: um item do `doctor` que avise quando `docs/arquitetura/README.md` cita caminho que não existe mais (análogo ao `wiki conferir`).

## 6. Desenho das skills

### 6.1 `arquitetura`

Descrição (gatilhos): criar ou atualizar a documentação de arquitetura do sistema; spec ou plano que muda componente, fronteira, fluxo de dados ou integração; pergunta "como o sistema está organizado".

Conteúdo:

- **Local fixo:** `docs/arquitetura/README.md`, um documento só; com mais de um subsistema grande, uma página por subsistema na mesma pasta, ligadas a partir do `README.md`.
- **Seções, nesta ordem:** Visão geral (o que o sistema faz, para quem, em até um parágrafo, e o diagrama de contexto); Componentes (tabela: componente, responsabilidade, caminho no repositório); Fronteiras e contratos (API, esquema, formato de arquivo, quem chama quem, com o caminho de onde o contrato está definido); Fluxos principais (um diagrama de sequência ou de fluxo por fluxo que cruza componentes); Integrações externas (serviço, para quê, onde está a configuração, sem segredo); Decisões (lista de ponteiros para `docs/adr/`); Data da última conferência e o commit conferido.
- **Evidência:** todo componente, fronteira e fluxo cita o caminho no repositório. Só entra o que está no código do ramo de integração; o planejado fica na spec.
- **Diagramas:** Mermaid no Markdown (`flowchart` para contexto e componentes, `sequenceDiagram` para fluxos); cada nó tem nome que aparece na tabela de componentes.
- **O que fica onde:** termo e definição → `GLOSSARY.md` (a arquitetura usa o termo, não o define); motivo de uma decisão → ADR (a arquitetura aponta); conhecimento do domínio com fonte → wiki, se ligada; proposta → spec. A arquitetura descreve o estado atual do código.
- **Atualização:** na tarefa do plano, depois do código; confere cada caminho citado; atualiza a data e o commit conferido.
- **Pronto:** cada caminho citado existe (comando que lista os caminhos e confere, mostrado com a saída); cada componente da tabela aparece num diagrama ou fluxo; a revisão da `documentar` foi feita.

### 6.2 `documentar`

Descrição (gatilhos): escrever ou mudar README, guia, referência, manual ou texto lido por agente (skill, `AGENTS.md`); revisar um texto antes do commit; mudança de comportamento que tem documentação.

Conteúdo, em passos:

1. **Leitor e objetivo.** Antes da escrita, em uma linha cada: quem lê, o que já sabe, o que precisa fazer depois da leitura. Texto lido por agente: carregue `writing-for-agents`.
2. **Lugar.** Onde o texto fica (sem duplicar: aponta para o glossário, ADR, arquitetura e referência em vez de repetir).
3. **Escrita** com o critério da seção 5.3.
4. **Revisão antes do commit.** Texto novo ou mudança maior que um parágrafo: por um revisor novo (subagente sem o contexto da escrita), com o texto, o leitor, o objetivo e o critério; responde item por item da lista de revisão e aponta cada trecho que falha. Sem subagente, releia o texto inteiro contra a lista, em outra passada. Consertos entram antes do commit.
5. **Pronto:** a revisão respondida está no ticket ou no PR (o que falhou e como ficou).

Lista de revisão (sim em todos que se aplicam): o leitor sabe o que fazer depois da leitura; a informação mais importante vem primeiro; os títulos, lidos em sequência, resumem o texto; nenhum objeto é sujeito de verbo de ação humana; frases curtas e em ordem direta; um termo para cada coisa; termo técnico e sigla explicados na primeira ocorrência; sem frase de efeito, pergunta retórica ou adjetivo de propaganda; comandos e caminhos citados existem.

### 6.3 Trecho do `AGENTS.md`

Sem mudança obrigatória. `writing-for-agents` cita `SKILL-MECHANICS.md`, arquivo da própria pasta, que vem junto. Se a skill citar outra skill não instalada, a linha entra na tabela "Skill citada" (conferido pelo teste de citadas).

## 7. Mudanças nos arquivos

- `nucleo/extensoes/metodo/skills/arquitetura/SKILL.md` e `.../documentar/SKILL.md` (novos);
- `nucleo/extensoes/metodo/colecoes.json`: `arquitetura` e `documentar` na coleção `agent-harness`; `writing-for-agents` na `mattpocock-skills`;
- `nucleo/extensoes/metodo/modelos/metodo.md`: seções da 5.4 e duas linhas na tabela ("Arquitetura do sistema", "Documentação");
- `teste/metodo-origem.test.mjs` (listas) e um teste novo de textos das skills (`teste/metodo-documentacao.test.mjs`): frontmatter, seções essenciais, Mermaid, critério de voz, citação de `writing-for-agents` e as entradas do `metodo.md`;
- `README.md` (contagem e lista das skills do harness); `docs/guia/comecar.md` se o exemplo de Spec e plano ganhar a tarefa de arquitetura; `docs/referencia/comandos.md` só se algum comando mudar (não deve mudar);
- registro em `docs/superpowers/plans/`, com o ensaio.

## 8. Ensaio (critério de aceite 6)

Num projeto descartável (a loja, pequeno, com dois componentes e uma integração), um agente sem contexto recebe as duas skills e o `metodo.md`, e o pedido de criar a documentação de arquitetura. Outro agente sem contexto faz a revisão da `documentar`. Registro: o que saiu, cada caminho citado existe, o que faltou nas skills, consertos feitos. Feito com subagentes desta sessão (o ensaio com o `claude -p` instalado no laboratório pede login de laboratório, que depende do autor).

## 9. O que fica para quem constrói

Redação final das skills, nomes dos testes, forma exata das linhas na tabela do método, a loja do ensaio.

## 10. Regras de escrita (#4) e skill `escrita` (#6), acrescentadas em 07/12/2026

Em 07/12/2026 o autor aprovou as regras da #4 ("#4 regras aprovadas") e respondeu às questões abertas dela. A seção 5.3 deixa de ser provisória: o critério do texto passa a ser a skill `escrita`, e a `documentar` aponta para ela. A #6 entra neste ramo.

### 10.1 Decisões do autor (07/12/2026)

1. **Alcance:** as regras valem também para os textos já escritos (README, guias, referência, skills). A revisão deles é feita numa frente própria, depois deste ramo, com o protocolo da `revisao-por-criterio`: o que é seguro entra direto; o resto vai a um plano em blocos para o autor aprovar.
2. **Tratamento do leitor:** procedimento no imperativo (regra 2.6); descrição sem tratamento direto; sem "você" nos textos novos e mudados.
3. **Conferência mecânica:** agora não. Nem `tools/ah escrita conferir` nem o `scripts/confere.mjs` previsto na #6; fica como pendência.
4. **Idioma:** a skill `escrita` é instalada sempre; as regras valem para texto em português. Em outra língua, valem só as regras que não dependem da língua (planejamento, títulos, organização visual, revisão).

### 10.2 Decisões minhas para as questões abertas da #6

- **Local e nome:** no harness, `nucleo/extensoes/metodo/skills/escrita/`, nome `escrita`, coleção `agent-harness`, sempre instalada.
- **Versão:** semântica, começando em 1.0.0, no frontmatter (`metadata.version`) e no `CHANGELOG.md` da pasta.
- **Regras como dados:** não; só Markdown (sem conferidor, não há quem leia o arquivo de dados).
- **Texto para agente:** as mesmas regras; a estrutura de texto lido por agente vem da `writing-for-agents`.
- **Pacote exportável** para uso fora de projeto com harness: fica de fora (sem pedido de uso).

### 10.3 Pacote

```
escrita/
├── SKILL.md              # quando usar, os dois modos (escrever, revisar), passos, erros comuns
├── referencia/
│   ├── regras.md         # seções 1 a 9 da #4, com a origem de cada regra e as decisões de 10.1
│   ├── exemplos.md       # pares de antes e depois tirados do ensaio da #6 e dos textos do harness
│   └── fontes.md         # ASD-STE100, Unicamp, Lei nº 15.263: adotado e não adotado (tabelas da #4)
├── evals/
│   └── ensaio-2026-12-04.md   # pedido, medidas e limites do ensaio da #6
└── CHANGELOG.md          # 1.0.0
```

O `SKILL.md` fica curto e manda ler `referencia/regras.md` ao carregar a skill. Nos dois modos, a lista de revisão (regra 8) fecha o trabalho. No modo revisar, em texto de outra pessoa, a troca depende da aprovação dela.

### 10.4 Onde a skill é citada (#4, "Onde as regras entram", adaptado à skill)

- `documentar`: a seção "Critério do texto" vira ponteiro para a `escrita`; a lista de revisão é a da regra 8.
- `wiki-ingerir` e `reuniao-ingerir`: o passo de escrita cita a `escrita`. `nucleo/extensoes/wiki/formato.md`: "no estilo dos documentos do projeto" vira remissão à `escrita`. `wiki-conferir`: a forma do texto entra como item de conferência, sem valor de falha.
- `agents-metodo.md` (trecho do `AGENTS.md` do projeto) e "Ajustes do harness às skills" no `metodo.md`: spec, plano, relatório, ADR, glossário e ticket, escritos sob skills de terceiros, seguem a `escrita`.
- `AGENTS.md` deste repositório, item "Textos": aponta para `nucleo/extensoes/metodo/skills/escrita/referencia/regras.md`.

### 10.5 Ensaio

O ensaio da seção 8 ganha dois textos escritos por agente sem contexto com a skill `escrita`: um artigo de wiki e uma spec curta, na mesma loja. Os textos são conferidos contra as regras, com registro do que escapou.
