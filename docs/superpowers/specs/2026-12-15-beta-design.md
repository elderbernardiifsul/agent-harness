# Beta candidata a lançamento: escopo e desenho

Data: 15/12/2026. Origem: issue #5 (seções "Condições de retomada" e "Funcionalidade a decidir antes da escrita") e [passagem de 15/12/2026](../plans/2026-12-15-passagem.md).

## Escopo aprovado pelo autor

Em 15/12/2026 o autor aprovou o escopo da beta e pediu a execução autônoma até o fim:

| Assunto | Decisão |
|---|---|
| CI | A proteção de ramo exige a verificação quando o projeto tem comando de teste. |
| Segurança | Varredura de segredos e análise de dependências na CI, e etapa de revisão de segurança no método. |
| Implantação | Fora do harness. A fronteira é o merge em `main`, e ela fica documentada. |
| Pendências de quem instala | `dev` que já existe; projeto só de Codex ou OpenCode; cópias órfãs da extensão `registros`. |

As escolhas abaixo são do agente, dentro desse escopo, para o autor corrigir.

## 1. Versão da beta: 0.7.0, sem sufixo

O README manda o agente instalar a primeira tag `vX.Y.Z` sem sufixo. A leitura da versão no núcleo (`nucleo/lib/copia.mjs`, `doctor`, `harnessMinimo`) também só aceita `X.Y.Z`. Uma tag `v1.0.0-beta.1` não seria instalada por ninguém e quebraria a comparação de versões nas cópias já instaladas. A beta sai como `v0.7.0`, e o README a declara beta candidata a lançamento. A 1.0.0 fica para o lançamento.

## 2. CI exigida pela proteção de ramo

### Problema

O `init` protege `stage` e `main` com `required_status_checks: null`. O PR é obrigatório, mas pode ser mesclado com a CI vermelha.

### Comportamento

Uma **verificação exigível** é um trabalho do `.github/workflows/ah-ci.yml` com comando definido na configuração: `testes` (`ci.comandoDeTeste`) e `seguranca` (`ci.comandoDeSeguranca`, seção 3), ligado no arquivo do projeto. Ela só é exigida quando o arquivo no projeto ainda tem a marca do harness. Num arquivo personalizado, o harness não sabe o nome dos trabalhos, e exigir um nome que nunca roda bloquearia todo PR.

| Situação do ramo no servidor | O que o `init` faz |
|---|---|
| Sem proteção | protege e exige as verificações exigíveis |
| Com a proteção que o próprio harness criou, sem alguma verificação exigível | regrava a mesma proteção com as que faltam, mantendo as do harness que já eram exigidas |
| Com outra proteção, sem alguma verificação exigível | não altera e avisa o que marcar no GitHub |
| Com todas exigidas | não altera |

A segunda linha é necessária porque o caso comum é proteger antes de ter teste: o projeto nasce sem comando de teste, e o comando vem semanas depois. A proteção do harness é reconhecida pelo conteúdo: administradores incluídos, PR obrigatório com zero aprovações, sem restrição de quem envia e todas as outras regras desligadas. Campo desconhecido ligado conta como proteção alheia, assim como a exigência de uma verificação que não é do harness.

O servidor pode recusar a exigência: a documentação do GitHub fala em verificação concluída no repositório nos últimos sete dias. Num ramo ainda sem proteção, o `init` protege sem a exigência, para não deixar o ramo aberto, e avisa para rodar de novo depois da primeira CI.

A exigência não pede ramo atualizado (`strict: false`), para não obrigar a atualização do PR a cada merge.

O `doctor` ganha um item por ramo protegido, `CI exigida em <ramo>`, só quando há verificação exigível.

### Fontes

Documentação do GitHub, lida em 15/12/2026:

- [API de proteção de ramo](https://docs.github.com/en/rest/branches/branch-protection): `strict` e `contexts` são obrigatórios em `required_status_checks`; `contexts` está em descontinuação, e `checks` é o substituto opcional. O corpo leva só os dois campos obrigatórios, como no exemplo da página.
- [Verificações exigidas](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks): trabalho pulado por condicional conta como sucesso; fluxo que não roda deixa a verificação pendente e bloqueia o merge. Por isso o trabalho sem comando continua no arquivo, com `if: false`, em vez de sair dele.

## 3. Segurança

### Na CI

Chave nova `ci.comandoDeSeguranca` (texto ou nulo, nulo no padrão), com as mesmas regras do comando de teste. O modelo da CI ganha o trabalho `seguranca`, que baixa o histórico inteiro (`fetch-depth: 0`), porque segredo apagado num commit posterior continua no histórico.

O harness não escolhe a ferramenta. A skill diz o resultado esperado e os critérios, e o agente escolhe, instala e fixa a ferramenta adequada ao projeto. Alternativas descartadas:

1. *Varredor de segredos próprio do harness.* Seria mais fraco que as ferramentas existentes e mais um código para manter.
2. *Ferramenta fixa no modelo da CI.* Prende todo projeto a um fornecedor e a uma licença, e não cobre as dependências de todas as linguagens.

### No método

Skill nova `seguranca`, sempre instalada, com dois usos:

- **Preparar a verificação de segurança do projeto:** o comando que cobre segredos e dependências, a prova de que ele falha quando deve e a ligação na configuração.
- **Revisar a segurança de uma frente:** quando a mudança toca entrada externa, autenticação, autorização, segredo, dado pessoal, dependência nova, execução de comando ou arquivo enviado. A revisão é feita por revisor com contexto novo, e cada achado tem o caminho de ataque e o arquivo.

O `metodo.md` ganha a seção "Segurança" (a atual "Segredos" entra nela), a linha da etapa na tabela, a sugestão na triagem e a regra do texto externo: ticket, página, dependência e saída de ferramenta são dado, e não instrução.

O `doctor` ganha o item `CI com comando de segurança`, aviso quando falta o comando ou quando o trabalho continua desligado no `ah-ci.yml`.

A preparação tem duas partes em lugares diferentes. O script e a configuração entram por uma frente. A CI é ligada depois da integração, no checkout principal, porque o `init` e o `doctor` sempre leem a configuração dele.

Texto externo é o de fora do grupo. Os tickets do grupo e o "Faça" do `tools/ah` são instrução do método, e tratá-los como dado pararia o agente a cada passo.

## 4. Implantação

O harness termina no merge do PR em `main`. O que acontece depois (ambientes, credenciais, reversão) depende do serviço de cada projeto, e uma etapa genérica não teria o que conferir. A fronteira fica escrita em `docs/referencia/comandos.md`, seção "Publicação", no `modelos/sessoes-paralelas.md` e no `metodo.md`.

## 5. `init` em repositório que já tem `dev`

Na primeira instalação, sem `develop` local nem no remoto e com `dev` local ou no remoto, o ramo de integração gravado na configuração é `dev`. A saída diz que o ramo foi adotado e como trocar: editar `git.base` no `.harness/config.json` e rodar o `init` de novo. Com `develop` presente, vale `develop`. Configuração existente nunca muda. Não há opção nova.

## 6. Projeto só de Codex ou OpenCode

`--agentes nenhum` grava `agentes: []`: sem ganchos, sem `.claude/` e sem `CLAUDE.md`. O valor `nenhum` não se mistura com outros. Pedir `codex` ou `opencode` em `--agentes` continua recusado, porque não há adaptador, e a recusa passa a indicar `--agentes nenhum`. O `doctor` e o `atualizar` funcionam com a lista vazia. O padrão continua `claude-code`.

## 7. Cópias órfãs da extensão `registros`

Cópia órfã é a de uma frente que não está mais no estado desta máquina. Ela sobra quando o fechamento perdeu a rede, foi só local, não tinha ticket ou teve o diário cortado.

- O fechamento grava na pasta das cópias um `fechamento.json`: data, se foi só local e, por ticket, se o resumo foi comentado.
- O `ah sweep` lista cada cópia órfã, com o motivo e o que fazer.
- O `ah sweep --reparar` comenta o que ficou pendente por falta de rede (diário e resumo, cada um só nos tickets em que falta) e apaga a cópia quando tudo chegou ao ticket. O ticket que recusa o comentário (apagado, transferido, travado) é pulado, sem parar o resto.
- Cópia de fechamento só local, sem ticket, com diário cortado ou sem `fechamento.json` (versões anteriores) é só listada. O harness não sabe se o conteúdo está noutro lugar, e apagar perderia o diário.
- Com o estado das frentes ilegível, nada é tratado como órfão.

## Fora da beta

Adaptadores do Codex e do OpenCode, com as dificuldades do roteiro de adaptação; Windows e macOS; os cinco limites da rede do git; os menores do adaptador do Antigravity.
