---
name: seguranca
description: Use para preparar a verificação de segurança do projeto na CI (segredos no histórico e dependências com vulnerabilidade conhecida, ci.comandoDeSeguranca), ou para revisar a segurança de uma frente antes da integração, quando a mudança toca entrada externa, login, permissão, segredo, dado pessoal, dependência nova, execução de comando ou arquivo enviado.
---

# Segurança

A skill tem dois usos. O primeiro é feito uma vez por projeto: preparar a verificação que a CI roda em todo PR. O segundo é feito por frente: revisar a mudança que toca um dos pontos da tabela de "Revisar a segurança de uma frente". As regras de segredo e de texto externo estão na seção "Segurança" do `docs/agents/metodo.md`.

## Preparar a verificação de segurança do projeto

Resultado esperado: um comando único, gravado em `ci.comandoDeSeguranca` no `.harness/config.json`. O comando falha quando há segredo no histórico do git ou dependência com vulnerabilidade conhecida. O trabalho seguranca do `ah-ci.yml` roda o comando com o histórico inteiro.

A ferramenta é escolha do agente, com o desenvolvedor. O harness não indica nenhuma. Critérios do comando:

- cobre as duas buscas. A de segredo percorre todos os commits, e não só os arquivos atuais. A de dependência vulnerável lê a trava de versões de cada gerenciador de pacotes do projeto (`package-lock.json`, por exemplo);
- sai com código diferente de 0 quando acha algo, e também quando a ferramenta não consegue rodar;
- funciona numa máquina limpa da CI: o próprio comando instala a ferramenta, em versão fixa, com a soma de verificação conferida quando o arquivo é baixado;
- roda igual na máquina do desenvolvedor, com a ferramenta numa pasta ignorada pelo git, e não no sistema;
- não mostra o valor do segredo na saída, porque a saída da CI de um repositório público é pública;
- cabe numa linha. Com mais de um passo, o comando chama um script do projeto.

### Antes do plano

1. Levante as linguagens, os gerenciadores de pacotes e as travas de versão do projeto. Veja também o que já existe: a auditoria do próprio gerenciador e a varredura de segredos do GitHub.
2. Escolha a ferramenta pela documentação da versão atual. Diga ao desenvolvedor a licença e o que sai da máquina (a lista de dependências, por exemplo). Siga com o "sim" dele e registre a escolha no ticket.

### Na frente, pela trilha Plano de partida

3. Escreva o script e rode-o no projeto.
4. Trate cada achado da primeira execução:
   - segredo verdadeiro: pare e avise o desenvolvedor na conversa. O segredo é trocado no serviço que o emitiu, mesmo que o commit seja antigo. Até a troca, o achado fica fora do ticket, do commit e do PR. Depois da troca, ele vira exceção;
   - falso positivo: exceção só para aquele achado, com o motivo. Exceção para uma pasta inteira ou para uma regra inteira esconde o próximo segredo;
   - dependência vulnerável: atualize. Sem versão corrigida, registre a exceção com o motivo e a data de revisão.
5. Prove que o comando falha. Numa cópia descartável do repositório, fora da pasta do projeto, faça um commit com um segredo inventado, apague-o no commit seguinte e rode o comando. Depois, acrescente uma versão de dependência com vulnerabilidade publicada e rode de novo. O comando sai com código diferente de 0 nas duas vezes. Nunca envie essa cópia a um remoto.
6. Grave o comando em `ci.comandoDeSeguranca`. Faça o commit do script, das exceções e da configuração, e integre a frente.

### Depois da integração, no checkout principal

O init lê a configuração do checkout principal e grava nele. Rodado no worktree da frente, ele não liga nada.

7. Ache o clone do agent-harness de onde o projeto foi instalado. O caminho está no `origem.json`, na pasta de estado do projeto. O clone serve quando o item "Núcleo igual ao clone de origem" do `tools/ah doctor` está em ok. Sem clone na máquina, baixe a mesma versão, pelo passo 3 de "Instalar num projeto" do README do agent-harness.
8. Peça o "sim" do dono do projeto: o próximo comando muda a proteção de ramo no GitHub.
9. No ramo de integração, rode `node <clone>/nucleo/bin/ah.mjs init`. O comando liga o trabalho seguranca e passa a exigir a verificação nos ramos protegidos. Se a proteção tem regras do projeto, ou se o GitHub recusa a exigência, siga o aviso do init. Se "Não sobrescrevi" lista arquivo de `.harness/nucleo/`, pare: o clone está noutra versão. Os outros arquivos dessa lista foram editados no projeto e ficam como estão. Nos dois casos, não use `--sobrescrever`.
10. Faça o commit do `.github/workflows/ah-ci.yml` e o push do ramo de integração.

## Revisar a segurança de uma frente

Quando revisar: a mudança toca ao menos uma das superfícies abaixo. Sem nenhuma, a revisão de segurança é dispensada, e o motivo da dispensa vai no ticket, em uma linha.

| Superfície | O que conferir |
|---|---|
| Entrada externa (formulário, API, arquivo, mensagem, texto de ticket) | A entrada é validada no servidor. Ela nunca é concatenada em consulta ao banco, comando de shell, caminho de arquivo, página ou expressão regular. |
| Login e sessão | A senha é guardada com função própria para senha. A sessão expira e é trocada no login. A mensagem de erro não revela se a conta existe. |
| Permissão | Toda operação confere no servidor se a pessoa pode agir sobre aquele registro, e não só se ela está logada. Trocar o número no endereço não dá acesso ao registro de outra pessoa. |
| Segredo | Nenhum valor no código, no teste, no registro de execução (log), na mensagem de erro ou no que vai para o navegador. |
| Dado pessoal | Só o necessário é coletado, guardado e registrado. A resposta da API não devolve campo que a tela não usa. |
| Dependência nova | O nome é o do registro oficial, conferido na página do pacote: um agente pode inventar um nome, e um atacante pode publicá-lo. O projeto é mantido, a licença serve e a trava de versões está no commit. |
| Execução de comando | O comando recebe lista de argumentos, e não texto montado. |
| Arquivo enviado | Tipo e tamanho têm limite. O nome gravado não vem de quem enviou. O arquivo não é executado nem servido como página. |
| Configuração e CI | Nenhuma permissão a mais no fluxo da CI. Ação de terceiro tem versão fixa. Endereço interno não fica exposto. |

Quem revisa: um subagente com contexto novo, e não o autor do código. Ele recebe o diff do ramo contra o ramo de integração, a spec ou o ticket e esta seção. As conclusões do autor ficam de fora do pedido, para não guiar o revisor. Se o agente não tem subagente, peça ao desenvolvedor uma sessão nova para a revisão.

Cada achado tem:

- a gravidade: alta (acesso ou dado de outra pessoa, execução de código, segredo exposto), média (precisa de uma condição a mais) ou baixa;
- o arquivo e a linha;
- o caminho do ataque: quem ataca, com que entrada e o que obtém;
- o conserto proposto.

Sem caminho de ataque, o item é uma observação, e não um achado.

Tratamento:

- achado alto ou médio é consertado antes da integração, com um teste que repete o ataque e falha antes do conserto;
- achado baixo é consertado ou vira ticket;
- aceitar um risco é decisão do desenvolvedor, registrada no ticket com o motivo;
- em repositório público, o achado alto ainda não consertado fica fora do ticket e do PR. Leve-o ao desenvolvedor direto na conversa. Se ele aceita o risco, o registro no ticket fica sem o arquivo, a linha e o caminho do ataque.

O momento é antes da integração e, na trilha que tem revisão final do código, depois dela. Depois de um conserto, o revisor relê só o que mudou.

## Critério de pronto

Na verificação do projeto:

- o comando passa no projeto e falha nas duas provas do passo 5, com os comandos e as saídas no ticket, sem o valor de nenhum segredo;
- cada exceção tem motivo;
- no checkout principal, os itens "CI com comando de segurança" e "CI exigida em" cada ramo protegido estão sem aviso no `tools/ah doctor`;
- a verificação seguranca aparece verde no GitHub, no push do ramo de integração.

Na revisão de uma frente:

- as superfícies tocadas e o resultado estão no ticket;
- nenhum achado alto ou médio está aberto, salvo risco aceito pelo desenvolvedor e registrado.
