// A demonstração do laboratório (README, "Laboratório") roda o ciclo inteiro numa pasta descartável.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../docs/video/apresentacao/demo/capturar.sh', import.meta.url));

// Os passos que mostram uma recusa. Os outros terminam com código 0.
const RECUSAS = { '09-t4': 2, '10-t5': 2, '11-t2': 2, '13-open-carla-recusa': 1, '18-close-antes': 1 };

test('a demonstração do laboratório vai do init ao close, com as recusas previstas', { skip: process.platform === 'win32' }, t => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-teste-demo-'));
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
  const saidas = path.join(pasta, 'saidas');
  const r = spawnSync('bash', [SCRIPT, path.join(pasta, 'demo'), saidas], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);

  const passos = fs.readdirSync(saidas).map(f => f.replace(/\.txt$/, ''));
  assert.equal(passos.length, 22);
  for (const passo of passos) {
    const texto = fs.readFileSync(path.join(saidas, `${passo}.txt`), 'utf8');
    assert.match(texto, new RegExp(`\\[código ${RECUSAS[passo] ?? 0}\\]\\n$`), `${passo}:\n${texto}`);
  }
  assert.match(fs.readFileSync(path.join(saidas, '20-close.txt'), 'utf8'), /carrinho fechada/);
});

test('a demonstração para com código diferente de 0 quando a preparação falha', { skip: process.platform === 'win32' }, t => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-teste-demo-'));
  t.after(() => fs.rmSync(pasta, { recursive: true, force: true }));
  // Um git que recusa o switch, como recusava quando o script pedia um ramo que o init não criava.
  const bin = path.join(pasta, 'bin');
  fs.mkdirSync(bin);
  const git = spawnSync('bash', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  fs.writeFileSync(path.join(bin, 'git'), `#!/bin/sh\n[ "$1" = switch ] && exit 128\nexec "${git}" "$@"\n`, { mode: 0o755 });
  const r = spawnSync('bash', [SCRIPT, path.join(pasta, 'demo'), path.join(pasta, 'saidas')], {
    encoding: 'utf8', env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}` },
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /não consegui commitar o harness no ramo de integração/);
});
