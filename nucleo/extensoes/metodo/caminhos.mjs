// Caminhos citados nas páginas do projeto: os links relativos e o código inline que parece caminho apontam para
// algo que existe? Resolve a dor do pacote de onboarding (e da arquitetura) que envelhece em silêncio quando um
// arquivo muda de lugar. Cada achado é { arquivo, linha, motivo }, com `arquivo` relativo à raiz e em barras normais.
// O doctor (doctor.mjs) transforma os achados em aviso; as regras estão no desenho da #2, seções 7.1 a 7.3.
import fs from 'node:fs';
import path from 'node:path';

const PACOTE = 'docs/onboarding';
const INDICE = `${PACOTE}/README.md`;
const PASSOS = ['00', '01', '02', '03', '04', '05', '06'];

const CERCA = /^ {0,3}(`{3,}|~{3,})(.*)$/;         // cerca de bloco de código, com o resto da linha
const TITULO = /^(#{1,6})\s/;
// [texto](alvo) ou [texto](alvo "título"); o alvo aceita pares de parênteses, como a_(b).md. O formato
// [texto](<alvo com espaço>) fica de fora.
const LINK = /\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+"[^"]*")?\)/g;
const CODIGO = /`([^`\n]+)`/g;
const ESQUEMA = /^[a-z][a-z0-9+.-]*:/i;          // https:, mailto: ...
const NAO_E_CAMINHO = /[<>*$(){}=,]|\.\.\./;
const PASSO = /^(\d\d)-.*\.md$/;

const achado = (arquivo, linha, motivo) => ({ arquivo, linha, motivo });
const absoluto = (raiz, rel) => path.join(raiz, ...rel.split('/'));
const naoLeu = (arquivo, e) => achado(arquivo, 1, `não consegui ler a página (${e.code ?? 'erro'})`);

// O caminho resolvido fica dentro da raiz? Fora dela nada é lido: conta como inexistente.
function existeNaRaiz(raiz, abs) {
  const rel = path.relative(raiz, abs);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return false;
  return fs.existsSync(abs);
}

// O alvo de um link, sem âncora nem consulta e decodificado (%20); null quando não é link relativo.
function caminhoDoLink(alvo) {
  if (ESQUEMA.test(alvo) || alvo.startsWith('/')) return null;
  // ./pagina.md é o mesmo que pagina.md.
  const semAncora = alvo.split(/[#?]/)[0].replace(/^(\.\/)+/, '');
  if (!semAncora) return null;
  try { return decodeURIComponent(semAncora); } catch { return semAncora; }
}

// O código inline é um caminho do repositório? Regra da seção 7.3 do desenho; devolve o caminho sem `:<linha>`.
function caminhoDoCodigo(raiz, codigo) {
  if (/\s/.test(codigo) || !codigo.includes('/')) return null;
  if (/^[/~@-]/.test(codigo) || ESQUEMA.test(codigo) || NAO_E_CAMINHO.test(codigo)) return null;
  const caminho = codigo.replace(/:\d+$/, '');
  const primeiro = caminho.split('/')[0];
  // O primeiro segmento precisa existir na raiz: assim nome de ramo (origin/develop) e rota não viram achado.
  if (!primeiro || primeiro === '.' || primeiro === '..' || !fs.existsSync(path.join(raiz, primeiro))) return null;
  return caminho;
}

// As linhas que contam, com o número de cada uma: fora dos blocos cercados e, com `secao`, só as da seção.
function linhasQueContam(texto, secao) {
  const saida = [];
  let cerca = null;                    // a cerca que abriu o bloco (``` ou ~~~~, por exemplo), ou null
  let dentro = secao === null;
  let nivel = 0;
  texto.split(/\r?\n/).forEach((linha, i) => {
    const m = linha.match(CERCA);
    if (m) {
      // Só fecha o bloco a cerca do mesmo caractere, com comprimento igual ou maior e sem texto depois.
      if (!cerca) { cerca = m[1]; return; }
      if (m[1][0] === cerca[0] && m[1].length >= cerca.length && !m[2].trim()) { cerca = null; return; }
    }
    if (cerca) return;
    const t = linha.match(TITULO);
    if (secao !== null && t) {
      if (linha.trim() === secao) { dentro = true; nivel = t[1].length; return; }
      if (dentro && t[1].length <= nivel) dentro = false;
    }
    if (dentro) saida.push({ numero: i + 1, linha });
  });
  return saida;
}

// Os achados de uma página: links relativos sem alvo, caminhos em código inline que não existem e caminhos
// proibidos. Com `soLinks`, só os links (uso da seção Princípios do AGENTS.md).
export function achadosDoTexto(raiz, arquivoRel, { secao = null, proibidos = [], soLinks = false } = {}) {
  let texto;
  try { texto = fs.readFileSync(absoluto(raiz, arquivoRel), 'utf8'); } catch (e) { return [naoLeu(arquivoRel, e)]; }
  const pasta = path.dirname(absoluto(raiz, arquivoRel));
  const achados = [];
  for (const { numero, linha } of linhasQueContam(texto, secao)) {
    // Código inline é tirado antes de procurar links: [x](y) dentro de crases é exemplo, não link.
    const semCodigo = linha.replace(CODIGO, m => ' '.repeat(m.length));
    for (const [, alvo] of semCodigo.matchAll(LINK)) {
      const c = caminhoDoLink(alvo);
      if (c !== null && !existeNaRaiz(raiz, path.resolve(pasta, c))) achados.push(achado(arquivoRel, numero, `link quebrado: ${alvo}`));
    }
    if (soLinks) continue;
    for (const [, codigo] of linha.matchAll(CODIGO)) {
      const c = caminhoDoCodigo(raiz, codigo);
      if (c !== null && !existeNaRaiz(raiz, absoluto(raiz, c))) achados.push(achado(arquivoRel, numero, `caminho citado não existe: ${codigo}`));
    }
    for (const p of proibidos) if (linha.includes(p)) achados.push(achado(arquivoRel, numero, `caminho proibido: ${p}`));
  }
  return achados;
}

// As páginas .md de uma pasta (só o primeiro nível), em ordem; erro de leitura vira { erro }.
function paginasDe(raiz, pastaRel) {
  try {
    const nomes = fs.readdirSync(absoluto(raiz, pastaRel), { withFileTypes: true }).filter(e => !e.isDirectory() && e.name.endsWith('.md')).map(e => e.name);
    return { nomes: nomes.sort() };
  } catch (e) { return { erro: naoLeu(pastaRel, e) }; }
}

// O pacote de onboarding (seção 7.1 do desenho). null quando o projeto não tem docs/onboarding/.
export function conferirPacote(raiz, { proibidos = [] } = {}) {
  try { fs.lstatSync(absoluto(raiz, PACOTE)); } catch { return null; }
  const { nomes, erro } = paginasDe(raiz, PACOTE);
  if (erro) return [erro];
  const achados = [];
  // 1 e 2: o índice, uma página por passo, e o índice ligando os sete em ordem.
  const temIndice = nomes.includes('README.md');
  if (!temIndice) achados.push(achado(INDICE, 1, `falta o índice ${INDICE}`));
  for (const n of PASSOS) {
    const doPasso = nomes.filter(x => x.match(PASSO)?.[1] === n);
    if (!doPasso.length) achados.push(achado(INDICE, 1, `passo ausente: ${n}-`));
    for (const repetido of doPasso.slice(1)) achados.push(achado(`${PACOTE}/${repetido}`, 1, `passo repetido: ${n}-`));
  }
  if (temIndice) {
    let ligados = [];
    try {
      const texto = fs.readFileSync(absoluto(raiz, INDICE), 'utf8');
      const alvos = linhasQueContam(texto, null).flatMap(({ linha }) => [...linha.matchAll(LINK)].map(m => caminhoDoLink(m[1])));
      // O prefixo de cada link para um passo da própria pasta, na ordem em que aparece, sem repetir.
      ligados = [...new Set(alvos.filter(a => a && !a.includes('/')).map(a => a.match(PASSO)?.[1]).filter(n => PASSOS.includes(n)))];
    } catch { /* ilegível: o achado sai na leitura das páginas, abaixo */ }
    if (ligados.join() !== PASSOS.join()) achados.push(achado(INDICE, 1, 'o índice não liga os passos em ordem, de 00 a 06'));
  }
  // 3, 4 e 7: links, caminhos citados e caminhos proibidos em cada página.
  for (const nome of nomes) achados.push(...achadosDoTexto(raiz, `${PACOTE}/${nome}`, { proibidos }));
  // 5: o README.md da raiz aponta o pacote.
  let leiaMe = '';
  try { leiaMe = fs.readFileSync(absoluto(raiz, 'README.md'), 'utf8'); } catch { /* ausente conta como sem citação */ }
  if (!leiaMe.includes(`${PACOTE}/`)) achados.push(achado('README.md', 1, `o README.md da raiz não cita ${PACOTE}/`));
  // 6: os links da seção Princípios do AGENTS.md, quando ela existe.
  if (fs.existsSync(absoluto(raiz, 'AGENTS.md'))) achados.push(...achadosDoTexto(raiz, 'AGENTS.md', { secao: '## Princípios', soLinks: true }));
  return achados;
}

// As páginas de docs/arquitetura/ (seção 7.2 do desenho): links e caminhos citados. null sem o README.md.
export function conferirArquitetura(raiz) {
  const pasta = 'docs/arquitetura';
  if (!fs.existsSync(absoluto(raiz, `${pasta}/README.md`))) return null;
  const { nomes, erro } = paginasDe(raiz, pasta);
  if (erro) return [erro];
  return nomes.flatMap(nome => achadosDoTexto(raiz, `${pasta}/${nome}`));
}
