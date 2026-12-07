import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

function cenario(t, { tags, config = {}, instaladores, extras = {} } = {}) {
  const id = criarIdentidadeFalsa({ tags, instaladores });
  t.after(() => id.limpar());
  const p = criarProjeto();
  t.after(() => p.limpar());
  const cache = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-cache-')));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-tmp-')));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  Object.assign(p.env, { AH_CACHE: cache, TMPDIR: tmp, TMP: tmp, TEMP: tmp });
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { ...c.extensoes, ...extras, identidade: { origem: id.url, ...config } };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const lerConfig = () => JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const trava = () => JSON.parse(fs.readFileSync(path.join(p.raiz, 'identidade.trava.json'), 'utf8'));
  const sobras = () => fs.readdirSync(tmp).filter(n => n.startsWith('ah-identidade-ferramenta-'));
  return { p, id, arquivo, lerConfig, trava, sobras };
}

test('instalar --versao copia o dist/, grava a trava e a versão e mostra os passos do commit', t => {
  const { p, arquivo, lerConfig, trava, sobras } = cenario(t);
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
  assert.equal(sobras().length, 0, 'a pasta temporária da ferramenta foi apagada');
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
  // A primeira linha é a do instalador da origem; o "Faça" é da extensão.
  const faca = r.erro.split('\n').find(l => l.startsWith('Faça:'));
  assert.match(faca, /leve a mudança para os tokens do repositório de identidade/);
  assert.doesNotMatch(faca, /tokens do modelo/);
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
  const r = p.ah(['identidade', 'instalar', '--versao', 'v9.9.9']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /v9\.9\.9/);
  assert.match(r.erro, /Faça: tools\/ah identidade versoes/);
  assert.equal(fs.readFileSync(arquivo, 'utf8'), antes);
  assert.equal(sobras().length, 0);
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
  const r = p.ah(['identidade', 'conferir']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /em dia/);
  assert.equal(sobras().length, 0);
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
    assert.doesNotMatch(r.erro.split('\n').find(l => l.startsWith('Faça:')), /tokens do modelo/);
  });
}

test('conferir sem trava manda instalar', t => {
  const { p } = cenario(t);
  const r = p.ah(['identidade', 'conferir']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Faça: .*tools\/ah identidade instalar --versao/);
});

test('instalar mantém as chaves de outras extensões na config', t => {
  const { p, lerConfig } = cenario(t, { extras: { outra: { x: 1, lista: ['a'] } } });
  const antes = lerConfig();
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  const esperada = structuredClone(antes);
  esperada.extensoes.identidade.versao = 'v0.1.0';
  assert.deepEqual(lerConfig(), esperada);
  assert.deepEqual(lerConfig().extensoes.outra, { x: 1, lista: ['a'] });
});

test('conferir: a versão da config diferente da trava recusa e manda instalar', t => {
  const { p, arquivo, lerConfig } = instalada(t);
  const c = lerConfig();
  c.extensoes.identidade.versao = 'v0.2.0';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const r = p.ah(['identidade', 'conferir']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /v0\.2\.0.*v0\.1\.0/s);
  assert.match(r.erro, /Faça: .*tools\/ah identidade instalar/);
});

const INSTALADOR_CALADO = 'process.exit(1);\n';
const INSTALADOR_FALHA = "console.log('saída parcial do instalador'); console.error('instalador quebrou:\\n  detalhe'); process.exit(1);\n";
const INSTALADOR_AVISA = "console.log('instalado'); console.error('aviso do instalador'); process.exit(0);\n";

test('instalador que sai 1 sem mensagem: o motivo diz o código', t => {
  const { p, lerConfig } = cenario(t, { instaladores: { 'v0.1.0': INSTALADOR_CALADO } });
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: o instalador saiu com código 1 sem mensagem/);
  assert.match(r.erro, /Faça: /);
  assert.equal(lerConfig().extensoes.identidade.versao, undefined);
});

test('instalador que falha: a saída padrão também chega e o motivo fica numa linha', t => {
  const { p } = cenario(t, { instaladores: { 'v0.1.0': INSTALADOR_FALHA } });
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /saída parcial do instalador/);
  assert.match(r.erro, /Recusado: instalador quebrou; detalhe\n/);
});

test('instalador que sai 0 com algo no stderr: o aviso chega a quem roda', t => {
  const { p, lerConfig } = cenario(t, { instaladores: { 'v0.1.0': INSTALADOR_AVISA } });
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, /aviso do instalador/);
  assert.match(r.saida, /instalado/);
  assert.equal(lerConfig().extensoes.identidade.versao, 'v0.1.0');
});

test('config que não pode ser gravada: recusa antes de rodar o instalador', { skip: process.getuid?.() === 0 }, t => {
  const { p, arquivo } = cenario(t);
  fs.chmodSync(arquivo, 0o444);
  t.after(() => { try { fs.chmodSync(arquivo, 0o644); } catch {} });
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /config\.json/);
  assert.match(r.erro, /Faça: /);
  assert.ok(!fs.existsSync(path.join(p.raiz, 'identidade.trava.json')), 'o instalador não rodou');
  assert.ok(!fs.existsSync(path.join(p.raiz, 'identidade')));
});

test('a config é gravada sem deixar temporário ao lado', t => {
  const { p } = cenario(t);
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  assert.deepEqual(fs.readdirSync(path.join(p.raiz, '.harness')).filter(n => n.includes('.tmp')), []);
});

test('instalar numa frente: os passos do commit ficam no ramo da frente, sem git switch para a base', t => {
  const { p } = cenario(t);
  assert.equal(p.git(['add', '--', '.harness']).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'chore: liga a identidade']).codigo, 0);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
  const f = JSON.parse(fs.readFileSync(path.join(p.estado, 'loja', 'frentes', 'carrinho.json'), 'utf8'));
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0'], { cwd: fs.realpathSync(f.worktree) });
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.saida, /git switch/);
  assert.match(r.saida, /Falta o commit da identidade v0\.1\.0 nesta frente \(chega à develop pelo merge dela\)/);
  assert.match(r.saida, /git add -- identidade identidade\.trava\.json \.harness\/config\.json/);
  assert.match(r.saida, /git commit -m "chore\(identidade\): instalar v0\.1\.0"/);
});

test('instalar no checkout principal: os passos do commit continuam apontando o ramo de integração', t => {
  const { p } = cenario(t);
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Falta levar a identidade v0\.1\.0 para o ramo de integração develop/);
  assert.doesNotMatch(r.saida, /nesta frente/);
});
