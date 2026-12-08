---
name: documentar
description: Use para escrever ou mudar README, guia, referência, manual ou texto lido por agente (skill, AGENTS.md), para revisar um texto antes do commit, ou quando uma mudança de comportamento afetar a documentação.
---

# Documentar

Resultado esperado: o texto está num lugar só, segue as regras da skill `escrita` e foi revisado antes do commit. A revisão respondida está no ticket ou no PR. Sem ticket nem PR, ela está na mensagem do commit.

As regras de escrita ficam na skill `escrita`, e não nesta. Ao carregar esta skill, carregue também a `escrita` e leia a `referencia/regras.md` da pasta dela.

## Passos

1. **Leitor e objetivo.** Antes da escrita, responda em uma linha cada: quem lê o texto, o que o leitor já sabe e o que ele precisa fazer depois da leitura. As outras perguntas do planejamento estão na regra 1 da `escrita`. Para texto lido por agente (skill, `AGENTS.md`, instrução de sessão), carregue também a `writing-for-agents`: a estrutura do texto vem dela, e a frase segue a `escrita`.
2. **Lugar.** Escolha onde o texto fica. Cada informação tem um lugar só. Nos outros lugares, entra um ponteiro, sem cópia.

   | Conteúdo | Lugar |
   |---|---|
   | Termo e definição | `GLOSSARY.md` |
   | Motivo de uma decisão | ADR em `docs/adr/` |
   | Organização do sistema | `docs/arquitetura/README.md`, com a skill `arquitetura` |
   | Uso de um comando ou de uma opção | a referência do projeto |
   | Proposta, o que ainda não existe | a spec |

   Numa mudança de comportamento, procure no repositório o nome do comando, da opção ou do arquivo mudado (com `git grep`). Atualize no mesmo trabalho cada texto que o cita: README, guia, referência, `AGENTS.md`.
3. **Escrita.** Escreva com a skill `escrita`, no modo escrever.
4. **Revisão antes do commit.** Na revisão, o texto é conferido com as regras 2 a 7 e 9 de `referencia/regras.md` da `escrita`. A revisão fecha com a lista de revisão da regra 8. A forma da revisão depende do tamanho da mudança:
   - Texto novo ou mudança maior que um parágrafo: peça a revisão a um revisor novo, um subagente sem o contexto da escrita. Entregue a ele o texto, o leitor, o objetivo e a skill `escrita`. O revisor confere o texto com as regras 2 a 7 e 9, responde item por item da lista de revisão (regra 8 da `escrita`) e aponta cada trecho que falha, com o número da regra. Sem subagente, confira o texto inteiro com as mesmas regras e a lista, numa passada separada da escrita.
   - Mudança de uma linha ou outro ajuste pequeno, como um comando renomeado: confira o trecho na própria sessão com as mesmas regras e a lista de revisão.
   - Em qualquer dos casos, confira também que cada comando e cada caminho citado existe.

   Conserte cada trecho que falhou antes do commit e confira o conserto de novo.
5. **Pronto.** O trabalho termina quando:
   - a revisão respondida está no ticket ou no PR, com o que falhou e como ficou. Sem ticket nem PR (projeto sem rastreador ou trabalho fora de frente), a revisão respondida vai na mensagem do commit;
   - cada comando e cada caminho citado existe;
   - o comportamento antigo não está descrito em nenhum outro texto do repositório.
