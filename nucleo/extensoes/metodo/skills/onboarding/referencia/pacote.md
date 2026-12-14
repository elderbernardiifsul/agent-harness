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
| `04-metodologia.md` | Ponteiro para `docs/agents/metodo.md` e `docs/agents/sessoes-paralelas.md`; o que é próprio do projeto no relatório do método, com a data do relatório |
| `05-trilha-de-leitura.md` | Documentos do domínio na ordem, com o que tirar de cada um e o aviso do que é proposta |
| `06-primeiro-pr.md` | O primeiro ticket; antes do código; frente e ramo; commits; verificação local; abertura do PR; revisão e merge; quem faz o merge e qual dos dois fins de ciclo vale no projeto; o que o desenvolvedor novo nunca faz; a seção "Achados do pacote" |
| `acessos.md` | Tabela de acessos sem valores, com o aviso no topo |
| `cofre.md` | Só em projeto com cofre: o uso do cofre pelo agente |

O projeto pode ter outras páginas de apoio, ligadas a partir do índice ou de um passo. A página de apoio fica na própria pasta, sem subpasta: o `tools/ah doctor` não lê subpasta de `docs/onboarding/`.

## Regras de todas as páginas

- Em cada página, fica citado o ticket da decisão usada.
- O documento que já existe entra como ponteiro, sem cópia do conteúdo: `docs/agents/metodo.md`, `docs/agents/sessoes-paralelas.md`, a arquitetura, o glossário e os ADRs.
- Fato de domínio não é afirmado na página. No lugar do fato, entra o ponteiro para o documento que o contém.
- O planejado não é descrito como existente. O que ainda não existe fica fora, ou entra com a marca de proposta e o ticket.
- Sem resposta na pesquisa, a lacuna fica marcada na página, com o ticket.
- Ponteiro é um link relativo para o documento. Lacuna é uma linha marcada, como `**Lacuna:** <o que falta> (ticket #<n>)`, para ser achada depois.
- O endereço do repositório vai sempre com o ramo de integração, como em `git clone --branch <ramo de integração> <endereço>`. Vale também para o convite ao desenvolvedor novo.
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

A seção "Manutenção" tem quatro partes:

1. o responsável pela manutenção do pacote, com o nome da pessoa (pergunta 12 de `referencia/pesquisa.md`);
2. os gatilhos de atualização: o PR que muda algo citado no pacote, o primeiro PR de cada pessoa nova, o aviso do `tools/ah doctor` e a atualização do harness no projeto, que muda o commit do item "Harness nesta máquina";
3. a caixa do modelo de PR;
4. os tickets das frentes que geraram ou atualizaram o pacote, onde estão as respostas do dono do projeto.

Caixa do modelo de PR, com o texto pronto:

```markdown
- [ ] Mudou algo citado em `docs/onboarding/`? A página foi atualizada neste PR.
```

## Preparo da máquina

Em `03-maquina.md`, os itens seguem a ordem de instalação do relatório da máquina nova. Toda ferramenta que a máquina precisa ter (git, Node e gh) é item da página, com a instalação, a entrada na conta quando houver (`gh auth login`) e a conferência. O clone do repositório também é item da página, feito no ramo de integração: `git clone --branch <ramo de integração> <endereço>`. Sem o ramo, o clone fica no ramo padrão do remoto, que pode não ter o que está só no ramo de integração. Na página, troque os marcadores pelos nomes do projeto. Nos dois endereços da página, o do repositório do projeto e o do agent-harness, escreva o endereço sem usuário, senha ou token. Com credencial no endereço, escreva só o endereço limpo. Cada item tem três partes:

1. o que já vem no clone;
2. o que instalar ou pedir, com o comando;
3. "Confira": o comando de verificação e a saída esperada.

A saída esperada de cada "Confira" é copiada da execução real do passo 6 da skill, e não escrita de memória. Quando a saída muda com a versão da ferramenta, fica na página a versão com que ela foi vista. Quando o item pode esperar um acesso, como a chave do cofre, no "Confira" fica também a saída vista durante a espera.

Na conferência de segredo, a saída do comando tem só o nome ou a presença, nunca o valor. Exemplo, da loja: `grep -c '^PAGAMENTO_CHAVE=' .env` conta a linha da variável sem imprimir o valor. Todo item tem conferência. O item para o qual não há comando de verificação fica na página com a lacuna marcada. Depois dos itens, vem uma conferência final: um comando que testa o projeto inteiro, como a suíte de testes. Na seção "Conhecido e ainda não resolvido" fica cada problema sabido, com o ticket.

### Harness nesta máquina

O item fixo "Harness nesta máquina" vem logo depois do clone do repositório. Num clone novo, o `tools/ah doctor` falha até esse item: faltam a sigla da máquina e os ramos locais. O `tools/ah init` recusa na cópia instalada, porque o `ah init` roda a partir de um clone do agent-harness no commit do projeto.

Escreva o item com o endereço e o commit por extenso. Na página, troque `<endereço>` e `<commit>` dos passos abaixo pelos valores. Onde achar os dois:

- o commit está no campo commit de `.harness/nucleo/MANIFEST.json`;
- o endereço não fica registrado no projeto. Escreva o endereço de onde a máquina de quem gera o pacote trouxe o harness. Ele sai de `git -C <origem> remote get-url origin`. A `<origem>` é o campo clone de `<estado>/<projeto>/origem.json`. O `<estado>` é a pasta de `AH_ESTADO` ou, sem ela, a pasta de estado padrão da máquina, descrita na skill `preparar-projeto`. Sem esse registro, use o endereço que está na mesma skill;
- quando o endereço só vale na máquina de quem gera o pacote, como um caminho local, pergunte ao dono do projeto. Pergunte também quando o endereço não é o que a equipe usa. Registre a resposta no ticket.

A sigla é da máquina, e não do projeto: a máquina que já usa o harness em outro projeto já tem sigla. Escreva no item que a falta da sigla aparece como falha no `tools/ah doctor`. Sem essa falha, o desenvolvedor novo roda o `ah init` sem `--sigla`, e o `ah init` mantém a sigla gravada na máquina. Não fixe a sigla na página. Escreva no item que o desenvolvedor novo escolhe a sigla: de 2 a 4 letras minúsculas, ainda não usadas em `docs/agents/historico-das-frentes.md`. O histórico só tem a sigla de quem já fechou frente. Por isso, escreva também que o desenvolvedor novo confere a sigla com o dono do projeto quando há outra pessoa nova sem frente fechada. O `tools/ah doctor` acusa o choque de sigla pelo histórico. Exemplo, só neste texto: Ana Souza, a desenvolvedora nova, usaria `--sigla as`.

Passos do item, para o desenvolvedor novo:

1. Baixe o agent-harness fora do projeto: `git clone <endereço> <cache>`, com a `<cache>` em `${XDG_CACHE_HOME:-$HOME/.cache}/agent-harness/<12 primeiros caracteres do commit>`. Com a `<cache>` já presente, pule o clone.
2. Ponha o clone no commit do projeto: `git -C <cache> checkout --detach <commit>`. Com outro commit, o `ah init` muda arquivos do projeto. Se o commit não existe nesse endereço, pare e fale com o dono do projeto.
3. Na pasta do projeto, rode `node <cache>/nucleo/bin/ah.mjs init --sigla <sigla> --sem-protecao`. Sem a falha da sigla no `tools/ah doctor`, rode o mesmo comando sem `--sigla <sigla>`. Use `--sem-protecao`: a proteção dos ramos no servidor é do dono do projeto, e não da conta de quem chega. Resultado esperado: código 0, sem "Não sobrescrevi" na saída. Os ramos locais em "Criei" dependem do que o clone já tem, e pode faltar só um. A saída pode ter outras linhas, como a da CI. Com "Não sobrescrevi" na saída, ou com outro código, não rode `ah init --sobrescrever`: pare e fale com o dono do projeto.
4. Confira: `git status --short` sai vazio, e o `tools/ah doctor` termina sem falha.

O item do `tools/ah doctor` exige zero falha. Aviso que depende de decisão do dono do projeto vai para "Conhecido e ainda não resolvido", com o ticket. Ali fica a nota de que o desenvolvedor novo não segue o "Faça" desse aviso.

## Itens que vêm de ponteiro

A explicação do que é do harness entra sem pesquisa, como ponteiro, sem repetir o documento apontado:

| Item | Ponteiro |
|---|---|
| Ganchos | `tools/ah doctor`, que confere os ganchos; a instalação na máquina fica no item "Harness nesta máquina" |
| Skills e coleções | `tools/ah metodo instalar` |
| Regras de frentes e sessões | `docs/agents/sessoes-paralelas.md` |
| Método de trabalho | `docs/agents/metodo.md` |

Ferramenta não vem de ponteiro: git, Node e gh são itens de `03-maquina.md`, mesmo quando o `tools/ah doctor` também os confere. A instalação e a entrada na conta não estão na saída do `tools/ah doctor`.

As skills vêm no clone do repositório, já instaladas: o desenvolvedor novo não roda `tools/ah metodo instalar`, que fica com o dono do projeto.

## Metodologia

O que vem do relatório do método entra em `04-metodologia.md` com a data do relatório. Contagem que muda a cada commit, como o número de commits ou de frentes, fica no relatório, e a página aponta para ele.

## Primeiro PR

Em `06-primeiro-pr.md`, na seção "Achados do pacote", consta que os achados vão num comentário do ticket e, depois, na correção da página no primeiro PR. Sem achado, a nota de que o pacote foi seguido sem correção vai no primeiro PR. O que o desenvolvedor novo nunca faz vem da resposta do dono do projeto (merge, push e publicação, por exemplo).

A trilha é escolhida pelo agente e dita ao desenvolvedor, como em `docs/agents/metodo.md`: a página aponta para o método, sem outra descrição da escolha. O formato de commit e de nome de ramo é copiado do `git log` e da configuração do projeto, e nunca inventado. Pela resposta 6 do dono do projeto, ficam na página quem faz o merge e quem fecha a frente e o ticket depois do merge. O `tools/ah close` não fecha o ticket: fica na página também quem o fecha à parte. O trabalho do desenvolvedor novo vai até o PR aberto. Fica na página qual dos dois fins de ciclo vale, com os comandos:

- padrão: depois do merge feito por quem decide, o desenvolvedor novo atualiza o ramo de integração e roda `tools/ah close <nome> --resumo "<o que o ticket entregou>"` na frente dele. Sem `--resumo`, a linha do histórico leva o título do último commit do ramo, que pode ser o das correções do pacote. O `tools/ah close` grava a linha do histórico num commit no ramo de integração, e fica na página quem envia esse commit ao remoto;
- outra pessoa fecha a frente: o desenvolvedor novo roda `tools/ah handoff <nome>` depois de abrir o PR. Essa pessoa retoma a frente com `tools/ah open <nome>` antes do merge e a fecha com `tools/ah close <nome>`.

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
