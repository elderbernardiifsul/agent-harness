# Onboarding de desenvolvedor novo

Onboarding é a entrada de uma pessoa no time, do preparo da máquina ao primeiro pull request. O projeto tem um pacote em `docs/onboarding/`, com um índice e sete passos. A pessoa segue o pacote com o próprio agente e corrige nele o que faltou.

Depois da etapa:

- a máquina da pessoa passa na conferência final;
- o primeiro pull request está aberto;
- cada falha encontrada no pacote foi corrigida nesse pull request.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Pacote de onboarding | As páginas de `docs/onboarding/` |
| Dono do projeto | A pessoa que responde pelo projeto e pela configuração comum a todos |
| Lacuna | Uma resposta que falta, marcada na página com o ticket |
| Sigla | De 2 a 4 letras que identificam a máquina nas frentes |

Versão conferida: 0.7.2.

## Desafio tratado

Carla Dias entra no time da loja. Sem um texto de entrada, ela pergunta a Ana cada comando de instalação, cada acesso e cada regra. O agente de Carla tem a mesma dificuldade: ele só sabe o que está no repositório. Um guia escrito uma vez e nunca conferido também falha, porque as ferramentas e os caminhos mudam.

| Problema | Resposta da etapa |
|---|---|
| Cada passo depende de perguntar a alguém | Sete passos escritos, com a conferência de cada item |
| Guia desatualizado | O `tools/ah doctor` confere os caminhos. Quem entra corrige o que falhou |
| Cópia de regras que mudam em outro arquivo | O pacote só tem links para os documentos do projeto |
| Segredo num guia de instalação | O pacote cita o nome do acesso e quem o fornece, sem o valor |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Quando | Antes da entrada de uma pessoa, e de novo quando o pacote fica desatualizado |
| Entrada | As respostas do dono do projeto e o estado do repositório |
| Quem age | O agente do dono do projeto gera o pacote. O agente da pessoa nova acompanha a entrada |
| Saída | `docs/onboarding/`, dois relatórios em `docs/research/onboarding/` e o primeiro pull request |
| Etapa seguinte | O fluxo comum, da triagem à integração |

## Funcionamento

### Páginas do pacote

| Página | Conteúdo |
|---|---|
| `README.md` | O índice e a manutenção do pacote |
| `00-boas-vindas.md` | A meta da primeira semana e quem decide cada assunto |
| `01-principios.md` | O link para os princípios do `AGENTS.md` |
| `02-mapa-do-sistema.md` | O link para a arquitetura, o glossário e os registros de decisão de arquitetura (ADRs) |
| `03-maquina.md` | Cada ferramenta, com a instalação e a conferência |
| `04-metodologia.md` | O link para o método e o que é próprio do projeto |
| `05-trilha-de-leitura.md` | Os documentos do domínio, em ordem |
| `06-primeiro-pr.md` | O primeiro ticket, a revisão e quem faz o merge |
| `acessos.md` | Quem fornece cada acesso e onde ele fica |

Um projeto com cofre de segredos tem também a página `cofre.md`.

### Geração do pacote

A geração é uma frente comum, na trilha Plano de partida. O agente do dono do projeto carrega a skill `onboarding` e segue estes passos:

1. Faz doze perguntas ao dono do projeto e registra as respostas no ticket.
2. Escreve o relatório da máquina nova e o do método praticado, a partir do repositório e do histórico.
3. Propõe os princípios do projeto, que só entram no `AGENTS.md` com a resposta do dono.
4. Escreve as páginas.
5. Põe o link do pacote no `README.md` e uma caixa de seleção no modelo de pull request.
6. Roda cada conferência num clone novo e copia a saída real para a página.

A pergunta sem resposta vira uma lacuna marcada na página. O agente não inventa a resposta.

### Conferência do pacote

Na loja, a primeira versão do pacote tinha três falhas:

```
$ tools/ah doctor
…
aviso   Pacote de onboarding (metodo): 3 achado(s): docs/onboarding/README.md:1: o índice não liga os passos em ordem, de 00 a 06; docs/onboarding/02-mapa-do-sistema.md:2: caminho citado não existe: src/frete/calculo.js; README.md:1: o README.md da raiz não cita docs/onboarding/; corrija a página no mesmo PR e rode tools/ah doctor de novo (skill onboarding)
```

### Máquina nova

Carla clona o repositório no ramo de integração. O harness já vem no clone, e faltam só a sigla da máquina e os ramos locais:

```
$ git clone --branch develop <endereço> loja
$ cd loja
$ tools/ah doctor
…
FALHOU  Sigla sem choque: esta máquina não tem sigla; rode ah init --sigla <sigla>, com 2 a 4 letras minúsculas
FALHOU  Ramo base e ramos protegidos: faltam os ramos stage, main; rode ah init
…
$ tools/ah init --sigla cd
Preparei só esta máquina: o harness já está instalado no projeto.
Sigla desta máquina: cd
…
```

Depois, o `doctor` termina sem falha, e o `git status --short` sai vazio. As skills também vêm no clone.

### Acompanhamento pelo agente

Carla pede ao agente dela: "Acabei de entrar no projeto. Me acompanhe no onboarding." O agente lê o índice e as boas-vindas. Em seguida, começa o preparo da máquina junto com a leitura dos princípios e do mapa, porque a instalação demora.

Cada conferência que falha entra numa lista de achados. O agente pede o acesso à pessoa indicada em `acessos.md` e não pede o valor de um segredo na conversa.

### Primeiro pull request

O dono do projeto escolhe de antemão o primeiro ticket: pequeno, com teste e longe das partes que todos usam. Carla abre a frente, faz a mudança e corrige o pacote num commit separado:

```
$ tools/ah open aviso-de-estoque --tickets 18
…
$ git log --oneline -2
<hash> docs(onboarding): conferência do Node
<hash> feat(estoque): estoque mínimo
```

O trabalho de Carla vai até o pull request aberto. O merge fica com quem decide. O fim do ciclo depende de uma regra do projeto:

| O ramo de integração aceita push de Carla? | Fim do ciclo |
|---|---|
| Sim | Depois do merge, Carla atualiza o ramo de integração com `git pull`, roda `tools/ah close` com `--resumo` e envia o histórico |
| Não | Carla roda `tools/ah handoff`. Ana retoma a frente, faz o merge e a fecha |

No segundo caso, Carla atualiza o ramo de integração depois do fechamento. Em seguida, fecha o registro da própria máquina, sem mexer no ticket nem no histórico:

```
$ git pull origin develop
…
$ tools/ah close aviso-de-estoque
Registro local da frente cd-1 aviso-de-estoque fechado: nos tickets a frente cd-1 já não está passada (fechada em outra máquina). Não comentei nem mexi nos tickets, e o histórico não mudou.
```

### Manutenção

O índice tem o nome de quem mantém o pacote. O pacote é revisto em quatro momentos:

- um pull request muda algo citado nele;
- uma pessoa nova abre o primeiro pull request;
- o `doctor` dá aviso;
- o harness é atualizado no projeto.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Começar por tarefa simples | [Ju et al., 2021](https://arxiv.org/abs/2103.05055) | Aumentar aos poucos a dificuldade serve melhor a quem tem pouca experiência. Tarefas abertas servem melhor a quem já é experiente | Entrevistas com 32 desenvolvedores e 15 gestores da Microsoft |
| Documentação ajuda quem chega | [Ju et al., 2021](https://arxiv.org/abs/2103.05055) | 90% dos desenvolvedores concordaram que uma documentação completa e atualizada facilita o aprendizado | Questionário com 189 desenvolvedores da mesma empresa. A pergunta mede opinião |
| Espaço para perguntar | [Ju et al., 2021](https://arxiv.org/abs/2103.05055) | 98% concordaram que um ambiente seguro para perguntas facilita o aprendizado | O mesmo questionário |
| O leitor novo encontra o erro do texto | [Google, engenharia de software, cap. 10](https://abseil.io/resources/swe-book/html/ch10.html) | Quem conseguia corrigir os documentos muitas vezes não precisava consultá-los. Quem os usava não tinha um meio fácil de avisar o erro | Relato de uma empresa, sobre a antiga wiki interna |

Por isso, a correção do pacote faz parte do primeiro pull request. O pacote não substitui um ambiente em que se pode perguntar. Esse item teve a maior concordância no questionário.

Não foi encontrado estudo sobre a entrada de pessoas com o acompanhamento de um agente de código.

## Limites

- **O pacote depende das respostas do dono do projeto.** Sem elas, as páginas ficam com lacunas.
- **O `doctor` confere caminhos e links.** Ele não detecta um comando de instalação errado.
- **O método foi ensaiado só por agentes.** Um agente fez o papel da pessoa nova num projeto de laboratório. Falta o uso por uma pessoa.
- **A manutenção tem custo.** Num time que quase nunca recebe pessoas, um `README.md` curto pode bastar.
- **A sigla pode se repetir.** O `doctor` detecta o choque pelo histórico das frentes. Duas pessoas novas, ainda sem frente fechada, precisam combinar a sigla.
- **O primeiro ticket pode não existir.** Quando não há um ticket pequeno, o agente propõe dois ou três candidatos ao dono do projeto.

## Conferência

1. Confira o pacote. A resposta esperada é `ok`:

   ```
   $ tools/ah doctor | grep "Pacote de onboarding"
   ok      Pacote de onboarding (metodo)
   ```

   Sem a pasta `docs/onboarding/`, a resposta também é `ok`. Confira antes que ela existe, com `ls docs/onboarding`.

2. Teste a entrada numa pasta vazia. A variável `AH_ESTADO` evita que o teste mude a sigla da máquina em uso:

   ```
   $ git clone --branch develop <endereço> <pasta nova>
   $ cd <pasta nova>
   $ AH_ESTADO=<pasta vazia> tools/ah init --sigla zz
   $ AH_ESTADO=<pasta vazia> tools/ah doctor
   ```

   A última linha esperada começa com `0 falha(s)`. Sem nenhum aviso, ela é `Tudo certo.`

3. Procure as lacunas abertas do pacote:

   ```
   $ git grep -n "Lacuna" -- docs/onboarding
   ```
