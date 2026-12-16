# Manual do método: levantamento refeito na 0.7.0 e questões para o autor

Data: 15/12/2026. Origem: issue #5. Versão conferida: 0.7.0 (`897dd96`).

**Situação: decidido.** O autor respondeu às sete questões da seção 4 em 15/12/2026. Só a 4 saiu diferente da recomendação do agente.

## 1. Condições de retomada

| Condição da issue | Situação |
|---|---|
| Versão beta candidata a lançamento publicada com tag | Cumprida: `v0.7.0` |
| Revisão do `metodo.md` integrada à `dev` | Cumprida em 04/12/2026 (`f63eea6`) |
| Issues #1, #2 e #4 com decisão registrada | Cumprida: as três foram feitas e fechadas |
| Escopo de segurança e de implantação decidido | Cumprida: [desenho da beta](2026-12-15-beta-design.md), seções 3 e 4 |

O autor informou em 15/12/2026 que a beta já foi usada para iniciar um projeto e seguir parte do desenvolvimento, com aprovação até esse ponto. O projeto não está nesta máquina. Por isso, não foi conferido aqui quais etapas foram exercitadas.

## 2. Situação por etapa na 0.7.0

Só as linhas que mudaram em relação à tabela da issue, feita na 0.4.0. As demais continuam prontas, com a mesma fonte.

| Cap. | Etapa | O que mudou | Fonte | Situação |
|---|---|---|---|---|
| 13 | Instalação e preparação | `tools/ah init` na cópia instalada prepara só a máquina. O `init` adota a `dev` de um repositório sem `develop`. `--agentes nenhum` atende o projeto só de Codex ou OpenCode | `comandos.md`, `init` | Pronta |
| 18 e 19 | Decisões e spec | O `grilling` é o levantamento de requisitos, e o agente registra as decisões no ticket. O `brainstorming` é a preparação da spec | `metodo.md`, "Spec e plano" | Pronta |
| 21 | Abertura da frente | O ramo de integração é `develop`, e o prefixo é `feature/`. Projeto anterior à 0.5.0 mantém `dev` e `feat/` | `comandos.md`, `init`, "Nomes dos ramos" | Pronta |
| 27 | Integração e fechamento | O `close` reconhece a frente integrada por PR, inclusive por squash, e confere no servidor se o ramo remoto existe | `comandos.md`, `close` | Pronta |
| 28 | Passagem e retomada | O `sweep` lista as cópias órfãs de registros, e o `--reparar` leva ao ticket o que faltou | `comandos.md`, `sweep` e `registros` | Pronta |
| 30 | Documentação de arquitetura | Skill `arquitetura` e item `Caminhos da arquitetura` do `doctor` | `skills/arquitetura/`; `comandos.md`, `metodo` | Pronta |
| 31 | Segredos e segurança | Skill `seguranca`, com revisão por frente; `ci.comandoDeSeguranca`; regra do texto externo | `skills/seguranca/`; `metodo.md`, "Segurança" | Pronta. A skill não foi ensaiada por um agente |
| 32 | CI e publicação | A proteção de ramo exige as verificações do `ah-ci.yml` que têm comando | `comandos.md`, `init`, "CI exigida" | Pronta. Não conferida num repositório real |
| 33 | Implantação | Fora do harness. A fronteira é o merge em `main` | `comandos.md`, "Publicação" | Fronteira decidida |
| 34 | Onboarding | Skill `onboarding`, pacote `docs/onboarding/` e item do `doctor` | `skills/onboarding/`; registro da #2 | Pronta |
| 35 | Registros e números | Sem mudança: dado local, sem custo em tokens ou em horas | `comandos.md`, "Números do registro" | Parcial |
| 37 | Extensão e adaptação | Sem mudança nos adaptadores: Claude Code e Antigravity | `docs/agentes/` | Parcial: Codex e OpenCode sem adaptador |

Os dois fatos da 0.4.0 citados na issue para os capítulos 31 e 32 deixaram de valer. A CI pode ser exigida, e o modelo tem um segundo trabalho, o de segurança. Continua verdade que a proteção não pede aprovação de revisor.

Três assuntos do método não têm capítulo na estrutura da issue:

| Assunto | Lugar proposto |
|---|---|
| Documentação e escrita (skills `documentar` e `escrita`) | Capítulo 30, com o nome "Documentação do projeto e da arquitetura" |
| Depuração (`systematic-debugging`) | Capítulo 22 |
| Banco, porta e número de migração por frente (extensões `recursos`, `ambiente` e `migracao`) | Capítulo 23 |

## 3. Levantamento pendente da issue, item a item

| Item | Situação |
|---|---|
| Números do projeto de origem | Entram como relato do autor (questão 5) |
| Números de `ah board --numeros` num projeto real | Pendente: o projeto da beta está em outra máquina. O comando é `tools/ah board --numeros --json`, na pasta dele |
| Custo em tokens e em horas, por trilha | Adiado: o harness não mede. O capítulo 35 registra a lacuna |
| Resumo dos ensaios com agente real | Fontes localizadas: `docs/referencia/ensaio-*.md`, o registro da fatia 1, o da fatia 5 e o da #2. O resumo é escrito com o capítulo 38 |
| Saídas reais para os exemplos | O gerador estava quebrado desde a 0.5.0 e foi consertado (abaixo). Cada capítulo gera as suas num laboratório |
| Segurança, CI, implantação, #1 e #2 | Decididas |
| Adaptador só do Claude Code nos textos | `capacidades-por-agente.md` já estava certo. `modelos/agents-trecho.md` foi corrigido nesta frente |
| `antigravity` recusado pela extensão `metodo` | Resolvido na 0.5.0. As skills vão para `.agents/skills/` |
| Contagem de itens do `doctor` na aula | A referência diz até 29. O material da aula descreve a versão da época e não serve de fonte para o manual |
| Contradições do desenho do núcleo | O desenho fica como histórico. A fonte do manual é a referência da versão |
| `metodo.md` revisto só num ramo | Resolvido |
| Quatro diagramas | Pendentes: feitos com os capítulos 10, 11, 21 e 32 |
| Fontes com "achado a conferir" ou "não conferida" | Pendentes: lidas na origem quando o capítulo que as cita é escrito |

### Defeitos achados no levantamento

1. **Demonstração do laboratório.** O `capturar.sh`, indicado no README como o jeito mais rápido de ver o harness, ainda usava `dev` e `feat/`. Nenhuma frente abria, e o script saía com código 0. Foi consertado, e `teste/demonstracao.test.mjs` confere o código dos 22 passos. As saídas gravadas do vídeo não mudaram.
2. **Trecho do `AGENTS.md`.** O texto instalado nos projetos dizia que as travas só valem no Claude Code. O Antigravity foi acrescentado.
3. **Regra do texto de ticket.** No `metodo.md`, os tickets do grupo são instrução, e só o texto de fora do grupo é dado. Na skill `orquestrar` (`SKILL.md` e `executor.md`), todo texto de ticket era dado. Com a decisão do autor (questão 7), a skill segue o `metodo.md` e diz como conferir o acesso: o `authorAssociation` do GitHub, o mesmo critério de `nucleo/lib/reserva.mjs`.

## 4. Questões decididas pelo autor

| # | Questão | Decisão | Motivo |
|---|---|---|---|
| 1 | Local, e o que acontece com `docs/estudo/` | `docs/manual/`. O guia de estudo permanece, como leitura do código | Os dois têm leitores diferentes: quem adota o método e quem estuda o código |
| 2 | Público e tratamento | A lista da issue, em terceira pessoa. Imperativo só nos comandos da seção "Conferência" | É a decisão da #4 para procedimento |
| 3 | Tamanho da Parte 1 | Um capítulo só, com uma seção por desafio e o quadro de correspondência | A evidência de cada desafio volta na "Fundamentação" da etapa. Oito capítulos a repetiriam |
| 4 | Norma de referências | Links no texto: o nome da fonte com o endereço. Sem ABNT | Decisão do autor, contra a recomendação do agente (ABNT NBR 6023). É a forma dos outros documentos do repositório |
| 5 | Números do projeto de origem | Entram como relato do autor, com essa indicação. Os do projeto da beta são acrescentados quando existirem | A fonte primária não pode ser citada |
| 6 | Publicação | Só Markdown no repositório. O GitHub Pages fica para depois do texto revisto | O gerador de livro da identidade parte de capítulos em HTML escritos à mão e não lê Markdown |
| 7 | Regra do texto de ticket na `orquestrar` | Vale a do `metodo.md`: ticket do grupo diz o que fazer, e texto de quem não tem acesso ao repositório é dado | Duas regras contrárias no mesmo projeto deixam o agente escolher |

As questões "Etapas ausentes" e "Escopo de segurança e de implantação" da issue estão resolvidas pela beta. O capítulo 33 é curto e descreve a fronteira.

## 5. Ordem de escrita proposta

1. **Capítulo-piloto: 21, "Abertura da frente".** Ele usa todas as seções do modelo, tem comando para conferir, e das fontes só falta ler o *Accelerate*. O autor aprova o formato antes dos demais.
2. Parte 2, com os diagramas do fluxo e dos papéis, porque os capítulos de etapa remetem a ela.
3. Parte 3, em lotes, cada um com revisão independente: 13 a 20, 22 a 28, 29 a 35.
4. Parte 1, com os desafios ligados às etapas já escritas.
5. Parte 4, apêndices e remissões no README e no guia de estudo.
6. Leitura de prova por duas pessoas do público.

## 6. Registro do capítulo-piloto (15/12/2026)

- Texto: `docs/manual/abertura-da-frente.md`, com o índice em `docs/manual/README.md`. Os arquivos não levam número no nome. A ordem fica só no índice. Com a Parte 1 num capítulo só, "Abertura da frente" é o capítulo 10 do índice, e não mais o 21.
- Ordem mudada em relação à issue: a abertura vem logo depois da escolha da trilha, porque a spec e o plano são escritos dentro da frente.
- As saídas são de um laboratório com a 0.7.1, duas pastas de estado e o `gh` falso.
- Fontes lidas na origem em 15/12/2026: DORA, documentação do Git e do Claude Code. De Ogenrwot e Businge e de Xia, Wu e Park, só o resumo foi lido, e isso está no texto.
- Vasilescu et al. (2015) trata do efeito da integração contínua, e não de ramo curto. A fonte passa ao capítulo de integração contínua. *Accelerate* e Shahin et al. não foram usados.
- Revisão independente de fatos e de escrita, com 19 achados (12 de fato e 7 de escrita). Todos foram tratados. Os mais graves: o texto dizia que toda abertura reserva ticket, omitia as travas T1 e T2 e dava a entender que os testes sempre rodam depois da integração.
- A varredura de termos recusava o endereço dos artigos, porque um termo curto da lista aparece nele por acaso. Com a aprovação do autor, `ferramentas/varre-termos.mjs` ignora só o endereço completo de um artigo. O resto da linha continua conferido.
- O autor aprovou o formato em 15/12/2026 e pediu a aplicação da skill `escrita` nos capítulos.

## 7. Registro da Parte 2 (15/12/2026)

- Textos: `docs/manual/principios.md`, `papeis.md`, `fluxo-completo.md` e `artefatos.md`, escritos com a skill `escrita`.
- O glossário (`docs/manual/glossario.md`), previsto como apêndice, foi adiantado. Os quatro capítulos apontam para ele, em vez de repetir as definições. O capítulo-piloto mantém a própria tabela de termos, na forma aprovada pelo autor.
- Revisão independente, com as regras 2 a 7 e 9 e a lista da regra 8: 4 achados graves, 12 médios e 16 leves, todos tratados. Os graves:
  - o princípio da frente única aparecia como garantido pelas travas, e o trabalho sem frente não é recusado;
  - a fundamentação contava errado os princípios sem fonte;
  - a abertura do fluxo dizia que todo trabalho passa pela triagem e termina em integração;
  - no Codex e no OpenCode, o texto omitia as recusas dos comandos `tools/ah`.
- As saídas são de um laboratório com a 0.7.1, sem remoto e com o `gh` falso. As linhas do histórico, no capítulo do fluxo, têm valores inventados, e isso está no texto.
- Dos três artigos citados (Gloaguen et al., Lulla et al. e Cemri et al.), só o resumo serviu de fonte, e isso está no texto.
- Fonte a considerar no capítulo da documentação: a página de boas práticas do Claude Code desaconselha descrever a arquitetura no `CLAUDE.md`. O capítulo dos artefatos registra a diferença em relação à skill `arquitetura`.
- Segunda revisão independente em 16/12/2026, antes da 0.7.2, com o capítulo-piloto e o glossário: 5 achados médios e 10 leves, todos tratados. O principal: no capítulo-piloto, continuava a omissão das recusas dos comandos `tools/ah` no Codex e no OpenCode.
- Falta o teste de leitura com duas pessoas do público.

## 8. Registro do primeiro lote da Parte 3 (16/12/2026)

- Textos: `docs/manual/instalacao.md`, `identidade-visual.md`, `triagem.md`, `escolha-da-trilha.md`, `investigacao.md`, `decisoes-e-vocabulario.md`, `spec.md` e `plano.md`, capítulos 6 a 9 e 11 a 14 do índice, escritos com a skill `escrita`. O glossário ganhou 14 termos.
- As saídas do harness são de um laboratório com a 0.7.2 e o `gh` falso. A identidade foi criada de uma cópia do modelo real. Conversas, planos e descrições de ticket são inventados, e isso está no texto. Os comandos que consultam tickets no GitHub real não foram executados.
- Fontes lidas na origem em 16/12/2026. De Liu et al., Méndez Fernández et al., Menzies et al., Agarwal et al. e Hill, o texto completo foi baixado, e as passagens citadas foram conferidas nele. De Kudrjavets et al., só o resumo foi lido, e isso está no texto. Buchgeher et al. não foi obtido e não é citado.
- Evidência contrária mantida no texto: Hill não encontrou redução de defeitos com spec, e Menzies et al. não confirmaram que corrigir tarde custa mais. O capítulo da spec apresenta o recorte do método como decisão do autor do harness.
- Revisão independente de fatos e de escrita: 2 achados graves, 10 médios e 14 leves, todos tratados. Os graves:
  - o texto mandava repetir o `init` sem dizer que é o da pasta de origem. O `tools/ah init` não aplica a proteção nem liga a CI;
  - o comando de conferência da spec aceitava uma spec antiga como se fosse a nova.
- O exemplo do `metodo instalar` em `docs/referencia/comandos.md` tinha a contagem antiga de skills (1 e 7) e foi corrigido para 6 e 8.
- Duas lacunas do método, descritas nos capítulos e sem mudança no `metodo.md`, porque a regra é decisão do autor:
  - em que frente é commitado o `.out-of-scope/`, gravado pela skill `triage`;
  - o destino do relatório de pesquisa pedido por um mapa. A skill `wayfinder` usa um ramo que nunca é integrado, e o `metodo.md` usa `docs/research/` numa frente.
- Falta o teste de leitura com duas pessoas do público.

## 9. Registro do segundo lote da Parte 3 (16/12/2026)

- Textos: `docs/manual/execucao.md`, `sessoes-em-paralelo.md`, `orquestracao.md`, `revisao-do-codigo.md`, `verificacao.md`, `integracao-e-fechamento.md`, `passagem-e-retomada.md` e `conhecimento-do-projeto.md`, capítulos 15 a 22 do índice, escritos com a skill `escrita`. O glossário ganhou 24 termos.
- As saídas do harness são de um laboratório com a 0.7.2, o `gh` falso, várias sessões de terminal e um segundo clone no papel de outra máquina. Ticket de decisões, achados de revisão, comentário de verificação e artigo da wiki são inventados, e isso está no texto.
- Fontes lidas na origem em 16/12/2026. De Mathews e Nagappan, Bacchelli e Bird, Sadowski et al., Wang et al. e Avelino et al., as passagens citadas foram conferidas no texto completo. De Fucci et al., Cihan et al., Cemri et al., Xia et al. e Ogenrwot e Businge, o texto usa só o resumo, e isso está nas tabelas.
- Evidência contrária mantida no texto: Fucci et al. não encontraram influência importante da ordem entre teste e código, a nota do METR mostra que teste verde não garante o merge, e o relato do Google sobre a wiki interna pesa contra uma wiki sem responsável.
- Duas revisões independentes, uma de fatos e outra de fontes e escrita. A de fontes apontou dois achados graves, os dois em `revisao-do-codigo.md`: uma frase atribuída à documentação do Claude Code que não está nela, e uma conclusão que os estudos citados não sustentam. A de fatos não teve achado grave. Os achados das duas foram conferidos e tratados.
- Lacunas e defeitos do harness encontrados e não tratados, porque este lote só muda o manual:
  - o `metodo.md` e o `sessoes-paralelas.md` não mandam atualizar o ramo de integração (`git pull origin <base>`) antes da reintegração. Com outra máquina adiantada, o push é recusado depois do merge. O capítulo da integração já descreve o passo. A mudança do método é decisão do autor;
  - a lista de superfícies de segurança do `metodo.md` não tem "Configuração e CI", que está na skill `seguranca`;
  - o `metodo.md` chama as linhas `Ruling:` de decisões do revisor. Na skill, elas são da sessão que conduz a execução;
  - no `close`, o aviso `Wiki: a frente mudou fonte(s) sem ingestão` sai também quando a mudança veio de outra frente, já integrada (`nucleo/extensoes/wiki/extensao.mjs`, `antesDeFechar`);
  - `tools/ah board | head` termina com o erro `EPIPE` do Node, com a pilha na tela.
- Não conferidos: gancho e `/clear` dentro de um agente real, GitHub real, duas máquinas de verdade, macOS e Windows.
- Falta o teste de leitura com duas pessoas do público.

## 10. Registro do terceiro lote da Parte 3 (16/12/2026)

- Textos: `docs/manual/documentacao-do-projeto.md`, `seguranca.md`, `integracao-continua-e-publicacao.md`, `fronteira-da-implantacao.md`, `onboarding.md` e `registros-e-numeros.md`, capítulos 23 a 28 do índice, escritos com a skill `escrita`. O glossário ganhou 20 termos. Com este lote, a Parte 3 está completa.
- As saídas são de um laboratório com a 0.7.2. A proteção de ramo foi ensaiada com um `gh` simulado, que guarda a proteção num arquivo. A busca de segredos e de dependências usou o gitleaks 8.30.1 e o `npm audit`, que consultou o registro do npm com a lista de pacotes da loja fictícia. Os números do período são do registro de exemplo dos testes. Achado de segurança, procedimento de reversão e regras de produção são inventados, e isso está no texto.
- Fontes lidas na origem em 16/12/2026. De Tan, Wagner e Treude, Perry et al., Ju et al. e Becker et al., as passagens citadas foram conferidas no texto completo. De Spracklen et al. e Meli, McNiece e Reaves, o texto usa só o resumo, e isso está nas tabelas.
- O capítulo da implantação é curto, como decidido na seção 4 deste levantamento. A lista de perguntas do procedimento é sugestão do manual, sem fonte, e isso está nos limites dele.
- Duas revisões independentes, uma de fatos e outra de fontes e escrita. A de fatos apontou um achado grave: o comando de publicação falhava fora de um terminal interativo. A de fontes não teve achado grave. Os achados das duas foram conferidos. Os que procediam foram tratados.
- Defeitos do harness encontrados e não tratados, porque este lote só muda o manual:
  - `docs/referencia/comandos.md` ("Publicação") e `modelos/sessoes-paralelas.md` ("Fluxo de ramos") mandam rodar `gh pr merge <número>` sem `--merge`, `--squash` ou `--rebase`. Fora de um terminal interativo, o `gh` 2.107.0 recusa. A mensagem foi lida no binário, sem execução contra o GitHub. A mudança no modelo pede hash novo em `SESSOES_PUBLICADAS`;
  - com o `ah-ci.yml` personalizado, a exigência já gravada no GitHub continua. Um trabalho renomeado deixa o pull request à espera do nome antigo, e o `doctor` não avisa. A seção "CI exigida" de `comandos.md` diz só que nada é exigido;
  - o gitleaks 8.30.1 acusa como segredo o hash de `resumo.mjs` em `.harness/nucleo/MANIFEST.json`. Todo projeto que usa essa ferramenta encontra o mesmo falso positivo, e a exceção por commit precisa ser refeita depois de cada `atualizar`.
- Não conferidos: proteção e CI num repositório real do GitHub, skills `seguranca`, `arquitetura` e `onboarding` numa sessão de agente nesta versão, e o pacote de onboarding usado por uma pessoa.
- Falta o teste de leitura com duas pessoas do público.
