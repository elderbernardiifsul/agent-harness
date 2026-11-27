// Origem do repositório de identidade: caminho local (usado direto) ou clone completo no cache da máquina,
// com as tags sempre atualizadas. Também lê as tags e extrai arquivos de uma tag para uma pasta temporária.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const TEMPO_DO_GIT_MS = 300000;
const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

// Origem remota: URL com esquema (`https://`, `file://`) ou a forma `usuario@host:caminho`.
export const ehRemota = o => o.includes('://') || /^[\w.-]+@[\w.-]+:/.test(o);

// Pasta de cache da identidade: AH_CACHE (relativo vira absoluto) + identidade; senão a pasta de cache da
// plataforma + agent-harness/identidade. Variável vazia vale como ausente.
export function dirDoCacheDaIdentidade(env, plataforma = process.platform, casa = os.homedir()) {
  if (env.AH_CACHE) return path.resolve(env.AH_CACHE, 'identidade');
  let base;
  if (plataforma === 'win32') base = env.LOCALAPPDATA || path.join(casa, 'AppData', 'Local');
  else if (plataforma === 'darwin') base = path.join(casa, 'Library', 'Caches');
  else base = env.XDG_CACHE_HOME || path.join(casa, '.cache');
  return path.join(base, 'agent-harness', 'identidade');
}

// Roda o git pelo ctx; falha vira recusa com o texto do git e o próximo passo.
function git(ctx, args, proximo) {
  const env = { ...ctx.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
  const r = ctx.git(args, { env, timeoutMs: TEMPO_DO_GIT_MS });
  if (r.codigo !== 0) throw new ctx.ErroDeUso(`git ${args.join(' ').slice(0, 80)}: ${(r.erro || r.saida).trim()}\nPróximo passo: ${proximo}`);
  return r.saida;
}

// Pasta que é a raiz de um repositório git: comum, worktree ou submódulo (.git é arquivo) ou nu. Uma subpasta de
// um repositório não vale, porque o git sobe pelos pais: compara-se o topo (ou a pasta do git, no nu) com a pasta.
export function ehRepositorio(dir, env) {
  if (!fs.existsSync(dir)) return false;
  const e = { ...(env ?? process.env), LC_ALL: 'C' };
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: ['ignore', 'pipe', 'ignore'], env: e }).toString().trim();
  try {
    const real = fs.realpathSync.native(dir);
    if (git('rev-parse', '--is-bare-repository') === 'true') return fs.realpathSync.native(git('rev-parse', '--absolute-git-dir')) === real;
    return fs.realpathSync.native(git('rev-parse', '--show-toplevel')) === real;
  } catch { return false; }
}

// Pasta onde `instalar`, `conferir` e `cores` agem: o topo do git a partir da pasta da chamada (numa frente, o
// worktree dela; no checkout principal, a raiz). Sem git ou fora de repositório, a raiz do projeto.
export function alvoDe(ctx) {
  try {
    const topo = execFileSync('git', ['-C', ctx.cwd ?? ctx.raiz, 'rev-parse', '--show-toplevel'], { stdio: ['ignore', 'pipe', 'ignore'], env: { ...(ctx.env ?? process.env), LC_ALL: 'C' } }).toString().trim();
    return fs.realpathSync.native(topo);
  } catch { return ctx.raiz; }
}

// Devolve {dir, local}. Local: a pasta da origem, relativa à raiz do projeto. Remota: clone no cache, criado se
// faltar e com `git fetch --tags --force --prune` a cada chamada (tag movida ou nova na origem aparece).
export function resolverOrigem(ctx) {
  const origem = ctx.config.origem;
  if (!ehRemota(origem)) {
    const dir = path.resolve(ctx.raiz, origem);
    if (!ehRepositorio(dir, ctx.env)) {
      throw new ctx.ErroDeUso(`a origem da identidade não existe nesta máquina ou não é um repositório git: ${dir}\nPróximo passo: confira "origem" em identidade, no .harness/config.json (prefira a URL do repositório de identidade, como https://… ou file://…)`);
    }
    return { dir, local: true };
  }
  const dir = path.join(dirDoCacheDaIdentidade(ctx.env), crypto.createHash('sha256').update(origem).digest('hex').slice(0, 16));
  const proximo = `confira a conexão e "origem" em identidade, no .harness/config.json (${origem.slice(0, 80)})`;
  if (fs.existsSync(dir) && !fs.existsSync(path.join(dir, '.git'))) {
    throw new ctx.ErroDeUso(`a pasta de cache da identidade existe mas não é um clone (sem .git): ${dir}\nPróximo passo: apague a pasta ${dir} e rode de novo (o clone é refeito)`);
  }
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    git(ctx, ['clone', '--quiet', origem, dir], proximo);
  }
  git(ctx, ['-C', dir, 'fetch', '--quiet', '--tags', '--force', '--prune', 'origin'], proximo);
  return { dir, local: false };
}

// Git direto numa pasta (leitura local, sem rede); devolve a saída em Buffer. Falha lança Error com o texto do git.
function gitEm(dir, args, env) {
  try {
    return execFileSync('git', ['-C', dir, ...args], { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024, env: { ...(env ?? process.env), LC_ALL: 'C' } });
  } catch (e) {
    throw new Error(`git ${args.join(' ').slice(0, 80)}: ${String(e.stderr || e.message).trim()}`);
  }
}

// Tags `vN.N.N` do repositório, da mais nova para a mais velha (ordem de versão, não de texto).
export function tags(dir, env) {
  const r = gitEm(dir, ['tag', '--list', 'v*'], env).toString();
  return r.split('\n').map(s => s.trim()).filter(t => TAG.test(t))
    .sort((a, b) => {
      const [x, y] = [a, b].map(t => t.slice(1).split('.').map(Number));
      return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
    });
}

// A `tag` tem o `arquivo`?
export function temArquivo(dir, tag, arquivo, env) {
  try { gitEm(dir, ['cat-file', '-e', `${tag}:${arquivo}`], env); return true; } catch { return false; }
}

// Grava o `arquivo` da `tag` numa pasta temporária (`git show tag:arquivo`) e devolve {arquivo, limpar()}; quem
// chama apaga a pasta com `limpar()`. O nome do arquivo é preservado, para o Node reconhecer `.mjs`.
export function extrairFerramenta(dir, tag, arquivo, env) {
  const conteudo = gitEm(dir, ['show', `${tag}:${arquivo}`], env);
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-identidade-ferramenta-'));
  const destino = path.join(pasta, path.basename(arquivo));
  try {
    fs.writeFileSync(destino, conteudo);
  } catch (e) {
    fs.rmSync(pasta, { recursive: true, force: true });
    throw e;
  }
  return { arquivo: destino, limpar: () => fs.rmSync(pasta, { recursive: true, force: true }) };
}

export const ehVersao = v => TAG.test(v);
