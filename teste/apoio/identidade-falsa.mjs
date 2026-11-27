// Repositório de identidade de mentira para os testes: dist/ e ferramentas/ mínimos, um commit por tag e um
// clone nu ao lado (`url` = file://…), que faz o papel da origem remota. Nenhum teste usa a rede.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APOIO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'identidade');

// `semConferidor`: tags cujo commit não tem ferramentas/conferir-cores.mjs (identidade antiga).
// `conferidores`: {tag: código} troca o ferramentas/conferir-cores.mjs daquela tag.
// `instaladores`: {tag: código} troca o ferramentas/instalar.mjs daquela tag (para simular falhas do instalador).
export function criarIdentidadeFalsa({ tags = ['v0.1.0', 'v0.2.0'], semConferidor = [], instaladores = {}, conferidores = {} } = {}) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-identidade-')));
  const dir = path.join(base, 'modelo');
  const nu = path.join(base, 'remoto.git');
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: path.join(base, '.nada'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'ana-souza', GIT_AUTHOR_EMAIL: 'ana@exemplo.test',
    GIT_COMMITTER_NAME: 'ana-souza', GIT_COMMITTER_EMAIL: 'ana@exemplo.test',
  };
  const git = (cwd, ...args) => {
    const r = spawnSync('git', ['-C', cwd, ...args], { env, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const gravar = (caminho, conteudo) => {
    const alvo = path.join(dir, caminho);
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.writeFileSync(alvo, conteudo);
  };
  const css = n => `:root {\n  --cor-principal: #112233;\n  --versao: ${n};\n}\n`;

  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main');
  const instalador = fs.readFileSync(path.join(APOIO, 'instalar.mjs'), 'utf8');
  const conferidor = fs.readFileSync(path.join(APOIO, 'conferir-cores.mjs'), 'utf8');
  gravar('geradores/gerar.mjs', '// gerador de mentira\n');
  tags.forEach((tag, i) => {
    gravar('ferramentas/instalar.mjs', instaladores[tag] ?? instalador);
    if (semConferidor.includes(tag)) fs.rmSync(path.join(dir, 'ferramentas', 'conferir-cores.mjs'), { force: true });
    else gravar('ferramentas/conferir-cores.mjs', conferidores[tag] ?? conferidor);
    gravar('dist/identidade.css', css(tag));
    gravar('dist/identidade.json', JSON.stringify({ versao: tag, ordem: i }, null, 2) + '\n');
    gravar('dist/marca/simbolo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>${tag}</title></svg>\n`);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', `versão ${tag}`);
    git(dir, 'tag', tag);
  });
  git(base, 'clone', '-q', '--bare', dir, nu);

  return {
    dir,
    url: `file://${nu}`,
    // Move a tag, na origem remota, para um commit novo (muda o CSS).
    moverTag(tag) {
      gravar('dist/identidade.css', css(`${tag}-movida`));
      git(dir, 'add', '-A');
      git(dir, 'commit', '-q', '-m', `move ${tag}`);
      git(dir, 'tag', '-f', tag);
      git(dir, 'push', '-q', '--force', nu, `refs/tags/${tag}`, 'main');
    },
    // Acrescenta uma tag nova, na origem remota.
    novaTag(tag) {
      gravar('dist/identidade.css', css(tag));
      git(dir, 'add', '-A');
      git(dir, 'commit', '-q', '-m', `versão ${tag}`);
      git(dir, 'tag', tag);
      git(dir, 'push', '-q', nu, `refs/tags/${tag}`, 'main');
    },
    limpar() { fs.rmSync(base, { recursive: true, force: true }); },
  };
}
