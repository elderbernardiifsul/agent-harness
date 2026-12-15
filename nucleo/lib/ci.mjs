// A CI que o init instala (.github/workflows/ah-ci.yml) e as verificações dela que a proteção de ramo pode exigir.
import fs from 'node:fs';
import path from 'node:path';

export const ARQUIVO_CI = '.github/workflows/ah-ci.yml';
export const MARCA_DA_CI = '# Gerado pelo agent-harness (ah init)';

// Trabalho do ah-ci.yml -> chave de `ci` na configuração com o comando dele. O nome do trabalho é o da verificação no
// GitHub; trabalho sem comando fica no arquivo com `if: false`, e o GitHub conta o pulado como sucesso.
export const TRABALHOS_DA_CI = { testes: 'comandoDeTeste', seguranca: 'comandoDeSeguranca' };

export const temComando = comando => typeof comando === 'string' && comando.length > 0;

// As verificações que a proteção de ramo deve exigir: as que têm comando, e só com o arquivo da CI ainda do harness.
// No arquivo personalizado o nome dos trabalhos é do projeto: exigir um que nunca roda bloquearia todo PR.
export function verificacoesExigiveis(raiz, ci) {
  let texto = '';
  try { texto = fs.readFileSync(path.join(raiz, ...ARQUIVO_CI.split('/')), 'utf8'); } catch { /* sem CI */ }
  if (!texto.includes(MARCA_DA_CI)) return [];
  return Object.entries(TRABALHOS_DA_CI).filter(([, chave]) => temComando(ci?.[chave])).map(([trabalho]) => trabalho);
}
