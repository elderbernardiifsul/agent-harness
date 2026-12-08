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
