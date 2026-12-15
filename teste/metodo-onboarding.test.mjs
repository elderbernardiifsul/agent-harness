// Skill onboarding do método (#2): os dois usos (gerar ou atualizar o pacote, acompanhar a entrada), o formato da
// pesquisa e o esqueleto do pacote. O conteúdo é conferido no ensaio, não aqui; o teste fixa as partes essenciais.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillsCitadas, skillsConhecidas, skillsNoLugar } from '../nucleo/extensoes/metodo/citadas.mjs';
import { lerColecoes } from '../nucleo/extensoes/metodo/colecoes.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const PASTA = 'nucleo/extensoes/metodo/skills/onboarding';
const SKILL = `${PASTA}/SKILL.md`;
const PESQUISA = `${PASTA}/referencia/pesquisa.md`;
const PACOTE = `${PASTA}/referencia/pacote.md`;

// A seção de um título de nível 2: do título até o próximo título de nível 2.
function secao(texto, re) {
  const partes = texto.split(/\n(?=## )/);
  const achada = partes.find(p => re.test(p.split('\n')[0]));
  assert.ok(achada, `falta a seção ${re}`);
  return achada;
}

test('a skill onboarding tem nome e gatilhos na descrição', () => {
  const skill = ler(SKILL);
  assert.match(skill, /^---\nname: onboarding\ndescription: [^\n]+\n---\n/);
  const descricao = skill.match(/^description: ([^\n]+)$/m)[1];
  assert.match(descricao, /onboarding/);
  assert.match(descricao, /desenvolvedor novo/);
});

test('o SKILL.md cita as skills, as referências, os comandos e as pastas', () => {
  const skill = ler(SKILL);
  for (const s of ['research', 'documentar', 'escrita', 'arquitetura']) assert.ok(skill.includes(`\`${s}\``), s);
  for (const c of ['referencia/pesquisa.md', 'referencia/pacote.md', 'tools/ah doctor', 'tools/ah open', 'docs/onboarding/', 'docs/research/onboarding/', 'AGENTS.md']) {
    assert.ok(skill.includes(c), c);
  }
  assert.ok(skill.includes('Pacote de onboarding'), 'o item do doctor pelo nome');
});

test('o SKILL.md tem os dois usos, cada um com critério de pronto', () => {
  const skill = ler(SKILL);
  for (const re of [/^## Gerar ou atualizar o pacote/, /^## Acompanhar a entrada/]) {
    const s = secao(skill, re);
    assert.match(s, /^1\. /m, `${re}: passos numerados`);
    assert.match(s, /Critério de pronto/, `${re}: critério de pronto`);
  }
});

test('valor de segredo não entra, no SKILL.md e no pacote.md', () => {
  assert.match(ler(SKILL), /[Vv]alor de segredo nunca entra no pacote, em ticket, em PR nem na conversa/);
  assert.match(ler(PACOTE), /Nenhum valor de segredo entra no git, em ticket, em PR nem na conversa/);
});

// Revisão da tarefa 2: a saída de uma conferência pode levar o valor de segredo ao ticket, ao PR e à conversa.
test('a saída das conferências é conferida antes de ir ao ticket, ao PR ou à conversa', () => {
  const skill = ler(SKILL);
  const passo6 = secao(skill, /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('6. '));
  const passo2 = secao(skill, /^## Acompanhar a entrada/).split('\n').find(l => l.startsWith('2. '));
  for (const passo of [passo6, passo2]) assert.match(passo, /[Aa]ntes de (registrar|mostrar)[^.]*saída[^.]*sem valor de segredo/, passo);
  const maquina = secao(ler(PACOTE), /^## Preparo da máquina/);
  assert.match(maquina, /só o nome ou a presença, nunca o valor/);
  assert.ok(maquina.includes("grep -c '^PAGAMENTO_CHAVE=' .env"));
});

test('a lista de achados fica na conversa até a frente abrir', () => {
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada, /na conversa até o passo 4/);
  assert.match(entrada, /Não edite página do pacote antes de a frente abrir/);
  const pr = secao(ler(PACOTE), /^## Primeiro PR/);
  assert.match(pr, /"Achados do pacote"[^.]*comentário do ticket[^.]*correção da página no primeiro PR/);
});

// Ensaio, rodada 1: o passo 3 (princípios) depende do relatório do método, que é tarefa do plano. Só as perguntas
// ficam antes do plano.
test('o uso 1 diz onde cada passo cai na trilha Plano de partida', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  assert.match(gerar, /[Ss]ó o passo 1[^.]*sessão do plano[^.]*antes do plano/);
  assert.match(gerar, /[Oo]s passos 2 a 6[^.]*tarefas do plano/);
  assert.doesNotMatch(gerar, /passos 1 e 3/);
});

test('princípios: proposta no ticket depois do relatório do método, e a seção do AGENTS.md é o texto que vale', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  const passo3 = gerar.split('\n').find(l => l.startsWith('3. '));
  assert.match(passo3, /[Dd]epois do relatório do método[^.]*comentário do ticket/);
  assert.match(passo3, /cada princípio com a origem/);
  assert.match(passo3, /resposta do dono do projeto/);
  assert.match(passo3, /[Ss]em a resposta, a seção não entra[^.]*`01-principios\.md`[^.]*lacuna/);
  const pronto = gerar.slice(gerar.indexOf('Critério de pronto'));
  assert.match(pronto, /seção "Princípios" do `AGENTS\.md` é o texto que vale/);
  assert.match(pronto, /relatório do método[^;]*origem de cada princípio/);
  assert.match(pronto, /páginas do pacote não repetem os princípios/);
  assert.doesNotMatch(pronto, /só no `AGENTS\.md`/);
});

// Ensaio, rodada 1: na máquina de quem gera o pacote pode faltar o acesso de quem entra (o .env, por exemplo).
test('conferência sem o acesso na máquina fica registrada como não executada, com o motivo', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  const passo6 = gerar.split('\n').find(l => l.startsWith('6. '));
  assert.match(passo6, /Quando a conferência depende de acesso ausente nesta máquina, registre-a como não executada, com o motivo/);
  assert.match(gerar.slice(gerar.indexOf('Critério de pronto')), /cada comando de conferência[^;]*foi executado, ou está registrado como não executado, com o motivo/);
});

test('ajustes do ensaio no pacote.md: roteiro, saída esperada e ferramenta do projeto', () => {
  const pacote = ler(PACOTE);
  assert.match(pacote.split('\n').find(l => l.startsWith('| `00-boas-vindas.md`')), /roteiro por dia[^|]*a partir da meta da primeira semana/);
  const maquina = secao(pacote, /^## Preparo da máquina/);
  assert.match(maquina, /saída esperada[^.]*copiada da execução real do passo 6/);
  assert.match(maquina, /fica na página a versão com que ela foi vista/);
});

// Ensaio, rodada 2 (corrige a regra do ponteiro da rodada 1): o gh ficou fora da página porque o doctor o confere.
test('toda ferramenta que a máquina precisa ter é item de 03-maquina.md; por ponteiro, só a explicação do harness', () => {
  const pacote = ler(PACOTE);
  const maquina = secao(pacote, /^## Preparo da máquina/);
  assert.match(maquina, /[Tt]oda ferramenta que a máquina precisa ter \(git, Node e gh\)[^.]*instalação[^.]*`gh auth login`[^.]*conferência/);
  const ponteiro = secao(pacote, /^## Itens que vêm de ponteiro/);
  assert.doesNotMatch(ponteiro, /^\| [^|]*(Node|\bgh\b)[^|]*\|/m, 'ferramenta não é linha da tabela de ponteiros');
  assert.match(ponteiro, /git, Node e gh são itens de `03-maquina\.md`/);
  const pesquisa = ler(PESQUISA);
  assert.match(pesquisa, /[Tt]oda ferramenta que a máquina precisa ter \(git, Node, gh\) é item do relatório/);
  assert.doesNotMatch(pesquisa, /fica fora da pesquisa: Node e gh/);
});

test('o relatório da máquina nova é conferido num clone novo, com AH_ESTADO numa pasta vazia', () => {
  const pesquisa = secao(ler(PESQUISA), /^## Relatório da máquina nova/);
  assert.match(pesquisa, /clone novo do repositório[^.]*pasta temporária[^.]*`AH_ESTADO`[^.]*pasta vazia/);
  assert.match(pesquisa, /`tools\/ah doctor` mostra o que falta numa máquina nova/);
});

test('03-maquina.md tem o item "Harness nesta máquina", com o init da cópia instalada', () => {
  const maquina = secao(ler(PACOTE), /^## Preparo da máquina/);
  assert.match(maquina, /"Harness nesta máquina"[^.]*depois do clone do repositório/);
  for (const trecho of ['`tools/ah init --sigla <sigla>`', 'git status --short']) {
    assert.ok(maquina.includes(trecho), trecho);
  }
  // O desenvolvedor novo não precisa do clone do agent-harness: nada de endereço, commit do manifesto ou cache.
  for (const trecho of ['MANIFEST.json', 'origem.json', 'remote get-url', 'nucleo/bin/ah.mjs', '--sem-protecao', '<cache>', 'XDG_CACHE_HOME', 'checkout --detach']) {
    assert.ok(!ler(PACOTE).includes(trecho), trecho);
  }
  assert.match(maquina, /prepara só a máquina[^.]*sem mudar arquivo do projeto/);
  // I.3: zero falha; aviso que depende do dono do projeto não tem o "Faça" seguido.
  assert.match(maquina, /`tools\/ah doctor` exige zero falha/);
  assert.match(maquina, /[Aa]viso que depende de decisão do dono do projeto vai para "Conhecido e ainda não resolvido", com o ticket/);
  assert.match(maquina, /desenvolvedor novo não segue o "Faça" desse aviso/);
  // K: a saída vista durante a espera por um acesso.
  assert.match(maquina, /pode esperar um acesso[^.]*saída vista durante a espera/);
  assert.doesNotMatch(maquina, /"Confira" traz/);
});

test('04-metodologia.md: fatos com a data do relatório; contagem que muda fica no relatório', () => {
  const metodologia = secao(ler(PACOTE), /^## Metodologia/);
  assert.match(metodologia, /`04-metodologia\.md` com a data do relatório/);
  assert.match(metodologia, /[Cc]ontagem que muda a cada commit[^.]*fica no relatório[^.]*aponta/);
});

test('06-primeiro-pr.md segue o método: trilha do agente, formato copiado, quem integra e fecha', () => {
  const pr = secao(ler(PACOTE), /^## Primeiro PR/);
  assert.match(pr, /trilha é escolhida pelo agente e dita ao desenvolvedor[^.]*`docs\/agents\/metodo\.md`/);
  assert.match(pr, /formato de commit e de nome de ramo é copiado do `git log` e da configuração do projeto[^.]*nunca inventado/);
  // Os termos da pergunta 6 (revisão, menor 6).
  assert.match(pr, /quem faz o merge e quem fecha a frente e o ticket depois do merge/);
  assert.doesNotMatch(pr, /quem integra/);
});

test('uso 2: passo citado sem ambiguidade, commit próprio das correções e fim no PR aberto', () => {
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada.split('\n').find(l => l.startsWith('2. ')), /até o passo 4 desta seção, em que a frente abre/);
  assert.match(entrada, /[Ff]aça as correções do pacote num commit próprio, na frente do primeiro ticket, mesmo quando a trilha é Um commit/);
  assert.match(entrada, /trabalho do desenvolvedor novo vai até o PR aberto/);
  assert.doesNotMatch(entrada, /cabem a quem faz o merge/);
});

// Revisão final (T1): a frente está ativa na máquina do desenvolvedor novo, e de outra máquina o open e o takeover
// recusam. O ciclo termina pelo close do desenvolvedor novo ou pelo handoff a quem fecha. Qual dos dois vale sai de
// um fato do projeto: o ramo de integração aceita push direto do desenvolvedor novo?
test('fim do uso 2: dois caminhos, escolhidos pelo push direto no ramo de integração', () => {
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada, /Em `06-primeiro-pr\.md` está qual dos dois fins de ciclo vale/);
  assert.match(entrada, /\*\*O ramo de integração aceita push direto do desenvolvedor novo\.\*\* Depois do merge, atualize o ramo de integração[^.]*`git pull`\. Em seguida, rode ali `tools\/ah close <nome> --resumo "<o que o ticket entregou>"`/);
  assert.match(entrada, /Em seguida, envie o ramo de integração: `git push <remoto> <ramo de integração>`/);
  assert.doesNotMatch(entrada, /só se `06-primeiro-pr\.md` mandar/);
  assert.match(entrada, /\*\*O ramo de integração não aceita\.\*\* Logo depois de abrir o PR, rode `tools\/ah handoff <nome>`\. Desde o `tools\/ah handoff`, a frente fica como passada[^.]*\. Quem fecha a frente a retoma com `tools\/ah open <nome>` antes do merge[^.]*`tools\/ah close <nome>`/);
  assert.match(entrada, /`tools\/ah open <nome> --tickets <número>`/, 'sem ticket, a frente não é retomada de outra máquina');
  const pr = secao(ler(PACOTE), /^## Primeiro PR/);
  assert.match(pr, /qual dos dois fins de ciclo vale/);
  assert.match(pr, /sai de um fato do projeto, na resposta 6: o ramo de integração aceita push direto do desenvolvedor novo/);
  assert.match(pr, /aceita: depois do merge feito por quem decide, o desenvolvedor novo atualiza o ramo de integração e roda `tools\/ah close <nome> --resumo "<o que o ticket entregou>"`/);
  assert.match(pr, /envia o ramo de integração com `git push <remoto> <ramo de integração>`/);
  assert.match(pr, /[Ss]em a resposta, vale o segundo fim, e a lacuna fica marcada na página/);
  assert.match(pr, /não aceita: o desenvolvedor novo roda `tools\/ah handoff <nome>` depois de abrir o PR\. Quem fecha a frente a retoma com `tools\/ah open <nome>`[^.]*`tools\/ah close <nome>`/);
  assert.doesNotMatch(pr, /quem envia esse commit ao remoto/);
});

test('revisão final: endereço sem credencial, gatilho da atualização do harness e sigla da máquina', () => {
  const maquina = secao(ler(PACOTE), /^## Preparo da máquina/);
  // T2
  assert.match(maquina, /Escreva o endereço do repositório sem usuário, senha ou token\. Com credencial no endereço, escreva só o endereço limpo/);
  assert.doesNotMatch(maquina, /endereço[^.]*do agent-harness/);
  // T3
  assert.doesNotMatch(ler(PACOTE), /v<versao>|--depth 1|rev-parse HEAD|campos versao e commit/);
  const manutencao = secao(ler(PACOTE), /^## Índice e manutenção/);
  assert.match(manutencao, /a atualização do harness no projeto/);
  assert.doesNotMatch(manutencao, /que muda o commit do item/);
  // T4
  assert.match(maquina, /sigla é da máquina, e não do projeto/);
  assert.match(maquina, /[Ss]em essa falha, o desenvolvedor novo roda o `tools\/ah init` sem `--sigla`, e a sigla gravada na máquina é mantida/);
  const passo6 = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('6. '));
  assert.match(passo6, /`AH_ESTADO` apontada para uma pasta vazia/);
  assert.ok(passo6.includes('`AH_ESTADO=<pasta vazia> tools/ah init --sigla <sigla>`'), passo6);
  assert.match(passo6, /[Ss]em `AH_ESTADO`, o `tools\/ah init` troca a sigla da máquina de quem gera o pacote/);
  assert.doesNotMatch(ler(SKILL), /XDG_CACHE_HOME|<cache>|nucleo\/bin\/ah\.mjs/);
});

test('revisão final: conferência de todo item, tickets do pacote no índice e passos 4 a 6 no uso 2', () => {
  const pacote = ler(PACOTE);
  // T6
  assert.match(pacote, /Todo item tem conferência\. O item para o qual não há comando de verificação fica na página com a lacuna marcada/);
  assert.doesNotMatch(pacote, /Item sem comando de verificação não entra/);
  // T8
  assert.match(secao(pacote, /^## Índice e manutenção/), /os tickets das frentes que geraram ou atualizaram o pacote/);
  const atualizacao = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('Na atualização'));
  assert.match(atualizacao, /ticket da frente que gerou ou atualizou o pacote\. Esses tickets ficam listados no índice do pacote/);
  assert.doesNotMatch(atualizacao, /ticket do pacote/);
  // T9 e T10
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada, /[Dd]epois da máquina, siga os passos 4 a 6 do pacote, na ordem do índice/);
  assert.match(entrada, /Nunca peça, cole nem repita o valor na conversa/);
  // T12: página de apoio sem subpasta
  assert.match(pacote, /página de apoio fica na própria pasta, sem subpasta/);
});

test('revisão final: regra 2.1 nas frases apontadas e no resto dos três arquivos', () => {
  for (const arquivo of [SKILL, PESQUISA, PACOTE]) {
    assert.doesNotMatch(ler(arquivo), /a página diz|o relatório do método mostrou|o clone traz/, arquivo);
  }
  const comandos = ler('docs/referencia/comandos.md');
  assert.doesNotMatch(comandos, /O detalhe traz/);
  const desenho = ler('docs/superpowers/specs/2026-12-14-onboarding-design.md');
  assert.doesNotMatch(desenho, /o detalhe do aviso traz|O detalhe do aviso traz|o registro traz|os cinco primeiros/);
});

test('revisão final: metodo.md manda a frente do pacote ao dono do projeto; arquitetura cita os limites do item', () => {
  const triagem = ler('nucleo/extensoes/metodo/modelos/metodo.md').split('\n').find(l => l.includes('**Desenvolvedor novo no projeto:**'));
  assert.match(triagem, /sugira a frente que gera o pacote de onboarding, com o dono do projeto, na trilha Plano de partida/);
  const arq = ler('nucleo/extensoes/metodo/skills/arquitetura/SKILL.md');
  assert.match(arq, /não confere caminho sem barra, como `package\.json`, nem caminho cuja pasta de topo não existe mais/);
});

test('nos exemplos, Carla é a dona do projeto e Ana Souza a desenvolvedora nova', () => {
  for (const arquivo of [SKILL, PESQUISA, PACOTE]) {
    for (const linha of ler(arquivo).split('\n').filter(l => l.includes('Ana Souza'))) assert.match(linha, /desenvolvedora nova/, `${arquivo}: ${linha}`);
    for (const linha of ler(arquivo).split('\n').filter(l => /\bCarla\b/.test(l) && !l.startsWith('|'))) assert.match(linha, /dona do projeto/, `${arquivo}: ${linha}`);
  }
  const acessos = secao(ler(PACOTE), /^## Acessos/);
  assert.match(acessos, /^\| Chave do serviço de pagamentos \| Carla \|/m);
  assert.match(acessos, /Carla[^.\n]*dona do projeto/);
});

test('ajustes menores da revisão da tarefa 2', () => {
  const skill = ler(SKILL);
  assert.match(skill, /dono do projeto[^.]*pessoa que responde pelo projeto/);
  assert.match(secao(skill, /^## Gerar ou atualizar/), /[Rr]efaça só o que mudou/);
  assert.match(skill, /Sem `docs\/arquitetura\/README\.md`[^.]*lacuna/);
  assert.match(skill, /passo 0[^.]*junto com a leitura dos passos 1 e 2/);
  assert.ok(skill.includes('.github/pull_request_template.md'));
  const pacote = ler(PACOTE);
  assert.match(pacote, /responsável pela manutenção do pacote/);
  assert.doesNotMatch(pacote, /dono do pacote/);
  assert.match(pacote, /[Pp]onteiro é um link relativo/);
  assert.ok(pacote.includes('**Lacuna:**'));
  assert.match(pacote, /passo 0[^.]*junto com a leitura dos passos 1 e 2/);
});

test('o pacote.md cita os dez arquivos, com os sete passos em ordem', () => {
  const pacote = ler(PACOTE);
  for (const a of ['README.md', 'acessos.md', 'cofre.md']) assert.ok(pacote.includes(`\`${a}\``), a);
  let depois = -1;
  for (const a of ['00-boas-vindas.md', '01-principios.md', '02-mapa-do-sistema.md', '03-maquina.md', '04-metodologia.md', '05-trilha-de-leitura.md', '06-primeiro-pr.md']) {
    const onde = pacote.indexOf(`\`${a}\``);
    assert.ok(onde > depois, `${a} fora da ordem ou ausente`);
    depois = onde;
  }
});

test('o pesquisa.md tem os dois relatórios e as colunas da máquina', () => {
  const pesquisa = ler(PESQUISA);
  assert.ok(pesquisa.includes('maquina-nova.md'));
  assert.ok(pesquisa.includes('metodo-praticado.md'));
  assert.ok(pesquisa.includes('| Item | Versão vista | Onde está | Fonte |'), 'cabeçalho da tabela da máquina');
});

test('o pesquisa.md tem as doze perguntas ao dono do projeto', () => {
  const pesquisa = secao(ler(PESQUISA), /^## Perguntas ao dono do projeto/);
  const linhas = pesquisa.split('\n').filter(l => /^\| \d+ \|/.test(l));
  assert.deepEqual(linhas.map(l => Number(l.split('|')[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.match(pesquisa, /[Ff]aça as doze perguntas/);
  const tabela = linhas.join('\n');
  const assuntos = [/meta da primeira semana/i, /quem decide o quê/i, /acessos?/i, /cofre/i, /quem revisa[^\n]*quem faz o merge/i,
    /primeiro ticket/i, /trilha de leitura/i, /modelo de PR/, /vídeos?/i, /só com quem decide/i,
    /princípios[^\n]*vale sempre no projeto[^\n]*nunca se faz/i, /manutenção do pacote/i];
  for (const re of assuntos) assert.match(tabela, re);
  // Ensaio, rodada 1: o cofre.md e o close da frente pediam o que nenhuma pergunta coletava.
  const cofre = linhas.find(l => l.startsWith('| 5 |'));
  assert.match(cofre, /listar os nomes[^|]*sem mostrar (o )?valor/);
  assert.match(cofre, /quem cadastra variável nova/);
  assert.match(linhas.find(l => l.startsWith('| 6 |')), /quem fecha a frente e o ticket depois do merge/);
});

test('os três arquivos tratam a pessoa por desenvolvedor', () => {
  for (const arquivo of [SKILL, PESQUISA, PACOTE]) {
    const texto = ler(arquivo).replace(/`[^`\n]*`/g, '');
    assert.doesNotMatch(texto, /\bvocê\b/i, arquivo);
    assert.doesNotMatch(texto, /\balunos?\b/i, arquivo);
    assert.doesNotMatch(texto, /(?<![\/\w-])devs?(?![\/\w-])/i, arquivo);
  }
});

test('toda skill citada nos três arquivos é conhecida', () => {
  const { colecoes } = lerColecoes(path.join(RAIZ, 'nucleo', 'extensoes', 'metodo', 'colecoes.json'));
  const ok = new Set([...skillsConhecidas(colecoes), ...skillsNoLugar(ler('nucleo/extensoes/metodo/modelos/agents-metodo.md'))]);
  for (const arquivo of [SKILL, PESQUISA, PACOTE]) {
    assert.deepEqual(skillsCitadas(ler(arquivo)).filter(s => !ok.has(s)), [], arquivo);
  }
});

// ---------------------------------------------------------------- rodada 3: revisão da tarefa e repetição do ensaio

test('revisão: ponteiro dos ganchos sem colidir com o item fixo; regra 2.1 nas frases apontadas', () => {
  const pacote = ler(PACOTE);
  const ponteiro = secao(pacote, /^## Itens que vêm de ponteiro/);
  assert.match(ponteiro, /^\| Ganchos \| [^|]*vêm no clone do repositório[^|]*\|$/m);
  assert.doesNotMatch(ponteiro, /instalação na máquina/);
  assert.doesNotMatch(ponteiro, /instalação do harness \|/);
  assert.doesNotMatch(pacote, /saída do `tools\/ah doctor` não traz/);
  assert.doesNotMatch(ler(PESQUISA), /não mostra a falta/);
});

test('revisão: o passo 6 diz onde conferir o item "Harness nesta máquina"', () => {
  const passo6 = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('6. '));
  assert.match(passo6, /"Harness nesta máquina"[^.]*clone novo[^.]*`referencia\/pesquisa\.md`/);
  assert.match(passo6, /não no worktree da frente/);
});

test('revisão: a segunda máquina na referência só promete arquivo intacto com o clone no commit do manifesto', () => {
  const init = ler('docs/referencia/comandos.md');
  assert.match(init, /Com o clone do agent-harness no commit de `\.harness\/nucleo\/MANIFEST\.json`, nenhum arquivo rastreado muda/);
  assert.doesNotMatch(init, /\. Nenhum arquivo rastreado muda, e os ramos/);
});

test('Harness nesta máquina: resultado do init e sigla', () => {
  const harness = secao(ler(PACOTE), /^## Preparo da máquina/).split('### Harness nesta máquina')[1];
  assert.ok(harness, 'falta a subseção');
  assert.match(harness, /Resultado esperado: código 0\. Os ramos locais criados dependem do que o clone já tem, e pode faltar só um/);
  assert.match(harness, /[Cc]om outro código, pare e fale com o dono do projeto/);
  assert.match(harness, /não precisa de um clone do agent-harness/);
  assert.match(harness, /[Nn]ão fixe a sigla na página/);
  assert.match(harness, /ainda não usadas em `docs\/agents\/historico-das-frentes\.md`/);
  assert.match(harness, /[Ee]xemplo[^.]*`--sigla as`/);
  // V: as skills vêm no clone.
  assert.match(ler(PACOTE), /skills vêm no clone do repositório[^.]*não roda `tools\/ah metodo instalar`/);
});

test('clone no ramo de integração, e conferência num clone novo de verdade (estado vazio)', () => {
  assert.ok(secao(ler(PACOTE), /^## Preparo da máquina/).includes('git clone --branch <ramo de integração> <endereço>'));
  const pesquisa = secao(ler(PESQUISA), /^## Relatório da máquina nova/);
  assert.ok(pesquisa.includes('git clone --branch <ramo de integração> <endereço>'));
  assert.doesNotMatch(ler(PESQUISA), /XDG_CACHE_HOME|baixad/);
});

test('atualização do pacote: como achar o que mudou, e o PR aberto que muda docs/onboarding/', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  const atualizacao = gerar.split('\n').find(l => l.startsWith('Na atualização'));
  assert.match(atualizacao, /[Cc]ompare a tabela de perguntas com as respostas registradas em todos esses tickets/);
  assert.match(atualizacao, /pergunta sem resposta registrada/);
  assert.match(atualizacao, /alguma resposta registrada mudou/);
  assert.match(atualizacao, /[Cc]ompare cada página com o esqueleto de `referencia\/pacote\.md`/);
  assert.match(atualizacao, /PR aberto que muda `docs\/onboarding\/`[^.]*avise o dono do projeto antes de começar/);
});

test('seção Princípios que já existe sem aprovação vai ao dono do projeto como a proposta', () => {
  const passo3 = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('3. '));
  assert.match(passo3, /seção "Princípios" que já existe[^.]*sem aprovação registrada[^.]*como a proposta/);
  assert.match(passo3, /[Nn]ão a apague nem a reescreva sem a resposta/);
});

// ---------------------------------------------------------------- retoque final (última repetição do ensaio)

test('retoque: ramo do clone antes de concluir que o pacote não existe; endereço com o ramo de integração', () => {
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada, /Antes de concluir que o pacote não existe, confira o ramo do checkout/);
  assert.match(entrada, /Sem `\.harness\/config\.json`[^.]*ramo padrão do remoto[^.]*\. Nesse caso, rode `git fetch` e procure o ramo de integração entre os ramos de `git branch -r`/);
  assert.match(entrada, /o ramo de integração é o `git\.base` de `\.harness\/config\.json`/);
  assert.match(secao(ler(PACOTE), /^## Regras de todas as páginas/), /endereço do repositório vai sempre com o ramo de integração[^\n]*convite ao desenvolvedor novo/);
});

test('retoque: conferências no clone novo, perguntas 4 e 6, lacuna e decisão do dono do projeto', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  const passo6 = gerar.split('\n').find(l => l.startsWith('6. '));
  assert.match(passo6, /[Rr]ode as outras conferências de `03-maquina\.md` no mesmo clone novo, com a mesma `AH_ESTADO`/);
  const atualizacao = gerar.split('\n').find(l => l.startsWith('Na atualização'));
  assert.match(atualizacao, /Pergunta respondida com lacuna conta como sem resposta/);
  assert.match(atualizacao, /Siga o que ele decidir, esperar o merge desse PR ou seguir, e registre a decisão no ticket/);
  const pesquisa = ler(PESQUISA);
  assert.match(pesquisa, /No `tools\/ah init` do item "Harness nesta máquina", exporte `AH_ESTADO` no mesmo comando/);
  const linhas = secao(pesquisa, /^## Perguntas ao dono do projeto/).split('\n');
  assert.match(linhas.find(l => l.startsWith('| 4 |')), /por onde ele pede cada um/);
  assert.match(linhas.find(l => l.startsWith('| 6 |')), /O ramo de integração aceita push direto do desenvolvedor novo\?/);
  // As respostas 3 e 6 se cruzam no push do fim do ciclo: a página segue a 6.
  assert.match(pesquisa, /resposta 3 reserva a quem decide todo push no ramo de integração[^.]*resposta 6 é "não aceita"/);
  assert.doesNotMatch(pesquisa, /O item "Harness nesta máquina" baixa/);
});

test('retoque: sigla escolhida e conferida com o dono do projeto; resumo do close; ticket fechado à parte', () => {
  const pacote = ler(PACOTE);
  const harness = secao(pacote, /^## Preparo da máquina/).split('### Harness nesta máquina')[1];
  assert.match(harness, /o desenvolvedor novo escolhe a sigla/);
  assert.match(harness, /histórico só tem a sigla de quem já fechou frente/);
  assert.match(harness, /outra pessoa nova, ainda sem frente fechada/);
  assert.match(harness, /Nesse caso, escreva que o desenvolvedor novo confere a sigla com o dono do projeto/);
  assert.doesNotMatch(harness, /peça de 2 a 4 letras/);
  const pr = secao(pacote, /^## Primeiro PR/);
  assert.match(pr, /O `tools\/ah close` não fecha o ticket: fica na página também quem o fecha à parte/);
  assert.match(pr, /[Ss]em `--resumo`, a linha do histórico leva o título do último commit do ramo/);
  assert.match(secao(ler(SKILL), /^## Acompanhar a entrada/), /[Ss]em `--resumo`, a linha do histórico e o comentário de fechamento levam o título do último commit do ramo/);
});

test('retoque: desenho e guia em dia com a triagem e o fim do uso 2', () => {
  const desenho = ler('docs/superpowers/specs/2026-12-14-onboarding-design.md');
  assert.match(desenho, /sugira a frente que gera o pacote, com o dono do projeto, na trilha Plano de partida/);
  assert.doesNotMatch(desenho, /mandava integrar e fechar, o que o desenvolvedor novo não faz/);
  assert.match(ler('docs/guia/comecar.md'), /sugerir a frente que gera o pacote de onboarding, com o dono do projeto/);
});

// ---------------------------------------------------------------- achados do ensaio (14/12)

test('na trilha do pacote, o dono do projeto revisa o plano', () => {
  const inicio = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('O trabalho é uma frente comum'));
  assert.match(inicio, /[Qq]uem revisa o plano é o dono do projeto\. Sem ele na sessão, comente no ticket da frente o caminho do plano commitado, peça a revisão por lá e não comece a execução sem a resposta/);
});

test('atualização: princípio cuja origem mudou volta ao dono do projeto como proposta', () => {
  const atualizacao = secao(ler(SKILL), /^## Gerar ou atualizar/).split('\n').find(l => l.startsWith('Na atualização'));
  assert.match(atualizacao, /muda a resposta citada como origem de um princípio, leve o princípio ao dono do projeto como proposta/);
  assert.doesNotMatch(atualizacao, /só muda com a resposta dele/);
});

test('relatório refeito no mesmo dia reescreve o mesmo arquivo', () => {
  assert.match(ler(PESQUISA), /[Aa]o refazer um relatório no mesmo dia, reescreva o mesmo arquivo, porque a versão anterior fica no histórico do git/);
});

test('no "Confira", a saída esperada de uma falha é descrita pelo efeito, e não copiada', () => {
  const maquina = secao(ler(PACOTE), /^## Preparo da máquina/).split('### Harness nesta máquina')[0];
  assert.match(maquina, /[Nn]o caso de falha, descreva a saída esperada pelo efeito \(código de saída, linha ausente\), e não pela mensagem copiada/);
  assert.match(maquina, /mensagem de erro muda de máquina para máquina, como a do `grep -c` num arquivo que não existe/);
});

test('uso 2: o ramo de integração é o ramo remoto que tem o .harness/config.json', () => {
  const entrada = secao(ler(SKILL), /^## Acompanhar a entrada/);
  assert.match(entrada, /Nesse caso, rode `git fetch` e procure o ramo de integração entre os ramos de `git branch -r`/);
  assert.match(entrada, /É o ramo em que `git ls-tree <remoto>\/<ramo> \.harness\/config\.json` imprime uma linha/);
  assert.match(entrada, /[Cc]om mais de um ramo assim, o ramo de integração é o `git\.base` lido com `git show <remoto>\/<ramo>:\.harness\/config\.json`/);
});

test('comandos.md: o comentário de abertura leva o login do gh da máquina', () => {
  const open = ler('docs/referencia/comandos.md').split('\n## open\n')[1].split('\n## ')[0];
  assert.match(open, /Limite conhecido: o `login` do marcador de abertura é o autenticado no `gh` da máquina\. Esse login pode não ser o de quem conduz a sessão\./);
});
