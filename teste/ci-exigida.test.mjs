// A proteção de ramo exige a CI do harness quando o projeto tem comando de teste (desenho de 15/12/2026, seção 2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarRepo } from './apoio/repo.mjs';
import { consultarProtecao } from '../nucleo/lib/github.mjs';

const ARQ = '.github/workflows/ah-ci.yml';
const caminho = ramo => `repos/exemplo/loja/branches/${ramo}/protection`;
const puts = p => p.ghChamadas().filter(c => c.argv.includes('PUT'));
const ramosDosPuts = p => puts(p).map(c => c.argv.find(a => a.includes('/branches/')).split('/').at(-2));
const exigidasNoPut = c => JSON.parse(c.entrada).required_status_checks;
const desligadas = Object.fromEntries(['required_signatures', 'required_linear_history', 'allow_force_pushes', 'allow_deletions',
  'block_creations', 'required_conversation_resolution', 'lock_branch', 'allow_fork_syncing'].map(k => [k, { enabled: false }]));
// O que o GET devolve para a proteção que o harness cria; `mais` troca ou acrescenta campos.
const doHarness = (mais = {}) => ({
  url: 'https://api.github.com/x',
  required_pull_request_reviews: {
    url: 'https://api.github.com/x/r', dismiss_stale_reviews: false, require_code_owner_reviews: false,
    require_last_push_approval: false, required_approving_review_count: 0,
  },
  enforce_admins: { url: 'https://api.github.com/x/a', enabled: true },
  ...desligadas,
  ...mais,
});
const exige = (...nomes) => ({ required_status_checks: { strict: false, contexts: nomes, checks: nomes.map(context => ({ context, app_id: 15368 })) } });

// Projeto com main e stage no remoto; `protecoes`: {ramo: resposta do GET | null para "Branch not protected"}.
function projeto(protecoes, extra = []) {
  const p = criarRepo();
  p.git(['push', 'origin', 'main', 'stage']);
  responder(p, protecoes, extra);
  return p;
}
function responder(p, protecoes, extra = []) {
  p.ghResponder([...extra, ...Object.entries(protecoes).map(([ramo, r]) => ({
    prefixo: ['api', caminho(ramo)], codigo: r ? 0 : 1, saida: r ? JSON.stringify(r) : '{"message":"Branch not protected","status":"404"}',
  }))]);
}
const init = (p, ...mais) => p.ah(['init', '--projeto', 'loja', '--sigla', 'as', ...mais]);

test('com comando de teste, a proteção nova exige a verificação testes', () => {
  const p = projeto({ main: null, stage: null });
  const r = init(p, '--teste', 'npm test');
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(puts(p).length, 2);
  for (const c of puts(p)) assert.deepEqual(exigidasNoPut(c), { strict: false, contexts: ['testes'] });
  assert.match(r.saida, /Protegi no servidor: stage \(com a CI exigida: testes\), main \(com a CI exigida: testes\)/);
});

test('sem comando de teste, nada é exigido', () => {
  const p = projeto({ main: null, stage: null });
  init(p);
  for (const c of puts(p)) assert.equal(exigidasNoPut(c), null);
});

test('o comando de teste que chega depois entra na proteção que o harness criou', () => {
  const p = projeto({ main: doHarness(), stage: doHarness(exige('testes')) });
  const r = init(p, '--teste', 'npm test');
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(ramosDosPuts(p), ['main']);
  const corpo = JSON.parse(puts(p)[0].entrada);
  assert.deepEqual(corpo, {
    required_status_checks: { strict: false, contexts: ['testes'] }, enforce_admins: true,
    required_pull_request_reviews: { required_approving_review_count: 0 }, restrictions: null,
  });
  assert.match(r.saida, /main: a proteção passou a exigir a CI \(testes\)/);
  assert.match(r.saida, /stage já está protegido no servidor; não alterei/);
});

test('proteção alheia não é alterada, e o init diz o que marcar', () => {
  const revisao = doHarness().required_pull_request_reviews;
  const alheias = {
    'uma aprovação': { required_pull_request_reviews: { ...revisao, required_approving_review_count: 1 } },
    'dono do código': { required_pull_request_reviews: { ...revisao, require_code_owner_reviews: true } },
    'quem dispensa revisão': { required_pull_request_reviews: { ...revisao, dismissal_restrictions: { users: [] } } },
    'sem administradores': { enforce_admins: { enabled: false } },
    'restrição de envio': { restrictions: { users: [], teams: [] } },
    'histórico linear': { required_linear_history: { enabled: true } },
    'campo novo ligado': { regra_nova: { enabled: true } },
    'outra verificação': exige('lint'),
    'ramo atualizado': { required_status_checks: { strict: true, contexts: [], checks: [] } },
  };
  for (const [caso, mais] of Object.entries(alheias)) {
    const p = projeto({ main: doHarness(mais), stage: doHarness(exige('testes')) });
    const r = init(p, '--teste', 'npm test');
    assert.equal(r.codigo, 0, r.erro);
    assert.equal(puts(p).length, 0, caso);
    assert.match(r.saida, /main já está protegido no servidor; não alterei/, caso);
    assert.match(r.erro, /A proteção de main não exige a CI \(testes\).*\nFaça: no GitHub, .*testes/, caso);
  }
});

test('resposta da proteção que não se lê: não altera', () => {
  const p = projeto({ stage: doHarness(exige('testes')) }, [{ prefixo: ['api', caminho('main')], codigo: 0, saida: 'isto não é JSON' }]);
  const r = init(p, '--teste', 'npm test');
  assert.equal(puts(p).length, 0);
  assert.match(r.erro, /Não consegui ler a proteção de main/);
});

test('o servidor recusa a exigência: o ramo novo é protegido sem ela, com aviso', () => {
  // O gh falso recusa só o corpo que cita a verificação.
  const p = projeto({ main: null, stage: doHarness(exige('testes')) }, [{ prefixo: ['api', '-X', 'PUT'], contem: 'testes', codigo: 1, saida: '{"message":"Validation Failed"}' }]);
  const r = init(p, '--teste', 'npm test');
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(puts(p).map(exigidasNoPut), [{ strict: false, contexts: ['testes'] }, null]);
  assert.match(r.saida, /Protegi no servidor: main\n/);
  assert.match(r.erro, /O GitHub não aceitou exigir a CI em main: Validation Failed\.\nFaça: .*ah init/);
});

test('o servidor recusa a exigência no ramo já protegido: a proteção fica, com aviso', () => {
  const p = projeto({ main: doHarness(), stage: doHarness(exige('testes')) }, [{ prefixo: ['api', '-X', 'PUT'], codigo: 1, saida: '{"message":"Validation Failed"}' }]);
  const r = init(p, '--teste', 'npm test');
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(puts(p).length, 1);
  assert.match(r.erro, /O GitHub não aceitou exigir a CI em main: Validation Failed/);
});

test('CI personalizada (sem a marca do harness): nada é exigido', () => {
  const p = projeto({ main: null, stage: null });
  assert.equal(init(p, '--teste', 'npm test', '--sem-protecao').codigo, 0);
  fs.writeFileSync(path.join(p.raiz, ARQ), 'name: minha\n');
  init(p);
  assert.equal(puts(p).length, 2);
  for (const c of puts(p)) assert.equal(exigidasNoPut(c), null);
});

test('consultarProtecao diz o que é exigido e se a proteção é do harness', () => {
  const p = criarRepo();
  const o = { cwd: p.raiz, env: p.env };
  responder(p, { main: doHarness(exige('testes')) });
  assert.deepEqual(consultarProtecao('main', o), { estado: 'protegido', exigidas: ['testes'], doHarness: true });
  responder(p, { main: doHarness() });
  assert.deepEqual(consultarProtecao('main', o), { estado: 'protegido', exigidas: [], doHarness: true });
  responder(p, { main: doHarness({ required_status_checks: { strict: false, checks: [{ context: 'lint' }] } }) });
  assert.deepEqual(consultarProtecao('main', o), { estado: 'protegido', exigidas: ['lint'], doHarness: false });
  p.ghResponder([{ prefixo: ['api', caminho('main')], codigo: 0, saida: '[]' }]);
  assert.deepEqual(consultarProtecao('main', o), { estado: 'protegido', exigidas: null, doHarness: false });
});

test('doctor: CI exigida em cada ramo protegido', () => {
  const p = projeto({ main: null, stage: null });
  init(p, '--teste', 'npm test');
  responder(p, { main: doHarness(), stage: doHarness(exige('testes')) });
  const r = p.ah(['doctor']);
  assert.match(r.saida, /^ok\s+CI exigida em stage$/m);
  assert.match(r.saida, /^aviso\s+CI exigida em main: a proteção não exige testes.*rode o init a partir do clone/m);
  responder(p, { main: doHarness(exige('lint')), stage: null });
  const r2 = p.ah(['doctor']);
  assert.match(r2.saida, /^aviso\s+CI exigida em main: .*no GitHub/m);
  assert.doesNotMatch(r2.saida, /CI exigida em stage/, 'ramo sem proteção já tem o aviso dele');
});

test('doctor sem comando de teste não fala em CI exigida', () => {
  const p = projeto({ main: null, stage: null });
  init(p);
  responder(p, { main: doHarness(), stage: doHarness() });
  assert.doesNotMatch(p.ah(['doctor']).saida, /CI exigida/);
});

// --- ci.comandoDeSeguranca (desenho, seção 3) ---

const ler = (p, rel) => fs.readFileSync(path.join(p.raiz, rel), 'utf8');
function comSeguranca(p, comando) {
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  cfg.ci.comandoDeSeguranca = comando;
  fs.writeFileSync(path.join(p.raiz, '.harness/config.json'), JSON.stringify(cfg));
}
// O texto de um trabalho do workflow: as linhas recuadas depois do nome dele.
const trabalho = (yaml, nome) => yaml.match(new RegExp(`^  ${nome}:\\n((?:    .*\\n)+)`, 'm'))?.[1];

test('o trabalho seguranca nasce desligado e baixa o histórico inteiro', () => {
  const p = criarRepo();
  init(p, '--teste', 'npm test', '--sem-protecao');
  const t = trabalho(ler(p, ARQ), 'seguranca');
  assert.match(t, /^    if: false$/m);
  assert.match(t, /^          fetch-depth: 0$/m);
  assert.doesNotMatch(trabalho(ler(p, ARQ), 'testes'), /if: false|fetch-depth/);
  assert.match(p.ah(['doctor']).saida, /^aviso\s+CI com comando de segurança: .*skill seguranca.*ci\.comandoDeSeguranca/m);
});

test('com ci.comandoDeSeguranca, o trabalho roda o comando e a proteção o exige', () => {
  const p = projeto({ main: doHarness(exige('testes')), stage: doHarness(exige('testes')) });
  init(p, '--teste', 'npm test');
  comSeguranca(p, "sh ferramentas/seguranca.sh 'tudo'");
  const r = p.ah(['init']);
  assert.equal(r.codigo, 0, r.erro);
  const t = trabalho(ler(p, ARQ), 'seguranca');
  assert.ok(t.includes("      - run: 'sh ferramentas/seguranca.sh ''tudo'''\n"), t);
  assert.doesNotMatch(t, /if: false/);
  assert.deepEqual(puts(p).map(c => exigidasNoPut(c).contexts), [['testes', 'seguranca'], ['testes', 'seguranca']]);
  assert.match(r.saida, /main: a proteção passou a exigir a CI \(seguranca\)/);
  assert.match(p.ah(['doctor']).saida, /^ok\s+CI com comando de segurança$/m);
});

test('a segurança pode ser exigida sem comando de teste', () => {
  const p = projeto({ main: null, stage: null });
  init(p, '--sem-protecao');
  comSeguranca(p, 'sh ferramentas/seguranca.sh');
  p.ah(['init']);
  assert.deepEqual(puts(p).map(c => exigidasNoPut(c).contexts), [['seguranca'], ['seguranca']]);
});

test('ci.comandoDeSeguranca inválido é recusado antes de gravar', () => {
  const p = criarRepo();
  init(p, '--sem-protecao');
  const antes = ler(p, ARQ);
  comSeguranca(p, 'sh x.sh\nrm y');
  const r = p.ah(['init', '--sem-protecao']);
  assert.notEqual(r.codigo, 0);
  assert.match(r.erro, /Valor inválido para ci\.comandoDeSeguranca/);
  assert.equal(ler(p, ARQ), antes);
});

test('configuração de versão anterior, sem a chave, continua válida', () => {
  const p = criarRepo();
  init(p, '--teste', 'npm test', '--sem-protecao');
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  delete cfg.ci.comandoDeSeguranca;
  fs.writeFileSync(path.join(p.raiz, '.harness/config.json'), JSON.stringify(cfg));
  assert.equal(p.ah(['init', '--sem-protecao']).codigo, 0);
  assert.match(p.ah(['doctor']).saida, /^ok\s+\.harness\/config\.json válido$/m);
});

test('doctor: comando na configuração com a CI ainda desligada é aviso, e o conserto é o init a partir do clone', () => {
  const p = criarRepo();
  init(p, '--sem-protecao');
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  cfg.ci = { comandoDeTeste: 'npm test', comandoDeSeguranca: 'sh seguranca.sh' };
  fs.writeFileSync(path.join(p.raiz, '.harness/config.json'), JSON.stringify(cfg));
  const desligada = item => new RegExp(`^aviso\\s+${item}: o comando está na configuração, mas o trabalho está desligado.*node <clone>/nucleo/bin/ah\\.mjs init`, 'm');
  for (const item of ['CI com comando de teste', 'CI com comando de segurança']) assert.match(p.ah(['doctor']).saida, desligada(item));
  // O arquivo do modelo antigo só tem o trabalho testes: falta o seguranca.
  p.ah(['init', '--sem-protecao']);
  fs.writeFileSync(path.join(p.raiz, ARQ), ler(p, ARQ).split('  seguranca:')[0]);
  assert.match(p.ah(['doctor']).saida, desligada('CI com comando de segurança'));
  assert.match(p.ah(['doctor']).saida, /^ok\s+CI com comando de teste$/m);
  // No arquivo personalizado os trabalhos são do projeto, e o harness não os julga.
  fs.writeFileSync(path.join(p.raiz, ARQ), 'name: minha\n');
  assert.match(p.ah(['doctor']).saida, /^ok\s+CI com comando de segurança$/m);
});

test('doctor: o trabalho que falta no ah-ci.yml não é exigível, porque exigi-lo bloquearia todo PR', () => {
  const alheia = doHarness({ ...exige('testes'), enforce_admins: { enabled: false } });
  const p = projeto({ main: alheia, stage: alheia });
  init(p, '--teste', 'npm test');
  fs.writeFileSync(path.join(p.raiz, ARQ), ler(p, ARQ).split('  seguranca:')[0]);
  comSeguranca(p, 'sh seguranca.sh');
  const r = p.ah(['doctor']);
  assert.match(r.saida, /^ok\s+CI exigida em main$/m);
  assert.doesNotMatch(r.saida, /marque seguranca/);
});
