import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarRepo, escreverConfig } from './apoio/repo.mjs';
import { gh } from '../nucleo/lib/github.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { processoExiste } from '../nucleo/lib/vida.mjs';
import { agenteEmUso } from '../nucleo/adaptadores/registro.mjs';

test('criarRepo isola o agente da sessão que executa a suíte', t => {
  for (const nome of ['CODEX_THREAD_ID', 'CODEX_SESSION_ID', 'CODEX_CI', 'OPENCODE', 'OPENCODE_SESSION_ID', 'CLAUDECODE']) {
    const anterior = process.env[nome];
    t.after(() => {
      if (anterior === undefined) delete process.env[nome];
      else process.env[nome] = anterior;
    });
    process.env[nome] = '1';
  }
  const p = criarRepo();
  t.after(() => p.limpar());
  assert.equal(agenteEmUso(p.env), null);
});

test('criarRepo entrega ramos e remoto', () => {
  const r = criarRepo();
  assert.equal(r.git(['branch', '--show-current']).saida.trim(), 'develop');
  assert.match(r.git(['branch', '--list']).saida, /stage/);
  assert.match(r.git(['remote']).saida, /origin/);
  assert.ok(r.env.AH_ESTADO && r.env.AH_ESTADO !== r.raiz);
  assert.equal(r.env.AH_SESSAO, 'sessao-teste-0001');
  r.limpar();
});

test('gh falso guarda comentário, responsável e rótulo por ticket', () => {
  const p = criarRepo();
  gh(['issue', 'comment', '3', '--body-file', '-'], { cwd: p.raiz, env: p.env, entrada: 'oi' });
  gh(['label', 'create', 'em-andamento'], { cwd: p.raiz, env: p.env });
  gh(['issue', 'edit', '3', '--add-assignee', '@me', '--add-label', 'em-andamento'], { cwd: p.raiz, env: p.env });
  assert.deepEqual(p.ghTicket(3), { state: 'OPEN', assignees: ['ana-souza'], labels: ['em-andamento'], comments: [{ author: 'ana-souza', body: 'oi', numero: 1001 }] });
  const v = JSON.parse(gh(['issue', 'view', '3', '--json', 'assignees,comments'], { cwd: p.raiz, env: { ...p.env, GH_FALSO_LOGIN: 'carla-dias' } }).saida);
  assert.equal(v.comments[0].author.login, 'ana-souza');
  // url com o número do comentário, que cresce no repositório inteiro (como o issuecomment-<n> do GitHub)
  assert.match(v.comments[0].url, /\/issues\/3#issuecomment-1001$/);
  assert.deepEqual(v.assignees, [{ login: 'ana-souza' }]);
  assert.deepEqual(Object.keys(v).sort(), ['assignees', 'comments']);
  gh(['issue', 'edit', '3', '--remove-assignee', 'ana-souza', '--remove-label', 'em-andamento'], { cwd: p.raiz, env: p.env });
  assert.deepEqual(p.ghTicket(3).assignees, []);
  assert.deepEqual(p.ghTicket(3).labels, []);
  p.limpar();
});

test('gh falso: login trocável, rótulo, lista por rótulo, ticket apagado e sem rede', () => {
  const p = criarRepo();
  const o = extra => ({ cwd: p.raiz, env: { ...p.env, ...extra } });
  assert.equal(JSON.parse(gh(['api', 'user'], o({ GH_FALSO_LOGIN: 'carla-dias' })).saida).login, 'carla-dias');
  assert.equal(gh(['label', 'create', 'em-andamento', '--color', 'FBCA04', '--force'], o()).codigo, 0);
  p.ghSemear(2, { labels: ['em-andamento'], comments: [{ author: 'carla-dias', body: 'b' }] });
  p.ghSemear(4, { labels: ['em-andamento'], state: 'CLOSED' });
  p.ghSemear(5, { labels: ['outro'] });
  const lista = JSON.parse(gh(['issue', 'list', '--label', 'em-andamento', '--state', 'open', '--json', 'number,comments', '--limit', '50'], o()).saida);
  assert.deepEqual(lista, [{ number: 2, comments: [{ author: { login: 'carla-dias' }, authorAssociation: 'OWNER', body: 'b', url: 'https://github.com/exemplo/loja/issues/2#issuecomment-1' }] }]);
  p.ghSemear(8, { apagado: true });
  for (const args of [['issue', 'view', '8', '--json', 'state'], ['issue', 'comment', '8', '--body-file', '-'], ['issue', 'edit', '8', '--add-label', 'x']]) {
    const r = gh(args, o());
    assert.equal(r.codigo, 1);
    assert.match(r.erro, /Could not resolve to an issue/);
  }
  assert.equal(gh(['issue', 'comment', '1', '--body-file', '-'], { ...o({ GH_FALSO_FORA: '1' }), entrada: 'x' }).codigo, 1);
  assert.deepEqual(p.ghTicket(1).comments, []);
  // As respostas programadas continuam com prioridade.
  p.ghResponder([{ prefixo: ['issue', 'view', '2'], codigo: 0, saida: '{"state":"CLOSED"}' }]);
  assert.equal(JSON.parse(gh(['issue', 'view', '2', '--json', 'state'], o()).saida).state, 'CLOSED');
  p.limpar();
});

test('gh falso simula a corrida: outro comenta e se põe de responsável antes do primeiro comentário', () => {
  const p = criarRepo();
  const env = { ...p.env, GH_FALSO_CORRIDA: JSON.stringify({ ticket: 1, autor: 'carla-dias', body: 'dela' }) };
  gh(['issue', 'comment', '1', '--body-file', '-'], { cwd: p.raiz, env, entrada: 'minha' });
  gh(['issue', 'comment', '1', '--body-file', '-'], { cwd: p.raiz, env, entrada: 'outra' });
  const t = p.ghTicket(1);
  assert.deepEqual(t.comments.map(c => [c.author, c.body]), [['carla-dias', 'dela'], ['ana-souza', 'minha'], ['ana-souza', 'outra']]);
  assert.deepEqual(t.assignees, ['carla-dias']);
  p.limpar();
});

test('gh falso: rótulo criado fica guardado; rótulo que não existe e campo desconhecido saem com 1', () => {
  const p = criarRepo();
  const o = { cwd: p.raiz, env: p.env };
  const sem = gh(['issue', 'edit', '1', '--add-label', 'em-andamento'], o);
  assert.equal(sem.codigo, 1);
  assert.match(sem.erro, /'em-andamento' not found/);
  assert.deepEqual(p.ghTicket(1).labels, []);
  assert.equal(gh(['label', 'create', 'em-andamento', '--force'], o).codigo, 0);
  assert.equal(gh(['issue', 'edit', '1', '--add-label', 'em-andamento'], o).codigo, 0);
  assert.deepEqual(p.ghTicket(1).labels, ['em-andamento']);
  // O rótulo semeado num ticket também existe.
  p.ghSemear(2, { labels: ['urgente'] });
  assert.equal(gh(['issue', 'edit', '3', '--add-label', 'urgente'], o).codigo, 0);
  for (const args of [['issue', 'view', '1', '--json', 'state,titulo'], ['issue', 'list', '--label', 'x', '--json', 'number,corpo']]) {
    const r = gh(args, o);
    assert.equal(r.codigo, 1);
    assert.match(r.erro, /Unknown JSON field/);
  }
  p.limpar();
});

test('pasta de teste esquecida (até sem permissão de escrita) é apagada na saída do processo', () => {
  const repo = pathToFileURL(path.join(import.meta.dirname, 'apoio', 'repo.mjs')).href;
  const codigo = `import { criarRepo } from ${JSON.stringify(repo)};
import fs from 'node:fs'; import path from 'node:path';
const a = criarRepo(); const b = criarRepo();
if (process.platform !== 'win32') { const d = path.join(a.raiz, 'trancada'); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'x'), 'x'); fs.chmodSync(d, 0o500); }
b.limpar();
console.log(JSON.stringify([path.dirname(a.raiz), path.dirname(b.raiz)]));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const pastas = JSON.parse(r.stdout);
  for (const pasta of pastas) assert.ok(!fs.existsSync(pasta), `sobrou ${pasta}`);
});

// No Windows, o SIGTERM termina o processo na hora e o ah pesado não mata a árvore: estes dois testes são do POSIX.
const SO_POSIX = process.platform === 'win32' ? 'SIGTERM no Windows termina o processo sem tratador' : false;

// Projeto de teste com uma fila de uma vaga só dele.
function comFila() {
  const p = criarRepo();
  escreverConfig(p);
  const fila = path.join(p.raiz, '..', 'fila');
  fs.mkdirSync(fila, { recursive: true });
  fs.writeFileSync(path.join(fila, 'config.json'), JSON.stringify({ versao: 1, vagas: 1, memoriaLivreMinimaMb: 0 }));
  return { p, fila, env: { AH_FILA: fila, AH_FILA_PAUSA_MS: '20' } };
}
const esperarQue = async (cond, ms = 10000) => { const fim = Date.now() + ms; while (!cond() && Date.now() < fim) await new Promise(r => setTimeout(r, 20)); };

test('limpar encerra os processos que o teste iniciou ao fundo, para um teste que falha não prender a suíte', { skip: SO_POSIX }, async () => {
  const { p, fila, env } = comFila();
  const marca = path.join(p.raiz, '..', 'comecou');
  // O primeiro segura a única vaga por 60 s; o segundo fica esperando a vez, como o que prendeu a suíte.
  const primeiro = p.ahAoFundo(['pesado', '--', process.execPath, '-e', `require('node:fs').writeFileSync(${JSON.stringify(marca)}, ''); setTimeout(() => {}, 60000)`], { env });
  await esperarQue(() => fs.existsSync(marca));
  assert.ok(fs.existsSync(marca), 'o primeiro não começou');
  const segundo = p.ahAoFundo(['pesado', '--', process.execPath, '-e', '0'], { env });
  await esperarQue(() => { try { return JSON.parse(fs.readFileSync(path.join(fila, 'fila.json'), 'utf8')).entradas.length === 2; } catch { return false; } });
  assert.equal(JSON.parse(fs.readFileSync(path.join(fila, 'fila.json'), 'utf8')).entradas.length, 2, 'o segundo não entrou na fila');
  const inicio = Date.now();
  await p.limpar();
  // Quem sai no SIGTERM é visto pelo evento exit, sem esperar a folga inteira (o filho morto vira zumbi até o
  // Node o recolher, e perguntar ao sistema se o pid existe diria que sim).
  assert.ok(Date.now() - inicio < 2500, `o limpar levou ${Date.now() - inicio} ms`);
  const vivos = [primeiro, segundo].filter(x => processoExiste(x.processo.pid));
  for (const x of vivos) x.processo.kill('SIGKILL');
  assert.equal(vivos.length, 0, 'sobrou ah pesado vivo depois do limpar');
  assert.ok(!fs.existsSync(fila), 'a pasta do teste continua lá');
});

test('limpar espera o ah pesado matar a árvore: o comando que ignora SIGTERM também sai', { skip: SO_POSIX }, async () => {
  const { p, env } = comFila();
  const marca = path.join(p.raiz, '..', 'comando.pid');
  const pesado = p.ahAoFundo(['pesado', '--', process.execPath, '-e', `process.on('SIGTERM', () => {}); require('node:fs').writeFileSync(${JSON.stringify(marca)}, String(process.pid)); setInterval(() => {}, 1000)`], { env });
  await esperarQue(() => fs.existsSync(marca) && fs.readFileSync(marca, 'utf8') !== '');
  const comando = Number(fs.readFileSync(marca, 'utf8'));
  await p.limpar();
  const sobrou = [pesado.processo.pid, comando].filter(processoExiste);
  for (const pid of sobrou) { try { process.kill(pid, 'SIGKILL'); } catch { /* já saiu */ } }
  assert.deepEqual(sobrou, [], 'sobrou processo depois do limpar');
});

test('limpar mata o grupo que a fila do teste registrou quando o ah pesado morreu sem matar a árvore', { skip: SO_POSIX }, async () => {
  const { p, fila, env } = comFila();
  const marca = path.join(p.raiz, '..', 'comando.pid');
  const pesado = p.ahAoFundo(['pesado', '--', process.execPath, '-e', `require('node:fs').writeFileSync(${JSON.stringify(marca)}, String(process.pid)); setInterval(() => {}, 1000)`], { env });
  const grupoGravado = () => { try { return JSON.parse(fs.readFileSync(path.join(fila, 'fila.json'), 'utf8')).entradas[0]?.grupo != null; } catch { return false; } };
  await esperarQue(() => fs.existsSync(marca) && fs.readFileSync(marca, 'utf8') !== '' && grupoGravado());
  const comando = Number(fs.readFileSync(marca, 'utf8'));
  // SIGKILL no ah: ele não mata a árvore, e o comando fica órfão.
  pesado.processo.kill('SIGKILL');
  await new Promise(r => pesado.processo.once('exit', r));
  assert.ok(processoExiste(comando), 'o comando devia seguir vivo, órfão');
  await p.limpar();
  await esperarQue(() => !processoExiste(comando), 3000);
  const sobrou = processoExiste(comando);
  if (sobrou) process.kill(comando, 'SIGKILL');
  assert.equal(sobrou, false, 'o comando órfão sobreviveu ao limpar');
});

// Ensaio da #2: o gh falso do laboratório travava com a entrada padrão aberta (lia sempre a entrada), gravava corpo
// vazio com --body-file <arquivo> e ignorava o --jq. Roda o gh falso como um agente o rodaria: entrada aberta, sem fim.
const GH_FALSO = path.join(path.dirname(new URL(import.meta.url).pathname), 'apoio', 'gh-falso.mjs');
function ghComEntradaAberta(args, env, { entrada = null, ms = 5000 } = {}) {
  return new Promise(resolver => {
    const filho = spawn(process.execPath, [GH_FALSO, ...args], { env, stdio: ['pipe', 'pipe', 'pipe'] });
    let saida = '';
    let erro = '';
    filho.stdout.on('data', d => { saida += d; });
    filho.stderr.on('data', d => { erro += d; });
    if (entrada !== null) filho.stdin.end(entrada);
    const relogio = setTimeout(() => { filho.kill('SIGKILL'); resolver({ codigo: 'travou', saida, erro }); }, ms);
    filho.on('close', codigo => { clearTimeout(relogio); resolver({ codigo, saida, erro }); });
  });
}

test('gh falso: --body-file <arquivo> e --body-file - gravam o corpo, sem travar com a entrada aberta', async t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  const arquivo = path.join(p.raiz, 'corpo.md');
  fs.writeFileSync(arquivo, 'achados do pacote\n');
  const r1 = await ghComEntradaAberta(['issue', 'comment', '12', '--body-file', arquivo], p.env);
  assert.equal(r1.codigo, 0, r1.erro);
  assert.match(r1.saida, /issues\/12#issuecomment-\d+/);
  const r2 = await ghComEntradaAberta(['issue', 'comment', '12', `--body-file=${arquivo}`], p.env);
  assert.equal(r2.codigo, 0, r2.erro);
  const r3 = await ghComEntradaAberta(['issue', 'comment', '12', '-F', '-'], p.env, { entrada: 'pela entrada\n' });
  assert.equal(r3.codigo, 0, r3.erro);
  const r4 = await ghComEntradaAberta(['issue', 'comment', '12', '--body', 'curto'], p.env);
  assert.equal(r4.codigo, 0, r4.erro);
  assert.deepEqual(p.ghTicket(12).comments.map(c => c.body), ['achados do pacote\n', 'achados do pacote\n', 'pela entrada\n', 'curto']);
  const r5 = await ghComEntradaAberta(['issue', 'view', '12', '--json', 'number'], p.env);
  assert.equal(r5.codigo, 0, r5.erro);
  const sem = await ghComEntradaAberta(['issue', 'comment', '12', '--body-file', path.join(p.raiz, 'nao-existe.md')], p.env);
  assert.equal(sem.codigo, 1);
  assert.match(sem.erro, /nao-existe\.md: no such file or directory/);
  assert.equal(p.ghTicket(12).comments.length, 4, 'o arquivo que falta não vira comentário vazio');
});

test('gh falso: --jq atende o filtro de um campo e recusa o resto na hora, com o motivo e o que fazer', async t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  p.ghSemear(12, { title: 'Carrinho' });
  for (const [args, esperado] of [[['api', 'user', '-q', '.login'], 'ana-souza\n'], [['issue', 'view', '12', '--json', 'title', '--jq', '.title'], 'Carrinho\n'], [['issue', 'view', '12', '--json', 'number', '--jq=.number'], '12\n']]) {
    const r = await ghComEntradaAberta(args, p.env);
    assert.equal(r.codigo, 0, r.erro);
    assert.equal(r.saida, esperado, args.join(' '));
  }
  for (const args of [['issue', 'view', '12', '--json', 'comments', '--jq', '.comments[].body'], ['pr', 'list', '--json', 'number', '--jq=.[0]'], ['api', 'user', '-q', '.login | ascii_upcase']]) {
    const r = await ghComEntradaAberta(args, p.env);
    assert.equal(r.codigo, 1, args.join(' '));
    assert.match(r.erro, /^O gh falso não atende --jq .*: só o filtro de um campo.*\nFaça: tire o --jq e filtre o JSON com node/, args.join(' '));
  }
});

test('gh falso: pr create lê o corpo do arquivo ou da entrada e registra o PR', async t => {
  const p = criarRepo();
  t.after(() => p.limpar());
  p.ghPrs([]);
  const arquivo = path.join(p.raiz, 'pr.md');
  fs.writeFileSync(arquivo, 'Fecha #12\n');
  const r1 = await ghComEntradaAberta(['pr', 'create', '--base', 'develop', '--head', 'feature/carrinho', '--title', 'Carrinho', '--body-file', arquivo], p.env);
  assert.equal(r1.codigo, 0, r1.erro);
  assert.match(r1.saida, /^https:\/\/github\.com\/exemplo\/loja\/pull\/\d+\n$/);
  const r2 = await ghComEntradaAberta(['pr', 'create', '--base', 'develop', '--head', 'feature/frete', '--title', 'Frete', '--body-file', '-'], p.env, { entrada: 'Fecha #13\n' });
  assert.equal(r2.codigo, 0, r2.erro);
  const prs = JSON.parse(fs.readFileSync(p.env.GH_FALSO_PRS, 'utf8'));
  assert.deepEqual(prs.map(x => [x.headRefName, x.baseRefName, x.state, x.title, x.body]), [
    ['feature/carrinho', 'develop', 'OPEN', 'Carrinho', 'Fecha #12\n'],
    ['feature/frete', 'develop', 'OPEN', 'Frete', 'Fecha #13\n'],
  ]);
  assert.notEqual(prs[0].number, prs[1].number);
});
