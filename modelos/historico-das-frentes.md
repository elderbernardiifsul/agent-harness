# Histórico das frentes

As frentes encerradas ficam registradas neste arquivo, uma linha por frente. O `ah close` grava cada linha no fim do arquivo:

`- <data> · <id> · <nome> · @<login> · <tickets> · <resumo>`

Campos: a data do fechamento (AAAA-MM-DD); o id, formado pela sigla e pelo número da frente (como `as-1`); o login de quem abriu a frente; os tickets, no formato `#1, #2`, ou `—` quando não há ticket; e o resumo, que é a primeira linha do `--resumo` ou, na falta dele, o título do último commit do ramo.
