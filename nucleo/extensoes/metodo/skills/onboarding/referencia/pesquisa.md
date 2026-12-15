# Pesquisa do pacote de onboarding

A pesquisa tem duas partes: as perguntas ao dono do projeto e os dois relatórios de `docs/research/onboarding/`. As respostas e os relatórios são a fonte das páginas do pacote. Nenhum valor de segredo é lido, pedido ou anotado na pesquisa. Ao refazer um relatório no mesmo dia, reescreva o mesmo arquivo, porque a versão anterior fica no histórico do git.

## Perguntas ao dono do projeto

Faça as doze perguntas antes dos relatórios. Registre num comentário do ticket da frente cada pergunta com a resposta. Pergunta sem resposta fica no ticket como lacuna, e a lacuna fica marcada na página que depende dela.

| Nº | Assunto | Pergunta | Página que usa a resposta |
|---|---|---|---|
| 1 | Público e meta da primeira semana | Quem lê o pacote, e o que o desenvolvedor novo precisa ter feito no fim da primeira semana? | `00-boas-vindas.md` |
| 2 | Quem decide | Quem decide o quê no projeto (produto, revisão, merge, publicação), e como falar com cada pessoa? | `00-boas-vindas.md` |
| 3 | O que fica só com quem decide | O que o desenvolvedor novo faz sozinho, e o que fica só com quem decide (merge, push, publicação)? | `00-boas-vindas.md`, `06-primeiro-pr.md` |
| 4 | Acessos | Que acessos o desenvolvedor novo recebe, de quem, por onde cada um chega e por onde ele pede cada um? | `acessos.md` |
| 5 | Cofre | O projeto usa um cofre de segredos? Qual, quem dá o acesso, como listar os nomes dos itens sem mostrar valor e quem cadastra variável nova? | `acessos.md`, `cofre.md` |
| 6 | Revisão e merge | No fluxo do PR, quem revisa, quem faz o merge e quem fecha a frente e o ticket depois do merge? O ramo de integração aceita push direto do desenvolvedor novo? | `06-primeiro-pr.md` |
| 7 | Primeiro ticket | Qual é o primeiro ticket do desenvolvedor novo? | `06-primeiro-pr.md` |
| 8 | Trilha de leitura | Que documentos do domínio o desenvolvedor novo lê, e em que ordem? | `05-trilha-de-leitura.md` |
| 9 | Modelo de PR | A caixa do onboarding entra no modelo de PR que existe, ou o modelo é criado? | modelo de PR |
| 10 | Vídeos | Há vídeos de apoio para algum passo? Onde estão? | linha opcional em cada passo |
| 11 | Princípios | O que vale sempre no projeto, para pessoa e para agente, e o que nunca se faz? | seção "Princípios" do `AGENTS.md`, `01-principios.md` |
| 12 | Manutenção | Quem responde pela manutenção do pacote? | `README.md` do pacote, seção "Manutenção" |

O primeiro ticket é escolhido de antemão, com três critérios: pequeno, com teste ligado ao comportamento e longe das partes que todos usam. Quando o dono do projeto não tem um ticket assim, proponha dois ou três candidatos e registre a escolha dele.

Na resposta 5, nenhum valor de segredo entra: só o nome do cofre, a via de acesso, o comando que lista os nomes e quem cadastra variável nova. O harness não escolhe nem instala cofre.

Da resposta 6 sai o fim do ciclo do desenvolvedor novo (`referencia/pacote.md`, seção "Primeiro PR"). Com push direto aceito, ele fecha a própria frente e envia o ramo de integração. Sem push direto, ele passa a frente a quem a fecha. Quando a resposta 3 reserva a quem decide todo push no ramo de integração, a resposta 6 é "não aceita".

A resposta 11 é a base da proposta da seção "Princípios", feita depois do relatório do método (passo 3 do `SKILL.md`).

## Relatório da máquina nova

Arquivo: `docs/research/onboarding/<data>-maquina-nova.md`, com a data no formato 2026-12-14. Escreva o relatório com a skill `research`.

Fontes: os manifestos de dependências, os arquivos de versão de ferramenta, o README, a configuração da CI, os scripts do projeto, o exemplo de variáveis de ambiente e o histórico do git. Em cada linha da tabela, fica a fonte em que o item foi visto.

Confira o relatório num clone novo do repositório, numa pasta temporária, com `AH_ESTADO` apontada para uma pasta vazia. No `tools/ah init` do item "Harness nesta máquina", exporte `AH_ESTADO` no mesmo comando. Faça o clone no ramo de integração: `git clone --branch <ramo de integração> <endereço> <pasta temporária>`. Em `AH_ESTADO` fica o estado local do harness, com a sigla da máquina e as frentes. Ali, o `tools/ah doctor` mostra o que falta numa máquina nova, como a sigla e os ramos locais. Na máquina de quem gera o pacote, esses itens já existem, e a falta não aparece.

Seções, nesta ordem:

1. **Declaração.** Primeira linha do relatório: "Nenhum valor de segredo foi lido nesta pesquisa."
2. **Itens.** Tabela com quatro colunas: item, versão vista, onde está, fonte. A coluna "onde está" tem três valores:
   - repositório: o item vem no clone;
   - máquina: o item é instalado ou pedido à parte;
   - misto: uma parte vem no clone, e outra é instalada ou pedida.
3. **Ordem de instalação.** Lista numerada, com o motivo de cada item que depende de outro.
4. **Lacunas.** Lista numerada do que ficou sem confirmação na pesquisa, com a pergunta para o dono do projeto.

De variável de ambiente, entra só o nome. Exemplo de linhas, da loja:

| Item | Versão vista | Onde está | Fonte |
|---|---|---|---|
| Node | 22.11.0 | máquina | `.nvmrc` |
| Dependências npm | travadas | misto | `package-lock.json` |
| Variável `PAGAMENTO_CHAVE` | não se aplica | máquina | `.env.example` |

Toda ferramenta que a máquina precisa ter (git, Node, gh) é item do relatório, com a versão vista, mesmo quando o `tools/ah doctor` também a confere. Fica fora da pesquisa só a explicação do que é do harness: ganchos, skills, frentes e sessões. No pacote, essa explicação entra como ponteiro (`referencia/pacote.md`, seção "Itens que vêm de ponteiro").

## Relatório do método praticado

Arquivo: `docs/research/onboarding/<data>-metodo-praticado.md`. Escreva o relatório com a skill `research`.

Fontes: o git, os tickets, os planos e specs e o histórico das frentes. As convenções de ramo, commit e PR vêm do histórico do git, e não de suposição.

Seções, nesta ordem:

1. **Resumo.** Cinco linhas sobre como o trabalho anda no projeto.
2. **Ciclos reais.** Um ou dois trabalhos acompanhados do ticket ao merge, com o número do ticket e o hash dos commits.
3. **Skill por etapa.** As skills usadas em cada etapa, com o ticket ou o plano em que o uso aparece.
4. **Princípios.** Cada princípio com a origem: o ticket, o ADR ou a revisão de PR em que ele aparece.
5. **Hábitos.** Cada hábito com a contagem no git e o comando da contagem. Exemplo: commits com prefixo de tipo, contados com `git log --oneline`.
6. **Lacunas e cuidados.** O que ficou sem confirmação na pesquisa e o que costuma dar errado para quem chega.
