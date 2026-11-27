import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

function cenario(t, { config = {}, ...opcoes } = {}) {
  const id = criarIdentidadeFalsa(opcoes);
  t.after(() => id.limpar());
  const p = criarProjeto();
  t.after(() => p.limpar());
  const cache = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-cache-')));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-tmp-')));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  Object.assign(p.env, { AH_CACHE: cache, TMPDIR: tmp, TMP: tmp, TEMP: tmp });
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { ...c.extensoes, identidade: { origem: id.url, ...config } };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const gravar = (rel, texto) => {
    fs.mkdirSync(path.dirname(path.join(p.raiz, rel)), { recursive: true });
    fs.writeFileSync(path.join(p.raiz, rel), texto);
  };
  return { p, id, gravar, sobras: () => fs.readdirSync(tmp).filter(n => n.startsWith('ah-identidade-ferramenta-')) };
}

function instalada(t, opcoes) {
  const c = cenario(t, opcoes);
  const r = c.p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']);
  assert.equal(r.codigo, 0, r.erro);
  return c;
}

test('cores: cor escrita à mão sai com código 1 e arquivo:linha', t => {
  const { p, gravar, sobras } = instalada(t);
  gravar('src/app.css', 'a { color: red; }\nb { color: #ff8800; }\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /src\/app\.css:2/);
  assert.equal(sobras().length, 0, 'a pasta temporária da ferramenta foi apagada');
});

test('cores: o destino da identidade não conta, e o projeto limpo dá 0', t => {
  const { p, gravar } = instalada(t);
  assert.match(fs.readFileSync(path.join(p.raiz, 'identidade', 'identidade.css'), 'utf8'), /#112233/);
  gravar('src/app.css', 'a { color: var(--cor-principal); }\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 0, r.erro + r.saida);
});

test('cores: o destino da config também é ignorado', t => {
  const { p, gravar } = cenario(t, { config: { destino: 'ui/marca' } });
  assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  gravar('src/app.css', 'a { color: var(--cor-principal); }\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 0, r.erro + r.saida);
});

test('cores <pasta> limita a conferência à pasta', t => {
  const { p, gravar } = instalada(t);
  gravar('src/app.css', 'a { color: var(--cor-principal); }\n');
  gravar('lib/velho.css', 'a { color: #ff8800; }\n');
  assert.equal(p.ah(['identidade', 'cores', 'src']).codigo, 0);
  const r = p.ah(['identidade', 'cores', 'lib']);
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /velho\.css:1/);
});

test('cores: pasta que não existe, fora do projeto ou argumento a mais recusam', t => {
  const { p } = instalada(t);
  for (const args of [['nao-existe'], ['..'], ['a', 'b'], ['--x']]) {
    const r = p.ah(['identidade', 'cores', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, /Faça: /);
  }
});

test('cores sem versão instalada nem na config recusa e manda instalar', t => {
  const { p, sobras } = cenario(t);
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Faça: tools\/ah identidade instalar --versao/);
  assert.equal(sobras().length, 0);
});

test('cores usa a versão da config quando não há trava', t => {
  const { p, gravar } = cenario(t, { config: { versao: 'v0.2.0' } });
  gravar('src/app.css', 'a { color: #ff8800; }\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.saida, /src\/app\.css:1/);
});

test('cores: a versão travada que sumiu da origem recusa', t => {
  const { p } = cenario(t, { config: { versao: 'v9.9.9' } });
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /v9\.9\.9/);
  assert.match(r.erro, /Faça: tools\/ah identidade versoes/);
});

test('cores: tag sem o conferidor recusa e manda procurar uma versão do grupo que o tenha, ou trazê-lo do modelo', t => {
  const { p, sobras } = instalada(t, { semConferidor: ['v0.1.0'] });
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Recusado: .*v0\.1\.0.*não tem o conferidor/s);
  assert.match(r.erro, /o repositório de identidade é de antes dele/);
  assert.doesNotMatch(r.erro, /v0\.2\.0 do modelo/);
  assert.match(r.erro, /Faça: veja em tools\/ah identidade versoes se uma versão mais nova do grupo o tem e instale-a/);
  assert.match(r.erro, /copie o ferramentas\/conferir-cores\.mjs do modelo \(https:\/\/github\.com\/elderbernardiifsul\/agent-harness-identidade\)/);
  assert.equal(sobras().length, 0);
});

test('o conferidor falso ignora .harness, .git, node_modules e tools em qualquer nível, como o real', t => {
  const { p, gravar } = instalada(t);
  for (const pasta of ['.harness/nucleo/docs', 'node_modules/x', 'tools', 'src/node_modules', 'src/tools']) gravar(`${pasta}/a.css`, 'a { color: #ff8800; }\n');
  const r = p.ah(['identidade', 'cores']);
  assert.equal(r.codigo, 0, r.saida + r.erro);
});
