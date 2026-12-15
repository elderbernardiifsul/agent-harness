// O close nunca perde trabalho do worktree da frente: recusa HEAD solto com commits fora dos ramos e operação do
// git em andamento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';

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
