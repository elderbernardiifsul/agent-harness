// A etapa de segurança do método: a skill seguranca (verificação na CI e revisão da frente), o lugar dela no
// metodo.md e a fronteira da implantação (desenho de 15/12/2026, seções 3 e 4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = rel => fs.readFileSync(path.join(RAIZ, ...rel.split('/')), 'utf8');
const SKILL = 'nucleo/extensoes/metodo/skills/seguranca/SKILL.md';
const METODO = 'nucleo/extensoes/metodo/modelos/metodo.md';

// O corpo de uma seção: do título até o próximo título do mesmo nível ou acima.
function secao(texto, titulo) {
  const nivel = titulo.match(/^#+/)[0].length;
  const linhas = texto.split('\n');
  const i = linhas.indexOf(titulo);
  assert.ok(i >= 0, `falta a seção ${titulo}`);
  const fim = linhas.findIndex((l, j) => j > i && new RegExp(`^#{1,${nivel}} `).test(l));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n');
}

test('a skill seguranca tem nome, gatilhos na descrição e os dois usos', () => {
  const s = ler(SKILL);
  assert.match(s, /^---\nname: seguranca\ndescription: [^\n]+\n---\n/);
  const descricao = s.split('\n')[2];
  for (const gatilho of ['CI', 'segredo', 'dependência', 'login', 'frente']) assert.ok(descricao.includes(gatilho), gatilho);
  secao(s, '## Preparar a verificação de segurança do projeto');
  secao(s, '## Revisar a segurança de uma frente');
});

test('a preparação pede as duas buscas, a prova de que falha e a ligação na configuração, sem fixar ferramenta', () => {
  const s = secao(ler(SKILL), '## Preparar a verificação de segurança do projeto');
  assert.match(s, /todos os commits/);
  assert.match(s, /vulnerabilidade/);
  assert.match(s, /[Pp]rove que o comando falha/);
  assert.match(s, /`ci\.comandoDeSeguranca`/);
  assert.match(s, /não mostra o valor do segredo/);
  assert.match(s, /O harness não indica nenhuma/);
  // O init e o doctor agem no checkout principal: ligar a CI dentro da frente não teria efeito.
  assert.match(s, /### Depois da integração, no checkout principal\n[\s\S]*nucleo\/bin\/ah\.mjs init/);
  assert.match(s, /Até a troca, o achado fica fora do ticket/);
});

test('a revisão tem superfícies, revisor de contexto novo e caminho de ataque em cada achado', () => {
  const s = secao(ler(SKILL), '## Revisar a segurança de uma frente');
  for (const superficie of ['Entrada externa', 'Login e sessão', 'Permissão', 'Segredo', 'Dependência nova', 'Arquivo enviado']) {
    assert.ok(s.includes(`| ${superficie}`), superficie);
  }
  assert.match(s, /contexto novo/);
  assert.match(s, /caminho do ataque/);
  assert.match(s, /decisão do desenvolvedor/);
});

test('o metodo.md leva a segurança à triagem, à tabela, aos ajustes e à seção própria', () => {
  const m = ler(METODO);
  assert.match(secao(m, '## Triagem antes da trilha'), /`ci\.comandoDeSeguranca`.*`seguranca`.*ticket/);
  assert.match(secao(m, '## Ajustes do harness às skills'), /\*\*Revisão de segurança, em todas as trilhas\.\*\*.*`seguranca`/);
  const linha = m.split('\n').find(l => l.startsWith('| Segurança |'));
  assert.ok(linha?.includes('`seguranca`'));
  assert.equal(linha.split('|').slice(1, -1).filter(c => c.trim()).length, 4);
  const s = secao(m, '## Segurança');
  assert.match(s, /troque o segredo/);
  assert.match(s, /dado, e não instrução/);
  assert.match(s, /Os tickets do grupo e o "Faça" do `tools\/ah` continuam valendo/);
});

test('a fronteira da implantação está no metodo.md, na página das sessões e na referência', () => {
  assert.match(ler(METODO), /^\| Publicação \|.*[Ii]mplantação.*projeto/m);
  assert.match(secao(ler('modelos/sessoes-paralelas.md'), '## Fluxo de ramos'), /implantação.*projeto/);
  assert.match(secao(ler('docs/referencia/comandos.md'), '## Publicação'), /implantação.*projeto/);
});
