import fs from 'node:fs';
import path from 'node:path';
import { ErroDeUso } from './caminhos.mjs';

const eObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const FIM_DO_COMANDO_DO_HARNESS = 'tools/ah gancho claude-code';

// Entrada do harness num grupo de ganchos do Claude Code: o comando termina em `tools/ah gancho claude-code`.
const eDoHarness = h => eObjeto(h) && typeof h.command === 'string' && h.command.trim().endsWith(FIM_DO_COMANDO_DO_HARNESS);

// Mescla os ganchos do modelo em `settings.hooks`, sem tocar no resto. As entradas antigas do
// harness saem (inclusive de um grupo com seletor antigo, onde os ganchos de terceiros ficam)
// e o grupo do modelo entra no lugar da primeira delas; sem entrada antiga, vai para o fim.
export function mesclarGanchos(settings, modelo) {
  const novo = structuredClone(settings);
  novo.hooks = eObjeto(novo.hooks) ? novo.hooks : {};
  for (const [evento, gruposDoModelo] of Object.entries(modelo.hooks)) {
    const resultado = [];
    let lugar = -1;
    for (const grupo of novo.hooks[evento] ?? []) {
      const ganchos = eObjeto(grupo) && Array.isArray(grupo.hooks) ? grupo.hooks : null;
      if (!ganchos || !ganchos.some(eDoHarness)) { resultado.push(grupo); continue; }
      if (lugar < 0) lugar = resultado.length;
      const restantes = ganchos.filter(h => !eDoHarness(h));
      if (restantes.length) resultado.push({ ...grupo, hooks: restantes });
    }
    resultado.splice(lugar < 0 ? resultado.length : lugar, 0, ...structuredClone(gruposDoModelo));
    novo.hooks[evento] = resultado;
  }
  return novo;
}

// No Antigravity cada chave de `.agents/hooks.json` é um conjunto de ganchos com nome; o do harness
// é `agent-harness`. Trocar só essa chave mantém os conjuntos de terceiros, e a ordem das chaves.
export function mesclarGanchosAntigravity(atual, modelo) {
  const novo = structuredClone(atual);
  novo['agent-harness'] = structuredClone(modelo['agent-harness']);
  return novo;
}

// Motivo da recusa (ou null) para o conteúdo já lido do arquivo de ganchos de cada agente.
function conferirClaude(atual) {
  if (!eObjeto(atual)) return 'não é um objeto JSON';
  if ('hooks' in atual && !eObjeto(atual.hooks)) return 'tem "hooks" que não é um objeto';
  for (const [evento, grupos] of Object.entries(atual.hooks ?? {})) {
    if (!Array.isArray(grupos)) return `tem "hooks.${evento.slice(0, 40)}" que não é uma lista`;
  }
  return null;
}

function conferirAntigravity(atual) {
  if (!eObjeto(atual)) return 'não é um objeto JSON';
  if ('agent-harness' in atual && !eObjeto(atual['agent-harness'])) return 'tem "agent-harness" que não é um objeto';
  return null;
}

// Onde cada agente guarda os ganchos, qual o modelo (em modelos/), como mesclar e como conferir.
export const INSTALACAO = {
  'claude-code': { arquivo: '.claude/settings.json', modelo: 'claude-code/ganchos.json', mesclar: mesclarGanchos, conferir: conferirClaude },
  antigravity: { arquivo: '.agents/hooks.json', modelo: 'antigravity/ganchos.json', mesclar: mesclarGanchosAntigravity, conferir: conferirAntigravity },
};

// Lê o arquivo de ganchos do agente e devolve o texto mesclado, ou null se nada muda. Arquivo
// inválido recusa antes de o init gravar qualquer coisa.
export function ganchosMesclados(raiz, dirModelos, agente) {
  const { arquivo: rel, modelo: relModelo, mesclar, conferir } = INSTALACAO[agente];
  const arquivo = path.join(raiz, ...rel.split('/'));
  const modelo = JSON.parse(fs.readFileSync(path.join(dirModelos, ...relModelo.split('/')), 'utf8'));
  const recusar = motivo => new ErroDeUso(`${rel} ${motivo}; não mexi nele\nPróximo passo: conserte ${rel} (ou apague-o) e rode ah init de novo`);
  let texto = null;
  try { texto = fs.readFileSync(arquivo, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw recusar(`não pôde ser lido (${e.code ?? e.message})`); }
  let atual = {};
  if (texto !== null) {
    try { atual = JSON.parse(texto); } catch { throw recusar('não é JSON válido'); }
    const motivo = conferir(atual);
    if (motivo) throw recusar(motivo);
  }
  const final = `${JSON.stringify(mesclar(atual, modelo), null, 2)}\n`;
  return final === texto ? null : final;
}
