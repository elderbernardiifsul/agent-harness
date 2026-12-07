// Testes próprios do adaptador do Antigravity, sobre os eventos gravados na sondagem de 04/12/2026.
// O que é comum a todos os adaptadores fica em teste/contrato-adaptadores.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as a from '../nucleo/adaptadores/antigravity.mjs';
import { criarRepo } from './apoio/repo.mjs';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'eventos-gravados', 'antigravity');
const CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-agy-'));
const ID1 = '00000000-0000-4000-8000-000000000001';

function ler(nome, troca = {}) {
  return { ...JSON.parse(fs.readFileSync(path.join(DIR, nome), 'utf8')), cwd: CWD, workspacePaths: [CWD], ...troca };
}

test('a sessão é o id-raiz da conversa', () => {
  const e = a.traduzirEntrada(ler('pre-run-command.json', { rootConversationId: 'raiz-1', conversationId: 'filha-2' }));
  assert.equal(e.sessao, 'raiz-1');
});

test('sem rootConversationId, vale o conversationId', () => {
  const j = ler('pre-run-command.json');
  delete j.rootConversationId;
  assert.equal(a.traduzirEntrada(j).sessao, ID1);
});

test('começo de subagente é sinal da sessão-mãe, não começo', () => {
  const e = a.traduzirEntrada(ler('inicio-subagente.json'));
  assert.deepEqual([e.tipo, e.sessao], ['sinal', ID1]);
});

test('começo da conversa-raiz: novo, com modelo e processo compartilhado', () => {
  const e = a.traduzirEntrada(ler('inicio.json'));
  assert.deepEqual([e.tipo, e.origem, typeof e.modelo, e.processoCompartilhado], ['inicio', 'novo', 'string', true]);
});

test('ferramenta fora do seletor é recusa (erro de entrada no antes)', () => {
  for (const nome of ['invoke_subagent', 'read_file', 'call_mcp_tool']) {
    assert.throws(() => a.traduzirEntrada(ler('pre-run-command.json', { toolCall: { name: nome, args: {} } })), e => e.tipo === 'antes');
  }
});

test('toolCall ou args que não são objeto: erro de entrada', () => {
  for (const toolCall of ['run_command', { name: 'run_command', args: 'x' }]) {
    assert.throws(() => a.traduzirEntrada(ler('pre-run-command.json', { toolCall })), e => e.tipo === 'antes');
  }
});

test('run_command: comando posix (fora do Windows) e args.Cwd absoluto no lugar do cwd do topo', () => {
  const e = a.traduzirEntrada(ler('pre-run-command.json'));
  assert.equal(e.acao.comando, 'git push origin main');
  if (process.platform !== 'win32') assert.equal(e.acao.shell, 'posix');
  const outra = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-cwd-'));
  const j = ler('pre-run-command.json');
  j.toolCall.args.Cwd = outra;
  assert.equal(a.traduzirEntrada(j).cwd, outra);
});

test('edit_file e write_file são edição com o Path', () => {
  for (const [arquivo, ferramenta] of [['pre-edit-file.json', 'edit_file'], ['pre-write-file.json', 'write_file']]) {
    const e = a.traduzirEntrada(ler(arquivo));
    assert.deepEqual(e.acao, { tipo: 'edicao', arquivo: '/tmp/loja/nota.txt', ferramenta });
  }
});

test('saídas: allow, deny por JSON, T0 por código 2, injectSteps no começo, {} no Stop', () => {
  const antes = { tipo: 'antes', acao: { tipo: 'comando', comando: 'x' } };
  assert.deepEqual(a.traduzirSaida(antes, { decisao: 'permite' }), { saida: '{"decision":"allow"}', erro: '', codigo: 0 });
  const r = a.traduzirSaida(antes, { decisao: 'recusa', mensagem: 'Recusado (T5): x\nFaça: y' });
  assert.deepEqual([JSON.parse(r.saida), r.codigo], [{ decision: 'deny', reason: 'Recusado (T5): x\nFaça: y' }, 0]);
  const t0 = a.traduzirSaida(antes, { decisao: 'recusa', mensagem: 'Recusado (T0): quebrou\nFaça: rode tools/ah doctor' });
  assert.deepEqual([t0.saida, t0.codigo], ['', 2]);
  assert.match(t0.erro, /T0/);
  const ini = a.traduzirSaida({ tipo: 'inicio' }, { contexto: 'Sessão 0000 (executor)' });
  assert.deepEqual(JSON.parse(ini.saida), { injectSteps: [{ systemMessage: { systemMessage: 'Sessão 0000 (executor)' } }] });
  assert.equal(a.traduzirSaida({ tipo: 'inicio' }, { contexto: '' }).saida, '{}');
  const stop = a.traduzirEntrada(ler('stop.json', { continuationActive: true }));
  assert.deepEqual(a.traduzirSaida(stop, {}), { saida: '{}', erro: '', codigo: 0 });
  assert.deepEqual(a.traduzirSaida({ tipo: 'sinal' }, { aviso: 'Aviso: x' }), { saida: '{}', erro: 'Aviso: x', codigo: 0 });
});

test('tipoProvavel lê o objeto e o texto cru; acaoLeniente nunca lança', () => {
  assert.equal(a.tipoProvavel(ler('stop.json')), 'sinal');
  assert.equal(a.tipoProvavel('{"hookEventName":"PreToolUse", quebrado'), 'antes');
  assert.equal(a.tipoProvavel({ hookEventName: 'Outro' }), 'desconhecido');
  assert.deepEqual(a.acaoLeniente(ler('pre-run-command.json')), { tipo: 'comando', comando: 'git push origin main', shell: process.platform === 'win32' ? undefined : 'posix' });
  assert.equal(a.acaoLeniente(null), null);
  assert.equal(a.acaoLeniente({ toolCall: 1 }), null);
});

test('sessaoNoAmbiente e superficie', () => {
  const meta = JSON.stringify({ conversationId: 'filha', rootConversationId: 'raiz' });
  assert.equal(a.sessaoNoAmbiente({ ANTIGRAVITY_SOURCE_METADATA: meta, ANTIGRAVITY_CONVERSATION_ID: 'filha' }), 'raiz');
  assert.equal(a.sessaoNoAmbiente({ ANTIGRAVITY_SOURCE_METADATA: '{', ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'c1');
  assert.equal(a.sessaoNoAmbiente({ ANTIGRAVITY_SOURCE_METADATA: '{"rootConversationId":"../x"}', ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'c1');
  assert.equal(a.sessaoNoAmbiente({}), null);
  assert.equal(a.superficie({ ANTIGRAVITY_LS_VERSION: 'cli-1.5.24' }), 'cli-1.5.24');
  assert.equal(a.superficie({}), null);
});

test('fora de projeto do harness, o gancho permite com {"decision":"allow"}: saída vazia bloquearia a ferramenta', t => {
  const p = criarRepo();
  const fora = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-agy-fora-'));
  t.after(() => { p.limpar(); fs.rmSync(fora, { recursive: true, force: true }); });
  const gancho = nome => p.ah(['gancho', 'antigravity'], { cwd: fora, entrada: JSON.stringify(ler(nome, { cwd: fora, workspacePaths: [fora] })), env: { CLAUDE_PROJECT_DIR: '' } });
  const antes = gancho('pre-run-command.json');
  assert.deepEqual([antes.codigo, antes.saida.trim(), antes.erro], [0, '{"decision":"allow"}', '']);
  const fim = gancho('stop.json');
  assert.deepEqual([fim.codigo, fim.saida.trim(), fim.erro], [0, '{}', '']);
});
