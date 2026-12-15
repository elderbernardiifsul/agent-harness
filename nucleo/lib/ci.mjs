// A CI que o init instala (.github/workflows/ah-ci.yml) e as verificações dela que a proteção de ramo pode exigir.
import fs from 'node:fs';
import path from 'node:path';

export const ARQUIVO_CI = '.github/workflows/ah-ci.yml';
export const MARCA_DA_CI = '# Gerado pelo agent-harness (ah init)';

// Trabalho do ah-ci.yml -> chave de `ci` na configuração com o comando dele. O nome do trabalho é o da verificação no
// GitHub; trabalho sem comando fica no arquivo com `if: false`, e o GitHub conta o pulado como sucesso.
export const TRABALHOS_DA_CI = { testes: 'comandoDeTeste', seguranca: 'comandoDeSeguranca' };

export const temComando = comando => typeof comando === 'string' && comando.length > 0;

// O texto do ah-ci.yml do projeto, ou null quando ele não existe ou já não é o do harness (sem a marca).
function ciDoHarness(raiz) {
  try {
    const texto = fs.readFileSync(path.join(raiz, ...ARQUIVO_CI.split('/')), 'utf8');
    return texto.includes(MARCA_DA_CI) ? texto : null;
  } catch { return null; }
}

// No arquivo do harness, o trabalho falta (modelo antigo) ou está com `if: false`? É o caso do comando posto na
// configuração sem o init depois: a CI não roda nada, e o GitHub conta o trabalho pulado como sucesso.
export function trabalhoDesligado(raiz, trabalho) {
  const texto = ciDoHarness(raiz);
  if (texto === null) return false;
  const linhas = texto.split(/\r?\n/);
  const inicio = linhas.indexOf(`  ${trabalho}:`);
  if (inicio < 0) return true;
  const resto = linhas.slice(inicio + 1);
  const fim = resto.findIndex(l => /^ {0,2}\S/.test(l));
  return resto.slice(0, fim < 0 ? undefined : fim).includes('    if: false');
}

// As verificações que a proteção de ramo deve exigir: as que têm comando e estão ligadas no arquivo da CI, e só com ele
// ainda do harness. Exigir um trabalho que não existe (modelo antigo, arquivo personalizado) bloquearia todo PR.
export function verificacoesExigiveis(raiz, ci) {
  if (!ciDoHarness(raiz)) return [];
  return Object.entries(TRABALHOS_DA_CI).filter(([trabalho, chave]) => temComando(ci?.[chave]) && !trabalhoDesligado(raiz, trabalho)).map(([trabalho]) => trabalho);
}
