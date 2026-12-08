// Registro dos adaptadores de agente: o `ah gancho <nome>` e o `doctor` leem daqui.
// Adaptador novo: escreva nucleo/adaptadores/<nome>.mjs e acrescente-o em ADAPTADORES
// (roteiro: docs/agentes/escrever-um-adaptador.md).
import * as claudeCode from './claude-code.mjs';
import * as antigravity from './antigravity.mjs';
import { idadeDoGanchoMs } from '../lib/sessao.mjs';

export const ADAPTADORES = { 'claude-code': claudeCode, antigravity };

export const EVENTOS_DO_CONTRATO = ['inicio', 'sinal', 'antes', 'fim'];

// O que deixa de valer quando o agente não entrega um dos eventos (degradação declarada).
export const O_QUE_SE_PERDE = {
  inicio: 'sem resumo no começo nem herança da frente na continuação; a sessão só se registra no primeiro sinal de vida ou no ah open (mande o agente rodar tools/ah whoami no começo)',
  sinal: 'o sinal de vida só se renova a cada ferramenta (antes); sessão parada mais que o prazo do sinal parece morta (frente órfã, worktree sem a T4)',
  antes: 'sem travas automáticas: nada é recusado antes de rodar',
  fim: 'a sessão não se encerra pelo agente; vale a vida do processo e do sinal',
};

// Variáveis que indicam o agente que roda o comando, na ordem em que se consultam: um agente
// aberto de dentro de outro herda as variáveis do pai, por isso as do Claude Code vêm por último
// (docs/referencia/capacidades-por-agente.md, "Detalhes que afetam o código", item 2).
const INDICADORES = [
  ['opencode', ['OPENCODE_SESSION_ID', 'OPENCODE']],
  ['codex', ['CODEX_THREAD_ID', 'CODEX_SESSION_ID', 'CODEX_CI']],
  ['antigravity', ['ANTIGRAVITY_AGENT', 'ANTIGRAVITY_CONVERSATION_ID']],
  ['claude-code', ['CLAUDE_CODE_SESSION_ID', 'CLAUDECODE']],
];

// Nome do agente em uso: AH_AGENTE, se definida; senão o primeiro indicador presente; senão null.
export function agenteEmUso(env = {}) {
  const declarado = typeof env.AH_AGENTE === 'string' ? env.AH_AGENTE.trim() : '';
  if (declarado) return declarado;
  for (const [nome, variaveis] of INDICADORES) {
    if (variaveis.some(v => typeof env[v] === 'string' && env[v] !== '')) return nome;
  }
  return null;
}

// O adaptador registrado com esse nome, ou null (nome fora do registro, como `constructor`, não vale).
const adaptadorDe = nome => (typeof nome === 'string' && Object.hasOwn(ADAPTADORES, nome) ? ADAPTADORES[nome] : null);

// Id da sessão do comando: AH_SESSAO; senão o que o adaptador do agente em uso lê do ambiente;
// senão CLAUDE_CODE_SESSION_ID, que mantém o comportamento de antes para agente sem adaptador.
export function sessaoDoAmbiente(env = {}) {
  return env.AH_SESSAO
    || adaptadorDe(agenteEmUso(env))?.sessaoNoAmbiente?.(env)
    || env.CLAUDE_CODE_SESSION_ID
    || null;
}

// O gancho do agente toca a marca `sessoes/<id>.gancho` em todo evento. Marca ausente num comando do
// agente quer dizer que os ganchos não rodaram nesta sessão. Marca velha só conta para o adaptador que
// exporta JANELA_DO_GANCHO_MS: nele, o próprio `tools/ah` passa antes pelo gancho, e a marca tem segundos.
// No Claude Code há comandos que não passam pelo gancho (o modo `!` do usuário, o Monitor), e o
// SessionStart sempre cria a marca: lá, só a ausência avisa.
// { motivo, faca } quando o agente em uso deveria entregar o `antes` e a marca falta ou venceu; senão null.
export function avisoSemGancho({ env = {}, config, dirEstado, sessaoId, agora = Date.now() }) {
  if (env.AH_SESSAO || !sessaoId) return null;
  const agente = agenteEmUso(env);
  const adaptador = adaptadorDe(agente);
  if (!adaptador || !Array.isArray(config?.agentes) || !config.agentes.includes(agente)) return null;
  if (!adaptador.EVENTOS_ENTREGUES?.includes('antes')) return null;
  const idade = idadeDoGanchoMs(dirEstado, sessaoId, agora);
  const janela = adaptador.JANELA_DO_GANCHO_MS ?? Infinity;
  if (idade !== null && idade <= janela) return null;
  const superficie = adaptador.superficie?.(env);
  return {
    motivo: `os ganchos do ${agente} não rodaram nesta sessão${superficie ? ` (${superficie})` : ''}: as travas automáticas não valem`,
    faca: adaptador.FACA_SEM_GANCHO ?? 'confira os ganchos do agente (ah init os instala) e rode tools/ah doctor',
  };
}
