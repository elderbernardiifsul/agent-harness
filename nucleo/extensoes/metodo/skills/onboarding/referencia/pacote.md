# Esqueleto do pacote de onboarding

O pacote fica em `docs/onboarding/`. Neste esqueleto estão os arquivos, o conteúdo de cada página, o índice, os acessos, o cofre e a manutenção. O texto das páginas vem das respostas do dono do projeto e dos dois relatórios de `docs/research/onboarding/`. Só dois trechos vêm prontos: a caixa do modelo de PR e o aviso do topo de `acessos.md`.

## Arquivos do pacote

Os passos têm dois dígitos no nome, um arquivo por passo. Passo com pouco conteúdo fica com poucas linhas, sem enchimento.

| Arquivo | Conteúdo |
|---|---|
| `README.md` | Índice: para que serve o pacote, a tabela dos passos na ordem, o aviso de começar o passo 3 logo depois do passo 0, a seção "O que este pacote não é" e a seção "Manutenção" |
| `00-boas-vindas.md` | Meta da primeira semana, roteiro por dia escrito a partir da meta da primeira semana (sugestão), quem decide o quê, como falar com cada pessoa, o que o desenvolvedor novo faz e o que não faz |
| `01-principios.md` | Ponteiro para a seção "Princípios" do `AGENTS.md`; a diferença entre princípio (obrigatório) e método (sugestão) |
| `02-mapa-do-sistema.md` | Ponteiro para `docs/arquitetura/README.md`; tabela "o quê, onde" com o glossário, os ADRs, a wiki, as specs e os planos e as regras das sessões |
| `03-maquina.md` | Itens na ordem do relatório da máquina nova, a conferência final e a seção "Conhecido e ainda não resolvido" |
| `04-metodologia.md` | Ponteiro para `docs/agents/metodo.md` e `docs/agents/sessoes-paralelas.md`; o que o relatório do método mostrou de próprio do projeto |
| `05-trilha-de-leitura.md` | Documentos do domínio na ordem, com o que tirar de cada um e o aviso do que é proposta |
| `06-primeiro-pr.md` | O primeiro ticket; antes do código; frente e ramo; commits; verificação local; abertura do PR; revisão e merge; quem fecha a frente e o ticket depois do merge; o que o desenvolvedor novo nunca faz; a seção "Achados do pacote" |
| `acessos.md` | Tabela de acessos sem valores, com o aviso no topo |
| `cofre.md` | Só em projeto com cofre: o uso do cofre pelo agente |

O projeto pode ter outras páginas de apoio na pasta, ligadas a partir do índice ou de um passo.

## Regras de todas as páginas

- Em cada página, fica citado o ticket da decisão usada.
- O documento que já existe entra como ponteiro, sem cópia do conteúdo: `docs/agents/metodo.md`, `docs/agents/sessoes-paralelas.md`, a arquitetura, o glossário e os ADRs.
- Fato de domínio não é afirmado na página. No lugar do fato, entra o ponteiro para o documento que o contém.
- O planejado não é descrito como existente. O que ainda não existe fica fora, ou entra com a marca de proposta e o ticket.
- Sem resposta na pesquisa, a lacuna fica marcada na página, com o ticket.
- Ponteiro é um link relativo para o documento. Lacuna é uma linha marcada, como `**Lacuna:** <o que falta> (ticket #<n>)`, para ser achada depois.
- Cada passo pode ter uma linha opcional com o endereço de um vídeo. Quando o texto e o vídeo divergem, vale o texto.

## Caminhos citados nas páginas

O `tools/ah doctor` lê como caminho o código inline com barra, sem espaço, cujo primeiro segmento existe na raiz do repositório. Esse caminho precisa existir. Por isso:

- arquivo criado em execução ou ainda planejado fica fora do código inline, e a pasta que existe vai em código inline;
- nome de ramo e rota cujo primeiro segmento coincide com uma pasta da raiz ficam fora do código inline;
- caminho com marcador, como `<data>`, não é conferido.

Os links relativos também são conferidos: o alvo de cada um precisa existir.

## Índice e manutenção

No índice, `docs/onboarding/README.md`, os sete passos ficam ligados em ordem crescente, de `00-` a `06-`. Antes da tabela, fica o aviso: o passo 3 começa logo depois das boas-vindas (passo 0), junto com a leitura dos passos 1 e 2. O motivo também fica no aviso: a instalação demora e não depende da leitura.

Na seção "O que este pacote não é", ficam os ponteiros para o que está em outro lugar: o método, a arquitetura, o glossário e os ADRs.

A seção "Manutenção" tem três partes:

1. o responsável pela manutenção do pacote, com o nome da pessoa (pergunta 12 de `referencia/pesquisa.md`);
2. os gatilhos de atualização: o PR que muda algo citado no pacote, o primeiro PR de cada pessoa nova e o aviso do `tools/ah doctor`;
3. a caixa do modelo de PR.

Caixa do modelo de PR, com o texto pronto:

```markdown
- [ ] Mudou algo citado em `docs/onboarding/`? A página foi atualizada neste PR.
```

## Preparo da máquina

Em `03-maquina.md`, os itens seguem a ordem de instalação do relatório da máquina nova. Cada item tem três partes:

1. o que o clone traz;
2. o que instalar ou pedir, com o comando;
3. "Confira": o comando de verificação e a saída esperada.

A saída esperada de cada "Confira" é copiada da execução real do passo 6 da skill, e não escrita de memória. Quando a saída muda com a versão da ferramenta, a página diz com que versão ela foi vista.

Na conferência de segredo, a saída do comando tem só o nome ou a presença, nunca o valor. Exemplo, da loja: `grep -c '^PAGAMENTO_CHAVE=' .env` conta a linha da variável sem imprimir o valor. Item sem comando de verificação não entra. Depois dos itens, vem uma conferência final: um comando que testa o projeto inteiro, como a suíte de testes. A seção "Conhecido e ainda não resolvido" lista cada problema sabido, com o ticket.

## Itens que vêm de ponteiro

Estes itens entram sem pesquisa, como ponteiro:

| Item | Ponteiro |
|---|---|
| Node e gh para o `tools/ah`, ganchos e o próprio `tools/ah` | `tools/ah doctor`, que confere a instalação do harness |
| Skills e coleções | `tools/ah metodo instalar` |
| Regras de frentes e sessões | `docs/agents/sessoes-paralelas.md` |
| Método de trabalho | `docs/agents/metodo.md` |

A ferramenta que o próprio projeto usa, como o Node dos testes do projeto, não vem de ponteiro: é item do projeto no relatório da máquina nova e em `03-maquina.md`.

## Primeiro PR

Em `06-primeiro-pr.md`, na seção "Achados do pacote", consta que os achados vão num comentário do ticket e, depois, na correção da página no primeiro PR. Sem achado, a nota de que o pacote foi seguido sem correção vai no primeiro PR. O que o desenvolvedor novo nunca faz vem da resposta do dono do projeto (merge, push e publicação, por exemplo).

## Acessos

Em `acessos.md`, a tabela tem cinco colunas: acesso, quem dá, como chega, onde fica na máquina e se entra no git. Nenhuma célula tem valor de segredo. Aviso do topo, com o texto pronto:

```markdown
> Nenhum valor de segredo entra no git, em ticket, em PR nem na conversa. Nesta página estão só o nome de cada acesso e a via por onde ele chega.
```

Exemplo de linha, da loja, em que Carla é a dona do projeto:

| Acesso | Quem dá | Como chega | Onde fica na máquina | Entra no git |
|---|---|---|---|---|
| Chave do serviço de pagamentos | Carla | pelo cofre | variável `PAGAMENTO_CHAVE`, num arquivo ignorado pelo git | não |

## Cofre

A página `cofre.md` só existe em projeto com cofre. O conteúdo vem da pesquisa no próprio projeto, em quatro partes:

1. como o agente confere o acesso sem mostrar valor, por exemplo com um comando que lista os nomes (pergunta 5);
2. o que o agente não faz: ler, imprimir ou copiar valor de segredo;
3. máquina nova: o que pedir, a quem, e a conferência;
4. variável nova: onde cadastrar, quem cadastra e aprova (pergunta 5) e em que página do pacote o nome entra.
