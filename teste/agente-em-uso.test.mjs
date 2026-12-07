import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, utimesSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ADAPTADORES, agenteEmUso, sessaoDoAmbiente, avisoSemGancho } from '../nucleo/adaptadores/registro.mjs';
import * as antigravity from '../nucleo/adaptadores/antigravity.mjs';
import * as claudeCode from '../nucleo/adaptadores/claude-code.mjs';
import { tocarGancho } from '../nucleo/lib/sessao.mjs';
import { criarProjeto } from './apoio/repo.mjs';

test('Antigravity é reconhecido pelas variáveis dele', () => {
  assert.equal(agenteEmUso({ ANTIGRAVITY_AGENT: '1' }), 'antigravity');
  assert.equal(agenteEmUso({ ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'antigravity');
});

test('agy aberto dentro do Claude Code: vale o Antigravity, com o id dele', () => {
  const env = { CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' };
  assert.deepEqual([agenteEmUso(env), sessaoDoAmbiente(env)], ['antigravity', 'agy-1']);
});

test('Claude Code aberto dentro do agy: AH_AGENTE=claude-code dá o Claude Code e o id dele', () => {
  const env = { AH_AGENTE: 'claude-code', CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' };
  assert.deepEqual([agenteEmUso(env), sessaoDoAmbiente(env)], ['claude-code', 'claude-1']);
});

test('claudeCode.sessaoNoAmbiente lê CLAUDE_CODE_SESSION_ID', () => {
  assert.equal(claudeCode.sessaoNoAmbiente({ CLAUDE_CODE_SESSION_ID: 'claude-1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' }), 'claude-1');
  assert.equal(claudeCode.sessaoNoAmbiente({ ANTIGRAVITY_CONVERSATION_ID: 'agy-1' }), null);
  assert.equal(claudeCode.sessaoNoAmbiente({ CLAUDE_CODE_SESSION_ID: '' }), null);
});

test('sessaoDoAmbiente só consulta adaptador do registro, nunca herdado do protótipo', () => {
  Object.prototype.sessaoNoAmbiente = () => 'do-prototipo';
  try {
    assert.equal(sessaoDoAmbiente({ AH_AGENTE: 'constructor', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
    assert.equal(sessaoDoAmbiente({ AH_AGENTE: 'toString', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
  } finally {
    delete Object.prototype.sessaoNoAmbiente;
  }
});

test('comando do subagente cai na sessão-mãe', () => {
  const env = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'filha', ANTIGRAVITY_SOURCE_METADATA: JSON.stringify({ conversationId: 'filha', rootConversationId: 'mae' }) };
  assert.equal(sessaoDoAmbiente(env), 'mae');
});

test('metadado ruim cai para o id da conversa', () => {
  for (const m of ['{', JSON.stringify({ rootConversationId: '../x' }), JSON.stringify({})]) {
    assert.equal(sessaoDoAmbiente({ ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'c1', ANTIGRAVITY_SOURCE_METADATA: m }), 'c1');
  }
});

test('AH_SESSAO vale primeiro; Claude Code e agente sem adaptador como hoje', () => {
  assert.equal(sessaoDoAmbiente({ AH_SESSAO: 'manual', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'manual');
  assert.equal(sessaoDoAmbiente({ CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
  assert.equal(sessaoDoAmbiente({ CODEX_THREAD_ID: 't1', CLAUDE_CODE_SESSION_ID: 'claude-1' }), 'claude-1');
  assert.equal(sessaoDoAmbiente({}), null);
});

test('ah whoami no Antigravity usa o id da conversa', t => {
  const p = criarProjeto();
  t.after(() => p.limpar?.());
  const r = p.ah(['whoami'], { env: { AH_SESSAO: '', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' } });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Sessão agy-1/);
});

// ---- Aviso de gancho parado (avisoSemGancho)
function estadoComMarca(t, idadeMs) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'ah-aviso-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  if (idadeMs !== null) {
    tocarGancho(dir, 's1');
    const quando = new Date(Date.now() - idadeMs);
    utimesSync(path.join(dir, 'sessoes', 's1.gancho'), quando, quando);
  }
  return dir;
}
const CLAUDE = { CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 's1' };
const AGY = { ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 's1' };
const LIGADOS = { agentes: ['claude-code', 'antigravity'] };
const aviso = (env, dirEstado, config = LIGADOS, sessaoId = 's1') => avisoSemGancho({ env, config, dirEstado, sessaoId });

test('Claude Code com marca velha não avisa: o comando ! e o Monitor não passam pelo gancho', t => {
  assert.equal(aviso(CLAUDE, estadoComMarca(t, 10 * 60 * 1000)), null);
});

test('Claude Code com marca fresca não avisa', t => {
  assert.equal(aviso(CLAUDE, estadoComMarca(t, 1000)), null);
});

test('Claude Code sem marca avisa: o SessionStart sempre a cria', t => {
  const r = aviso(CLAUDE, estadoComMarca(t, null));
  assert.match(r?.motivo ?? '', /os ganchos do claude-code não rodaram/);
  assert.ok(r.faca);
});

test('Antigravity com marca velha avisa: o adaptador declara a janela', t => {
  assert.equal(typeof antigravity.JANELA_DO_GANCHO_MS, 'number');
  assert.match(aviso(AGY, estadoComMarca(t, antigravity.JANELA_DO_GANCHO_MS + 1000))?.motivo ?? '', /os ganchos do antigravity não rodaram/);
  assert.equal(aviso(AGY, estadoComMarca(t, 1000)), null);
});

test('avisoSemGancho fica calado fora das condições', t => {
  const dir = estadoComMarca(t, null);
  assert.equal(aviso({ ...AGY, AH_SESSAO: 's1' }, dir), null, 'AH_SESSAO');
  assert.equal(aviso(AGY, dir, LIGADOS, null), null, 'sem sessão');
  assert.equal(aviso({}, dir), null, 'terminal comum');
  assert.equal(aviso(AGY, dir, { agentes: ['claude-code'] }), null, 'agente fora de agentes');
  assert.equal(aviso(AGY, dir, {}), null, 'config sem agentes');
  assert.equal(aviso({ AH_AGENTE: 'constructor' }, dir, { agentes: ['constructor'] }), null, 'nome que não é adaptador');
  // Adaptador que não entrega o `antes`: sem travas, nada a avisar.
  ADAPTADORES.parcial = { EVENTOS_ENTREGUES: ['inicio', 'sinal'] };
  t.after(() => delete ADAPTADORES.parcial);
  assert.equal(aviso({ AH_AGENTE: 'parcial' }, dir, { agentes: ['parcial'] }), null, 'adaptador sem antes');
});
