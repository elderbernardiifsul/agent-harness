// A abertura do init (desenho da Baia, seção 2.2): a cabeça da Baia em ASCII sobre o letreiro "Baia Harness" e
// "IFSul Câmpus Passo Fundo". Sai no começo da saída do init que instala; não sai numa recusa nem com AH_BAIA=0.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarRepo } from './apoio/repo.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ABERTURA = fs.readFileSync(path.join(RAIZ, 'nucleo', 'marca', 'abertura.txt'), 'utf8');
// Uma linha do letreiro "Baia Harness" e a dos olhos da Baia, para reconhecer a abertura no meio de uma saída.
const LINHA_DO_LETREIRO = '##   ##  ####  ##  ####     ##   ##  ####  ## ### ## ###   ####   #####  #####';
const OLHOS = '(o)          (o)';

function repo(t) {
  const p = criarRepo();
  t.after(() => p.limpar());
  return p;
}

test('a abertura: até 80 colunas, só ASCII, sem espaço no fim da linha e sem linha de marcação', () => {
  const linhas = ABERTURA.replace(/\n$/, '').split('\n');
  assert.ok(ABERTURA.endsWith('\n') && !ABERTURA.endsWith('\n\n'));
  for (const [i, l] of linhas.entries()) {
    assert.ok(l.length <= 80, `linha ${i + 1} com ${l.length} colunas`);
    assert.match(l, /^[\x20-\x7e]*$/, `linha ${i + 1} fora do ASCII`);
    assert.doesNotMatch(l, / $/, `linha ${i + 1} com espaço no fim`);
    assert.doesNotMatch(l, /^\[(larga|estreita)\]$/, `linha ${i + 1} é marcação`);
  }
  assert.ok(linhas.some(l => l.endsWith(OLHOS + '    |')), 'a cabeça da Baia');
  assert.ok(linhas.includes(LINHA_DO_LETREIRO), 'o letreiro "Baia Harness"');
  assert.ok(linhas.includes('| |  _) |_| |  \\_ (_| | | | |_) |_| _>  |   (_| _> _> (_)  |  |_| | | (_| (_)'), 'o letreiro "IFSul Câmpus Passo Fundo"');
  // Cabeça (12 linhas), linha em branco, título (7), linha em branco, subtítulo (4).
  assert.equal(linhas.length, 12 + 1 + 7 + 1 + 4);
  assert.deepEqual([linhas[0] !== '', linhas[12], linhas[20]], [true, '', '']);
});

test('a abertura vem antes de tudo na saída do init que instala', t => {
  const p = repo(t);
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(r.saida.startsWith(`${ABERTURA}\n`), r.saida.slice(0, 200));
  assert.match(r.saida.slice(ABERTURA.length + 1), /^Criei:\n/);
  assert.equal(r.saida.split(LINHA_DO_LETREIRO).length, 2, 'uma vez só');
  assert.ok(!r.erro.includes(LINHA_DO_LETREIRO));
});

test('com AH_BAIA=0 o init não imprime a abertura', t => {
  const p = repo(t);
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao'], { env: { AH_BAIA: '0' } });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /^Criei:\n/);
  for (const texto of [LINHA_DO_LETREIRO, OLHOS]) assert.ok(!`${r.saida}${r.erro}`.includes(texto), texto);
});

test('o init que recusa não imprime a abertura', t => {
  const p = repo(t);
  for (const args of [['--sigla', 'A1'], ['--bogus'], ['--teste', 'a\nb']]) {
    const r = p.ah(['init', '--projeto', 'loja', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, /^Recusado: /);
    for (const texto of [LINHA_DO_LETREIRO, OLHOS]) assert.ok(!`${r.saida}${r.erro}`.includes(texto), `${args.join(' ')}: ${texto}`);
  }
  fs.mkdirSync(path.join(p.raiz, '.claude'));
  fs.writeFileSync(path.join(p.raiz, '.claude', 'settings.json'), '{ quebrado');
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /não é JSON válido/);
  assert.ok(!`${r.saida}${r.erro}`.includes(LINHA_DO_LETREIRO));
});

test('textos: a referência do init cita a abertura e o AH_BAIA; a preparação manda mostrá-la tal como saiu', () => {
  const comandos = fs.readFileSync(path.join(RAIZ, 'docs', 'referencia', 'comandos.md'), 'utf8');
  const init = comandos.slice(comandos.indexOf('\n## init\n'), comandos.indexOf('\n## atualizar\n'));
  assert.match(init, /nucleo\/marca\/abertura\.txt/);
  assert.match(init, /AH_BAIA=0/);
  const readme = fs.readFileSync(path.join(RAIZ, 'README.md'), 'utf8');
  const passo4 = readme.slice(readme.indexOf('\n4. **Instalar o núcleo.**'), readme.indexOf('\n5. '));
  assert.match(passo4, /abertura/);
  assert.match(passo4, /bloco de código/);
  const skill = fs.readFileSync(path.join(RAIZ, 'nucleo', 'extensoes', 'metodo', 'skills', 'preparar-projeto', 'SKILL.md'), 'utf8');
  assert.match(skill, /abertura/);
  assert.match(skill, /bloco de código/);
});

// A abertura é da primeira instalação que termina bem: sem recusa (nem a que chega depois de começar a copiar), sem
// arquivo que o init não sobrescreveu, e não num init repetido num projeto já instalado.
const temAbertura = r => `${r.saida}${r.erro}`.includes(LINHA_DO_LETREIRO) || `${r.saida}${r.erro}`.includes(OLHOS);

test('a recusa que chega depois de começar a copiar (tools é link para fora) não imprime a abertura', { skip: process.platform === 'win32' }, t => {
  const p = repo(t);
  const fora = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'fora-'));
  fs.symlinkSync(fora, path.join(p.raiz, 'tools'));
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, /O destino sai do projeto: tools\/ah/);
  assert.equal(temAbertura(r), false, r.saida);
});

test('a primeira instalação com arquivo que o init não sobrescreveu não imprime a abertura', t => {
  const p = repo(t);
  fs.mkdirSync(path.join(p.raiz, 'docs', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(p.raiz, 'docs', 'agents', 'sessoes-paralelas.md'), 'nosso texto\n');
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, /Não sobrescrevi:\n {2}docs\/agents\/sessoes-paralelas\.md/);
  assert.equal(temAbertura(r), false, r.saida);
});

test('o init repetido num projeto já instalado não imprime a abertura', t => {
  const p = repo(t);
  assert.equal(temAbertura(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao'])), true);
  for (const extra of [[], ['--sobrescrever']]) {
    const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', ...extra]);
    assert.equal(r.codigo, 0, r.erro);
    assert.equal(temAbertura(r), false, `${extra.join(' ')}: ${r.saida}`);
  }
});
