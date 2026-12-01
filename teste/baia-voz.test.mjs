// Extensão baia: a voz da Baia, uma linha `Baia: <frase>` ao abrir, retomar, fechar e passar uma frente e no
// começo da sessão. Os momentos passam pelo `tools/ah` de verdade num projeto descartável; as frases, pelo arquivo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarProjeto, gravado } from './apoio/repo.mjs';
import { carregarParaTeste } from '../nucleo/lib/extensoes-teste.mjs';
import { fala, dataLocal, MOMENTOS } from '../nucleo/extensoes/baia/extensao.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PASTA = path.join(RAIZ, 'nucleo', 'extensoes', 'baia');
const FALAS = JSON.parse(fs.readFileSync(path.join(PASTA, 'falas.json'), 'utf8'));
const ok = r => { assert.equal(r.codigo, 0, r.erro); return r; };
const linhasDaBaia = texto => texto.split('\n').filter(l => l.includes('Baia:'));
const FUSO = 'America/Sao_Paulo';

// Projeto com a baia na configuração (`valor`: true, false ou 'ausente', sem a chave), commitado.
function projeto(t, valor = true) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = valor === 'ausente' ? {} : { baia: valor };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2));
  for (const args of [['add', '--', '.harness/config.json'], ['commit', '-q', '-m', 'liga baia']]) assert.equal(p.git(args).codigo, 0);
  return p;
}

// Roda o comando e confere que a saída padrão tem exatamente uma linha da Baia, a do momento e do dia.
function umaFala(p, args, momento, opcoes) {
  const antes = dataLocal(FUSO);
  const r = ok(p.ah(args, opcoes));
  const depois = dataLocal(FUSO);
  const linhas = linhasDaBaia(r.saida);
  assert.equal(linhas.length, 1, `${args.join(' ')}: ${r.saida}`);
  assert.ok([fala(momento, antes), fala(momento, depois)].includes(linhas[0]), `${momento}: ${linhas[0]}`);
  assert.deepEqual(linhasDaBaia(r.erro), []);
  return r;
}

// O começo de sessão pelo gancho do Claude Code, com o evento gravado.
const inicio = (p, env) => p.ah(['gancho', 'claude-code'], {
  entrada: JSON.stringify(gravado('inicio.json', { cwd: p.raiz, session_id: 'sessao-teste-0001' })), env,
});

test('falas.json: de 3 a 5 frases por momento, uma linha, até 80 caracteres com "Baia: ", e o IFSul lembrado', () => {
  assert.deepEqual(Object.keys(FALAS).sort(), [...MOMENTOS].sort());
  const todas = [];
  for (const m of MOMENTOS) {
    assert.ok(FALAS[m].length >= 3 && FALAS[m].length <= 5, `${m}: ${FALAS[m].length} frases`);
    for (const f of FALAS[m]) {
      assert.equal(typeof f, 'string');
      assert.ok(f.trim() === f && f.length > 0, `${m}: frase vazia ou com espaço nas pontas`);
      assert.doesNotMatch(f, /[\n\r]/, `${m}: mais de uma linha`);
      assert.ok(`Baia: ${f}`.length <= 80, `${m}: ${`Baia: ${f}`.length} caracteres: ${f}`);
      assert.doesNotMatch(f, /\p{Extended_Pictographic}/u, `${m}: emoji em ${f}`);
      todas.push(f);
    }
  }
  assert.equal(new Set(todas).size, todas.length, 'frase repetida');
  // A frase do começo de sessão não diz "uma frente por vez": o orquestrador abre várias.
  assert.ok(FALAS.sessao.includes('Cada frente no seu worktree, e cada passo com evidência.'));
  assert.ok(!todas.some(f => /uma frente por vez/i.test(f)));
  const doIfsul = todas.filter(f => f.includes('IFSul'));
  assert.ok(doIfsul.length >= 1 && doIfsul.length <= 2, `${doIfsul.length} frases com IFSul`);
});

test('a escolha é determinística pela data e pelo momento, e varia com o dia', () => {
  for (const m of MOMENTOS) {
    assert.equal(fala(m, '2026-11-27'), fala(m, '2026-11-27'));
    assert.ok(FALAS[m].map(f => `Baia: ${f}`).includes(fala(m, '2026-11-27')));
    const doMes = new Set(Array.from({ length: 30 }, (_, i) => fala(m, `2026-11-${String(i + 1).padStart(2, '0')}`)));
    assert.ok(doMes.size > 1, `${m}: a mesma frase o mês inteiro`);
  }
  assert.equal(dataLocal(FUSO, new Date('2026-11-28T02:00:00Z')), '2026-11-27');
});

test('a extensão carrega com true e recusa configuração', async () => {
  await carregarParaTeste(path.join(PASTA, 'extensao.mjs'), {});
  await assert.rejects(carregarParaTeste(path.join(PASTA, 'extensao.mjs'), { tom: 'alto' }), /campo desconhecido/);
});

test('cada momento imprime uma linha da Baia: abrir, passar, retomar, fechar e o começo de sessão', t => {
  const p = projeto(t);
  const aberta = umaFala(p, ['open', 'carrinho'], 'abertura');
  assert.match(aberta.saida, /^Frente as-1 carrinho aberta\.$/m);
  // No handoff, a linha do núcleo vem antes da Baia, como no open.
  const passou = umaFala(p, ['handoff'], 'passagem');
  assert.match(passou.saida, /^Frente as-1 carrinho passada\.\nPara retomar: tools\/ah open carrinho\nBaia: /m);
  umaFala(p, ['open', 'carrinho'], 'retomada');
  umaFala(p, ['close'], 'fechamento');
  const r = ok(inicio(p));
  const linhas = linhasDaBaia(r.saida);
  assert.equal(linhas.length, 1, r.saida);
  assert.ok([fala('sessao', dataLocal(FUSO))].includes(linhas[0].trim()), linhas[0]);
});

test('calada com AH_BAIA=0, com a extensão desligada e sem a chave', t => {
  for (const [valor, env] of [[true, { AH_BAIA: '0' }], [false, {}], ['ausente', {}]]) {
    const p = projeto(t, valor);
    const opcoes = { env };
    for (const args of [['open', 'carrinho'], ['handoff'], ['open', 'carrinho'], ['close']]) {
      const r = ok(p.ah(args, opcoes));
      assert.deepEqual(linhasDaBaia(r.saida + r.erro), [], `${String(valor)} ${args.join(' ')}`);
    }
    assert.deepEqual(linhasDaBaia(ok(inicio(p, env)).saida), [], `${String(valor)} começo de sessão`);
  }
});

test('nenhuma fala em recusa nem em saída --json', t => {
  const p = projeto(t);
  for (const args of [['open', 'Nome Inválido'], ['open', 'carrinho', '--json'], ['close'], ['handoff'], ['close', '--json']]) {
    const r = p.ah(args);
    assert.equal(r.codigo, 1, `${args.join(' ')}: ${r.saida}${r.erro}`);
    assert.match(r.erro, /^Recusado: /m);
    assert.deepEqual(linhasDaBaia(r.saida + r.erro), [], args.join(' '));
  }
  ok(p.ah(['open', 'carrinho']));
  assert.equal(p.ah(['open', 'frete']).codigo, 1, 'executor com uma frente recusa a segunda');
  for (const args of [['board', '--json'], ['sweep', '--json'], ['doctor', '--json']]) {
    const r = p.ah(args);
    JSON.parse(r.saida);
    assert.deepEqual(linhasDaBaia(r.saida + r.erro), [], args.join(' '));
  }
});
