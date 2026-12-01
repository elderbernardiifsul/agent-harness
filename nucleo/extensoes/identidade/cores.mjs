// `ah identidade cores [pasta]`: roda o ferramentas/conferir-cores.mjs da versão instalada (trava) ou da config
// sobre o projeto, ignorando o destino da identidade. Saída 0 sem cor escrita à mão, 1 com os achados.
import fs from 'node:fs';
import path from 'node:path';
import { resolverOrigem, tags, temArquivo, alvoDe } from './origem.mjs';
import { rodar } from './instalar.mjs';

const CONFERIDOR = 'ferramentas/conferir-cores.mjs';

function lerTrava(aplicacao) {
  try { return JSON.parse(fs.readFileSync(path.join(aplicacao, 'identidade.trava.json'), 'utf8')); } catch { return null; }
}

// Age no topo do git da pasta da chamada (ver alvoDe); [pasta] é relativa à pasta da chamada e fica dentro do topo.
export function cores(ctx, { pasta }) {
  const aplicacao = alvoDe(ctx);
  const trava = lerTrava(aplicacao);
  const alvo = trava?.versao ?? ctx.config.versao;
  if (!alvo) {
    throw new ctx.ErroDeUso('não sei de qual versão da identidade usar o conferidor de cores: nada instalado e sem "versao" na configuração\nPróximo passo: tools/ah identidade instalar --versao <vN.N.N> (veja as versões com tools/ah identidade versoes)');
  }
  let alvoPasta = path.resolve(ctx.cwd ?? aplicacao, pasta ?? '.');
  try { alvoPasta = fs.realpathSync.native(alvoPasta); } catch { /* não existe: recusado adiante */ }
  const rel = path.relative(aplicacao, alvoPasta);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new ctx.ErroDeUso(`a pasta ${pasta.slice(0, 80)} fica fora do projeto\nPróximo passo: dê uma pasta dentro do projeto, como tools/ah identidade cores src`);
  }
  if (!fs.existsSync(alvoPasta) || !fs.statSync(alvoPasta).isDirectory()) {
    throw new ctx.ErroDeUso(`a pasta ${pasta.slice(0, 80)} não existe no projeto\nPróximo passo: dê uma pasta do projeto, como tools/ah identidade cores src, ou nenhuma para conferir o projeto todo`);
  }
  const { dir } = resolverOrigem(ctx);
  const lista = tags(dir, ctx.env);
  if (!lista.includes(alvo)) {
    throw new ctx.ErroDeUso(`a versão ${alvo} não existe na origem da identidade (versões: ${lista.join(', ') || 'nenhuma'})\nPróximo passo: tools/ah identidade versoes`);
  }
  if (!temArquivo(dir, alvo, CONFERIDOR, ctx.env)) {
    throw new ctx.ErroDeUso(`a versão ${alvo} da identidade não tem o conferidor de cores (${CONFERIDOR}): o repositório de identidade é de antes dele\nPróximo passo: veja em tools/ah identidade versoes se uma versão mais nova do grupo o tem e instale-a; se nenhuma tem, copie o ${CONFERIDOR} do modelo (https://github.com/elderbernardiifsul/agent-harness-identidade) para o repositório de identidade, lance uma versão nova e instale-a`);
  }
  const destino = trava?.destino ?? ctx.config.destino ?? 'identidade';
  const r = rodar(ctx, dir, alvo, [rel || '.', '--ignorar', destino], { arquivo: CONFERIDOR, aplicacao: false, alvo: aplicacao });
  if (r.status !== 0 && r.status !== 1) {  // inclui null: falha ao iniciar, tempo esgotado ou sinal
    throw new ctx.ErroDeUso(`o conferidor de cores falhou (${r.status === null ? 'não terminou' : `código ${r.status}`}): ${r.erro.split('\n').map(l => l.trim()).filter(Boolean).join('; ') || 'sem mensagem'}\nPróximo passo: rode de novo; se persistir, a versão ${alvo} da identidade tem o conferidor com defeito: instale uma mais nova`);
  }
  if (r.saida) ctx.escrever(r.saida);
  if (r.erro) ctx.avisar(`${r.erro}\n`);
  return r.status;
}
