// Skills de documentação do método: a arquitetura do sistema (local fixo, seções, evidência no código do ramo de
// integração, diagramas em Mermaid, o que fica em cada lugar e o critério de pronto), as regras de escrita e o fluxo
// de documentar (leitor, lugar, escrita, revisão proporcional, pronto). O conteúdo é conferido no ensaio, não aqui;
// o teste fixa as partes essenciais do texto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { skillsCitadas, skillsConhecidas, skillsNoLugar } from '../nucleo/extensoes/metodo/citadas.mjs';
import { lerColecoes } from '../nucleo/extensoes/metodo/colecoes.mjs';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const ARQUITETURA = 'nucleo/extensoes/metodo/skills/arquitetura/SKILL.md';

test('a skill arquitetura tem nome e gatilhos na descrição', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /^---\nname: arquitetura\ndescription: [^\n]+\n---\n/);
  const descricao = skill.match(/^description: ([^\n]+)$/m)[1];
  assert.match(descricao, /arquitetura/);
  assert.match(descricao, /(fronteira|componente)/);
});

test('a arquitetura tem local fixo, seções na ordem e evidência', () => {
  const skill = ler(ARQUITETURA);
  assert.ok(skill.includes('docs/arquitetura/README.md'));
  let depois = -1;
  for (const marco of ['Visão geral', 'Componentes', 'Fronteiras e contratos', 'Fluxos principais', 'Integrações externas', 'Decisões']) {
    const onde = skill.indexOf(marco, depois + 1);
    assert.ok(onde > depois, `${marco} fora da ordem ou ausente`);
    depois = onde;
  }
  assert.match(skill, /caminho/);
  assert.match(skill, /ramo de integração/);
  assert.match(skill, /planejado[^.]*spec/s);
});

test('a arquitetura usa Mermaid e diz o que fica em cada lugar', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /mermaid/i);
  assert.match(skill, /sequenceDiagram/);
  assert.match(skill, /flowchart/);
  for (const lugar of ['GLOSSARY.md', 'docs/adr/', 'wiki']) assert.ok(skill.includes(lugar), lugar);
});

test('a arquitetura tem critério de pronto com comando e saída', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /[Pp]ronto/);
  assert.match(skill, /comando[^.]*saída/s);
});

test('no critério de pronto da arquitetura, o tools/ah doctor confere os caminhos', () => {
  const skill = ler(ARQUITETURA);
  const pronto = skill.slice(skill.indexOf('## Critério de pronto'));
  assert.ok(pronto.includes('`tools/ah doctor`'), 'o critério de pronto não cita o tools/ah doctor');
  assert.ok(pronto.includes('`Caminhos da arquitetura (metodo)`'), 'o critério de pronto não cita o item do doctor');
});

// Consertos do ensaio de 07/12/2026: cada ambiguidade achada por um agente sem contexto ganhou uma frase.
test('a arquitetura resolve as ambiguidades do ensaio de 07/12/2026', () => {
  const skill = ler(ARQUITETURA);
  assert.match(skill, /criado em execução/);
  assert.match(skill, /nome do projeto[^.]*não entra na tabela/s);
  assert.match(skill, /[Aa]rmazenamento[^.]*componente/s);
  assert.ok(skill.includes('`git.base`'));
  assert.match(skill, /próprio hash/);
  assert.match(skill, /documentação do provedor/);
  assert.match(skill, /respostas de erro/);
  assert.match(skill, /valor padrão/);
});

// ---------------------------------------------------------------- skill escrita (#4, #6)
const ESCRITA = 'nucleo/extensoes/metodo/skills/escrita';
const REGRAS = `${ESCRITA}/referencia/regras.md`;

// Objeto como sujeito de verbo de ação humana (regra 2.1). Fora da conferência: bloco de código, linha de tabela e
// citação. Nas regras, também a linha com "Evitar" ou "não", porque nela estão os exemplos errados.
const OBJETO_COMO_SUJEITO = /\b(?:o|a|os|as|um|uma|este|esta|cada) (?:documento|nota|tabela|seção|texto|arquivo|skill|regra|lista|página|capítulo|título|spec|plano|ticket)s? (?:traz|trazem|mostra|mostram|diz|dizem|explica|explicam|fala|falam|ensina|ensinam)\b/i;
const linhasDeProsa = texto => texto.replace(/^```[\s\S]*?^```/gm, '').split('\n').filter(l => !/^\s*(\||>)/.test(l));

test('a skill escrita tem versão e os dois modos', () => {
  const skill = ler(`${ESCRITA}/SKILL.md`);
  const cabeca = skill.match(/^---\n([\s\S]*?)\n---\n/)[1];
  assert.match(cabeca, /^name: escrita$/m);
  assert.match(cabeca, /^description: \S[^\n]+$/m);
  assert.match(cabeca, /^metadata:\n {2}version: 1\.0\.1$/m);
  assert.doesNotMatch(cabeca.match(/^description: ([^\n]+)$/m)[1], /\bvocê\b/i);
  assert.match(skill, /[Ee]screver/);
  assert.match(skill, /[Rr]evisar/);
  assert.ok(skill.includes('referencia/regras.md'));
  assert.ok(skill.includes('`writing-for-agents`'));
  assert.match(ler(`${ESCRITA}/CHANGELOG.md`), /## 1\.0\.1 [^\n]*\n[\s\S]*[Nn]enhuma regra mudou/);
});

test('a escrita tem as notas de aplicação do ensaio de 07/12/2026', () => {
  const skill = ler(`${ESCRITA}/SKILL.md`);
  const i = skill.indexOf('\n## Aplicação das regras\n');
  assert.ok(i > 0, 'falta a seção Aplicação das regras');
  const secao = skill.slice(i).split(/\n## (?!Aplicação)/)[0];
  for (const re of [/Regra 4[^\n]*20 palavras[^\n]*25/, /Regra 2\.5/, /Regra 5/, /glossário/, /Regra 1/, /2\.6 e 2\.7/, /presente/, /Regra 8/, /documento de referência/]) assert.match(secao, re);
});

test('as regras têm as nove seções na ordem', () => {
  const regras = ler(REGRAS);
  let depois = -1;
  for (let n = 1; n <= 9; n++) {
    const onde = regras.indexOf(`\n## ${n}. `);
    assert.ok(onde > depois, `## ${n}. fora da ordem ou ausente`);
    depois = onde;
  }
  depois = -1;
  for (const marco of ['Planejamento', 'Sujeito e voz', 'Títulos', 'Frase e parágrafo', 'Vocabulário', 'Organização visual', 'Padrões recusados', 'Revisão', 'grafia']) {
    const onde = regras.indexOf(marco, depois + 1);
    assert.ok(onde > depois, `${marco} fora da ordem ou ausente`);
    depois = onde;
  }
});

test('as regras trazem as decisões do autor', () => {
  const regras = ler(REGRAS);
  for (const re of [/20 palavras/, /25/, /estar em/, /verbo de operação/, /imperativo/, /"[Vv]ocê"/, /português/]) assert.match(regras, re);
  assert.match(regras, /[Ii]dioma[^\n]*português|português[^\n]*idioma/);
  assert.doesNotMatch(regras.replace(/`[^`\n]*`/g, ''), /(?<![\/\w-])devs?(?![\/\w-])/i, 'desenvolvedor, e não dev');
});

test('cada regra tem origem', () => {
  const regras = ler(REGRAS);
  assert.match(regras, /04\/12\/2026|2026-12-04/);
  assert.match(regras, /07\/12\/2026|2026-12-07/);
  const fontes = ler(`${ESCRITA}/referencia/fontes.md`);
  for (const fonte of ['ASD-STE100', 'Unicamp', '15.263']) assert.ok(fontes.includes(fonte), fonte);
});

test('o ensaio da #6 está nos evals', () => {
  const ensaio = ler(`${ESCRITA}/evals/ensaio-2026-12-04.md`);
  assert.match(ensaio, /Sem regras/);
  assert.match(ensaio, /Com regras/);
  const ensaio2 = ler(`${ESCRITA}/evals/ensaio-2026-12-07.md`);
  for (const re of [/1\.0\.1/, /PAGAMENTO_URL/, /404/, /422/, /[Ll]imites/]) assert.match(ensaio2, re);
});

// ---------------------------------------------------------------- skill documentar e writing-for-agents
const SKILLS = 'nucleo/extensoes/metodo/skills';
const DOCUMENTAR = `${SKILLS}/documentar/SKILL.md`;

test('a skill documentar tem passos na ordem', () => {
  const skill = ler(DOCUMENTAR);
  assert.match(skill, /^---\nname: documentar\ndescription: \S[^\n]+\n---\n/);
  let depois = -1;
  for (const marco of ['Leitor', 'Lugar', 'Escrita', 'Revisão', 'Pronto']) {
    const onde = skill.indexOf(marco, depois + 1);
    assert.ok(onde > depois, `${marco} fora da ordem ou ausente`);
    depois = onde;
  }
  assert.ok(skill.includes('`escrita`'));
  assert.ok(skill.includes('`writing-for-agents`'));
});

// metodo-principios.test.mjs confere as citações das coleções de terceiros e pula a do harness; este cobre a lacuna.
test('toda skill citada por uma skill do harness é conhecida', () => {
  const { colecoes } = lerColecoes(path.join(RAIZ, 'nucleo', 'extensoes', 'metodo', 'colecoes.json'));
  const ok = new Set([...skillsConhecidas(colecoes), ...skillsNoLugar(ler('nucleo/extensoes/metodo/modelos/agents-metodo.md'))]);
  const foraDaLista = [];
  for (const pasta of fs.readdirSync(path.join(RAIZ, ...SKILLS.split('/')))) {
    const dir = path.join(RAIZ, ...SKILLS.split('/'), pasta);
    const arquivos = fs.readdirSync(dir, { recursive: true }).filter(a => a.endsWith('.md'));
    for (const arquivo of arquivos) {
      for (const s of skillsCitadas(fs.readFileSync(path.join(dir, arquivo), 'utf8'))) {
        if (!ok.has(s)) foraDaLista.push(`${s} em ${pasta}/${arquivo}`);
      }
    }
  }
  assert.deepEqual(foraDaLista, []);
});

test('a documentar aponta para a escrita em vez de repetir as regras', () => {
  const skill = ler(DOCUMENTAR);
  assert.doesNotMatch(skill, /20 palavras/);
  assert.doesNotMatch(skill, /verbo de operação/);
  assert.match(skill, /`escrita`/);
});

test('a revisão da documentar é proporcional', () => {
  const skill = ler(DOCUMENTAR);
  assert.match(skill, /subagente/);
  assert.match(skill, /maior que um parágrafo/);
  assert.match(skill, /ajuste pequeno/);
  assert.match(skill, /[Ss]em ticket nem PR[^.]*mensagem do commit/s);
});

test('os textos novos não põem objeto como sujeito de verbo de ação humana', () => {
  const textos = [ARQUITETURA, DOCUMENTAR, `${ESCRITA}/SKILL.md`, REGRAS, METODO, 'nucleo/extensoes/metodo/modelos/agents-metodo.md'];
  for (const arquivo of textos) {
    let linhas = linhasDeProsa(ler(arquivo));
    if (arquivo === REGRAS) linhas = linhas.filter(l => !/Evitar|\bnão\b/i.test(l));
    for (const linha of linhas) assert.doesNotMatch(linha, OBJETO_COMO_SUJEITO, `${arquivo}: ${linha}`);
  }
});

test('as remissões à escrita existem', () => {
  const skills = 'nucleo/extensoes/metodo/skills/';
  assert.match(ler(`${skills}wiki-ingerir/SKILL.md`), /`escrita`/);
  assert.match(ler(`${skills}reuniao-ingerir/SKILL.md`), /`escrita`/);
  const formato = ler('nucleo/extensoes/wiki/formato.md');
  assert.doesNotMatch(formato, /no estilo dos documentos do projeto/);
  assert.match(formato, /`escrita`/);
  const conferir = ler(`${skills}wiki-conferir/SKILL.md`);
  assert.match(conferir, /`escrita`/);
  assert.match(conferir, /sem (valor de |tratar como )?falha|não (é|conta como) falha/);
  const trecho = ler('nucleo/extensoes/metodo/modelos/agents-metodo.md');
  assert.match(trecho, /spec, plano, relatório, ADR, glossário e ticket/);
  assert.match(trecho, /`escrita`/);
  const raiz = ler('AGENTS.md').split('\n').find(l => l.includes('**Textos.**'));
  assert.ok(raiz.includes('nucleo/extensoes/metodo/skills/escrita/referencia/regras.md'));
});

// ---------------------------------------------------------------- pontos de entrada no metodo.md (spec 5.4 e 10.4)
const METODO = 'nucleo/extensoes/metodo/modelos/metodo.md';
// A subseção de um título: do título até o próximo título de qualquer nível.
function secaoDoMetodo(titulo) {
  const linhas = ler(METODO).split('\n');
  const i = linhas.indexOf(titulo);
  assert.ok(i >= 0, `falta a seção ${titulo}`);
  const fim = linhas.findIndex((l, j) => j > i && l.startsWith('#'));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n');
}

test('o metodo.md sugere criar a arquitetura na triagem', () => {
  const s = secaoDoMetodo('## Triagem antes da trilha');
  assert.match(s, /docs\/arquitetura\/README\.md/);
  assert.match(s, /`arquitetura`/);
  assert.match(s, /ticket/);
});

test('na Spec e plano, o plano traz a tarefa de arquitetura', () => {
  const s = secaoDoMetodo('### Spec e plano');
  assert.match(s, /docs\/arquitetura\//);
  assert.doesNotMatch(s, /spec diz por que/);
  assert.match(s, /[Dd]ispense a tarefa só quando[^.]*spec/);
});

test('a documentação anda junto com o código em todas as trilhas', () => {
  const s = secaoDoMetodo('## Ajustes do harness às skills');
  assert.match(s, /junto com o código/);
  assert.match(s, /`documentar`/);
});

test('textos sob skills de terceiros seguem a escrita', () => {
  const s = secaoDoMetodo('## Ajustes do harness às skills');
  assert.match(s, /spec, plano, relatório, ADR, glossário e ticket/);
  assert.match(s, /`escrita`/);
});

test('a tabela tem as linhas de arquitetura e documentação', () => {
  const linhas = ler(METODO).split('\n');
  const colunas = l => l.split('|').slice(1, -1).map(c => c.trim());
  const arq = linhas.find(l => l.startsWith('| Arquitetura do sistema |'));
  assert.ok(arq, 'falta a linha Arquitetura do sistema');
  assert.ok(arq.includes('`arquitetura`'));
  const doc = linhas.find(l => l.startsWith('| Documentação |'));
  assert.ok(doc, 'falta a linha Documentação');
  assert.ok(doc.includes('`documentar`') && doc.includes('`writing-for-agents`'));
  for (const l of [arq, doc]) {
    assert.equal(colunas(l).length, 4, l);
    assert.ok(colunas(l).every(c => c.length > 0), l);
  }
});
