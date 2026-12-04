// Adaptador do Antigravity (CLI `agy`): traduz o JSON que o gancho recebe na entrada padrão para
// o contrato neutro (contrato.mjs) e a resposta do contrato para saída, erro e código.
// Formato conferido na sondagem de 04/12/2026 (agy 1.5.24); a correspondência de eventos e a
// saída estão em docs/superpowers/specs/2026-12-04-adaptador-antigravity-design.md (seções 5 e 6).
import fs from 'node:fs';
import path from 'node:path';
import { validarNomeSeguro } from '../lib/estado.mjs';

export const AGENTE = 'antigravity';
// Não há evento de fim: a sessão morre com o processo do agente ou com o sinal (registro.mjs, O_QUE_SE_PERDE).
export const EVENTOS_ENTREGUES = ['inicio', 'sinal', 'antes'];
// O que fazer quando o gancho não está ligado (usada pelo doctor).
export const FACA_SEM_GANCHO = 'abra o projeto no agy (o CLI do Antigravity) ou confira os ganchos com /hooks; depois rode tools/ah doctor';
// Todo comando de shell e toda edição do agente passam pelo PreToolUse, inclusive o `tools/ah`: marca do
// gancho com mais de 2 minutos num comando do agente quer dizer que os ganchos pararam (registro.mjs, avisoSemGancho).
export const JANELA_DO_GANCHO_MS = 2 * 60 * 1000;

const LIMITE_ID = 128;
const EVENTOS = { SessionStart: 'inicio', Stop: 'sinal', PreToolUse: 'antes' };
// Ferramenta -> campo de toolCall.args com o comando ou o arquivo.
const COMANDOS = { run_command: 'CommandLine' };
const EDICOES = { write_file: 'Path', edit_file: 'Path' };

// Entrada que não serve. `tipo` é o tipo provável do evento no contrato (ou 'desconhecido'),
// para o gancho saber qual regra de quebra aplicar.
export class ErroDeEntrada extends Error {
  constructor(motivo, tipo) {
    super(motivo);
    this.name = 'ErroDeEntrada';
    this.tipo = tipo;
  }
}

const eObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const descrever = v => (typeof v === 'string' ? JSON.stringify(v.slice(0, 40)) : typeof v);
const textoNaoVazio = v => typeof v === 'string' && v !== '';

// Tipo provável do evento a partir do JSON ou do texto cru (quando o JSON não fecha).
export function tipoProvavel(entrada) {
  if (eObjeto(entrada)) return Object.hasOwn(EVENTOS, entrada.hookEventName) ? EVENTOS[entrada.hookEventName] : 'desconhecido';
  if (typeof entrada === 'string') {
    const m = /"hookEventName"\s*:\s*"([A-Za-z]+)"/.exec(entrada);
    if (m && Object.hasOwn(EVENTOS, m[1])) return EVENTOS[m[1]];
  }
  return 'desconhecido';
}

// O cwd tem de ser uma pasta absoluta que existe: relativo seria resolvido contra a pasta do processo.
function pastaAbsoluta(cwd) {
  if (typeof cwd !== 'string' || cwd === '' || !path.isAbsolute(cwd)) return false;
  try {
    return fs.statSync(cwd).isDirectory();
  } catch {
    return false;
  }
}

function acaoDe(json, tipo) {
  const chamada = json.toolCall;
  if (!eObjeto(chamada)) throw new ErroDeEntrada('toolCall não é um objeto', tipo);
  if (!eObjeto(chamada.args)) throw new ErroDeEntrada('toolCall.args não é um objeto', tipo);
  const nome = chamada.name;
  if (Object.hasOwn(COMANDOS, nome)) {
    const comando = chamada.args[COMANDOS[nome]];
    if (typeof comando !== 'string') throw new ErroDeEntrada(`args.${COMANDOS[nome]} de ${nome} não é texto`, tipo);
    return process.platform === 'win32' ? { tipo: 'comando', comando } : { tipo: 'comando', comando, shell: 'posix' };
  }
  if (Object.hasOwn(EDICOES, nome)) {
    const arquivo = chamada.args[EDICOES[nome]];
    if (!textoNaoVazio(arquivo)) throw new ErroDeEntrada(`args.${EDICOES[nome]} de ${nome} não é um caminho`, tipo);
    return { tipo: 'edicao', arquivo, ferramenta: nome };
  }
  // As demais ferramentas (invoke_subagent, read_file...) não deviam chegar: o seletor do gancho as exclui.
  throw new ErroDeEntrada(`ferramenta desconhecida: ${descrever(nome)}`, tipo);
}

// Ação que dá para tirar de uma entrada que falhou na tradução, só para as exceções da
// regra de quebra (chamada ao `ah`, edição da configuração). Nunca lança.
export function acaoLeniente(json) {
  try {
    return eObjeto(json) ? acaoDe(json, 'antes') : null;
  } catch {
    return null;
  }
}

function sessaoValida(id) {
  if (typeof id !== 'string' || id.length > LIMITE_ID) return false;
  try {
    validarNomeSeguro(id, 'sessão');
    return true;
  } catch {
    return false;
  }
}

export function traduzirEntrada(json) {
  if (!eObjeto(json)) return null;
  const tipo = tipoProvavel(json);
  if (tipo === 'desconhecido') throw new ErroDeEntrada(`evento desconhecido: ${descrever(json.hookEventName)}`, tipo);
  // A sessão é a da conversa-raiz: o subagente roda no mesmo processo e fala pela sessão-mãe.
  const sessao = textoNaoVazio(json.rootConversationId) ? json.rootConversationId : json.conversationId;
  if (!sessaoValida(sessao)) throw new ErroDeEntrada(`id de conversa inválido: ${descrever(sessao)}`, tipo);
  if (!pastaAbsoluta(json.cwd)) throw new ErroDeEntrada(`cwd inválido: ${descrever(json.cwd)}`, tipo);
  const base = { tipo, agente: AGENTE, sessao, cwd: json.cwd };
  if (tipo === 'inicio') {
    // Um subagente que começa não é começo de sessão: um `inicio` encerraria a sessão-mãe no mesmo processo.
    if (textoNaoVazio(json.conversationId) && json.conversationId !== sessao) return { ...base, tipo: 'sinal' };
    return { ...base, origem: 'novo', modelo: textoNaoVazio(json.modelName) ? json.modelName : null, processoCompartilhado: true };
  }
  if (tipo === 'antes') {
    const acao = acaoDe(json, tipo);
    // O cwd do topo é a raiz do projeto; se a ferramenta trouxer a pasta onde roda, ela vale.
    return { ...base, cwd: pastaAbsoluta(json.toolCall.args.Cwd) ? json.toolCall.args.Cwd : base.cwd, acao };
  }
  return base;
}

// A recusa vai por JSON (decision: deny), e o modelo recebe o motivo sem prefixo de falha. A T0 é a
// exceção: o harness não conseguiu avaliar, e o código 2 com a mensagem na saída de erro também bloqueia.
// `allow` é obrigatório no antes (sem ele o agente recusa); no Stop, nunca `decision: continue`.
export function traduzirSaida(evento, resposta) {
  if (evento?.tipo === 'antes') {
    if (resposta?.decisao === 'recusa') {
      const mensagem = String(resposta.mensagem);
      if (mensagem.startsWith('Recusado (T0)')) return { saida: '', erro: mensagem, codigo: 2 };
      return { saida: JSON.stringify({ decision: 'deny', reason: mensagem }), erro: '', codigo: 0 };
    }
    if (resposta?.decisao === 'permite') return { saida: '{"decision":"allow"}', erro: '', codigo: 0 };
  }
  if (resposta?.aviso) return { saida: '{}', erro: String(resposta.aviso), codigo: 0 };
  if (evento?.tipo === 'inicio' && resposta?.contexto) {
    return { saida: JSON.stringify({ injectSteps: [{ systemMessage: { systemMessage: String(resposta.contexto) } }] }), erro: '', codigo: 0 };
  }
  return { saida: '{}', erro: '', codigo: 0 };
}

// Sessão de quem roda um comando de shell do agente: a conversa-raiz, para que o comando de um
// subagente caia na sessão-mãe, a mesma do gancho. Metadado ilegível ou inseguro: o id da conversa.
export function sessaoNoAmbiente(env = {}) {
  try {
    const raiz = JSON.parse(env.ANTIGRAVITY_SOURCE_METADATA)?.rootConversationId;
    if (sessaoValida(raiz) && raiz !== '') return raiz;
  } catch {
    // metadado ausente ou quebrado: cai no id da conversa
  }
  const id = env.ANTIGRAVITY_CONVERSATION_ID;
  return sessaoValida(id) && id !== '' ? id : null;
}

// Versão da superfície do agente (por exemplo cli-1.5.24), para o doctor.
export function superficie(env = {}) {
  return textoNaoVazio(env.ANTIGRAVITY_LS_VERSION) ? env.ANTIGRAVITY_LS_VERSION : null;
}
