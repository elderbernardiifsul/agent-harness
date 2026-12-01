# Baia Harness: a marca e a voz da Baia

Desenho curto, escrito em 27/11/2026, a partir das ordens do autor nesta data. Complementa o desenho da identidade (`2026-11-27-identidade-design.md`). As decisões marcadas **[autor]** foram ditas por ele; as **[desenho]** são escolhas do orquestrador e podem ser revistas.

## 1. A marca

- Nome: **Baia Harness** **[autor]**. "Baia" é expressão gaúcha para o animal de pelo pardo, como o leão baio (o puma); também é o lugar onde os animais ficam, o que dá a ideia de organização e controle; e termina em "ia". Os repositórios continuam `agent-harness` e `agent-harness-identidade`, e "agent harness" fica na descrição ("Baia Harness, um agent harness para equipes de agentes de código"). A sigla `[ah]` e o comando `tools/ah` não mudam **[autor]**.
- Mascote: **a Baia**, uma puma programadora que segura as rédeas dos agentes para que sigam as determinações e cheguem aos objetivos **[autor]**. É personagem; o símbolo Gabarito continua o sinal da marca **[desenho]**. Desenho escolhido pelo autor entre três direções.
- Origem: a Baia é do **IFSul – Câmpus Passo Fundo** **[autor]**, lembrado de leve: na história da marca (README dos dois repositórios, capítulo 1 do livro) e em uma ou duas falas da Baia. O logotipo da instituição não entra.
- Por que não "Agent Harness" como marca: colide com a marca registrada HARNESS (Harness Inc., software) e é termo técnico genérico. Registro da busca no registro da orquestração.

## 2. A voz da Baia

Toques curtos de identidade, dinâmicos, sem atrapalhar nenhum passo **[autor]**.

### 2.1 O harness fala

Uma extensão `baia` (`nucleo/extensoes/baia/`, interface v1, sem mexer no núcleo) imprime **uma linha** em poucos momentos **[desenho]**:

| Momento | Ponto da interface |
|---|---|
| frente aberta (nova ou retomada) | `reacoes.depoisDeAbrir` |
| frente fechada | `reacoes.depoisDeFechar` |
| bastão passado | `reacoes.aoPassar` |
| começo de sessão | `resumo(ctx)`, uma linha, dentro do limite do resumo |

O formato é `Baia: <frase>`. As frases moram num arquivo só, `nucleo/extensoes/baia/falas.json`, de três a cinco por momento, cada uma com no máximo 80 caracteres. A escolha varia pelo dia e pelo momento (um hash da data e do nome do momento) e é determinística para os testes. Uma ou duas frases do conjunto lembram o IFSul – Câmpus Passo Fundo.

Regras **[desenho]**:

- Nunca em recusa, mensagem de erro, `--json` ou saída que outro programa lê. A interface v1 já separa isso: as reações escrevem pelo `ctx.escrever`, e as recusas são do núcleo.
- Desliga-se com `"baia": false` em `extensoes` (ou sem a chave) ou com `AH_BAIA=0` no ambiente.
- Ligada por padrão na preparação: o passo 5 do README ("Ligar o método") passa a acrescentar `"baia": true`.
- Tom: português, simpático e firme; um toque gaúcho de vez em quando, sem caricatura; nada de gíria forçada nem emoji.

### 2.2 A abertura do `init`

Na primeira mensagem da configuração do harness num projeto, o desenho da mascote em ASCII, com "Baia Harness" em letras de arte e, embaixo, "IFSul Câmpus Passo Fundo" também em arte **[autor]**. Como o `init` roda antes de qualquer extensão estar ligada, a abertura é do núcleo: `nucleo/comandos/init.mjs` imprime o conteúdo de `nucleo/marca/abertura.txt` no começo da saída, só no `init` **[desenho]**.

- A arte é desenhada à mão (sem ferramenta de geração), derivada da direção da mascote escolhida pelo autor; no máximo 80 colunas; letras de arte em ASCII, com o "â" de "Câmpus" desenhado à mão.
- `AH_BAIA=0` a suprime. Nunca sai em `--json` nem quando o `init` recusa.
- A skill `preparar-projeto` manda o agente mostrar a abertura ao aluno, tal como veio, na primeira resposta depois do `init` (e não resumir a saída).
- Teste: a saída do `init` começa com a abertura; com `AH_BAIA=0`, não; nenhuma linha passa de 80 colunas; o texto "Baia Harness" e "IFSul" aparecem no arquivo (em comentário de cabeçalho ou no próprio desenho legível).
- Como ficou (1/12/2026): o arquivo é só o desenho, sem cabeçalho nem linha de marcação: a cabeça da Baia escolhida pelo autor (12 linhas, 34 colunas) centrada sobre o letreiro largo (o título em 7 linhas e o subtítulo em 4, com o "â" desenhado), uma linha em branco entre as partes, 78 colunas no máximo, só ASCII. O teste reconhece o letreiro por uma linha dele. O `init` imprime a abertura logo antes do relatório final, só na primeira instalação (sem `.harness/config.json` antes dele) que termina sem recusa e sem arquivo que ele não sobrescreveu; num `init` repetido, não. Nada sai na saída padrão antes dela (a linha "já está protegido no servidor" passou para o relatório). A regra do `AH_BAIA=0` é uma função só (`nucleo/marca/baia.mjs`), usada pelo `init` e pela extensão `baia`. O pedido de mostrá-la ao aluno está no passo 4 do README, porque na primeira instalação a skill `preparar-projeto` ainda não está no projeto; a skill diz o resultado.

### 2.3 O agente fala

Uma linha no trecho do método no `AGENTS.md` (`nucleo/extensoes/metodo/modelos/agents-metodo.md`) **[desenho]**: "Ao concluir uma entrega (plano aprovado, frente fechada, versão lançada), você pode encerrar com uma frase curta como a Baia, a puma do Baia Harness: no máximo uma por entrega, até 12 palavras, ligada ao que aconteceu; nunca em recusa, erro ou no meio de um passo." Custo: umas 40 palavras por sessão.

## 3. Pronto quando

- A extensão `baia` com testes: cada momento imprime uma linha `Baia: …`; nada sai com `AH_BAIA=0` ou com a extensão desligada; nenhuma fala em recusa (teste com uma recusa do `open`) nem no `--json`; toda frase de `falas.json` tem até 80 caracteres e uma linha; a escolha é determinística para a mesma data.
- README passo 5 com `"baia": true`; `comandos.md` com a extensão na tabela e uma seção curta; o trecho do método com a linha da seção 2.3.
- A marca trocada nos dois repositórios e a mascote no repositório de identidade (`v0.3.0`).
