# Desafios do desenvolvimento com agentes em time

Na loja de Ana Souza, um agente corrige o frete enquanto outro testa os cupons. Os dois precisam mudar o cálculo do total. Se cada um testar sua alteração em separado, os dois testes podem passar. Ainda falta conferir o pedido com frete e cupom juntos.

O exemplo da loja é fictício. Os incidentes que motivaram o Baia Harness estão no [desenho do núcleo](../superpowers/specs/2026-11-12-nucleo-design.md#as-dores-de-origem-anonimizadas). Os números daquele projeto são relatos do autor, anteriores à versão pública do harness.

## Escopo do método

Em um projeto de longa duração, as pessoas mudam e as conversas terminam antes do trabalho. Quem retoma a tarefa precisa saber o que já foi decidido, onde está a mudança e como conferir o resultado.

O time escolhe a [trilha](escolha-da-trilha.md) conforme a tarefa. Um ajuste de arredondamento pode caber em um commit. Mudar o contrato com a transportadora exige decidir quais dados trocar e como tratar uma resposta incompleta.

## Coordenação entre sessões e pessoas

No projeto de origem, uma sessão trocou o ramo da pasta que as outras usavam. Duas sessões editaram os mesmos arquivos, e houve commits na pasta comum. Duas pessoas também começaram o mesmo ticket em máquinas diferentes.

Na loja, cada sessão abre uma [frente](abertura-da-frente.md) com ramo e pasta de trabalho próprios. Entre máquinas, o time consulta a reserva do ticket no GitHub. Ainda pode haver duas tentativas de reserva ao mesmo tempo.

Quando cada sessão edita só a própria pasta, uma não sobrescreve o arquivo da outra. A regra de negócio ainda é compartilhada. Ana combina a ordem de integração e pede o teste do pedido com frete e cupom depois do primeiro merge.

## Contexto e continuidade

Quando uma conversa termina, a próxima sessão pode encontrar o código sem saber qual dúvida impediu a conclusão. Uma nota como “falta o frete” deixa várias interpretações.

Antes de [passar a frente](passagem-e-retomada.md), o agente faz o commit do trabalho e registra o ponto de retomada. Na loja, a nota pode ser “Falta decidir com Ana se o frete grátis considera o total antes ou depois do cupom”. A resposta de Ana fica no ticket.

## Qualidade, revisão e prova

Se o autor e o revisor partem da mesma interpretação errada, ambos podem aprovar o cálculo. Na loja, Ana decide que o frete grátis depende do valor depois do desconto.

No exemplo, o pedido custa R$ 105, o cupom vale R$ 10 e o frete é grátis a partir de R$ 100. O total após o desconto é R$ 95. O cliente paga o frete. Sem o cupom, o frete é grátis.

O agente registra os dois casos no teste. Nas trilhas com plano, outro agente [revisa o código](revisao-do-codigo.md) com a decisão de Ana em mãos. O time confere [qual comando rodou e qual foi o resultado](verificacao.md) antes de integrar.

## Conhecimento do projeto e troca de equipe

Carla entra na equipe um mês depois. Ela precisa entender o que a loja chama de “total” antes de mudar o cálculo. O significado do termo fica no glossário do projeto. O motivo da regra fica no registro da decisão, com um link para o ticket.

No [onboarding](onboarding.md), Carla localiza o cálculo e roda os dois casos. Se a definição divergir do teste, o time precisa conferir a decisão antes de atualizar a [documentação](documentacao-do-projeto.md).

## Segurança do código e das ferramentas

Um cliente envia um exemplo de cupom em uma issue. O exemplo pode ajudar a reproduzir o defeito. Uma ordem para instalar um pacote, escrita na mesma mensagem, não tem a autorização da equipe.

O agente trata o texto externo como informação. Na [revisão de segurança](seguranca.md), o revisor confere quais entradas o cliente controla. Na loja, o cliente pode informar o código do cupom. O valor do desconto depende das regras que a loja cadastrou.

## Custo e responsabilidade pela publicação

Segundo o autor, no projeto de origem, 15% dos commits serviam só para atualizar o quadro de trabalho. Cada sessão gastava cerca de 16 mil tokens para ler o quadro. Em outro incidente, vários testes e compilações simultâneos esgotaram a memória da máquina.

No Baia Harness, o estado das sessões fica na máquina. A equipe pode limitar os comandos simultâneos pela [fila de trabalho pesado](sessoes-em-paralelo.md). Os [números do registro](registros-e-numeros.md) permitem conferir quantas frentes fecharam na máquina e quanto tempo ficaram abertas. Essa duração inclui as esperas. O harness não mede horas de trabalho nem consumo de tokens.

Ana decide quando publicar. A equipe confere a proteção dos ramos no servidor, porque as travas locais só examinam as ações que chegam aos ganchos.

## Correspondência entre desafios e etapas

| Situação observada | Etapa a consultar | O que conferir |
|---|---|---|
| Duas sessões começaram o mesmo pedido | [Triagem](triagem.md) e [abertura da frente](abertura-da-frente.md) | Ticket, reserva e pasta de cada sessão |
| A sessão parou no meio da tarefa | [Passagem e retomada](passagem-e-retomada.md) | Último commit, nota e decisão pendente |
| Cada teste passou em separado | [Integração](integracao-e-fechamento.md) | Resultado com as duas mudanças juntas |
| Um novo colega desconhece uma regra | [Conhecimento do projeto](conhecimento-do-projeto.md) | Definição do termo, fonte e decisão vigente |
| O cliente controla um dado novo | [Segurança](seguranca.md) | Quem pode informar o dado e onde ele é validado |
| Vários testes disputam a máquina | [Sessões em paralelo](sessoes-em-paralelo.md) | Classe do comando e vagas da fila |
| A mudança está pronta para publicação | [Integração contínua e publicação](integracao-continua-e-publicacao.md) | Autorização, destino do PR e verificações exigidas |

O percurso de um pedido está no [exemplo do cupom no fluxo completo](fluxo-completo.md#exemplo-do-cupom-de-desconto).
