// O texto do método (modelos/metodo.md), o trecho do AGENTS.md (modelos/agents-metodo.md) e as skills que eles citam.
// Convenção de escrita: código inline de uma palavra só, em minúsculas, é nome de skill (citadas.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillsCitadas, skillsConhecidas, skillsNoLugar } from '../nucleo/extensoes/metodo/citadas.mjs';
import { lerColecoes } from '../nucleo/extensoes/metodo/colecoes.mjs';
import { dirDoCache } from '../nucleo/extensoes/metodo/origem.mjs';
import { spawnSync } from 'node:child_process';
import { MARCA_FIM, MARCA_INICIO, trechoDe } from '../nucleo/extensoes/metodo/trecho.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXT = path.join(RAIZ, 'nucleo', 'extensoes', 'metodo');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const METODO = 'nucleo/extensoes/metodo/modelos/metodo.md';
const TRECHO = 'nucleo/extensoes/metodo/modelos/agents-metodo.md';

const TITULOS = [
  '# Método de trabalho',
  '## Triagem antes da trilha',
  '## Escolha da trilha',
  '## As trilhas',
  '### Um commit',
  '### Plano de partida',
  '### Spec e plano',
  '### Investigação longa',
  '## Etapas, skills e motivos',
  '## Ajustes do harness às skills',
  '## Paralelismo em dois níveis',
  '## Nível de modelo',
  '## Registros da execução por subagentes',
  '## Extensões opcionais',
  '## Segurança',
];

const titulosDe = texto => texto.split('\n').filter(l => l.startsWith('#'));
// A subseção de um título: do título até o próximo título de qualquer nível.
function secao(texto, titulo) {
  const linhas = texto.split('\n');
  const i = linhas.indexOf(titulo);
  assert.ok(i >= 0, `falta a seção ${titulo}`);
  const fim = linhas.findIndex((l, j) => j > i && l.startsWith('#'));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n');
}

function permitidas() {
  const { colecoes } = lerColecoes(path.join(EXT, 'colecoes.json'));
  return new Set([...skillsConhecidas(colecoes), ...skillsNoLugar(ler(TRECHO))]);
}
const AVISO_DA_CONVENCAO = 'cita skill que o método não instala. Código inline de uma palavra minúscula é nome de skill; escreva o resto sem código ou com barra, ponto ou espaço.';

test('skillsCitadas pega só código inline de uma palavra minúscula, fora de bloco cercado', () => {
  const texto = 'Use `writing-plans`, `tools/ah open`, `Nível: alto`, `GLOSSARY.md`, `--forcar`.\n```\n`grilling`\n```\nDepois `brainstorming` e `writing-plans`.';
  assert.deepEqual(skillsCitadas(texto), ['brainstorming', 'writing-plans']);
});

test('skillsNoLugar lê a primeira coluna da tabela das skills citadas', () => {
  const t = '| Skill citada | Quem cita | No lugar |\n|---|---|---|\n| `using-git-worktrees` | writing-plans | o worktree da frente |\n| `using-git-worktrees` | outra | de novo |\n';
  assert.deepEqual(skillsNoLugar(t), ['using-git-worktrees']);
});

test('skillsConhecidas junta as skills de todas as coleções, a do harness inclusive', () => {
  const s = skillsConhecidas({ a: { skills: { alfa: 'x' } }, 'agent-harness': { skills: { 'wiki-ingerir': 'wiki-ingerir' } } });
  assert.deepEqual([...s].sort(), ['alfa', 'wiki-ingerir']);
});

test('toda skill citada no metodo.md e no trecho do AGENTS.md existe em colecoes.json ou na tabela "No lugar"', () => {
  const ok = permitidas();
  for (const arquivo of [METODO, TRECHO]) {
    assert.deepEqual(skillsCitadas(ler(arquivo)).filter(s => !ok.has(s)), [], `${arquivo} ${AVISO_DA_CONVENCAO}`);
  }
});

test('o metodo.md tem as seções na ordem', () => {
  assert.deepEqual(titulosDe(ler(METODO)), TITULOS);
});

test('cada trilha diz as skills que entram nela', () => {
  const texto = ler(METODO);
  const esperadas = {
    '## Triagem antes da trilha': ['to-tickets', 'triage'],
    '### Um commit': ['systematic-debugging', 'test-driven-development', 'verification-before-completion'],
    '### Plano de partida': ['executing-plans', 'requesting-code-review', 'subagent-driven-development', 'systematic-debugging', 'test-driven-development', 'verification-before-completion', 'writing-plans'],
    '### Spec e plano': ['arquitetura', 'brainstorming', 'domain-modeling', 'grilling', 'writing-plans'],
    '### Investigação longa': ['grilling', 'prototype', 'research', 'wayfinder'],
  };
  for (const [titulo, skills] of Object.entries(esperadas)) {
    const linha = secao(texto, titulo).split('\n').find(l => /^(- )?\*\*Skills( \(o desenvolvedor chama\))?:\*\*/.test(l.trim()));
    assert.ok(linha, `${titulo} sem a linha **Skills:**`);
    assert.deepEqual(skillsCitadas(linha), skills, titulo);
  }
});

test('as skills das extensões só aparecem como "quando a extensão estiver ligada"', () => {
  const { colecoes } = lerColecoes(path.join(EXT, 'colecoes.json'));
  const daExtensao = colecoes['agent-harness'].extensoes;
  const texto = ler(METODO);
  for (const [skill, ext] of Object.entries(daExtensao)) {
    for (const linha of texto.split('\n').filter(l => skillsCitadas(l).includes(skill))) {
      assert.match(linha, new RegExp(`extensão ${ext}`), `a linha que cita ${skill} não diz que depende da extensão ${ext}: ${linha}`);
    }
  }
  const opcionais = secao(texto, '## Extensões opcionais');
  for (const ext of ['wiki', 'orquestracao', 'ambiente', 'migracao', 'prova', 'identidade']) assert.match(opcionais, new RegExp(`\\b${ext}\\b`), `Extensões opcionais sem ${ext}`);
});

test('o metodo.md diz quando guardar e devolver os registros', () => {
  const s = secao(ler(METODO), '## Registros da execução por subagentes');
  assert.match(s, /`tools\/ah registros guardar`/);
  assert.match(s, /`tools\/ah registros devolver`/);
  assert.match(s, /antes/i);
  assert.match(s, /`tools\/ah close`/);
});

test('o metodo.md usa GLOSSARY.md, aponta em vez de repetir e é curto', () => {
  const texto = ler(METODO);
  assert.ok(texto.includes('GLOSSARY.md'));
  assert.ok(!texto.includes('CONTEXT.md'));
  assert.doesNotMatch(texto, /superpowers:|mattpocock-skills:/);
  assert.ok(texto.includes('docs/agents/sessoes-paralelas.md'));
  assert.ok(texto.includes('`tools/ah modelo <nível>`'));
  assert.match(texto, /Antes do primeiro arquivo do projeto .* abra a frente/);
  assert.match(texto, /[Ss]ó o desenvolvedor chama/);
  assert.ok(texto.split('\n').length <= 165, `metodo.md com ${texto.split('\n').length} linhas`);
});

test('o trecho do AGENTS.md aponta para o metodo.md, pede a trilha e continua curto', () => {
  const t = ler(TRECHO);
  assert.ok(t.includes('`docs/agents/metodo.md`'));
  assert.match(t, /escolha a trilha antes de começar/i);
  assert.ok(t.split('\n').length <= 30, `trecho com ${t.split('\n').length} linhas`);
});

test('trechoDe devolve o trecho entre as marcas do método, ou null', () => {
  const trecho = `${MARCA_INICIO}\ncorpo\n${MARCA_FIM}`;
  assert.equal(trechoDe(`# Projeto\n\n${trecho}\n\nfim\n`), trecho);
  assert.equal(trechoDe('# Projeto sem marcas\n'), null);
  assert.equal(trechoDe(`${MARCA_INICIO}\nsem fim\n`), null);
  assert.equal(trechoDe(null), null);
});

// Arquivos comuns de uma pasta, em qualquer nível, sem .git: caminhos relativos com '/'.
function arquivosDe(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e => {
    const filho = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return e.name === '.git' ? [] : arquivosDe(dir, filho);
    return e.isFile() ? [filho] : [];
  });
}

test('toda skill citada por uma skill instalada está instalada ou na tabela "No lugar"', t => {
  const { colecoes } = lerColecoes(path.join(EXT, 'colecoes.json'));
  const ok = new Set([...skillsConhecidas(colecoes), ...skillsNoLugar(ler(TRECHO))]);
  const foraDaLista = [];
  for (const [nome, c] of Object.entries(colecoes)) {
    if (nome === 'agent-harness') continue;
    const dir = path.join(dirDoCache(process.env), nome);
    const cabeca = fs.existsSync(dir) ? spawnSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim() : '';
    if (cabeca !== c.commit) {
      t.skip(`sem a coleção ${nome} no commit fixado em ${dir}; rode tools/ah metodo instalar num projeto descartável`);
      return;
    }
    // Nome solto entre crases ou depois de barra só conta quando é skill da própria coleção ("implement" aparece em prosa).
    const daColecao = new Set(arquivosDe(dir).filter(a => a.endsWith('/SKILL.md')).map(a => a.split('/').at(-2)));
    for (const pasta of Object.values(c.skills)) {
      for (const arquivo of arquivosDe(path.join(dir, pasta))) {
        const texto = fs.readFileSync(path.join(dir, pasta, arquivo), 'utf8');
        if (texto.includes('\0')) continue;
        const citadas = new Set([...texto.matchAll(/(?:superpowers|mattpocock-skills):([a-z0-9-]+)/g)].map(m => m[1]));
        for (const re of [/`\/?([a-z0-9-]+)`/g, /(?:^|\s)\/([a-z0-9-]+)\b/gm]) {
          for (const m of texto.matchAll(re)) if (daColecao.has(m[1])) citadas.add(m[1]);
        }
        for (const s of citadas) if (!ok.has(s)) foraDaLista.push(`${s} em ${nome}/${pasta}/${arquivo}`);
      }
    }
  }
  assert.deepEqual(foraDaLista, [], 'acrescente a linha na tabela "No lugar" do agents-metodo.md ou a skill em colecoes.json');
});

// ---------------------------------------------------------------- guia "Como começar" (docs/guia/comecar.md)
const GUIA = 'docs/guia/comecar.md';
const TITULOS_DO_GUIA = [
  '# Começar a usar o agent-harness e o método',
  '## 1. Instalar o harness e o método',
  '## 2. Criar ou referenciar a identidade visual (projeto com interface)',
  '## 3. Abrir a primeira sessão',
  '## 4. Seguir as trilhas: um exemplo de cada',
  '### Um commit: o frete arredondado errado',
  '### Plano de partida: cupom de desconto',
  '### Spec e plano: pagamento parcelado',
  '### Investigação longa: venda também num marketplace',
  '## 5. Ligar as extensões opcionais',
  '## 6. Resolver falhas e recusas',
];

test('o guia tem as seções na ordem e aponta em vez de repetir', () => {
  const g = ler(GUIA);
  assert.deepEqual(titulosDe(g), TITULOS_DO_GUIA);
  const instalar = secao(g, '## 1. Instalar o harness e o método');
  assert.ok(instalar.includes('Instalar num projeto (instruções para o agente)'));
  assert.ok(!instalar.includes('metodo instalar'), 'o procedimento de instalação é do README');
  assert.ok(g.includes('docs/agents/metodo.md'));
  assert.ok(g.includes('`tools/ah doctor`'));
  for (const titulo of TITULOS_DO_GUIA.slice(5, 9)) {
    const s = secao(g, titulo);
    assert.ok(s.includes('`tools/ah open'), `${titulo} sem tools/ah open`);
    assert.ok(s.includes('`tools/ah close`'), `${titulo} sem tools/ah close`);
  }
  // A frente abre antes do primeiro arquivo (decisão do ensaio da fatia 2); a linha de partida retoma a frente com
  // --plano, que aceita o plano commitado no ramo dela (P6).
  assert.ok(g.includes('`tools/ah open cupom --plano <arquivo do plano>`'), 'a linha de partida do guia retoma com --plano');
});

test('toda skill citada no guia existe em colecoes.json ou na tabela "No lugar"', () => {
  const ok = permitidas();
  assert.deepEqual(skillsCitadas(ler(GUIA)).filter(s => !ok.has(s)), [], `${GUIA} ${AVISO_DA_CONVENCAO}`);
});

test('o README aponta para o guia logo no começo', () => {
  const readme = ler('README.md');
  const i = readme.indexOf('docs/guia/comecar.md');
  assert.ok(i >= 0 && i < readme.indexOf('\n## '), 'a linha do guia vem antes da primeira seção do README');
});

// ---------------------------------------------------------------- quem aponta para o metodo.md (revisão final, C3 e I7)
test('o que aponta para uma seção do metodo.md aponta para uma seção que existe', () => {
  const titulos = titulosDe(ler(METODO)).map(t => t.replace(/^#+\s*/, '').toLowerCase());
  const achados = [];
  const andar = rel => {
    for (const e of fs.readdirSync(path.join(RAIZ, rel), { withFileTypes: true })) {
      const filho = `${rel}/${e.name}`;
      if (e.isDirectory()) andar(filho);
      else if (/\.(mjs|md)$/.test(e.name) && filho !== METODO) {
        for (const m of ler(filho).matchAll(/docs\/agents\/metodo\.md \(([^)]+)\)/g)) achados.push([filho, m[1]]);
      }
    }
  };
  andar('nucleo');
  assert.ok(achados.length > 0, 'esperava ao menos a linha de critérios do ah modelo');
  for (const [arquivo, s] of achados) assert.ok(titulos.includes(s.toLowerCase()), `${arquivo} aponta para a seção "${s}", que o metodo.md não tem`);
  // O texto para quem executa (skill orquestrar) manda escolher a trilha pelo metodo.md.
  assert.match(ler('nucleo/extensoes/metodo/skills/orquestrar/executor.md'), /docs\/agents\/metodo\.md, escolha a trilha/);
  assert.ok(titulos.includes('escolha da trilha'));
});

test('o trecho do AGENTS.md lembra o registros guardar antes de a skill apagar o diário', () => {
  assert.match(ler(TRECHO), /`tools\/ah registros guardar`.*depois da revisão final/);
});

test('o metodo.md e o guia dizem como ligar uma extensão depois da instalação', () => {
  for (const s of [secao(ler(METODO), '## Extensões opcionais'), secao(ler(GUIA), '## 5. Ligar as extensões opcionais')]) {
    assert.match(s, /`\.harness\/config\.json`.*`tools\/ah metodo instalar`.*commit.*`tools\/ah doctor`/s);
  }
});

// ---------------------------------------------------------------- revisão da fatia 2 (orquestrador, 27/11)
test('a guarda dos registros vem depois da revisão final da skill de execução, no lugar da remoção da pasta', () => {
  const r = secao(ler(METODO), '## Registros da execução por subagentes');
  assert.match(r, /depois da revisão final/);
  assert.match(r, /em vez d[oe] .*apag|no lugar do passo em que (ela|a skill) apaga/);
  assert.ok(r.includes('`subagent-driven-development`') && r.includes('`executing-plans`'), 'a regra vale para as duas skills de execução');
  assert.doesNotMatch(r, /quando todas as tarefas do plano estiverem concluídas/);
  assert.match(ler(TRECHO), /depois da revisão final/);
  const plano = secao(ler(GUIA), '### Plano de partida: cupom de desconto');
  assert.ok(plano.indexOf('`tools/ah registros guardar`') > plano.indexOf('revisão final'), 'no guia, o guardar vem na revisão final');
  assert.doesNotMatch(plano, /→ `requesting-code-review` →/);
});

test('integrar e fechar aponta para a sessoes-paralelas em vez de repetir', () => {
  for (const arquivo of [METODO, TRECHO, GUIA]) assert.doesNotMatch(ler(arquivo), /merge na base/i, arquivo);
  for (const arquivo of [METODO, GUIA]) assert.ok(ler(arquivo).includes('docs/agents/sessoes-paralelas.md`, passos 4 e 5'), arquivo);
});

test('o metodo.md diz como o Codex chama as skills que só o desenvolvedor chama', () => {
  assert.ok(secao(ler(METODO), '## Triagem antes da trilha').includes('`$triage`'));
});

test('o protótipo vai numa frente própria que nunca entra no ramo de integração', () => {
  assert.match(secao(ler(METODO), '## Ajustes do harness às skills'), /protótipo.*frente própria.*nunca entra no ramo de integração/s);
});

test('o trecho do AGENTS.md manda rodar o doctor no começo da sessão', () => {
  assert.match(ler(TRECHO), /começo da sessão.*`tools\/ah doctor`|`tools\/ah doctor`.*começo da sessão/);
});

// ---------------------------------------------------------------- revisão do texto pelo autor (01/12)
// "Desenvolvedor", e não "dev", que também é nome de ramo (decisão do autor, 04/12/2026).
const TEXTOS_DO_PROJETO = () => [
  METODO, GUIA, 'docs/referencia/identidade-visual.md', 'modelos/sessoes-paralelas.md', 'modelos/agents-trecho.md',
  ...fs.readdirSync(path.join(EXT, 'skills'), { recursive: true })
    .filter(f => f.endsWith('.md')).map(f => `nucleo/extensoes/metodo/skills/${f.split(path.sep).join('/')}`),
];
test('os textos que o projeto recebe chamam a pessoa de desenvolvedor, sem dev, humano nem aluno', () => {
  for (const arquivo of TEXTOS_DO_PROJETO()) {
    const prosa = ler(arquivo).replace(/`[^`\n]*`/g, '');
    assert.doesNotMatch(prosa, /\bhumano|\baluno|(?<![\/\w-])dev(?![\/\w-])/i, arquivo);
  }
  const instalar = secao(ler('README.md'), '## Instalar num projeto (instruções para o agente)');
  assert.doesNotMatch(instalar.replace(/`[^`\n]*`/g, ''), /\bhumano|\baluno/i, 'README, Instalar num projeto');
});

test('o metodo.md chama de ramo de integração o ramo onde as frentes entram', () => {
  const texto = ler(METODO);
  assert.match(texto, /ramo de integração[^\n]*`git\.base`/);
  assert.doesNotMatch(texto.replace(/`[^`\n]*`/g, ''), /\bramo base\b|\b(na|da|a|à) base\b/i);
});

test('o metodo.md diz como o OpenCode chama as skills que só o desenvolvedor chama', () => {
  assert.match(secao(ler(METODO), '## Triagem antes da trilha'), /OpenCode/);
});

test('complexidade detectada: o agente pede o wayfinder, que o grilling não chama', () => {
  const s = secao(ler(METODO), '## Triagem antes da trilha');
  assert.match(s, /\*\*Complexidade detectada/);
  assert.match(s, /`grilling` não chama o `wayfinder`/);
});

test('na Spec e plano, o grilling vem antes, e o brainstorming parte das decisões registradas', () => {
  const s = secao(ler(METODO), '### Spec e plano');
  assert.ok(s.indexOf('`grilling`') < s.indexOf('`brainstorming`'), 'grilling antes de brainstorming');
  assert.match(s, /`brainstorming`[^\n]*decisões/);
  assert.match(s, /frente já está aberta/);
});

test('as etapas trazem o motivo e não prometem uma skill por etapa', () => {
  const texto = ler(METODO);
  assert.doesNotMatch(texto, /Uma etapa, uma skill/);
  assert.ok(secao(texto, '## Etapas, skills e motivos').includes('| Por que existe |'));
});

test('o guia citado pelo metodo.md é a cópia instalada no projeto', () => {
  const texto = ler(METODO);
  assert.ok(texto.includes('`.harness/nucleo/docs/guia/comecar.md`'));
  assert.doesNotMatch(texto, /github\.com/);
});

test('a identidade é exceção declarada à frente e fica desligada até o desenvolvedor aceitar', () => {
  const texto = ler(METODO);
  assert.match(secao(texto, '## Triagem antes da trilha'), /desligada até o desenvolvedor aceitar/);
  assert.match(secao(texto, '## Escolha da trilha'), /exceção/);
});

// O grilling não grava nada: as decisões ficam na conversa até o agente registrá-las (decisão do autor, 04/12/2026).
test('o grilling e o wayfinder levantam requisitos, e o brainstorming prepara a spec', () => {
  const tabela = secao(ler(METODO), '## Etapas, skills e motivos');
  const linha = nome => tabela.split('\n').find(l => l.startsWith('|') && l.split('|')[2].includes(`\`${nome}\``));
  assert.match(linha('grilling'), /levantamento de requisitos/i);
  assert.match(linha('wayfinder'), /levantamento de requisitos/i);
  assert.match(linha('brainstorming'), /preparação da spec/i);
});

test('as decisões do grilling são registradas pelo agente, e o desenvolvedor sabe que elas ficam só na conversa', () => {
  const texto = ler(METODO);
  const spec = secao(texto, '### Spec e plano');
  assert.match(spec, /`grilling` não grava nada/);
  assert.match(spec, /ticket da frente/);
  const ajustes = secao(texto, '## Ajustes do harness às skills');
  assert.match(ajustes, /`grilling`[^\n]*não grava nada/);
  const tabela = secao(texto, '## Etapas, skills e motivos');
  const linhaGrilling = tabela.split('\n').find(l => l.startsWith('|') && l.split('|')[2].includes('`grilling`'));
  assert.match(linhaGrilling, /só na conversa/);
  const guia = secao(ler(GUIA), '### Spec e plano: pagamento parcelado');
  assert.match(guia, /só na conversa/);
});

test('o to-tickets não serve para gravar as decisões do grilling', () => {
  const texto = ler(METODO);
  assert.match(secao(texto, '## Triagem antes da trilha'), /`to-tickets`[^\n]*não grava decisões/);
  assert.match(secao(texto, '### Spec e plano'), /não do `to-tickets`/);
});

test('o brainstorming recebe a lista dos lugares onde estão as decisões', () => {
  const passo = secao(ler(METODO), '### Spec e plano').split('\n').find(l => l.includes('`brainstorming`'));
  for (const lugar of ['ticket da frente', '`wayfinder`', '`docs/adr/`', '`GLOSSARY.md`', '`docs/research/`']) {
    assert.ok(passo.includes(lugar), `o passo do brainstorming não cita ${lugar}`);
  }
});

test('a triagem e a tabela de etapas tratam a entrada de desenvolvedor novo', () => {
  const texto = ler(METODO);
  const triagem = secao(texto, '## Triagem antes da trilha').split('\n').find(l => l.startsWith('- **Desenvolvedor novo no projeto:**'));
  assert.ok(triagem, 'falta o item Desenvolvedor novo no projeto na triagem');
  assert.ok(triagem.includes('`onboarding`'), triagem);
  assert.ok(triagem.includes('docs/onboarding/README.md'), triagem);
  assert.match(triagem, /Plano de partida/);
  const tabela = secao(texto, '## Etapas, skills e motivos');
  const linha = tabela.split('\n').find(l => l.startsWith('| Entrada de desenvolvedor novo |'));
  assert.ok(linha, 'falta a linha Entrada de desenvolvedor novo');
  const colunas = linha.split('|').slice(1, -1).map(c => c.trim());
  assert.equal(colunas.length, 4, linha);
  assert.ok(colunas.every(c => c.length > 0), linha);
  assert.deepEqual(skillsCitadas(colunas[1]), ['documentar', 'onboarding', 'research']);
  assert.ok(colunas[2].includes('docs/onboarding/') && colunas[2].includes('docs/research/onboarding/'), linha);
  // A linha do guia é achada pelo começo dela, e não pela primeira que cita a skill.
  const guia = secao(ler(GUIA), '## 3. Abrir a primeira sessão').split('\n').find(l => l.startsWith('- quando uma pessoa vai entrar no projeto'));
  assert.ok(guia, 'o guia não tem a linha da pessoa que entra no projeto na primeira sessão');
  assert.ok(guia.includes('`onboarding`') && guia.includes('docs/onboarding/README.md'), guia);
});

// ---------------------------------------------------------------- achados do ensaio do onboarding (14/12)
// As skills de execução só reconhecem títulos "Task N" e exigem um teste que falha, mesmo em tarefa só de texto.
test('Plano de partida: títulos Task N, teste de tarefa só de texto e revisão do plano fora da sessão', () => {
  const plano = secao(ler(METODO), '### Plano de partida');
  const passo = n => plano.split('\n').find(l => l.trim().startsWith(`${n}. `));
  assert.match(passo(2), /título de cada tarefa como título markdown, no formato `### Task N: <nome em português>`, o único que as skills de execução reconhecem/);
  assert.match(passo(3), /[Ss]em ele na sessão, comente no ticket o caminho do plano commitado, peça a revisão por lá e não comece a execução sem a resposta/);
  assert.match(passo(4), /A sessão de execução lê a resposta no ticket antes de começar/);
  assert.match(passo(5), /[Ee]m tarefa só de texto, o teste que falha é a conferência que o projeto tiver/);
  assert.match(passo(5), /`tools\/ah doctor`[^\n]*teste de texto[^\n]*verificador de links/);
  assert.match(passo(5), /[Ss]em nenhuma, registre no plano que a tarefa é só de texto, sem inventar teste/);
});

test('o trecho do AGENTS.md leva ao dono do projeto o aviso do doctor que depende dele', () => {
  const linha = ler(TRECHO).split('\n').find(l => l.includes('**Começo da sessão.**'));
  assert.match(linha, /Leve ao dono do projeto, pelo desenvolvedor, o aviso que depende da decisão dele, como proteção de ramo e CI\. Não siga o "Faça" desse aviso por conta própria\./);
});

test('o preparar-projeto também leva ao dono do projeto o aviso do doctor que depende dele', () => {
  const linha = ler('nucleo/extensoes/metodo/skills/preparar-projeto/SKILL.md').split('\n').find(l => l.includes('Siga o "Faça" de cada item'));
  assert.match(linha, /Leve ao dono do projeto, pelo desenvolvedor, o item que depende da decisão dele, como proteção de ramo e CI\. Não siga o "Faça" desse item por conta própria\./);
});

test('a triagem do desenvolvedor novo manda registrar a resposta no ticket', () => {
  const linha = secao(ler(METODO), '## Triagem antes da trilha').split('\n').find(l => l.startsWith('- **Desenvolvedor novo no projeto:**'));
  assert.match(linha, /Registre a resposta do desenvolvedor no ticket do trabalho/);
});
