// Skill identidade e os textos que a cercam: o frontmatter que o agente acha, os documentos do repositório de
// identidade para onde ela aponta, o "sim" antes de rodar código da origem, a instalação só com a extensão ligada,
// a linha do metodo.md e a seção da referência. O conteúdo é conferido no ensaio, não aqui.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { criarProjeto } from './apoio/repo.mjs';
import identidade from '../nucleo/extensoes/identidade/extensao.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXT = path.join(RAIZ, 'nucleo', 'extensoes', 'metodo');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const SKILL = 'nucleo/extensoes/metodo/skills/identidade/SKILL.md';

test('a skill identidade tem o frontmatter e a descrição com "identidade visual"', () => {
  assert.match(ler(SKILL), /^---\nname: identidade\ndescription: [^\n]*identidade visual[^\n]*\n---\n/);
});

test('a skill aponta para os documentos do repositório de identidade, sem repeti-los', () => {
  const skill = ler(SKILL);
  assert.match(skill, /trocar-a-identidade\.md/);
  assert.match(skill, /repositório de identidade estão no `AGENTS\.md` dele/);
  assert.match(skill, /docs\/normas\//);
  assert.match(skill, /https:\/\/github\.com\/elderbernardiifsul\/agent-harness-identidade/);
  // O passo a passo da criação do repositório é do README; o da troca, do trocar-a-identidade.md.
  assert.doesNotMatch(skill, /gh repo create/);
  assert.doesNotMatch(skill, /npm run gerar/);
});

test('a skill pede o "sim" do desenvolvedor antes de rodar o instalador de uma origem nova e recomenda URL', () => {
  const skill = ler(SKILL);
  // Os momentos de pedir o "sim" moram no documento da identidade; a skill aponta para ele.
  assert.match(skill, /instalador[^\n]*origem nova[^\n]*"sim"[^\n]*`\.harness\/nucleo\/docs\/referencia\/identidade-visual\.md`/);
  assert.match(skill, /URL[^\n]*caminho local|caminho local[^\n]*URL/);
  assert.match(skill, /Rodar `tools\/ah identidade instalar`, `tools\/ah identidade conferir` ou `tools\/ah identidade cores` é executar código da tag \(o instalador ou o conferidor de cores\), baixado da origem\./);
  assert.match(skill, /com a origem numa URL, a tag está no remoto/);
  assert.match(skill, /`viewBox`/);
  assert.match(skill, /as recusas e os códigos de saída: `\.harness\/nucleo\/docs\/referencia\/comandos\.md`, seção `identidade`/);
  // Onde cada comando age mora em comandos.md; a skill só aponta.
  assert.doesNotMatch(skill, /a mudança chega à `develop` pelo merge da frente/);
  assert.match(skill, /\*\*Onde age\.\*\*[^\n]*`\.harness\/nucleo\/docs\/referencia\/comandos\.md`/);
});

test('todo tools/ah identidade citado na skill é um subcomando que existe', () => {
  const uso = identidade.comandos.identidade.uso;
  const citados = [...ler(SKILL).matchAll(/tools\/ah identidade ([a-z]+)/g)].map(m => m[1]);
  assert.ok(citados.length >= 4, 'a skill cita os subcomandos');
  for (const s of citados) assert.ok(new RegExp(`\\b${s}\\b`).test(uso), `tools/ah identidade ${s} não existe (${uso})`);
  assert.doesNotMatch(ler(SKILL), /\/home\/|\/Users\/|C:\\\\Users/);
});

test('colecoes.json liga a skill identidade à extensão identidade', () => {
  const { colecoes } = JSON.parse(ler('nucleo/extensoes/metodo/colecoes.json'));
  assert.equal(colecoes['agent-harness'].skills.identidade, 'identidade');
  assert.equal(colecoes['agent-harness'].extensoes.identidade, 'identidade');
});

// metodo instalar com um colecoes.json só com as skills do harness (sem rede): a skill identidade entra nas pastas
// dos agentes com a extensão ligada e sai com ela desligada.
test('metodo instalar traz a skill identidade só com a extensão identidade ligada', t => {
  const pasta = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-identidade-skill-')));
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
  fs.cpSync(path.join(EXT, 'skills'), path.join(pasta, 'skills'), { recursive: true });
  const real = JSON.parse(fs.readFileSync(path.join(EXT, 'colecoes.json'), 'utf8'));
  fs.writeFileSync(path.join(pasta, 'colecoes.json'), JSON.stringify({ versaoDoFormato: 1, colecoes: { 'agent-harness': real.colecoes['agent-harness'] } }));
  const p = criarProjeto();
  t.after(() => p.limpar());
  p.env.AH_METODO_COLECOES = path.join(pasta, 'colecoes.json');
  p.env.AH_CACHE = path.join(pasta, 'cache');
  const configurar = extensoes => {
    const arquivo = path.join(p.raiz, '.harness', 'config.json');
    const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    c.extensoes = extensoes;
    fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
    for (const args of [['add', '-A'], ['commit', '-q', '-m', 'configura']]) assert.equal(p.git(args).codigo, 0);
  };
  const instalar = () => { const r = p.ah(['metodo', 'instalar']); assert.equal(r.codigo, 0, r.erro); return r; };
  const destinos = ['.claude/skills', '.agents/skills'];
  const agentes = ['claude-code', 'codex'];

  configurar({ metodo: { agentes } });
  instalar();
  for (const d of destinos) assert.ok(!fs.existsSync(path.join(p.raiz, d, 'identidade')), `${d} sem a extensão`);

  configurar({ metodo: { agentes }, identidade: { origem: 'https://example.test/loja-identidade.git' } });
  instalar();
  for (const d of destinos) assert.equal(fs.readFileSync(path.join(p.raiz, d, 'identidade', 'SKILL.md'), 'utf8'), ler(SKILL), d);

  configurar({ metodo: { agentes }, identidade: false });
  assert.match(instalar().saida, /Removi a skill identidade/);
  for (const d of destinos) assert.ok(!fs.existsSync(path.join(p.raiz, d, 'identidade')), `${d} com a extensão desligada`);
});

test('o metodo.md tem a linha condicional da extensão identidade', () => {
  const linha = ler('nucleo/extensoes/metodo/modelos/metodo.md').split('\n').find(l => l.startsWith('- **Identidade visual** (extensão identidade)'));
  assert.ok(linha, 'falta a linha da extensão identidade');
  assert.match(linha, /tokens/);
  assert.match(linha, /normas do repositório de identidade/);
  assert.match(linha, /As orientações de uso estão na skill `identidade`/);
  assert.match(linha, /Para ligá-la: a tarefa de criar ou referenciar a identidade, em "Triagem antes da trilha"\./);
});

test('comandos.md tem a seção identidade com os quatro subcomandos e os itens do doctor', () => {
  const texto = ler('docs/referencia/comandos.md');
  const i = texto.indexOf('\n## identidade\n');
  assert.ok(i > texto.indexOf('\n## orquestracao\n'), 'a seção identidade vem depois da orquestracao');
  const fim = texto.indexOf('\n## ', i + 4);
  const secao = texto.slice(i, fim < 0 ? undefined : fim);
  for (const s of ['ah identidade versoes', 'ah identidade instalar [--versao vN.N.N] [--forcar]', 'ah identidade conferir', 'ah identidade cores [pasta]']) {
    assert.ok(secao.includes(s), `falta ${s}`);
  }
  for (const item of ['Identidade igual à trava (identidade)', 'Origem da identidade (identidade)']) assert.ok(secao.includes(item), `falta o item ${item}`);
  assert.match(texto, /^\| `identidade` \| /m, 'a tabela das extensões tem a identidade');
  assert.ok(secao.includes('`<AH_CACHE>/identidade/<hex>`'), 'o caminho do cache com AH_CACHE');
  assert.ok(secao.includes('`<cache da plataforma>/agent-harness/identidade/<hex>`'), 'o caminho do cache sem AH_CACHE');
  assert.ok(secao.includes('`não consegui ler <arquivo>: …`'), 'a recusa da config ilegível do alvo');
  assert.doesNotMatch(secao, /tokens do modelo/);
  assert.match(secao, /o repositório de identidade é de antes dele/);
});
