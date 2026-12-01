// Extensão `baia`: a voz da Baia, a puma do Baia Harness, que segura as rédeas dos agentes.
//
// Uma linha `Baia: <frase>` em poucos momentos do ciclo: frente aberta (nova ou retomada), fechada e passada, e no
// começo da sessão (uma linha no resumo). As frases moram em `falas.json`, de três a cinco por momento. A escolha
// sai de um hash da data local (no fuso da configuração) com o nome do momento: muda de um dia para o outro e é a
// mesma o dia inteiro, o que deixa o teste determinístico.
//
// Nunca atrapalha: as reações só escrevem pelo `ctx.escrever`; recusa, erro e saída `--json` são do núcleo e não
// passam por aqui. No open e no handoff, a fala sai depois da mensagem do núcleo. No close, a reação `depoisDeFechar`
// roda dentro da trava das frentes (outras extensões dependem disso), e a fala sai logo antes da mensagem final. `AH_BAIA=0` no ambiente cala a Baia sem mexer na
// configuração.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { baiaCalada } from '../../marca/baia.mjs';

const FALAS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'falas.json'), 'utf8'));
export const MOMENTOS = ['abertura', 'retomada', 'fechamento', 'passagem', 'sessao'];

// FNV-1a de 32 bits: curto, sem dependência e com boa mistura para textos pequenos.
function hash(texto) {
  let h = 0x811c9dc5;
  for (const byte of Buffer.from(texto, 'utf8')) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  return h;
}

// A data local AAAA-MM-DD no fuso dado (o en-CA escreve nessa forma).
export function dataLocal(fuso, agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
}

// A fala do momento na data: sempre a mesma para o mesmo par.
export function fala(momento, data) {
  const lista = FALAS[momento];
  return `Baia: ${lista[hash(`${data} ${momento}`) % lista.length]}`;
}

const calada = ctx => baiaCalada(ctx.env);
const falaDeHoje = (momento, ctx) => fala(momento, dataLocal(ctx.configDoProjeto?.fuso ?? 'America/Sao_Paulo'));
function dizer(momento, ctx) {
  if (!calada(ctx)) ctx.escrever(`${falaDeHoje(momento, ctx)}\n`);
}

export default {
  versaoDaInterface: 1,
  descricao: 'a voz da Baia: uma linha curta ao abrir, fechar e passar uma frente e no começo da sessão',
  validarConfig(config) {
    const campos = Object.keys(config);
    return campos.length ? `campo desconhecido: ${campos[0]} (a baia não tem configuração; ligue com "baia": true)` : null;
  },
  reacoes: {
    depoisDeAbrir: async ctx => dizer(ctx.retomada ? 'retomada' : 'abertura', ctx),
    // A abertura parada desfeita pelo close não é entrega: a Baia não comenta.
    depoisDeFechar: async ctx => { if (!ctx.aberturaDesfeita) dizer('fechamento', ctx); },
    aoPassar: async ctx => dizer('passagem', ctx),
  },
  resumo: ctx => (calada(ctx) ? null : falaDeHoje('sessao', ctx)),
};
