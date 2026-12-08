// O documento explicativo da identidade visual (docs/referencia/identidade-visual.md) e quem aponta para ele: o
// guia, o README, o método, as duas skills e o mapa do AGENTS.md. O documento explica e decide; o procedimento,
// com os comandos, é do passo 6 do README, e o dia a dia, da skill identidade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arquivosDaCopia } from '../nucleo/lib/copia.mjs';
import { criarProjeto } from './apoio/repo.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const DOC = 'docs/referencia/identidade-visual.md';
const NO_PROJETO = '.harness/nucleo/docs/referencia/identidade-visual.md';
const TITULO_DO_PASSO = 'Identidade visual: criar ou referenciar (projeto com interface)';

const titulos = texto => texto.split('\n').filter(l => /^#{1,3} /.test(l));

test('o documento existe e entra na cópia do núcleo que o init leva ao projeto', t => {
  assert.ok(fs.existsSync(path.join(RAIZ, DOC)), `falta ${DOC}`);
  assert.ok(arquivosDaCopia(RAIZ).arquivos.some(a => a.rel === 'docs/referencia/identidade-visual.md'), 'fora da lista da cópia');
  const p = criarProjeto();
  t.after(() => p.limpar());
  assert.equal(fs.readFileSync(path.join(p.raiz, NO_PROJETO), 'utf8'), ler(DOC));
});

test('o documento cobre criar e referenciar, ao lado do projeto, a v0.1.0, o versoes e o "sim"', () => {
  const doc = ler(DOC);
  const h = titulos(doc).join('\n');
  assert.match(h, /^## .*[Cc]riar/m, 'seção de criar');
  assert.match(h, /^## .*[Rr]eferenciar/m, 'seção de referenciar');
  assert.match(doc, /ao lado do projeto/i);
  assert.match(doc, /nunca dentro/);
  assert.match(doc, /`v0\.1\.0`/);
  assert.match(doc, /`tools\/ah identidade versoes`/);
  assert.match(doc, /"sim"/);
  assert.match(doc, /https:\/\/github\.com\/elderbernardiifsul\/agent-harness-identidade/);
  assert.match(doc, /identidade\.trava\.json/);
  assert.match(doc, /trocar-a-identidade\.md/);
  assert.match(doc, /docs\/interface\.md/);
  assert.match(doc, /docs\/normas\//);
  assert.match(doc, /`tools\/ah identidade cores`/);
  assert.match(doc, /checkout principal/);
  assert.match(doc, /merge da frente/);
});

test('o documento explica e aponta: sem as linhas de comando do passo 6 e sem copiar a tabela de recusas', () => {
  const doc = ler(DOC);
  for (const proibido of [/gh repo create/, /--template/, /git clone/, /git tag -l/, /xargs git tag -d/, /git remote remove/, /git push origin/, /gh auth setup-git/]) {
    assert.doesNotMatch(doc, proibido, `o comando ${proibido} é do passo 6 do README`);
  }
  assert.ok(doc.includes(TITULO_DO_PASSO), 'aponta para o passo 6 pelo título');
  assert.ok(doc.includes('Instalar num projeto (instruções para o agente)'));
  assert.match(doc, /skill `identidade`/);
  assert.match(doc, /comandos\.md/);
  assert.ok(!doc.includes('| Recusa | Faça |'), 'a tabela das recusas fica em comandos.md');
  assert.doesNotMatch(doc, /\/home\/|\/Users\/|C:\\\\Users/);
});

test('o guia põe a tarefa na sequência, depois de instalar e antes da primeira sessão, e a seção das extensões só aponta', () => {
  const g = ler('docs/guia/comecar.md');
  const linhas = g.split('\n');
  const instalar = linhas.indexOf('## 1. Instalar o harness e o método');
  const primeira = linhas.findIndex(l => /^## \d+\. Abrir a primeira sessão$/.test(l));
  const tarefa = linhas.findIndex(l => /^## \d+\. .*identidade visual/i.test(l));
  assert.ok(instalar >= 0 && tarefa > instalar && tarefa < primeira, 'a tarefa vem logo depois de instalar e antes da primeira sessão');
  const secao = linhas.slice(tarefa, linhas.findIndex((l, j) => j > tarefa && l.startsWith('## '))).join('\n');
  assert.match(secao, /quero uma identidade visual para este projeto/i);
  assert.match(secao, /a identidade do projeto está em <URL>/i);
  assert.match(secao, /identidade-visual\.md/);
  const ext = g.slice(g.indexOf('Ligar as extensões opcionais'));
  const fimExt = ext.indexOf('\n## ');
  const extensoes = ext.slice(0, fimExt < 0 ? undefined : fimExt);
  assert.doesNotMatch(extensoes, /quero uma identidade visual/i, 'a seção das extensões aponta, não repete');
  assert.match(extensoes, /identidade/);
});

test('o README: o parágrafo de "Iniciar um projeto" e o passo 6 apontam para o documento', () => {
  const readme = ler('README.md');
  const iniciar = readme.slice(readme.indexOf('\n## Usar o harness depois da instalação'), readme.indexOf('\n## Laboratório'));
  const paragrafo = iniciar.split('\n\n').find(p => p.includes('identidade-visual.md'));
  assert.ok(paragrafo, '"Iniciar um projeto" sem o parágrafo da identidade');
  assert.match(paragrafo, /passo 6/);
  const i = readme.indexOf(`\n6. **${TITULO_DO_PASSO}.**`);
  assert.ok(i > 0, 'o passo 6 com o título novo');
  const passo6 = readme.slice(i, readme.indexOf('\n7. ', i));
  assert.match(passo6, /docs\/referencia\/identidade-visual\.md/);
  assert.ok(readme.includes('- Identidade: ensaiada com o Claude Code em 27/11/2026 no caso sem `gh` (repositório criado do modelo publicado, instalado, `conferir` 0, `doctor` sem falha). Não foram ensaiados o `gh repo create --template`, a origem privada nem o Codex e o OpenCode.'));
  assert.ok(!readme.includes('o modelo não estava acessível'), 'a linha antiga do limite saiu');
});

test('o método sugere a tarefa antes da tela, sem recusar, e aponta para o documento no projeto', () => {
  const metodo = ler('nucleo/extensoes/metodo/modelos/metodo.md');
  const linhas = metodo.split('\n');
  const i = linhas.indexOf('## Triagem antes da trilha');
  const fim = linhas.findIndex((l, j) => j > i && l.startsWith('#'));
  const linha = linhas.slice(i, fim).find(l => l.includes('identidade'));
  assert.ok(linha, '"Antes da trilha" sem a linha da identidade');
  assert.ok(linha.includes(`\`${NO_PROJETO}\``), linha);
  assert.match(linha, /tela/);
  assert.match(linha, /criar ou referenciar/);
  assert.match(linha, /`preparar-projeto`/);
  assert.match(linha, /`identidade`/);
  assert.match(linha, /[Ss]ugir/);
  assert.match(linha, /[Rr]egistre/);
  assert.doesNotMatch(linha, /recus|bloque/i, 'o método sugere; só as travas recusam');
  const opcional = linhas.find(l => l.startsWith('- **Identidade visual**'));
  assert.ok(opcional, 'a linha de "Extensões opcionais"');
  assert.doesNotMatch(opcional, /recus|bloque/i);
  assert.match(opcional, /Triagem antes da trilha/);
});

test('a skill preparar-projeto cobre referenciar, aponta para o documento e procura o README primeiro na origem registrada', () => {
  const skill = ler('nucleo/extensoes/metodo/skills/preparar-projeto/SKILL.md');
  const descricao = skill.match(/^description: (.*)$/m)[1];
  assert.match(descricao, /a identidade do projeto está em <URL>/);
  assert.ok(skill.includes(`\`${NO_PROJETO}\``));
  const ordem = [...skill.matchAll(/^(\d)\. (.*)$/gm)].map(m => m[2]);
  assert.equal(ordem.length, 3, 'três lugares, em ordem');
  assert.match(ordem[0], /origem\.json/, 'primeiro, a origem que o projeto registrou na instalação');
  assert.match(ordem[0], /campo clone/);
  assert.match(ordem[1], /XDG_CACHE_HOME/, 'depois, a cache');
  assert.match(ordem[2], /https:\/\/github\.com\/elderbernardiifsul\/agent-harness/, 'por fim, o GitHub');
  assert.ok(skill.includes(TITULO_DO_PASSO));
});

test('a skill identidade, o trecho do método no AGENTS.md e o mapa da raiz apontam para o documento', () => {
  assert.ok(ler('nucleo/extensoes/metodo/skills/identidade/SKILL.md').includes(`\`${NO_PROJETO}\``));
  assert.ok(ler('nucleo/extensoes/metodo/modelos/agents-metodo.md').includes(`\`${NO_PROJETO}\``));
  assert.match(ler('AGENTS.md'), /^\| [^\n]*`docs\/referencia\/identidade-visual\.md`[^\n]*\|/m);
});

// Revisão de 8cb177f: a tarefa é do checkout principal; uma regra num lugar só.
test('a tarefa se faz no checkout principal: o documento diz por quê, e o README, o método e a preparar-projeto apontam', () => {
  const doc = ler(DOC);
  const i = doc.indexOf('\n## Onde fazer a tarefa\n');
  assert.ok(i > 0, 'falta a seção "Onde fazer a tarefa"');
  const s = doc.slice(i, doc.indexOf('\n## ', i + 4));
  assert.match(s, /checkout principal, no ramo de integração/);
  assert.match(s, /comando desconhecido/);
  assert.match(s, /`tools\/ah metodo instalar`[^.]*age sempre no checkout principal/);
  assert.match(s, /O `tools\/ah doctor` confere só o checkout principal\. Até o merge da frente/);
  assert.doesNotMatch(doc, /Checkout principal e frente/);
  assert.doesNotMatch(doc, /isso não é defeito/);
  const readme = ler('README.md');
  const passo6 = readme.slice(readme.indexOf(`\n6. **${TITULO_DO_PASSO}.**`), readme.indexOf('\n7. **'));
  const linhaMetodo = ler('nucleo/extensoes/metodo/modelos/metodo.md').split('\n').find(l => l.includes(NO_PROJETO));
  const preparar = ler('nucleo/extensoes/metodo/skills/preparar-projeto/SKILL.md');
  for (const [nome, texto] of [['README, passo 6', passo6], ['metodo.md', linhaMetodo], ['preparar-projeto', preparar]]) {
    assert.match(texto, /checkout principal[^\n]*"Onde fazer a tarefa"/, nome);
  }
});

test('referenciar: tag e documentos num clone ao lado do projeto, nunca no cache; a pergunta vem sempre', () => {
  const doc = ler(DOC);
  assert.match(doc, /nunca no clone que o harness guarda no cache[^\n]*`--force --prune`/);
  assert.match(doc, /Pergunte sempre, mesmo depois de "quero uma identidade visual para este projeto"/);
  assert.match(doc, /`\.\.\/<pasta do projeto>-identidade`/);
  assert.match(doc, /não é uma tag do modelo/);
  const readme = ler('README.md');
  const existente = readme.slice(readme.indexOf('**Repositório que já existe.**'), readme.indexOf('**No projeto.**'));
  assert.match(existente, /`git clone <URL>` na pasta que contém a do projeto/);
});

test('uma regra num lugar só: o documento aponta para a skill e para comandos.md, e é curto', () => {
  const doc = ler(DOC);
  const h = titulos(doc);
  assert.ok(h.includes('## Atualizar e escrever interface'));
  for (const fora of ['## Atualizar para uma versão nova', '## Escrever interface']) assert.ok(!h.includes(fora), fora);
  assert.doesNotMatch(doc, /mais de uma aplicação/);
  assert.doesNotMatch(doc, /<projeto>-identidade/);
  assert.doesNotMatch(doc, /Ana Souza|Carla/, 'sem nomes que o documento não usa');
  assert.match(doc, /Quando parar e relatar: passo 8 do README/);
  assert.match(doc, /seção "O que `dist\/` contém" do README do repositório de identidade/);
  assert.match(doc, /`extensoes\.metodo\.agentes`/);
  assert.ok(doc.split('\n').length <= 100, `documento com ${doc.split('\n').length} linhas`);
});
