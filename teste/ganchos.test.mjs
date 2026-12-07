import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesclarGanchosAntigravity } from '../nucleo/lib/ganchos.mjs';

const MODELO = { 'agent-harness': { Stop: [{ type: 'command', command: '../tools/ah gancho antigravity' }] } };
const LINT = { Stop: [{ command: './lint.sh' }] };

test('antigravity: o gancho do harness entra depois dos de terceiros', () => {
  const r = mesclarGanchosAntigravity({ 'lint-da-ana': LINT }, MODELO);
  assert.deepEqual(r, { 'lint-da-ana': LINT, 'agent-harness': MODELO['agent-harness'] });
  assert.deepEqual(Object.keys(r), ['lint-da-ana', 'agent-harness']);
});

test('antigravity: o agent-harness antigo é trocado na mesma posição', () => {
  const r = mesclarGanchosAntigravity({ 'agent-harness': { Stop: [] }, 'lint-da-ana': LINT }, MODELO);
  assert.deepEqual(Object.keys(r), ['agent-harness', 'lint-da-ana']);
  assert.deepEqual(r['agent-harness'], MODELO['agent-harness']);
});

test('antigravity: aplicar duas vezes dá o mesmo resultado, e a entrada não é alterada', () => {
  const atual = { 'lint-da-ana': LINT };
  const uma = mesclarGanchosAntigravity(atual, MODELO);
  assert.deepEqual(atual, { 'lint-da-ana': LINT });
  assert.deepEqual(mesclarGanchosAntigravity(uma, MODELO), uma);
});
