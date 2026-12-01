// A marca no núcleo: a abertura que o init imprime (a cabeça da Baia sobre o letreiro "Baia Harness" e
// "IFSul Câmpus Passo Fundo", em `abertura.txt`) e a chave que cala a Baia, a mesma para o init e a extensão baia.
import fs from 'node:fs';

export const baiaCalada = env => env?.AH_BAIA === '0';

export const textoDaAbertura = () => fs.readFileSync(new URL('./abertura.txt', import.meta.url), 'utf8');
