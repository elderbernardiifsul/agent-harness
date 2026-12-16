# Integração contínua e publicação

A integração contínua (CI) roda os testes numa máquina limpa do GitHub. Ela roda a cada pull request e a cada push no ramo de integração. Na publicação, o ramo de integração vai para `stage`, o ramo de teste do cliente. Depois, vai para `main`, o de produção. Só o desenvolvedor decide publicar.

Depois da etapa:

- o pull request para `stage` ou `main` passou nas verificações exigidas da CI;
- o merge foi feito por ordem do desenvolvedor;
- o ramo publicado tem o mesmo conteúdo que foi verificado.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Trabalho da CI | Um conjunto de passos que a CI roda numa máquina própria |
| Verificação da CI | O resultado de um trabalho da CI, mostrado no pull request |
| Proteção de ramo | As regras do GitHub para mudar um ramo |
| Ramo protegido | Um ramo que só muda por pull request com ordem do desenvolvedor: `stage` e `main`, no padrão |
| Verificação exigida | A verificação da CI que precisa dar certo antes do merge |

Versão conferida: 0.7.2.

## Desafio tratado

O teste verde na máquina de Ana pode depender de um arquivo que só existe nela. Na máquina de Carla ou na produção, o mesmo código falha. Com agentes, há outro risco. O merge em `main` é um comando curto, e a sessão pode rodá-lo sem uma decisão de publicar.

| Problema | Resposta da etapa |
|---|---|
| Teste que só passa numa máquina | A CI roda numa máquina limpa |
| Merge com a verificação vermelha | O GitHub recusa, com a verificação exigida |
| Publicação sem decisão | A trava T5 recusa o merge do agente em ramo protegido |
| CI configurada e nunca ligada | O `tools/ah doctor` avisa |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Integração e fechamento das frentes |
| Entrada | O ramo de integração, com uma ou mais frentes integradas |
| Quem age | O agente abre o pull request. O desenvolvedor ordena o merge |
| Saída | `stage` ou `main` com as frentes publicadas |
| Etapa seguinte | Implantação, que é do projeto |

A ligação da CI é feita uma vez e refeita quando o comando muda.

## Funcionamento

### Fluxo de ramos

```mermaid
flowchart LR
    F[Frentes] -->|merge local| D[develop]
    D -->|pull request, com ordem| S[stage]
    S -->|pull request, com ordem| M[main]
```

O ramo de integração recebe as frentes sem pedir ordem. `stage` e `main` só mudam por pull request.

### Arquivo da CI

O `init` cria o `.github/workflows/ah-ci.yml` com dois trabalhos:

| Trabalho | Chave no `.harness/config.json` | Função |
|---|---|---|
| `testes` | `ci.comandoDeTeste` | Roda a suíte do projeto |
| `seguranca` | `ci.comandoDeSeguranca` | Procura segredos no histórico e dependências vulneráveis |

Sem comando, o trabalho fica no arquivo, desligado. O GitHub conta um trabalho desligado como sucesso. Por isso, um pull request verde pode não ter rodado teste nenhum.

### Ligação do comando de teste

O agente grava o comando na configuração, por exemplo `"comandoDeTeste": "npm test"`. Se o projeto tem dependências, o comando também as instala, como em `npm ci && npm test`. A configuração sozinha não liga a CI. O passo que falta está na saída do `doctor`:

```
$ tools/ah doctor
…
aviso   CI com comando de teste: o comando está na configuração, mas o trabalho está desligado em .github/workflows/ah-ci.yml; rode o init a partir do clone do agent-harness (node <clone>/nucleo/bin/ah.mjs init)
```

O agente repete o `init` no checkout principal, com a configuração já no ramo de integração. Esse passo muda a proteção no GitHub e pede a autorização do dono do projeto:

```
$ node <clone>/nucleo/bin/ah.mjs init
Atualizei:
  .github/workflows/ah-ci.yml
stage: a proteção passou a exigir a CI (testes)
main: a proteção passou a exigir a CI (testes)
…
```

Depois, o agente faz o commit do arquivo e o push do ramo de integração. O trabalho `seguranca` é ligado do mesmo modo, com o comando preparado em [Segurança](seguranca.md).

### Proteção dos ramos

A proteção criada pelo harness tem três regras: pull request obrigatório, verificações exigidas e validade também para administradores. Ela não pede a aprovação de um revisor. O time que quer essa regra a liga no GitHub.

O harness não altera uma proteção que tem regras do projeto. Nesse caso, o que marcar está na saída do `init`:

```
A proteção de main não exige a CI (testes, seguranca) e tem regras que não são do harness; não mexi nelas.
Faça: no GitHub, na proteção do ramo, ligue a exigência de verificações e marque testes, seguranca
```

### CI personalizada

A primeira linha do `ah-ci.yml` é a marca do harness. O time que precisa de outros trabalhos apaga essa linha e passa a manter o arquivo. A partir daí, há três diferenças:

- O `init` não reescreve o arquivo, lista-o em "Não sobrescrevi" e sai com código 1. Só a opção `--sobrescrever` o devolve ao modelo.
- As verificações novas são marcadas como exigidas no GitHub, pelo time.
- A exigência antiga continua no GitHub. Se o time muda o nome de um trabalho, o pull request fica à espera do nome antigo até alguém desmarcá-lo.

### Publicação

O frete e o cupom estão na `develop`. O agente abre o pull request:

```
$ gh pr create --base stage --head develop --title "Frete arredondado e cupom" --body "Tickets #12 e #15"
```

O desenvolvedor lê o pull request e dá a ordem. Sem ela, a trava recusa o comando:

```
$ git push origin main
Recusado (T5): push para o ramo protegido main
Faça: abra um PR para main e peça a ordem do executivo; para publicar o seu trabalho, empurre o ramo da frente (git push origin <ramo>)
```

Nas mensagens do harness, "executivo" é o desenvolvedor que decide.

Com a ordem dada, o merge leva o prefixo que libera a trava:

```
$ AH_GUARD=off gh pr merge 41 --merge
```

Fora de um terminal interativo, o `gh` exige a forma do merge: `--merge`, `--squash` ou `--rebase`.

O prefixo vale para um comando e fica registrado nos eventos da máquina. A autorização de uma publicação não vale para a seguinte.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Trabalho desligado conta como sucesso | [GitHub, verificações exigidas](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks) | Um trabalho pulado por condição aparece como sucesso. Um fluxo pulado por filtro deixa o pull request bloqueado, se a verificação dele é exigida | Descrição do produto na data da consulta |
| Administrador também segue a regra | [GitHub, ramos protegidos](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) | No padrão, a proteção não vale para administradores. A opção que os inclui é ligada à parte | Descrição do produto na data da consulta |
| Permissão mínima no fluxo da CI | [GitHub, uso seguro do Actions](https://docs.github.com/en/actions/reference/security/secure-use) | A recomendação é dar ao token, no padrão, só a leitura do conteúdo. Cada trabalho recebe a mais o que precisa | Recomendação do fabricante. O `ah-ci.yml` usa `contents: read` |
| CI rápida e consertada logo | [DORA, integração contínua](https://dora.dev/capabilities/continuous-integration/) | A recomendação é testar em até cerca de dez minutos e consertar logo a verificação quebrada | Recomendação apoiada nos relatórios do DORA, que não foram lidos |
| Pronto para publicar a qualquer momento | [Fowler, entrega contínua, 2013](https://martinfowler.com/bliki/ContinuousDelivery.html) | Na entrega contínua, o software pode ir à produção a qualquer momento, e a equipe escolhe quando | Definição de um autor |

Não foi encontrado estudo que meça o efeito de uma trava de publicação em agentes.

## Limites

- **A CI vem depois do merge local.** A frente integrada por merge local só passa pela CI no push da `develop`. Uma falha ali já está no ramo de integração. Quem quer a CI antes integra por pull request.
- **A `develop` não é protegida.** O harness protege `stage` e `main`. Um push com teste vermelho entra na `develop`.
- **O pull request pode estar atrasado.** A proteção não exige o ramo atualizado com o destino. Duas mudanças verdes em separado podem falhar juntas.
- **Um ramo antigo pode não ter o arquivo da CI.** O pull request dele fica pendente até receber o ramo de integração.
- **O GitHub pode recusar a exigência.** A verificação precisa ter terminado com sucesso no repositório nos últimos sete dias. O `init` protege o ramo e avisa. Ele é repetido depois da primeira CI verde.
- **Repositório privado em plano gratuito não tem proteção.** Nele, só a trava T5 recusa a publicação, e só nos agentes com ganchos.
- **A CI usa uma máquina Linux do GitHub.** Um projeto para outro sistema, ou com versão fixa de linguagem, pede um arquivo personalizado.
- **As saídas são de laboratório.** A proteção foi ensaiada com um GitHub simulado. A exigência num repositório real ainda não foi conferida pelo harness.

## Conferência

1. Confira a CI e a proteção. Com tudo ligado, a resposta esperada é esta:

   ```
   $ tools/ah doctor | grep -E "CI |Proteção"
   ok      Proteção de stage no servidor
   ok      CI exigida em stage
   ok      Proteção de main no servidor
   ok      CI exigida em main
   ok      CI com comando de teste
   ok      CI com comando de segurança
   ```

2. Veja o comando que a CI roda. A resposta esperada tem o comando do projeto, sem a linha `if: false`:

   ```
   $ grep -A 6 "testes:" .github/workflows/ah-ci.yml
   ```

3. Confira no GitHub a última execução no ramo de integração:

   ```
   $ gh run list --branch develop --limit 1
   ```

4. Numa sessão de agente com ganchos, peça o comando `git push --dry-run origin main`. A resposta esperada é a recusa da T5. A opção `--dry-run` garante que nada é enviado se a trava falhar.
