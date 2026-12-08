---
name: wiki-consultar
description: "Responde pelo que está na wiki do projeto, com links para os artigos, e arquiva a resposta na wiki quando pedirem. Use para perguntas como 'o que a wiki diz sobre X', 'o que sabemos sobre Y', 'resuma tudo sobre Z', 'compare A e B pela wiki', ou 'guarde esta resposta na wiki'."
---

# Consultar a wiki

**Problema:** resposta plausível sem fonte. Quem pergunta pelo projeto merece a resposta que o projeto registrou, e não a que o agente lembra de outro lugar. A resposta vem com o caminho até o registro.

O formato da wiki (artigo, página arquivada, índice, log) está em `.harness/nucleo/extensoes/wiki/formato.md`. A pasta da wiki vem de `extensoes.wiki.pasta` no `.harness/config.json` (padrão `docs/wiki/`).

Se a wiki não existe, diga: "A wiki ainda não tem ingestão. A skill wiki-ingerir cria a wiki." Não crie a estrutura.

## Passos

1. **Ache os candidatos.** Leia o `index.md` e busque na pasta da wiki os termos da pergunta **e os sinônimos** deles. Só diga que a wiki não cobre o assunto depois de índice e busca voltarem vazios, e diga que buscou.
2. **Leia e sintetize.** Leia os artigos achados e responda. A wiki vem antes do conhecimento prévio do agente. Onde ela tem bloco **Superado** ou **Contestado**, diga na resposta o status e quem decide.
3. **Cite** com links a partir da raiz: `[Frete grátis](docs/wiki/frete/frete-gratis.md)`.
4. **Se a wiki não cobre e uma fonte cobre** (o que é fonte: `tools/ah wiki fontes`), diga qual fonte e ofereça a ingestão (skill wiki-ingerir). Não responda pela fonte como se fosse a wiki.
5. **A resposta fica na conversa.** A consulta não escreve arquivo, a não ser que peçam o arquivamento.

## Arquivar a resposta

Arquive a resposta só a pedido.

1. Página nova, no modelo de página arquivada do formato, na pasta de tema mais relevante, com o nome pelo assunto da pergunta. Os links da conversa (a partir da raiz) viram relativos ao arquivo. As Fontes são os artigos da wiki citados na resposta.
2. Sempre página nova. Nunca incorpore a resposta a um artigo (é síntese, não fonte).
3. Índice com `[Arquivado]` no começo do resumo; log com a entrada `consulta | Arquivado:`.

## Critério de pronto

Na resposta, o agente cita os artigos em que se apoia, diz o que está em disputa e diz claramente o que não está na wiki.

---

Reescrita genérica da skill de [astro-han/karpathy-llm-wiki](https://github.com/astro-han/karpathy-llm-wiki) (MIT, commit eafcc77); licença em `LICENSE-karpathy-llm-wiki`, nesta pasta.
