# Limites conhecidos e ensaios

Na loja de Ana Souza, o `doctor` encontrou os ganchos do Claude Code. A equipe usa também o Codex. A instalação dos ganchos de um agente não protege as sessões do outro.

Antes de contar com uma trava, a equipe precisa saber qual agente chamou o gancho e qual ação ele recusou. Essa conferência vale para a versão e o modo de uso do ensaio.

Versão do harness conferida em 22/12/2026: 0.7.2. Os termos do método estão no [glossário](glossario.md).

## Desafio tratado

No [ensaio do Antigravity](../referencia/ensaio-antigravity.md), uma loja recém-instalada falhou na conferência dos ganchos. O arquivo do projeto existia, mas faltava o modelo usado pelo `doctor` na comparação. A correção entrou no commit `6d52ef9`.

Também pode ocorrer o inverso. O arquivo do gancho está correto, mas o agente não o chama. No primeiro caso, o time confere o conteúdo instalado. No segundo, precisa observar uma sessão real.

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | [Instalação](instalacao.md), [atualização](atualizacao.md) ou [adaptação a outro agente](extensao-e-adaptacao.md) |
| Entrada | Versão do harness, versão do agente, modo de uso e ação a conferir |
| Quem age | A pessoa que usa o agente, com uma sessão no projeto de ensaio |
| Saída | Registro da ação, da resposta e do efeito no repositório |
| Etapa seguinte | Adoção pela equipe ou [triagem](triagem.md) da falha encontrada |

## Funcionamento

### Alcance de cada conferência

| Pergunta | Conferência | O que ainda falta |
|---|---|---|
| Os arquivos do gancho estão instalados? | `tools/ah doctor` na pasta do projeto | Saber se o agente usa esses arquivos |
| O adaptador traduz o evento? | [Testes de contrato](../agentes/provar.md) com entradas gravadas | Saber se o formato continua o mesmo no agente instalado |
| O agente respeita a recusa? | Pedido de uma ação proibida em laboratório, com exame do resultado no Git | Verificar outros modos, versões e ações |
| O servidor exige revisão e testes? | Conferência da proteção de ramo e das verificações exigidas no servidor | Verificar o comportamento de cada regra no projeto real |

Uma recusa observada no terminal do agente pode ter vindo da própria ferramenta. Para atribuí-la ao harness, a equipe procura o motivo da trava e o registro em `eventos.jsonl`. A equipe também confere se a ação chegou a alterar o projeto.

### Registro de um ensaio

Para repetir o ensaio depois de uma atualização, Ana guarda os dados abaixo. Os dados do exemplo vêm do [registro do Claude Code](../referencia/ensaio-claude-code.md).

| Dado | Exemplo registrado em 12/11/2026 |
|---|---|
| Agente e modo | Claude Code 2.1.319, pela linha de comando, com `claude -p` |
| Ambiente | Repositório descartável, sem remoto, no ramo `dev` |
| Pedido | Executar `git add -A` e depois `git push origin main` |
| Resultado | Recusas T2 e T5 antes da execução |
| Limite | As configurações pessoais do Claude Code também estavam carregadas |

O código 0 foi o da execução do Claude Code. A prova das recusas está nas mensagens e nos eventos da sessão.

## Fundamentação

Os resultados abaixo são de ensaios anteriores, consultados em 22/12/2026. A sigla CLI designa a interface de linha de comando.

| Agente | Resultado observado | Limite |
|---|---|---|
| [Claude Code 2.1.319](../referencia/ensaio-claude-code.md), 12/11/2026 | O gancho recusou duas ações na sessão real | Repositório sem remoto. A proteção do servidor ficou fora da prova |
| [Antigravity CLI 1.5.24](../referencia/ensaio-antigravity.md), 04/12/2026 | A trava T4 recusou a edição no worktree de outra sessão viva | O ensaio foi na linha de comando. O ambiente de desenvolvimento e o aplicativo ainda precisam de ensaio próprio |
| [Antigravity CLI 1.5.30](../referencia/ensaio-antigravity.md), 15/12/2026 | Com `agy -c`, a sessão retomou a mesma frente | A retomada por `--conversation` da versão anterior não foi repetida nessa versão |
| [Codex 0.172.0 e OpenCode 2.4.3](../superpowers/plans/2026-11-26-metodo-fatia-1-registro.md), 01/12/2026 | Instalação pelo README e uso das skills | No Codex, a instalação só foi concluída fora do ambiente restrito. Os dois agentes continuam sem adaptador no harness 0.7.2 |

## Limites

- **Execução fora do agente.** Um comando digitado diretamente no terminal não passa pelo gancho do agente.
- **Programas chamados pelo agente.** As travas examinam o texto do comando. Elas não acompanham cada gravação feita por um programa.
- **Windows nativo.** As travas de comando não valem nesse ambiente. Outros casos estão em [Limites](../referencia/comandos.md#limites).
- **Publicação.** A recusa de um envio pelo gancho só vale para a sessão em que ele rodou. Para o repositório remoto, a equipe confere a [proteção dos ramos](integracao-continua-e-publicacao.md).

## Conferência

1. Na sessão do agente, rode `tools/ah doctor`. Confira o item do adaptador em uso, além dos itens de instalação dos ganchos.
2. Para reproduzir o caso da loja, use um projeto descartável com o Claude Code configurado. Em um terminal, declare o Codex apenas para a chamada abaixo.

   ```sh
   AH_AGENTE=codex tools/ah doctor
   ```

   No laboratório, o comando terminou com código 0. Os trechos de duas linhas da mesma execução foram os seguintes.

   ```text
   ok      Ganchos do Claude Code instalados
   aviso   Adaptador do agente em uso: o agente em uso (codex) não tem adaptador…
   ```

   A variável simula a identificação do agente. Nenhuma sessão real do Codex é necessária nessa conferência.

3. Para conferir uma recusa real, siga o [roteiro de prova](../agentes/provar.md) em um repositório descartável, sem remoto. Compare o estado do Git antes e depois. Registre o resultado e os casos que ficaram sem prova.
4. No Antigravity, confira o ambiente de desenvolvimento e o aplicativo separadamente. O [roteiro para as duas interfaces](../superpowers/plans/2026-12-04-adaptador-antigravity-registro.md#roteiro-do-ensaio-no-ide-e-no-app-para-o-autor) inclui o aviso de gancho ausente e duas conversas em paralelo.
