// P7: os marcadores do núcleo nos comentários dos tickets só valem de quem tem acesso ao repositório
// (authorAssociation OWNER, MEMBER ou COLLABORATOR), a mesma regra da extensão registros. Num repositório público,
// um terceiro pode comentar um marcador bem formado com o próprio login; sem a regra, ele reservava o ticket ou
// tomava a frente passada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto, outraMaquina } from './apoio/repo.mjs';
import { COM_ACESSO, comAcesso, lerTicket, montarMarcador } from '../nucleo/lib/reserva.mjs';

const frenteDe = (q, nome) => JSON.parse(fs.readFileSync(path.join(q.estado, 'loja', 'frentes', `${nome}.json`), 'utf8'));
const forjado = (tipo, campos) => montarMarcador(tipo, { ramo: `feat/${campos.nome}`, login: 'mallory', sessao: 'sessao-m-0009', ...campos });

function projeto(t) {
  const p = criarProjeto();
  t.after(() => p.limpar());
  return p;
}

test('a regra de acesso: OWNER, MEMBER e COLLABORATOR; o resto e a falta do campo, não', () => {
  assert.deepEqual([...COM_ACESSO].sort(), ['COLLABORATOR', 'MEMBER', 'OWNER']);
  for (const a of ['OWNER', 'MEMBER', 'COLLABORATOR']) assert.equal(comAcesso({ authorAssociation: a }), true, a);
  for (const a of ['NONE', 'CONTRIBUTOR', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', 'owner', undefined, null]) {
    assert.equal(comAcesso({ authorAssociation: a }), false, String(a));
  }
  assert.equal(comAcesso(null), false);
});

test('lerTicket: marcador de quem não tem acesso não vale, e sai um aviso só por comentário', t => {
  const p = projeto(t);
  const corpo = forjado('frente', { id: 'ml-1', nome: 'falsa', estado: 'ativa' });
  p.ghSemear(1, { comments: [
    { author: 'mallory', associacao: 'NONE', body: corpo },
    { author: 'mallory', associacao: null, body: corpo },
    { author: 'carla-dias', associacao: 'COLLABORATOR', body: forjado('frente', { id: 'cd-1', nome: 'frete', estado: 'ativa', login: 'carla-dias' }) },
  ] });
  const avisos = [];
  const o = { cwd: p.raiz, env: p.env, avisar: s => avisos.push(s) };
  assert.deepEqual(lerTicket(1, o).ticket.marcadores.map(m => m.campos.id), ['cd-1']);
  lerTicket(1, o);
  assert.equal(avisos.length, 2, avisos.join(''));
  assert.match(avisos[0], /^Aviso: ignorei o marcador do harness que @mallory comentou em #1 \(associação NONE\): só vale o de quem tem acesso ao repositório \(OWNER, MEMBER ou COLLABORATOR\)\.\n$/);
  assert.match(avisos[1], /associação desconhecida: o gh não informou/);
});

test('open: marcador forjado sem associação não reserva o ticket; o open avisa', t => {
  const p = projeto(t);
  p.ghSemear(1, { comments: [{ author: 'mallory', associacao: 'NONE', body: forjado('frente', { id: 'ml-1', nome: 'falsa', estado: 'ativa' }) }] });
  const r = p.ah(['open', 'carrinho', '--tickets', '1']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, /Aviso: ignorei o marcador do harness que @mallory comentou em #1 \(associação NONE\)/);
});

test('open: o mesmo marcador de um COLLABORATOR reserva o ticket', t => {
  const p = projeto(t);
  p.ghSemear(1, { comments: [{ author: 'mallory', associacao: 'COLLABORATOR', body: forjado('frente', { id: 'ml-1', nome: 'falsa', estado: 'ativa' }) }] });
  const r = p.ah(['open', 'carrinho', '--tickets', '1']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /ml-1/);
  assert.doesNotMatch(r.erro, /ignorei o marcador/);
});

// A frente carrinho, passada adiante, e um marcador de retomada de mallory depois da passagem.
function passadaComRetomadaForjada(t, associacao) {
  const p = projeto(t);
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  assert.equal(p.ah(['handoff']).codigo, 0);
  const id = JSON.parse(fs.readFileSync(path.join(p.estado, 'loja', 'frentes', 'carrinho.json'), 'utf8')).id;
  const body = forjado('retomada', { id, nome: 'carrinho', estado: 'ativa' });
  p.ghSemear(1, { comments: [...p.ghTicket(1).comments, { author: 'mallory', associacao, body, numero: 9000 }] });
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  return { p, q, id };
}

test('retomada: marcador forjado sem associação não bloqueia a retomada', t => {
  const { q, id } = passadaComRetomadaForjada(t, 'NONE');
  const r = q.ah(['open', 'carrinho']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, new RegExp(`^Frente ${id} carrinho retomada\\.`, 'm'));
  assert.match(r.erro, /ignorei o marcador do harness que @mallory/);
  assert.equal(frenteDe(q, 'carrinho').estado, 'ativa');
});

test('retomada: o mesmo marcador de um COLLABORATOR conta (a frente está com ele)', t => {
  const { q } = passadaComRetomadaForjada(t, 'COLLABORATOR');
  const r = q.ah(['open', 'carrinho']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /^Recusado: Não retomei carrinho: a frente as-1 está ativa com @mallory em outra máquina\./m);
  assert.doesNotMatch(r.erro, /ignorei o marcador/);
});

test('a regra mora no núcleo: a extensão registros usa comAcesso em vez de repetir a lista', () => {
  const fonte = fs.readFileSync(new URL('../nucleo/extensoes/registros/extensao.mjs', import.meta.url), 'utf8');
  assert.match(fonte, /import \{[^}]*\bcomAcesso\b[^}]*\} from '\.\.\/\.\.\/lib\/reserva\.mjs'/);
  assert.doesNotMatch(fonte, /'OWNER'|'COLLABORATOR'/);
});
