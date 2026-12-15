import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apagarRamoNoServidor, git, gitDeRede, linhaDoErro, ramoNoServidor, ramosNoServidor } from '../nucleo/lib/git.mjs';
import { GIT_REAL } from './apoio/repo.mjs';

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
    assert.deepEqual(r, { falha: 'o git não terminou em 0,3 s (servidor lento ou sem resposta)' });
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

// Põe um `git` de ensaio (corpo em sh) na frente do PATH; devolve a pasta e o ambiente.
function comGitFalso(t, corpo) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-git-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'git'), `#!/bin/sh\n${corpo}\n`, { mode: 0o755 });
  return { dir, env: { ...process.env, PATH: `${dir}${path.delimiter}${process.env.PATH}` } };
}
const existe = pid => {
  try { process.kill(pid, 0); return true; } catch { return false; }
};

test('o prazo encerra também o processo que o git chamou (o ssh, por exemplo)', { skip: process.platform === 'win32' }, async t => {
  const { dir, env } = comGitFalso(t, 'sleep 30 &\necho $! > "$PWD/pid"\nwait');
  assert.equal(git(['fetch'], { cwd: dir, env, timeoutMs: 500 }).codigo, 127);
  const pid = Number(fs.readFileSync(path.join(dir, 'pid'), 'utf8'));
  t.after(() => { if (existe(pid)) process.kill(pid, 'SIGKILL'); });
  const limite = Date.now() + 3000;
  while (existe(pid) && Date.now() < limite) await new Promise(r => setTimeout(r, 25));
  assert.equal(existe(pid), false);
});

test('gitDeRede: sem pedido de senha, e o prazo estourado vira uma frase que o diz', { skip: process.platform === 'win32' }, t => {
  const { dir, env } = comGitFalso(t, 'if [ "$1" = push ]; then exec sleep 5; fi\necho "senha ${GIT_TERMINAL_PROMPT:-ligado}"');
  assert.deepEqual(gitDeRede(['fetch'], { cwd: dir, env }), { codigo: 0, saida: 'senha 0\n', erro: '' });
  const r = gitDeRede(['push'], { cwd: dir, env, timeoutMs: 300 });
  assert.deepEqual(r, { codigo: 127, saida: '', erro: 'o git não terminou em 0,3 s (servidor lento ou sem resposta)', semResposta: true });
});

test('ramosNoServidor devolve o topo de cada ramo do servidor, sem as tags', () => {
  const s = servidorCom('feature/carrinho');
  try {
    for (const ref of ['refs/heads/develop', 'refs/tags/v1']) assert.equal(git(['--git-dir', s.bare, 'update-ref', ref, s.commit], { cwd: s.dir, env: s.env }).codigo, 0);
    const { ramos } = ramosNoServidor(s.bare, { cwd: s.dir, env: s.env });
    assert.deepEqual([...ramos].sort(), [['develop', s.commit], ['feature/carrinho', s.commit]]);
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true });
  }
});

test('ramoNoServidor acha a linha do erro com o git em português', { skip: process.platform === 'win32' }, t => {
  const { dir, env } = comGitFalso(t, 'echo "Warning: aviso do ssh" >&2\nif [ "$LC_ALL" = C ]; then echo "error: no access" >&2; else echo "erro: sem acesso" >&2; fi\nexit 128');
  assert.deepEqual(ramoNoServidor('origin', 'feature/carrinho', { cwd: dir, env: { ...env, LC_ALL: 'pt_BR.UTF-8' } }), { falha: 'error: no access' });
});

test('apagarRamoNoServidor: apaga no topo dado, diz quando o ramo já não existia e não apaga o que avançou', () => {
  const s = servidorCom('feature/carrinho');
  try {
    const o = { cwd: s.dir, env: { ...s.env, GIT_DIR: s.bare } };
    const outro = git(['commit-tree', `${s.commit}^{tree}`, '-m', 'outro'], o).saida.trim();
    const r = apagarRamoNoServidor(s.bare, 'feature/carrinho', outro, o);
    assert.match(r.falha, /rejected.*feature\/carrinho/);
    assert.deepEqual(apagarRamoNoServidor(s.bare, 'feature/carrinho', s.commit, o), {});
    assert.deepEqual(apagarRamoNoServidor(s.bare, 'feature/carrinho', s.commit, o), { jaApagado: true });
  } finally {
    fs.rmSync(s.dir, { recursive: true, force: true });
  }
});

test('apagarRamoNoServidor: sem resposta no prazo, não consulta o servidor de novo', { skip: process.platform === 'win32' }, t => {
  const { dir, env } = comGitFalso(t, `echo "$1" >> "$PWD/chamadas"\nif [ "$1" = push ]; then exec sleep 5; fi\nexec ${GIT_REAL} "$@"`);
  assert.deepEqual(apagarRamoNoServidor('origin', 'feature/carrinho', 'a'.repeat(40), { cwd: dir, env, timeoutMs: 300 }), { falha: 'o git não terminou em 0,3 s (servidor lento ou sem resposta)' });
  assert.equal(fs.readFileSync(path.join(dir, 'chamadas'), 'utf8'), 'push\n');
});

test('linhaDoErro: a causa, e não o aviso antes dela nem a frase genérica depois', () => {
  const casos = [
    ["Warning: Permanently added 'exemplo.test' to the list of known hosts.\ngit@exemplo.test: Permission denied (publickey).\nfatal: Could not read from remote repository.\n", 'git@exemplo.test: Permission denied (publickey).'],
    ['ssh: Could not resolve hostname exemplo.test\nfatal: Could not read from remote repository.\n', 'ssh: Could not resolve hostname exemplo.test'],
    ['lint: 3 problemas\nerror: failed to push some refs to \'x\'\n', 'lint: 3 problemas'],
    ['To /x.git\n ! [rejected]        a -> a (fetch first)\nerror: failed to push some refs\n', '! [rejected]        a -> a (fetch first)'],
    [' ! [rejected]        a -> a (stale info)\nerror: failed to push some refs\n', '! [rejected]        a -> a (stale info)'],
    ['Para /x.git\nerro: falha ao enviar\n', 'erro: falha ao enviar'],
    ['', 'código 128'],
  ];
  for (const [erro, esperado] of casos) assert.equal(linhaDoErro({ codigo: 128, saida: '', erro }), esperado);
});

test('git com prazo que morre por sinal também não deixa processo', { skip: process.platform === 'win32' }, async t => {
  const { dir, env } = comGitFalso(t, 'sleep 30 >/dev/null 2>&1 &\necho $! > "$PWD/pid"\nkill -9 $$');
  assert.equal(git(['fetch'], { cwd: dir, env, timeoutMs: 5000.5 }).codigo, 127);
  const pid = Number(fs.readFileSync(path.join(dir, 'pid'), 'utf8'));
  t.after(() => { if (existe(pid)) process.kill(pid, 'SIGKILL'); });
  const limite = Date.now() + 3000;
  while (existe(pid) && Date.now() < limite) await new Promise(r => setTimeout(r, 25));
  assert.equal(existe(pid), false);
});
