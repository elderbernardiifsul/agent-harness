// Extensão `identidade`: liga o projeto ao repositório de identidade visual do grupo (tokens, marca, ferramentas).
// Configuração: `{"origem": "<URL ou caminho>", "versao": "v0.1.0", "destino": "identidade"}`.
// O comando `ah identidade` tem subcomandos analisados aqui, como o `metodo`.
import fs from 'node:fs';
import path from 'node:path';
import { resolverOrigem, tags, ehVersao } from './origem.mjs';
import { instalar, conferir } from './instalar.mjs';
import { cores } from './cores.mjs';

const USO = 'ah identidade versoes | instalar [--versao vN.N.N] [--forcar] | conferir | cores [pasta]';
const TRAVA = 'identidade.trava.json';
const VERSAO = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const RESERVADOS = ['.git', '.harness', 'tools', '.claude', '.agents', '.opencode'];

export function validarConfig(c) {
  for (const k of Object.keys(c)) if (!['origem', 'versao', 'destino'].includes(k)) return `campo desconhecido: ${k.slice(0, 40)} (valem origem, versao e destino)`;
  if (typeof c.origem !== 'string' || !c.origem.trim()) return 'origem deve ser um texto não vazio, a URL (ou o caminho) do repositório de identidade';
  if (c.origem !== c.origem.trim()) return 'origem não pode ter espaço nem quebra de linha antes ou depois';
  if ('versao' in c && (typeof c.versao !== 'string' || !VERSAO.test(c.versao))) return 'versao deve ter o formato vMAIOR.MENOR.CORRECAO, como v0.1.0';
  if ('destino' in c) {
    const d = c.destino;
    if (typeof d !== 'string' || !d) return 'destino deve ser um texto não vazio, uma pasta relativa ao projeto';
    if (d.startsWith('/') || d.startsWith('\\') || /^[a-z]:/i.test(d) || path.isAbsolute(d)) return 'destino não pode ser um caminho absoluto';
    const partes = d.split(/[\\/]+/).filter(x => x !== '.' && x !== '');
    if (!partes.length) return 'destino deve ter ao menos uma pasta (. sozinho não vale)';
    if (partes.includes('..')) return 'destino não pode ter ..';
    if (RESERVADOS.includes(partes[0].toLowerCase())) return `destino não pode ser ${partes[0]} nem ficar dentro dele (pasta reservada: ${RESERVADOS.join(', ')})`;
  }
  return null;
}

// Versão travada na aplicação, ou null (sem trava ou trava ilegível).
function versaoInstalada(raiz) {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(raiz, TRAVA), 'utf8')).versao;
    return typeof v === 'string' ? v : null;
  } catch { return null; }
}

export default {
  versaoDaInterface: 1,
  descricao: 'liga o projeto ao repositório de identidade visual do grupo',
  validarConfig,

  comandos: {
    identidade: {
      descricao: 'lista as versões da identidade visual e leva uma delas para o projeto',
      uso: USO,
      requisitos: { sessao: false },
      async executar([sub, ...args], ctx) {
        const recusa = m => new ctx.ErroDeUso(`${m}\nPróximo passo: use ${USO}`);
        if (sub === 'versoes') {
          if (args.length) throw recusa(`${args[0].startsWith('--') ? 'Opção desconhecida' : 'Argumento a mais'}: ${args[0].slice(0, 40)}`);
          const { dir } = resolverOrigem(ctx);
          const lista = tags(dir, ctx.env);
          if (!lista.length) {
            throw new ctx.ErroDeUso(`a origem da identidade ainda não tem nenhuma tag de versão (vN.N.N)\nPróximo passo: crie a primeira tag (v0.1.0) no repositório de identidade e rode de novo`);
          }
          const instalada = versaoInstalada(ctx.raiz);
          ctx.escrever(lista.map(t => `${t}${t === instalada ? ' (instalada)' : ''}\n`).join(''));
          return 0;
        }
        if (sub === 'instalar') {
          let versao;
          let forcar = false;
          for (let i = 0; i < args.length; i++) {
            const a = args[i];
            if (a === '--forcar') forcar = true;
            else if (a === '--versao') {
              versao = args[++i];
              if (versao === undefined || !ehVersao(versao)) throw recusa(`--versao precisa de uma tag vN.N.N, como v0.1.0${versao === undefined ? '' : ` (recebi ${versao.slice(0, 40)})`}`);
            } else throw recusa(`${a.startsWith('--') ? 'Opção desconhecida' : 'Argumento a mais'}: ${a.slice(0, 40)}`);
          }
          return instalar(ctx, { versao, forcar });
        }
        if (sub === 'conferir') {
          if (args.length) throw recusa(`${args[0].startsWith('--') ? 'Opção desconhecida' : 'Argumento a mais'}: ${args[0].slice(0, 40)}`);
          return conferir(ctx);
        }
        if (sub === 'cores') {
          const [pasta, ...resto] = args;
          const mal = a => recusa(`${a.startsWith('--') ? 'Opção desconhecida' : 'Argumento a mais'}: ${a.slice(0, 40)}`);
          if (pasta?.startsWith('--')) throw mal(pasta);
          if (resto.length) throw mal(resto[0]);
          return cores(ctx, { pasta, versaoTravada: versaoInstalada(ctx.raiz) });
        }
        throw recusa(sub ? `Subcomando desconhecido: ${sub.slice(0, 40)}` : 'Falta o subcomando.');
      },
    },
  },
};
