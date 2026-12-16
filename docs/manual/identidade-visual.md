# Identidade visual

Esta etapa liga a aplicação a um repositório de identidade visual. Nesse repositório ficam as cores, a tipografia, as medidas e a marca, e cada versão dele é uma tag do Git. A aplicação recebe uma versão por vez. A etapa só existe em projeto com interface: tela, página ou aplicativo.

Depois da etapa:

- o time tem um repositório de identidade, separado da aplicação, com ao menos uma versão;
- a aplicação tem a pasta `identidade/`, copiada dessa versão, e o arquivo `identidade.trava.json`;
- o `tools/ah identidade cores` aponta as cores em hexadecimal, `rgb` e `hsl` escritas à mão no código.

Os termos do método estão no [glossário](glossario.md). Outros termos deste capítulo:

| Termo | Significado |
|---|---|
| Token de identidade | Um valor de desenho com nome, como uma cor ou um espaçamento. No código da tela fica o nome |
| Origem | O endereço do repositório de identidade, gravado no `.harness/config.json` |
| Trava da identidade | O arquivo `identidade.trava.json`, com a versão, o commit e o hash de cada arquivo instalado. Não é uma das travas T0 a T6 |

Versão conferida: 0.7.2.

## Desafio tratado

O agente que cria uma tela sem referência escolhe as cores no momento. A sessão seguinte, em outra tela, escolhe outras. Com várias frentes abertas, cada uma acrescenta os próprios valores ao código. Trocar a marca exige procurar cada valor no projeto inteiro.

| Problema | Resposta do harness |
|---|---|
| Cor diferente em cada tela | Tokens num lugar só, e `tools/ah identidade cores` para achar a cor escrita à mão, com os limites descritos no fim do capítulo |
| Versão da identidade desconhecida | Versão por tag, gravada na configuração e na trava da identidade |
| Arquivo gerado mudado à mão | O `tools/ah identidade conferir` recusa, e o `tools/ah doctor` acusa a falha |

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | Instalação do harness |
| Entrada | Projeto com interface e, quando já existe, o endereço do repositório de identidade |
| Quem age | O agente executa. O desenvolvedor decide entre criar e referenciar e autoriza |
| Saída | Repositório de identidade com uma tag, e dois commits na aplicação |
| Etapa seguinte | Triagem ou escolha da trilha |

A etapa é feita no checkout principal, no ramo de integração, sem frente. O comando `tools/ah identidade` só existe depois que a extensão está ligada nesse checkout. Depois disso, a instalação de uma versão nova pode ser feita numa frente.

Num projeto instalado sem essa etapa, o agente a sugere no primeiro trabalho em tela. A resposta do desenvolvedor fica no ticket. Com um "não", a sugestão não volta nesse ticket.

## Funcionamento

### Decisão entre criar e referenciar

O agente responde a três perguntas, em ordem:

1. O projeto tem interface? Se não tem, a etapa termina.
2. O time já tem um repositório de identidade? O agente sempre pergunta, porque outra pessoa pode ter criado um.
3. Onde ele está, ou vai estar? O endereço no GitHub é preferido ao caminho local, que só vale numa máquina.

### Criação a partir do modelo

A loja ainda não tem identidade. Com o "sim" de Ana, o agente cria o repositório `loja-identidade` a partir do [modelo](https://github.com/elderbernardiifsul/agent-harness-identidade), numa pasta ao lado do projeto. Nele, o agente grava o nome do projeto, gera os arquivos, roda os testes e cria a tag `v0.1.0`.

```mermaid
flowchart LR
    T[tokens e marca] -->|npm run gerar| D[dist/]
    D -->|commit e tag| V[v0.1.0]
    V -->|tools/ah identidade instalar| A[identidade/<br/>na aplicação]
    A --> U[Telas usam<br/>os tokens]
```

No modelo há uma marca de exemplo. Ela aparece na aplicação até o time trocar as cores e o símbolo, com a skill `identidade`.

### Instalação na aplicação

O agente liga a extensão `identidade` no `.harness/config.json`, com a origem, e roda `tools/ah metodo instalar`, que traz a skill. Depois, instala a versão:

```
$ tools/ah identidade versoes
v0.1.0
$ tools/ah identidade instalar --versao v0.1.0
identidade v0.1.0 instalada em identidade/ (50 arquivos, commit d623f5a78b72); trava em identidade.trava.json
Falta levar a identidade v0.1.0 para o ramo de integração develop:
  git add -- identidade identidade.trava.json .harness/config.json
  git commit -m "chore(identidade): instalar v0.1.0"
Depois rode: tools/ah doctor
```

O `instalar`, o `conferir` e o `cores` executam código baixado da origem. Por isso, o agente informa a origem e a versão e pede o "sim" de Ana uma vez para cada origem nova.

### Uso nas telas

Uma sessão escreve a tela do carrinho com uma cor fixa. O conferidor aponta o arquivo e a linha, e sai com código 1:

```
$ tools/ah identidade cores
1 cor(es) escrita(s) à mão:
src/carrinho.css:2: #aabbcc
Faça: troque pela variável do token (var(--…)), ou marque a linha com o comentário cor-permitida: <motivo> se a cor é de propósito.
```

### Mudança da identidade

A pasta `identidade/` é uma cópia e não é editada na aplicação. O arquivo mudado ali é recusado:

```
$ tools/ah identidade conferir
Recusado: identidade fora da versão travada (v0.1.0); identidade.css: alterado à mão
Faça: restaure os arquivos pelo git, ou, se a mudança foi de propósito, leve-a para os tokens do repositório de identidade e rode tools/ah identidade instalar --versao <nova> (com --forcar para sobrescrever)
```

A mudança é feita nos tokens do repositório de identidade e vira uma tag nova. A aplicação a recebe com outro `instalar`.

## Fundamentação

As fontes foram consultadas em 16/12/2026.

| Afirmação | Fonte | Achado | Alcance |
|---|---|---|---|
| Valores de desenho com nome, num lugar só | [Design Tokens Format Module 2025.10](https://www.designtokens.org/TR/2025.10/format/) | Token é uma informação ligada a um nome legível. O formato serve para trocar tokens entre ferramentas e manter uma fonte única | Relatório de um grupo da comunidade do W3C, que não é padrão do W3C. Não mede efeito |
| O número da versão indica o tipo de mudança | [Versionamento Semântico 2.0.0](https://semver.org/lang/pt-BR/) | A versão maior muda quando há incompatibilidade. A menor, com funcionalidade compatível. A correção, com conserto | Convenção de numeração |

O modelo segue o formato 2025.10, com uma diferença: a cor é escrita como texto hexadecimal, e não como objeto.

Não foi encontrado estudo que meça o efeito dos tokens na consistência de telas escritas por agentes. A separação em repositório próprio é decisão do autor do harness.

## Limites

- **Parte das cores escapa do conferidor.** Nome de cor (`red`), `oklch`, `lab` e `hwb` não são detectados. O hexadecimal de 3 dígitos em JavaScript e TypeScript também passa. Arquivos `.less` e `.sass` não são lidos. Por isso, o código 0 não prova que toda cor vem dos tokens.
- **Só a cor é conferida.** Espaçamento, fonte e tamanho escritos à mão não são apontados. As normas de tela do repositório de identidade dependem de leitura.
- **O conferidor não roda sozinho.** Nenhuma trava chama o `tools/ah identidade cores`. O time pode incluí-lo no comando de teste da integração contínua (CI), que precisa então de acesso à origem.
- **O `doctor` confere só o checkout principal.** Numa frente, a conferência é feita com `tools/ah identidade conferir`.
- **Origem local vale numa máquina.** Sem repositório remoto, o `tools/ah doctor` dos colegas avisa que a origem não existe.
- **São dois repositórios para manter.** Num projeto com uma tela só, o custo pode não compensar, e o desenvolvedor pode recusar a etapa.
- **Há casos sem ensaio.** Faltam a criação do repositório pelo `gh`, a origem privada, o Codex, o OpenCode e o Windows.

## Conferência

Rode os passos num projeto com a extensão `identidade` ligada, no checkout principal. Nenhum deles muda arquivo.

1. Compare a pasta com a versão travada:

   ```
   $ tools/ah identidade conferir
   identidade em dia: v0.1.0 (50 arquivos em identidade/)
   ```

2. Procure cores escritas à mão. Sem nenhuma, o comando sai com código 0:

   ```
   $ tools/ah identidade cores
   nenhuma cor escrita à mão: toda cor vem dos tokens.
   ```

3. Confira os itens da identidade na saída do `tools/ah doctor`:

   ```
   ok      Extensão identidade (harness)
   ok      Identidade igual à trava (identidade)
   ok      Origem da identidade (identidade)
   ```

A versão e a quantidade de arquivos mudam de um projeto para outro.
