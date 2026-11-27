#!/usr/bin/env node
// Cópia do instalador do modelo de identidade na tag v0.1.0, mantida para os testes.
// Leva o dist/ de uma tag do modelo para uma aplicação e trava a versão.
// Arquivo único e sem dependências: roda do clone do modelo, ou copiado para a aplicação com --origem.
//
//   node instalar.mjs [<aplicação>] --versao vX.Y.Z [--origem <repositório>] [--destino <pasta>] [--forcar]
//   node instalar.mjs [<aplicação>] --conferir [--versao vX.Y.Z] [--origem <repositório>]
//
// <aplicação>  pasta da aplicação (padrão: a pasta atual)
// --origem     clone local ou URL do git do modelo (padrão: a URL gravada na trava, ou o clone do
//              modelo onde este arquivo está; uma cópia fora do modelo precisa de --origem)
// --destino    pasta, dentro da aplicação, que recebe os arquivos (padrão: identidade)
//
// Saída: 0 em dia ou instalado; 1 divergência ou recusa; 2 uso errado.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const TRAVA = 'identidade.trava.json';
const VERSAO = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const AQUI = path.dirname(fileURLToPath(import.meta.url));

class Falha extends Error {
  constructor(msg, codigo = 1) { super(msg); this.codigo = codigo; }
}

const hash = buf => 'sha256-' + crypto.createHash('sha256').update(buf).digest('hex');

const SEM_GIT = 'git não encontrado: instale o git e confira que o comando git funciona neste terminal';

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    if (e.code === 'ENOENT') throw new Falha(SEM_GIT, 2);
    throw new Falha(`git ${args.join(' ')}: ${String(e.stderr || e.message).trim()}`);
  }
}

// Repositório git (raiz) que contém `pasta`, ou undefined.
function raizGit(pasta) {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: pasta, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return undefined;
  }
}

const ehUrl = s => /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || /^[\w.-]+@[\w.-]+:/.test(s);

// Origem local dada pela pessoa: precisa existir e estar num repositório git.
function origemLocal(dir) {
  const abs = path.resolve(dir);
  if (!fs.existsSync(abs)) throw new Falha(`a origem não existe: ${abs}\nuse --origem <pasta do clone do modelo ou URL do git>`, 2);
  if (!raizGit(abs)) throw new Falha(`a origem não é um repositório git: ${abs}\nuse --origem <pasta do clone do modelo ou URL do git>`, 2);
  return abs;
}

const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };

// Sem --origem: o clone do modelo onde este arquivo está, mas só se for mesmo o modelo
// (<raiz>/ferramentas/instalar.mjs, com geradores/). Uma cópia dentro da aplicação apontaria
// para o repositório da aplicação, com tags e dist/ que não são da identidade.
function clonePadrao() {
  const raiz = raizGit(AQUI);
  const ehModelo = raiz && path.relative(real(raiz), real(AQUI)) === 'ferramentas' && fs.existsSync(path.join(raiz, 'geradores', 'gerar.mjs'));
  if (ehModelo) return raiz;
  throw new Falha(`este instalar.mjs não está num clone do modelo (${AQUI})\ndiga de onde vem a identidade com --origem <pasta do clone do modelo ou URL do git>`, 2);
}

const resolverOrigem = (dada, trava) => {
  if (dada !== undefined) return ehUrl(dada) ? dada : origemLocal(dada);
  return trava?.origem ?? clonePadrao();
};

// Sha256 do arquivo como está, ou com CRLF trocado por LF (git no Windows com core.autocrlf).
const semCR = buf => Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
const confere = (buf, h) => hash(buf) === h || hash(semCR(buf)) === h;

/**
 * Lê os arquivos de dist/ na tag `versao` da origem.
 * Devolve { commit, arquivos: { nome: Buffer } }.
 */
function lerTag(origem, versao) {
  let repo = origem;
  let temporario;
  try {
    if (ehUrl(origem)) {
      temporario = fs.mkdtempSync(path.join(os.tmpdir(), 'identidade-origem-'));
      try {
        execFileSync('git', ['clone', '--quiet', '--depth', '1', '--branch', versao, origem, temporario], { stdio: ['ignore', 'pipe', 'pipe'] });
      } catch (e) {
        if (e.code === 'ENOENT') throw new Falha(SEM_GIT, 2);
        const tags = listarTagsRemotas(origem);
        throw new Falha(`a versão ${versao} não existe em ${origem}${tags ? ` (tags: ${tags})` : ''}: ${String(e.stderr || '').trim()}`);
      }
      repo = temporario;
    }
    const existe = (() => {
      try { git(['rev-parse', '--verify', '--quiet', `refs/tags/${versao}`], repo); return true; } catch { return false; }
    })();
    if (!existe) {
      const tags = git(['tag', '--list', 'v*', '--sort=v:refname'], repo).toString().trim().split('\n').filter(Boolean);
      throw new Falha(`a versão ${versao} não existe em ${origem} (tags: ${tags.join(', ') || 'nenhuma'})`);
    }
    const commit = git(['rev-parse', `${versao}^{commit}`], repo).toString().trim();
    const nomes = git(['ls-tree', '-r', '--name-only', versao, '--', 'dist/'], repo).toString().split('\n').filter(Boolean);
    if (!nomes.includes('dist/identidade.css')) throw new Falha(`a tag ${versao} de ${origem} não tem dist/identidade.css: a origem é mesmo o modelo de identidade?`);
    const arquivos = {};
    for (const n of nomes.sort()) arquivos[n.slice('dist/'.length)] = git(['show', `${versao}:${n}`], repo);
    return { commit, arquivos };
  } finally {
    if (temporario) fs.rmSync(temporario, { recursive: true, force: true });
  }
}

function listarTagsRemotas(url) {
  try {
    const s = execFileSync('git', ['ls-remote', '--tags', '--refs', url], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();
    return s.split('\n').map(l => l.split('refs/tags/')[1]).filter(t => t && t.startsWith('v')).join(', ');
  } catch {
    return '';
  }
}

function lerTrava(app) {
  const f = path.join(app, TRAVA);
  if (!fs.existsSync(f)) return undefined;
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    throw new Falha(`${TRAVA} ilegível: ${e.message}\nrestaure o arquivo pelo git (git checkout -- ${TRAVA}) ou reinstale com --versao vX.Y.Z --forcar`);
  }
}

function pastaDestino(app, destino) {
  const abs = path.resolve(app, destino);
  const rel = path.relative(app, abs);
  if (rel === '' || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw new Falha(`--destino precisa ser uma pasta dentro da aplicação: ${destino}`, 2);
  return abs;
}

// Compara a pasta de destino com os hashes esperados; devolve a lista de problemas.
function diferencas(pasta, esperados) {
  const problemas = [];
  for (const [nome, h] of Object.entries(esperados)) {
    const f = path.join(pasta, nome);
    if (!fs.existsSync(f)) problemas.push(`${nome}: falta`);
    else if (!confere(fs.readFileSync(f), h)) problemas.push(`${nome}: alterado à mão`);
  }
  if (fs.existsSync(pasta)) {
    const sobra = d => fs.readdirSync(path.join(pasta, d), { withFileTypes: true }).flatMap(e => {
      const rel = path.posix.join(d, e.name);
      return e.isDirectory() ? sobra(rel) : [rel];
    });
    for (const rel of sobra('')) if (!Object.hasOwn(esperados, rel)) problemas.push(`${rel}: não veio da identidade`);
  }
  return problemas;
}

function instalar(app, o) {
  if (!VERSAO.test(o.versao)) throw new Falha(`--versao precisa ser uma tag vMAIOR.MENOR.CORRECAO (por exemplo v1.2.0), não "${o.versao}"`, 2);
  const destino = o.destino ?? 'identidade';
  const pasta = pastaDestino(app, destino);
  let anterior;
  try {
    anterior = lerTrava(app);
  } catch (e) {
    if (!o.forcar) throw e; // com --forcar, a trava ilegível é substituída
  }
  if (anterior && !o.forcar) {
    const problemas = diferencas(pastaDestino(app, anterior.destino ?? 'identidade'), anterior.arquivos ?? {});
    if (problemas.length > 0) {
      throw new Falha(`a aplicação mudou desde a ${anterior.versao}:\n  ${problemas.join('\n  ')}\nleve a mudança para os tokens do modelo, ou use --forcar para sobrescrever`);
    }
  }
  const origem = resolverOrigem(o.origem);
  if (!ehUrl(origem) && real(raizGit(app) ?? app) === real(raizGit(origem) ?? origem)) {
    throw new Falha(`a pasta da aplicação (${app}) é o próprio modelo: rode na pasta da aplicação, ou diga qual é: node instalar.mjs <aplicação> --versao ${o.versao}`, 2);
  }
  const { commit, arquivos } = lerTag(origem, o.versao);

  if (anterior) {
    const pastaAntiga = pastaDestino(app, anterior.destino ?? 'identidade');
    for (const nome of Object.keys(anterior.arquivos ?? {})) fs.rmSync(path.join(pastaAntiga, nome), { force: true });
  }
  const hashes = {};
  for (const [nome, buf] of Object.entries(arquivos)) {
    const f = path.join(pasta, nome);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, buf);
    hashes[nome] = hash(buf);
  }
  const trava = { versao: o.versao, commit };
  if (ehUrl(origem)) trava.origem = origem;
  trava.destino = path.relative(app, pasta).split(path.sep).join('/');
  trava.arquivos = hashes;
  fs.writeFileSync(path.join(app, TRAVA), JSON.stringify(trava, null, 2) + '\n');
  const de = anterior ? `${anterior.versao} → ` : '';
  return `identidade ${de}${o.versao} instalada em ${trava.destino}/ (${Object.keys(hashes).length} arquivos, commit ${commit.slice(0, 12)}); trava em ${TRAVA}`;
}

function conferir(app, o) {
  const trava = lerTrava(app);
  if (!trava) throw new Falha(`sem ${TRAVA} em ${app}: instale antes com --versao vX.Y.Z`);
  if (o.versao && trava.versao !== o.versao) throw new Falha(`a aplicação está travada em ${trava.versao}, esperada ${o.versao}`);
  const problemas = diferencas(pastaDestino(app, trava.destino ?? 'identidade'), trava.arquivos ?? {});
  const origem = resolverOrigem(o.origem, trava);
  let tag;
  try {
    tag = lerTag(origem, trava.versao);
  } catch (e) {
    problemas.push(e.message);
  }
  if (tag) {
    const daTag = Object.fromEntries(Object.entries(tag.arquivos).map(([n, b]) => [n, hash(b)]));
    const iguais = tag.commit === trava.commit && JSON.stringify(daTag) === JSON.stringify(trava.arquivos);
    if (!iguais) problemas.push(`${TRAVA} não corresponde à tag ${trava.versao} da origem (trava mexida à mão, ou a tag foi movida)`);
  }
  if (problemas.length > 0) throw new Falha(`identidade fora da versão travada (${trava.versao}):\n  ${problemas.join('\n  ')}`);
  return `identidade em dia: ${trava.versao} (${Object.keys(trava.arquivos).length} arquivos em ${trava.destino}/)`;
}

function principal(argv) {
  let a;
  try {
    a = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        versao: { type: 'string' }, origem: { type: 'string' }, destino: { type: 'string' },
        conferir: { type: 'boolean' }, forcar: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (e) {
    throw new Falha(e.message, 2);
  }
  const uso = 'uso: node instalar.mjs [<aplicação>] --versao vX.Y.Z [--origem <repositório>] [--destino <pasta>] [--forcar]\n     node instalar.mjs [<aplicação>] --conferir [--versao vX.Y.Z] [--origem <repositório>]';
  if (a.values.help) return uso;
  if (a.positionals.length > 1) throw new Falha(uso, 2);
  const app = path.resolve(a.positionals[0] ?? '.');
  if (!fs.existsSync(app) || !fs.statSync(app).isDirectory()) throw new Falha(`a pasta da aplicação não existe: ${app}`, 2);
  if (a.values.conferir) return conferir(app, a.values);
  if (!a.values.versao) throw new Falha(`falta --versao\n${uso}`, 2);
  return instalar(app, a.values);
}

try {
  console.log(principal(process.argv.slice(2)));
} catch (e) {
  if (!(e instanceof Falha)) throw e;
  console.error(e.message);
  process.exit(e.codigo);
}
