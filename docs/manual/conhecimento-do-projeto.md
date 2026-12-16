# Conhecimento do projeto

Conhecimento do projeto é o conjunto de fatos e decisões que o time precisa encontrar depois: regras de negócio, motivos, combinados com o cliente. O método guarda cada tipo num lugar do repositório. A extensão opcional `wiki` acrescenta uma síntese por assunto, escrita pelo agente, em que cada artigo tem a lista das fontes. A etapa ocorre depois do fechamento de uma frente ou de uma reunião.

Depois da etapa:

- o fato ou a decisão está num documento do repositório;
- o artigo da wiki tem a lista das fontes, com os links;
- o que deixou de valer está marcado, com a data.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Fonte | O documento do projeto em que o fato foi registrado, como uma spec ou a ata de uma reunião |
| Artigo | Uma página da wiki sobre um assunto, com a lista das fontes |
| Ingestão | A leitura de uma fonte e a escrita do conteúdo dela nos artigos |
| Suspeito | Um número, uma data ou uma citação do artigo que não foi encontrado nas fontes dele |

Versão conferida: 0.7.2.

## Desafio tratado

Depois de alguns meses, a resposta para "qual é a regra do frete grátis?" está espalhada. Parte dela está numa spec, parte num ticket e parte numa reunião. O agente que não encontra a resposta pode completar a lacuna com algo plausível.

| Problema | Resposta da etapa |
|---|---|
| Informação em muitos documentos | Um artigo por assunto, com os links |
| Resposta sem fonte | A skill de consulta responde com o link do artigo |
| Número copiado errado | O `tools/ah wiki conferir` compara cada número, data e citação com a fonte |
| Regra antiga ao lado da nova | Blocos de status `Superado` e `Contestado` |
| Reunião que só existe na memória | A skill `reuniao-ingerir` gera um registro com o instante de cada fala |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Fechamento de uma frente, ou uma reunião |
| Entrada | Documentos novos ou mudados no repositório |
| Quem age | O agente escreve a wiki. O desenvolvedor pede a ingestão e resolve as contradições |
| Saída | Artigos, índice e registro da wiki, com commit |
| Etapa seguinte | Triagem e decisões dos próximos trabalhos, que consultam a wiki |

## Funcionamento

### Lugar de cada conhecimento

| Conhecimento | Lugar | Quem escreve |
|---|---|---|
| Significado de um termo do negócio | `GLOSSARY.md` | Skill `domain-modeling` |
| Decisão de arquitetura e o motivo | `docs/adr/` | Skill `domain-modeling` |
| Componentes do sistema e o fluxo entre eles | `docs/arquitetura/` | Skill `arquitetura` |
| Desenho de uma mudança | `docs/superpowers/specs/` | Skill `brainstorming` |
| Pesquisa em fonte externa | `docs/research/` | Skill `research` |
| Regra que todo agente precisa seguir | `AGENTS.md` | O desenvolvedor, ou o agente a pedido |
| Síntese de um assunto, com as fontes | `docs/wiki/`, com a extensão `wiki` | Skill `wiki-ingerir` |

A wiki não substitui os outros documentos. Eles são as fontes, e o artigo aponta para eles. Um projeto pequeno pode dispensar a wiki e ler os documentos diretamente.

### Ingestão

Ana Souza registrou a regra do frete grátis num registro de decisão de arquitetura (ADR). Ela pede: "Ingira a ADR 0001 na wiki." O agente lê a fonte e escreve o artigo, com texto inventado:

```markdown
# Frete grátis

> Fontes: [ADR 0001, 2026-11-20](../../adr/0001-frete-gratis.md)
> Atualizado: 2026-12-16

## Visão geral

Pedidos acima de R$ 250,00 têm frete grátis no Sul e no Sudeste desde 01/12/2026.
```

Cada artigo fica em `docs/wiki/<tema>/<artigo>.md`. O índice está em `docs/wiki/index.md`, e o registro das ingestões, em `docs/wiki/log.md`. As fontes permitidas são definidas na configuração, e o comando as lista:

```
$ tools/ah wiki fontes
docs/adr/0001-frete-gratis.md
docs/superpowers/plans/2026-12-16-cupom.md
```

### Conferência do artigo contra a fonte

O artigo acima tem um erro: na ADR, o valor é R$ 200,00. O comando o encontra:

```
$ tools/ah wiki conferir
# Conferência de evidência

## Suspeitos de fidelidade

docs/wiki/frete/frete-gratis.md
- 250,00
…
## Resumo
1 suspeito(s) de fidelidade, 0 erro(s) de evidência, 1 de 2 arquivo(s)-fonte citados
```

O comando procura na fonte cada data, horário e citação longa do artigo. Procura também os números com vírgula, com ponto, com sufixo, como `%`, ou com quatro dígitos ou mais. O que não está na fonte vira suspeito, e o agente julga o motivo com a skill `wiki-conferir`. O número pode ter sido copiado errado ou calculado a partir de outros. A fonte também pode ter mudado.

O erro de evidência é o artigo que não pode ser conferido, por exemplo sem a lista de fontes ou com um link quebrado.

A mesma conferência detecta a fonte que mudou. Outra frente trocou o valor da ADR para R$ 180,00. O artigo, já corrigido para R$ 200,00, virou suspeito. O fechamento dessa frente avisou antes:

```
Wiki: a frente mudou fonte(s) sem ingestão (docs/adr/0001-frete-gratis.md). Sugestão: ingira com a skill wiki-ingerir antes de começar outra coisa.
```

### Informação superada ou em disputa

A afirmação antiga não é apagada. Ela recebe um bloco de status logo abaixo:

| Bloco | Uso |
|---|---|
| `Superado` | Uma decisão nova substituiu a afirmação. O bloco tem a data e a fonte nova |
| `Contestado` | Duas fontes discordam, e ninguém decidiu ainda. O nome de quem decide fica no bloco |

O agente não resolve a contradição por conta própria. Uma decisão registrada em ADR ou em ticket prevalece sobre o que foi dito antes numa reunião.

### Consulta

Com a skill `wiki-consultar`, o agente responde a uma pergunta com o link do artigo. Se a wiki não cobre o assunto, ele diz isso e indica a fonte que cobre, quando existe.

### Reunião com o cliente

A skill `reuniao-ingerir` transforma a gravação em texto conferível. Antes, o agente lembra o desenvolvedor do consentimento dos participantes. Ele pergunta também se a gravação pode entrar no repositório. O padrão é deixá-la fora. A pasta de destino e a instalação de ferramentas dependem da confirmação do desenvolvedor.

O resultado é uma pasta em `docs/reunioes/`, com cinco partes:

- o `README.md`, com a data, os participantes, as fontes e o que ficou incerto;
- a transcrição, com o instante e o falante de cada fala;
- os fatos por trecho da reunião, separados das hipóteses e das decisões;
- as capturas de tela, quando há vídeo;
- o arquivo `sobras.md`, com o que ficou em dúvida para o desenvolvedor decidir.

Os fatos entram depois na wiki, com a pasta da reunião como fonte. Senha e documento pessoal são cortados da transcrição e dos fatos. A conversa particular fica fora dos fatos, mas pode continuar na transcrição.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Wiki escrita e mantida pelo agente | [Karpathy, *LLM Wiki*](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) | Pessoas abandonam wikis porque a manutenção cresce mais que o valor. O agente pode assumir esse trabalho | Proposta do autor, sem medida |
| Conhecimento no repositório | [OpenAI, engenharia do harness](https://openai.com/index/harness-engineering/) | Um `AGENTS.md` curto serve de índice, e os documentos do repositório são o registro oficial | Relato do fabricante, num projeto interno |
| Documento com dono e revisão | [*Software Engineering at Google*, cap. 10](https://abseil.io/resources/swe-book/html/ch10.html) | A wiki interna sem donos ficou desatualizada e com duplicatas. A documentação melhorou no controle de versão, com donos e revisão | Relato de uma empresa, com documentação escrita por pessoas |
| Documentação boa acompanha desempenho | [DORA, qualidade da documentação](https://dora.dev/capabilities/documentation-quality/) | A qualidade da documentação interna está associada ao desempenho da organização | Associação em questionários, e não prova de causa |

O relato do Google serve de alerta. Uma wiki sem responsável fica desatualizada, e o agente só a atualiza quando alguém pede. A wiki do harness fica no repositório, passa pelo mesmo commit do código e tem uma conferência automática. Essas escolhas respondem a parte do problema.

Não foi encontrado estudo que meça se uma wiki mantida por agente melhora as respostas em projetos de software.

## Limites

- **A conferência só compara texto.** Ela encontra um número trocado. Uma frase errada sem número, data ou citação passa.
- **Inteiro pequeno não é conferido.** "3 regiões" não vira suspeito, mesmo que na fonte estejam 2.
- **A fonte pode estar errada.** O artigo fiel a uma spec desatualizada está errado também.
- **A extensão só avisa.** Ela não recusa o fechamento de uma frente que mudou uma fonte.
- **A ingestão tem custo de modelo e de revisão.** Cada fonte é lida inteira, e os artigos relacionados são atualizados.
- **Gravação é dado pessoal.** O consentimento é responsabilidade do time. O harness só lembra de pedi-lo.
- **O ticket não é fonte.** A wiki cita arquivos do repositório. Uma decisão que só está num ticket precisa ir para um documento antes.

## Conferência

Rode os passos no checkout principal. Os passos 2 a 4 exigem a extensão `wiki` ligada.

1. Veja que documentos de conhecimento o projeto já tem:

   ```
   $ git ls-files GLOSSARY.md AGENTS.md docs/adr docs/arquitetura docs/wiki
   ```

2. Liste as fontes que a wiki pode citar:

   ```
   $ tools/ah wiki fontes
   ```

3. Confira os artigos. Sem wiki, a resposta é a recusa `Não achei a wiki em docs/wiki`. Com ela, os suspeitos e os erros estão no resumo:

   ```
   $ tools/ah wiki conferir
   ```

4. Escolha um número de um artigo e procure-o na fonte citada. Ele deve aparecer escrito do mesmo jeito:

   ```
   $ grep -n "200,00" docs/adr/0001-frete-gratis.md
   ```
