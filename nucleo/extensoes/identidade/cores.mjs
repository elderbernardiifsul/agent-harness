// `ah identidade cores [pasta]`: roda o ferramentas/conferir-cores.mjs da versão instalada (trava) ou da config
// sobre o projeto, ignorando o destino da identidade. Saída 0 sem cor escrita à mão, 1 com os achados.
import fs from 'node:fs';
import path from 'node:path';
import { resolverOrigem, tags, temArquivo } from './origem.mjs';
import { rodar } from './instalar.mjs';

const CONFERIDOR = 'ferramentas/conferir-cores.mjs';

export function cores(ctx, { pasta, versaoTravada }) {
  const alvo = versaoTravada ?? ctx.config.versao;
  if (!alvo) {
    throw new ctx.ErroDeUso('não sei de qual versão da identidade usar o conferidor de cores: nada instalado e sem "versao" na configuração\nPróximo passo: tools/ah identidade instalar --versao <vN.N.N> (veja as versões com tools/ah identidade versoes)');
  }
  const alvoPasta = path.resolve(ctx.raiz, pasta ?? '.');
  const rel = path.relative(ctx.raiz, alvoPasta);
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
    throw new ctx.ErroDeUso(`a versão ${alvo} da identidade não tem o conferidor de cores (${CONFERIDOR}); a v0.2.0 do modelo tem\nPróximo passo: tools/ah identidade instalar --versao v0.2.0 (ou uma versão mais nova) e rode de novo`);
  }
  const destino = ctx.config.destino ?? 'identidade';
  const r = rodar(ctx, dir, alvo, [rel || '.', '--ignorar', destino], { arquivo: CONFERIDOR, aplicacao: false });
  if (r.saida) ctx.escrever(r.saida);
  if (r.erro) ctx.avisar(`${r.erro}\n`);
  return r.status === 0 ? 0 : 1;
}
