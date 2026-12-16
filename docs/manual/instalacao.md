# Instalação do harness e preparação do projeto

A instalação copia o harness para dentro do repositório do projeto e liga o método de trabalho. O agente executa cada passo, e o desenvolvedor autoriza os que baixam código ou criam algo no GitHub. A etapa é feita uma vez por projeto. Cada máquina nova pede só a preparação da máquina.

Depois da instalação:

- o comando `tools/ah`, a configuração e os documentos do harness estão commitados no ramo de integração;
- as skills do método estão na pasta de cada agente do projeto, com a versão de cada coleção fixada;
- o `tools/ah doctor` termina sem falha, e o desenvolvedor conhece o motivo de cada aviso.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Núcleo | A cópia do harness no projeto, em `.harness/nucleo/` |
| Coleção | Um conjunto de skills publicado por outro autor, num repositório próprio |
| Trava das skills | O arquivo `.harness/skills.lock.json`, com a origem, o commit e o hash de cada arquivo instalado. Não é uma das travas T0 a T6 |
| Sigla | De 2 a 4 letras que identificam a máquina nas frentes, como `as` em `as-1` |

Versão conferida: 0.7.2.

## Desafio tratado

Cada desenvolvedor de um time tem o próprio agente, com configuração e skills próprias. A mesma instrução pode existir numa máquina e faltar na outra. Uma skill atualizada só numa delas faz duas sessões trabalharem de formas diferentes no mesmo projeto.

A instalação também traz um risco. Skill é texto que o agente lê e segue, com permissão para executar comandos. Uma skill de origem desconhecida, ou trocada sem aviso, muda o comportamento do agente.

| Problema | Resposta do harness |
|---|---|
| Versões diferentes em cada máquina | Núcleo, skills e configuração ficam no repositório, e todos os recebem pelo Git |
| Skill trocada na origem | O commit de cada coleção é fixo, e o hash de cada arquivo fica na trava das skills |
| Código baixado sem conhecimento do desenvolvedor | O agente informa a origem, a versão e o commit, e espera o "sim" |
| Instalação incompleta | O `tools/ah doctor` confere cada parte e indica o próximo passo |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Nenhuma |
| Entrada | Um repositório Git com ao menos um commit, Node 22 ou mais novo e, de preferência, o `gh` autenticado |
| Quem age | O agente executa. O desenvolvedor responde às perguntas e autoriza |
| Saída | Dois commits no ramo de integração e o resultado do `tools/ah doctor` |
| Etapa seguinte | Identidade visual, se o projeto tem interface. Se não, triagem ou escolha da trilha |

A instalação é feita no checkout principal, sem frente, porque o `tools/ah` ainda não existe no projeto.

## Funcionamento

### Pedido ao agente

Ana Souza abre o agente na pasta da loja e diz: "Prepare meu projeto com o harness daqui: https://github.com/elderbernardiifsul/agent-harness." O agente segue a seção [Instalar num projeto](../../README.md#instalar-num-projeto-instruções-para-o-agente) do README, que é o único lugar do procedimento. Neste capítulo estão o resultado e o motivo de cada parte.

O agente pede o "sim" de Ana antes de:

- instalar um programa que falta na máquina;
- criar o repositório no GitHub;
- executar o harness baixado;
- baixar as coleções de skills de terceiros.

O agente também pergunta quais agentes o time usa. A resposta define os ganchos instalados e as pastas que recebem as skills.

### Núcleo e ramos

O agente baixa a versão publicada para uma pasta de cache e roda o `init` a partir dela. O `init` copia o núcleo, cria a configuração e os ganchos e cria os ramos que faltam:

```
$ node <origem>/nucleo/bin/ah.mjs init
…
Criei:
  .harness/nucleo/ (131 arquivos)
  .harness/config.json
  .harness/extensoes/.gitkeep
  tools/ah
  tools/ah.cmd
  docs/agents/sessoes-paralelas.md
  docs/agents/historico-das-frentes.md
  AGENTS.md
  CLAUDE.md
  .claude/settings.json
  .github/workflows/ah-ci.yml
  ramo develop (local)
  ramo stage (local)
Falta levar o harness para o ramo de integração develop (as frentes partem dele; fora dele não há tools/ah nem gancho):
…
```

O commit é feito no ramo de integração, com os comandos impressos no fim da saída. Num repositório que tem `dev` e não tem `develop`, o `init` adota a `dev`. Num projeto que já tem `AGENTS.md`, o harness acrescenta o próprio trecho entre marcas e mantém o resto.

### Método e skills

O agente liga quatro extensões no `.harness/config.json`:

| Extensão | Função |
|---|---|
| `metodo` | Instala as skills e o documento do método |
| `registros` | Leva ao ticket o diário da execução de um plano |
| `modelo` | Traduz o nível de cada tarefa do plano para o modelo de cada agente |
| `baia` | Acrescenta uma linha da mascote, `Baia: …`, na abertura, na passagem e no fechamento da frente |

A linha da mascote não aparece nos exemplos deste manual. Ela é desligada com `"baia": false`.

Depois, o agente instala as skills:

```
$ tools/ah metodo instalar
Instalei 6 skill(s) de agent-harness (0.7.2) em .claude/skills.
Instalei 8 skill(s) de mattpocock-skills (1.3.2, d1478fc) em .claude/skills.
Instalei 8 skill(s) de superpowers (7.0.2, 22f0b46) em .claude/skills.
…
Gravei a trava .harness/skills.lock.json.
```

O código entre parênteses é o começo do commit fixado de cada coleção. Com o projeto ligado ao GitHub, o comando também cria nele os rótulos de triagem que faltam.

Uma skill mudada à mão não é sobrescrita:

```
$ tools/ah metodo instalar
Recusado: a instalação sobrescreveria arquivos do método mudados à mão (.claude/skills: grilling/SKILL.md)
Faça: guarde as suas mudanças em outro lugar (numa skill de outro nome; …) e rode tools/ah metodo instalar de novo; para descartá-las, rode tools/ah metodo instalar --forcar
```

### Proteção de ramo e CI

Quando `stage` e `main` já estão no GitHub, o `init` aplica a proteção: a mudança nesses ramos só entra por pull request (PR). Num projeto novo, os ramos ainda não foram enviados. Nesse caso, o agente repete o `init` depois do primeiro push.

A integração contínua (CI) é instalada desligada. O time define o comando de teste em `ci.comandoDeTeste`, e o agente repete o `init`. A partir daí, a proteção exige a verificação verde em cada PR. A repetição do `init` não altera o `.harness/config.json`.

Nos dois casos, o comando é o da pasta de origem, `node <origem>/nucleo/bin/ah.mjs init`. O `tools/ah init` prepara só a máquina e não muda a proteção nem a CI.

### Máquina nova

Carla Dias entra no projeto e clona o repositório. O harness já está nele. Falta só a sigla da máquina e os ramos locais:

```
$ tools/ah init --sigla cd
Preparei só esta máquina: o harness já está instalado no projeto.
Sigla desta máquina: cd
Criei:
  ramo stage (local)
  ramo main (local)
…
Agora rode: tools/ah doctor
```

Nenhum arquivo do projeto muda, e não há commit.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Instrução de fora pode controlar o agente | [Liu et al., 2025](https://arxiv.org/abs/2509.22040) | Instruções maliciosas em arquivos de regras importados levaram os editores a executar comandos. A taxa de sucesso chegou a 84% | GitHub Copilot e Cursor, em maio de 2025, com a execução automática de comandos ligada. A taxa é o maior valor medido, e não a média |
| Commit fixo no lugar de tag | [GitHub, uso seguro do Actions](https://docs.github.com/en/actions/reference/security/secure-use) | Uma tag pode ser movida ou apagada por quem toma o repositório. O commit completo reduz esse risco | Recomendação sobre ações de CI. A mesma página considera o arquivo de trava de dependências mais forte que o commit fixo. O método aplica às skills o commit fixo e o hash |
| Custo da versão fixa | [OpenSSF Scorecard, dependências fixadas](https://github.com/ossf/scorecard/blob/main/docs/checks.md#pinned-dependencies) | A versão fixa facilita a reprodução e limita o efeito de uma origem comprometida. Ela também pode atrasar a correção de segurança | Critério de avaliação de projetos, sem medida de efeito |
| Proteção de ramo depende do plano | [GitHub, ramos protegidos](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | No plano gratuito, a proteção existe só em repositório público | Descrição do produto na data da consulta |

Não foi encontrado estudo que compare times com e sem skills versionadas no repositório.

## Limites

- **O commit fixo não confere o conteúdo.** A trava das skills garante que o texto instalado é o mesmo da coleção. Ela não garante que o texto seja seguro. O autor do harness escolheu as coleções, e o time confere o que aceita.
- **A versão fixa não se atualiza sozinha.** A correção publicada numa coleção chega com uma versão nova do harness. O time também pode pedir outra versão, com `tools/ah metodo atualizar --para`.
- **Repositório privado em plano gratuito fica sem proteção de ramo.** O `init` avisa e termina sem ela. Restam a trava T5, nos agentes com ganchos, e a disciplina do time.
- **Codex e OpenCode ficam sem travas.** O harness só tem adaptador de ganchos para o Claude Code e o Antigravity. No sandbox padrão do Codex, o `tools/ah` falha, porque o Node não consegue iniciar o Git.
- **Plugin repetido carrega a skill duas vezes.** Isso ocorre quando a coleção também está instalada como plugin do agente. O `tools/ah doctor` só percebe o caso no Claude Code.
- **O `doctor` só confere a instalação.** Um projeto sem falha no `doctor` ainda pode ter sessões que não seguem o método.
- **Só o Linux foi ensaiado.** O código trata o macOS e o Windows, sem teste neles. No Windows nativo, as travas de comando não valem, e a recomendação é usar o WSL2.

## Conferência

Rode os passos no checkout principal, num projeto com o harness e o método instalados. Nenhum deles muda arquivo quando a instalação está em ordem.

1. Confira a preparação. A resposta esperada termina com zero falhas:

   ```
   $ tools/ah doctor
   ok      Node 22 ou mais novo
   ok      git presente
   …
   aviso   CI com comando de teste: defina ci.comandoDeTeste em .harness/config.json e rode o init a partir do clone do agent-harness (node <clone>/nucleo/bin/ah.mjs init)
   …
   0 falha(s), 3 aviso(s).
   ```

   A saída é de um laboratório. A quantidade de avisos muda de um projeto para outro.

2. Confira as skills. A resposta esperada é a de instalação igual à trava:

   ```
   $ tools/ah metodo atualizar --simular
   Nada a mudar: as skills já estão como a trava.
   Simulação: nada foi gravado.
   ```

3. Confira que o harness está no ramo de integração. Se o projeto usa `dev`, troque o nome no comando. A resposta esperada lista os três arquivos:

   ```
   $ git ls-tree --name-only develop .harness/config.json .harness/skills.lock.json tools/ah
   .harness/config.json
   .harness/skills.lock.json
   tools/ah
   ```
