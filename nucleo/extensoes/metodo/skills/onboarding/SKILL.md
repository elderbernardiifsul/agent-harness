---
name: onboarding
description: Use quando uma pessoa vai entrar no projeto ou acabou de entrar (desenvolvedor novo), para gerar ou atualizar o pacote de onboarding em docs/onboarding/, ou para acompanhar a entrada do desenvolvedor novo do preparo da máquina ao primeiro PR.
---

# Onboarding de desenvolvedor novo

Resultado esperado: `docs/onboarding/` tem o pacote de onboarding, com um índice e sete passos, do preparo da máquina ao primeiro PR. Em cada página há ponteiros para os documentos que o projeto já tem, sem cópia do conteúdo deles. O desenvolvedor novo segue o pacote com o agente dele até abrir o primeiro PR. O que faltou no pacote é corrigido nesse PR.

A skill tem dois usos. O primeiro é do agente do dono do projeto, a pessoa que responde pelo projeto: gerar ou atualizar o pacote. Na sessão em que o pacote é gerado, o dono do projeto é o desenvolvedor, ou quem ele indicar. O segundo é do agente do desenvolvedor novo: acompanhar a entrada.

Valor de segredo nunca entra no pacote, em ticket, em PR nem na conversa. Do segredo, entram só o nome da variável de ambiente e a via de acesso.

## Gerar ou atualizar o pacote

O trabalho é uma frente comum, na trilha Plano de partida de `docs/agents/metodo.md`. Abra a frente com `tools/ah open` antes do primeiro arquivo. Só o passo 1 é feito na sessão do plano, com o dono do projeto, antes do plano. Os passos 2 a 6 viram tarefas do plano. Quem revisa o plano é o dono do projeto. Sem ele na sessão, comente no ticket da frente o caminho do plano commitado, peça a revisão por lá e não comece a execução sem a resposta.

Na atualização, refaça só o que mudou. As respostas do dono do projeto ficam no ticket da frente que gerou ou atualizou o pacote. Esses tickets ficam listados no índice do pacote. Para achar o que mudou, compare a tabela de perguntas com as respostas registradas em todos esses tickets. Pergunta respondida com lacuna conta como sem resposta. Faça ao dono do projeto cada pergunta sem resposta registrada, e pergunte se alguma resposta registrada mudou. Quando muda a resposta citada como origem de um princípio, leve o princípio ao dono do projeto como proposta. Compare cada página com o esqueleto de `referencia/pacote.md`, e escreva o que está no esqueleto e falta na página. Com um PR aberto que muda `docs/onboarding/`, como o primeiro PR de um desenvolvedor novo, avise o dono do projeto antes de começar. As duas correções caem nas mesmas páginas. Siga o que ele decidir, esperar o merge desse PR ou seguir, e registre a decisão no ticket. Depois, rode a conferência do passo 6 inteira.

1. **Perguntas ao dono do projeto.** Faça as perguntas de `referencia/pesquisa.md`. Registre num comentário do ticket da frente cada pergunta com a resposta. Em cada página, cite o ticket da decisão usada.
2. **Dois relatórios.** Com a skill `research`, escreva em `docs/research/onboarding/` o relatório da máquina nova e o do método praticado. O formato de cada relatório está em `referencia/pesquisa.md`.
3. **Princípios num lugar só.** Os princípios ficam na seção "Princípios" do `AGENTS.md`, fora das marcas do harness. Sem a seção, depois do relatório do método, proponha-a num comentário do ticket, cada princípio com a origem. Parta do relatório e da resposta à pergunta 11 de `referencia/pesquisa.md`. A seção entra no `AGENTS.md` com a resposta do dono do projeto. Sem a resposta, a seção não entra, e `01-principios.md` fica com a lacuna. Com a seção "Princípios" que já existe sem aprovação registrada, leve-a ao dono do projeto como a proposta. Não a apague nem a reescreva sem a resposta.
4. **Páginas.** Escreva as páginas com as skills `documentar` e `escrita`, pelo esqueleto de `referencia/pacote.md`. No mapa do sistema, ponha o ponteiro para `docs/arquitetura/README.md`, mantido com a skill `arquitetura`. Sem `docs/arquitetura/README.md`, marque a lacuna no mapa do sistema e sugira ao desenvolvedor uma frente com a skill `arquitetura`, como na triagem do método. Sem resposta na pesquisa, marque a lacuna na página, sem inventar.
5. **Ligações fora da pasta.** No `README.md` da raiz, aponte para `docs/onboarding/README.md`. No modelo de PR (em geral, `.github/pull_request_template.md`), inclua a caixa do onboarding, cujo texto está em `referencia/pacote.md`.
6. **Conferência.** De dentro do worktree da frente, rode `tools/ah doctor` e corrija cada aviso do item `Pacote de onboarding (metodo)`. Execute cada comando de conferência de `03-maquina.md` e copie a saída real para a página. Quando a conferência depende de acesso ausente nesta máquina, registre-a como não executada, com o motivo. Confira o item "Harness nesta máquina" no clone novo descrito em `referencia/pesquisa.md`, e não no worktree da frente. No worktree, a máquina já está preparada, e a saída copiada sairia errada. No clone novo, siga o item com `AH_ESTADO` apontada para uma pasta vazia, no mesmo comando: `AH_ESTADO=<pasta vazia> tools/ah init --sigla <sigla>`. Sem `AH_ESTADO`, o `tools/ah init` troca a sigla da máquina de quem gera o pacote. Rode as outras conferências de `03-maquina.md` no mesmo clone novo, com a mesma `AH_ESTADO`. Antes de registrar o comando e a saída na página, no ticket ou no PR, confira que a saída está sem valor de segredo. Leia o `git diff` da frente à procura de valor de segredo.

Critério de pronto:

- as respostas do dono do projeto estão no ticket da frente;
- os dois relatórios estão em `docs/research/onboarding/`;
- a seção "Princípios" do `AGENTS.md` é o texto que vale, e no relatório do método fica a origem de cada princípio;
- as páginas do pacote não repetem os princípios, e `01-principios.md` tem o ponteiro para a seção;
- as páginas seguem o esqueleto de `referencia/pacote.md`;
- o `README.md` da raiz tem o ponteiro para o pacote, e o modelo de PR tem a caixa do onboarding;
- o item `Pacote de onboarding (metodo)` do `tools/ah doctor` está sem aviso;
- cada comando de conferência de `03-maquina.md` foi executado, ou está registrado como não executado, com o motivo;
- o comando e a saída de cada conferência executada estão no ticket ou no PR;
- o `git diff` da frente não tem valor de segredo;
- na revisão da skill `documentar`, a resposta é "não" para a pergunta "alguma página afirma fato de domínio ou descreve o planejado como existente?".

## Acompanhar a entrada do desenvolvedor novo

Antes de concluir que o pacote não existe, confira o ramo do checkout. Sem `.harness/config.json`, o clone pode estar no ramo padrão do remoto, sem o harness. Nesse caso, rode `git fetch` e procure o ramo de integração entre os ramos de `git branch -r`. É o ramo em que `git ls-tree <remoto>/<ramo> .harness/config.json` imprime uma linha. Com mais de um ramo assim, o ramo de integração é o `git.base` lido com `git show <remoto>/<ramo>:.harness/config.json`. Troque para ele com `git switch <ramo>`. Com o harness presente, o ramo de integração é o `git.base` de `.harness/config.json`. Sem `docs/onboarding/README.md` no ramo de integração, o pacote ainda não existe. Avise o desenvolvedor novo e sugira que o dono do projeto gere o pacote, como em "Gerar ou atualizar o pacote".

1. Leia o índice, `docs/onboarding/README.md`, e as boas-vindas (passo 0). Logo depois do passo 0, comece o preparo da máquina (passo 3) junto com a leitura dos passos 1 e 2. A ordem tem um motivo: a instalação demora e não depende da leitura.
2. No passo 3, execute a conferência de cada item. Antes de mostrar o comando e a saída ao desenvolvedor novo, confira que a saída está sem valor de segredo. Anote na lista de achados do pacote cada conferência que falhou e cada instrução errada ou ausente. A lista fica na conversa até o passo 4 desta seção, em que a frente abre. Não edite página do pacote antes de a frente abrir.
3. Para segredo, peça o acesso pela via de `docs/onboarding/acessos.md`. Nunca peça, cole nem repita o valor na conversa.
4. Depois da máquina, siga os passos 4 a 6 do pacote, na ordem do índice. No passo 6 do pacote, abra a frente do primeiro ticket com `tools/ah open <nome> --tickets <número>`, como em qualquer trabalho. Registre a lista de achados num comentário do ticket.
5. No primeiro PR, inclua a correção de cada achado na página do pacote. Faça as correções do pacote num commit próprio, na frente do primeiro ticket, mesmo quando a trilha é Um commit. Sem achado, escreva no PR que o pacote foi seguido sem correção.

O trabalho do desenvolvedor novo vai até o PR aberto. O merge fica com quem decide, mesmo que o último passo da trilha mande integrar. Em `06-primeiro-pr.md` está qual dos dois fins de ciclo vale no projeto:

- **O ramo de integração aceita push direto do desenvolvedor novo.** Depois do merge, atualize o ramo de integração no checkout principal, com `git pull`. Em seguida, rode ali `tools/ah close <nome> --resumo "<o que o ticket entregou>"`. Sem `--resumo`, a linha do histórico e o comentário de fechamento levam o título do último commit do ramo. Esse commit pode ser o das correções do pacote. O `tools/ah close` grava a linha do histórico num commit no ramo de integração. Em seguida, envie o ramo de integração: `git push <remoto> <ramo de integração>`. Se o remoto recusar o envio, não force: avise quem faz o merge de que o commit está só nesta máquina.
- **O ramo de integração não aceita.** Logo depois de abrir o PR, rode `tools/ah handoff <nome>`. Desde o `tools/ah handoff`, a frente fica como passada na máquina do desenvolvedor novo. Quem fecha a frente a retoma com `tools/ah open <nome>` antes do merge, faz o merge e roda `tools/ah close <nome>`. Depois desse fechamento, atualize o ramo de integração. Em seguida, rode `tools/ah close <nome>` nesta máquina: ele tira só o registro e o worktree daqui.

Critério de pronto:

- a conferência final de `03-maquina.md` passou, com o comando e a saída mostrados ao desenvolvedor novo;
- a lista de achados está no ticket;
- o primeiro PR foi aberto com os achados corrigidos no pacote, num commit próprio, ou com a nota de que o pacote foi seguido sem correção.
