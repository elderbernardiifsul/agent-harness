// O close nunca perde trabalho do worktree da frente: recusa HEAD solto com commits fora dos ramos e operação do
// git em andamento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GIT_REAL, criarProjeto } from './apoio/repo.mjs';
import { gravarFechamento } from '../nucleo/lib/fechamento.mjs';

const arquivoDaFrente = (p, nome = 'carrinho') => path.join(p.estado, 'loja', 'frentes', `${nome}.json`);
const lerF = (p, nome = 'carrinho') => JSON.parse(fs.readFileSync(arquivoDaFrente(p, nome), 'utf8'));
const temRamo = p => /feature\/carrinho/.test(p.git(['branch', '--list']).saida);
const commitar = (p, wt, arquivo, msg) => {
  fs.writeFileSync(path.join(wt, arquivo), arquivo);
  assert.equal(p.git(['add', arquivo], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['commit', '-m', msg], { cwd: wt }).codigo, 0);
};
const mescla = p => assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);

// Frente carrinho com um commit, já integrada na develop local.
function comFrenteIntegrada() {
  const p = criarProjeto();
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'a.txt', 'feat: a');
  mescla(p);
  return { p, wt };
}

test('HEAD solto com commit novo no worktree: recusa, sem remover o worktree', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.equal(p.git(['switch', '--detach'], { cwd: wt }).codigo, 0);
  commitar(p, wt, 'b.txt', 'feat: b solto');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Fechar a frente as-1 carrinho perderia trabalho\./);
  assert.match(r.erro, /commits do HEAD do worktree \(HEAD solto\) que não estão em nenhum ramo local nem no remoto \(1\)/);
  assert.match(r.erro, /feat: b solto/);
  assert.match(r.erro, new RegExp(`git -C ${wt} branch <nome-novo>`));
  assert.match(r.erro, new RegExp(`git -C ${wt} switch feature/carrinho`));
  assert.ok(fs.existsSync(wt));
  assert.ok(fs.existsSync(arquivoDaFrente(p)));
});

test('HEAD solto com o commit guardado num ramo: o close segue', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.equal(p.git(['switch', '--detach'], { cwd: wt }).codigo, 0);
  commitar(p, wt, 'b.txt', 'feat: b solto');
  assert.equal(p.git(['branch', 'guarda-b'], { cwd: wt }).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
  assert.match(p.git(['log', '-1', '--format=%s', 'guarda-b']).saida, /feat: b solto/);
});

test('HEAD solto sem commit novo: o close segue, porque nada se perde', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.equal(p.git(['switch', '--detach'], { cwd: wt }).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
  assert.equal(temRamo(p), false);
});

test('rebase parado com commit emendado: recusa pela operação em andamento', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.notEqual(p.git(['rebase', '--exec', 'false', 'HEAD~1'], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['commit', '--amend', '-m', 'feat: a emendado'], { cwd: wt }).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Fechar a frente as-1 carrinho perderia trabalho\./);
  assert.match(r.erro, new RegExp(`um rebase em andamento no worktree; saída: termine ou aborte a operação no worktree ${wt} \\(git rebase --continue \\(ou git rebase --abort\\)\\) e repita ah close`));
  assert.ok(fs.existsSync(wt));
});

test('bisect em andamento no worktree: recusa pela operação', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.equal(p.git(['bisect', 'start'], { cwd: wt }).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /um bisect em andamento no worktree; saída: termine ou aborte a operação no worktree .* \(git bisect reset\)/);
  assert.ok(fs.existsSync(wt));
});

// ---- HEAD solto num commit que só uma referência do remoto guarda: ela pode ser antiga, e o servidor responde
const REF_FRETE = 'refs/remotes/origin/feature/frete';
const noServidor = (p, ...args) => {
  const r = p.git(['--git-dir', p.remoto, ...args]);
  assert.equal(r.codigo, 0, r.erro);
  return r.saida.trim();
};
// Frente integrada, com o worktree em HEAD solto num commit que está no ramo remoto feature/frete e em nenhum local.
function comHeadNoRemoto(t) {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  assert.equal(p.git(['switch', '--detach'], { cwd: wt }).codigo, 0);
  commitar(p, wt, 'b.txt', 'feat: b do frete');
  assert.equal(p.git(['push', 'origin', 'HEAD:refs/heads/feature/frete'], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['show-ref', '--verify', '--quiet', REF_FRETE]).codigo, 0);
  return { p, wt };
}
const nadaSaiu = (p, wt) => {
  assert.ok(fs.existsSync(wt));
  assert.equal(temRamo(p), true);
  assert.equal(lerF(p).fechando, undefined);
};

test('HEAD solto com o commit num ramo que o servidor tem: o close segue', t => {
  const { p, wt } = comHeadNoRemoto(t);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
});

test('HEAD solto com o commit só numa referência antiga (ramo apagado no servidor): recusa, e com o ramo guardado o close passa', t => {
  const { p, wt } = comHeadNoRemoto(t);
  noServidor(p, 'update-ref', '-d', 'refs/heads/feature/frete');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Fechar a frente as-1 carrinho perderia trabalho\./);
  assert.match(r.erro, /commits do HEAD do worktree \(HEAD solto\) que não estão em nenhum ramo local, e o servidor não confirma o ramo do origin que os guarda \(1\)/);
  assert.match(r.erro, /feat: b do frete/);
  assert.match(r.erro, new RegExp(`guarde-os num ramo \\(git -C ${wt} branch <nome-novo>\\) e repita ah close`));
  nadaSaiu(p, wt);
  assert.equal(p.git(['branch', 'guarda-b'], { cwd: wt }).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
});

test('HEAD solto com o commit num ramo que avançou no servidor: recusa, e depois do fetch o close passa', t => {
  const { p, wt } = comHeadNoRemoto(t);
  const antes = noServidor(p, 'rev-parse', 'refs/heads/feature/frete');
  const depois = noServidor(p, 'commit-tree', `${antes}^{tree}`, '-p', antes, '-m', 'feat: c do frete');
  noServidor(p, 'update-ref', 'refs/heads/feature/frete', depois);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /^Recusado: Não fechei carrinho: os commits do HEAD do worktree \(HEAD solto\) não estão em nenhum ramo local, e os ramos do origin que os guardam mudaram no servidor depois do último fetch\.\nFaça: atualize as referências \(git fetch origin\) e repita ah close carrinho, ou guarde-os num ramo/m);
  nadaSaiu(p, wt);
  assert.equal(p.git(['fetch', 'origin']).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
});

test('HEAD solto com o commit só numa referência do remoto e o servidor fora do alcance: recusa, e nada sai', t => {
  const { p, wt } = comHeadNoRemoto(t);
  fs.renameSync(p.remoto, `${p.remoto}.fora`);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /Não fechei carrinho: há commits do HEAD do worktree que não estão em nenhum ramo local, e não consegui conferir no servidor se os ramos do origin, que os guardariam, ainda existem \(fatal: /);
  assert.match(r.erro, new RegExp(`ou guarde-os num ramo \\(git -C ${wt} branch <nome-novo>\\)`));
  nadaSaiu(p, wt);
  fs.renameSync(`${p.remoto}.fora`, p.remoto);
});

test('o HEAD do worktree vai para um commit de referência antiga entre a consulta e a última fase: recusa', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  const wt = lerF(p).worktree;
  // O commit do frete fica só na referência antiga; o da frente, só no ramo dela no servidor (o close consulta).
  assert.equal(p.git(['switch', '--detach'], { cwd: wt }).codigo, 0);
  commitar(p, wt, 'b.txt', 'feat: b do frete');
  assert.equal(p.git(['push', 'origin', 'HEAD:refs/heads/feature/frete'], { cwd: wt }).codigo, 0);
  noServidor(p, 'update-ref', '-d', 'refs/heads/feature/frete');
  assert.equal(p.git(['switch', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  commitar(p, wt, 'a.txt', 'feat: a');
  assert.equal(p.git(['push', '-u', 'origin', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  fs.writeFileSync(path.join(dir, 'git'),
    `#!/bin/sh\nif [ "$1" = ls-remote ]; then ${GIT_REAL} "$@"; c=$?; ${GIT_REAL} -C "${wt}" switch -q --detach origin/feature/frete >/dev/null 2>&1; exit $c; fi\nexec ${GIT_REAL} "$@"\n`, { mode: 0o755 });
  const r = p.ah(['close'], { env: { PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /commits do HEAD do worktree \(HEAD solto\) que não estão em nenhum ramo local nem no remoto \(1\)/);
  nadaSaiu(p, wt);
});

test('HEAD solto na origin/develop, que avançou no servidor: o close segue, sem consulta', t => {
  const { p, wt } = comFrenteIntegrada();
  t.after(() => p.limpar());
  // Um commit de outra pessoa, que só a origin/develop tem nesta máquina; depois, o servidor avança de novo.
  const daBase = p.git(['commit-tree', 'develop^{tree}', '-p', 'develop', '-m', 'feat: da Carla']).saida.trim();
  assert.equal(p.git(['push', 'origin', `${daBase}:refs/heads/develop`]).codigo, 0);
  assert.equal(p.git(['switch', '--detach', 'origin/develop'], { cwd: wt }).codigo, 0);
  noServidor(p, 'update-ref', 'refs/heads/develop', noServidor(p, 'commit-tree', `${daBase}^{tree}`, '-p', daBase, '-m', 'feat: outro'));
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
});

test('HEAD solto com o commit só no servidor, com o remoto de outro nome: confere no remoto da configuração', t => {
  const { p, wt } = comHeadNoRemoto(t);
  assert.equal(p.git(['remote', 'rename', 'origin', 'servidor']).codigo, 0);
  const arq = path.join(p.raiz, '.harness', 'config.json');
  const cfg = JSON.parse(fs.readFileSync(arq, 'utf8'));
  fs.writeFileSync(arq, JSON.stringify({ ...cfg, git: { ...cfg.git, remoto: 'servidor' } }, null, 2));
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
});

test('HEAD solto sem confirmação do servidor, depois do comentário de fechamento: as recusas dizem que ele já saiu', t => {
  const { p, wt } = comHeadNoRemoto(t);
  const arq = arquivoDaFrente(p);
  const f = { ...lerF(p), tickets: [1] };
  fs.writeFileSync(arq, JSON.stringify(f));
  gravarFechamento(path.join(p.estado, 'loja'), f, 'comentado');
  const JA = /\(os tickets já receberam o comentário de fechamento, e o próximo ah close não comenta de novo\)/;
  const topo = noServidor(p, 'rev-parse', 'refs/heads/feature/frete');
  const mudou = noServidor(p, 'commit-tree', `${topo}^{tree}`, '-p', topo, '-m', 'feat: c');
  for (const preparar of [
    () => noServidor(p, 'update-ref', 'refs/heads/feature/frete', mudou),
    () => noServidor(p, 'update-ref', '-d', 'refs/heads/feature/frete'),
    () => fs.renameSync(p.remoto, `${p.remoto}.fora`),
  ]) {
    preparar();
    const r = p.ah(['close']);
    assert.equal(r.codigo, 1, r.saida);
    assert.match(r.erro, JA);
    nadaSaiu(p, wt);
  }
});
