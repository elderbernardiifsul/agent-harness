# Extensão do harness e adaptação a outro agente

Uma extensão acrescenta uma regra ou um comando ao projeto. Um adaptador liga os ganchos de um agente ao núcleo. O gancho é a chamada que o agente faz em determinado momento, como antes de editar um arquivo.

Na loja de Ana Souza, a equipe quer registrar o pedido de revisão e experimentar outro agente. São duas mudanças, com locais de trabalho e provas diferentes.

Versão conferida em 22/12/2026: 0.7.2. Os termos do método estão no [glossário](glossario.md).

## Desafio tratado

O registro de revisão precisa sobreviver à [atualização do núcleo](atualizacao.md). A regra pertence à loja e fica na pasta de extensões do projeto.

Já a recusa de uma edição depende de o agente chamar o gancho antes de gravar. Se o agente não oferece essa chamada, uma extensão de revisão sozinha não impede a edição.

## Lugar no fluxo

| Item | Extensão da loja | Adaptador de agente |
|---|---|---|
| Etapa anterior | Identificação de uma regra própria do projeto | Consulta à [tabela de capacidades](../referencia/capacidades-por-agente.md) |
| Entrada | Regra e exemplos de uso | Eventos disponíveis e exemplos de entrada e saída do agente |
| Quem age | A equipe da loja | Quem mantém o adaptador, no clone do Baia Harness |
| Saída | Extensão configurada e testada | Adaptador registrado, com testes e ensaio no agente real |
| Etapa seguinte | Uso nas frentes da loja | Instalação dos ganchos e conferência na máquina de cada pessoa |

## Funcionamento

### Extensão do projeto

No [guia de criação](../extensoes/como-estender.md), a extensão `revisao` guarda o estado da revisão de cada frente. O comando `tools/ah revisao pedir` registra o pedido. Se a revisão ainda está pendente, a extensão recusa o fechamento da frente. Depois da revisão, o agente registra a conclusão com `tools/ah revisao feita`.

A equipe pode conferir a ligação da extensão antes de escrever o comando. O módulo mínimo da loja fica em `.harness/extensoes/revisao/extensao.mjs`.

```js
export default {
  versaoDaInterface: 1,
  descricao: 'revisão da loja',
};
```

No objeto `extensoes` de `.harness/config.json`, a equipe acrescenta `"revisao": true` e mantém as outras chaves. Nesse ponto, o `doctor` já reconhece a extensão. O comando e a recusa ainda dependem da implementação descrita no guia.

O comando completo usa `ctx.frente` para ler a frente da sessão. A gravação com `ctx.gravarCampos` fica restrita aos dados da extensão naquela frente. A equipe testa os dois resultados do fechamento, com a revisão pendente e com a revisão feita.

### Adaptador de agente

O núcleo usa quatro tipos de evento. Cada adaptador declara em `EVENTOS_ENTREGUES` quais deles consegue entregar.

| Evento | Uso pelo núcleo |
|---|---|
| `inicio` | Registro da sessão e resumo inicial |
| `sinal` | Atualização do sinal de vida |
| `antes` | Exame do comando ou da edição antes da execução |
| `fim` | Encerramento da sessão ou indicação de continuação |

O caminho de uma edição, quando o agente oferece o gancho, é o seguinte.

```text
Agente → gancho → adaptador → evento antes → núcleo
Agente ← resposta no formato do agente ← adaptador ← decisão
```

O [roteiro de adaptação](../agentes/escrever-um-adaptador.md) parte de exemplos gravados com o agente real. No clone do harness, o autor implementa a tradução em `nucleo/adaptadores/` e registra o adaptador. O modelo de ganchos fica em `modelos/`. O `init` do clone instala os ganchos no projeto de ensaio.

## Fundamentação

| Fonte | Evidência | Alcance |
|---|---|---|
| [Ensaio do guia de extensão](../referencia/ensaio-guia-de-extensao.md), 13/11/2026 | Um agente sem contexto criou o comando `idade` e três testes a partir do guia | Um comando de leitura, sem trava nova |
| [Ensaio do roteiro de adaptação](../referencia/ensaio-roteiro-de-adaptacao.md), 26/11/2026 | O Codex identificou o que faltava para seu adaptador | Diagnóstico, sem instalação de um adaptador novo |
| [Contrato dos adaptadores](../agentes/contrato.md) e [interface de extensão](../extensoes/interface.md) | A tradução de eventos e o registro de regras da loja têm interfaces próprias | Contratos desta versão do harness |

## Limites

- Se uma extensão do projeto e uma do núcleo têm o mesmo nome, vale a do projeto. O `doctor` avisa sobre a coincidência.
- Um teste de contrato pode passar mesmo quando o agente não entrega um evento. O teste confere se o adaptador declarou a ausência.
- Os testes com exemplos gravados não provam que o agente instalado chama o gancho. Essa parte depende do [ensaio com o agente real](../agentes/provar.md).

## Conferência

1. Em uma loja descartável, instale o módulo mínimo e ligue a extensão. Rode `tools/ah doctor`. A linha obtida no laboratório foi a seguinte.

   ```text
   ok      Extensão revisao (projeto)
   ```

2. Depois de concluir o guia, rode `tools/ah --help`. Confira se `revisao` aparece entre os comandos de extensões. Na raiz da loja, rode os testes do guia. Os três devem passar.

   ```sh
   node --test ".harness/extensoes/revisao/*.test.mjs"
   ```
3. No clone do Baia Harness, confira o contrato de um adaptador existente. O exemplo usa o Antigravity.

   ```sh
   AH_ADAPTADOR=antigravity node --test teste/contrato-adaptadores.test.mjs
   ```

   O comando deve terminar com código 0. Confira também a ausência declarada do evento `fim`.

4. Para um adaptador novo, repita a prova com o nome dele e rode a suíte completa. Siga o [roteiro de prova](../agentes/provar.md) em um projeto descartável. Registre a versão do agente, as recusas observadas e os [limites do ensaio](limites-e-ensaios.md).
