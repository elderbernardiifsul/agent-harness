import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

// Projeto com a identidade ligada (config commitada, para a frente herdar) e uma frente aberta.
function comFrente(t, { origem, config = {}, opcoes } = {}) {
  const id = criarIdentidadeFalsa(opcoes);
  t.after(() => id.limpar());
  const p = criarProjeto();
  t.after(() => p.limpar());
  const cache = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-cache-')));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  p.env.AH_CACHE = cache;
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { ...c.extensoes, identidade: { origem: origem ? origem(p, id) : id.url, ...config } };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  assert.equal(p.git(['add', '--', '.harness']).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'chore: liga a identidade']).codigo, 0);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
  const f = JSON.parse(fs.readFileSync(path.join(p.estado, 'loja', 'frentes', 'carrinho.json'), 'utf8'));
  return { p, id, wt: fs.realpathSync(f.worktree) };
}

test('instalar numa frente grava trava, destino e config no worktree e não toca o checkout principal', t => {
  const { p, wt } = comFrente(t);
  const configPrincipal = fs.readFileSync(path.join(p.raiz, '.harness', 'config.json'), 'utf8');
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0'], { cwd: wt });
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.existsSync(path.join(wt, 'identidade.trava.json')));
  assert.ok(fs.existsSync(path.join(wt, 'identidade', 'identidade.css')));
  assert.equal(JSON.parse(fs.readFileSync(path.join(wt, '.harness', 'config.json'), 'utf8')).extensoes.identidade.versao, 'v0.1.0');
  assert.ok(!fs.existsSync(path.join(p.raiz, 'identidade.trava.json')));
  assert.ok(!fs.existsSync(path.join(p.raiz, 'identidade')));
  assert.equal(fs.readFileSync(path.join(p.raiz, '.harness', 'config.json'), 'utf8'), configPrincipal);
  // de uma subpasta do worktree, o alvo continua sendo o worktree; versoes marca a instalada
  fs.mkdirSync(path.join(wt, 'src'), { recursive: true });
  assert.equal(p.ah(['identidade', 'conferir'], { cwd: path.join(wt, 'src') }).codigo, 0);
  assert.match(p.ah(['identidade', 'versoes'], { cwd: wt }).saida, /v0\.1\.0 \(instalada\)/);
  assert.doesNotMatch(p.ah(['identidade', 'versoes']).saida, /\(instalada\)/);
});

test('cores numa frente varre o worktree; [pasta] é relativa à pasta da chamada e fica dentro do alvo', t => {
  const { p, wt } = comFrente(t, { config: { versao: 'v0.1.0' } });
  assert.equal(p.ah(['identidade', 'instalar'], { cwd: wt }).codigo, 0);
  fs.mkdirSync(path.join(wt, 'src'), { recursive: true });
  fs.writeFileSync(path.join(wt, 'src', 'app.css'), 'a { color: #ff8800; }\n');
  fs.mkdirSync(path.join(p.raiz, 'src'), { recursive: true });
  fs.writeFileSync(path.join(p.raiz, 'src', 'limpo.css'), 'a { color: red; }\n');
  const r = p.ah(['identidade', 'cores'], { cwd: wt });
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /src\/app\.css:1/);
  const dentro = p.ah(['identidade', 'cores', '.'], { cwd: path.join(wt, 'src') });
  assert.equal(dentro.codigo, 1);
  assert.match(dentro.saida, /app\.css:1/);
  assert.equal(p.ah(['identidade', 'cores'], { cwd: p.raiz }).codigo, 0, 'o checkout principal está limpo');
  const fora = p.ah(['identidade', 'cores', p.raiz], { cwd: wt });
  assert.equal(fora.codigo, 1);
  assert.match(fora.erro, /fora do projeto/);
});

test('origem relativa vale a partir da raiz do projeto, também numa frente', t => {
  const { p, wt } = comFrente(t, { origem: (p, id) => path.relative(p.raiz, id.dir) });
  const noPrincipal = p.ah(['identidade', 'versoes']);
  assert.equal(noPrincipal.codigo, 0, noPrincipal.erro);
  const naFrente = p.ah(['identidade', 'versoes'], { cwd: wt });
  assert.equal(naFrente.codigo, 0, naFrente.erro);
  assert.equal(naFrente.saida, noPrincipal.saida);
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0'], { cwd: wt }).codigo, 0);
});

test('origem local num worktree do git (.git é arquivo) vale e instala', t => {
  const { p, id } = comFrente(t, {});
  const wtOrigem = path.join(path.dirname(id.dir), 'modelo-wt');
  const g = spawnSync('git', ['-C', id.dir, 'worktree', 'add', '-q', '--detach', wtOrigem, 'v0.2.0'], { encoding: 'utf8' });
  assert.equal(g.status, 0, g.stderr);
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.origem = wtOrigem;
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const v = p.ah(['identidade', 'versoes']);
  assert.equal(v.codigo, 0, v.erro);
  assert.match(v.saida, /v0\.2\.0/);
  const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
});

test('cores ui com destino ui/marca: o destino é ignorado mesmo escolhendo a pasta pai', t => {
  const { p } = comFrente(t, { config: { destino: 'ui/marca' } });
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  fs.writeFileSync(path.join(p.raiz, 'ui', 'tela.css'), 'a { color: var(--cor-principal); }\n');
  const r = p.ah(['identidade', 'cores', 'ui']);
  assert.equal(r.codigo, 0, r.saida + r.erro);
});

test('cores ignora o destino da trava, não o da config, quando os dois diferem', t => {
  const { p } = comFrente(t, { config: { destino: 'ui/marca' } });
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.destino = 'outra';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 0, r.saida + r.erro);
});

test('conferidor que sai com código 2: recusa com a mensagem dele', t => {
  const quebrado = "console.error('uso errado do conferidor'); process.exit(2);\n";
  const { p } = comFrente(t, { opcoes: { conferidores: { 'v0.1.0': quebrado } } });
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: .*uso errado do conferidor/s);
  assert.match(r.erro, /Faça: /);
});

test('config que não grava depois do instalador: diz que instalou e manda repetir', { skip: process.getuid?.() === 0 }, t => {
  const trava = "import fs from 'node:fs'; import path from 'node:path';\nfs.chmodSync(path.join(process.argv[2], '.harness'), 0o555); console.log('instalado');\n";
  const { p } = comFrente(t, { opcoes: { instaladores: { 'v0.1.0': trava } } });
  const dir = path.join(p.raiz, '.harness');
  try {
    const r = p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
    assert.equal(r.codigo, 1);
    assert.match(r.erro, /Recusado: .*instalada.*configuração não foi atualizada/s);
    assert.match(r.erro, /Faça: .*tools\/ah identidade instalar --versao v0\.1\.0/);
  } finally { fs.chmodSync(dir, 0o755); }
});

test('na frente, a versão da config do worktree manda: conferir não acusa falso desencontro e instalar não faz downgrade', t => {
  const { p, wt } = comFrente(t, { config: { versao: 'v0.1.0' } });
  const configPrincipal = fs.readFileSync(path.join(p.raiz, '.harness', 'config.json'), 'utf8');
  let r = p.ah(['identidade', 'instalar', '--versao', 'v0.2.0'], { cwd: wt });
  assert.equal(r.codigo, 0, r.erro);
  r = p.ah(['identidade', 'conferir'], { cwd: wt });
  assert.equal(r.codigo, 0, r.erro);
  r = p.ah(['identidade', 'instalar'], { cwd: wt });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(JSON.parse(fs.readFileSync(path.join(wt, 'identidade.trava.json'), 'utf8')).versao, 'v0.2.0');
  assert.equal(JSON.parse(fs.readFileSync(path.join(wt, '.harness', 'config.json'), 'utf8')).extensoes.identidade.versao, 'v0.2.0');
  assert.match(p.ah(['identidade', 'versoes'], { cwd: wt }).saida, /v0\.2\.0 \(instalada\)/);
  assert.equal(fs.readFileSync(path.join(p.raiz, '.harness', 'config.json'), 'utf8'), configPrincipal);
});

test('config do worktree com a seção inválida recusa com próximo passo', t => {
  const { p, wt } = comFrente(t);
  const arquivo = path.join(wt, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.versao = 'abc';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const r = p.ah(['identidade', 'versoes'], { cwd: wt });
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /versao.*Faça: /s);
});

test('conferidor morto por sinal não vira "achou cor": recusa', t => {
  const morto = "process.kill(process.pid, 'SIGKILL');\n";
  const { p } = comFrente(t, { opcoes: { conferidores: { 'v0.1.0': morto } } });
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: o conferidor de cores/);
  assert.match(r.erro, /Faça: /);
});

test('cores: pasta que é link para fora do projeto é recusada', t => {
  const { p, wt } = comFrente(t, { config: { versao: 'v0.1.0' } });
  assert.equal(p.ah(['identidade', 'instalar'], { cwd: wt }).codigo, 0);
  fs.symlinkSync(os.tmpdir(), path.join(wt, 'fora'));
  const r = p.ah(['identidade', 'cores', 'fora'], { cwd: wt });
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /fora do projeto/);
});
