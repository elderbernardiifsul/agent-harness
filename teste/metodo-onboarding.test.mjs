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
  for (const arquivo of [SKILL, PACOTE]) assert.match(ler(arquivo), /valor de segredo/, arquivo);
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
  for (const coluna of [/versão vista/i, /onde está/i, /fonte/i]) assert.match(pesquisa, coluna);
});

test('o pesquisa.md tem as dez perguntas ao dono do projeto', () => {
  const perguntas = secao(ler(PESQUISA), /^## Perguntas ao dono do projeto/);
  const assuntos = [/meta da primeira semana/i, /quem decide/i, /acessos?/i, /cofre/i, /quem revisa[^\n]*quem mescla/i,
    /primeiro ticket/i, /trilha de leitura/i, /modelo de PR/, /vídeos?/i, /só com quem decide/i];
  for (const re of assuntos) assert.match(perguntas, re);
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
