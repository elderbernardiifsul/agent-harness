import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { criarRepo, criarProjeto } from './apoio/repo.mjs';
import { VERSAO } from '../nucleo/versao.mjs';
import { listarArquivosDoNucleo, SESSOES_PUBLICADAS } from '../nucleo/comandos/init.mjs';
import { sha256DoNucleo } from '../nucleo/lib/copia.mjs';

const ler = (p, rel) => fs.readFileSync(path.join(p.raiz, rel), 'utf8');
const gravar = (p, rel, texto) => fs.writeFileSync(path.join(p.raiz, rel), texto);

test('init cria a estrutura e não faz commit', () => {
  const p = criarRepo();
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as']);
  assert.equal(r.codigo, 0, r.erro);
  for (const f of ['.harness/nucleo/bin/ah.mjs', '.harness/nucleo/MANIFEST.json', '.harness/config.json', '.harness/extensoes/.gitkeep',
    'tools/ah', 'tools/ah.cmd', 'docs/agents/sessoes-paralelas.md', 'docs/agents/historico-das-frentes.md', '.claude/settings.json',
    '.harness/nucleo/adaptadores/contrato.mjs', '.harness/nucleo/adaptadores/claude-code.mjs', '.harness/nucleo/comandos/gancho.mjs']) {
    assert.ok(fs.existsSync(path.join(p.raiz, f)), f);
  }
  assert.equal(JSON.parse(ler(p, '.harness/config.json')).projeto, 'loja');
  // Classes de pesado só como exemplo: a T6 começa desligada.
  const pesado = JSON.parse(ler(p, '.harness/config.json')).pesado;
  assert.deepEqual(pesado.classes, {});
  assert.ok(pesado._exemplo.exclusivo);
  const manifesto = JSON.parse(ler(p, '.harness/nucleo/MANIFEST.json'));
  assert.equal(manifesto.versao, VERSAO);
  assert.match(manifesto.commit, /^[0-9a-f]{40}$/);
  assert.ok(!Number.isNaN(Date.parse(manifesto.copiadoEm)));
  assert.match(r.saida, /Depois rode: tools\/ah doctor/);
  assert.equal(p.git(['log', '--oneline']).saida.trim().split('\n').length, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(p.estado, 'maquina.json'), 'utf8')), { sigla: 'as', login: 'ana-souza' });
  if (process.platform !== 'win32') assert.ok(fs.statSync(path.join(p.raiz, 'tools/ah')).mode & 0o100, 'tools/ah executável');
  assert.match(ler(p, 'tools/ah.cmd'), /\r\n/);
  assert.doesNotMatch(ler(p, 'tools/ah'), /\r/);
  assert.equal(fs.existsSync(path.join(p.raiz, '.harness/nucleo/teste')), false);
});

test('o projeto padrão é o nome da pasta em minúsculas e --teste vai para a configuração', () => {
  const p = criarRepo();
  const r = p.ah(['init', '--sigla', 'as', '--teste', 'node --test teste/']);
  assert.equal(r.codigo, 0, r.erro);
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  assert.equal(cfg.projeto, 'repo');
  assert.equal(cfg.ci.comandoDeTeste, 'node --test teste/');
});

test('init propõe a sigla pelo login quando não recebe', () => {
  const r = criarRepo().ah(['init', '--projeto', 'loja']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Sigla proposta: as\. Para trocar: ah init --sigla <outra>/);
});

test('init sem gh exige --sigla', () => {
  const p = criarRepo();
  const r = p.ah(['init', '--projeto', 'loja'], { env: { GH_FALSO_FORA: '1' } });
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /--sigla/);
  assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false);
  const ok = p.ah(['init', '--projeto', 'loja', '--sigla', 'zz'], { env: { GH_FALSO_FORA: '1' } });
  assert.equal(ok.codigo, 0, ok.erro);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(p.estado, 'maquina.json'), 'utf8')), { sigla: 'zz', login: 'local' });
});

test('init usa a sigla já gravada na máquina', () => {
  const p = criarRepo();
  p.ah(['init', '--projeto', 'loja', '--sigla', 'zz']);
  const r = p.ah(['init', '--projeto', 'loja', '--sobrescrever']);
  assert.doesNotMatch(r.saida, /Sigla proposta/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(p.estado, 'maquina.json'), 'utf8')).sigla, 'zz');
});

test('init cria develop e stage quando só existe main, sem trocar de ramo', () => {
  const p = criarRepo({ ramos: ['main'] });
  p.ah(['init', '--projeto', 'loja', '--sigla', 'as']);
  assert.match(p.git(['branch', '--list']).saida, /develop[\s\S]*stage|stage[\s\S]*develop/);
  assert.equal(p.git(['branch', '--show-current']).saida.trim(), 'main');
  assert.equal(p.git(['rev-parse', 'develop']).saida, p.git(['rev-parse', 'main']).saida);
});

test('init de novo não sobrescreve arquivo alterado nem a configuração', () => {
  const p = criarProjeto();
  fs.appendFileSync(path.join(p.raiz, 'docs/agents/sessoes-paralelas.md'), '\nminha nota');
  gravar(p, '.harness/config.json', ler(p, '.harness/config.json').replace('"loja"', '"loja2"'));
  const r = p.ah(['init']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Não sobrescrevi:[\s\S]*sessoes-paralelas\.md/);
  assert.match(ler(p, 'docs/agents/sessoes-paralelas.md'), /minha nota/);
  const r2 = p.ah(['init', '--sobrescrever']);
  assert.equal(r2.codigo, 0, r2.erro);
  assert.doesNotMatch(ler(p, 'docs/agents/sessoes-paralelas.md'), /minha nota/);
  assert.match(ler(p, '.harness/config.json'), /loja2/);
});

test('init de novo sobre uma instalação intacta sai com 0', () => {
  const p = criarProjeto();
  const r = p.ah(['init']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(p.git(['status', '--porcelain']).saida, '');
});

test('entrada hostil recusa com saída, sem criar nada', () => {
  const p = criarRepo();
  for (const args of [['--projeto', '../x'], ['--projeto', 'a/b'], ['--projeto', 'a\nb'], ['--projeto', 'a\\b'], ['--sigla', 'A1'], ['--sigla', 'a/b'],
    ['--bogus'], ['--agentes', 'outro'], ['--projeto'], ['extra']]) {
    const r = p.ah(['init', '--sigla', 'as', ...args]);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, /^Recusado: .+\nFaça: /, args.join(' '));
    assert.doesNotMatch(r.erro, /\bat .+\.mjs:\d+/);
  }
  assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false);
  assert.equal(fs.existsSync(path.join(p.raiz, 'tools')), false);
});

test('a cópia instalada num projeto sem .harness/config.json recusa rodar o init', () => {
  const p = criarProjeto();
  fs.rmSync(path.join(p.raiz, '.harness/config.json'));
  const r = spawnSync(process.execPath, [path.join(p.raiz, '.harness/nucleo/bin/ah.mjs'), 'init', '--sigla', 'as'], { cwd: p.raiz, env: p.env, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /rode o init a partir do clone do agent-harness/);
});

test('a cópia do núcleo ignora links, node_modules e testes', { skip: process.platform === 'win32' }, () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-nucleo-'));
  try {
    const fora = path.join(base, 'fora'); const nucleo = path.join(base, 'nucleo');
    fs.mkdirSync(fora); fs.mkdirSync(path.join(nucleo, 'lib'), { recursive: true }); fs.mkdirSync(path.join(nucleo, 'node_modules/x'), { recursive: true });
    fs.writeFileSync(path.join(fora, 'segredo.txt'), 's');
    fs.writeFileSync(path.join(nucleo, 'lib/a.mjs'), 'a');
    fs.writeFileSync(path.join(nucleo, 'lib/a.test.mjs'), 't');
    fs.writeFileSync(path.join(nucleo, 'node_modules/x/i.mjs'), 'n');
    fs.symlinkSync(fora, path.join(nucleo, 'lib/ligacao'));
    fs.symlinkSync(path.join(fora, 'segredo.txt'), path.join(nucleo, 'lib/s.txt'));
    const { arquivos, ignorados } = listarArquivosDoNucleo(nucleo);
    assert.deepEqual(arquivos, ['lib/a.mjs']);
    assert.deepEqual(ignorados.sort(), ['lib/ligacao', 'lib/s.txt']);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('tools/ah roda a cópia do checkout principal a partir de um worktree', { skip: process.platform === 'win32' }, () => {
  const p = criarProjeto();
  const wt = path.join(path.dirname(p.raiz), 'wt');
  assert.equal(p.git(['worktree', 'add', wt, '-b', 'feature/x']).codigo, 0);
  fs.rmSync(path.join(wt, '.harness/nucleo'), { recursive: true, force: true });
  const r = spawnSync(path.join(wt, 'tools/ah'), ['whoami'], { cwd: wt, env: p.env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Sessão sessao-t/);
});

test('tools/ah sem Node recusa com código 2', { skip: process.platform === 'win32' }, () => {
  const p = criarProjeto();
  const vazio = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-semnode-'));
  try {
    const r = spawnSync(path.join(p.raiz, 'tools/ah'), ['whoami'], { cwd: p.raiz, env: { ...p.env, PATH: vazio }, encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Recusado: o Node não foi encontrado\.\nFaça: instale o Node 22 ou mais novo e rode tools\/ah doctor/);
  } finally {
    fs.rmSync(vazio, { recursive: true, force: true });
  }
});

// ---- ganchos do Claude Code

const COMANDO = '"$CLAUDE_PROJECT_DIR"/tools/ah gancho claude-code';
const EVENTOS = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'Stop', 'SessionEnd'];
const doHarness = grupo => (grupo.hooks ?? []).filter(h => typeof h.command === 'string' && h.command.trim().endsWith('tools/ah gancho claude-code'));
const contarDoHarness = (s, ev) => (s.hooks[ev] ?? []).reduce((n, g) => n + doHarness(g).length, 0);

test('init instala os ganchos do Claude Code em .claude/settings.json', () => {
  const p = criarRepo();
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as']).codigo, 0);
  const s = JSON.parse(ler(p, '.claude/settings.json'));
  for (const ev of EVENTOS) {
    assert.equal(contarDoHarness(s, ev), 1, ev);
    const grupo = s.hooks[ev].find(g => doHarness(g).length);
    assert.deepEqual(doHarness(grupo)[0], { type: 'command', command: COMANDO });
  }
  assert.equal(s.hooks.PreToolUse[0].matcher, 'Bash|PowerShell|Edit|Write|NotebookEdit');
});

test('init mescla os ganchos sem apagar os de terceiros nem duplicar', () => {
  const p = criarRepo();
  const terceiro = { type: 'command', command: 'echo terceiro' };
  const previo = {
    permissions: { allow: ['Bash(npm test:*)'] },
    model: 'qualquer',
    hooks: {
      PreToolUse: [{ matcher: 'Bash', hooks: [terceiro] }],
      Stop: [{ hooks: [{ type: 'command', command: 'echo fim' }] }],
      Notification: [{ hooks: [{ type: 'command', command: 'echo aviso' }] }],
    },
  };
  fs.mkdirSync(path.join(p.raiz, '.claude'));
  gravar(p, '.claude/settings.json', JSON.stringify(previo, null, 2));
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as']).codigo, 0);
  const primeira = ler(p, '.claude/settings.json');
  const r = p.ah(['init']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(ler(p, '.claude/settings.json'), primeira);
  const s = JSON.parse(primeira);
  assert.deepEqual(s.permissions, previo.permissions);
  assert.equal(s.model, 'qualquer');
  assert.deepEqual(s.hooks.Notification, previo.hooks.Notification);
  assert.deepEqual(s.hooks.PreToolUse[0], { matcher: 'Bash', hooks: [terceiro] });
  assert.ok(s.hooks.Stop.some(g => g.hooks.some(h => h.command === 'echo fim')));
  for (const ev of EVENTOS) assert.equal(contarDoHarness(s, ev), 1, ev);
});

test('init atualiza a entrada antiga do harness em vez de acrescentar outra', () => {
  const p = criarRepo();
  const terceiro = { type: 'command', command: 'echo junto' };
  const previo = { hooks: { PreToolUse: [
    { matcher: 'Bash|Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: COMANDO }, terceiro] },
    { matcher: 'Read', hooks: [{ type: 'command', command: 'echo leu' }] },
  ] } };
  fs.mkdirSync(path.join(p.raiz, '.claude'));
  gravar(p, '.claude/settings.json', JSON.stringify(previo));
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as']).codigo, 0);
  const s = JSON.parse(ler(p, '.claude/settings.json'));
  assert.equal(contarDoHarness(s, 'PreToolUse'), 1);
  const nosso = s.hooks.PreToolUse.find(g => doHarness(g).length);
  assert.equal(nosso.matcher, 'Bash|PowerShell|Edit|Write|NotebookEdit');
  assert.ok(s.hooks.PreToolUse.some(g => g.matcher === 'Bash|Edit|Write|MultiEdit|NotebookEdit' && g.hooks.length === 1 && g.hooks[0].command === 'echo junto'));
  assert.ok(s.hooks.PreToolUse.some(g => g.matcher === 'Read'));
});

test('init recusa .claude/settings.json inválido sem sobrescrever nem criar nada', () => {
  const p = criarRepo();
  fs.mkdirSync(path.join(p.raiz, '.claude'));
  for (const texto of ['{ quebrado', '[]', '{"hooks": []}', '{"hooks": {"Stop": {}}}']) {
    gravar(p, '.claude/settings.json', texto);
    const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as']);
    assert.equal(r.codigo, 1, texto);
    assert.match(r.erro, /^Recusado: .*\.claude\/settings\.json.*\nFaça: /, texto);
    assert.equal(ler(p, '.claude/settings.json'), texto);
    assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false, texto);
  }
});

// ---- onda final: C1 (repositório que começa na main)
// Divide uma linha de comando impressa pelo init em argumentos (aspas duplas simples, sem escape).
const argsDaLinha = linha => [...linha.matchAll(/"([^"]*)"|(\S+)/g)].map(m => m[1] ?? m[2]);
const passosImpressos = saida => saida.split('\n').filter(l => l.startsWith('  git ')).map(l => argsDaLinha(l.trim()).slice(1));

test('C1: na main, o init manda fazer o commit no ramo de integração, e os comandos impressos funcionam', () => {
  const p = criarRepo({ ramos: ['main'] });
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Falta levar o harness para o ramo de integração develop/);
  const passos = passosImpressos(r.saida);
  assert.deepEqual(passos[0], ['switch', 'develop']);
  assert.deepEqual(passos[1].slice(0, 2), ['add', '--']);
  for (const c of ['.harness', 'tools/ah', 'tools/ah.cmd', 'docs/agents/sessoes-paralelas.md', 'docs/agents/historico-das-frentes.md', '.claude/settings.json', '.github/workflows/ah-ci.yml'])
    assert.ok(passos[1].includes(c), c);
  assert.deepEqual(passos[2], ['commit', '-m', 'chore: instala o agent-harness']);
  assert.match(r.saida, /Depois rode: tools\/ah doctor/);
  for (const args of passos) assert.equal(p.git(args).codigo, 0, args.join(' '));
  const d = p.ah(['doctor']);
  assert.match(d.saida, /^ok\s+Harness no ramo de integração/m);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
  const wt = path.join(p.env.AH_WORKTREES, 'carrinho');
  assert.ok(fs.existsSync(path.join(wt, 'tools', 'ah')));
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).saida.includes('Agora rode: tools/ah doctor'), true);
  p.limpar();
});

test('C1: já no ramo de integração o init não manda trocar; commit na main é acusado pelo doctor e recusado pelo open', () => {
  const q = criarRepo();
  const rq = q.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.doesNotMatch(rq.saida, /git switch/);
  assert.match(rq.saida, /^ {2}git add -- /m);
  q.limpar();

  const p = criarRepo({ ramos: ['main'] });
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).codigo, 0);
  assert.equal(p.git(['add', '--', '.harness', 'tools', 'docs/agents', '.claude', '.github', 'AGENTS.md', 'CLAUDE.md']).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'chore: instala o harness']).codigo, 0);
  const d = p.ah(['doctor']);
  assert.equal(d.codigo, 1);
  assert.match(d.saida, /^FALHOU\s+Harness no ramo de integração: tools\/ah e \.harness\/config\.json não estão no ramo develop.*faça o commit do harness em develop/m);
  const linhas = d.saida.split('\n');
  assert.ok(linhas.findIndex(l => l.includes('Harness no ramo de integração')) < linhas.findIndex(l => l.includes('Gancho responde')));
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 1);
  assert.match(o.erro, /Recusado: O harness ainda não está no ramo develop.*\nFaça: faça o commit do harness lá: git switch develop/);
  assert.equal(fs.existsSync(path.join(p.env.AH_WORKTREES, 'carrinho')), false);
  assert.equal(p.git(['show-ref', '--verify', '--quiet', 'refs/heads/feature/carrinho']).codigo, 1);
  // De novo o init, com tudo commitado na main: manda levar para a develop pelo merge.
  const r2 = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.deepEqual(passosImpressos(r2.saida), [['switch', 'develop'], ['merge', 'main']]);
  for (const args of passosImpressos(r2.saida)) assert.equal(p.git(args).codigo, 0, args.join(' '));
  assert.equal(p.ah(['open', 'carrinho']).codigo, 0);
  p.limpar();
});

// ---- onda final: I2 e M3 (modelos que o init copia)
const MODELOS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'modelos');
test('I2: sessoes-paralelas.md descreve só as travas que existem nesta fatia', () => {
  const t = fs.readFileSync(path.join(MODELOS, 'sessoes-paralelas.md'), 'utf8');
  for (const trava of ['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6']) assert.ok(t.includes(trava), trava);
  assert.ok(!t.includes('T7'));
  assert.match(t, /tools\/ah pesado -- <comando>/);
  assert.doesNotMatch(t, /não grava arquivos fora do worktree da própria frente|só por uma vez|pull request: `feature/);
  assert.match(t, /git merge --no-ff <prefixo><nome>/);
  // Os nomes dos ramos vêm da configuração: o texto não fixa os padrões, que valem só para quem não os mudou.
  assert.match(t, /`<base>` é o ramo de integração \(`git\.base` no `\.harness\/config\.json`, `develop` no padrão\)/);
  assert.doesNotMatch(t.replace(/`develop` no padrão|`feature\/` no padrão/g, ''), /\bdevelop\b|feature\//);
  assert.match(t, /A T0 nunca é liberada/);
});
test('M3: o cabeçalho do histórico descreve a linha que o close grava, sem confundir o doctor', async () => {
  const t = fs.readFileSync(path.join(MODELOS, 'historico-das-frentes.md'), 'utf8');
  assert.ok(t.includes('`- <data> · <id> · <nome> · @<login> · <tickets> · <resumo>`'));
  const { linhaDoHistorico, idsNoHistorico } = await import('../nucleo/lib/frente.mjs');
  const linha = linhaDoHistorico({ id: 'as-1', nome: 'carrinho', abertaPor: 'ana-souza', tickets: [1], abertaEm: '2026-11-12T10:00:00-03:00' }, 'soma', new Date());
  assert.match(linha, /^- \d{4}-\d{2}-\d{2} · as-1 · carrinho · @ana-souza · #1 · soma$/);
  // nenhuma linha do cabeçalho tem id e @login juntos (o doctor leria como choque de sigla)
  for (const l of t.split('\n')) assert.ok(!(idsNoHistorico(l, 'as').length && /@[A-Za-z0-9]/.test(l)), l);
});

// ---- Segunda onda
function repoSemCommit(t, ramo = 'main') {
  const p = criarRepo({ remoto: false });
  t.after(() => fs.rmSync(path.dirname(p.raiz), { recursive: true, force: true }));
  fs.rmSync(path.join(p.raiz, '.git'), { recursive: true, force: true });
  fs.rmSync(path.join(p.raiz, 'README.md'));
  assert.equal(p.git(['init', '-b', ramo]).codigo, 0);
  return p;
}

test('init em repositório sem nenhum commit recusa logo, com código 1, sem gravar nada', t => {
  const p = repoSemCommit(t);
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, /^Recusado: o repositório ainda não tem commit/m);
  assert.match(r.erro, /Faça: faça o primeiro commit \(git commit --allow-empty -m "começo"\) e rode ah init de novo/);
  assert.deepEqual(fs.readdirSync(p.raiz), ['.git']);
  assert.equal(fs.existsSync(path.join(p.estado, 'maquina.json')), false);
});

test('init em repositório só com a master cria develop, stage e main a partir dela e não troca de ramo', t => {
  const p = repoSemCommit(t, 'master');
  assert.equal(p.git(['commit', '--allow-empty', '-m', 'começo']).codigo, 0);
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']);
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(p.git(['branch', '--format=%(refname:short)']).saida.trim().split('\n').sort(), ['develop', 'main', 'master', 'stage']);
  assert.equal(p.git(['branch', '--show-current']).saida.trim(), 'master');
  assert.match(r.saida, /git switch develop/);
});

// ---- ponteiro para o roteiro de adaptação (fatia 4)

test('init instala no AGENTS.md o ponteiro para o roteiro, e o caminho apontado existe no projeto', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).codigo, 0);
  const texto = ler(p, 'AGENTS.md');
  assert.match(texto, /não é o Claude Code nem o Antigravity, as travas automáticas não valem até existir adaptador/);
  const apontado = /`(\.harness\/nucleo\/docs\/agentes\/README\.md)`/.exec(texto)?.[1];
  assert.ok(apontado, texto);
  assert.ok(fs.existsSync(path.join(p.raiz, apontado)), apontado);
  for (const doc of ['contrato.md', 'exemplo-claude-code.md', 'escrever-um-adaptador.md', 'provar.md']) {
    assert.ok(fs.existsSync(path.join(p.raiz, '.harness/nucleo/docs/agentes', doc)), doc);
  }
  assert.ok(fs.existsSync(path.join(p.raiz, '.harness/nucleo/docs/referencia/capacidades-por-agente.md')));
  assert.match(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).saida, /Depois rode|Agora rode/);
});

test('init acrescenta o trecho ao AGENTS.md que já existe, sem apagar nada, e não o duplica', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  gravar(p, 'AGENTS.md', '# Regras da loja\n\nTeste antes de commitar.\n');
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).codigo, 0);
  const uma = ler(p, 'AGENTS.md');
  assert.ok(uma.startsWith('# Regras da loja\n\nTeste antes de commitar.\n'), uma);
  assert.match(uma, /docs\/agentes\/README\.md/);
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).codigo, 0);
  assert.equal(ler(p, 'AGENTS.md'), uma);
  // Trecho antigo (entre as marcas) é trocado pelo atual.
  gravar(p, 'AGENTS.md', uma.replace(/(<!-- agent-harness: início[^\n]*\n)[\s\S]*?(<!-- agent-harness: fim -->)/, '$1velho\n$2'));
  assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao']).codigo, 0);
  assert.equal(ler(p, 'AGENTS.md'), uma);
});

// ---- AGENTS.md com marcas estragadas, CRLF e link (revisão da fatia 4)

const initLoja = (p, ...extra) => p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', ...extra]);
const INICIO = '<!-- agent-harness: início (o ah init reescreve este trecho; escreva fora das marcas) -->';
const FIM = '<!-- agent-harness: fim -->';

for (const [caso, texto] of [
  ['marca de fim apagada', `# Regras\n\n${INICIO}\ntrecho velho\n\nTexto do usuário que não pode sumir.\n`],
  ['duas marcas de início', `# Regras\n\n${INICIO}\nvelho 1\n${INICIO}\nTexto do usuário que não pode sumir.\n${FIM}\n`],
  ['fim antes do início', `# Regras\n\n${FIM}\nTexto do usuário que não pode sumir.\n${INICIO}\nvelho\n`],
]) {
  test(`AGENTS.md com ${caso}: não reescreve o que existe, acrescenta o trecho no fim e avisa`, t => {
    const p = criarRepo();
    t.after(() => p.limpar());
    gravar(p, 'AGENTS.md', texto);
    const r = initLoja(p);
    assert.equal(r.codigo, 0, r.erro);
    const depois = ler(p, 'AGENTS.md');
    assert.ok(depois.startsWith(texto), depois);
    assert.match(depois.slice(texto.length), /docs\/agentes\/README\.md/);
    assert.match(r.erro, /AGENTS\.md tem as marcas do harness incompletas ou repetidas[\s\S]*Faça: /);
    // De novo: não acrescenta outra vez.
    assert.equal(initLoja(p).codigo, 0);
    assert.equal(ler(p, 'AGENTS.md'), depois);
  });
}

test('AGENTS.md com CRLF mantém o fim de linha do arquivo', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  gravar(p, 'AGENTS.md', '# Regras\r\n\r\nTeste antes.\r\n');
  assert.equal(initLoja(p).codigo, 0);
  const uma = ler(p, 'AGENTS.md');
  assert.match(uma, /docs\/agentes\/README\.md/);
  assert.doesNotMatch(uma, /[^\r]\n/);
  assert.equal(initLoja(p).codigo, 0);
  assert.equal(ler(p, 'AGENTS.md'), uma);
});

test('AGENTS.md que é link simbólico: o init não o troca (nem com --sobrescrever) e diz o que fazer', { skip: process.platform === 'win32' }, t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  gravar(p, 'regras.md', '# Regras\n');
  fs.symlinkSync('regras.md', path.join(p.raiz, 'AGENTS.md'));
  const r = initLoja(p, '--sobrescrever');
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.lstatSync(path.join(p.raiz, 'AGENTS.md')).isSymbolicLink());
  assert.equal(ler(p, 'regras.md'), '# Regras\n');
  assert.match(r.erro, /AGENTS\.md é um link simbólico; não mexi nele[\s\S]*Faça: .*agents-trecho\.md/);
});

test('--teste com a configuração já existente: recusa antes de gravar e diz como mudar o comando; igual ao atual, passa', () => {
  const p = criarProjeto();
  try {
    const cfgAntes = ler(p, '.harness/config.json');
    const ciAntes = ler(p, '.github/workflows/ah-ci.yml');
    const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', '--teste', 'npm test']);
    assert.equal(r.codigo, 1, r.saida);
    assert.match(r.erro, /Recusado: .*--teste/);
    assert.match(r.erro, /Faça: .*ci\.comandoDeTeste.*\.harness\/config\.json/);
    assert.equal(ler(p, '.harness/config.json'), cfgAntes);
    assert.equal(ler(p, '.github/workflows/ah-ci.yml'), ciAntes);
    // Com o comando posto na configuração, o mesmo --teste passa e a CI sai com ele.
    const cfg = JSON.parse(cfgAntes);
    cfg.ci.comandoDeTeste = 'npm test';
    gravar(p, '.harness/config.json', `${JSON.stringify(cfg, null, 2)}\n`);
    const s = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', '--teste', 'npm test']);
    assert.equal(s.codigo, 0, s.erro);
    assert.match(ler(p, '.github/workflows/ah-ci.yml'), /'npm test'/);
  } finally {
    p.limpar();
  }
});

test('--projeto e --agentes com a configuração já existente: recusa o valor diferente antes de gravar; igual ao atual, passa', () => {
  const p = criarProjeto();
  try {
    const cfgAntes = ler(p, '.harness/config.json');
    const r = p.ah(['init', '--projeto', 'outra', '--sigla', 'as', '--sem-protecao']);
    assert.equal(r.codigo, 1, r.saida);
    assert.match(r.erro, /Recusado: .*--projeto "outra" não seria aplicado \(projeto atual: "loja"\)/);
    assert.match(r.erro, /Faça: .*projeto.*\.harness\/config\.json/);
    assert.equal(ler(p, '.harness/config.json'), cfgAntes);

    const cfg = JSON.parse(cfgAntes);
    cfg.agentes = [];
    gravar(p, '.harness/config.json', `${JSON.stringify(cfg, null, 2)}\n`);
    const cfgSemAgentes = ler(p, '.harness/config.json');
    const s = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', '--agentes', 'claude-code']);
    assert.equal(s.codigo, 1, s.saida);
    assert.match(s.erro, /Recusado: .*--agentes claude-code não seria aplicado \(agentes atuais: nenhum\)/);
    assert.match(s.erro, /Faça: .*agentes.*\.harness\/config\.json/);
    assert.equal(ler(p, '.harness/config.json'), cfgSemAgentes);

    // Com os valores que a configuração já tem, o init segue (a ordem e os espaços da lista não contam).
    cfg.agentes = ['claude-code'];
    gravar(p, '.harness/config.json', `${JSON.stringify(cfg, null, 2)}\n`);
    const t = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao', '--agentes', ' claude-code ']);
    assert.equal(t.codigo, 0, t.erro);
  } finally {
    p.limpar();
  }
});

// ---- CLAUDE.md com @AGENTS.md (o Claude Code ignora o AGENTS.md quando há CLAUDE.md)

test('init cria o CLAUDE.md só com @AGENTS.md', () => {
  const p = criarRepo();
  try {
    assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as']).codigo, 0);
    assert.equal(ler(p, 'CLAUDE.md'), '@AGENTS.md\n');
  } finally { p.limpar(); }
});

test('init acrescenta @AGENTS.md no topo do CLAUDE.md que não tem a linha e mantém o resto', () => {
  const p = criarRepo();
  try {
    gravar(p, 'CLAUDE.md', '# Loja\r\n\r\nUse pnpm.\r\n');
    assert.equal(p.ah(['init', '--projeto', 'loja', '--sigla', 'as']).codigo, 0);
    assert.equal(ler(p, 'CLAUDE.md'), '@AGENTS.md\r\n\r\n# Loja\r\n\r\nUse pnpm.\r\n');
  } finally { p.limpar(); }
});

test('init não duplica a linha que já está no CLAUDE.md, mesmo no meio', () => {
  const p = criarRepo();
  try {
    gravar(p, 'CLAUDE.md', '# Loja\n\n@AGENTS.md\n');
    p.ah(['init', '--projeto', 'loja', '--sigla', 'as']);
    assert.equal(ler(p, 'CLAUDE.md'), '# Loja\n\n@AGENTS.md\n');
  } finally { p.limpar(); }
});

test('init não segue CLAUDE.md que é link simbólico e diz o que fazer', { skip: process.platform === 'win32' }, t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const fora = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-claude-'));
  t.after(() => fs.rmSync(fora, { recursive: true, force: true }));
  fs.writeFileSync(path.join(fora, 'regras.md'), '# Regras\n');
  fs.symlinkSync(path.join(fora, 'regras.md'), path.join(p.raiz, 'CLAUDE.md'));
  const r = initLoja(p, '--sobrescrever');
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.lstatSync(path.join(p.raiz, 'CLAUDE.md')).isSymbolicLink());
  assert.equal(fs.readFileSync(path.join(fora, 'regras.md'), 'utf8'), '# Regras\n');
  assert.match(r.erro, /CLAUDE\.md é um link simbólico[\s\S]*Faça: acrescente a linha @AGENTS\.md/);
});

test('o commit indicado pelo init inclui o CLAUDE.md', () => {
  const p = criarRepo();
  try {
    const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as']);
    assert.match(r.saida, /git add -- .* CLAUDE\.md/);
  } finally { p.limpar(); }
});

test('init: CLAUDE.md que é link para o AGENTS.md não gera aviso nem muda nada', { skip: process.platform === 'win32' }, t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  gravar(p, 'AGENTS.md', '# Loja\n');
  fs.symlinkSync('AGENTS.md', path.join(p.raiz, 'CLAUDE.md'));
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.erro, /CLAUDE\.md/);
  assert.ok(fs.lstatSync(path.join(p.raiz, 'CLAUDE.md')).isSymbolicLink());
  assert.doesNotMatch(ler(p, 'AGENTS.md'), /^@AGENTS\.md$/m);
});

test('init: CLAUDE.md que é pasta fica como está e vira conflito, como o AGENTS.md', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  fs.mkdirSync(path.join(p.raiz, 'CLAUDE.md'));
  const r = initLoja(p);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Não sobrescrevi:[\s\S]*CLAUDE\.md/);
  assert.ok(fs.statSync(path.join(p.raiz, 'CLAUDE.md')).isDirectory());
});

test('init: sem claude-code em agentes (configuração já existente), não mexe no CLAUDE.md', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(initLoja(p).codigo, 0);
  fs.rmSync(path.join(p.raiz, 'CLAUDE.md'));
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  cfg.agentes = ['outro'];
  gravar(p, '.harness/config.json', JSON.stringify(cfg));
  assert.equal(initLoja(p).codigo, 0);
  assert.equal(fs.existsSync(path.join(p.raiz, 'CLAUDE.md')), false);
});

// ---- Antigravity: ganchos em .agents/hooks.json
const modeloAgy = () => fs.readFileSync(fileURLToPath(new URL('../modelos/antigravity/ganchos.json', import.meta.url)), 'utf8');

test('init --agentes antigravity cria .agents/hooks.json e não mexe no Claude Code', t => {
  const p = criarRepo({ ramos: ['main'] });
  t.after(() => p.limpar());
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--agentes', 'antigravity', '--sem-protecao']);
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(JSON.parse(ler(p, '.agents/hooks.json')), JSON.parse(modeloAgy()));
  assert.equal(fs.existsSync(path.join(p.raiz, '.claude/settings.json')), false);
  assert.equal(fs.existsSync(path.join(p.raiz, 'CLAUDE.md')), false);
  assert.ok(passosImpressos(r.saida).some(a => a[0] === 'add' && a.includes('.agents/hooks.json')), r.saida);
});

test('init --agentes claude-code,antigravity instala os dois arquivos de ganchos', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--agentes', 'claude-code,antigravity']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.existsSync(path.join(p.raiz, '.claude/settings.json')));
  assert.ok(fs.existsSync(path.join(p.raiz, '.agents/hooks.json')));
});

test('init mantém o gancho de terceiros em .agents/hooks.json e acrescenta o agent-harness', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  fs.mkdirSync(path.join(p.raiz, '.agents'));
  const lint = { Stop: [{ command: './lint.sh' }] };
  gravar(p, '.agents/hooks.json', JSON.stringify({ 'lint-da-ana': lint }));
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--agentes', 'antigravity']);
  assert.equal(r.codigo, 0, r.erro);
  const h = JSON.parse(ler(p, '.agents/hooks.json'));
  assert.deepEqual(h['lint-da-ana'], lint);
  assert.deepEqual(h['agent-harness'], JSON.parse(modeloAgy())['agent-harness']);
});

test('init recusa .agents/hooks.json inválido sem criar nada', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  fs.mkdirSync(path.join(p.raiz, '.agents'));
  const casos = [['{ quebrado', /\.agents\/hooks\.json não é JSON válido; não mexi nele/], ['{"agent-harness": []}', /\.agents\/hooks\.json tem "agent-harness" que não é um objeto; não mexi nele/]];
  for (const [texto, esperado] of casos) {
    gravar(p, '.agents/hooks.json', texto);
    const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--agentes', 'antigravity']);
    assert.equal(r.codigo, 1, texto);
    assert.match(r.erro, esperado);
    assert.match(r.erro, /Faça: conserte \.agents\/hooks\.json \(ou apague-o\) e rode ah init de novo/);
    assert.equal(ler(p, '.agents/hooks.json'), texto);
    assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false, texto);
  }
});

test('init com os dois agentes: o arquivo inválido de um recusa antes de gravar o do outro', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  fs.mkdirSync(path.join(p.raiz, '.agents'));
  gravar(p, '.agents/hooks.json', '[]');
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--agentes', 'claude-code,antigravity']);
  assert.equal(r.codigo, 1);
  assert.equal(fs.existsSync(path.join(p.raiz, '.claude')), false);
  assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false);
});

test('init ignora nome de agente que é chave do protótipo (agentes: ["constructor"]) sem quebrar', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(initLoja(p).codigo, 0);
  const cfg = JSON.parse(ler(p, '.harness/config.json'));
  cfg.agentes = ['constructor'];
  gravar(p, '.harness/config.json', JSON.stringify(cfg));
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
});

test('projeto só com claude-code e um .agents/hooks.json próprio: o commit impresso não leva o arquivo', t => {
  const p = criarRepo({ ramos: ['main'] });
  t.after(() => p.limpar());
  fs.mkdirSync(path.join(p.raiz, '.agents'));
  gravar(p, '.agents/hooks.json', JSON.stringify({ 'lint-da-ana': { Stop: [{ command: './lint.sh' }] } }));
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  const add = passosImpressos(r.saida).find(a => a[0] === 'add');
  assert.ok(add, r.saida);
  assert.ok(add.includes('.claude/settings.json'), r.saida);
  assert.ok(!add.includes('.agents/hooks.json'), r.saida);
});

test('init de novo com agentes ["claude-code","antigravity"] na configuração: nada muda e nada é "mantido"', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(initLoja(p, '--agentes', 'claude-code,antigravity').codigo, 0);
  for (const args of [['add', '-A'], ['commit', '-q', '-m', 'chore: instala o harness']]) assert.equal(p.git(args).codigo, 0);
  const antes = ler(p, '.agents/hooks.json');
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(ler(p, '.agents/hooks.json'), antes);
  assert.doesNotMatch(r.saida, /Mantive|Acrescentei|Atualizei|Sobrescrevi/, r.saida);
  assert.equal(p.git(['status', '--porcelain']).saida, '');
});

// Linha de frente fechada, como o close grava no histórico (o arquivo passa a diferir do modelo).
const LINHA_DE_FRENTE = '- 2026-12-14 · as-1 · onboarding · @carla · #11 · pacote de onboarding da loja\n';

// git que precisa dar certo: o teste para na hora, com o erro do git.
function exigirGit(p, args, opcoes) {
  const r = p.git(args, opcoes);
  assert.equal(r.codigo, 0, `git ${args.join(' ')}: ${r.erro}`);
  return r;
}

// Ensaio da #2, rodada 3: o histórico das frentes é dado do projeto. O init de novo (segunda máquina, troca de
// sigla) não pode parar nele, e o --sobrescrever não pode apagá-lo.
test('init de novo mantém o histórico das frentes, também com --sobrescrever', () => {
  const p = criarProjeto();
  const rel = 'docs/agents/historico-das-frentes.md';
  fs.appendFileSync(path.join(p.raiz, rel), LINHA_DE_FRENTE);
  exigirGit(p, ['commit', '-am', 'chore: fecha a frente as-1']);
  const antes = fs.readFileSync(path.join(p.raiz, rel));
  const r = p.ah(['init', '--sem-protecao']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Mantive como estavam:\n(?:  .*\n)*  docs\/agents\/historico-das-frentes\.md\n/);
  assert.ok(fs.readFileSync(path.join(p.raiz, rel)).equals(antes));
  const r2 = p.ah(['init', '--sem-protecao', '--sobrescrever']);
  assert.equal(r2.codigo, 0, r2.erro);
  assert.doesNotMatch(r2.saida, /Sobrescrevi:[\s\S]*historico-das-frentes/);
  assert.ok(fs.readFileSync(path.join(p.raiz, rel)).equals(antes));
  assert.equal(p.git(['status', '--porcelain']).saida, '');
});

// Ensaio da #2: um arquivo que o init nunca troca, mas que é link simbólico, não é conflito. O --sobrescrever
// não se aplica a ele, e o link (para dentro ou para fora do projeto) fica como está, sem ser seguido.
test('arquivo nunca sobrescrito que é link simbólico: o init o mantém, sai com 0 e não sugere --sobrescrever', { skip: process.platform === 'win32' }, t => {
  const p = criarProjeto();
  const fora = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-fora-'));
  t.after(() => { p.limpar(); fs.rmSync(fora, { recursive: true, force: true }); });
  const historico = path.join(p.raiz, 'docs/agents/historico-das-frentes.md');
  fs.writeFileSync(path.join(fora, 'historico.md'), '# Histórico de fora\n');
  fs.rmSync(historico);
  fs.symlinkSync(path.join(fora, 'historico.md'), historico);
  const config = path.join(p.raiz, '.harness/config.json');
  fs.renameSync(config, path.join(p.raiz, '.harness/config-real.json'));
  fs.symlinkSync('config-real.json', config);
  for (const extra of [[], ['--sobrescrever']]) {
    const r = p.ah(['init', '--sem-protecao', ...extra]);
    assert.equal(r.codigo, 0, r.erro);
    assert.doesNotMatch(r.erro, /Não sobrescrevi|--sobrescrever/);
    assert.match(r.saida, /Mantive como estavam:\n(?:  .*\n)*  \.harness\/config\.json\n/);
    assert.match(r.saida, /Mantive como estavam:\n(?:  .*\n)*  docs\/agents\/historico-das-frentes\.md\n/);
    assert.doesNotMatch(r.saida, /Sobrescrevi:/);
    assert.ok(fs.lstatSync(historico).isSymbolicLink());
    assert.ok(fs.lstatSync(config).isSymbolicLink());
    assert.equal(fs.readFileSync(path.join(fora, 'historico.md'), 'utf8'), '# Histórico de fora\n');
  }
});

// Ensaio da #2: a desenvolvedora nova clona o projeto já instalado. Só o ramo de integração existe localmente;
// stage e main locais precisam nascer de origin/stage e origin/main, e não do ramo de integração.
test('segunda máquina: init no clone novo grava a sigla, cria stage e main a partir do remoto e não muda arquivo rastreado', t => {
  const p = criarProjeto();
  // Uma frente já fechada: o histórico difere do modelo, como num projeto em uso.
  fs.appendFileSync(path.join(p.raiz, 'docs/agents/historico-das-frentes.md'), LINHA_DE_FRENTE);
  exigirGit(p, ['commit', '-am', 'chore: fecha a frente as-1']);
  // stage e main em commits diferentes do ramo de integração (develop), e diferentes entre si.
  for (const ramo of ['stage', 'main']) {
    exigirGit(p, ['switch', ramo]);
    fs.writeFileSync(path.join(p.raiz, `${ramo}.txt`), `${ramo}\n`);
    exigirGit(p, ['add', `${ramo}.txt`]);
    exigirGit(p, ['commit', '-m', `publica ${ramo}`]);
  }
  exigirGit(p, ['switch', 'develop']);
  exigirGit(p, ['push', 'origin', 'develop', 'stage', 'main']);
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-segunda-maquina-')));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const clone = path.join(base, 'loja');
  const env = { AH_ESTADO: path.join(base, 'estado'), AH_WORKTREES: path.join(base, 'wt') };
  exigirGit(p, ['clone', '-b', 'develop', '--', p.remoto, clone], { cwd: base });
  const noClone = args => exigirGit(p, args, { cwd: clone });
  // --sem-protecao: a proteção dos ramos no servidor é do dono do projeto, não da conta de quem chega.
  const r = p.ah(['init', '--sigla', 'cs', '--sem-protecao'], { cwd: clone, env });
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(fs.existsSync(path.join(base, 'estado', 'loja', 'origem.json')), 'o clone de origem fica no estado da máquina');
  assert.match(r.saida, /ramo stage \(local\)[\s\S]*ramo main \(local\)/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(base, 'estado', 'maquina.json'), 'utf8')).sigla, 'cs');
  for (const ramo of ['stage', 'main']) assert.equal(noClone(['rev-parse', ramo]).saida, noClone(['rev-parse', `origin/${ramo}`]).saida, ramo);
  assert.equal(noClone(['branch', '--show-current']).saida.trim(), 'develop');
  assert.equal(noClone(['status', '--short']).saida, '');
  const doctor = JSON.parse(p.ah(['doctor', '--json'], { cwd: clone, env }).saida);
  for (const nome of ['Sigla sem choque', 'Ramo base e ramos protegidos']) {
    const i = doctor.itens.find(x => x.item === nome);
    assert.ok(i, nome);
    assert.notEqual(i.estado, 'falha', `${nome}: ${i.fazer}`);
  }
});

// Revisão final da #2 (C5): com origin/main e sem origin/stage, a stage local nascia do ramo atual, com trabalho
// ainda não publicado. A ordem da origem é: <remoto>/<ramo>, protegido local, protegido do remoto, ramo atual.
test('segunda máquina: ramo protegido ausente no remoto nasce do primeiro protegido que o remoto tem', t => {
  const p = criarProjeto();
  exigirGit(p, ['switch', 'main']);
  fs.writeFileSync(path.join(p.raiz, 'main.txt'), 'main\n');
  exigirGit(p, ['add', 'main.txt']);
  exigirGit(p, ['commit', '-m', 'publica main']);
  exigirGit(p, ['switch', 'develop']);
  exigirGit(p, ['push', 'origin', 'develop', 'main']);
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-segunda-maquina-')));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const clone = path.join(base, 'loja');
  const env = { AH_ESTADO: path.join(base, 'estado'), AH_WORKTREES: path.join(base, 'wt') };
  exigirGit(p, ['clone', '-b', 'develop', '--', p.remoto, clone], { cwd: base });
  const noClone = args => exigirGit(p, args, { cwd: clone });
  // Trabalho local ainda não publicado no ramo atual: não pode chegar à stage.
  fs.writeFileSync(path.join(clone, 'rascunho.txt'), 'rascunho\n');
  noClone(['add', 'rascunho.txt']);
  noClone(['commit', '-m', 'rascunho local']);
  const r = p.ah(['init', '--sigla', 'cs', '--sem-protecao'], { cwd: clone, env });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(noClone(['ls-remote', '--heads', 'origin', 'stage']).saida, '', 'o remoto não tem stage');
  assert.equal(noClone(['rev-parse', 'stage']).saida, noClone(['rev-parse', 'origin/main']).saida);
  assert.equal(noClone(['rev-parse', 'main']).saida, noClone(['rev-parse', 'origin/main']).saida);
});

// ---- Beta, seção 5: init em repositório que já tem dev
const ramosLocais = p => p.git(['branch', '--format=%(refname:short)']).saida.trim().split('\n').sort();
const ADOTOU = /Adotei o ramo dev como ramo de integração[\s\S]*git\.base[\s\S]*\.harness\/config\.json/;

for (const remoto of [true, false]) {
  test(`init adota a dev local quando não há develop (${remoto ? 'com remoto vazio' : 'sem remoto'}): configuração, CI e commit com dev`, t => {
    const p = criarRepo({ ramos: ['main', 'dev'], remoto });
    t.after(() => p.limpar());
    const r = initLoja(p);
    assert.equal(r.codigo, 0, r.erro);
    assert.equal(JSON.parse(ler(p, '.harness/config.json')).git.base, 'dev');
    assert.match(ler(p, '.github/workflows/ah-ci.yml'), /branches: \[ 'dev' \]/);
    assert.deepEqual(ramosLocais(p), ['dev', 'main', 'stage']);
    assert.match(r.saida, ADOTOU);
    assert.deepEqual(passosImpressos(r.saida)[0], ['switch', 'dev']);
    for (const args of passosImpressos(r.saida)) exigirGit(p, args);
    assert.equal(p.git(['cat-file', '-e', 'dev:tools/ah']).codigo, 0);
    // Repetido, nada muda: a configuração com dev não sai como "mantida" e não há nova adoção.
    const s = initLoja(p);
    assert.equal(s.codigo, 0, s.erro);
    assert.doesNotMatch(s.saida, /Mantive|Adotei|Criei/, s.saida);
    assert.equal(p.git(['status', '--porcelain']).saida, '');
  });
}

test('init num clone novo que só tem origin/dev: adota a dev e cria a local a partir do remoto', t => {
  const p = criarRepo({ ramos: ['main', 'dev'] });
  t.after(() => p.limpar());
  exigirGit(p, ['switch', 'dev']);
  fs.writeFileSync(path.join(p.raiz, 'dev.txt'), 'dev\n');
  exigirGit(p, ['add', 'dev.txt']);
  exigirGit(p, ['commit', '-m', 'trabalho na dev']);
  exigirGit(p, ['push', 'origin', 'main', 'dev']);
  const clone = path.join(path.dirname(p.raiz), 'clone');
  exigirGit(p, ['clone', '-b', 'main', '--', p.remoto, clone], { cwd: path.dirname(p.raiz) });
  const noClone = args => exigirGit(p, args, { cwd: clone });
  const r = p.ah(['init', '--projeto', 'loja', '--sigla', 'as', '--sem-protecao'], { cwd: clone });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, ADOTOU);
  assert.equal(JSON.parse(fs.readFileSync(path.join(clone, '.harness/config.json'), 'utf8')).git.base, 'dev');
  assert.deepEqual(noClone(['branch', '--format=%(refname:short)']).saida.trim().split('\n').sort(), ['dev', 'main', 'stage']);
  assert.equal(noClone(['rev-parse', 'dev']).saida, noClone(['rev-parse', 'origin/dev']).saida);
});

test('init com develop só no remoto e dev local: fica a develop, criada do remoto, sem adotar a dev', t => {
  const p = criarRepo({ ramos: ['main', 'develop', 'dev'] });
  t.after(() => p.limpar());
  exigirGit(p, ['push', 'origin', 'develop']);
  exigirGit(p, ['switch', 'main']);
  exigirGit(p, ['branch', '-D', 'develop']);
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.saida, /Adotei/);
  assert.equal(JSON.parse(ler(p, '.harness/config.json')).git.base, 'develop');
  assert.equal(p.git(['rev-parse', 'develop']).saida, p.git(['rev-parse', 'origin/develop']).saida);
});

test('init com develop e dev locais fica com a develop e não fala em adoção', t => {
  const p = criarRepo({ ramos: ['main', 'develop', 'dev'] });
  t.after(() => p.limpar());
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.saida, /Adotei/);
  assert.equal(JSON.parse(ler(p, '.harness/config.json')).git.base, 'develop');
});

test('init de novo com dev criada depois: a configuração existente não muda e não há adoção', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  exigirGit(p, ['branch', 'dev']);
  exigirGit(p, ['branch', '-D', 'stage']);
  const antes = ler(p, '.harness/config.json');
  const r = initLoja(p);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.saida, /Adotei/);
  assert.equal(ler(p, '.harness/config.json'), antes);
});

// ---- Beta, seção 6: projeto só de Codex ou OpenCode (--agentes nenhum)
test('init --agentes nenhum grava agentes [] sem .claude/, CLAUDE.md nem ganchos, e o commit impresso não os leva', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const r = initLoja(p, '--agentes', 'nenhum');
  assert.equal(r.codigo, 0, r.erro);
  assert.deepEqual(JSON.parse(ler(p, '.harness/config.json')).agentes, []);
  for (const f of ['.claude', 'CLAUDE.md', '.agents']) assert.equal(fs.existsSync(path.join(p.raiz, f)), false, f);
  const add = passosImpressos(r.saida).find(a => a[0] === 'add');
  assert.ok(add && !add.includes('CLAUDE.md') && !add.some(a => a.startsWith('.claude')), r.saida);
  for (const args of passosImpressos(r.saida)) exigirGit(p, args);
  // Repetido, com ou sem a opção, nada muda.
  for (const extra of [[], ['--agentes', 'nenhum']]) {
    const s = initLoja(p, ...extra);
    assert.equal(s.codigo, 0, s.erro);
    assert.doesNotMatch(s.saida, /Mantive|Criei/, extra.join(' '));
    assert.equal(p.git(['status', '--porcelain']).saida, '', extra.join(' '));
  }
});

test('init --agentes nenhum não leva ao commit o CLAUDE.md que o projeto já tinha fora do git', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  gravar(p, 'CLAUDE.md', 'notas da Carla Dias\n');
  const r = initLoja(p, '--agentes', 'nenhum');
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(ler(p, 'CLAUDE.md'), 'notas da Carla Dias\n');
  assert.ok(!passosImpressos(r.saida).find(a => a[0] === 'add').includes('CLAUDE.md'), r.saida);
});

test('--agentes: nenhum não se mistura com outros, e codex ou opencode são recusados com a indicação de nenhum', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  for (const lista of ['nenhum,claude-code', 'antigravity,nenhum']) {
    const r = initLoja(p, '--agentes', lista);
    assert.equal(r.codigo, 1, lista);
    assert.match(r.erro, /^Recusado: .*nenhum.*não se mistura/m, lista);
    assert.match(r.erro, /Faça: use --agentes nenhum sozinho/, lista);
  }
  for (const agente of ['codex', 'opencode', 'claude-code,codex']) {
    const r = initLoja(p, '--agentes', agente);
    assert.equal(r.codigo, 1, agente);
    assert.match(r.erro, /^Recusado: .*(codex|opencode).*não tem adaptador de ganchos/m, agente);
    assert.match(r.erro, /Faça: .*--agentes nenhum/, agente);
  }
  assert.equal(fs.existsSync(path.join(p.raiz, '.harness')), false);
});

test('--agentes nenhum com a configuração já existente e outros agentes: recusa e nomeia a lista pedida', t => {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const antes = ler(p, '.harness/config.json');
  const r = initLoja(p, '--agentes', 'nenhum');
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /--agentes nenhum não seria aplicado \(agentes atuais: claude-code\)/);
  assert.equal(ler(p, '.harness/config.json'), antes);
});

test('doctor com agentes [] no Codex: sem falha, e o único aviso do agente é a falta de adaptador', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const r = initLoja(p, '--agentes', 'nenhum', '--teste', 'npm test');
  for (const args of passosImpressos(r.saida)) exigirGit(p, args);
  const d = p.ah(['doctor', '--json'], { env: { AH_AGENTE: 'codex', CLAUDECODE: '' } });
  // Os itens da CI não dependem do agente: o gh falso não devolve a proteção, e não há comando de segurança.
  const avisos = JSON.parse(d.saida).itens.filter(i => i.estado !== 'ok' && !i.item.startsWith('CI '));
  assert.deepEqual(avisos.map(i => i.item), ['Adaptador do agente em uso'], d.saida);
  assert.match(avisos[0].fazer, /o agente em uso \(codex\) não tem adaptador/);
});

// --- docs/agents/sessoes-paralelas.md de versão anterior (revisão da beta) ---

test('o modelo atual de sessoes-paralelas.md está na lista dos publicados', () => {
  const atual = sha256DoNucleo(fs.readFileSync(new URL('../modelos/sessoes-paralelas.md', import.meta.url)));
  assert.ok(SESSOES_PUBLICADAS.includes(atual), `o modelo mudou: acrescente ${atual} a SESSOES_PUBLICADAS (nucleo/comandos/init.mjs), sem tirar os anteriores`);
});

test('sessoes-paralelas.md igual ao de uma versão publicada é atualizado; editado à mão, é mantido com código 1', t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(initLoja(p).codigo, 0);
  const arquivo = path.join(p.raiz, 'docs', 'agents', 'sessoes-paralelas.md');
  const modelo = fs.readFileSync(arquivo, 'utf8');
  // O texto da 0.6.1 é o atual sem as frases da CI exigida e da implantação.
  const antigo = modelo.replace(/ Com a CI exigida na proteção dos ramos, .*?a implantação é do projeto\./, '');
  assert.equal(sha256DoNucleo(antigo), '42d89bca84be3763f1f04165a08d96f0dfd780a0cdb61014a3afa267c2851512');
  for (const texto of [antigo, antigo.replaceAll('\n', '\r\n')]) {
    fs.writeFileSync(arquivo, texto);
    const r = p.ah(['init', '--sem-protecao']);
    assert.equal(r.codigo, 0, r.erro);
    assert.match(r.saida, /Atualizei:\n(?: {2}.*\n)* {2}docs\/agents\/sessoes-paralelas\.md/);
    assert.equal(fs.readFileSync(arquivo, 'utf8'), modelo);
  }
  fs.writeFileSync(arquivo, `${antigo}\nnota do grupo\n`);
  const r = p.ah(['init', '--sem-protecao']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Não sobrescrevi:\n {2}docs\/agents\/sessoes-paralelas\.md/);
});
