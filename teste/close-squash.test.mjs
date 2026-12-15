// O close de uma frente integrada por squash num PR do GitHub: os commits do ramo não estão na base (o squash criou
// um commit novo) nem no remoto (o ramo remoto pode ter sido apagado). O close confere o PR integrado no GitHub, fora
// da trava do estado, e só fecha se o topo do ramo local é o topo do PR.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';

const HISTORICO = 'docs/agents/historico-das-frentes.md';
const arquivoDaFrente = (p, nome = 'carrinho') => path.join(p.estado, 'loja', 'frentes', `${nome}.json`);
const lerF = (p, nome = 'carrinho') => JSON.parse(fs.readFileSync(arquivoDaFrente(p, nome), 'utf8'));
const comentarios = p => p.ghChamadas().filter(c => c.argv[0] === 'issue' && c.argv[1] === 'comment');
const consultasDePr = p => p.ghChamadas().filter(c => c.argv[0] === 'pr' && c.argv[1] === 'list');
const temRamoNoRemoto = (p, ramo) => p.git(['--git-dir', p.remoto, 'show-ref', '--verify', '--quiet', `refs/heads/${ramo}`]).codigo === 0;
const topoDe = (p, ref) => p.git(['rev-parse', ref]).saida.trim();

// Frente carrinho (ticket #1) com um commit, empurrada para o remoto.
function comFrente() {
  const p = criarProjeto();
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  const wt = lerF(p).worktree;
  fs.writeFileSync(path.join(wt, 'a.txt'), 'a');
  p.git(['add', 'a.txt'], { cwd: wt });
  p.git(['commit', '-m', 'feat: a'], { cwd: wt });
  assert.equal(p.git(['push', '-u', 'origin', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  return { p, wt };
}

// O squash do GitHub: um commit novo na develop com o conteúdo do ramo, enviado ao remoto. Com `local: false`, a
// develop local volta para antes dele (o desenvolvedor ainda não trouxe o squash).
function squash(p, { local = true } = {}) {
  assert.equal(p.git(['merge', '--squash', 'feature/carrinho']).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'feat: a (#12)']).codigo, 0);
  const commit = topoDe(p, 'HEAD');
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  if (!local) assert.equal(p.git(['reset', '--hard', 'HEAD~1']).codigo, 0);
  return commit;
}

// O PR #12 integrado, como o gh pr list o devolve.
const pr = (p, { topo, base = 'develop', commit = null } = {}) => p.ghPrs([{
  number: 12, headRefName: 'feature/carrinho', headRefOid: topo, baseRefName: base, state: 'MERGED', mergeCommit: commit ? { oid: commit } : null,
}]);

// O GitHub apaga o ramo remoto depois do merge; o fetch com --prune tira a referência local dele.
const apagarRamoRemoto = p => {
  assert.equal(p.git(['--git-dir', p.remoto, 'update-ref', '-d', 'refs/heads/feature/carrinho']).codigo, 0);
  assert.equal(p.git(['fetch', '--prune', 'origin']).codigo, 0);
};

test('squash com o ramo remoto apagado e PR integrado de mesmo topo: o close fecha e cita o PR', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p, { local: false });
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  apagarRamoRemoto(p);
  const r = p.ah(['close', '--resumo', 'soma do carrinho']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
  assert.doesNotMatch(p.git(['branch', '--list']).saida, /feature\/carrinho/);
  assert.ok(!fs.existsSync(arquivoDaFrente(p)));
  assert.match(fs.readFileSync(path.join(p.raiz, HISTORICO), 'utf8'), /· as-1 · carrinho · .* · soma do carrinho$/m);
  assert.match(r.saida, /Frente as-1 carrinho fechada\.\nO PR #12 levou o ramo feature\/carrinho para a develop por squash\.\n/);
  assert.match(r.saida, /A develop local ainda não tem o commit do squash; antes do push, traga-o: git pull origin develop\n/);
  assert.equal(comentarios(p).length, 2);
  const [consulta] = consultasDePr(p);
  assert.deepEqual(consulta.argv.slice(0, 6), ['pr', 'list', '--head', 'feature/carrinho', '--state', 'merged']);
});

test('squash já trazido para a develop local: a saída não pede o pull', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /O PR #12 levou o ramo feature\/carrinho para a develop por squash\./);
  assert.doesNotMatch(r.saida, /git pull/);
});

test('squash com um commit local que o PR não levou: recusa e aponta o cherry-pick, sem mandar o merge como única saída', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  fs.writeFileSync(path.join(wt, 'b.txt'), 'b');
  p.git(['add', 'b.txt'], { cwd: wt });
  p.git(['commit', '-m', 'feat: b'], { cwd: wt });
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, new RegExp(`o PR #12, integrado na develop, não levou os commits depois de ${doPr.slice(0, 7)}`));
  assert.match(r.erro, new RegExp(`aplique-os na develop \\(git cherry-pick ${doPr}\\.\\.feature/carrinho\\) ou envie-os num PR novo`));
  assert.doesNotMatch(r.erro, /git merge --no-ff/);
  assert.doesNotMatch(r.erro, /saída: git merge --no-ff/);
  assert.match(r.erro, /feat: b/);
  assert.ok(fs.existsSync(wt));
  assert.equal(lerF(p).fechando, undefined);
  assert.equal(comentarios(p).length, 1);
});

test('PR integrado em outro ramo de base: recusa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), base: 'main' });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /nenhum PR integrado na develop termina no topo do ramo/);
  assert.ok(fs.existsSync(wt));
  assert.equal(comentarios(p).length, 1);
});

test('gh sem rede na conferência do squash: recusa com o que fazer, e nada muda no estado', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'error connecting to api.github.com\n' }]);
  const antes = fs.readFileSync(arquivoDaFrente(p), 'utf8');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /não consegui conferir no GitHub se um PR integrado por squash os levou \(error connecting to api\.github\.com\)/);
  assert.match(r.erro, /com rede, repita ah close/);
  assert.equal(fs.readFileSync(arquivoDaFrente(p), 'utf8'), antes);
  assert.ok(fs.existsSync(wt));
  assert.match(p.git(['branch', '--list']).saida, /feature\/carrinho/);
  assert.equal(comentarios(p).length, 1);
});

test('outro problema além dos commits: recusa antes, sem consultar o GitHub', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  fs.writeFileSync(path.join(wt, 'solto.txt'), 'x');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /solto\.txt/);
  assert.match(r.erro, /se a frente entrou por squash num PR, o ah close o confere no GitHub quando só restar este item/);
  assert.equal(consultasDePr(p).length, 0);
});

test('squash com o ramo remoto presente e de mesmo topo: o close fecha e apaga o ramo remoto', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), false);
  assert.doesNotMatch(r.erro, /ramo remoto/);
  assert.match(r.saida, /O PR #12 levou o ramo feature\/carrinho para a develop por squash\./);
  assert.doesNotMatch(p.git(['branch', '--list']).saida, /feature\/carrinho/);
});

test('ramo remoto presente sem como conferir o PR: fica, com aviso que não fala de base não enviada', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'sem rede\n' }]);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), true);
  assert.match(r.erro, /Aviso: não apaguei o ramo remoto feature\/carrinho: o topo dele não está na develop, e não consegui conferir no GitHub se um PR o integrou por squash \(sem rede\)/);
  assert.match(r.erro, /Faça: se o PR dele foi integrado, apague: git push origin --delete feature\/carrinho/);
  assert.doesNotMatch(r.erro, /ainda não foi enviada/);
});

test('o topo do ramo muda entre a conferência do PR e a última fase: recusa', async t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const pausa = path.join(path.dirname(p.raiz), 'pausa-squash');
  const c = p.ahAoFundo(['close'], { env: { GH_FALSO_PAUSA_COMENTARIO: pausa, GH_FALSO_PAUSA_TEXTO: 'ah:fechamento' } });
  const ate = Date.now() + 15000;
  while (!fs.existsSync(`${pausa}.chegou`)) {
    if (Date.now() > ate) throw new Error('o close não chegou ao comentário');
    await new Promise(r => setTimeout(r, 25));
  }
  fs.writeFileSync(path.join(wt, 'b.txt'), 'b');
  p.git(['add', 'b.txt'], { cwd: wt });
  p.git(['commit', '-m', 'feat: b'], { cwd: wt });
  fs.writeFileSync(`${pausa}.solta`, '');
  const r = await c.fim;
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /perderia trabalho/);
  assert.match(r.erro, /feat: b/);
  assert.ok(fs.existsSync(wt));
});

test('o merge com commit de merge não consulta PR no GitHub', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(consultasDePr(p).length, 0);
  assert.doesNotMatch(r.saida, /squash/);
});
