// O close de uma frente integrada por um PR do GitHub (squash, em geral): os commits do ramo não estão na base (o
// squash criou um commit novo) nem no remoto (o ramo remoto pode ter sido apagado). O close confere o PR integrado no
// GitHub, fora da trava do estado, e só fecha se o topo do ramo local é o topo do PR.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { gravarFechamento } from '../nucleo/lib/fechamento.mjs';

const HISTORICO = 'docs/agents/historico-das-frentes.md';
const dirDe = p => path.join(p.estado, 'loja');
const arquivoDaFrente = (p, nome = 'carrinho') => path.join(dirDe(p), 'frentes', `${nome}.json`);
const lerF = (p, nome = 'carrinho') => JSON.parse(fs.readFileSync(arquivoDaFrente(p, nome), 'utf8'));
const comentarios = p => p.ghChamadas().filter(c => c.argv[0] === 'issue' && c.argv[1] === 'comment');
const consultasDePr = p => p.ghChamadas().filter(c => c.argv[0] === 'pr' && c.argv[1] === 'list');
const temRamoNoRemoto = (p, ramo) => p.git(['--git-dir', p.remoto, 'show-ref', '--verify', '--quiet', `refs/heads/${ramo}`]).codigo === 0;
const topoDe = (p, ref) => p.git(['rev-parse', ref]).saida.trim();
const temRamo = p => /feature\/carrinho/.test(p.git(['branch', '--list']).saida);
const commitar = (p, wt, arquivo, msg) => {
  fs.writeFileSync(path.join(wt, arquivo), arquivo);
  p.git(['add', arquivo], { cwd: wt });
  assert.equal(p.git(['commit', '-m', msg], { cwd: wt }).codigo, 0);
  return topoDe(p, 'feature/carrinho');
};

// Frente carrinho (ticket #1) com um commit, empurrada para o remoto.
function comFrente() {
  const p = criarProjeto();
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'a.txt', 'feat: a');
  assert.equal(p.git(['push', '-u', 'origin', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  return { p, wt };
}

// O squash do GitHub: um commit novo na develop com o conteúdo de `ref`, enviado ao remoto. Com `local: false`, a
// develop local volta para antes dele (o desenvolvedor ainda não trouxe o squash).
function squash(p, { local = true, ref = 'feature/carrinho' } = {}) {
  assert.equal(p.git(['merge', '--squash', ref]).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'feat: a (#12)']).codigo, 0);
  const commit = topoDe(p, 'HEAD');
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  if (!local) assert.equal(p.git(['reset', '--hard', 'HEAD~1']).codigo, 0);
  return commit;
}

// O PR #12 integrado, como o gh pr list o devolve.
// Por padrão integrado agora, depois da abertura da frente.
const pr = (p, { topo, base = 'develop', commit = null, em = new Date().toISOString() } = {}) => p.ghPrs([{
  number: 12, headRefName: 'feature/carrinho', headRefOid: topo, baseRefName: base, state: 'MERGED', mergedAt: em,
  mergeCommit: commit ? { oid: commit } : null,
}]);
const UM_MINUTO_ATRAS = () => new Date(Date.now() - 60000).toISOString();

// O GitHub apaga o ramo remoto depois do merge; o fetch com --prune tira a referência local dele.
const apagarRamoRemoto = p => {
  assert.equal(p.git(['--git-dir', p.remoto, 'update-ref', '-d', 'refs/heads/feature/carrinho']).codigo, 0);
  assert.equal(p.git(['fetch', '--prune', 'origin']).codigo, 0);
};

test('PR integrado com o ramo remoto apagado e de mesmo topo: o close fecha e cita o PR', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p, { local: false });
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  apagarRamoRemoto(p);
  const r = p.ah(['close', '--resumo', 'soma do carrinho']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!fs.existsSync(wt));
  assert.equal(temRamo(p), false);
  assert.equal(p.git(['config', '--get-regexp', '^branch\\.feature/carrinho\\.']).saida, '');
  assert.ok(!fs.existsSync(arquivoDaFrente(p)));
  assert.match(fs.readFileSync(path.join(p.raiz, HISTORICO), 'utf8'), /· as-1 · carrinho · .* · soma do carrinho$/m);
  assert.match(r.saida, /Frente as-1 carrinho fechada\.\nO PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
  assert.match(r.saida, /A develop local ainda não tem o commit do PR; antes do push, traga-o: git pull origin develop\n/);
  assert.equal(comentarios(p).length, 2);
  const [consulta] = consultasDePr(p);
  assert.deepEqual(consulta.argv, ['pr', 'list', '--repo', 'exemplo/loja', '--head', 'feature/carrinho', '--base', 'develop', '--state', 'merged',
    '--limit', '200', '--json', 'number,headRefOid,baseRefName,mergedAt,mergeCommit']);
});

test('a consulta do PR roda fora da trava do estado', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const trava = path.join(dirDe(p), 'travas', 'frentes', 'dono.json');
  const r = p.ah(['close'], { env: { GH_FALSO_ESPIA: trava } });
  assert.equal(r.codigo, 0, r.erro);
  const [consulta] = consultasDePr(p);
  assert.equal(consulta.espia, null);
});

test('PR já trazido para a develop local: a saída não pede o pull', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\./);
  assert.doesNotMatch(r.saida, /git pull/);
});

test('commit local que o PR não levou: recusa, lista só ele e manda reaplicá-lo; depois disso o close passa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  commitar(p, wt, 'b.txt', 'feat: b');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /commits do ramo feature\/carrinho que o PR #12, integrado na develop, não levou \(1\)/);
  assert.match(r.erro, new RegExp(`git pull origin develop\\) e reaplique no ramo só esses commits \\(git -C ${wt} rebase --onto develop ${doPr}\\)`));
  assert.match(r.erro, /feat: b/);
  assert.doesNotMatch(r.erro, /feat: a/);
  assert.doesNotMatch(r.erro, /git merge --no-ff|git push -u|cherry-pick/);
  assert.ok(fs.existsSync(wt));
  assert.equal(lerF(p).fechando, undefined);
  assert.equal(comentarios(p).length, 1);

  // Os passos da recusa, e a integração do trabalho novo.
  assert.equal(p.git(['pull', 'origin', 'develop']).codigo, 0);
  assert.equal(p.git(['rebase', '--onto', 'develop', doPr], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
  assert.ok(fs.existsSync(path.join(p.raiz, 'b.txt')));
});

test('commit que o PR não levou, com o ramo remoto ainda no topo do PR: o PR novo vai com --force-with-lease', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  commitar(p, wt, 'b.txt', 'feat: b');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /depois integre o ramo \(PR novo, enviado com git push --force-with-lease origin feature\/carrinho, ou merge\) e repita ah close/);

  assert.equal(p.git(['pull', 'origin', 'develop']).codigo, 0);
  assert.equal(p.git(['rebase', '--onto', 'develop', doPr], { cwd: wt }).codigo, 0);
  const envio = p.git(['push', '--force-with-lease', 'origin', 'feature/carrinho'], { cwd: wt });
  assert.equal(envio.codigo, 0, envio.erro);
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
});

test('commit que o PR não levou, com o ramo remoto à frente do local: manda trazer os commits dele, sem --force', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  const t2 = p.git(['rev-parse', `${doPr}^{tree}`]).saida.trim();
  const remotoNovo = p.git(['commit-tree', t2, '-p', doPr, '-m', 'feat: só no remoto']).saida.trim();
  assert.equal(p.git(['push', 'origin', `${remotoNovo}:refs/heads/feature/carrinho`]).codigo, 0);
  assert.equal(p.git(['fetch', 'origin']).codigo, 0);
  commitar(p, wt, 'b.txt', 'feat: b');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /o ramo remoto feature\/carrinho tem commits que o local não tem \(git log feature\/carrinho\.\.origin\/feature\/carrinho\); traga-os antes de enviar, sem --force/);
  assert.doesNotMatch(r.erro, /--force-with-lease/);
});

test('commit que o PR não levou, sem o worktree da frente: o rebase vai num worktree recriado', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  commitar(p, wt, 'b.txt', 'feat: b');
  assert.equal(p.git(['worktree', 'remove', wt]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, new RegExp(`\\(git worktree add ${wt} feature/carrinho e git -C ${wt} rebase --onto develop ${doPr}\\)`));
});

test('PR que recebeu commit no GitHub antes do squash: recusa e manda trazer o topo dele; depois disso o close passa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const local = topoDe(p, 'feature/carrinho');
  const doPr = commitar(p, wt, 'c.txt', 'feat: c pelo GitHub');
  assert.equal(p.git(['push', 'origin', `${doPr}:refs/pull/12/head`]).codigo, 0);
  assert.equal(p.git(['reset', '--hard', local], { cwd: wt }).codigo, 0);
  squash(p, { ref: doPr });
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, new RegExp(`o PR #12, integrado na develop, termina em ${doPr.slice(0, 7)}, que não está no ramo`));
  assert.match(r.erro, new RegExp(`git -C ${wt} fetch origin pull/12/head e git -C ${wt} merge --ff-only FETCH_HEAD`));
  assert.doesNotMatch(r.erro, /git merge --no-ff|git push -u/);

  assert.equal(p.git(['fetch', 'origin', 'pull/12/head'], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['merge', '--ff-only', 'FETCH_HEAD'], { cwd: wt }).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
  assert.match(s.saida, /O PR #12 integrou/);
});

test('PR integrado em outro ramo de base: recusa, e só então sugere o merge ou o push', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), base: 'main' });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature\/carrinho na develop, ou git push -u origin feature\/carrinho/);
  assert.ok(fs.existsSync(wt));
  assert.equal(comentarios(p).length, 1);
});

test('gh falhando na conferência do PR: recusa com o que fazer, e nada muda no estado', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'error connecting to api.github.com\n' }]);
  const antes = fs.readFileSync(arquivoDaFrente(p), 'utf8');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /não consegui conferir no GitHub se um PR integrado os levou \(error connecting to api\.github\.com\); saída: resolva o que o gh descreve \(rede, gh auth login\) e repita ah close/);
  assert.equal(fs.readFileSync(arquivoDaFrente(p), 'utf8'), antes);
  assert.ok(fs.existsSync(wt));
  assert.equal(temRamo(p), true);
  assert.equal(comentarios(p).length, 1);
});

test('resposta inesperada do gh conta como falha da conferência', t => {
  const sha = 'a'.repeat(40);
  for (const saida of ['{"ok":true}\n', '[{"number":12,"headRefOid":"abc","baseRefName":"develop","mergedAt":"2026-01-01T00:00:00Z"}]\n', 'não é json\n',
    `[{"number":12,"headRefOid":"${sha}","baseRefName":"develop","mergedAt":"ontem"}]\n`]) {
    const { p, wt } = comFrente();
    t.after(() => p.limpar());
    squash(p);
    apagarRamoRemoto(p);
    p.ghResponder([{ prefixo: ['pr', 'list'], saida }]);
    const r = p.ah(['close']);
    assert.equal(r.codigo, 1, r.saida);
    assert.match(r.erro, /não consegui conferir no GitHub se um PR integrado os levou \(o gh pr list devolveu uma resposta inesperada\)/);
    assert.ok(fs.existsSync(wt));
  }
});

test('recusa na conferência do PR depois de um close que já comentou: diz que os tickets já têm o comentário', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  apagarRamoRemoto(p);
  gravarFechamento(dirDe(p), lerF(p), 'comentado');
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'sem rede\n' }]);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /os tickets já receberam o comentário de fechamento, e o próximo ah close não comenta de novo/);
});

test('recusa na conferência do PR depois de um close que parou no meio do comentário: diz que ele começou', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  apagarRamoRemoto(p);
  gravarFechamento(dirDe(p), lerF(p), 'comentando');
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'sem rede\n' }]);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /um ah close anterior começou o comentário de fechamento nos tickets, e o próximo ah close só comenta nos que faltam/);
  assert.doesNotMatch(r.erro, /já receberam/);
});

// ---- PR de uma frente anterior com o mesmo nome de ramo: não vale para esta.

// Frente carrinho antiga, integrada por merge e fechada; depois, a frente nova carrinho com um commit, nunca integrada.
function frenteNovaDepoisDeOutra() {
  const p = criarProjeto();
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  const antiga = commitar(p, lerF(p).worktree, 'velho.txt', 'feat: velho');
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  assert.equal(p.ah(['close']).codigo, 0);
  const em = UM_MINUTO_ATRAS();
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '2']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'novo.txt', 'feat: novo');
  return { p, wt, antiga, em };
}

test('PR antigo do mesmo ramo, integrado por merge antes da abertura: a frente nova recusa como não integrada', t => {
  const { p, antiga, em } = frenteNovaDepoisDeOutra();
  t.after(() => p.limpar());
  pr(p, { topo: antiga, em });
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature\/carrinho na develop/);
  assert.doesNotMatch(r.erro, /rebase --onto|PR #12/);
  assert.doesNotMatch(r.erro, /feat: velho/);
});

test('PR antigo do mesmo ramo, integrado por squash antes da abertura: a frente nova recusa como não integrada', t => {
  const { p, em } = frenteNovaDepoisDeOutra();
  t.after(() => p.limpar());
  pr(p, { topo: '1'.repeat(40), em });
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada/);
  assert.doesNotMatch(r.erro, /merge --ff-only|PR #12/);
});

test('PR de mesmo topo integrado antes da abertura da frente serve de prova: a data não conta para fechar', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), em: '2020-01-01T00:00:00Z' });
  apagarRamoRemoto(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /O PR #12 integrou/);
  assert.ok(!fs.existsSync(wt));
});

test('abertura registrada depois do merge (frente reconstruída, relógio adiantado), com topo igual: fecha, e o ramo remoto sai', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  const f = lerF(p);
  fs.writeFileSync(arquivoDaFrente(p), JSON.stringify({ ...f, abertaEm: '2030-01-01T00:00:00-03:00' }, null, 2));
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), false);
  assert.equal(temRamo(p), false);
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
  assert.match(r.erro, /se a frente entrou na develop por um PR, o ah close o confere no GitHub quando só restar este item/);
  assert.equal(consultasDePr(p).length, 0);
});

test('frente passada com tickets no caminho do PR: fecha depois de tomar a frente nos tickets', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.ah(['handoff']).codigo, 0);
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const r = p.ah(['close', 'carrinho'], { env: { AH_SESSAO: 'sessao-teste-0002' } });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Frente as-1 carrinho fechada\.\nO PR #12 integrou/);
  assert.equal(temRamo(p), false);
});

test('ramo remoto presente e de mesmo topo do PR: o close fecha e apaga o ramo remoto', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const commit = squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho'), commit });
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), false);
  assert.doesNotMatch(r.erro, /ramo remoto/);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\./);
  assert.equal(temRamo(p), false);
});

test('ramo remoto que avançou depois do PR: fica, com aviso do porquê', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, 'feature/carrinho');
  squash(p);
  pr(p, { topo: doPr });
  commitar(p, wt, 'd.txt', 'feat: d depois do PR');
  assert.equal(p.git(['push', 'origin', 'feature/carrinho'], { cwd: wt }).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), true);
  assert.match(r.erro, /Aviso: o ramo remoto feature\/carrinho ficou: o topo dele não está na develop, e nenhum PR integrado na develop termina nele; enquanto ele existir, o nome carrinho não abre de novo\.\nFaça: se o trabalho dele já foi integrado, apague: git push origin --delete feature\/carrinho/);
  assert.doesNotMatch(r.saida, /O PR #12/);
});

test('ramo remoto presente sem PR integrado: fica, com aviso do porquê', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), true);
  assert.match(r.erro, /Aviso: o ramo remoto feature\/carrinho ficou: o topo dele não está na develop, e nenhum PR integrado na develop termina nele/);
});

test('ramo remoto presente sem como conferir o PR: fica, com aviso que não fala de base não enviada', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'sem rede\n' }]);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamoNoRemoto(p, 'feature/carrinho'), true);
  assert.match(r.erro, /Aviso: não apaguei o ramo remoto feature\/carrinho: o topo dele não está na develop, e não consegui conferir no GitHub se um PR integrado termina nele \(sem rede\)/);
  assert.match(r.erro, /Faça: resolva o que o gh descreve; se o trabalho dele já foi integrado, apague: git push origin --delete feature\/carrinho/);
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
  commitar(p, wt, 'b.txt', 'feat: b');
  fs.writeFileSync(`${pausa}.solta`, '');
  const r = await c.fim;
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /perderia trabalho/);
  assert.match(r.erro, /feat: b/);
  assert.ok(fs.existsSync(wt));
});

// Um git de ensaio que, logo depois do `git worktree remove`, põe um commit novo no ramo (como um commit feito no
// worktree entre a reconferência e a remoção, que não deixa o worktree sujo). Com `recua`, volta o ramo um commit.
const COMMITA = `t=$("$G" rev-parse "feature/carrinho^{tree}")
  n=$("$G" commit-tree "$t" -p feature/carrinho -m "feat: depois da conferência")`;
const RECUA = 'n=$("$G" rev-parse "feature/carrinho~1")';
function gitQueCommitaNaRemocao(p, acao = COMMITA) {
  const pasta = path.join(path.dirname(p.raiz), 'bin-ensaio');
  fs.mkdirSync(pasta, { recursive: true });
  const real = p.git(['--exec-path']).saida.trim();
  fs.writeFileSync(path.join(pasta, 'git'), `#!/bin/sh
G="${real}/git"
"$G" "$@"
c=$?
if [ $c -eq 0 ] && [ "$1" = worktree ] && [ "$2" = remove ]; then
  ${acao}
  "$G" update-ref refs/heads/feature/carrinho "$n"
fi
exit $c
`, { mode: 0o755 });
  return { PATH: `${pasta}${path.delimiter}${process.env.PATH}` };
}

test('commit no ramo entre a reconferência e a remoção do worktree: o ramo fica, com aviso', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const r = p.ah(['close'], { env: gitQueCommitaNaRemocao(p) });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), true);
  assert.equal(p.git(['log', '-1', '--format=%s', 'feature/carrinho']).saida.trim(), 'feat: depois da conferência');
  assert.match(r.erro, /Aviso: não apaguei o ramo feature\/carrinho: ele ganhou commits depois da conferência do PR #12, e o PR não os levou:\n    [0-9a-f]+ feat: depois da conferência\nFaça: integre esses commits \(PR novo ou merge\) antes de apagar o ramo\./);
  assert.doesNotMatch(r.erro, /git branch -D/);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop até [0-9a-f]{7}; os commits depois dele ficaram no ramo\./);
});

test('ramo recuado entre a reconferência e a remoção do worktree: fica, com aviso do topo novo', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  commitar(p, wt, 'b.txt', 'feat: b');
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const anterior = topoDe(p, 'feature/carrinho~1');
  const r = p.ah(['close'], { env: gitQueCommitaNaRemocao(p, RECUA) });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(topoDe(p, 'feature/carrinho'), anterior);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho: o topo dele mudou para ${anterior.slice(0, 7)} depois da conferência do PR #12, e o ramo ficou\\.\nFaça: confira o ramo \\(git log feature/carrinho\\) antes de apagá-lo\\.`));
  assert.doesNotMatch(r.erro, /ganhou commits/);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
});

// O ramo reescrito: um commit novo que não descende do topo do PR.
const REESCREVE = `t=$("$G" rev-parse "feature/carrinho^{tree}")
  n=$("$G" commit-tree "$t" -p feature/carrinho~1 -m "feat: reescrito")`;

test('ramo reescrito entre a reconferência e a remoção do worktree: fica, com aviso de ramo reescrito', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  const doPr = topoDe(p, 'feature/carrinho');
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  const r = p.ah(['close'], { env: gitQueCommitaNaRemocao(p, REESCREVE) });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), true);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho: ele foi reescrito depois da conferência do PR #12 e não contém mais o topo do PR \\(${doPr.slice(0, 7)}\\); estes commits dele não estão no PR:\n    [0-9a-f]+ feat: reescrito\nFaça: confira o ramo \\(git log feature/carrinho\\) e integre o que o PR não levou \\(PR novo ou merge\\) antes de apagá-lo\\.`));
  assert.doesNotMatch(r.erro, /ganhou commits/);
  assert.match(r.saida, new RegExp(`O PR #12 integrou o ramo feature/carrinho na develop até ${doPr.slice(0, 7)}; o ramo foi reescrito depois e ficou, com commits que o PR não levou\\.`));
  assert.doesNotMatch(r.saida, /commits depois dele/);
});

test('topo do ramo ilegível depois da remoção do worktree: o ramo fica, com aviso', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  const doPr = topoDe(p, 'feature/carrinho');
  pr(p, { topo: doPr });
  apagarRamoRemoto(p);
  const QUEBRA = `printf 'lixo\\n' > "$("$G" rev-parse --absolute-git-dir)/refs/heads/feature/carrinho"
  exit $c`;
  const r = p.ah(['close'], { env: gitQueCommitaNaRemocao(p, QUEBRA) });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho: não consegui ler o topo dele depois da conferência do PR #12 \\(.+\\)\\.\nFaça: resolva o que o git descreve \\(ou rode ah doctor\\), confira que o topo é ${doPr.slice(0, 7)} \\(git rev-parse feature/carrinho\\) e apague: git branch -D feature/carrinho`));
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
});

test('ramo apagado por outro entre a reconferência e o fim: o close fecha calado sobre ele', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const APAGA = `"$G" update-ref -d refs/heads/feature/carrinho
  exit $c`;
  const r = p.ah(['close'], { env: gitQueCommitaNaRemocao(p, APAGA) });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), false);
  assert.doesNotMatch(r.erro, /não apaguei o ramo feature\/carrinho/);
});

test('git que recusa apagar o ramo (.lock) com o topo igual ao do PR: aviso com o erro do git e o comando para apagar', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  fs.writeFileSync(path.join(p.raiz, '.git', 'refs', 'heads', 'feature', 'carrinho.lock'), '');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), true);
  const topo = topoDe(p, 'feature/carrinho').slice(0, 7);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho \\(.*lock.*\\)\\.\nFaça: resolva o que o git descreve, confira que o topo ainda é ${topo} \\(git rev-parse feature/carrinho\\) e apague: git branch -D feature/carrinho`));
  assert.doesNotMatch(r.erro, /ganhou commits/);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
});

test('ramo em uso em outro worktree: não é apagado, com aviso', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  pr(p, { topo: topoDe(p, 'feature/carrinho') });
  apagarRamoRemoto(p);
  const outro = path.join(path.dirname(p.raiz), 'outro-wt');
  assert.equal(p.git(['worktree', 'add', '--force', outro, 'feature/carrinho']).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), true);
  assert.match(r.erro, new RegExp(`Aviso: não apaguei o ramo feature/carrinho \\(.*${outro}.*\\)\\.\nFaça: resolva o que o git descreve, confira que o topo ainda é`));
});

test('ramo em rebase em outro worktree: fica intacto, com aviso do git, e o rebase continua depois', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  squash(p);
  const topo = topoDe(p, 'feature/carrinho');
  pr(p, { topo });
  apagarRamoRemoto(p);
  const outro = path.join(path.dirname(p.raiz), 'outro-wt');
  assert.equal(p.git(['worktree', 'add', '--force', outro, 'feature/carrinho']).codigo, 0);
  assert.notEqual(p.git(['rebase', '--exec', 'false', 'HEAD~1'], { cwd: outro }).codigo, 0);
  assert.match(p.git(['worktree', 'list', '--porcelain']).saida, /detached/);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(topoDe(p, 'feature/carrinho'), topo);
  assert.match(r.erro, /Aviso: não apaguei o ramo feature\/carrinho \(.+\)\.\nFaça: resolva o que o git descreve/);
  const c = p.git(['rebase', '--continue'], { cwd: outro });
  assert.equal(c.codigo, 0, c.erro);
});

test('o merge com commit de merge não consulta PR no GitHub', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', 'feature/carrinho', '-m', 'merge']).codigo, 0);
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(consultasDePr(p).length, 0);
  assert.doesNotMatch(r.saida, /O PR/);
});
