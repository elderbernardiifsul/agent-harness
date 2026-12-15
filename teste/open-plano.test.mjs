// P6: na retomada de uma frente passada, o --plano pode estar só no ramo da frente (o plano escrito nela e
// commitado antes do handoff). Frente nova continua exigindo o plano no checkout principal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto, dirDoTeste, outraMaquina } from './apoio/repo.mjs';

const B = { env: { AH_SESSAO: 'sessao-b-0002' } };
const PLANO = 'docs/planos/carrinho.md';
const frenteDoTeste = (p, nome) => JSON.parse(fs.readFileSync(path.join(dirDoTeste(p), 'frentes', `${nome}.json`), 'utf8'));
const ok = r => { assert.equal(r.codigo, 0, r.erro); return r; };

// Frente carrinho aberta, com o plano commitado no ramo dela e passada adiante (handoff).
function frenteComPlanoPassada(t, { tickets = null } = {}) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  ok(p.ah(['open', 'carrinho', ...(tickets ? ['--tickets', tickets] : [])]));
  const wt = frenteDoTeste(p, 'carrinho').worktree;
  fs.mkdirSync(path.join(wt, 'docs/planos'), { recursive: true });
  fs.writeFileSync(path.join(wt, PLANO), '# Plano do carrinho\n');
  assert.equal(p.git(['add', '--', PLANO], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['commit', '-q', '-m', 'docs: plano do carrinho'], { cwd: wt }).codigo, 0);
  ok(p.ah(['handoff']));
  return { p, wt };
}

test('retomada: o plano commitado só no ramo da frente vale', t => {
  const { p } = frenteComPlanoPassada(t);
  assert.ok(!fs.existsSync(path.join(p.raiz, PLANO)), 'o plano não está no checkout principal');
  const r = ok(p.ah(['open', 'carrinho', '--plano', PLANO], B));
  assert.match(r.saida, /retomada/);
  const f = frenteDoTeste(p, 'carrinho');
  assert.equal(f.plano, PLANO);
  assert.equal(f.estado, 'ativa');
  assert.equal(f.dona, 'sessao-b-0002');
});

test('retomada em outra máquina: o plano no ramo remoto da frente vale', t => {
  const { p } = frenteComPlanoPassada(t, { tickets: '1' });
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  ok(q.ah(['open', 'carrinho', '--plano', PLANO]));
  assert.equal(JSON.parse(fs.readFileSync(path.join(q.estado, 'loja', 'frentes', 'carrinho.json'), 'utf8')).plano, PLANO);
});

test('retomada: plano que não está commitado no ramo recusa, dizendo onde procurou', t => {
  const { p, wt } = frenteComPlanoPassada(t);
  // No worktree, mas fora do ramo (não commitado).
  fs.writeFileSync(path.join(wt, 'docs/planos/outro.md'), '# Outro\n');
  const r = p.ah(['open', 'carrinho', '--plano', 'docs/planos/outro.md'], B);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /^Recusado: O plano não existe: docs\/planos\/outro\.md \(procurei no checkout principal e no ramo feature\/carrinho da frente retomada\)/m);
  assert.match(r.erro, /Faça: .*commit/);
  assert.equal(frenteDoTeste(p, 'carrinho').estado, 'passada', 'a frente continua passada');
});

test('retomada: caminho que sai da raiz continua recusado', t => {
  const { p } = frenteComPlanoPassada(t);
  for (const plano of ['../fora.md', '/etc/passwd']) {
    const r = p.ah(['open', 'carrinho', '--plano', plano], B);
    assert.equal(r.codigo, 1, plano);
    assert.match(r.erro, /O plano precisa ser um arquivo dentro do repositório/);
  }
});

test('frente nova: o plano precisa estar no checkout principal', t => {
  const { p } = frenteComPlanoPassada(t);
  // O plano existe no ramo de outra frente, mas a frente nova não tem ramo: vale só o checkout principal.
  const r = p.ah(['open', 'cupom', '--plano', PLANO], B);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /^Recusado: O plano não existe no checkout principal: docs\/planos\/carrinho\.md/m);
  assert.match(r.erro, /Faça: .*retomada/);
});

// O caminho do plano vai ao git ls-tree e fica gravado na frente: só um arquivo comum, pelo nome exato, e o caminho
// gravado é o normalizado.
const FORA = /O plano precisa ser um arquivo dentro do repositório/;

test('retomada: pasta, pathspec mágico e quebra de linha não valem como plano; x/../ grava o caminho normalizado', t => {
  const { p } = frenteComPlanoPassada(t);
  for (const plano of ['docs/planos', ':(top)docs/planos/carrinho.md', '*/planos/carrinho.md']) {
    const r = p.ah(['open', 'carrinho', '--plano', plano], B);
    assert.equal(r.codigo, 1, plano);
    assert.match(r.erro, /^Recusado: O plano não existe: /m, plano);
    assert.equal(frenteDoTeste(p, 'carrinho').estado, 'passada', plano);
  }
  for (const plano of ['docs/planos/', `${PLANO}\nx`, `${PLANO}\r`]) {
    const r = p.ah(['open', 'carrinho', '--plano', plano], B);
    assert.equal(r.codigo, 1, JSON.stringify(plano));
    assert.match(r.erro, FORA, JSON.stringify(plano));
  }
  ok(p.ah(['open', 'carrinho', '--plano', `x/../${PLANO}`], B));
  assert.equal(frenteDoTeste(p, 'carrinho').plano, PLANO);
});

test('frente nova: barra no fim e quebra de linha recusam como caminho fora, também no checkout principal', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  for (const plano of ['docs/agents/sessoes-paralelas.md/', 'docs/agents/sessoes-paralelas.md\n']) {
    const r = p.ah(['open', 'cupom', '--plano', plano]);
    assert.equal(r.codigo, 1, JSON.stringify(plano));
    assert.match(r.erro, FORA, JSON.stringify(plano));
  }
  ok(p.ah(['open', 'cupom', '--plano', './docs/agents/../agents/sessoes-paralelas.md']));
  assert.equal(frenteDoTeste(p, 'cupom').plano, 'docs/agents/sessoes-paralelas.md');
});

test('frente nova com o plano ausente recusa antes de qualquer rede', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  fs.writeFileSync(p.env.GH_FALSO_LOG, '');
  const r = p.ah(['open', 'cupom', '--tickets', '1', '--plano', 'docs/planos/nao-existe.md']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /^Recusado: O plano não existe no checkout principal: docs\/planos\/nao-existe\.md/m);
  assert.equal(fs.readFileSync(p.env.GH_FALSO_LOG, 'utf8'), '', 'nenhuma chamada ao gh');
  assert.doesNotMatch(r.erro, /não consegui atualizar/, 'nem o fetch da base');
});

// Ensaio da #2: a saída do open não dizia se o plano tinha sido lido. Agora ela mostra o caminho gravado na frente.
test('open com --plano mostra o plano gravado, na frente nova e na retomada; sem --plano, nada', t => {
  const { p } = frenteComPlanoPassada(t);
  const nova = ok(p.ah(['open', 'cupom', '--plano', './docs/agents/../agents/sessoes-paralelas.md'], B));
  assert.match(nova.saida, /aberta\.\nTrabalhe em: .*\nPlano gravado na frente: docs\/agents\/sessoes-paralelas\.md\n/);
  ok(p.ah(['handoff'], B));
  const semPlano = ok(p.ah(['open', 'carrinho']));
  assert.doesNotMatch(semPlano.saida, /Plano gravado/);
  ok(p.ah(['handoff']));
  const retomada = ok(p.ah(['open', 'carrinho', '--plano', PLANO]));
  assert.match(retomada.saida, /retomada\.\nTrabalhe em: .*\nPlano gravado na frente: docs\/planos\/carrinho\.md\n/);
});
