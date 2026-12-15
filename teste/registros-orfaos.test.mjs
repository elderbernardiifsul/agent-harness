// Cópias órfãs da extensão registros (desenho da beta, seção 7): o close grava fechamento.json, o ah sweep lista a
// cópia de frente que não está mais no estado, e o ah sweep --reparar leva ao ticket o que falta e apaga a cópia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto, dirDoTeste } from './apoio/repo.mjs';
import { devolverDiario, lerMarcador } from '../nucleo/extensoes/registros/diario.mjs';
import { carregarParaTeste, ctxFalso } from '../nucleo/lib/extensoes-teste.mjs';

const PLANO = 'docs/superpowers/plans/2026-11-20-carrinho.md';
const DIARIO = `# SDD ledger — plan: ${PLANO}\nTask 1: complete (commits a1b2c3d..e4f5a6b, review clean)\n`;
const EXTENSAO = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'nucleo', 'extensoes', 'registros', 'extensao.mjs');
const ok = r => { assert.equal(r.codigo, 0, r.erro); return r; };
const SEM_REDE = { env: { GH_FALSO_FORA: '1' } };
const copias = (p, id = 'as-1') => path.join(dirDoTeste(p), 'registros', id);
const fechamento = (p, id = 'as-1') => JSON.parse(fs.readFileSync(path.join(copias(p, id), 'fechamento.json'), 'utf8'));
const diarios = (p, n) => p.ghTicket(n).comments.filter(c => lerMarcador(c.body));
const resumos = (p, n) => p.ghTicket(n).comments.filter(c => c.body.startsWith('<!-- ah:registro-resumo '));
const linhasDaExtensao = saida => saida.split('\n').filter(l => l.startsWith('- registros: '));

function projeto(t, tickets = [7]) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { registros: true };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2));
  for (const args of [['add', '--', '.harness/config.json'], ['commit', '-q', '-m', 'liga registros']]) assert.equal(p.git(args).codigo, 0);
  for (const n of tickets) p.ghSemear(n, {});
  return p;
}
// Frente com um commit, mesclada na develop, com o diário no worktree, pronta para o guardar e o close.
function frenteComDiario(p, { nome = 'carrinho', tickets = '7', texto = DIARIO } = {}) {
  ok(p.ah(['open', nome, ...(tickets ? ['--tickets', tickets] : [])]));
  const wt = JSON.parse(fs.readFileSync(path.join(dirDoTeste(p), 'frentes', `${nome}.json`), 'utf8')).worktree;
  fs.writeFileSync(path.join(wt, `${nome}.txt`), 'a');
  p.git(['add', `${nome}.txt`], { cwd: wt });
  p.git(['commit', '-q', '-m', `feat: ${nome}`], { cwd: wt });
  ok({ ...p.git(['merge', '-q', '--no-ff', `feature/${nome}`, '-m', 'merge']), erro: 'merge' });
  devolverDiario(wt, { pasta: 'carrinho', plano: PLANO, texto });
  return wt;
}

test('o close sem rede grava fechamento.json; o sweep lista a cópia órfã, e o --reparar a leva ao ticket e apaga', t => {
  const p = projeto(t);
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  const f = fechamento(p);
  assert.deepEqual({ ...f, em: 'x' }, { id: 'as-1', nome: 'carrinho', em: 'x', soLocal: false, tickets: { 7: 'pendente' } });

  const r = ok(p.ah(['sweep']));
  assert.deepEqual(linhasDaExtensao(r.saida), [
    `- registros: cópia órfã da frente as-1 carrinho em ${copias(p)}: o diário e o resumo não chegaram a #7 (faltou rede no fechamento); Faça: ah sweep --reparar, com rede`,
  ]);
  assert.equal(diarios(p, 7).length, 0);

  const s = ok(p.ah(['sweep', '--reparar']));
  assert.deepEqual(linhasDaExtensao(s.saida), [
    `- registros: cópia órfã da frente as-1 carrinho levada ao ticket (#7) e apagada de ${copias(p)}`,
  ]);
  assert.equal(diarios(p, 7).length, 1);
  assert.equal(resumos(p, 7).length, 1);
  assert.ok(!fs.existsSync(copias(p)));
  assert.deepEqual(linhasDaExtensao(ok(p.ah(['sweep', '--reparar'])).saida), []);
});

test('comentário parcial: cada ticket recebe só o que falta, e a repetição depois de nova falha não duplica', t => {
  const p = projeto(t, [7, 8]);
  frenteComDiario(p, { tickets: '7,8' });
  // O diário chega a #8 e não a #7; o close fica todo sem rede.
  p.ghResponder([{ prefixo: ['issue', 'comment', '7'], codigo: 1, erro: 'falha em #7\n' }]);
  ok(p.ah(['registros', 'guardar']));
  p.ghResponder([]);
  ok(p.ah(['close'], SEM_REDE));
  assert.deepEqual(fechamento(p).tickets, { 7: 'pendente', 8: 'pendente' });
  assert.match(linhasDaExtensao(ok(p.ah(['sweep'])).saida)[0], /: o diário em #7 e o resumo em #7, #8 não chegaram ao ticket \(faltou rede no fechamento\); Faça: ah sweep --reparar, com rede$/);

  // Primeiro reparo: #7 recebe o diário e o resumo, #8 falha no resumo.
  p.ghResponder([{ prefixo: ['issue', 'comment', '8'], codigo: 1, erro: 'falha em #8\n' }]);
  const r = ok(p.ah(['sweep', '--reparar']));
  assert.match(linhasDaExtensao(r.saida)[0], /: sem rede \(falha em #8\): parei de comentar, e o que falta continua na cópia; Faça: repita ah sweep --reparar com rede$/);
  assert.ok(fs.existsSync(copias(p)));
  assert.deepEqual(fechamento(p).tickets, { 7: 'comentado', 8: 'pendente' });

  // Segundo reparo: só o resumo em #8.
  p.ghResponder([]);
  const antes = p.ghChamadas().length;
  ok(p.ah(['sweep', '--reparar']));
  const comentarios = p.ghChamadas().slice(antes).filter(c => c.argv[1] === 'comment' && /ah:registro/.test(c.entrada));
  assert.deepEqual(comentarios.map(c => c.argv[2]), ['8']);
  assert.deepEqual([diarios(p, 7).length, resumos(p, 7).length, diarios(p, 8).length, resumos(p, 8).length], [1, 1, 1, 1]);
  assert.ok(!fs.existsSync(copias(p)));
});

test('sem rede no reparo: uma chamada só, a cópia fica e a saída diz o próximo passo', t => {
  const p = projeto(t);
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  const antes = p.ghChamadas().length;
  const r = ok(p.ah(['sweep', '--reparar'], SEM_REDE));
  assert.equal(p.ghChamadas().slice(antes).filter(c => c.argv[1] === 'comment' && /ah:registro/.test(c.entrada)).length, 1);
  assert.match(linhasDaExtensao(r.saida)[0], /: sem rede \(sem rede\): parei de comentar, e o que falta continua na cópia; Faça: repita ah sweep --reparar com rede$/);
  assert.ok(fs.existsSync(path.join(copias(p), 'carrinho', 'progress.md')));
  assert.deepEqual(fechamento(p).tickets, { 7: 'pendente' });
});

test('frente sem ticket e diário cortado: o sweep só lista, e o --reparar não apaga', t => {
  const p = projeto(t);
  frenteComDiario(p, { tickets: '' });
  ok(p.ah(['registros', 'guardar']));
  ok(p.ah(['close']));
  frenteComDiario(p, { nome: 'frete', texto: `anotações livres\n${'x'.repeat(6000)}\n` });
  ok(p.ah(['registros', 'guardar']));
  ok(p.ah(['close']));
  const r = ok(p.ah(['sweep', '--reparar']));
  assert.deepEqual(linhasDaExtensao(r.saida), [
    `- registros: cópia órfã da frente as-1 carrinho em ${copias(p)}: a frente não tinha ticket, e o diário só existe aqui; Faça: guarde o que quiser do progress.md de cada plano e apague a pasta à mão`,
    `- registros: cópia órfã da frente as-2 frete em ${copias(p, 'as-2')}: o diário do plano carrinho foi cortado no ticket, e o inteiro só existe aqui; Faça: guarde o progress.md inteiro onde for útil e apague a pasta à mão`,
  ]);
  assert.ok(fs.existsSync(copias(p)) && fs.existsSync(copias(p, 'as-2')));
});

test('sem fechamento.json, ou com ele ilegível: tratada como cópia de versão anterior, só listada', t => {
  const p = projeto(t);
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  fs.writeFileSync(path.join(copias(p), 'fechamento.json'), '{quebrado');
  const esperado = `- registros: cópia órfã da frente as-1 em ${copias(p)}: sem registro legível do fechamento (cópia de versão anterior do harness ou fechamento interrompido), e não sei se o diário chegou ao ticket; Faça: confira o diário (progress.md de cada plano) no ticket da frente e apague a pasta à mão`;
  const antes = p.ghChamadas().length;
  assert.deepEqual(linhasDaExtensao(ok(p.ah(['sweep', '--reparar'])).saida), [esperado]);
  fs.rmSync(path.join(copias(p), 'fechamento.json'));
  assert.deepEqual(linhasDaExtensao(ok(p.ah(['sweep', '--reparar'])).saida), [esperado]);
  assert.equal(p.ghChamadas().slice(antes).filter(c => c.argv[1] === 'comment' && /ah:registro/.test(c.entrada)).length, 0);
  assert.ok(fs.existsSync(path.join(copias(p), 'carrinho', 'progress.md')));
});

test('arquivo de frente ilegível no estado: nada é tratado como órfão, e a saída diz por quê', t => {
  const p = projeto(t);
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  fs.writeFileSync(path.join(dirDoTeste(p), 'frentes', 'quebrada.json'), '{');
  const r = ok(p.ah(['sweep', '--reparar']));
  assert.deepEqual(linhasDaExtensao(r.saida), [
    '- registros: não procurei cópias órfãs: o arquivo de frente quebrada.json não se lê, e a cópia de uma frente aberta pareceria órfã; Faça: conserte ou apague o arquivo (veja estado-ilegivel acima) e repita ah sweep',
  ]);
  assert.equal(diarios(p, 7).length, 0);
  assert.ok(fs.existsSync(copias(p)));
});

test('o id é que vale: a frente nova com o nome da fechada não esconde a cópia órfã, e a cópia da frente aberta não é órfã', t => {
  const p = projeto(t);
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  frenteComDiario(p);
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  const linhas = linhasDaExtensao(ok(p.ah(['sweep'])).saida);
  assert.equal(linhas.length, 1);
  assert.match(linhas[0], /^- registros: cópia órfã da frente as-1 carrinho /);
});

test('fechamento só local grava soLocal, e a cópia é só listada', async t => {
  const dirEstado = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-registros-orfaos-')));
  t.after(() => fs.rmSync(dirEstado, { recursive: true, force: true }));
  const dir = path.join(dirEstado, 'registros', 'as-1', 'carrinho');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'progress.md'), DIARIO);
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ id: 'as-1', pasta: 'carrinho', plano: PLANO, fase: 'guardado', tickets: { 7: 'comentado' }, cortado: false }));
  const def = await carregarParaTeste(EXTENSAO);
  const frente = { id: 'as-1', nome: 'carrinho', tickets: [7] };
  const ctx = ctxFalso({ extensao: 'registros', dirEstado, frente, soLocal: true });
  await def.reacoes.depoisDeFechar(ctx);
  assert.equal(ctx.chamadas.length, 0);
  const f = JSON.parse(fs.readFileSync(path.join(dirEstado, 'registros', 'as-1', 'fechamento.json'), 'utf8'));
  assert.deepEqual([f.soLocal, f.tickets], [true, {}]);
  const sweep = ctxFalso({ extensao: 'registros', dirEstado, reparar: true });
  assert.deepEqual(await def.reacoes.noSweep(sweep), [
    `cópia órfã da frente as-1 carrinho em ${path.join(dirEstado, 'registros', 'as-1')}: o fechamento foi só local, e a frente continua noutra máquina; Faça: confira se o diário está no ticket ou na máquina que continuou a frente e apague a pasta à mão`,
  ]);
  assert.equal(sweep.chamadas.length, 0);
  assert.ok(fs.existsSync(path.join(dir, 'progress.md')));
});

// --- recusa do ticket não é falta de rede (revisão da beta) ---

const APAGADO = { prefixo: ['issue', 'comment', '7'], codigo: 1, erro: 'GraphQL: Could not resolve to an issue or pull request with the number of 7. (repository.issue)\n' };

test('um ticket que recusa o comentário não trava o outro ticket da frente nem as outras cópias', t => {
  const p = projeto(t, [7, 8, 9]);
  frenteComDiario(p, { tickets: '7,8' });
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));
  frenteComDiario(p, { nome: 'frete', tickets: '9' });
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  ok(p.ah(['close'], SEM_REDE));

  p.ghResponder([APAGADO]);
  const linhas = linhasDaExtensao(ok(p.ah(['sweep', '--reparar'])).saida);
  assert.equal(linhas.length, 2);
  assert.match(linhas[0], /as-1 carrinho .*: o ticket #7 recusou o comentário \(GraphQL: Could not resolve.*\), e o diário continua na cópia; Faça: confira o ticket no GitHub e repita ah sweep --reparar; se ele foi apagado, guarde o progress\.md de cada plano onde for útil e apague a pasta à mão$/);
  assert.match(linhas[1], /as-2 frete levada ao ticket \(#9\) e apagada/);
  assert.deepEqual(fechamento(p).tickets, { 7: 'pendente', 8: 'comentado' });
  assert.deepEqual([diarios(p, 8).length, resumos(p, 8).length, diarios(p, 9).length, resumos(p, 9).length], [1, 1, 1, 1]);

  // A repetição não duplica o que já chegou.
  ok(p.ah(['sweep', '--reparar']));
  assert.deepEqual([diarios(p, 8).length, resumos(p, 8).length], [1, 1]);
});

test('no close, o ticket que recusa é avisado pelo nome, e a cópia fica', t => {
  const p = projeto(t, [7, 8]);
  frenteComDiario(p, { tickets: '7,8' });
  ok(p.ah(['registros', 'guardar'], SEM_REDE));
  p.ghResponder([APAGADO]);
  const r = ok(p.ah(['close']));
  assert.match(r.erro, /Aviso: o ticket #7 recusou o comentário \(GraphQL: Could not resolve/);
  assert.doesNotMatch(r.erro, /sem rede/);
  assert.deepEqual(fechamento(p).tickets, { 7: 'pendente', 8: 'comentado' });
  assert.equal(diarios(p, 8).length, 1);
});
