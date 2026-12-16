# Fronteira da implantação

O harness termina no merge em `main`. A implantação, que põe o código publicado em funcionamento num servidor, é do projeto. O projeto escreve o procedimento de implantação e as regras do agente sobre a produção.

Depois da etapa:

- o procedimento de implantação está num documento do projeto;
- as regras do agente sobre a produção estão no `AGENTS.md`;
- o time sabe quem implanta, como confere e como volta à versão anterior.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Publicação | O merge de um pull request em `stage` ou `main` |
| Implantação | A instalação da versão publicada no ambiente em que ela é usada |
| Ambiente | Um lugar em que o sistema roda, como o de teste e o de produção |
| Reversão | A volta à versão anterior depois de uma falha |

Versão conferida: 0.7.2.

## Desafio tratado

Cada serviço de hospedagem tem comandos, credenciais e formas de reversão próprios. Uma etapa genérica de implantação não teria o que conferir. Sem um procedimento escrito, porém, o agente pode improvisar com a credencial de produção.

| Problema | Resposta |
|---|---|
| Dúvida sobre onde o método termina | O limite é o merge em `main` |
| Agente que implanta sem ordem | Regra escrita no `AGENTS.md` e credencial fora do alcance dele |
| Falha em produção sem caminho de volta | Reversão escrita e ensaiada pelo projeto |
| Serviço que implanta sozinho depois do merge | O time trata o merge em `main` como implantação |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Publicação, com o merge em `main` |
| Entrada | O commit publicado |
| Quem age | O time, pelo procedimento do projeto |
| Saída | O sistema em funcionamento, com a conferência feita |
| Etapa seguinte | Triagem, com os defeitos e pedidos que chegam do uso |

## Funcionamento

### Divisão entre o harness e o projeto

| Assunto | Harness | Projeto |
|---|---|---|
| Ramos e frentes | Sim | — |
| Verificações antes do merge | Arquivo da integração contínua (CI) e exigência | Os comandos de teste e de segurança |
| Ordem para publicar | Trava T5 e registro da liberação | Quem dá a ordem |
| Servidores e ambientes | — | Sim |
| Credenciais de produção | — | Sim |
| Migração no banco de produção | — | Sim |
| Reversão e monitoramento | — | Sim |

A extensão `migracao` só cuida do número do arquivo de migração. A execução dela em produção faz parte da implantação.

### Serviço que implanta no merge

Muitos serviços implantam a cada mudança em `main`. Nesse caso, o merge já põe o código em produção. A ordem do desenvolvedor para o merge é também a ordem para implantar. O time confere a configuração do serviço antes da primeira publicação e escreve a resposta no procedimento.

### Procedimento do projeto

O procedimento fica na documentação do projeto, por exemplo em `docs/implantacao.md`. Nele ficam as respostas a estas perguntas:

1. Que ramo alimenta cada ambiente?
2. Quem implanta, e com que comando ou botão?
3. Onde ficam as credenciais, e quem as fornece?
4. Em que ordem entram o código e a migração do banco?
5. Que conferência é feita depois?
6. Como a versão anterior volta, e em quanto tempo?
7. Quem é avisado quando algo falha?

Um trecho inventado, da loja:

```markdown
## Reversão

1. No painel do serviço, escolher a implantação anterior e confirmar.
2. Abrir a página do carrinho e conferir o total de um pedido de teste.
3. Comentar no ticket da publicação o horário e o motivo.

A migração 0003 só acrescenta uma coluna. A versão anterior funciona com ela.
```

O texto é escrito com a skill `documentar`, numa frente comum. O agente pode redigir. Quem conhece o serviço confere cada passo num ambiente de teste.

### Regras para o agente

O `AGENTS.md` do projeto recebe as regras próprias, fora das marcas do harness. Um exemplo da loja:

```markdown
## Produção

- Só Ana Souza implanta em produção.
- O agente não usa credencial de produção nem roda comando no servidor.
- O procedimento está em `docs/implantacao.md`.
```

A regra escrita depende de o agente segui-la. A ausência da credencial na máquina protege mais, porque o comando falha sem ela.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| A implantação pode depender de uma decisão à parte | [Fowler, entrega contínua, 2013](https://martinfowler.com/bliki/ContinuousDelivery.html) | Na entrega contínua, o software pode ir à produção a qualquer momento, e a equipe pode escolher não implantar. Na implantação contínua, toda mudança vai automaticamente | Definição de um autor |
| Etapas separadas, com versão identificada | [Doze fatores, construir, lançar e executar](https://12factor.net/build-release-run) | Cada lançamento deve ter um identificador e não pode ser alterado. As ferramentas costumam oferecer a volta a um lançamento anterior | Recomendação para aplicações hospedadas como serviço, sem medida |
| Implantação por script, no controle de versão | [DORA, automação da implantação](https://dora.dev/capabilities/deployment-automation/) | A recomendação é guardar os scripts e a configuração no controle de versão e testar a implantação logo depois | Recomendação apoiada nos relatórios do DORA, que não foram lidos |
| Aprovação e segredo por ambiente | [GitHub, ambientes de implantação](https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments) | Um ambiente pode pedir aprovação e só liberar os segredos dele depois dela | Descrição do produto na data da consulta |

A decisão de deixar a implantação fora do harness é do autor. Nenhuma das fontes trata de onde um método para agentes deve terminar.

## Limites

- **O harness não detecta a falha em produção.** Nenhum comando dele consulta o ambiente publicado.
- **A trava T5 não cobre a ferramenta do serviço.** Um comando de implantação de um fornecedor passa pelos ganchos sem recusa.
- **O `tools/ah doctor` não confere o procedimento.** A falta do documento não gera aviso.
- **A lista de perguntas não foi testada.** Ela é uma sugestão deste manual e não vem de um estudo.

## Conferência

1. Procure o procedimento no projeto. A resposta esperada é ao menos um arquivo:

   ```
   $ git ls-files | grep -i -E "implanta|deploy"
   ```

2. Procure no `AGENTS.md` a regra sobre produção:

   ```
   $ grep -n -i "produção" AGENTS.md
   ```

3. Compare o ramo publicado com o ramo de integração. O que ainda não foi publicado em `main` está na lista. O que está no servidor é conferido no próprio serviço:

   ```
   $ git fetch origin
   $ git log --oneline origin/main..origin/develop
   ```

4. Peça a uma pessoa que não escreveu o procedimento que o siga no ambiente de teste, inclusive a reversão. Cada passo que faltou entra no documento.
