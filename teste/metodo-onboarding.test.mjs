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
  assert.match(entrada, /[Nn]enhuma página do pacote é editada antes de a frente abrir/);
  const pr = secao(ler(PACOTE), /^## Primeiro PR/);
  assert.match(pr, /"Achados do pacote"[^.]*comentário do ticket[^.]*correção da página no primeiro PR/);
});

test('o uso 1 diz onde cada passo cai na trilha Plano de partida', () => {
  const gerar = secao(ler(SKILL), /^## Gerar ou atualizar/);
  assert.match(gerar, /[Oo]s passos 1 e 3[^.]*sessão do plano[^.]*antes do plano/);
  assert.match(gerar, /[Oo]s passos 2, 4, 5 e 6[^.]*tarefas do plano/);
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

test('o pesquisa.md tem as dez perguntas ao dono do projeto', () => {
  const linhas = secao(ler(PESQUISA), /^## Perguntas ao dono do projeto/).split('\n').filter(l => /^\| \d+ \|/.test(l));
  assert.deepEqual(linhas.map(l => Number(l.split('|')[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const tabela = linhas.join('\n');
  const assuntos = [/meta da primeira semana/i, /quem decide o quê/i, /acessos?/i, /cofre/i, /quem revisa[^\n]*quem faz o merge/i,
    /primeiro ticket/i, /trilha de leitura/i, /modelo de PR/, /vídeos?/i, /só com quem decide/i];
  for (const re of assuntos) assert.match(tabela, re);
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
