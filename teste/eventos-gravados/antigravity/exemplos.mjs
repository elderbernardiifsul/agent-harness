// Exemplos de entrada do Antigravity (agy 1.5.24) para os testes de contrato (teste/contrato-do-adaptador.mjs).
// Os JSON são os da sondagem de 04/12/2026 (docs/superpowers/specs/2026-12-04-adaptador-antigravity-design.md),
// anonimizados; aqui só se troca a pasta gravada (`/tmp/loja`) pela pasta do teste e, nos derivados, um campo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));

function ler(nome, cwd, troca = {}) {
  return { ...JSON.parse(fs.readFileSync(path.join(DIR, nome), 'utf8')), cwd, workspacePaths: [cwd], ...troca };
}

export function exemplos(cwd) {
  const comFerramenta = (nome, args) => ler('pre-run-command.json', cwd, { toolCall: { id: 'call_1', name: nome, args } });
  const run = c => comFerramenta('run_command', { CommandLine: c });
  const ID = '../x';
  return {
    inicio: { novo: ler('inicio.json', cwd) }, // sem continuacao: o agente não informa origem
    sinal: [ler('stop.json', cwd), ler('inicio-subagente.json', cwd)],
    antes: {
      recusado: { entrada: ler('pre-run-command.json', cwd), comando: 'git push origin main' },
      permitido: { entrada: run('git status'), comando: 'git status' },
      edicao: { entrada: comFerramenta('write_file', { Path: path.join(cwd, 'nota.txt'), Content: 'oi' }), arquivo: path.join(cwd, 'nota.txt') },
    },
    invalidas: [
      { entrada: ler('pre-run-command.json', cwd, { rootConversationId: ID, conversationId: ID }), tipo: 'antes' },
      { entrada: comFerramenta('invoke_subagent', {}), tipo: 'antes' },
    ],
  };
}
