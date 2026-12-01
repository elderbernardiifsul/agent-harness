import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';
import { resolverOrigem, dirDoCacheDaIdentidade, tags, extrairFerramenta } from '../nucleo/extensoes/identidade/origem.mjs';

// ctx mínimo: git real (como o ctx.git do núcleo) e a configuração da identidade.
function ctxDe({ raiz, cwd = raiz, origem, cache }) {
  return {
    raiz, cwd, env: { ...process.env, AH_CACHE: cache },
    config: { origem },
    git: (args, opcoes = {}) => {
      const r = spawnSync('git', args, { encoding: 'utf8', env: opcoes.env ?? process.env, cwd: raiz });
      return { codigo: r.status ?? 1, saida: r.stdout ?? '', erro: r.stderr ?? '' };
    },
    ErroDeUso: class extends Error {},
  };
}

const temp = t => {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-origem-')));
  t.after(() => fs.rmSync(d, { recursive: true, force: true }));
  return d;
};

test('dirDoCacheDaIdentidade: AH_CACHE e regra de plataforma', () => {
  assert.equal(dirDoCacheDaIdentidade({ AH_CACHE: 'rel/c' }, 'linux', '/casa'), path.resolve('rel/c', 'identidade'));
  assert.equal(dirDoCacheDaIdentidade({ XDG_CACHE_HOME: '/x' }, 'linux', '/casa'), path.join('/x', 'agent-harness', 'identidade'));
  assert.equal(dirDoCacheDaIdentidade({}, 'linux', '/casa'), path.join('/casa', '.cache', 'agent-harness', 'identidade'));
  assert.equal(dirDoCacheDaIdentidade({}, 'darwin', '/casa'), path.join('/casa', 'Library', 'Caches', 'agent-harness', 'identidade'));
  assert.equal(dirDoCacheDaIdentidade({ LOCALAPPDATA: 'C:\\L' }, 'win32', 'C:\\u'), path.join('C:\\L', 'agent-harness', 'identidade'));
  assert.equal(dirDoCacheDaIdentidade({ AH_CACHE: '' }, 'linux', '/casa'), path.join('/casa', '.cache', 'agent-harness', 'identidade'));
});

test('origem local relativa é resolvida pela raiz, mesmo com cwd noutro lugar', t => {
  const id = criarIdentidadeFalsa();
  t.after(() => id.limpar());
  const raiz = temp(t);
  const rel = path.relative(raiz, id.dir);
  const outro = temp(t);
  const r = resolverOrigem(ctxDe({ raiz, cwd: outro, origem: rel, cache: temp(t) }));
  assert.deepEqual(r, { dir: id.dir, local: true });
});

test('origem remota: clona no cache, não clona de novo e traz tag nova e tag movida', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0'] });
  t.after(() => id.limpar());
  const cache = temp(t);
  const ctx = ctxDe({ raiz: temp(t), origem: id.url, cache });
  const r1 = resolverOrigem(ctx);
  const esperado = path.join(cache, 'identidade', crypto.createHash('sha256').update(id.url).digest('hex').slice(0, 16));
  assert.deepEqual(r1, { dir: esperado, local: false });
  assert.deepEqual(tags(r1.dir), ['v0.1.0']);
  fs.writeFileSync(path.join(r1.dir, 'marca-do-clone'), 'x');
  id.novaTag('v0.2.0');
  const r2 = resolverOrigem(ctx);
  assert.equal(r2.dir, r1.dir);
  assert.ok(fs.existsSync(path.join(r1.dir, 'marca-do-clone')), 'não clonou de novo');
  assert.deepEqual(tags(r2.dir), ['v0.2.0', 'v0.1.0']);
  const antes = extrairFerramenta(r2.dir, 'v0.1.0', 'dist/identidade.css', ctx.env);
  t.after(() => antes.limpar());
  id.moverTag('v0.1.0');
  resolverOrigem(ctx);
  const depois = extrairFerramenta(r2.dir, 'v0.1.0', 'dist/identidade.css', ctx.env);
  t.after(() => depois.limpar());
  assert.notEqual(fs.readFileSync(antes.arquivo, 'utf8'), fs.readFileSync(depois.arquivo, 'utf8'));
  assert.match(fs.readFileSync(depois.arquivo, 'utf8'), /movida/);
});

test('origem remota inacessível recusa com Próximo passo', t => {
  const ctx = ctxDe({ raiz: temp(t), origem: `file://${temp(t)}/nao-existe.git`, cache: temp(t) });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso && /Próximo passo:/.test(e.message));
});

test('origem local inexistente recusa com Próximo passo', t => {
  const ctx = ctxDe({ raiz: temp(t), origem: '../nao-existe', cache: temp(t) });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso && /Próximo passo:/.test(e.message));
});

test('tags ordena por semver, mais nova primeiro, e ignora o que não é vN.N.N', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.9.0', 'v0.10.0', 'v1.0.0'] });
  t.after(() => id.limpar());
  for (const tag of ['rascunho', 'v1.0']) {
    assert.equal(spawnSync('git', ['-C', id.dir, 'tag', tag], { env: { ...process.env } }).status, 0);
  }
  assert.deepEqual(tags(id.dir), ['v1.0.0', 'v0.10.0', 'v0.9.0']);
});

test('extrairFerramenta devolve o arquivo da tag, não o da ponta', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0', 'v0.2.0'] });
  t.after(() => id.limpar());
  const f = extrairFerramenta(id.dir, 'v0.1.0', 'dist/identidade.css');
  t.after(() => f.limpar());
  assert.match(fs.readFileSync(f.arquivo, 'utf8'), /v0\.1\.0/);
  assert.ok(!path.relative(os.tmpdir(), f.arquivo).startsWith('..'));
  assert.match(path.basename(path.dirname(f.arquivo)), /^ah-identidade-ferramenta-/);
  const g = extrairFerramenta(id.dir, 'v0.2.0', 'ferramentas/instalar.mjs');
  assert.match(path.basename(g.arquivo), /instalar\.mjs/);
  g.limpar();
  assert.ok(!fs.existsSync(path.dirname(g.arquivo)), 'limpar apaga a pasta temporária');
});

test('tags e extrairFerramenta usam o env recebido', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0'] });
  t.after(() => id.limpar());
  const semGit = { PATH: path.join(os.tmpdir(), 'ah-sem-git-nenhum') };
  assert.throws(() => tags(id.dir, semGit), /git|ENOENT/);
  assert.throws(() => extrairFerramenta(id.dir, 'v0.1.0', 'dist/identidade.css', semGit), /git|ENOENT/);
});

test('pasta de cache sem .git: recusa e manda apagar a pasta do cache', t => {
  const cache = temp(t);
  const url = 'file:///nao/importa.git';
  const dir = path.join(cache, 'identidade', crypto.createHash('sha256').update(url).digest('hex').slice(0, 16));
  fs.mkdirSync(dir, { recursive: true });
  const ctx = ctxDe({ raiz: temp(t), origem: url, cache });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso && /Próximo passo: apague a pasta .*identidade/.test(e.message) && e.message.includes(dir));
});

test('origem local: aceita repositório nu e, se não for repositório, menciona file://', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0'] });
  t.after(() => id.limpar());
  const nu = id.url.slice('file://'.length);
  const raiz = temp(t);
  assert.deepEqual(resolverOrigem(ctxDe({ raiz, origem: nu, cache: temp(t) })), { dir: nu, local: true });
  const vazia = temp(t);
  const ctx = ctxDe({ raiz, origem: vazia, cache: temp(t) });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso && /Próximo passo:.*file:\/\//s.test(e.message));
});

test('origem local: uma pasta comum dentro de um repositório não vale como origem', t => {
  const raiz = temp(t);
  const sub = path.join(raiz, 'vendor', 'identidade');
  fs.mkdirSync(sub, { recursive: true });
  const ok = spawnSync('git', ['init', '-q', raiz]);
  assert.equal(ok.status, 0);
  const ctx = ctxDe({ raiz, origem: sub, cache: temp(t) });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso && /Próximo passo:/.test(e.message));
  // a raiz do próprio repositório continua valendo
  assert.deepEqual(resolverOrigem(ctxDe({ raiz, origem: raiz, cache: temp(t) })), { dir: raiz, local: true });
});

test('extrairFerramenta apaga a pasta temporária se a escrita falha', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0'] });
  t.after(() => id.limpar());
  const tmp = temp(t);
  const antes = process.env.TMPDIR;
  process.env.TMPDIR = tmp;
  const escrever = fs.writeFileSync;
  fs.writeFileSync = () => { throw new Error('disco cheio'); };
  t.after(() => {
    fs.writeFileSync = escrever;
    if (antes === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = antes;
  });
  assert.throws(() => extrairFerramenta(id.dir, 'v0.1.0', 'dist/identidade.css'), /disco cheio/);
  assert.deepEqual(fs.readdirSync(tmp), []);
});

test('origem local: worktree do git (.git é arquivo) vale; subpasta dele não', t => {
  const id = criarIdentidadeFalsa({ tags: ['v0.1.0'] });
  t.after(() => id.limpar());
  const wt = path.join(path.dirname(id.dir), 'wt');
  assert.equal(spawnSync('git', ['-C', id.dir, 'worktree', 'add', '-q', '--detach', wt, 'v0.1.0']).status, 0);
  const raiz = temp(t);
  assert.deepEqual(resolverOrigem(ctxDe({ raiz, origem: wt, cache: temp(t) })), { dir: wt, local: true });
  fs.mkdirSync(path.join(wt, 'dist', 'marca'), { recursive: true });
  const ctx = ctxDe({ raiz, origem: path.join(wt, 'dist'), cache: temp(t) });
  assert.throws(() => resolverOrigem(ctx), e => e instanceof ctx.ErroDeUso);
});
