import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { git, ramoNoServidor } from '../nucleo/lib/git.mjs';

test('M5: git que morre por sinal sai com código 127, nunca 0 nem nulo', { skip: process.platform === 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  try {
    fs.writeFileSync(path.join(dir, 'git'), '#!/bin/sh\nkill -9 $$\n', { mode: 0o755 });
    const r = git(['status'], { cwd: dir, env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
    assert.equal(r.codigo, 127);
    assert.match(r.erro, /morreu/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('M5: git ausente sai com 127', () => {
  const r = git(['status'], { env: { ...process.env, PATH: '' } });
  assert.equal(r.codigo, 127);
});

// Repositório bare com um commit no ramo dado, para servir de servidor.
function servidorCom(ramo) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(dir, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'ana-souza', GIT_AUTHOR_EMAIL: 'ana@exemplo.test', GIT_COMMITTER_NAME: 'ana-souza', GIT_COMMITTER_EMAIL: 'ana@exemplo.test' };
  fs.writeFileSync(env.GIT_CONFIG_GLOBAL, '');
  const bare = path.join(dir, 'servidor.git');
  assert.equal(git(['init', '--bare', '-b', 'main', bare], { cwd: dir, env }).codigo, 0);
  const arvore = git(['--git-dir', bare, 'hash-object', '-w', '-t', 'tree', '--stdin'], { cwd: dir, env, entrada: '' }).saida.trim();
  const commit = git(['--git-dir', bare, 'commit-tree', arvore, '-m', 'commit inicial'], { cwd: dir, env }).saida.trim();
  assert.equal(git(['--git-dir', bare, 'update-ref', `refs/heads/${ramo}`, commit], { cwd: dir, env }).codigo, 0);
  return { dir, bare, env, commit };
}

test('ramoNoServidor devolve o topo do ramo que existe no servidor e null para o que não existe', () => {
  const s = servidorCom('feature/carrinho');
  try {
    assert.deepEqual(ramoNoServidor(s.bare, 'feature/carrinho', { cwd: s.dir, env: s.env }), { oid: s.commit });
    assert.deepEqual(ramoNoServidor(s.bare, 'feature/frete', { cwd: s.dir, env: s.env }), { oid: null });
    // Sem ambiente dado, vale o do processo.
    assert.deepEqual(ramoNoServidor(s.bare, 'feature/carrinho', { cwd: s.dir }), { oid: s.commit });
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true });
  }
});

test('ramoNoServidor só aceita o nome exato: outro ramo que termina no mesmo nome não conta', () => {
  const s = servidorCom('outro/refs/heads/feature/carrinho');
  try {
    // No protocolo 0 o servidor manda todas as referências, e o ls-remote casa o padrão pelo fim do nome.
    const env = { ...s.env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'protocol.version', GIT_CONFIG_VALUE_0: '0' };
    assert.match(git(['ls-remote', '--', s.bare, 'refs/heads/feature/carrinho'], { cwd: s.dir, env }).saida, /outro\/refs\/heads\/feature\/carrinho/);
    assert.deepEqual(ramoNoServidor(s.bare, 'feature/carrinho', { cwd: s.dir, env }), { oid: null });
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true });
  }
});

test('ramoNoServidor: a falha traz a linha do erro do git, e não o aviso que veio antes dela', { skip: process.platform === 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  try {
    fs.writeFileSync(path.join(dir, 'git'), "#!/bin/sh\necho \"Warning: Permanently added 'exemplo.test' to the list of known hosts.\" >&2\necho 'fatal: Could not read from remote repository.' >&2\nexit 128\n", { mode: 0o755 });
    const r = ramoNoServidor('origin', 'feature/carrinho', { cwd: dir, env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
    assert.deepEqual(r, { falha: 'fatal: Could not read from remote repository.' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ramoNoServidor: servidor que não responde no prazo vira falha que diz o prazo', { skip: process.platform === 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  try {
    fs.writeFileSync(path.join(dir, 'git'), '#!/bin/sh\nexec sleep 5\n', { mode: 0o755 });
    const r = ramoNoServidor('origin', 'feature/carrinho', { cwd: dir, env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` }, timeoutMs: 300 });
    assert.deepEqual(r, { falha: 'o servidor não respondeu em 0,3 s' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ramoNoServidor desliga o pedido de senha do git no terminal', { skip: process.platform === 'win32' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  try {
    fs.writeFileSync(path.join(dir, 'git'), '#!/bin/sh\necho "fatal: pedido de senha ${GIT_TERMINAL_PROMPT:-ligado}" >&2\nexit 128\n', { mode: 0o755 });
    const env = { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` };
    delete env.GIT_TERMINAL_PROMPT;
    assert.deepEqual(ramoNoServidor('origin', 'feature/carrinho', { cwd: dir, env }), { falha: 'fatal: pedido de senha 0' });
    // O valor que o ambiente já traz não religa o pedido.
    assert.deepEqual(ramoNoServidor('origin', 'feature/carrinho', { cwd: dir, env: { ...env, GIT_TERMINAL_PROMPT: '1' } }), { falha: 'fatal: pedido de senha 0' });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
