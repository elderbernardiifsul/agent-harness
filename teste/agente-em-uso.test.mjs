import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agenteEmUso, sessaoDoAmbiente } from '../nucleo/adaptadores/registro.mjs';
import { criarProjeto } from './apoio/repo.mjs';

test('Antigravity é reconhecido pelas variáveis dele', () => {
  assert.equal(agenteEmUso({ ANTIGRAVITY_AGENT: '1' }), 'antigravity');
  assert.equal(agenteEmUso({ ANTIGRAVITY_CONVERSATION_ID: 'c1' }), 'antigravity');
});

test('agy aberto dentro do Claude Code: vale o Antigravity, com o id dele', () => {
  const env = { CLAUDECODE: '1', CLAUDE_CODE_SESSION_ID: 'claude-1', ANTIGRAVITY_AGENT: '1', ANTIGRAVITY_CONVERSATION_ID: 'agy-1' };
  assert.deepEqual([agenteEmUso(env), sessaoDoAmbiente(env)], ['antigravity', 'agy-1']);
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
