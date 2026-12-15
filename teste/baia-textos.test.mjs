// Textos da baia: o passo 5 do README a liga e diz como desligá-la, a referência dos comandos tem a seção dela,
// e o trecho do método traz a fala do agente (seção 2.3 do desenho da Baia).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('README passo 5 liga a baia e diz como desligá-la; o trecho do método traz a fala do agente', () => {
  const readme = fs.readFileSync(path.join(RAIZ, 'README.md'), 'utf8');
  const passo5 = readme.slice(readme.indexOf('\n5. **Ligar o método.**'), readme.indexOf('\n6. '));
  const bloco = passo5.match(/```json\n\s*(.*?)\n\s*```/s);
  assert.equal(JSON.parse(`{${bloco[1]}}`).extensoes.baia, true);
  assert.match(passo5, /"baia": false/);
  assert.match(passo5, /AH_BAIA=0/);
  const trecho = fs.readFileSync(path.join(RAIZ, 'nucleo', 'extensoes', 'metodo', 'modelos', 'agents-metodo.md'), 'utf8');
  assert.ok(trecho.includes('Ao concluir uma entrega (plano aprovado, frente fechada, versão lançada), o agente pode encerrar com uma frase curta como a Baia, a puma do Baia Harness: no máximo uma por entrega, até 12 palavras, ligada ao que aconteceu; nunca em recusa, erro ou no meio de um passo.'));
  const comandos = fs.readFileSync(path.join(RAIZ, 'docs', 'referencia', 'comandos.md'), 'utf8');
  assert.match(comandos, /^\| `baia` \| .* \| "baia" \|$/m);
  assert.match(comandos, /^## baia$/m);
});

// A marca é Baia Harness; o repositório continua agent-harness, e "Agent Harness" só fica nos registros históricos
// de docs/superpowers/.
test('a marca: README com o título Baia Harness, o nome do repositório e a história apontada; nada de "Agent Harness"', () => {
  const readme = fs.readFileSync(path.join(RAIZ, 'README.md'), 'utf8');
  assert.match(readme, /^# Baia Harness\n\n\*\*agent-harness\*\*: /);
  assert.match(readme, /"BAI-a"/);
  assert.match(readme, /IFSul – Câmpus Passo Fundo/);
  assert.match(readme, /agent-harness-identidade\/blob\/main\/docs\/marca\.md#o-nome-e-a-mascote/);
  const pendentes = [];
  const percorrer = rel => {
    for (const e of fs.readdirSync(path.join(RAIZ, rel), { withFileTypes: true })) {
      const filho = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) { if (!['.git', '.claude', 'node_modules', 'superpowers'].includes(e.name)) percorrer(filho); continue; }
      if (/\.(md|mjs|json|txt)$/.test(e.name) && fs.readFileSync(path.join(RAIZ, filho), 'utf8').includes('Agent Harness')) pendentes.push(filho);
    }
  };
  percorrer('');
  assert.deepEqual(pendentes.filter(f => f !== 'teste/baia-textos.test.mjs'), []);
});
