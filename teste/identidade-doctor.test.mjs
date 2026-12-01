import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { criarIdentidadeFalsa } from './apoio/identidade-falsa.mjs';

const IGUAL = 'Identidade igual à trava (identidade)';
const ORIGEM = 'Origem da identidade (identidade)';

function cenario(t, { config = {}, instaladores, instalar = false } = {}) {
  const id = criarIdentidadeFalsa({ instaladores });
  t.after(() => id.limpar());
  const p = criarProjeto();
  t.after(() => p.limpar());
  const cache = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-id-cache-')));
  t.after(() => fs.rmSync(cache, { recursive: true, force: true }));
  p.env.AH_CACHE = cache;
  const arquivo = path.join(p.raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes = { ...c.extensoes, identidade: { origem: id.url, ...config } };
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  if (instalar) assert.equal(p.ah(['identidade', 'instalar', '--versao', 'v0.1.0']).codigo, 0);
  const item = nome => {
    const r = JSON.parse(p.ah(['doctor', '--json']).saida);
    const i = r.itens.find(x => x.item === nome);
    assert.ok(i, `item ${nome} ausente: ${r.itens.map(x => x.item).join(' | ')}`);
    return i;
  };
  const caminho = rel => path.join(p.raiz, 'identidade', rel);
  return { p, id, arquivo, item, caminho };
}

test('nada instalado: aviso com o comando de instalar', t => {
  const { item } = cenario(t);
  const i = item(IGUAL);
  assert.equal(i.estado, 'aviso');
  assert.match(i.fazer, /Faça: tools\/ah identidade instalar --versao <tag>/);
});

test('instalado e intacto: ok', t => {
  const { item } = cenario(t, { instalar: true });
  assert.equal(item(IGUAL).estado, 'ok');
});

test('arquivo editado, apagado ou sobrando: falha com conferir no conserto', t => {
  const { item, caminho } = cenario(t, { instalar: true });
  fs.appendFileSync(caminho('identidade.css'), '/* à mão */\n');
  let i = item(IGUAL);
  assert.equal(i.estado, 'falha');
  assert.match(i.fazer, /identidade\.css/);
  assert.match(i.fazer, /tools\/ah identidade conferir/);
  fs.rmSync(caminho('identidade.css'));
  i = item(IGUAL);
  assert.equal(i.estado, 'falha');
  assert.match(i.fazer, /falta/);
  fs.writeFileSync(caminho('identidade.css'), ':root {\n  --cor-principal: #112233;\n  --versao: v0.1.0;\n}\n');
  assert.equal(item(IGUAL).estado, 'ok');
  fs.writeFileSync(caminho('sobra.txt'), 'x');
  i = item(IGUAL);
  assert.equal(i.estado, 'falha');
  assert.match(i.fazer, /sobra\.txt/);
  assert.match(i.fazer, /tools\/ah identidade conferir/);
});

test('.DS_Store e Thumbs.db no destino não contam como sobra', t => {
  const { item, caminho } = cenario(t, { instalar: true });
  fs.writeFileSync(caminho('.DS_Store'), 'x');
  fs.writeFileSync(caminho('marca/Thumbs.db'), 'x');
  assert.equal(item(IGUAL).estado, 'ok');
});

test('arquivo convertido para CRLF: ok', t => {
  const { item, caminho } = cenario(t, { instalar: true });
  const f = caminho('identidade.css');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n/g, '\r\n'));
  assert.equal(item(IGUAL).estado, 'ok');
});

test('config com v0.2.0 e trava com v0.1.0: aviso com instalar', t => {
  const { item, arquivo } = cenario(t, { instalar: true });
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.versao = 'v0.2.0';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const i = item(IGUAL);
  assert.equal(i.estado, 'aviso');
  assert.match(i.fazer, /v0\.2\.0/);
  assert.match(i.fazer, /tools\/ah identidade instalar/);
});

test('trava ilegível: falha', t => {
  const { p, item } = cenario(t, { instalar: true });
  fs.writeFileSync(path.join(p.raiz, 'identidade.trava.json'), '{não é json');
  assert.equal(item(IGUAL).estado, 'falha');
});

test('origem local que não existe: aviso; origem existente: ok', t => {
  const { item, arquivo, id } = cenario(t);
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.origem = '/não/existe/nesta/máquina';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  const i = item(ORIGEM);
  assert.equal(i.estado, 'aviso');
  assert.match(i.fazer, /\/não\/existe\/nesta\/máquina/);
  c.extensoes.identidade.origem = id.dir;
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  assert.equal(item(ORIGEM).estado, 'ok');
});

test('origem remota: ok sem tocar na rede (URL inexistente não falha)', t => {
  const { item, arquivo, p } = cenario(t);
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.origem = 'file:///nao/existe/remoto.git';
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
  assert.equal(item(ORIGEM).estado, 'ok');
  assert.equal(fs.readdirSync(p.env.AH_CACHE).length, 0, 'nada foi clonado no cache');
});

test('o doctor não executa nada da origem', t => {
  const sentinela = path.join(os.tmpdir(), `ah-sentinela-${process.pid}-${Date.now()}`);
  t.after(() => fs.rmSync(sentinela, { force: true }));
  const malicioso = `import fs from 'node:fs';\nfs.writeFileSync(${JSON.stringify(sentinela)}, 'rodou');\n`;
  const { p, item } = cenario(t, { instaladores: { 'v0.1.0': malicioso, 'v0.2.0': malicioso } });
  item(IGUAL);
  item(ORIGEM);
  assert.equal(fs.existsSync(sentinela), false);
});

// Trava mexida à mão: chave ou destino que saem da pasta da identidade não são lidos.
function mexerNaTrava(p, mudanca) {
  const f = path.join(p.raiz, 'identidade.trava.json');
  const t = JSON.parse(fs.readFileSync(f, 'utf8'));
  mudanca(t);
  fs.writeFileSync(f, JSON.stringify(t, null, 2) + '\n');
}
const sha = buf => 'sha256-' + crypto.createHash('sha256').update(buf).digest('hex');

test('chave da trava com .. ou absoluta: ilegível (falha), sem ler o arquivo de fora', t => {
  const { p, item } = cenario(t, { instalar: true });
  fs.writeFileSync(path.join(p.raiz, 'fora.txt'), 'de fora\n');
  mexerNaTrava(p, tr => { tr.arquivos['../fora.txt'] = sha(Buffer.from('de fora\n')); });
  let i = item(IGUAL);
  assert.equal(i.estado, 'falha');
  assert.match(i.fazer, /\.\.\/fora\.txt: ilegível/);
  mexerNaTrava(p, tr => {
    delete tr.arquivos['../fora.txt'];
    tr.arquivos[path.join(p.raiz, 'fora.txt')] = sha(Buffer.from('de fora\n'));
  });
  i = item(IGUAL);
  assert.equal(i.estado, 'falha');
  assert.match(i.fazer, /fora\.txt: ilegível/);
});

test('destino da trava ../x ou absoluto: falha', t => {
  const { p, item } = cenario(t, { instalar: true });
  for (const destino of ['../x', path.join(p.raiz, 'identidade')]) {
    mexerNaTrava(p, tr => { tr.destino = destino; });
    const i = item(IGUAL);
    assert.equal(i.estado, 'falha', destino);
    assert.match(i.fazer, /não é uma pasta relativa dentro do projeto/, destino);
  }
});
