---
name: wiki-ingerir
description: "Compila uma fonte do projeto (ADR, spec, pesquisa, reunião, glossário, decisão em ticket) na wiki do projeto, com cada número, data e citação conferido na fonte. Também move um artigo de tema. Use para ingerir na wiki, adicionar à wiki, ingestão em lote, mover artigo da wiki, ou quando o harness lembrar que há fonte nova sem ingestão."
---

# Ingerir na wiki

**Problema:** o conhecimento do projeto fica espalhado em documentos que ninguém relê, e a resposta que sai de memória parece certa sem ter fonte. A ingestão compila uma fonte em artigos da wiki que citam de onde veio cada afirmação.

Antes de escrever, leia o formato: `.harness/nucleo/extensoes/wiki/formato.md` (artigo, blocos de status, índice, log e o que é literal de alto sinal). Ele é o único lugar do formato. O que fazer está nesta skill.

## O que é fonte

- Fonte é o que `tools/ah wiki fontes` lista. A lista vem de `extensoes.wiki` no `.harness/config.json`. Não a repita, não a adivinhe. A pasta da própria wiki nunca é fonte.
- A ingestão lê a fonte onde ela está e **nunca a edita**. Fonte que parece errada ou desatualizada: relate ao desenvolvedor. A correção é na fonte, fora da wiki.
- **Fonte externa** (URL, PDF, texto colado na conversa) entra no repositório antes: proponha a pasta que lhe cabe entre as fontes e só grave com o "sim" do desenvolvedor.

## Criação da wiki

Se a pasta da wiki não existe, crie só o que falta, sem sobrescrever: `index.md` com `# Índice da wiki` e `log.md` com `# Log da wiki`. Só a ingestão cria a wiki.

## Passos

1. **Escolha da fonte.** Um arquivo, ou poucos. Fonte grande (uma spec, a pasta de uma reunião) pode ir por seção ou assunto. Diga qual recorte. Leia a fonte (ou o recorte) inteira antes de escrever.
2. **Triagem.** Procure na wiki as entidades da fonte e seus sinônimos (índice e busca no texto) e declare a disposição:
   - **Novo**: cria artigo(s). **Atualização**: incorpora a artigo(s) existente(s). **Contestado**: contradiz o que está na wiki. As três disposições se combinam na mesma fonte.
   - **Sem material**: nada além do que a wiki já tem. Registre no log com a entrada "sem material" do formato e pare. Não force artigo de fonte rala.
3. **Compilação.** Mesma tese de um artigo → incorpore a ele e acrescente a fonte ao campo Fontes. Conceito novo → artigo novo na pasta de tema mais próxima. Atravessa temas → na mais relevante, com Veja também.
   - **Localize antes de escrever:** todo número, data, horário e citação é achado na fonte (busca ou leitura) e escrito como está. Mostre os componentes do valor derivado. Não achou: tire ou diga sem precisão.
   - **Decisão prevalece:** ADR, decisão registrada em ticket e verbete do glossário valem sobre o que foi dito antes em specs, reuniões e pesquisas. Marque o que ficou para trás com **Status: Superado**. Marque as fontes que discordam sem decisão com **Status: Contestado**, apontando quem decide. O agente registra a divergência na wiki e não a resolve por conta própria.
   - Use os termos do glossário do projeto e linke o glossário em vez de redefinir.
   - Escreva o artigo pelas regras da skill `escrita`.
4. **Cascata.** Busque na wiki inteira (não só no índice) as entidades e afirmações que a fonte toca. Atualize cada artigo afetado, com nova data em Atualizado. Página arquivada nunca entra na cascata.
5. **Índice e log.** Uma linha por artigo tocado no índice. Tema novo ganha a linha de descrição. Uma entrada de ingestão no log.
6. **Conferência.** Rode `tools/ah wiki conferir <artigos tocados>`. Cada suspeito é corrigido (achar na fonte, mostrar componentes, tirar) ou explicado ao desenvolvedor. Nenhum erro de evidência fica.
7. **Commit** dos artigos, do índice e do log juntos. O commit que acrescenta a entrada de ingestão ao log marca a última ingestão. É por esse commit que o harness deixa de lembrar desta fonte.

## Ingestão em lote

Ingira em lote só quando o desenvolvedor pede uma pasta ou um tema inteiro. Ler pode ser em paralelo, mas compilar não: compile uma fonte por vez, porque índice, log e cascata são estado compartilhado. Comece pelas fontes de decisão e termine pelo que é histórico: glossário e ADRs, decisões em ticket, specs e planos, reuniões, e por último pesquisas e análises. Assim o que foi superado já entra marcado.

## Mover um artigo

Mova um artigo só a pedido, ou quando uma ingestão abre um tema que o artigo passa a integrar. O conhecimento do artigo não muda. Por isso, a data em Atualizado também não muda.

1. `git mv` para a pasta nova (um nível só), para o histórico seguir o arquivo.
2. Reescreva os links relativos de dentro do artigo (Fontes, corpo, Veja também) que a mudança quebrou.
3. Busque o nome do arquivo na wiki inteira e corrija cada link de entrada, inclusive em páginas arquivadas. Link de fonte fora da wiki para o caminho antigo: relate ao desenvolvedor (nenhuma operação da wiki edita fontes).
4. Índice: a linha sai do tema antigo e entra no novo. Log: a entrada "mover" do formato.
5. `tools/ah wiki conferir`: nenhum erro de evidência pode aparecer por causa do movimento.

## Critério de pronto

A fonte está citada no campo Fontes de pelo menos um artigo (ou registrada como sem material), o que mudou está no índice e no log, e `tools/ah wiki conferir` não lista suspeito sem explicação.

---

Reescrita genérica da skill de [astro-han/karpathy-llm-wiki](https://github.com/astro-han/karpathy-llm-wiki) (MIT, commit eafcc77); licença em `LICENSE-karpathy-llm-wiki`, nesta pasta.
