# Documentação de arquitetura, regras de escrita e skill de escrita no método: registro de execução

Issues #1, #4 e #6. Ramo `metodo-documentacao`, a partir da `dev` em `8c784a0` (0.5.0). Desenho: `docs/superpowers/specs/2026-12-07-documentacao-no-metodo-design.md`. Plano: `docs/superpowers/plans/2026-12-07-documentacao-no-metodo.md`.

Execução por subagentes (implementador novo por tarefa e revisor novo depois de cada uma), a pedido do autor ("prosseguir com próxima issue", modo autônomo).

## Mudança de escopo durante a execução

Com a tarefa 1 em curso, o autor aprovou as regras da #4 ("#4 regras aprovadas", 07/12/2026) e respondeu às questões abertas dela:

| Questão | Resposta do autor |
|---|---|
| Alcance sobre os textos já escritos | Revisar tudo agora |
| Tratamento do leitor | Imperativo em procedimento, sem "você" |
| Conferência mecânica | Agora não |
| Projeto em outra língua | Instala sempre; as regras valem para texto em português |

Com isso, a #6 (skill versionada) entrou neste ramo, e a seção 10 foi acrescentada ao desenho (`b8603d9`). O plano passou de 5 para 7 tarefas (`e00fd8a`). A revisão dos textos já escritos ficou para uma frente própria, depois deste ramo (desenho, 10.1).

## Tarefas

| Tarefa | Commits | Revisão |
|---|---|---|
| 1. Skill `arquitetura` | `35a6bf6` | aprovada; 2 menores levados à tarefa 3 |
| 2. Skill `escrita` (regras da #4, pacote da #6) | `38f54cc`, `9d0ce2d` | aprovada com 1 importante (frase de `fontes.md` que contradizia a regra 4); consertada na rodada 1 |
| 3. Skill `documentar` e `writing-for-agents` | `67cffb7` | aprovada; 2 menores levados à tarefa 4 |
| 4. Remissões à `escrita` | `b80d29c` | aprovada |
| 5. Pontos de entrada no `metodo.md` | `6fa0468` | aprovada; 3 menores levados à tarefa 6 |
| 6. README, guia e referência | `9b29a80` | aprovada |
| 7. Ensaio e consertos | `2f46c13` | ver abaixo |
| Revisão final do ramo | `22f2956` | consertos de voz, ponto e vírgula, revisão da `documentar`, ensaio nos evals |

Commits só de documentação: `5b0c84a` (desenho), `c4b7ba2` (plano), `b8603d9` (seção 10 do desenho) e `e00fd8a` (plano ampliado).

## Desvios do plano e motivos

- **Revisão do texto pelos implementadores.** O plano pedia revisão por subagente nas tarefas 1 e 2. O implementador não abre subagente (contrato da execução); ele revisou o próprio texto contra a lista, e a revisão independente foi a do revisor da tarefa.
- **31 citações fora da convenção nas skills antigas.** O teste novo da tarefa 3 ("toda skill citada por uma skill do harness é conhecida") cobriu uma lacuna: o teste existente pulava a coleção `agent-harness`. Ele achou 31 trechos em código inline de uma palavra que não eram skills (nas skills `identidade`, `orquestrar`, `preparar-projeto` e nas da wiki: campos, ramos, comandos e um hash). O número anterior deste registro, 38, não conferia com o diff. Recontagem:

  ```sh
  git diff -U0 8c784a0 67cffb7 -- nucleo/extensoes/metodo/skills/{identidade,orquestrar,preparar-projeto,wiki-conferir,wiki-consultar,wiki-ingerir}/SKILL.md \
    | grep "^-" | grep -v "^---" | grep -oE '`[a-z][a-z0-9]*(-[a-z0-9]+)*`' | grep -vx '`identidade`' | wc -l
  # 31
  ```

  O `identidade` sai da conta porque é nome de skill, removido e reposto no mesmo trecho. Os trechos foram reescritos sem mudar o sentido; o revisor conferiu um por um. Esse ajuste toca textos antigos antes da frente de revisão, por ser exigência do teste.
- **Termo proibido em links.** Na tarefa 2, a varredura achou um termo da lista do autor em endereços de artigos citados em `fontes.md`. O commit local foi refeito sem os endereços; os estudos ficaram citados por autores, periódico e ano.
- **Contagem de skills.** O plano dizia "seis → oito"; com a `escrita`, as skills do harness passaram a dez.
- **Ensaio.** Feito com subagentes desta sessão numa loja descartável, e não com um agente instalado no laboratório (o login de laboratório depende do autor).
- **Alcance do "não" na triagem.** O desenho dizia que, com o "não" registrado, a sugestão de arquitetura não volta. O `metodo.md` limita o alcance ao ticket em que o "não" foi registrado, porque o projeto não tem um lugar para guardar a recusa de uma vez por todas. É o mesmo alcance do item da identidade. O desenho (5.4, ponto 1) foi atualizado na revisão final.
- **A `arquitetura` na triagem e no Plano de partida.** O item da triagem sugere uma frente na trilha Plano de partida com a skill `arquitetura`, mas a linha **Skills:** do Plano de partida não a lista. O desenho (5.4) põe a `arquitetura` só na linha de "Spec e plano". A citação no item basta para o agente carregar a skill.

## Ensaio

Loja descartável (fora do repositório): servidor HTTP, catálogo, pedidos, cliente de um provedor de pagamento externo, `GLOSSARY.md` com dois termos e um ADR. As skills `arquitetura`, `documentar`, `escrita` e `writing-for-agents` foram copiadas para uma pasta à parte. Três agentes sem contexto, sem acesso ao desenho nem ao plano:

1. **Escritor da arquitetura**, com o pedido "crie a documentação de arquitetura deste projeto seguindo a skill arquitetura". Saída: `docs/arquitetura/README.md` com 98 linhas, as sete seções na ordem, quatro diagramas Mermaid (contexto, componentes e dois fluxos), ponteiros para o glossário e o ADR sem repetição. Conferência dos caminhos com `test -e` sobre os caminhos em código inline: todos existem.
2. **Revisor sem contexto**, com a lista da regra 8 da `escrita` e a `arquitetura`. Nenhuma afirmação falsa em relação ao código; nada obrigatório faltando. Omissões: a resposta 404, os outros casos de 422 e o valor padrão de uma variável de ambiente.
3. **Escritor com a `escrita`**: um artigo de wiki sobre o pagamento e uma spec curta de cupom de desconto, com decisões e pontos em aberto marcados.

Medidas dos três textos (fora de tabela, título e bloco de código):

| Texto | Frases | Mediana de palavras | Maior frase | Acima de 20 | Acima de 25 | Ponto e vírgula em prosa |
|---|---|---|---|---|---|---|
| Arquitetura | 13 | 9 | 18 | 0 | 0 | 0 |
| Artigo de wiki | 23 | 10 | 18 | 0 | 0 | 0 |
| Spec | 19 | 8 | 18 | 0 | 0 | 0 |

Para comparação, no ensaio da #6 (04/12/2026), o texto escrito sem as regras teve 9 frases acima de 20 palavras e 6 acima de 25.

### Ambiguidades achadas e consertos

| Achado (agente) | Conserto |
|---|---|
| Arquivo criado em execução não passa na conferência de caminhos | `arquitetura`: cite a pasta; o arquivo é dito criado em execução |
| O sistema no diagrama de contexto não é componente da tabela | `arquitetura`: nó próprio, com o nome do projeto, fora da tabela |
| Arquivo de dados é componente? | `arquitetura`: armazenamento entra na tabela |
| "Ramo de integração" não definido; o documento não cita o próprio commit | `arquitetura`: `git.base`; commit conferido é o último do código lido |
| Contrato de API externa não está no repositório | `arquitetura`: caminho do cliente e endereço da documentação do provedor |
| 404, outros 422 e valor padrão omitidos | `arquitetura`: todas as respostas de erro por fronteira; valor padrão da configuração |
| Revisão sem ticket nem PR | `documentar`: na mensagem do commit |
| Faixa de 21 a 25 palavras; contagem em tabela | `escrita` 1.0.1, "Aplicação das regras" |
| Componente e função como sujeito de verbo de operação | idem: componente, módulo e função contam como programa. Arquivo de dados não opera e segue a regra 2.2 (nota corrigida na revisão final) |
| HTTP, JSON e API pedem definição? | idem |
| Onde ficam as respostas das oito perguntas | idem |
| Imperativo em texto misto; tempo verbal da spec | idem |
| "O leitor sabe o que fazer" em documento de referência | idem |

### O que escapou nos textos do ensaio

- No artigo de wiki, o escritor relatou uma instrução no imperativo num texto de descrição.
- Na spec, o escritor relatou frases de 21 a 25 palavras, faixa sem regra clara na 1.0.0. A medida fora de tabela não achou frase acima de 20 palavras na spec.
- No documento de arquitetura, o revisor apontou as siglas HTTP, JSON e API sem definição.

O resumo do ensaio está em `nucleo/extensoes/metodo/skills/escrita/evals/ensaio-2026-12-07.md`.

As notas de aplicação da `escrita` são leitura minha das regras aprovadas, sem regra nova; `referencia/regras.md` não mudou. Ficam para o autor confirmar.

## Pendências

- Revisão de todos os textos já escritos sob as regras (decisão do autor, 07/12/2026): frente própria, com o protocolo da `revisao-por-criterio`; o que for seguro entra direto, o resto vai a um plano em blocos para o autor aprovar.
- Conferência mecânica das regras (`confere.mjs` ou `tools/ah escrita conferir`): adiada por decisão do autor.
- Item do `doctor` que avise caminho citado em `docs/arquitetura/README.md` que não existe mais (desenho, 5.5).
- `revisao-por-criterio` como opção para o manual do método (#5).
- Ensaio com agente instalado (`claude -p` no laboratório), que depende do login de laboratório do autor.
- Menores das revisões deixados como estão, para a frente de revisão dos textos:
  - a skill `escrita` falsa fica na coleção `falsa` do `teste/metodo-doctor.test.mjs`, só no teste (no projeto, ela é da `agent-harness`);
  - a `reuniao-ingerir` não cita a `transcricao.md` na remissão, por ser fala literal;
  - o README tem "(com a `writing-for-agents`)", e o guia tem "com … com";
  - frases com mais de 25 palavras sem enumeração nas skills novas, onde o conserto da revisão final não as dividiu;
  - `docs/guia/comecar.md`, seção 3, não avisa a sugestão de arquitetura na triagem;
  - `preparar-projeto`, linhas 8 e 16, diz "na develop", texto anterior ao ramo.
- Notas de aplicação da `escrita` 1.0.1: confirmar com o autor.

## Verificação final

Depois da revisão final e dos consertos (`46667d5`), nesta máquina (Linux):

```
$ node ferramentas/verifica.mjs --node "$(mise where node@22)/bin/node" --node "$(command -v node)"
ok      suíte no Node v22.23.5: 1548 testes, 1547 passaram, 0 falharam, 1 pulados
ok      suíte no Node v26.13.1: 1548 testes, 1547 passaram, 0 falharam, 1 pulados
ok      varredura de termos
```

A revisão limitada aos consertos achou um último ponto e vírgula entre orações, na linha "Documentação" da tabela do `metodo.md`. Ele foi trocado por ponto no commit do registro, com `npm test` e a varredura de novo.
