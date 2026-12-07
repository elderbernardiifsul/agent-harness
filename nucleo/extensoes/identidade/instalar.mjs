// `ah identidade instalar` e `ah identidade conferir`: rodam o instalador que está na tag da identidade
// (ferramentas/instalar.mjs) contra a origem, e só depois de um 0 gravam a versão na configuração.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { passosDoCommit } from '../../comandos/init.mjs';
import { ramoAtual } from '../../lib/git.mjs';
import { PADROES } from '../../lib/config.mjs';
import { resolverOrigem, tags, extrairFerramenta, alvoDe } from './origem.mjs';

const TRAVA = 'identidade.trava.json';
const CONFIG = '.harness/config.json';
const FERRAMENTA = 'ferramentas/instalar.mjs';

const arquivoDaConfig = raiz => path.join(raiz, '.harness', 'config.json');

const realOuIgual = p => { try { return fs.realpathSync.native(p); } catch { return p; } };

// Lê e confere a configuração antes de rodar o instalador: ilegível ou sem a seção da identidade, ou sem
// permissão de escrita (no arquivo e na pasta, onde o temporário e o rename acontecem), recusa já.
function conferirConfigGravavel(ctx, alvo) {
  const arquivo = arquivoDaConfig(alvo);
  const proximo = `corrija ${CONFIG} (JSON válido, com extensoes.identidade, e com permissão de escrita) e rode de novo`;
  try {
    const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    if (!c?.extensoes || typeof c.extensoes.identidade !== 'object' || c.extensoes.identidade === null) throw new Error('sem extensoes.identidade');
  } catch (e) {
    throw new ctx.ErroDeUso(`não consegui ler ${CONFIG} para gravar a versão: ${String(e.message).slice(0, 80)}\nPróximo passo: ${proximo}`);
  }
  try {
    fs.accessSync(arquivo, fs.constants.W_OK);
    fs.accessSync(path.dirname(arquivo), fs.constants.W_OK);
  } catch {
    throw new ctx.ErroDeUso(`não tenho permissão para gravar ${CONFIG}, onde a versão instalada fica registrada\nPróximo passo: ${proximo}`);
  }
}

// Troca só extensoes.identidade.versao no .harness/config.json (2 espaços e \n final), sem mexer no resto.
// Grava num temporário ao lado e troca pelo original (rename), para a config nunca ficar pela metade.
export function gravarVersao(raiz, versao) {
  const arquivo = arquivoDaConfig(raiz);
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.versao = versao;
  const temporario = `${arquivo}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(temporario, JSON.stringify(c, null, 2) + '\n', { mode: fs.statSync(arquivo).mode & 0o777 });
    fs.renameSync(temporario, arquivo);
  } catch (e) {
    fs.rmSync(temporario, { force: true });
    throw e;
  }
}

function lerTrava(raiz) {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, TRAVA), 'utf8')); } catch { return null; }
}

// A recusa tem o motivo na primeira linha e o resto vira o "Faça:": a mensagem do instalador (várias linhas) entra
// inteira no motivo, numa linha só.
const emUmaLinha = t => t.split('\n').map(l => l.trim().replace(/:$/, '')).filter(Boolean).join('; ');

// Roda uma ferramenta da tag (por padrão o instalador) com os argumentos dados, na raiz do projeto; apaga o
// temporário no fim. `aplicacao`: se a raiz vai como primeiro argumento (o instalador pede; o conferidor de
// cores não). Devolve {status, saida, erro}.
export function rodar(ctx, dir, versao, args, { arquivo = FERRAMENTA, aplicacao = true, alvo = ctx.raiz } = {}) {
  const ferramenta = extrairFerramenta(dir, versao, arquivo, ctx.env);
  try {
    const r = spawnSync(process.execPath, [ferramenta.arquivo, ...(aplicacao ? [alvo] : []), ...args], { cwd: alvo, env: ctx.env, encoding: 'utf8', timeout: 300000 });
    return { status: r.status, saida: r.stdout ?? '', erro: (r.stderr || r.error?.message || (r.signal ? `morto pelo sinal ${r.signal}` : '')).trim() };
  } finally {
    ferramenta.limpar();
  }
}

export function instalar(ctx, { versao, forcar }) {
  const alvo = versao ?? ctx.config.versao;
  const aplicacao = alvoDe(ctx);
  conferirConfigGravavel(ctx, aplicacao);
  const { dir } = resolverOrigem(ctx);
  const lista = tags(dir, ctx.env);
  if (!alvo) {
    throw new ctx.ErroDeUso(`falta dizer qual versão da identidade instalar (nem --versao nem "versao" na configuração)\nPróximo passo: rode tools/ah identidade instalar --versao ${lista[0] ?? 'v0.1.0'}; versões disponíveis: ${lista.join(', ') || 'nenhuma'}`);
  }
  if (!lista.includes(alvo)) {
    throw new ctx.ErroDeUso(`a versão ${alvo} não existe na origem da identidade (versões: ${lista.join(', ') || 'nenhuma'})\nPróximo passo: tools/ah identidade versoes`);
  }
  const destino = ctx.config.destino ?? 'identidade';
  const args = ['--versao', alvo, '--origem', dir, '--destino', destino];
  if (forcar) args.push('--forcar');
  const r = rodar(ctx, dir, alvo, args, { alvo: aplicacao });
  if (r.status !== 0) {
    const mudou = /mudou desde/.test(r.erro);
    if (r.saida) ctx.escrever(r.saida);
    throw new ctx.ErroDeUso(`${emUmaLinha(r.erro) || `o instalador saiu com código ${r.status ?? "nenhum"} sem mensagem`}\nPróximo passo: ${mudou
      ? `leve a mudança para os tokens do repositório de identidade e instale de novo; para sobrescrever a mudança, rode tools/ah identidade instalar --forcar --versao ${alvo}`
      : 'corrija o que a mensagem acima aponta e rode de novo'}`);
  }
  try {
    gravarVersao(aplicacao, alvo);
  } catch (e) {
    throw new ctx.ErroDeUso(`a identidade ${alvo} foi instalada, mas a configuração não foi atualizada (${String(e.message).slice(0, 80)})\nPróximo passo: corrija a permissão de ${CONFIG} e rode tools/ah identidade instalar --versao ${alvo} de novo`);
  }
  if (r.erro) ctx.avisar(`${r.erro}\n`);
  ctx.escrever(r.saida);
  const baseDoProjeto = ctx.configDoProjeto?.git?.base ?? PADROES.git.base;
  // Numa frente, o commit fica no ramo dela: a base já está no checkout principal e o git recusa o switch.
  const naFrente = realOuIgual(aplicacao) !== realOuIgual(ctx.raiz);
  const base = naFrente ? (ramoAtual(aplicacao, ctx.env) ?? baseDoProjeto) : baseDoProjeto;
  ctx.escrever(passosDoCommit(aplicacao, base, ctx.env, {
    caminhos: [destino, TRAVA, CONFIG],
    mensagem: `chore(identidade): instalar ${alvo}`,
    falta: naFrente
      ? `Falta o commit da identidade ${alvo} nesta frente (chega à ${baseDoProjeto} pelo merge dela)`
      : `Falta levar a identidade ${alvo} para o ramo de integração ${baseDoProjeto}`,
  }));
  return 0;
}

export function conferir(ctx) {
  const aplicacao = alvoDe(ctx);
  const trava = lerTrava(aplicacao);
  if (!trava?.versao) {
    throw new ctx.ErroDeUso(`não há ${TRAVA} legível: a identidade ainda não foi instalada\nPróximo passo: rode tools/ah identidade instalar --versao <vN.N.N> (veja as versões com tools/ah identidade versoes)`);
  }
  const { dir } = resolverOrigem(ctx);
  if (!tags(dir, ctx.env).includes(trava.versao)) {
    throw new ctx.ErroDeUso(`a versão travada ${trava.versao} não existe mais na origem da identidade\nPróximo passo: tools/ah identidade versoes e instale uma que exista`);
  }
  const r = rodar(ctx, dir, trava.versao, ['--conferir', '--versao', trava.versao, '--origem', dir], { alvo: aplicacao });
  if (r.status !== 0) {
    throw new ctx.ErroDeUso(`${emUmaLinha(r.erro)}\nPróximo passo: restaure os arquivos pelo git, ou, se a mudança foi de propósito, leve-a para os tokens do repositório de identidade e rode tools/ah identidade instalar --versao <nova> (com --forcar para sobrescrever)`);
  }
  if (ctx.config.versao && ctx.config.versao !== trava.versao) {
    throw new ctx.ErroDeUso(`a configuração pede ${ctx.config.versao}, mas a trava está em ${trava.versao}\nPróximo passo: rode tools/ah identidade instalar para igualar à configuração`);
  }
  ctx.escrever(r.saida);
  return 0;
}
