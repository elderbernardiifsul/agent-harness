# Documentação do projeto e da arquitetura

O que existe no ramo de integração está na documentação do projeto. Nela ficam a organização do sistema e o uso de cada parte. Na mudança de comportamento, o texto muda na mesma frente que o código. O documento de arquitetura cita o caminho de cada parte, e o `tools/ah doctor` confere se esses caminhos existem.

Depois da etapa:

- cada texto que descrevia o comportamento antigo está atualizado;
- cada componente novo está no documento de arquitetura, com o caminho no código;
- a revisão do texto está respondida no ticket ou no pull request. Sem os dois, ela está na mensagem do commit.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Componente | Uma parte do sistema com responsabilidade própria, como o cálculo do frete |
| Fronteira | O limite entre duas partes do sistema: quem chama quem |
| Mermaid | Uma linguagem de diagramas escrita como texto, que o GitHub desenha |
| Código inline | O trecho entre crases no Markdown, como um nome de arquivo |

Versão conferida: 0.7.2.

## Desafio tratado

Um agente começa cada sessão sem conhecer o sistema. Ele lê o código para descobrir onde fica cada parte, ou lê um documento que já tem essa resposta. O documento desatualizado é o pior caso, porque o agente segue a instrução errada.

| Problema | Resposta da etapa |
|---|---|
| Texto com o comportamento antigo | A atualização entra na mesma frente da mudança |
| Caminho citado que não existe mais | O `tools/ah doctor` aponta o arquivo e a linha |
| A mesma informação em dois textos | Um lugar para cada informação, com link nos outros |
| Sistema planejado descrito como pronto | O planejado fica na spec até o código chegar ao ramo de integração |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | A execução, na mesma frente |
| Entrada | A mudança de comportamento ou de estrutura |
| Quem age | O agente escreve. Um revisor com contexto novo confere. O desenvolvedor aceita ou recusa a primeira versão da arquitetura |
| Saída | README, guia, referência ou `docs/arquitetura/README.md` no commit da frente |
| Etapa seguinte | Verificação |

A primeira versão do documento de arquitetura é um trabalho à parte, com ticket e frente próprios. O agente sugere essa frente na triagem, e o desenvolvedor aceita ou recusa.

## Funcionamento

### Skills da documentação

| Skill | Uso |
|---|---|
| `documentar` | O processo: leitor, lugar, escrita, revisão e critério de pronto |
| `escrita` | As regras de frase, de termo e de formato em português |
| `arquitetura` | As seções do documento de arquitetura e o caminho no código de cada parte |

As três são do harness e vêm instaladas. Para o texto lido por agente, como uma skill ou o `AGENTS.md`, entra também a `writing-for-agents`, da coleção Matt Pocock.

### Lugar de cada informação

| Conteúdo | Lugar |
|---|---|
| Termo e definição | `GLOSSARY.md` |
| Motivo de uma decisão | Registro de decisão de arquitetura (ADR), em `docs/adr/` |
| Organização atual do sistema | `docs/arquitetura/README.md` |
| Uso de um comando ou de uma opção | A referência do projeto |
| O que ainda não existe | A spec |

Nos outros textos, entra um link. Assim, a mudança é feita num arquivo só.

### Mudança de comportamento

O frete da loja passou a arredondar para o centavo mais próximo. Antes do commit, o agente procura os textos que citam a função ou o comportamento:

```
$ git grep -n -i "frete" -- "*.md" ":!.harness" ":!.claude"
```

As duas exclusões tiram da busca os textos do próprio harness e das skills.

Cada texto encontrado é atualizado ou descartado com o motivo. A revisão depende do tamanho da mudança:

- **Texto novo ou mudança maior que um parágrafo:** um subagente novo confere o texto com as regras da skill `escrita`.
- **Ajuste pequeno:** a própria sessão relê o trecho com as mesmas regras.

Nos dois casos, cada comando e cada caminho citado precisa existir.

### Documento de arquitetura

O documento fica em `docs/arquitetura/README.md` e tem sete seções:

1. Visão geral, com o diagrama de contexto.
2. Componentes, numa tabela com a responsabilidade e o caminho.
3. Fronteiras e contratos.
4. Fluxos principais, com um diagrama para cada um.
5. Integrações externas, com o nome da variável de configuração e sem o valor de segredo.
6. Decisões, com links para os ADRs.
7. Conferência, com a data e o commit lido.

Um trecho do documento da loja:

```markdown
| Componente | Responsabilidade | Caminho |
|---|---|---|
| Carrinho | Soma dos itens | `src/carrinho/total.js` |
| Frete | Preço do envio pelo peso | `src/frete/frete.js` |
| Banco de pedidos | Tabela de pedidos | `db/migracoes/` |
```

Os diagramas são escritos em Mermaid, dentro do próprio arquivo. A mudança de um diagrama aparece no diff como texto:

```mermaid
flowchart LR
  Cliente([Cliente]) --> Carrinho
  Carrinho --> Frete
  Carrinho --> Banco[(Banco de pedidos)]
```

Só entra no documento o que está no código do ramo de integração. Se o código e um texto antigo divergem, vale o código, e o agente relata a divergência ao desenvolvedor.

### Conferência dos caminhos

O `tools/ah doctor` lê os caminhos em código inline e os links relativos das páginas de `docs/arquitetura/`. Na loja, o caminho do frete foi escrito errado:

```
$ tools/ah doctor
…
aviso   Caminhos da arquitetura (metodo): 1 achado(s): docs/arquitetura/README.md:12: caminho citado não existe: src/frete/calculo.js; atualize docs/arquitetura/ com a skill arquitetura e rode tools/ah doctor de novo
```

Com o caminho corrigido, o item volta a `ok`. O mesmo aviso aparece quando um arquivo é renomeado e o documento continua com o nome antigo. Dentro do worktree de uma frente, o comando confere o documento daquele worktree.

### Mudança de estrutura no plano

Às vezes a spec ou o plano muda um componente, uma fronteira ou um fluxo. Nesse caso, o plano ganha uma tarefa de atualização da arquitetura. Ela vem depois das tarefas de código, no mesmo ramo. O documento e o código chegam juntos ao ramo de integração.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A documentação fica desatualizada sem que ninguém perceba | [Tan, Wagner e Treude, 2022](https://arxiv.org/abs/2212.01479) | 28,9% dos projetos mais populares citavam ao menos um elemento de código que não existia mais. Em média, a citação estava errada havia 4,7 anos | Mais de 3.000 projetos do GitHub no estudo. O percentual é dos 918 projetos analisados entre os mil mais populares. Nos projetos do Google, foi 5,4%. Só o README e a wiki foram analisados |
| Documentação no controle de versão, com donos | [Google, engenharia de software, cap. 10](https://abseil.io/resources/swe-book/html/ch10.html) | A documentação melhorou no controle de versão, com donos e revisão | Relato de uma empresa |
| Documentação ajuda as outras práticas | [DORA, qualidade da documentação](https://dora.dev/capabilities/documentation-quality/) | O efeito das práticas técnicas no desempenho da organização foi maior nos times com documentação acima da média | Questionário de 2022, com associação entre respostas |
| Diagramas em níveis | [Modelo C4](https://c4model.com/) | O modelo separa contexto, contêineres, componentes e código | Proposta do autor do modelo, sem medida. A skill usa só o contexto e os componentes |
| Um texto para cada necessidade | [Diátaxis](https://diataxis.fr/) | Para quatro necessidades do leitor há quatro formas de texto: tutorial, guia de tarefa, referência e explicação | Proposta de método, sem medida |

O estudo de Tan, Wagner e Treude apoia a conferência automática de caminhos. O `tools/ah doctor` faz uma versão mais simples: ele confere arquivos e pastas, sem olhar nomes de funções.

Não foi encontrado estudo que meça o efeito de um documento de arquitetura no trabalho de agentes. Um estudo sobre o `AGENTS.md`, citado em [Artefatos](artefatos.md), não encontrou ganho na visão geral do repositório. Por isso, a arquitetura fica fora do texto carregado em toda sessão.

## Limites

- **O `doctor` confere só a existência.** Um caminho certo ao lado de uma descrição errada passa sem aviso. A descrição é conferida na revisão.
- **Alguns caminhos escapam.** O comando não confere caminho sem barra, como `package.json`. Também não detecta o caminho cuja pasta de topo foi removida.
- **Só o primeiro nível da pasta é lido.** Uma página numa subpasta de `docs/arquitetura/` fica fora da conferência.
- **Sem o documento, não há aviso.** O item do `doctor` fica em `ok` quando `docs/arquitetura/README.md` não existe.
- **O aviso não impede o trabalho.** O `tools/ah close` não confere a documentação.
- **A documentação tem custo.** Num projeto pequeno ou de vida curta, o código pode bastar.

## Conferência

1. Confira os caminhos da arquitetura. A resposta esperada é `ok`:

   ```
   $ tools/ah doctor | grep "Caminhos da arquitetura"
   ok      Caminhos da arquitetura (metodo)
   ```

2. Veja se a conferência detecta um erro. Num worktree de frente, troque um caminho do documento por outro que não existe. Repita o passo 1 e desfaça a troca. A resposta esperada começa com `aviso`.

3. Compare o documento com o código. Troque o commit pelo que está na seção Conferência do documento. O que mudou desde então está na lista:

   ```
   $ git diff --stat <commit> develop -- src db
   ```
