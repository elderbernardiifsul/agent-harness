import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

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
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const lerConfig = () => JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const trava = () => JSON.parse(fs.readFileSync(path.join(p.raiz, 'identidade.trava.json'), 'utf8'));
  const sobras = () => fs.readdirSync(os.tmpdir()).filter(n => n.startsWith('ah-identidade-ferramenta-'));
  return { p, id, arquivo, lerConfig, trava, sobras };
}

test('instalar --versao copia o dist/, grava a trava e a versão e mostra os passos do commit', t => {
  const { p, arquivo, lerConfig, trava, sobras } = cenario(t);
  const antes = sobras().length;
  const configAntes = lerConfig();
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(fs.readFileSync(path.join(p.raiz, 'identidade', 'identidade.css'), 'utf8'), /v0\.1\.0/);
  assert.ok(fs.existsSync(path.join(p.raiz, 'identidade', 'marca', 'simbolo.svg')));
  assert.equal(trava().versao, 'v0.1.0');
  assert.equal(trava().destino, 'identidade');
  const c = lerConfig();
  assert.equal(c.extensoes.identidade.versao, 'v0.1.0');
  assert.equal(c.extensoes.identidade.origem, configAntes.extensoes.identidade.origem);
  const esperada = structuredClone(configAntes);
  esperada.extensoes.identidade.versao = 'v0.1.0';
  assert.deepEqual(c, esperada);
  assert.equal(fs.readFileSync(arquivo, 'utf8'), JSON.stringify(esperada, null, 2) + '\n');
  assert.match(r.saida, /identidade identidade\.trava\.json \.harness\/config\.json/);
  assert.match(r.saida, /git commit -m/);
  assert.equal(sobras().length, antes, 'a pasta temporária da ferramenta foi apagada');
});

test('sem --versao e sem versão na config: recusa listando as tags', t => {
  const { p, lerConfig } = cenario(t, { tags: ['v0.1.0', 'v0.2.0'] });
  const r = p.ah(['identidade', 'instalar']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: .*versão/);
  assert.match(r.erro, /Faça: .*--versao.*v0\.2\.0.*v0\.1\.0/s);
  assert.equal(lerConfig().extensoes.identidade.versao, undefined);
});

test('sem --versao, com versão na config: instala a da config', t => {
  const { p, trava } = cenario(t, { config: { versao: 'v0.2.0' } });
  const r = p.ah(['identidade', 'instalar']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(trava().versao, 'v0.2.0');
});

test('o destino da config é respeitado', t => {
  const { p, trava } = cenario(t, { config: { destino: 'ui/marca-do-grupo' } });
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.existsSync(path.join(p.raiz, 'ui', 'marca-do-grupo', 'identidade.css')));
  assert.ok(!fs.existsSync(path.join(p.raiz, 'identidade')));
  assert.equal(trava().destino, 'ui/marca-do-grupo');
  assert.match(r.saida, /ui\/marca-do-grupo identidade\.trava\.json \.harness\/config\.json/);
});

test('arquivo editado à mão: a troca de versão recusa, a config fica, e --forcar instala', t => {
  const { p, lerConfig, trava } = cenario(t);
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  fs.appendFileSync(path.join(p.raiz, 'identidade', 'identidade.css'), '/* meu ajuste */\n');
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.2.0']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /identidade\.css: alterado à mão/);
  assert.match(r.erro, /Faça: .*tools\/ah identidade instalar --forcar/);
  assert.match(r.erro, /leve a mudança para os tokens/);
  assert.equal(lerConfig().extensoes.identidade.versao, 'v0.1.0');
  assert.equal(trava().versao, 'v0.1.0');
  const f = p.ah(['identidade', 'instalar', '--versao', 'v0.2.0', '--forcar']);
  assert.equal(f.codigo, 0, f.erro);
  assert.equal(trava().versao, 'v0.2.0');
  assert.equal(lerConfig().extensoes.identidade.versao, 'v0.2.0');
});

test('tag inexistente: recusa, manda listar as versões e deixa a config intacta', t => {
  const { p, arquivo, sobras } = cenario(t);
  const antes = fs.readFileSync(arquivo, 'utf8');
  const n = sobras().length;
  const r = p.ah(['identidade', 'instalar', '--versao', 'v9.9.9']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /v9\.9\.9/);
  assert.match(r.erro, /Faça: tools\/ah identidade versoes/);
  assert.equal(fs.readFileSync(arquivo, 'utf8'), antes);
  assert.equal(sobras().length, n);
});

test('instalar recusa opção desconhecida, versão mal formada e valor faltando', t => {
  const { p } = cenario(t);
  for (const args of [['--x'], ['--versao'], ['--versao', '1.0'], ['a']]) {
    const r = p.ah(['identidade', 'instalar', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, /Faça: /);
  }
});

function instalada(t) {
  const c = cenario(t);
  const r = c.p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  return c;
}

test('conferir: 0 em dia depois de instalar', t => {
  const { p, sobras } = instalada(t);
  const n = sobras().length;
  const r = p.ah(['identidade', 'conferir']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /em dia/);
  assert.equal(sobras().length, n);
});

for (const [nome, mexer, trecho] of [
  ['arquivo editado', p => fs.appendFileSync(path.join(p.raiz, 'identidade', 'identidade.css'), 'x'), /identidade\.css: alterado à mão/],
  ['arquivo apagado', p => fs.rmSync(path.join(p.raiz, 'identidade', 'marca', 'simbolo.svg')), /simbolo\.svg: falta/],
  ['arquivo acrescentado', p => fs.writeFileSync(path.join(p.raiz, 'identidade', 'extra.css'), 'a'), /extra\.css: não veio da identidade/],
  ['tag movida na origem', (p, id) => id.moverTag('v0.1.0'), /não corresponde à tag v0\.1\.0/],
]) {
  test(`conferir: 1 com ${nome}`, t => {
    const { p, id } = instalada(t);
    mexer(p, id);
    const r = p.ah(['identidade', 'conferir']);
    assert.equal(r.codigo, 1);
    assert.match(r.erro, trecho);
    assert.match(r.erro, /Faça: /);
  });
}

test('conferir sem trava manda instalar', t => {
  const { p } = cenario(t);
  const r = p.ah(['identidade', 'conferir']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Faça: .*tools\/ah identidade instalar --versao/);
});
