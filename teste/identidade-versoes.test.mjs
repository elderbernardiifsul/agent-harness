import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

// Projeto de teste com a extensão identidade ligada e a origem dada; AH_CACHE numa pasta temporária.
function cenario(t, { tags, config = {} } = {}) {
  const id = criarIdentidadeFalsa({ tags });
  t.after(() => id.limpar());
  const p = criarProjeto();
  t.after(() => p.limpar());
  const cache = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-cache-')));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  p.env.AH_CACHE = cache;
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { ...c.extensoes, identidade: { origem: id.url, ...config } };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2));
  return { p, id };
}

test('ah identidade versoes lista da mais nova para a mais velha e marca a instalada', t => {
  const { p } = cenario(t, { tags: ['v0.1.0', 'v0.2.0', 'v0.10.0'] });
  fs.writeFileSync(path.join(p.raiz, 'identidade.trava.json'), JSON.stringify({ versao: 'v0.2.0', arquivos: {} }));
  const r = p.ah(['identidade', 'versoes']);
  assert.equal(r.codigo, 0, r.erro);
  const linhas = r.saida.trim().split('\n').map(l => l.trim());
  assert.deepEqual(linhas, ['v0.10.0', 'v0.2.0 (instalada)', 'v0.1.0']);
});

test('ah identidade versoes sem trava não marca nenhuma', t => {
  const { p } = cenario(t, { tags: ['v0.1.0'] });
  const r = p.ah(['identidade', 'versoes']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(r.saida.trim(), 'v0.1.0');
});

test('ah identidade versoes sem tag recusa e manda criar a primeira', t => {
  const { p } = cenario(t, { tags: [] });
  const r = p.ah(['identidade', 'versoes']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: .*tag/);
  assert.match(r.erro, /Faça: .*primeira tag.*repositório de identidade/);
});

test('o comando recusa subcomando e opção desconhecidos, e a falta do subcomando', t => {
  const { p } = cenario(t);
  for (const [args, trecho] of [[[], 'Falta o subcomando'], [['voar'], 'Subcomando desconhecido: voar'], [['versoes', '--x'], 'Opção desconhecida: --x'], [['versoes', 'a'], 'Argumento a mais: a']]) {
    const r = p.ah(['identidade', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.ok(r.erro.includes(trecho), `${args.join(' ')}: ${r.erro}`);
    assert.match(r.erro, /Faça: use ah identidade/);
  }
});
