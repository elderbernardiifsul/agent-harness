// O init pela cópia instalada (.harness/nucleo/), num projeto que já tem o harness: prepara só a máquina
// (sigla e ramos locais) e não toca em nenhum arquivo do repositório.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { criarProjeto, outraMaquina } from './apoio/repo.mjs';

// Segunda máquina de um projeto com o harness: o remoto tem develop, stage e main, e a máquina ainda não tem sigla.
function cloneNovo(t) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(p.git(['push', 'origin', 'main', 'stage']).codigo, 0);
  const q = outraMaquina(p, { sessao: 'sessao-carla-0001', login: 'carla-dias', sigla: 'xx' });
  t.after(() => q.limpar());
  fs.rmSync(path.join(q.estado, 'maquina.json'));
  return q;
}

// Roda o init da cópia instalada no projeto, como o tools/ah faz.
function initDaCopia(q, args = [], extra = {}) {
  const r = spawnSync(process.execPath, [path.join(q.raiz, '.harness/nucleo/bin/ah.mjs'), 'init', ...args], { cwd: q.raiz, env: { ...q.env, ...extra }, encoding: 'utf8' });
  return { codigo: r.status ?? 1, saida: r.stdout ?? '', erro: r.stderr ?? '' };
}

const maquina = q => JSON.parse(fs.readFileSync(path.join(q.estado, 'maquina.json'), 'utf8'));
const commits = q => q.git(['rev-list', '--all', '--count']).saida.trim();
const ramosLocais = q => q.git(['branch', '--format=%(refname:short)']).saida.trim().split('\n').sort();

test('cópia instalada num clone novo: grava a sigla, cria stage e main do remoto e não toca no repositório', t => {
  const q = cloneNovo(t);
  const antes = commits(q);
  const chamadas = q.ghChamadas().length;
  const r = initDaCopia(q, ['--sigla', 'bt']);
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(maquina(q), { sigla: 'bt', login: 'carla-dias' });
  assert.deepEqual(ramosLocais(q), ['develop', 'main', 'stage']);
  for (const ramo of ['stage', 'main']) assert.equal(q.git(['rev-parse', ramo]).saida, q.git(['rev-parse', `origin/${ramo}`]).saida, ramo);
  assert.equal(q.git(['branch', '--show-current']).saida.trim(), 'develop');
  assert.equal(q.git(['status', '--short']).saida, '');
  assert.equal(commits(q), antes);
  // Nada de proteção no servidor, nem o clone de origem (não é conhecido aqui).
  assert.ok(!q.ghChamadas().slice(chamadas).some(c => c.argv.join(' ').includes('protection')));
  assert.equal(fs.existsSync(path.join(q.estado, 'loja', 'origem.json')), false);
  assert.equal(r.saida, [
    'Preparei só esta máquina: o harness já está instalado no projeto.',
    'Sigla desta máquina: bt',
    'Criei:',
    '  ramo stage (local)',
    '  ramo main (local)',
    'Não mexi nos arquivos do harness no projeto. Para instalar o que falta (ganchos, CI, tools/ah), rode node <clone>/nucleo/bin/ah.mjs init. Para trocar o núcleo, rode tools/ah atualizar --de <clone>.',
    'Agora rode: tools/ah doctor',
    '',
  ].join('\n'));
  // O doctor não acusa mais a sigla nem os ramos locais.
  const d = q.ah(['doctor']);
  assert.match(d.saida, /^ok\s+Sigla sem choque/m);
  assert.match(d.saida, /^ok\s+Ramo base e ramos protegidos/m);
});

test('cópia instalada: rodar de novo é inofensivo e, sem --sigla, mantém a sigla gravada', t => {
  const q = cloneNovo(t);
  assert.equal(initDaCopia(q, ['--sigla', 'bt']).codigo, 0);
  const ramos = q.git(['for-each-ref', 'refs/heads']).saida;
  const r = initDaCopia(q);
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(maquina(q), { sigla: 'bt', login: 'carla-dias' });
  assert.equal(q.git(['for-each-ref', 'refs/heads']).saida, ramos);
  assert.match(r.saida, /^Sigla desta máquina: bt$/m);
  assert.match(r.saida, /^Os ramos develop, stage e main já existiam\.$/m);
  assert.doesNotMatch(r.saida, /Criei|Sigla proposta/);
  assert.equal(q.git(['status', '--short']).saida, '');
});

test('cópia instalada: sem --sigla e sem sigla gravada, propõe pelo login como o init completo', t => {
  const q = cloneNovo(t);
  const r = initDaCopia(q);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(maquina(q).sigla, 'cd');
  assert.match(r.saida, /^Sigla proposta: cd\. Para trocar: tools\/ah init --sigla <outra>$/m);
});

test('cópia instalada: sigla inválida recusa como no init completo, sem gravar nada', t => {
  const q = cloneNovo(t);
  const r = initDaCopia(q, ['--sigla', 'A1']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /^Recusado: Sigla inválida: A1\nFaça: use de 2 a 4 letras minúsculas/);
  assert.equal(fs.existsSync(path.join(q.estado, 'maquina.json')), false);
  assert.deepEqual(ramosLocais(q), ['develop']);
});

// O que a execução deixa: saída, sigla, ramos locais e as chamadas novas ao gh, sem o login (sempre consultado).
function rodada(q, args) {
  const antes = q.ghChamadas().length;
  const r = initDaCopia(q, args);
  const gh = q.ghChamadas().slice(antes).map(c => c.argv.join(' ')).filter(c => c !== 'api user');
  const ramos = ramosLocais(q).map(n => `${n} ${q.git(['rev-parse', n]).saida === q.git(['rev-parse', `origin/${n}`]).saida ? 'igual' : 'diferente'} ao remoto`);
  return { codigo: r.codigo, saida: r.saida, maquina: maquina(q), ramos, gh };
}

test('cópia instalada: --sem-protecao é aceita sem efeito', t => {
  const com = rodada(cloneNovo(t), ['--sigla', 'bt', '--sem-protecao']);
  const sem = rodada(cloneNovo(t), ['--sigla', 'bt']);
  assert.equal(com.codigo, 0);
  assert.deepEqual(com.gh, []);
  assert.deepEqual(sem.gh, []);
  assert.equal(com.saida, sem.saida);
  assert.deepEqual(com.maquina, sem.maquina);
  // Projetos diferentes, commits diferentes: compara os ramos criados e se cada um está no commit do remoto.
  assert.deepEqual(com.ramos, sem.ramos);
  assert.deepEqual(com.ramos, ['develop igual ao remoto', 'main igual ao remoto', 'stage igual ao remoto']);
});

test('cópia instalada com .harness/config.json ilegível: recusa sem gravar nada', t => {
  const q = cloneNovo(t);
  fs.writeFileSync(path.join(q.raiz, '.harness/config.json'), '{ quebrado');
  const r = initDaCopia(q, ['--sigla', 'bt']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /^Recusado: .*config\.json.*\nFaça: /s);
  assert.equal(fs.existsSync(path.join(q.estado, 'maquina.json')), false);
  assert.deepEqual(ramosLocais(q), ['develop']);
});

test('cópia instalada: as opções da instalação recusam com o motivo e o próximo passo, sem gravar nada', t => {
  const q = cloneNovo(t);
  for (const args of [['--sobrescrever'], ['--projeto', 'loja'], ['--agentes', 'claude-code'], ['--teste', 'npm test']]) {
    const r = initDaCopia(q, ['--sigla', 'bt', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, new RegExp(`^Recusado: ${args[0]} é da instalação, e este init roda na cópia instalada, que só prepara a máquina\\.\\nFaça: .*node <clone>/nucleo/bin/ah\\.mjs init.*tools/ah atualizar --de <clone>`), args.join(' '));
  }
  assert.equal(fs.existsSync(path.join(q.estado, 'maquina.json')), false);
  assert.deepEqual(ramosLocais(q), ['develop']);
  assert.equal(q.git(['status', '--short']).saida, '');
});
