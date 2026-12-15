// As chamadas de rede que o harness faz pelo git não esperam por quem não está lá: nenhuma pede senha no terminal, e
// as de consulta e de fetch têm prazo. O `handoff` empurra commits e roda o pre-push do projeto: fica sem prazo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GIT_REAL, criarProjeto, criarRepo, outraMaquina } from './apoio/repo.mjs';

const semSh = { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false };

// `git` que anota cada chamada de rede: o comando, o pedido de senha e se há prazo (o git com prazo é líder do
// próprio grupo de processos).
function espiao(p) {
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  const arquivo = path.join(dir, 'rede');
  fs.writeFileSync(path.join(dir, 'git'), `#!/bin/sh
case "$1" in ls-remote|push|fetch)
  if [ "$(ps -o pgid= -p $$ | tr -d ' ')" = "$$" ]; then prazo=com-prazo; else prazo=sem-prazo; fi
  echo "$1 senha=\${GIT_TERMINAL_PROMPT:-ligada} $prazo" >> "${arquivo}";;
esac
exec ${GIT_REAL} "$@"
`, { mode: 0o755 });
  return {
    env: { PATH: `${dir}${path.delimiter}${process.env.PATH}`, GIT_TERMINAL_PROMPT: undefined },
    chamadas: () => (fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8').trim().split('\n') : []),
  };
}

// Frente carrinho com um commit no remoto; devolve o worktree.
function comCommitEmpurrado(p, opcoes = []) {
  const r = p.ah(['open', 'carrinho', ...opcoes]);
  assert.equal(r.codigo, 0, r.erro);
  const wt = JSON.parse(fs.readFileSync(path.join(p.estado, 'loja', 'frentes', 'carrinho.json'), 'utf8')).worktree;
  assert.equal(p.git(['commit', '--allow-empty', '-m', 'feat: a'], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['push', '-u', 'origin', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  return wt;
}

test('open, handoff e retomada: sem pedido de senha; o fetch com prazo, o push do handoff sem', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const e = espiao(p);
  const FETCH = 'fetch senha=0 com-prazo';
  // O fetch da base e a procura do ramo no remoto.
  assert.equal(p.ah(['open', 'carrinho'], { env: e.env }).codigo, 0);
  assert.deepEqual(e.chamadas(), [FETCH, FETCH]);
  const h = p.ah(['handoff'], { env: e.env });
  assert.equal(h.codigo, 0, h.erro);
  assert.deepEqual(e.chamadas().slice(2), ['push senha=0 sem-prazo']);
  // Na retomada, o fetch da base e o do ramo da frente.
  const r = p.ah(['open', 'carrinho'], { env: e.env });
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(e.chamadas().slice(3), [FETCH, FETCH]);
});

test('init: a consulta dos ramos protegidos roda sem pedido de senha e com prazo', semSh, t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const e = espiao(p);
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as'], { env: e.env });
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(e.chamadas().length > 0);
  assert.deepEqual([...new Set(e.chamadas())], ['ls-remote senha=0 com-prazo']);
});

test('close: a consulta e o push que apaga o ramo remoto têm prazo', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const wt = comCommitEmpurrado(p);
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  // Um commit a mais, só no ramo remoto e no local: o close consulta o servidor. Depois, um PR o integra.
  const topo = p.git(['rev-parse', 'HEAD'], { cwd: wt }).saida.trim();
  assert.equal(p.git(['reset', '--hard', 'HEAD~1']).codigo, 0);
  p.ghPrs([{ number: 12, headRefName: 'feature/carrinho', headRefOid: topo, baseRefName: 'develop', state: 'MERGED', mergedAt: new Date().toISOString(), mergeCommit: { oid: topo } }]);
  const e = espiao(p);
  const r = p.ah(['close'], { env: e.env });
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(e.chamadas(), ['ls-remote senha=0 com-prazo', 'push senha=0 com-prazo']);
});

test('open com o remoto fora do alcance: segue, e o aviso diz o que fazer', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  fs.renameSync(p.remoto, `${p.remoto}.fora`);
  const r = p.ah(['open', 'carrinho']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, /Aviso: não consegui atualizar origin\/develop; sigo com o que há aqui\. \(fatal: .*\)\nFaça: resolva o que o git descreve \(rede, acesso ao remoto origin, develop ainda não enviada; o ah roda o git sem pedir senha no terminal, e a credencial precisa estar guardada: gh auth setup-git no https, ssh-add no ssh\); sem o remoto, o ah open não vê a frente passada em outra máquina\n/);
});

test('handoff com o push recusado: a recusa traz a linha do erro e diz que a credencial precisa estar guardada', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  // Outra máquina empurrou outro commit no mesmo ramo: os dois divergem.
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  assert.equal(q.git(['commit', '--allow-empty', '-m', 'feat: c']).codigo, 0);
  assert.equal(q.git(['push', 'origin', 'HEAD:refs/heads/feature/carrinho']).codigo, 0);
  const r = p.ah(['handoff']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /O git push do ramo feature\/carrinho para origin falhou: ! \[rejected\] .*feature\/carrinho/);
  assert.match(r.erro, /ramo divergente no remoto; o ah roda o git sem pedir senha no terminal, e a credencial precisa estar guardada: gh auth setup-git no https, ssh-add no ssh\) e rode ah handoff de novo; nada mudou/);
});

// `git` em que o fetch nunca termina; com `mudo`, a consulta também não.
function semFetch(p, { mudo = false } = {}) {
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  const arquivo = path.join(dir, 'rede');
  fs.writeFileSync(path.join(dir, 'git'), `#!/bin/sh
case "$1" in fetch|ls-remote) echo "$1" >> "${arquivo}";; esac
if [ "$1" = fetch ]; then exec sleep 30; fi
if [ "$1" = ls-remote ] && [ ${mudo ? 1 : 0} = 1 ]; then echo "fatal: sem resposta" >&2; exit 128; fi
exec ${GIT_REAL} "$@"
`, { mode: 0o755 });
  return { env: { PATH: `${dir}${path.delimiter}${process.env.PATH}`, AH_OPEN_PRAZO_DO_FETCH_MS: '400' }, chamadas: () => fs.readFileSync(arquivo, 'utf8') };
}
const PASSOU_DO_PRAZO = /não consegui atualizar origin\/develop; sigo com o que há aqui\. \(o git não terminou em 0,4 s \(servidor lento ou sem resposta\)\)\nFaça: rode git fetch origin à mão, que não tem prazo/;

test('open com o fetch que passa do prazo e sem o ramo no servidor: abre, com um fetch só', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const e = semFetch(p);
  const r = p.ah(['open', 'carrinho'], { env: e.env });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, PASSOU_DO_PRAZO);
  assert.equal(e.chamadas(), 'fetch\nls-remote\n');
});

test('open com o fetch que passa do prazo e a consulta sem resposta: abre com o que há aqui', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const e = semFetch(p, { mudo: true });
  const r = p.ah(['open', 'carrinho'], { env: e.env });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, PASSOU_DO_PRAZO);
  assert.equal(e.chamadas(), 'fetch\nls-remote\n');
});

test('open com o fetch que passa do prazo e a frente passada em outra máquina: recusa, e não abre outra com o mesmo nome', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  comCommitEmpurrado(p, ['--tickets', '1']);
  assert.equal(p.ah(['handoff']).codigo, 0);
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  assert.equal(q.git(['update-ref', '-d', 'refs/remotes/origin/feature/carrinho']).codigo, 0);
  const r = q.ah(['open', 'carrinho'], { env: semFetch(q).env });
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Não abri carrinho: o ramo feature\/carrinho existe em origin, e o git fetch passou do prazo antes de trazê-lo\.\nFaça: rode git fetch origin à mão, que não tem prazo, e depois ah open carrinho de novo; nada mudou/);
  assert.equal(q.git(['branch', '--list', 'feature/carrinho']).saida, '');
  assert.equal(q.git(['fetch', 'origin']).codigo, 0);
  const s = q.ah(['open', 'carrinho']);
  assert.equal(s.codigo, 0, s.erro);
  assert.match(s.saida, /carrinho retomada\./);
});

test('retomada nesta máquina com o fetch que passa do prazo: segue se a referência daqui é a do servidor, recusa se ele avançou', semSh, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const wt = comCommitEmpurrado(p);
  assert.equal(p.ah(['handoff']).codigo, 0);
  const servidor = (...args) => p.git(['--git-dir', p.remoto, ...args]).saida.trim();
  const antes = servidor('rev-parse', 'refs/heads/feature/carrinho');
  servidor('update-ref', 'refs/heads/feature/carrinho', servidor('commit-tree', `${antes}^{tree}`, '-p', antes, '-m', 'feat: c'));
  const r = p.ah(['open', 'carrinho'], { env: semFetch(p).env });
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Não abri carrinho: o ramo feature\/carrinho existe em origin/);
  servidor('update-ref', 'refs/heads/feature/carrinho', antes);
  const e = semFetch(p);
  const s = p.ah(['open', 'carrinho'], { env: e.env });
  assert.equal(s.codigo, 0, s.erro);
  assert.match(s.saida, /carrinho retomada\./);
  assert.equal(e.chamadas(), 'fetch\nls-remote\n');
  assert.ok(fs.existsSync(wt));
});
