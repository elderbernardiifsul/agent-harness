import { spawnSync } from 'node:child_process';
import os from 'node:os';
import { arquivoDaMaquina } from './caminhos.mjs';
import { lerJson } from './estado.mjs';
import { TRABALHOS_DA_CI } from './ci.mjs';

const TEMPO_LIMITE_MS = 15000;

// Executa o gh; se env.AH_GH termina em .mjs, executa esse arquivo com o Node
// (é como os testes trocam o gh). Nunca lança; gh ausente ou que passa de `timeoutMs`
// (padrão de 15 s) devolve código 127; no prazo o processo é morto com SIGKILL, que não se ignora.
export function gh(args, { cwd, env = process.env, entrada, timeoutMs = TEMPO_LIMITE_MS } = {}) {
  const alvo = env.AH_GH;
  const [cmd, lista] = alvo && alvo.endsWith('.mjs') ? [process.execPath, [alvo, ...args]] : [alvo || 'gh', args];
  const r = spawnSync(cmd, lista, { cwd, env, encoding: 'utf8', input: entrada, timeout: timeoutMs, killSignal: 'SIGKILL' });
  if (r.error) return { codigo: 127, saida: '', erro: String(r.error.message ?? r.error) };
  return { codigo: r.status ?? 1, saida: r.stdout ?? '', erro: r.stderr ?? '' };
}

export function loginAtual(o = {}) {
  const r = gh(['api', 'user'], o);
  if (r.codigo !== 0) return null;
  try {
    return JSON.parse(r.saida).login ?? null;
  } catch {
    return null;
  }
}

export function repoAtual(o = {}) {
  const r = gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'], o);
  const nome = r.saida.trim();
  return r.codigo === 0 && /^[^/\s]+\/[^/\s]+$/.test(nome) ? nome : null;
}

// O corpo vai pela entrada padrão, nunca por argumento. Devolve o url do comentário que o gh imprime (com o
// `issuecomment-<n>`), `true` se deu certo sem url, ou `false`.
export function comentar(ticket, corpo, o = {}) {
  const r = gh(['issue', 'comment', String(ticket), '--body-file', '-'], { ...o, entrada: corpo });
  if (r.codigo !== 0) return false;
  return r.saida.split('\n').map(l => l.trim()).find(l => /^https?:\/\//.test(l)) ?? true;
}

// gh issue edit <ticket> ...args (ex.: ['--add-assignee', '@me', '--add-label', 'em-andamento']).
export function editarTicket(ticket, args, o = {}) {
  return gh(['issue', 'edit', String(ticket), ...args], o).codigo === 0;
}

// Cria (ou atualiza, com --force) o rótulo de reserva.
export function criarRotulo(rotulo, o = {}) {
  return gh(['label', 'create', rotulo, '--color', 'FBCA04', '--description', 'reservado por uma frente do agent-harness', '--force'], o).codigo === 0;
}

// A proteção que o harness cria. `exigidas`: as verificações de CI que o PR precisa passar (nenhuma: null).
// `strict: false`: o PR não precisa ser atualizado a cada merge no ramo de destino.
const corpoDaProtecao = exigidas => ({
  required_status_checks: exigidas.length ? { strict: false, contexts: exigidas } : null,
  enforce_admins: true,
  required_pull_request_reviews: { required_approving_review_count: 0 },
  restrictions: null,
});

// As verificações exigidas na resposta do GitHub: `contexts` (em descontinuação) e `checks` dizem o mesmo.
const exigidasEm = p => [...new Set([
  ...(p.required_status_checks?.contexts ?? []), ...(p.required_status_checks?.checks ?? []).map(c => c.context),
])];

// A proteção `p` (resposta do GET) é a que o harness cria? Só essa pode ser regravada: o PUT troca todas as regras. Na
// dúvida, não é: regra desconhecida ligada, aprovação pedida ou verificação que não é do ah-ci.yml são do projeto.
function eDoHarness(p) {
  const { required_status_checks: ci, required_pull_request_reviews: pr, enforce_admins: admins, ...outras } = p;
  const { required_approving_review_count: aprovacoes, ...outrasDoPr } = pr ?? {};
  const eEndereco = v => typeof v === 'string';
  return admins?.enabled === true && aprovacoes === 0
    && Object.values(outrasDoPr).every(v => v === false || eEndereco(v))
    && Object.values(outras).every(v => v === null || v.enabled === false || eEndereco(v))
    && ci?.strict !== true && exigidasEm(p).every(nome => Object.hasOwn(TRABALHOS_DA_CI, nome));
}

const caminhoDaProtecao = (repo, ramo) => `repos/${repo}/branches/${ramo.split('/').map(encodeURIComponent).join('/')}/protection`;

// Motivo curto de uma falha do gh: a `message` do JSON da API, se houver; senão a primeira linha do erro.
function motivoDe(r) {
  for (const texto of [r.saida, r.erro]) {
    try {
      const m = JSON.parse(texto)?.message;
      if (typeof m === 'string' && m.trim()) return m.trim().split('\n')[0].slice(0, 200);
    } catch { /* não é JSON */ }
  }
  return ((r.erro || r.saida).trim().split('\n')[0] ?? '').slice(0, 200) || `o gh saiu com código ${r.codigo}`;
}

// Os PRs integrados (merged) do ramo `ramo` no ramo de base `base`: {prs: [{number, headRefOid, mergedAt,
// mergeCommit}]} ou {falha: motivo}. Resposta fora do esperado (sem lista, número que não é inteiro, topo que não é um
// sha, data de integração que não é ISO) é falha.
// `o.repo` (opcional) é o dono/nome; sem ele vale o repositório atual. Só leitura; nunca lança.
const SHA = /^[0-9a-f]{40}$/;
const dataIso = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(d) && !Number.isNaN(Date.parse(d));
export function prsIntegrados(ramo, base, o = {}) {
  const repo = o.repo ?? repoAtual(o);
  if (!repo) return { falha: 'não consegui descobrir o repositório do GitHub' };
  const r = gh(['pr', 'list', '--repo', repo, '--head', ramo, '--base', base, '--state', 'merged', '--limit', '200',
    '--json', 'number,headRefOid,baseRefName,mergedAt,mergeCommit'], o);
  if (r.codigo !== 0) return { falha: motivoDe(r) };
  let lista;
  try { lista = JSON.parse(r.saida); } catch { lista = null; }
  const valido = p => Number.isInteger(p?.number) && SHA.test(p.headRefOid ?? '') && dataIso(p.mergedAt);
  if (!Array.isArray(lista) || !lista.every(valido)) return { falha: 'o gh pr list devolveu uma resposta inesperada' };
  return { prs: lista.filter(p => p.baseRefName === base) };
}

// Protege o ramo no servidor: PR obrigatório (sem exigir aprovação), com as verificações de CI de `o.exigidas`, e
// valendo para administradores.
// ATENÇÃO: o PUT substitui as regras que já existirem; quem chama consulta antes.
// `o.repo` (opcional) é o dono/nome; sem ele vale o repositório atual. Nunca lança.
export function protegerRamo(ramo, o = {}) {
  const repo = o.repo ?? repoAtual(o);
  if (!repo) return { ok: false, motivo: 'não consegui descobrir o repositório do GitHub' };
  const r = gh(['api', '-X', 'PUT', caminhoDaProtecao(repo, ramo), '--input', '-'], { ...o, entrada: JSON.stringify(corpoDaProtecao(o.exigidas ?? [])) });
  return r.codigo === 0 ? { ok: true } : { ok: false, motivo: motivoDe(r) };
}

// {estado: 'protegido' | 'sem-protecao' | 'desconhecido', motivo?}. Só 404 "Branch not protected" é sem-protecao.
// Protegido traz também `exigidas` (as verificações de CI exigidas; null se a resposta não se lê) e `doHarness`.
export function consultarProtecao(ramo, o = {}) {
  const repo = o.repo ?? repoAtual(o);
  if (!repo) return { estado: 'desconhecido', motivo: 'não consegui descobrir o repositório do GitHub' };
  const r = gh(['api', caminhoDaProtecao(repo, ramo)], o);
  if (r.codigo === 0) {
    try {
      const p = JSON.parse(r.saida);
      if (!Array.isArray(p)) return { estado: 'protegido', exigidas: exigidasEm(p), doHarness: eDoHarness(p) };
    } catch { /* não é JSON, ou não tem a forma de uma proteção */ }
    return { estado: 'protegido', exigidas: null, doHarness: false };
  }
  if (/Branch not protected/i.test(`${r.erro}\n${r.saida}`)) return { estado: 'sem-protecao' };
  return { estado: 'desconhecido', motivo: motivoDe(r) };
}

// Login de quem age: o do gh; sem rede, o da máquina; por fim o de quem abriu a frente.
export function loginDeQuemAge(amb, frente) {
  const maquina = lerJson(arquivoDaMaquina(amb.env, process.platform, os.homedir()), null);
  return loginAtual({ cwd: amb.raiz, env: amb.env })
    ?? (typeof maquina?.login === 'string' ? maquina.login : null) ?? frente.abertaPor ?? 'local';
}
