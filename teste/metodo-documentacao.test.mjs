// Skills de documentação do método: a arquitetura do sistema (local fixo, seções, evidência no código do ramo de
// integração, diagramas em Mermaid, o que fica em cada lugar e o critério de pronto). O conteúdo é conferido no
// ensaio, não aqui; o teste fixa as partes essenciais do texto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const ARQUITETURA = 'nucleo/extensoes/metodo/skills/arquitetura/SKILL.md';

test('a skill arquitetura tem nome e gatilhos na descrição', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /^---\nname: arquitetura\ndescription: [^\n]+\n---\n/);
  const descricao = skill.match(/^description: ([^\n]+)$/m)[1];
  assert.match(descricao, /arquitetura/);
  assert.match(descricao, /(fronteira|componente)/);
});

test('a arquitetura tem local fixo, seções na ordem e evidência', () => {
  const skill = ler(ARQUITETURA);
  assert.ok(skill.includes('docs/arquitetura/README.md'));
  let depois = -1;
  for (const marco of ['Visão geral', 'Componentes', 'Fronteiras e contratos', 'Fluxos principais', 'Integrações externas', 'Decisões']) {
    const onde = skill.indexOf(marco, depois + 1);
    assert.ok(onde > depois, `${marco} fora da ordem ou ausente`);
    depois = onde;
  }
  assert.match(skill, /caminho/);
  assert.match(skill, /ramo de integração/);
  assert.match(skill, /planejado[^.]*spec/s);
});

test('a arquitetura usa Mermaid e diz o que fica em cada lugar', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /mermaid/i);
  assert.match(skill, /sequenceDiagram/);
  assert.match(skill, /flowchart/);
  for (const lugar of ['GLOSSARY.md', 'docs/adr/', 'wiki']) assert.ok(skill.includes(lugar), lugar);
});

test('a arquitetura tem critério de pronto com comando e saída', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /[Pp]ronto/);
  assert.match(skill, /comando[^.]*saída/s);
});

// ---------------------------------------------------------------- skill escrita (#4, #6)
const ESCRITA = 'nucleo/extensoes/metodo/skills/escrita';
const REGRAS = `${ESCRITA}/referencia/regras.md`;

// Objeto como sujeito de verbo de ação humana (regra 2.1). Linha de tabela, citação e linha com "Evitar" ou "não"
// ficam de fora, porque nelas estão os exemplos errados.
const OBJETO_COMO_SUJEITO = /\b(?:o|a|os|as|este|esta|cada) (?:documento|nota|tabela|seção|texto|arquivo|skill|regra|lista|página|capítulo|título)s? (?:traz|trazem|mostra|mostram|diz|dizem|explica|explicam|fala|falam|ensina|ensinam)\b/i;
const linhasDeProsa = texto => texto.split('\n').filter(l => !/^\s*(\||>)/.test(l) && !/Evitar|\bnão\b/i.test(l));

test('a skill escrita tem versão e os dois modos', () => {
  const skill = ler(`${ESCRITA}/SKILL.md`);
  const cabeca = skill.match(/^---\n([\s\S]*?)\n---\n/)[1];
  assert.match(cabeca, /^name: escrita$/m);
  assert.match(cabeca, /^description: \S[^\n]+$/m);
  assert.match(cabeca, /^metadata:\n {2}version: 1\.0\.0$/m);
  assert.doesNotMatch(cabeca.match(/^description: ([^\n]+)$/m)[1], /\bvocê\b/i);
  assert.match(skill, /[Ee]screver/);
  assert.match(skill, /[Rr]evisar/);
  assert.ok(skill.includes('referencia/regras.md'));
  assert.ok(skill.includes('`writing-for-agents`'));
  assert.match(ler(`${ESCRITA}/CHANGELOG.md`), /1\.0\.0/);
});

test('as regras têm as nove seções na ordem', () => {
  const regras = ler(REGRAS);
  let depois = -1;
  for (let n = 1; n <= 9; n++) {
    const onde = regras.indexOf(`\n## ${n}. `);
    assert.ok(onde > depois, `## ${n}. fora da ordem ou ausente`);
    depois = onde;
  }
  depois = -1;
  for (const marco of ['Planejamento', 'Sujeito e voz', 'Títulos', 'Frase e parágrafo', 'Vocabulário', 'Organização visual', 'Padrões recusados', 'Revisão', 'grafia']) {
    const onde = regras.indexOf(marco, depois + 1);
    assert.ok(onde > depois, `${marco} fora da ordem ou ausente`);
    depois = onde;
  }
});

test('as regras trazem as decisões do autor', () => {
  const regras = ler(REGRAS);
  for (const re of [/20 palavras/, /25/, /estar em/, /verbo de operação/, /imperativo/, /"[Vv]ocê"/, /português/]) assert.match(regras, re);
  assert.match(regras, /[Ii]dioma[^\n]*português|português[^\n]*idioma/);
  assert.doesNotMatch(regras.replace(/`[^`\n]*`/g, ''), /(?<![\/\w-])devs?(?![\/\w-])/i, 'desenvolvedor, e não dev');
});

test('cada regra tem origem', () => {
  const regras = ler(REGRAS);
  assert.match(regras, /04\/12\/2026|2026-12-04/);
  assert.match(regras, /07\/12\/2026|2026-12-07/);
  const fontes = ler(`${ESCRITA}/referencia/fontes.md`);
  for (const fonte of ['ASD-STE100', 'Unicamp', '15.263']) assert.ok(fontes.includes(fonte), fonte);
});

test('o ensaio da #6 está nos evals', () => {
  const ensaio = ler(`${ESCRITA}/evals/ensaio-2026-12-04.md`);
  assert.match(ensaio, /Sem regras/);
  assert.match(ensaio, /Com regras/);
});

test('a skill escrita e as regras não põem objeto como sujeito de verbo de ação humana', () => {
  for (const arquivo of [`${ESCRITA}/SKILL.md`, REGRAS]) {
    for (const linha of linhasDeProsa(ler(arquivo))) assert.doesNotMatch(linha, OBJETO_COMO_SUJEITO, `${arquivo}: ${linha}`);
  }
});
