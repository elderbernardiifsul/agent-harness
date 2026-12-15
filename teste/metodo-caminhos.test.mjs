// Conferências de caminhos da extensão metodo: o pacote de onboarding (docs/onboarding/) e as páginas da
// arquitetura (docs/arquitetura/). Testes de unidade de caminhos.mjs sobre pasta temporária, e do doctor num
// projeto descartável com a extensão ligada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { criarProjeto } from './apoio/repo.mjs';
import { achadosDoTexto, conferirArquitetura, conferirPacote } from '../nucleo/extensoes/metodo/caminhos.mjs';
import { verificacoes } from '../nucleo/extensoes/metodo/doctor.mjs';
import metodo from '../nucleo/extensoes/metodo/extensao.mjs';

const semPermissao = process.platform === 'win32' || process.getuid?.() === 0;

const PASSOS = ['00-boas-vindas', '01-principios', '02-mapa-do-sistema', '03-maquina', '04-metodologia', '05-trilha-de-leitura', '06-primeiro-pr'];

function escrever(raiz, rel, texto) {
  const destino = path.join(raiz, ...rel.split('/'));
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, texto);
}

// Pasta descartável; a raiz do repositório fica um nível abaixo, para haver um "fora da raiz" a testar.
function pasta(t) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-caminhos-')));
  t.after(() => {
    try { fs.chmodSync(path.join(base, 'raiz', 'docs', 'onboarding', '05-trilha-de-leitura.md'), 0o644); } catch { /* não mudou */ }
    fs.rmSync(base, { recursive: true, force: true });
  });
  const raiz = path.join(base, 'raiz');
  fs.mkdirSync(raiz);
  return { base, raiz };
}

// Pacote completo e correto da loja: índice com os sete passos em ordem, README da raiz que o cita e a seção
// Princípios do AGENTS.md com um link que existe.
function pacoteCompleto(raiz) {
  escrever(raiz, 'README.md', '# A loja\n\nQuem chega começa por [docs/onboarding/](docs/onboarding/README.md).\n');
  escrever(raiz, 'AGENTS.md', '# Agentes\n\n## Princípios\n\n- Teste antes do código ([método](docs/agents/metodo.md)).\n\n## Outra\n\nNada.\n');
  escrever(raiz, 'docs/agents/metodo.md', '# Método\n');
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding da loja\n\n${PASSOS.map(n => `- [${n}](${n}.md)`).join('\n')}\n- [acessos](acessos.md)\n`);
  for (const n of PASSOS) escrever(raiz, `docs/onboarding/${n}.md`, `# ${n}\n\nVolte ao [índice](README.md). Leia \`docs/agents/metodo.md\`.\n`);
  escrever(raiz, 'docs/onboarding/acessos.md', '# Acessos\n\nPeça à Ana Souza.\n');
}

// ---------------------------------------------------------------- conferirPacote e achadosDoTexto

test('pacote completo e correto: lista vazia; sem a pasta: null', t => {
  const { raiz } = pasta(t);
  assert.equal(conferirPacote(raiz), null);
  pacoteCompleto(raiz);
  assert.deepEqual(conferirPacote(raiz), []);
});

test('link relativo sem alvo: link quebrado, com o alvo como está no texto', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/onboarding/03-maquina.md', '# Máquina\n\nInstale o Node.\nVeja [o guia](sumiu.md#node).\n');
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding/03-maquina.md', linha: 4, motivo: 'link quebrado: sumiu.md#node' }]);
});

test('caminho em código inline sem alvo: caminho citado não existe; o sufixo :<linha> sai antes da conferência', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/onboarding/02-mapa-do-sistema.md', '# Mapa\n\nO pedido fica em `docs/pedidos.md`.\nA regra fica em `docs/agents/metodo.md:12`.\nE em `docs/nada.md:3`.\n');
  assert.deepEqual(conferirPacote(raiz), [
    { arquivo: 'docs/onboarding/02-mapa-do-sistema.md', linha: 3, motivo: 'caminho citado não existe: docs/pedidos.md' },
    { arquivo: 'docs/onboarding/02-mapa-do-sistema.md', linha: 5, motivo: 'caminho citado não existe: docs/nada.md' },
  ]);
});

// Revisão final (C3): faixa de linhas, linha e coluna, e âncora saem antes da conferência.
test('caminho em código inline com :12-20, :12:5 ou #secao: o sufixo e a âncora saem antes da conferência', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'src/pedidos.mjs', 'export {};\n');
  escrever(raiz, 'docs/x.md', '# X\n');
  escrever(raiz, 'docs/pagina.md', [
    'Existem: `src/pedidos.mjs:12-20`, `src/pedidos.mjs:12:5` e `docs/x.md#secao`.',
    'Não existem: `src/pix.mjs:12-20`, `src/pix.mjs:12:5` e `docs/y.md#secao`.',
    '',
  ].join('\n'));
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md').map(a => `${a.linha}: ${a.motivo}`), [
    '2: caminho citado não existe: src/pix.mjs',
    '2: caminho citado não existe: src/pix.mjs',
    '2: caminho citado não existe: docs/y.md',
  ]);
});

// Retoque (R8): o # numa pasta é parte do caminho; só sai a âncora depois do nome do arquivo.
test('caminho com # numa pasta: o caminho fica inteiro, e só a âncora do fim sai', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/c#/guia.md', '# Guia\n');
  escrever(raiz, 'docs/pagina.md', 'Existe: `docs/c#/guia.md` e `docs/c#/guia.md#topo`.\nNão existe: `docs/c#/sumiu.md#topo`.\n');
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md').map(a => `${a.linha}: ${a.motivo}`), ['2: caminho citado não existe: docs/c#/sumiu.md']);
});

// A mesma regra nos links e no código inline: a âncora é o que vem depois do último # do último segmento. Por
// isso, f#1.md sem âncora seria lido como f com a âncora 1.md: com # no nome do arquivo, a citação leva âncora.
test('link e código inline com # na pasta e no nome do arquivo: só sai a âncora depois do último #', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/c#/guia.md', '# Guia\n');
  escrever(raiz, 'docs/c#/f#1.md', '# F1\n');
  escrever(raiz, 'docs/pagina.md', [
    'Existem: [g](c#/guia.md), [g](c#/guia.md#topo), [f](c#/f#1.md#topo), [a](#topo) e `docs/c#/f#1.md#topo`.',
    'Não existem: [s](c#/sumiu.md#topo) e `docs/c#/f#2.md#topo`.',
  ].join('\n'));
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md').map(a => `${a.linha}: ${a.motivo}`), [
    '2: link quebrado: c#/sumiu.md#topo',
    '2: caminho citado não existe: docs/c#/f#2.md',
  ]);
});

test('caminho proibido na linha: um achado por caminho da lista que a linha cita', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/velho.md', '# Aposentado\n');
  escrever(raiz, 'docs/onboarding/05-trilha-de-leitura.md', '# Trilha\n\nNão leia o velho.md nem docs/velho.md.\n\nNada aqui.\n');
  assert.deepEqual(conferirPacote(raiz, { proibidos: ['docs/velho.md', 'velho.md'] }), [
    { arquivo: 'docs/onboarding/05-trilha-de-leitura.md', linha: 3, motivo: 'caminho proibido: docs/velho.md' },
    { arquivo: 'docs/onboarding/05-trilha-de-leitura.md', linha: 3, motivo: 'caminho proibido: velho.md' },
  ]);
  assert.deepEqual(achadosDoTexto(raiz, 'docs/onboarding/05-trilha-de-leitura.md', { proibidos: ['velho.md'] }).map(a => a.motivo), ['caminho proibido: velho.md']);
});

// Revisão final (C2): o link relativo para o caminho proibido não tem o caminho no texto da linha.
test('caminho proibido por link relativo: o alvo resolvido a partir da raiz é comparado com a lista', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/velho.md', '# Aposentado\n');
  escrever(raiz, 'docs/onboarding/05-trilha-de-leitura.md', '# Trilha\n\nLeia [o velho](../velho.md#topo).\n\nNada aqui.\n');
  assert.deepEqual(conferirPacote(raiz, { proibidos: ['docs/velho.md'] }), [
    { arquivo: 'docs/onboarding/05-trilha-de-leitura.md', linha: 3, motivo: 'caminho proibido: docs/velho.md' },
  ]);
  // O caminho no texto e no link da mesma linha dá um achado só.
  escrever(raiz, 'docs/onboarding/05-trilha-de-leitura.md', '# Trilha\n\nLeia [docs/velho.md](../velho.md).\n');
  assert.deepEqual(conferirPacote(raiz, { proibidos: ['docs/velho.md'] }).map(a => `${a.linha}: ${a.motivo}`), ['3: caminho proibido: docs/velho.md']);
});

test('falta o índice: achado no próprio docs/onboarding/README.md, linha 1', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  fs.rmSync(path.join(raiz, 'docs', 'onboarding', 'README.md'));
  const [primeiro, ...resto] = conferirPacote(raiz);
  assert.deepEqual(primeiro, { arquivo: 'docs/onboarding/README.md', linha: 1, motivo: 'falta o índice docs/onboarding/README.md' });
  // Os links das páginas para o índice passam a ser quebrados, e nada mais.
  assert.deepEqual(new Set(resto.map(a => a.motivo)), new Set(['link quebrado: README.md']));
});

test('falta a página de um prefixo: passo ausente (e o índice passa a ter link quebrado)', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  fs.rmSync(path.join(raiz, 'docs', 'onboarding', '04-metodologia.md'));
  const motivos = conferirPacote(raiz).map(a => a.motivo);
  assert.ok(motivos.includes('passo ausente: 04-'), motivos.join(' | '));
  assert.ok(motivos.includes('link quebrado: 04-metodologia.md'), motivos.join(' | '));
});

test('dois arquivos com o mesmo prefixo: passo repetido', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/onboarding/03-maquina-antiga.md', '# Antiga\n');
  const achados = conferirPacote(raiz);
  // O motivo cita os dois arquivos: o achado cai num deles, que pode ser a página certa.
  assert.deepEqual(achados.filter(a => a.motivo.startsWith('passo')), [{ arquivo: 'docs/onboarding/03-maquina.md', linha: 1, motivo: 'passo repetido: 03-: 03-maquina-antiga.md e 03-maquina.md' }]);
});

test('índice sem os sete links em ordem: um achado no índice', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  const fora = ['00-boas-vindas', '02-mapa-do-sistema', '01-principios', '03-maquina', '04-metodologia', '05-trilha-de-leitura', '06-primeiro-pr'];
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${fora.map(n => `- [${n}](${n}.md)`).join('\n')}\n`);
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding/README.md', linha: 1, motivo: 'o índice não liga os passos em ordem, de 00 a 06' }]);
  // Faltando um link, também.
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${PASSOS.slice(0, 6).map(n => `- [${n}](${n}.md)`).join('\n')}\n`);
  assert.deepEqual(conferirPacote(raiz).map(a => a.motivo), ['o índice não liga os passos em ordem, de 00 a 06']);
});

// Revisão final (C1): o esqueleto manda pôr antes da tabela o aviso que cita o passo 3 e o passo 0. Vale a ordem
// dos sete como subsequência dos links do índice.
test('índice com o aviso em links antes da tabela: em ordem; tabela fora de ordem depois do aviso: achado', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  const aviso = 'Comece o [passo 3](03-maquina.md) logo depois do [passo 0](00-boas-vindas.md). Exemplo: `[x](06-primeiro-pr.md)`.';
  const tabela = lista => `| Passo |\n|---|\n${lista.map(n => `| [${n}](${n}.md) |`).join('\n')}\n`;
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${aviso}\n\n${tabela(PASSOS)}`);
  assert.deepEqual(conferirPacote(raiz), []);
  const fora = ['00-boas-vindas', '02-mapa-do-sistema', '01-principios', '03-maquina', '04-metodologia', '05-trilha-de-leitura', '06-primeiro-pr'];
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${aviso}\n\n${tabela(fora)}`);
  assert.deepEqual(conferirPacote(raiz).map(a => a.motivo), ['o índice não liga os passos em ordem, de 00 a 06']);
  // Link dentro de código inline não conta no índice, como nas páginas: sem a tabela, o 06 do exemplo não liga.
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${tabela(PASSOS.slice(0, 6))}\n${aviso}\n`);
  assert.deepEqual(conferirPacote(raiz).map(a => a.motivo), ['o índice não liga os passos em ordem, de 00 a 06']);
});

test('README.md da raiz sem a citação (ou ausente): achado em README.md, linha 1', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'README.md', '# A loja\n');
  const esperado = [{ arquivo: 'README.md', linha: 1, motivo: 'o README.md da raiz não cita docs/onboarding/' }];
  assert.deepEqual(conferirPacote(raiz), esperado);
  fs.rmSync(path.join(raiz, 'README.md'));
  assert.deepEqual(conferirPacote(raiz), esperado);
});

test('página que não se lê: achado com o código do erro', { skip: semPermissao }, t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  fs.chmodSync(path.join(raiz, 'docs', 'onboarding', '05-trilha-de-leitura.md'), 0o000);
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding/05-trilha-de-leitura.md', linha: 1, motivo: 'não consegui ler a página (EACCES)' }]);
});

test('seção pedida: só as linhas dela contam; ausente, nenhum achado', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'AGENTS.md', '# Agentes\n\n[fora](nada.md)\n\n## Princípios\n\n### Detalhe\n\n[dentro](sumiu.md)\n\n## Outra\n\n[depois](tambem.md)\n');
  assert.deepEqual(achadosDoTexto(raiz, 'AGENTS.md', { secao: '## Princípios' }), [{ arquivo: 'AGENTS.md', linha: 9, motivo: 'link quebrado: sumiu.md' }]);
  assert.deepEqual(achadosDoTexto(raiz, 'AGENTS.md', { secao: '## Não existe' }), []);
});

test('seção Princípios do AGENTS.md: só os links relativos contam', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'AGENTS.md', '# Agentes\n\n## Princípios\n\n- Use `docs/sumiu.md` e veja [a regra](docs/regra.md).\n');
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'AGENTS.md', linha: 5, motivo: 'link quebrado: docs/regra.md' }]);
});

// ---------------------------------------------------------------- pontos de atenção

test('ponto 1: âncora, %20, esquema e só âncora: só o caminho relativo é conferido', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/guia de pedidos.md', '# Guia\n');
  escrever(raiz, 'docs/pagina.md', [
    '[a](pagina.md#secao)',
    '[b](guia%20de%20pedidos.md)',
    '[c](https://exemplo.com/x.md) [d](mailto:ana@loja.exemplo) [e](#topo)',
    '[f](sumiu.md#secao)',
    '',
  ].join('\n'));
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md'), [{ arquivo: 'docs/pagina.md', linha: 4, motivo: 'link quebrado: sumiu.md#secao' }]);
});

test('ponto 2: código que parece caminho e não é, e bloco cercado, ficam fora', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'tools/ah', '#!/bin/sh\n');
  escrever(raiz, 'docs/pagina.md', [
    'Ramo `origin/develop`, `feature/pix` e `pedidos/123`.',
    'Rode `tools/ah open <nome>` e chame `POST /pedidos`.',
    'Fora: `/etc/x`, `~/x/y`, `-a/b`, `@x/y`, `https://a/b`, `docs/*.md`, `$HOME/x`, `docs/{a,b}`, `f(x)/y`, `a=b/c`, `docs/.../x`.',
    '```',
    '`docs/sumiu.md` e [x](sumiu.md)',
    '```',
    '~~~js',
    '`docs/sumiu.md` e [x](sumiu.md)',
    '~~~',
    'Este conta: `docs/sumiu.md`.',
    '',
  ].join('\n'));
  // Só a última linha tem caminho de verdade: origin, feature e pedidos não existem na raiz.
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md'), [{ arquivo: 'docs/pagina.md', linha: 10, motivo: 'caminho citado não existe: docs/sumiu.md' }]);
});

test('ponto 3: docs/onboarding que é arquivo, ou link simbólico quebrado: achado com o caminho', { skip: process.platform === 'win32' }, t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/onboarding', 'não sou pasta\n');
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding', linha: 1, motivo: 'não consegui ler a página (ENOTDIR)' }]);
  fs.rmSync(path.join(raiz, 'docs', 'onboarding'));
  fs.symlinkSync('nao-existe', path.join(raiz, 'docs', 'onboarding'));
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding', linha: 1, motivo: 'não consegui ler a página (ENOENT)' }]);
});

test('ponto 4: link ou caminho que sai da raiz é achado, mesmo que o alvo exista lá fora', t => {
  const { base, raiz } = pasta(t);
  fs.writeFileSync(path.join(base, 'fora.md'), 'fora\n');
  escrever(raiz, 'docs/onboarding/03-maquina.md', 'Veja [fora](../../../fora.md) e `docs/../../fora.md`.\n');
  assert.deepEqual(achadosDoTexto(raiz, 'docs/onboarding/03-maquina.md'), [
    { arquivo: 'docs/onboarding/03-maquina.md', linha: 1, motivo: 'link quebrado: ../../../fora.md' },
    { arquivo: 'docs/onboarding/03-maquina.md', linha: 1, motivo: 'caminho citado não existe: docs/../../fora.md' },
  ]);
});

test('ponto 6: arquivo com CRLF dá o número de linha certo', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/pagina.md', '# Título\r\n\r\n```\r\n[x](sumiu.md)\r\n```\r\nLinha\r\n[y](outro.md)\r\n');
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md'), [{ arquivo: 'docs/pagina.md', linha: 7, motivo: 'link quebrado: outro.md' }]);
});

test('revisão 1: link com ./ no índice e nas páginas vale como o link sem ./', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  escrever(raiz, 'docs/onboarding/README.md', `# Onboarding\n\n${PASSOS.map(n => `- [${n}](./${n}.md)`).join('\n')}\n`);
  escrever(raiz, 'docs/onboarding/acessos.md', '# Acessos\n\n[índice](./README.md) e [sumiu](./sumiu.md)\n');
  assert.deepEqual(conferirPacote(raiz), [{ arquivo: 'docs/onboarding/acessos.md', linha: 3, motivo: 'link quebrado: ./sumiu.md' }]);
});

test('revisão 2: alvo com um par de parênteses é conferido inteiro', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/a_(b).md', '# A\n');
  escrever(raiz, 'docs/pagina.md', '[a](a_(b).md) e [c](c_(d).md#x "título")\n');
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md'), [{ arquivo: 'docs/pagina.md', linha: 1, motivo: 'link quebrado: c_(d).md#x' }]);
});

test('revisão 3: a cerca só fecha com o mesmo caractere, comprimento igual ou maior e sem texto depois', t => {
  const { raiz } = pasta(t);
  escrever(raiz, 'docs/pagina.md', [
    '````markdown',
    '```js',
    '[x](sumiu-1.md)',
    '```',
    '[y](sumiu-2.md)',
    '~~~~',
    '````',
    '[z](sumiu-3.md)',
    '',
  ].join('\n'));
  assert.deepEqual(achadosDoTexto(raiz, 'docs/pagina.md'), [{ arquivo: 'docs/pagina.md', linha: 8, motivo: 'link quebrado: sumiu-3.md' }]);
});

// ---------------------------------------------------------------- conferirArquitetura

test('conferirArquitetura: null sem README; achados de link e de caminho nas páginas da pasta', t => {
  const { raiz } = pasta(t);
  assert.equal(conferirArquitetura(raiz), null);
  escrever(raiz, 'src/pedidos.mjs', 'export {};\n');
  escrever(raiz, 'docs/arquitetura/README.md', '# Arquitetura da loja\n\nPedidos em `src/pedidos.mjs`. Veja [pagamentos](pagamentos.md).\n');
  escrever(raiz, 'docs/arquitetura/pagamentos.md', '# Pagamentos\n\nO PIX fica em `src/pix.mjs`.\n');
  assert.deepEqual(conferirArquitetura(raiz), [{ arquivo: 'docs/arquitetura/pagamentos.md', linha: 3, motivo: 'caminho citado não existe: src/pix.mjs' }]);
  escrever(raiz, 'src/pix.mjs', 'export {};\n');
  assert.deepEqual(conferirArquitetura(raiz), []);
});

// ---------------------------------------------------------------- validarConfig (ponto 5)

test('ponto 5: validarConfig aceita onboarding.proibidos e recusa forma errada dizendo o formato', () => {
  const v = c => metodo.validarConfig({ agentes: ['claude-code'], ...c });
  assert.equal(v({}), null);
  assert.equal(v({ onboarding: {} }), null);
  assert.equal(v({ onboarding: { proibidos: [] } }), null);
  assert.equal(v({ onboarding: { proibidos: ['docs/velho.md'] } }), null);
  const formato = 'onboarding.proibidos deve ser uma lista de caminhos (textos não vazios)';
  assert.equal(v({ onboarding: { proibidos: 'docs/velho.md' } }), formato);
  assert.equal(v({ onboarding: { proibidos: [3] } }), formato);
  assert.equal(v({ onboarding: { proibidos: [''] } }), formato);
  assert.match(v({ onboarding: { outro: [] } }), /campo desconhecido em onboarding: outro/);
  assert.match(v({ onboarding: ['docs/velho.md'] }), /onboarding deve ser um objeto/);
  assert.match(v({ extra: 1 }), /campo desconhecido: extra \(só valem agentes e onboarding\)/);
});

// ---------------------------------------------------------------- itens do doctor

// Projeto descartável com a extensão metodo ligada (sem instalar as skills: os dois itens não dependem da trava).
function projeto(t, metodoConfig = {}) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'ah-caminhos-casa-'));
  t.after(() => fs.rmSync(casa, { recursive: true, force: true }));
  p.env.HOME = casa;
  delete p.env.CLAUDE_CONFIG_DIR;
  const cfg = path.join(p.raiz, '.harness', 'config.json');
  const conf = JSON.parse(fs.readFileSync(cfg, 'utf8'));
  conf.extensoes = { metodo: { agentes: ['claude-code'], ...metodoConfig } };
  fs.writeFileSync(cfg, JSON.stringify(conf, null, 2));
  return p;
}

const itemDe = (p, nome) => {
  const r = JSON.parse(p.ah(['doctor', '--json']).saida);
  const i = r.itens.find(x => x.item === `${nome} (metodo)`);
  assert.ok(i, `item ${nome} ausente: ${r.itens.map(x => x.item).join(' | ')}`);
  return i;
};

test('doctor: sem docs/onboarding/, ok; com link quebrado, aviso com arquivo:linha e o conserto', t => {
  const p = projeto(t);
  assert.equal(itemDe(p, 'Pacote de onboarding').estado, 'ok');
  pacoteCompleto(p.raiz);
  assert.equal(itemDe(p, 'Pacote de onboarding').estado, 'ok');
  escrever(p.raiz, 'docs/onboarding/03-maquina.md', '# Máquina\n\nVolte ao [índice](README.md).\nVeja [o guia](sumiu.md).\n');
  const i = itemDe(p, 'Pacote de onboarding');
  assert.equal(i.estado, 'aviso');
  assert.equal(i.fazer, '1 achado(s): docs/onboarding/03-maquina.md:4: link quebrado: sumiu.md; corrija a página no mesmo PR e rode tools/ah doctor de novo (skill onboarding)');
});

const CONSERTO_DO_PACOTE = 'corrija a página no mesmo PR e rode tools/ah doctor de novo (skill onboarding)';
// O detalhe na saída JSON do doctor: o campo `fazer` sem o conserto do fim.
const detalheDe = i => { assert.ok(i.fazer.endsWith(`; ${CONSERTO_DO_PACOTE}`), i.fazer); return i.fazer.slice(0, -(CONSERTO_DO_PACOTE.length + 2)); };
// Contexto mínimo: a pasta não é repositório git, e o git sem resposta faz a conferência ficar em ctx.raiz.
const detalheDireto = raiz => verificacoes.find(x => x.item === 'Pacote de onboarding').conferir({ raiz, config: { agentes: ['claude-code'] }, git: () => ({ codigo: 128, saida: '' }) });

test('doctor: com sete achados curtos, até cinco achados e " e mais 2"', t => {
  const p = projeto(t);
  pacoteCompleto(p.raiz);
  escrever(p.raiz, 'docs/onboarding/acessos.md', '[a](a.md)\n[b](b.md)\n[c](c.md)\n[d](d.md)\n[e](e.md)\n[f](f.md)\n[g](g.md)\n');
  const pagina = 'docs/onboarding/acessos.md';
  const esperado = `7 achado(s): ${['a', 'b', 'c', 'd', 'e'].map((x, n) => `${pagina}:${n + 1}: link quebrado: ${x}.md`).join('; ')} e mais 2`;
  assert.ok(esperado.length <= 280, `o teste precisa caber: ${esperado.length}`);
  const i = itemDe(p, 'Pacote de onboarding');
  assert.equal(i.estado, 'aviso');
  assert.equal(detalheDe(i), esperado);
});

test('doctor: com sete achados de caminhos longos, a lista para no que cabe e a contagem do resto fica inteira', t => {
  const p = projeto(t);
  pacoteCompleto(p.raiz);
  const longo = x => `um-caminho-bem-comprido-que-nao-existe-na-loja-de-exemplo-${x}.md`;
  escrever(p.raiz, 'docs/onboarding/04-metodologia.md', ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(x => `[${x}](${longo(x)})`).join('\n') + '\n');
  const detalhe = detalheDe(itemDe(p, 'Pacote de onboarding'));
  assert.ok(detalhe.length <= 280, `${detalhe.length}: ${detalhe}`);
  const m = detalhe.match(/^7 achado\(s\): (.*) e mais (\d+)$/);
  assert.ok(m, detalhe);
  // Os listados mais o resto dão o total, e nenhum listado foi cortado.
  const listados = m[1].split('; ');
  assert.equal(listados.length + Number(m[2]), 7);
  assert.ok(listados.length >= 1 && listados.length < 5, detalhe);
  listados.forEach((a, n) => assert.equal(a, `docs/onboarding/04-metodologia.md:${n + 1}: link quebrado: ${longo('abcdefg'[n])}`));
});

test('doctor: primeiro achado maior que o limite é cortado com …, e o sufixo continua inteiro', t => {
  const { raiz } = pasta(t);
  pacoteCompleto(raiz);
  const enorme = `${'x'.repeat(300)}.md`;
  escrever(raiz, 'docs/onboarding/acessos.md', `[a](${enorme})\n[b](b.md)\n`);
  const r = detalheDireto(raiz);
  assert.equal(r.detalhe.length, 280);
  assert.match(r.detalhe, /^2 achado\(s\): docs\/onboarding\/acessos\.md:1: link quebrado: x+… e mais 1$/);
  // Achado único e enorme: cortado, sem sufixo.
  escrever(raiz, 'docs/onboarding/acessos.md', `[a](${enorme})\n`);
  const so = detalheDireto(raiz);
  assert.equal(so.detalhe.length, 280);
  assert.match(so.detalhe, /^1 achado\(s\): .*x…$/);
});

test('doctor: proibidos vêm da configuração; docs/onboarding que é arquivo dá aviso com o caminho', t => {
  const p = projeto(t, { onboarding: { proibidos: ['docs/velho.md'] } });
  pacoteCompleto(p.raiz);
  escrever(p.raiz, 'docs/onboarding/00-boas-vindas.md', '# Boas-vindas\n\nNão leia docs/velho.md.\n');
  assert.match(itemDe(p, 'Pacote de onboarding').fazer, /docs\/onboarding\/00-boas-vindas\.md:3: caminho proibido: docs\/velho\.md/);
  fs.rmSync(path.join(p.raiz, 'docs', 'onboarding'), { recursive: true });
  escrever(p.raiz, 'docs/onboarding', 'arquivo\n');
  const i = itemDe(p, 'Pacote de onboarding');
  assert.equal(i.estado, 'aviso');
  assert.match(i.fazer, /docs\/onboarding:1: não consegui ler a página \(ENOTDIR\)/);
});

test('doctor: Caminhos da arquitetura ok sem README; aviso com caminho ausente', t => {
  const p = projeto(t);
  assert.equal(itemDe(p, 'Caminhos da arquitetura').estado, 'ok');
  escrever(p.raiz, 'docs/arquitetura/README.md', '# Arquitetura\n\nOs pedidos ficam em `docs/agents/pedidos.mjs`.\n');
  const i = itemDe(p, 'Caminhos da arquitetura');
  assert.equal(i.estado, 'aviso');
  assert.equal(i.fazer, '1 achado(s): docs/arquitetura/README.md:3: caminho citado não existe: docs/agents/pedidos.mjs; atualize docs/arquitetura/ com a skill arquitetura e rode tools/ah doctor de novo');
});

// O pacote e a arquitetura nascem no worktree de uma frente: o doctor confere o checkout em que roda, como o
// `ah wiki conferir`. Do checkout principal, o que só existe no worktree não conta.
test('doctor: os dois itens conferem o checkout em que o comando roda (worktree da frente)', t => {
  const p = projeto(t);
  const fora = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ah-caminhos-wt-')));
  t.after(() => fs.rmSync(fora, { recursive: true, force: true }));
  const wt = path.join(fora, 'frente');
  const add = p.git(['worktree', 'add', '-b', 'frente-onboarding', wt]);
  assert.equal(add.codigo, 0, add.erro);
  pacoteCompleto(wt);
  escrever(wt, 'docs/onboarding/03-maquina.md', '# Máquina\n\nVeja [o guia](sumiu.md).\n');
  escrever(wt, 'docs/arquitetura/README.md', '# Arquitetura\n\nOs pedidos ficam em `docs/agents/pedidos.mjs`.\n');
  const itemEm = (cwd, nome) => JSON.parse(p.ah(['doctor', '--json'], { cwd }).saida).itens.find(x => x.item === `${nome} (metodo)`);
  const pacote = itemEm(wt, 'Pacote de onboarding');
  assert.equal(pacote.estado, 'aviso');
  assert.match(pacote.fazer, /docs\/onboarding\/03-maquina\.md:3: link quebrado: sumiu\.md/);
  const arq = itemEm(wt, 'Caminhos da arquitetura');
  assert.equal(arq.estado, 'aviso');
  assert.match(arq.fazer, /docs\/arquitetura\/README\.md:3: caminho citado não existe/);
  // Numa subpasta do worktree vale o mesmo checkout.
  assert.equal(itemEm(path.join(wt, 'docs'), 'Pacote de onboarding').estado, 'aviso');
  assert.equal(itemEm(p.raiz, 'Pacote de onboarding').estado, 'ok');
  assert.equal(itemEm(p.raiz, 'Caminhos da arquitetura').estado, 'ok');
});
