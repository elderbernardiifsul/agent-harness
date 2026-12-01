import { test } from 'node:test';
import assert from 'node:assert/strict';
import ext from '../nucleo/extensoes/identidade/extensao.mjs';
import { validarConfig } from '../nucleo/extensoes/identidade/extensao.mjs';

test('a extensão exporta a forma da interface v1 e o mesmo validarConfig', () => {
  assert.equal(ext.versaoDaInterface, 1);
  assert.equal(ext.validarConfig, validarConfig);
  assert.deepEqual(Object.keys(ext.comandos), ['identidade']);
  assert.deepEqual(ext.comandos.identidade.requisitos, { sessao: false });
});

test('validarConfig aceita origem, versão e destino válidos', () => {
  assert.equal(validarConfig({ origem: 'x' }), null);
  assert.equal(validarConfig({ origem: 'x', versao: 'v1.2.3' }), null);
  assert.equal(validarConfig({ origem: 'x', destino: 'ui/identidade' }), null);
  assert.equal(validarConfig({ origem: '../id', versao: 'v0.10.0', destino: 'a/b' }), null);
});

test('validarConfig recusa citando o campo', () => {
  const casos = [
    [{}, 'origem'],
    [{ origem: '' }, 'origem'],
    [{ origem: 3 }, 'origem'],
    [{ origem: 'x', tema: 1 }, 'tema'],
    [{ origem: 'x', versao: '1.2.3' }, 'versao'],
    [{ origem: 'x', versao: 'v1.2' }, 'versao'],
    [{ origem: 'x', destino: '/abs' }, 'destino'],
    [{ origem: 'x', destino: 'C:\\abs' }, 'destino'],
    [{ origem: 'x', destino: '../fora' }, 'destino'],
    [{ origem: 'x', destino: 'a/../b' }, 'destino'],
    [{ origem: 'x', destino: '' }, 'destino'],
    [{ origem: 'x', destino: '.' }, 'destino'],
    [{ origem: 'x', destino: './' }, 'destino'],
    [{ origem: 'x', destino: './/.' }, 'destino'],
    [{ origem: ' x' }, 'origem'],
    [{ origem: 'x\n' }, 'origem'],
  ];
  for (const nome of ['.git', '.harness', 'tools', '.claude', '.agents', '.opencode']) {
    casos.push([{ origem: 'x', destino: nome }, 'destino'], [{ origem: 'x', destino: `${nome}/sub` }, 'destino']);
    const maiusculo = nome.toUpperCase();
    casos.push([{ origem: 'x', destino: maiusculo }, 'destino'], [{ origem: 'x', destino: `${maiusculo}/sub` }, 'destino']);
  }
  for (const nome of ['.Claude', '.Git']) {
    casos.push([{ origem: 'x', destino: nome }, 'destino']);
  }
  for (const [c, campo] of casos) {
    const m = validarConfig(c);
    assert.equal(typeof m, 'string', JSON.stringify(c));
    assert.ok(m.includes(campo), `${JSON.stringify(c)} -> ${m}`);
  }
});
