// O close depois de um handoff: o push -u do handoff deixa o upstream do ramo no topo da passagem, e o ramo
// ganha commits depois. O close apaga o ramo local já integrado mesmo assim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';

const arquivoDaFrente = (p, nome = 'carrinho') => path.join(p.estado, 'loja', 'frentes', `${nome}.json`);
const lerF = (p, nome = 'carrinho') => JSON.parse(fs.readFileSync(arquivoDaFrente(p, nome), 'utf8'));
const temRamo = p => /feature\/carrinho/.test(p.git(['branch', '--list']).saida);
const temRamoNoRemoto = p => p.git(['--git-dir', p.remoto, 'show-ref', '--verify', '--quiet', 'refs/heads/feature/carrinho']).codigo === 0;
const commitar = (p, wt, arquivo, msg) => {
  fs.writeFileSync(path.join(wt, arquivo), arquivo);
  assert.equal(p.git(['add', arquivo], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['commit', '-m', msg], { cwd: wt }).codigo, 0);
};
const mescla = p => assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);

// O ensaio: handoff (push -u do ramo), retomada, mais um commit, merge local na develop e close.
test('depois do handoff, o ramo local integrado sai mesmo com o upstream atrasado', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'plano.md', 'docs: plano');
  assert.equal(p.ah(['handoff']).codigo, 0);
  assert.equal(p.git(['rev-parse', '--abbrev-ref', 'feature/carrinho@{upstream}']).saida.trim(), 'origin/feature/carrinho');
  const ret = p.ah(['open', 'carrinho']);
  assert.equal(ret.codigo, 0, ret.erro);
  commitar(p, wt, 'a.txt', 'feat: a');
  mescla(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.erro, /não apaguei o ramo feature\/carrinho/);
  assert.equal(temRamo(p), false);
  // O ramo remoto (no commit do plano) está só na develop local: fica, com o porquê e o que fazer.
  assert.equal(temRamoNoRemoto(p), true);
  assert.match(r.erro, /Aviso: o ramo remoto feature\/carrinho ficou porque a develop ainda não foi enviada/);
  assert.match(r.erro, /Faça: git push origin develop e depois git push origin --delete feature\/carrinho \(se o git responder que o ramo não existe no servidor, ele já foi apagado lá: git branch -dr origin\/feature\/carrinho\)\n/);
});

test('depois do handoff, com a develop já enviada, o close apaga o ramo local e o remoto', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'plano.md', 'docs: plano');
  assert.equal(p.ah(['handoff']).codigo, 0);
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  commitar(p, wt, 'a.txt', 'feat: a');
  mescla(p);
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.erro, /Aviso/);
  assert.equal(temRamo(p), false);
  assert.equal(temRamoNoRemoto(p), false);
});

test('ramo integrado que o git não apaga (em uso noutro worktree): fica, com o erro do git e o que fazer', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'a.txt', 'feat: a');
  mescla(p);
  const outro = path.join(path.dirname(p.raiz), 'outro-wt');
  assert.equal(p.git(['worktree', 'add', '--force', outro, 'feature/carrinho']).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), true);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho \\(.*${outro}.*\\)\\.\nFaça: resolva o que o git descreve, confira que git log develop\\.\\.feature/carrinho vem vazio e apague: git branch -D feature/carrinho`));
});
