#!/usr/bin/env node
// Conferidor de cores falso, para os testes: sai com 1 e imprime arquivo:linha para cada #rrggbb
// fora das pastas de --ignorar e das que o real ignora pelo nome, em qualquer nível; sai com 0 sem achado.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const ignorar = [];
let pasta = '.';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--ignorar') ignorar.push(path.resolve(args[++i]));
  else if (!args[i].startsWith('--')) pasta = args[i];
}
const PADRAO = /#[0-9a-f]{6}/i;
const IGNORADAS = new Set(['.git', '.harness', 'node_modules', 'tools']);
const achados = [];
const varrer = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const caminho = path.join(dir, e.name);
    const abs = path.resolve(caminho);
    const rel = path.relative('.', abs).split(path.sep).join('/');
    if ((e.isDirectory() && IGNORADAS.has(e.name)) || ignorar.some(i => abs === i || abs.startsWith(i + path.sep))) continue;
    if (e.isDirectory()) varrer(caminho);
    else fs.readFileSync(caminho, 'utf8').split('\n').forEach((l, n) => { if (PADRAO.test(l)) achados.push(`${rel}:${n + 1}`); });
  }
};
varrer(pasta);
for (const a of achados) console.log(a);
process.exit(achados.length ? 1 : 0);
