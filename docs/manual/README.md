# Manual do método

O Baia Harness é um conjunto de comandos e de ganchos de agente instalado num projeto. Com ele, várias sessões de agentes de código trabalham no mesmo repositório, cada uma no próprio ramo e na própria pasta. O método é a sequência de trabalho sugerida dentro do harness, da triagem do pedido à integração.

**Em revisão.** Os 31 capítulos e os dois apêndices estão disponíveis. Para uma primeira leitura, consulte os [desafios](desafios.md) e o [fluxo completo](fluxo-completo.md). Para localizar um comando, consulte o [quadro por etapa](comandos-por-etapa.md).

O manual completo vai da instalação do harness à entrada de um desenvolvedor novo no time. O recorte é o projeto grande, duradouro e desenvolvido por um time com agentes de código.

## Público

- Desenvolvedor ou líder técnico que avalia ou adota o harness num time.
- Estudante da disciplina de Programação Agêntica.
- Desenvolvedor novo num projeto que já usa o harness.

A regra de trabalho lida pelo agente está em outro documento, o [`metodo.md`](../../nucleo/extensoes/metodo/modelos/metodo.md). O código do harness é estudado no [guia de estudo](../estudo/README.md).

## Seções dos capítulos de etapa

| Seção | Conteúdo |
|---|---|
| Desafio tratado | O problema, com o incidente ou o dado que o comprova |
| Lugar no fluxo | Entrada, saída, quem age, etapa anterior e etapa seguinte |
| Funcionamento | Comandos, artefatos e, quando a etapa tem, skills. Os exemplos são de uma loja fictícia |
| Fundamentação | Fontes, com o achado e o alcance de cada uma |
| Limites | Casos em que a etapa falha ou não se aplica |
| Conferência | Comando e saída esperada, para o leitor verificar a etapa no próprio projeto |

## Capítulos

### Parte 1. Desafios

1. [Desafios do desenvolvimento com agentes em time](desafios.md)

### Parte 2. Visão geral

2. [Princípios do método](principios.md)
3. [Papéis](papeis.md)
4. [Fluxo completo](fluxo-completo.md)
5. [Artefatos e local de cada um](artefatos.md)

### Parte 3. Etapas

6. [Instalação do harness e preparação do projeto](instalacao.md)
7. [Identidade visual](identidade-visual.md)
8. [Triagem de pedidos](triagem.md)
9. [Escolha da trilha](escolha-da-trilha.md)
10. [Abertura da frente](abertura-da-frente.md)
11. [Investigação antes do código](investigacao.md)
12. [Decisões, vocabulário e registro de decisão de arquitetura](decisoes-e-vocabulario.md)
13. [Spec](spec.md)
14. [Plano](plano.md)
15. [Execução com teste antes do código](execucao.md)
16. [Sessões em paralelo](sessoes-em-paralelo.md)
17. [Orquestração de várias frentes](orquestracao.md)
18. [Revisão do código](revisao-do-codigo.md)
19. [Verificação e critério de pronto](verificacao.md)
20. [Integração e fechamento](integracao-e-fechamento.md)
21. [Passagem e retomada](passagem-e-retomada.md)
22. [Conhecimento do projeto](conhecimento-do-projeto.md)
23. [Documentação do projeto e da arquitetura](documentacao-do-projeto.md)
24. [Segurança](seguranca.md)
25. [Integração contínua e publicação](integracao-continua-e-publicacao.md)
26. [Fronteira da implantação](fronteira-da-implantacao.md)
27. [Onboarding de desenvolvedor novo](onboarding.md)
28. [Registros e números](registros-e-numeros.md)

### Parte 4. Manutenção

29. [Atualização do harness instalado](atualizacao.md)
30. [Extensão do harness e adaptação a outro agente](extensao-e-adaptacao.md)
31. [Limites conhecidos e ensaios](limites-e-ensaios.md)

### Apêndices

- [Glossário](glossario.md)
- [Comandos por etapa](comandos-por-etapa.md)
