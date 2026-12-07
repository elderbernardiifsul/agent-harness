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
const forjado = (tipo, campos) => montarMarcador(tipo, { ramo: `feature/${campos.nome}`, login: 'mallory', sessao: 'sessao-m-0009', ...campos });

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

// gh antigo: nenhum comentário traz o campo authorAssociation. Os marcadores continuam sem valer (a regra estrita),
// mas o aviso é um só, sobre o gh, com o que fazer; e o doctor confere o gh.
const AVISO_DO_GH = /^Aviso: o gh desta máquina não informa o authorAssociation dos comentários dos tickets, e por isso ignorei os marcadores do harness neles \(só vale o de quem tem acesso ao repositório\)\.\nFaça: atualize o gh \(gh --version; versão com authorAssociation em gh issue view --json comments\)\n$/;
const ITEM_DO_GH = 'gh traz o authorAssociation nos comentários';
const linhaDoItem = saida => saida.split('\n').find(l => l.includes(ITEM_DO_GH));

test('lerTicket: sem authorAssociation em nenhum comentário, um aviso só, sobre o gh, e nenhum marcador vale', t => {
  const p = projeto(t);
  const corpo = n => forjado('frente', { id: `cd-${n}`, nome: `frente${n}`, estado: 'ativa', login: 'carla-dias' });
  p.ghSemear(1, { comments: [{ author: 'carla-dias', associacao: null, body: corpo(1) }, { author: 'carla-dias', associacao: null, body: corpo(2) }] });
  p.ghSemear(2, { comments: [{ author: 'carla-dias', associacao: null, body: corpo(3) }] });
  const avisos = [];
  const o = { cwd: p.raiz, env: p.env, avisar: s => avisos.push(s) };
  for (const n of [1, 2, 1]) assert.deepEqual(lerTicket(n, o).ticket.marcadores, [], `#${n}`);
  assert.equal(avisos.length, 1, avisos.join(''));
  assert.match(avisos[0], AVISO_DO_GH);
});

test('open com um gh sem authorAssociation: o aviso do gh sai uma vez, sem um aviso por comentário', t => {
  const p = projeto(t);
  p.ghSemear(1, { comments: [{ author: 'carla-dias', body: 'Pode começar pelo carrinho.' }, { author: 'mallory', body: forjado('frente', { id: 'ml-1', nome: 'falsa', estado: 'ativa' }) }] });
  const r = p.ah(['open', 'carrinho', '--tickets', '1'], { env: { GH_FALSO_SEM_ASSOCIACAO: '1' } });
  assert.equal(r.erro.split('Aviso: o gh desta máquina não informa o authorAssociation').length, 2, r.erro);
  assert.match(r.erro, /Faça: atualize o gh \(gh --version; versão com authorAssociation em gh issue view --json comments\)\n/);
  assert.doesNotMatch(r.erro, /ignorei o marcador do harness que @/);
});

test('doctor: confere se o gh traz o authorAssociation nos comentários (gh issue view --json comments)', t => {
  const p = projeto(t);
  // Sem ticket com comentário: nada a conferir.
  assert.match(linhaDoItem(p.ah(['doctor']).saida), /^ok\s+gh traz o authorAssociation nos comentários \(sem ticket com comentário; não conferido\)$/);
  // Um ticket só, pela busca do GitHub (o mais recente com comentário), e não a lista com todos os comentários.
  p.ghSemear(3, { comments: [{ author: 'carla-dias', body: 'Pode começar.' }] });
  p.ghSemear(5, { comments: [] });
  fs.writeFileSync(p.env.GH_FALSO_LOG, '');
  assert.match(linhaDoItem(p.ah(['doctor']).saida), /^ok\s+gh traz o authorAssociation nos comentários$/);
  const chamadas = fs.readFileSync(p.env.GH_FALSO_LOG, 'utf8').trim().split('\n').map(l => JSON.parse(l).argv.join(' '));
  assert.ok(chamadas.includes('issue list --state all --search comments:>0 --limit 1 --json number'), JSON.stringify(chamadas));
  assert.ok(chamadas.includes('issue view 3 --json comments'), JSON.stringify(chamadas));
  assert.ok(!chamadas.some(a => a.startsWith('issue list') && a.includes('comments,') ), JSON.stringify(chamadas));
  // gh antigo: aviso com o que fazer; o código de saída não muda por isso.
  const antigo = p.ah(['doctor'], { env: { GH_FALSO_SEM_ASSOCIACAO: '1' } });
  assert.equal(linhaDoItem(antigo.saida), 'aviso   gh traz o authorAssociation nos comentários: o gh não informa o authorAssociation dos comentários (gh issue view --json comments), e o harness ignora todos os marcadores dos tickets; atualize o gh (gh --version; versão com authorAssociation em gh issue view --json comments)');
  // Sem gh (ou sem login), o item não aparece: o "gh presente e autenticado" já avisa.
  assert.equal(linhaDoItem(p.ah(['doctor'], { env: { GH_FALSO_FORA: '1' } }).saida), undefined);
  // O gh que não lista os tickets: aviso, sem derrubar o doctor.
  const fora = path.join(p.raiz, '..', 'respostas.json');
  fs.writeFileSync(fora, JSON.stringify([{ prefixo: ['issue', 'list'], codigo: 1, erro: 'HTTP 502\n' }]));
  assert.match(linhaDoItem(p.ah(['doctor'], { env: { GH_FALSO_RESPOSTAS: fora } }).saida), /^aviso\s+gh traz o authorAssociation nos comentários: não consegui ler os tickets para conferir \(HTTP 502\); confira o login do gh e o acesso ao repositório$/);
});

// gh antigo nos caminhos que concluiriam "marcador ausente": a reserva, a retomada nesta máquina e em outra, e o
// close de uma frente passada recusam dizendo que o motivo é o gh, com o Faça de FACA_GH_SEM_ASSOCIACAO.
const SEM_CAMPO = { env: { GH_FALSO_SEM_ASSOCIACAO: '1' } };
const FACA_DO_GH = 'Faça: atualize o gh (gh --version; versão com authorAssociation em gh issue view --json comments)';
const recusaDaRetomada = nome => new RegExp(`^Recusado: Não retomei ${nome}: o gh desta máquina não informa o authorAssociation dos comentários, e sem ele não consigo ler a passagem nos tickets.*\\n${FACA_DO_GH.replace(/[()]/g, '\\$&')} e rode ah open ${nome} de novo; não rode ah close por causa disso\\n`, 'm');

test('open --tickets com um gh sem authorAssociation: recusa a reserva, desfaz e diz que o motivo é o gh', t => {
  const p = projeto(t);
  const r = p.ah(['open', 'carrinho', '--tickets', '1'], SEM_CAMPO);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, /^Recusado: Não reservei os tickets: não consegui confirmar a reserva de #1: o gh desta máquina não informa o authorAssociation dos comentários, e sem ele o harness não reconhece nenhum marcador, nem o que acabou de comentar; desfiz o que tinha feito\n/m);
  assert.match(r.erro, /^Faça: atualize o gh \(gh --version; versão com authorAssociation em gh issue view --json comments\); enquanto isso, abra sem --tickets \(sem reserva\)$/m);
  assert.equal(fs.existsSync(path.join(p.estado, 'loja', 'frentes', 'carrinho.json')), false);
  assert.deepEqual(p.ghTicket(1).assignees ?? [], []);
});

// A frente carrinho com o ticket 1, passada adiante com um gh normal.
function passada(t) {
  const p = projeto(t);
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  assert.equal(p.ah(['handoff']).codigo, 0);
  return p;
}

test('retomada nesta máquina com um gh sem authorAssociation: recusa, e a frente continua passada', t => {
  const p = passada(t);
  const r = p.ah(['open', 'carrinho'], SEM_CAMPO);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, recusaDaRetomada('carrinho'));
  assert.equal(frenteDe(p, 'carrinho').estado, 'passada');
});

test('retomada em outra máquina com um gh sem authorAssociation: recusa, com ou sem --tickets', t => {
  const p = passada(t);
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  for (const extra of [[], ['--tickets', '1']]) {
    const r = q.ah(['open', 'carrinho', ...extra], SEM_CAMPO);
    assert.equal(r.codigo, 1, `${extra.join(' ')}: ${r.saida}${r.erro}`);
    assert.match(r.erro, recusaDaRetomada('carrinho'), extra.join(' '));
    assert.equal(fs.existsSync(path.join(q.estado, 'loja', 'frentes', 'carrinho.json')), false);
  }
});

test('close de uma frente passada com um gh sem authorAssociation: recusa sem apagar nada', t => {
  const p = passada(t);
  const r = p.ah(['close', 'carrinho'], SEM_CAMPO);
  assert.equal(r.codigo, 1, r.saida + r.erro);
  assert.match(r.erro, /^Recusado: Não fechei carrinho: o gh desta máquina não informa o authorAssociation dos comentários, e sem ele não consigo confirmar nos tickets que ninguém retomou carrinho\.\n/m);
  assert.match(r.erro, /^Faça: atualize o gh \(gh --version; versão com authorAssociation em gh issue view --json comments\) e rode ah close carrinho de novo; nada foi apagado$/m);
  assert.equal(frenteDe(p, 'carrinho').estado, 'passada');
});

test('doctor: sem o remoto, o item do authorAssociation não aparece (não há tickets a ler)', t => {
  const p = criarProjeto({ remoto: false });
  t.after(() => p.limpar());
  const r = p.ah(['doctor']);
  assert.match(r.saida, /^ok\s+gh presente e autenticado$/m);
  assert.equal(linhaDoItem(r.saida), undefined, r.saida);
});
