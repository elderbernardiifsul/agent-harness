// Verificações do `doctor` da extensão `identidade`. Só leitura local: sem rede e sem executar nada da origem.
// O doctor confere o checkout principal (ctx.raiz) e a sua configuração (ctx.config).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ehRemota, ehRepositorio } from './origem.mjs';

const TRAVA = 'identidade.trava.json';
const IGNORADOS = new Set(['.DS_Store', 'Thumbs.db']);
const INSTALAR = 'Faça: tools/ah identidade instalar --versao <tag>';
const CONFERIR = 'tools/ah identidade conferir';

const hash = buf => 'sha256-' + crypto.createHash('sha256').update(buf).digest('hex');
// Mesma regra do instalador: vale o arquivo como está ou com CRLF trocado por LF (git no Windows).
const semCR = buf => Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
const confere = (buf, h) => hash(buf) === h || hash(semCR(buf)) === h;

function lerTrava(raiz) {
  const f = path.join(raiz, TRAVA);
  if (!fs.existsSync(f)) return {};
  try {
    const t = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (t === null || typeof t !== 'object' || typeof t.versao !== 'string' || t.arquivos === null || typeof t.arquivos !== 'object' || Array.isArray(t.arquivos)) throw new Error('formato inesperado');
    return { trava: t };
  } catch (e) {
    return { erro: String(e.message).split('\n')[0].slice(0, 80) };
  }
}

// Caminho da trava que vale: relativo, com /, sem `..` e sem ser absoluto (a mesma regra do destino na config).
const relativoSeguro = c => typeof c === 'string' && c !== '' && !c.startsWith('/') && !c.startsWith('\\') && !/^[a-z]:/i.test(c)
  && !path.isAbsolute(c) && !c.split(/[\\/]+/).includes('..');

// Pasta do destino, dentro da raiz; null se o destino da trava é absoluto ou sai dela.
function pastaDoDestino(raiz, destino) {
  const d = typeof destino === 'string' && destino ? destino : 'identidade';
  if (!relativoSeguro(d)) return null;
  const abs = path.resolve(raiz, d);
  const rel = path.relative(raiz, abs);
  return rel === '' || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel) ? null : abs;
}

function problemasDe(pasta, esperados) {
  const problemas = [];
  for (const [nome, h] of Object.entries(esperados)) {
    // Chave absoluta ou com `..` levaria a ler fora da pasta: não se lê, e conta como problema.
    if (!relativoSeguro(nome)) { problemas.push(`${nome.slice(0, 60)}: ilegível (caminho fora da pasta)`); continue; }
    const f = path.join(pasta, ...nome.split('/'));
    let buf;
    try { buf = fs.readFileSync(f); } catch (e) { problemas.push(`${nome}: ${e.code === 'ENOENT' ? 'falta' : 'ilegível'}`); continue; }
    if (!confere(buf, h)) problemas.push(`${nome}: alterado à mão`);
  }
  const listar = d => {
    let entradas;
    try { entradas = fs.readdirSync(path.join(pasta, ...d), { withFileTypes: true }); } catch { return []; }
    return entradas.flatMap(e => {
      if (IGNORADOS.has(e.name)) return [];
      return e.isDirectory() ? listar([...d, e.name]) : [[...d, e.name].join('/')];
    });
  };
  for (const rel of listar([])) if (!Object.hasOwn(esperados, rel)) problemas.push(`${rel}: não veio da identidade`);
  return problemas;
}

export const verificacoes = [
  {
    item: 'Identidade igual à trava',
    conferir(ctx) {
      const { trava, erro } = lerTrava(ctx.raiz);
      if (erro) return { estado: 'falha', detalhe: `a trava ${TRAVA} está ilegível: ${erro}`, conserto: `recupere-a do git (git checkout -- ${TRAVA}) ou reinstale com tools/ah identidade instalar --versao <tag> --forcar` };
      if (!trava) return { estado: 'aviso', detalhe: 'a identidade ainda não foi instalada', conserto: INSTALAR };
      const pasta = pastaDoDestino(ctx.raiz, trava.destino);
      if (!pasta) return { estado: 'falha', detalhe: `a trava ${TRAVA} tem um destino que não é uma pasta relativa dentro do projeto (destino ${String(trava.destino).slice(0, 40)})`, conserto: `recupere-a do git (git checkout -- ${TRAVA}) e rode ${CONFERIR}` };
      const problemas = problemasDe(pasta, trava.arquivos);
      if (problemas.length) {
        const mostra = problemas.slice(0, 5).join(', ') + (problemas.length > 5 ? `, e mais ${problemas.length - 5}` : '');
        return { estado: 'falha', detalhe: `a pasta ${trava.destino ?? 'identidade'} difere da trava ${trava.versao}: ${mostra}`, conserto: `rode ${CONFERIR} para ver o que mudou` };
      }
      const desejada = ctx.config?.versao;
      if (desejada && desejada !== trava.versao) {
        return { estado: 'aviso', detalhe: `a config pede ${desejada} e a instalada é ${trava.versao}`, conserto: `rode tools/ah identidade instalar --versao ${desejada}` };
      }
      return { estado: 'ok' };
    },
  },
  {
    item: 'Origem da identidade',
    conferir(ctx) {
      const origem = ctx.config?.origem;
      if (typeof origem !== 'string' || ehRemota(origem)) return { estado: 'ok' };
      const dir = path.resolve(ctx.raiz, origem);
      if (ehRepositorio(dir, ctx.env)) return { estado: 'ok' };
      return { estado: 'aviso', detalhe: `a origem local não existe nesta máquina ou não é um repositório git: ${dir}`, conserto: 'confira "origem" em identidade, no .harness/config.json (prefira a URL do repositório de identidade)' };
    },
  },
];
