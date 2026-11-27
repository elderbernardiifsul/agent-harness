// `ah identidade instalar` e `ah identidade conferir`: rodam o instalador que está na tag da identidade
// (ferramentas/instalar.mjs) contra a origem, e só depois de um 0 gravam a versão na configuração.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { passosDoCommit } from '../../comandos/init.mjs';
import { resolverOrigem, tags, extrairFerramenta } from './origem.mjs';

const TRAVA = 'identidade.trava.json';
const CONFIG = '.harness/config.json';
const FERRAMENTA = 'ferramentas/instalar.mjs';

// Troca só extensoes.identidade.versao no .harness/config.json (2 espaços e \n final), sem mexer no resto.
export function gravarVersao(raiz, versao) {
  const arquivo = path.join(raiz, '.harness', 'config.json');
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  c.extensoes.identidade.versao = versao;
  fs.writeFileSync(arquivo, JSON.stringify(c, null, 2) + '\n');
}

function lerTrava(raiz) {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, TRAVA), 'utf8')); } catch { return null; }
}

// A recusa tem o motivo na primeira linha e o resto vira o "Faça:": a mensagem do instalador (várias linhas) entra
// inteira no motivo, numa linha só.
const emUmaLinha = t => t.split('\n').map(l => l.trim()).filter(Boolean).join('; ');

// Roda o instalador da tag com os argumentos dados; apaga o temporário no fim. Devolve {status, saida, erro}.
function rodar(ctx, dir, versao, args) {
  const ferramenta = extrairFerramenta(dir, versao, FERRAMENTA, ctx.env);
  try {
    const r = spawnSync(process.execPath, [ferramenta.arquivo, ctx.raiz, ...args], { env: ctx.env, encoding: 'utf8', timeout: 300000 });
    return { status: r.status ?? 1, saida: r.stdout ?? '', erro: (r.stderr || r.error?.message || '').trim() };
  } finally {
    ferramenta.limpar();
  }
}

export function instalar(ctx, { versao, forcar }) {
  const alvo = versao ?? ctx.config.versao;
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
  const r = rodar(ctx, dir, alvo, args);
  if (r.status !== 0) {
    const mudou = /mudou desde/.test(r.erro);
    throw new ctx.ErroDeUso(`${emUmaLinha(r.erro)}\nPróximo passo: ${mudou
      ? `leve a mudança para os tokens do modelo de identidade e instale de novo; para sobrescrever a mudança, rode tools/ah identidade instalar --forcar --versao ${alvo}`
      : 'corrija o que a mensagem acima aponta e rode de novo'}`);
  }
  gravarVersao(ctx.raiz, alvo);
  ctx.escrever(r.saida);
  const base = ctx.configDoProjeto?.git?.base ?? 'dev';
  ctx.escrever(passosDoCommit(ctx.raiz, base, ctx.env, {
    caminhos: [destino, TRAVA, CONFIG],
    mensagem: `chore(identidade): instalar ${alvo}`,
    falta: `Falta levar a identidade ${alvo} para o ramo base ${base}`,
  }));
  return 0;
}

export function conferir(ctx) {
  const trava = lerTrava(ctx.raiz);
  if (!trava?.versao) {
    throw new ctx.ErroDeUso(`não há ${TRAVA} legível: a identidade ainda não foi instalada\nPróximo passo: rode tools/ah identidade instalar --versao <vN.N.N> (veja as versões com tools/ah identidade versoes)`);
  }
  const { dir } = resolverOrigem(ctx);
  if (!tags(dir, ctx.env).includes(trava.versao)) {
    throw new ctx.ErroDeUso(`a versão travada ${trava.versao} não existe mais na origem da identidade\nPróximo passo: tools/ah identidade versoes e instale uma que exista`);
  }
  const r = rodar(ctx, dir, trava.versao, ['--conferir', '--versao', trava.versao, '--origem', dir]);
  if (r.status !== 0) {
    throw new ctx.ErroDeUso(`${emUmaLinha(r.erro)}\nPróximo passo: restaure os arquivos pelo git, ou, se a mudança foi de propósito, leve-a para os tokens do modelo de identidade e rode tools/ah identidade instalar --versao <nova> (com --forcar para sobrescrever)`);
  }
  if (ctx.config.versao && ctx.config.versao !== trava.versao) {
    throw new ctx.ErroDeUso(`a configuração pede ${ctx.config.versao}, mas a trava está em ${trava.versao}\nPróximo passo: rode tools/ah identidade instalar para igualar à configuração`);
  }
  ctx.escrever(r.saida);
  return 0;
}
