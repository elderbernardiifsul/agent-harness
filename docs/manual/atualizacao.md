# Atualização do harness instalado

O projeto guarda uma cópia do Baia Harness em `.harness/nucleo/`. A equipe escolhe quando trocar essa cópia. Baixar uma versão nova em outra pasta ainda deixa a loja com a versão anterior.

Depois da atualização, a equipe sabe de qual commit veio o núcleo e quais arquivos mudaram. Se a loja usa o método, o agente também confere as skills instaladas.

Versão conferida em 22/12/2026: 0.7.2. Os termos do método estão no [glossário](glossario.md).

## Desafio tratado

Ana Souza acrescentou um comando de revisão à loja. Se ela editou a cópia do núcleo, o `atualizar` recusa a troca para preservar o comando. Se criou uma [extensão do projeto](extensao-e-adaptacao.md), a atualização preserva o comando e pode prosseguir.

O `atualizar` compara os arquivos com o manifesto da instalação, em `.harness/nucleo/MANIFEST.json`. O manifesto é a lista dos arquivos e dos respectivos códigos de verificação, calculados a partir do conteúdo. O comando detecta uma edição manual mesmo depois do commit, quando o `git status` já não indica a mudança.

## Lugar no fluxo

| Item | Conteúdo |
|---|---|
| Etapa anterior | [Instalação](instalacao.md) ou atualização anterior |
| Entrada | Projeto instalado e clone da versão escolhida |
| Quem age | A equipe escolhe a versão. O agente confere a origem, simula a troca e aplica a mudança |
| Saída | Mudanças conferidas e registradas no ramo de integração |
| Etapa seguinte | Retomada das [sessões em paralelo](sessoes-em-paralelo.md) |

## Funcionamento

### Origem da atualização

Na loja, o agente trabalha no checkout principal, na `develop`. A versão nova fica fora do projeto. Se a instalação usou um clone de um só commit, o agente baixa outro conforme o passo 3 do [README](../../README.md#instalar-num-projeto-instruções-para-o-agente). Um clone completo pode ser atualizado na própria pasta.

O agente confere a origem e o commit com o desenvolvedor antes da simulação. Mesmo com `--simular`, o comando executa código do clone indicado em `--de`.

### Alcance da troca

| Parte da loja | Efeito de `tools/ah atualizar` |
|---|---|
| `.harness/nucleo/` | Troca a pasta inteira, inclusive a documentação e as extensões do núcleo |
| `AGENTS.md` | Reaplica o trecho do harness entre as marcas e preserva o texto da equipe |
| `CLAUDE.md` | Com o Claude Code configurado, repõe a linha `@AGENTS.md` se faltar |
| `.harness/config.json` e `.harness/extensoes/` | Preserva a configuração e as extensões da loja |
| `tools/ah`, `tools/ah.cmd` e ganchos | Informa diferenças e indica quando repetir o `init` do clone |
| Skills instaladas | A atualização delas fica a cargo de `tools/ah metodo atualizar` |

Na mesma máquina, as frentes usam o núcleo do checkout principal. A troca vale para todas assim que termina, ainda antes do commit. Na loja, Ana combina o horário com os colegas para evitar uma troca durante o trabalho.

### Recusa da atualização

Se o comando acusa uma mudança manual, Ana primeiro confere a lista de arquivos. Ela guarda o trabalho da loja fora do núcleo e só então decide o que pode descartar. A opção `--forcar` descarta edições locais do núcleo. Mesmo com ela, o comando recusa uma versão abaixo de `harnessMinimo` na configuração do projeto.

## Fundamentação

| Fonte | Evidência | Alcance |
|---|---|---|
| [Testes da atualização](../../teste/atualizar.test.mjs) | A simulação preserva os arquivos. O comando recusa mudanças manuais e preserva a extensão do projeto durante a troca | Repositórios descartáveis |
| [Referência do núcleo](../referencia/comandos.md#atualizar) e [do método](../referencia/comandos.md#metodo-atualizar) | As skills já instaladas têm uma trava de versão própria | A troca do núcleo e a atualização das skills podem terminar em momentos diferentes |

## Limites

- Sem o commit instalado no clone, o comando não confere se o commit escolhido é anterior a ele.
- Entre as duas renomeações de pasta, um gancho pode falhar por falta do núcleo. Depois da troca, o agente repete a ação.
- A atualização preserva a integração contínua da loja. Mudanças nela exigem uma conferência à parte.

## Conferência

1. Na pasta principal da loja, confira o ramo e os arquivos pendentes. No exemplo, o clone escolhido fica em `../agent-harness`.

   ```sh
   git status --short --branch
   git -C ../agent-harness rev-parse HEAD
   tools/ah atualizar --de ../agent-harness --simular
   ```

   Em uma loja descartável, a simulação com o próprio clone da instalação teve este resultado.

   ```text
   Nada a atualizar: .harness/nucleo/ já é o do clone (0.7.2 (96d3c41)).
   ```

2. Se houver mudanças, confira a lista antes de prosseguir. Para aplicar a troca, rode `tools/ah atualizar --de ../agent-harness`. Confira o resultado com `git status --short` e faça o commit indicado pelo comando.
3. Com a extensão `metodo` ligada, rode `tools/ah metodo atualizar --simular`. Confira a lista de skills. Para aplicar as mudanças, rode `tools/ah metodo atualizar` e faça o commit indicado.
4. Rode `tools/ah doctor`. Confira cada aviso, inclusive os de ganchos e de skills desatualizadas. Repita a simulação do núcleo. Com o mesmo clone, a resposta esperada é `Nada a atualizar`.
