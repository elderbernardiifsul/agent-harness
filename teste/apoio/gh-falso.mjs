// gh de mentira para os testes: grava cada chamada e responde conforme um arquivo JSON.
// Com GH_FALSO_TICKETS, guarda os tickets nesse arquivo ({"<n>": {state, assignees, labels, comments, apagado?}})
// e responde a issue view/comment/edit/list e label list/create como o gh faria. Responde também à API REST de issues
// e de dependências (`gh api repos/<dono>/<repo>/issues[/<n>[/dependencies/blocked_by|blocking]]`).
// O corpo de `issue comment` e `pr create` vem de --body, de --body-file <arquivo> ou de --body-file - (entrada padrão);
// --jq só atende o filtro de um campo (.campo). Com GH_FALSO_PRS, responde a `pr list --head <ramo> --base <base> --state <estado> --limit <n> --json <campos>` com os PRs desse arquivo
// ([{number, headRefName, headRefOid, baseRefName, state, mergeCommit}]); sem ele, a lista vem vazia.
import { appendFileSync, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';

const argv = process.argv.slice(2);
// Valor de uma opção, nas duas formas do gh: `--nome valor` e `--nome=valor`. Com vários nomes (curto e longo), vale o
// primeiro achado.
const opcao = (...nomes) => {
  for (const nome of nomes) {
    const i = argv.indexOf(nome);
    if (i >= 0) return argv[i + 1];
    const junto = argv.find(a => a.startsWith(`${nome}=`));
    if (junto !== undefined) return junto.slice(nome.length + 1);
  }
  return undefined;
};
// A entrada padrão só é lida quando a chamada a pede (`--body-file -`, `-F -`, `--input -`). Ler sempre travava o gh
// falso quando a entrada ficava aberta, como no terminal de um agente (ensaio da #2).
let entrada = '';
if (opcao('--body-file', '-F', '--input') === '-') {
  try { entrada = readFileSync(0, 'utf8'); } catch { entrada = ''; }
}
// GH_FALSO_ESPIA: arquivo cujo conteúdo vai junto no registro da chamada (para ver o estado no meio de um comando).
let espia;
if (process.env.GH_FALSO_ESPIA) {
  try { espia = readFileSync(process.env.GH_FALSO_ESPIA, 'utf8'); } catch { espia = null; }
}
if (process.env.GH_FALSO_LOG) appendFileSync(process.env.GH_FALSO_LOG, `${JSON.stringify({ argv, entrada, ...(espia !== undefined ? { espia } : {}) })}\n`);

// Com o filtro de --jq, a saída JSON vira o valor do campo (texto puro, como no gh); saída que não é JSON passa igual.
function filtrar(saida) {
  let valor;
  try { valor = JSON.parse(saida); } catch { return saida; }
  for (const campo of filtro.slice(1).split('.')) valor = valor?.[campo] ?? null;
  return `${typeof valor === 'string' ? valor : JSON.stringify(valor)}\n`;
}

function responder(codigo, saida, erro = '') {
  if (saida && codigo === 0 && filtro !== undefined) saida = filtrar(saida);
  if (saida) process.stdout.write(saida);
  if (erro) process.stderr.write(erro);
  process.exit(codigo);
}

if (process.env.GH_FALSO_FORA === '1') responder(1, '', 'sem rede\n');

// --jq (-q): só o filtro de um campo (`.campo` ou `.a.b`), o que o harness usa (`repo view`, `pr view`). Outro
// filtro é recusado na hora, em vez de sair o JSON inteiro como se tivesse sido filtrado.
const filtro = opcao('--jq', '-q');
if (filtro !== undefined && !/^(\.[A-Za-z_]\w*)+$/.test(filtro)) {
  responder(1, '', `O gh falso não atende --jq ${filtro.slice(0, 40)}: só o filtro de um campo, como .number ou .author.login.\nFaça: tire o --jq e filtre o JSON com node, como em gh issue view 7 --json comments | node -e "…"\n`);
}

// O corpo de issue comment e pr create: --body (-b), --body-file (-F) com arquivo, ou - para a entrada padrão.
function corpoDaChamada() {
  const arquivo = opcao('--body-file', '-F');
  if (arquivo === undefined) return opcao('--body', '-b') ?? '';
  if (arquivo === '-') return entrada;
  try { return readFileSync(arquivo, 'utf8'); } catch { return responder(1, '', `open ${arquivo}: no such file or directory\n`); }
}

let lista = [];
if (process.env.GH_FALSO_RESPOSTAS) {
  try {
    lista = JSON.parse(readFileSync(process.env.GH_FALSO_RESPOSTAS, 'utf8'));
  } catch {
    lista = [];
  }
}
// `contem` (opcional): a resposta só vale quando a entrada padrão da chamada tem esse texto.
const casa = lista.find(r => r.prefixo.every((p, i) => argv[i] === p) && (r.contem === undefined || entrada.includes(r.contem)));
if (casa) responder(casa.codigo ?? 0, casa.saida ?? '', casa.erro ?? '');

const login = process.env.GH_FALSO_LOGIN || 'ana-souza';
if (argv[0] === 'api' && argv[1] === 'user') responder(0, `${JSON.stringify({ login })}\n`);
if (argv[0] === 'repo' && argv[1] === 'view') responder(0, 'exemplo/loja\n');

// `pr create`: com GH_FALSO_PRS, o PR entra no arquivo (aberto), e o `pr list` passa a vê-lo.
if (argv[0] === 'pr' && argv[1] === 'create') {
  const body = corpoDaChamada();
  let prs = [];
  try { prs = process.env.GH_FALSO_PRS ? JSON.parse(readFileSync(process.env.GH_FALSO_PRS, 'utf8')) : []; } catch { prs = []; }
  const number = Math.max(100, ...prs.map(x => Number(x.number) || 0)) + 1;
  prs.push({ number, headRefName: opcao('--head', '-H') ?? null, baseRefName: opcao('--base', '-B') ?? null, state: 'OPEN', title: opcao('--title', '-t') ?? '', body });
  if (process.env.GH_FALSO_PRS) writeFileSync(process.env.GH_FALSO_PRS, JSON.stringify(prs, null, 2));
  responder(0, `https://github.com/exemplo/loja/pull/${number}\n`);
}

if (argv[0] === 'pr' && argv[1] === 'list') {
  const valor = nome => { const i = argv.indexOf(nome); return i >= 0 ? argv[i + 1] : undefined; };
  let prs = [];
  try { prs = process.env.GH_FALSO_PRS ? JSON.parse(readFileSync(process.env.GH_FALSO_PRS, 'utf8')) : []; } catch { prs = []; }
  const estado = (valor('--state') ?? 'open').toUpperCase();
  const campos = (valor('--json') ?? 'number').split(',');
  const achados = prs
    .filter(p => valor('--head') === undefined || p.headRefName === valor('--head'))
    .filter(p => valor('--base') === undefined || p.baseRefName === valor('--base'))
    .filter(p => estado === 'ALL' || p.state === estado)
    .slice(0, Number(valor('--limit') ?? 30))
    .map(p => Object.fromEntries(campos.map(c => [c, p[c] ?? null])));
  responder(0, `${JSON.stringify(achados)}\n`);
}

const arqTickets = process.env.GH_FALSO_TICKETS;
if (!arqTickets) responder(0, '');

// --- Tickets com estado ---
function lerTickets() {
  try {
    return JSON.parse(readFileSync(arqTickets, 'utf8'));
  } catch {
    return {};
  }
}
function gravarTickets(t) {
  const temp = `${arqTickets}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(t, null, 2));
  renameSync(temp, arqTickets);
}
// Rótulos criados por `label create` ficam em `_rotulos`; um rótulo já posto num ticket também existe.
const CHAVE_ROTULOS = '_rotulos';
const numeros = t => Object.keys(t).filter(k => /^\d+$/.test(k));
const rotuloExiste = (t, l) => (t[CHAVE_ROTULOS] ?? []).includes(l) || numeros(t).some(n => (t[n].labels ?? []).includes(l));
const CAMPOS = ['number', 'state', 'title', 'body', 'assignees', 'labels', 'comments'];
function camposPedidos(padrao) {
  const campos = (opcao('--json') ?? padrao).split(',');
  const errado = campos.find(c => !CAMPOS.includes(c));
  if (errado) responder(1, '', `Unknown JSON field: "${errado}"\nAvailable fields:\n${CAMPOS.map(c => `  ${c}`).join('\n')}\n`);
  return campos;
}
// GH_FALSO_PAUSA=<arquivo>: o `issue view` cria <arquivo>.chegou e espera <arquivo>.solta (até 10 s).
function pausar() {
  const base = process.env.GH_FALSO_PAUSA;
  if (!base) return;
  writeFileSync(`${base}.chegou`, '');
  const ate = Date.now() + 10000;
  const espera = new Int32Array(new SharedArrayBuffer(4));
  while (!existsSync(`${base}.solta`) && Date.now() < ate) Atomics.wait(espera, 0, 0, 50);
}
const vazio = () => ({ state: 'OPEN', assignees: [], labels: [], comments: [] });
const ticketDe = (t, n) => ({ ...vazio(), ...(t[n] ?? {}) });
const opcoes = nome => argv.flatMap((a, i) => (a === nome && argv[i + 1] !== undefined ? [argv[i + 1]] : []));
const quem = x => (x === '@me' ? login : x);
const NAO_ACHEI = 'GraphQL: Could not resolve to an issue or pull request with the number of %n. (repository.issue)\n';

// Formato do gh: responsáveis por login, rótulos por nome, comentários com autor.
function noFormatoDoGh(n, tk, campos) {
  const tudo = {
    number: Number(n),
    state: tk.state,
    title: tk.title ?? '',
    body: tk.body ?? '',
    assignees: tk.assignees.map(l => ({ login: l })),
    labels: tk.labels.map(l => ({ name: l })),
    // url com issuecomment-<n>: n cresce no repositório inteiro (os semeados sem número ficam antes, pela posição).
    // authorAssociation: a do comentário semeado (`associacao`), OWNER por padrão; `associacao: null` tira o campo
    // desse comentário, e GH_FALSO_SEM_ASSOCIACAO=1 o tira de todos (como um gh antigo).
    comments: tk.comments.map((c, i) => ({
      author: { login: c.author },
      ...(c.associacao === null || process.env.GH_FALSO_SEM_ASSOCIACAO === '1' ? {} : { authorAssociation: c.associacao ?? 'OWNER' }),
      body: c.body,
      url: `https://github.com/exemplo/loja/issues/${n}#issuecomment-${c.numero ?? i + 1}`,
    })),
  };
  return Object.fromEntries(campos.map(c => [c, tudo[c] ?? null]));
}

// `label list --json name`: os rótulos que existem (criados ou postos em algum ticket).
if (argv[0] === 'label' && argv[1] === 'list') {
  const t = lerTickets();
  const nomes = [...new Set([...(t[CHAVE_ROTULOS] ?? []), ...numeros(t).flatMap(n => t[n].labels ?? [])])];
  responder(0, `${JSON.stringify(nomes.map(name => ({ name })))}\n`);
}

if (argv[0] === 'label' && argv[1] === 'create') {
  const t = lerTickets();
  const rotulos = t[CHAVE_ROTULOS] ?? [];
  if (argv[2] && !rotulos.includes(argv[2])) {
    t[CHAVE_ROTULOS] = [...rotulos, argv[2]];
    gravarTickets(t);
  }
  responder(0, '');
}

// --- API REST de issues e de dependências ---
// Contrato: docs.github.com/en/rest/issues/issue-dependencies e .../issues/issues (conferido em 13/11/2026).
// Cada ticket pode ter `title`, `body`, `pullRequest: true` e `blockedBy`: lista de números deste repositório ou de
// {number, repo, state, title} de outro. `blocking` é o inverso, entre os tickets deste repositório.
// GH_FALSO_SEM_DEPENDENCIAS=1: os endpoints de dependência respondem 404, como numa instância sem o recurso.
if (argv[0] === 'api' && argv[1] && !argv[1].startsWith('-')) {
  const url = new URL(argv[1].replace(/^\//, ''), 'https://api.falso/');
  const m = url.pathname.match(/^\/repos\/([^/]+\/[^/]+)\/issues(?:\/(\d+)(?:\/dependencies\/(blocked_by|blocking))?)?$/);
  if (m) {
    const [, repo, numero, relacao] = m;
    const naoAchado = () => responder(1, `${JSON.stringify({ message: 'Not Found', status: '404' })}\n`, 'gh: Not Found (HTTP 404)\n');
    const t = lerTickets();
    const existe = n => t[n] && !t[n].apagado;
    const refsDe = n => (ticketDe(t, n).blockedBy ?? []);
    const bloqueia = n => numeros(t).filter(k => existe(k) && refsDe(k).some(r => typeof r === 'number' && String(r) === String(n)));
    const doRepo = r => `https://api.github.com/repos/${r}`;
    const issue = n => {
      const tk = ticketDe(t, n);
      const abertos = refsDe(n).filter(r => (typeof r === 'number' ? ticketDe(t, String(r)).state === 'OPEN' : r.state !== 'closed'));
      return {
        number: Number(n), title: tk.title ?? '', state: tk.state.toLowerCase(), body: tk.body ?? null,
        repository_url: doRepo(repo), html_url: `https://github.com/${repo}/issues/${n}`,
        ...(tk.pullRequest ? { pull_request: { url: `${doRepo(repo)}/pulls/${n}` } } : {}),
        issue_dependencies_summary: { blocked_by: abertos.length, total_blocked_by: refsDe(n).length, blocking: bloqueia(n).filter(k => ticketDe(t, k).state === 'OPEN').length, total_blocking: bloqueia(n).length },
      };
    };
    const pagina = lista => {
      const por = Math.min(100, Number(url.searchParams.get('per_page') ?? 30));
      const pg = Number(url.searchParams.get('page') ?? 1);
      responder(0, `${JSON.stringify(lista.slice((pg - 1) * por, pg * por))}\n`);
    };
    if (!numero) {
      const estado = (url.searchParams.get('state') ?? 'open').toUpperCase();
      pagina(numeros(t).filter(n => existe(n) && (estado === 'ALL' || ticketDe(t, n).state === estado)).sort((a, b) => Number(b) - Number(a)).map(issue));
    }
    if (!existe(numero)) naoAchado();
    if (!relacao) responder(0, `${JSON.stringify(issue(numero))}\n`);
    if (process.env.GH_FALSO_SEM_DEPENDENCIAS === '1') naoAchado();
    if (relacao === 'blocking') pagina(bloqueia(numero).map(issue));
    pagina(refsDe(numero).map(r => (typeof r === 'number'
      ? (existe(String(r)) ? issue(String(r)) : { number: r, title: '', state: 'open', repository_url: doRepo(repo), html_url: `https://github.com/${repo}/issues/${r}` })
      : { number: r.number, title: r.title ?? '', state: r.state ?? 'open', repository_url: doRepo(r.repo), html_url: `https://github.com/${r.repo}/issues/${r.number}` })));
  }
}

if (argv[0] === 'issue' && argv[1] === 'list') {
  const t = lerTickets();
  const rotulos = opcoes('--label');
  // `--search`: só a busca `comments:>0` (tickets com comentário), a que o doctor usa; outra busca não filtra.
  const comComentario = /(^|\s)comments:>0(\s|$)/.test(opcao('--search') ?? '');
  const estado = (opcao('--state') ?? 'open').toUpperCase();
  const limite = Number(opcao('--limit') ?? 30);
  const campos = camposPedidos('number');
  const achados = numeros(t).filter(n => !t[n].apagado).map(n => [n, ticketDe(t, n)])
    .filter(([, tk]) => estado === 'ALL' || tk.state === estado)
    .filter(([, tk]) => rotulos.every(r => tk.labels.includes(r)))
    .filter(([, tk]) => !comComentario || tk.comments.length > 0)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .slice(0, limite)
    .map(([n, tk]) => noFormatoDoGh(n, tk, campos));
  responder(0, `${JSON.stringify(achados)}\n`);
}

if (argv[0] === 'issue' && ['view', 'comment', 'edit'].includes(argv[1])) {
  const n = String(argv[2] ?? '').replace(/^#/, '');
  if (!/^\d+$/.test(n)) responder(1, '', `argumento inválido: ${argv[2]}\n`);
  // GH_FALSO_PAUSA_COMENTARIO=<arquivo>: o `issue comment` cujo corpo tem GH_FALSO_PAUSA_TEXTO (padrão `ah:passagem`)
  // grava o próprio pid em <arquivo>.chegou e espera <arquivo>.solta (até 20 s) antes de ler e gravar os tickets.
  const pausaDoComentario = process.env.GH_FALSO_PAUSA_COMENTARIO;
  if (argv[1] === 'comment' && pausaDoComentario && entrada.includes(process.env.GH_FALSO_PAUSA_TEXTO || 'ah:passagem')) {
    writeFileSync(`${pausaDoComentario}.chegou`, String(process.pid));
    const ate = Date.now() + 20000;
    const espera = new Int32Array(new SharedArrayBuffer(4));
    while (!existsSync(`${pausaDoComentario}.solta`) && Date.now() < ate) Atomics.wait(espera, 0, 0, 50);
  }
  const t = lerTickets();
  if (t[n]?.apagado) responder(1, '', NAO_ACHEI.replace('%n', n));
  const tk = ticketDe(t, n);

  if (argv[1] === 'view') {
    pausar();
    const campos = camposPedidos('number,state');
    responder(0, `${JSON.stringify(noFormatoDoGh(n, tk, campos))}\n`);
  }

  if (argv[1] === 'comment') {
    const corpo = corpoDaChamada();
    // Corrida: outra abertura comenta (e se põe de responsável) no meio desta. GH_FALSO_CORRIDA é um objeto ou
    // uma lista de {ticket, autor, body, antesDe?, depoisDe?}: sem os dois, entra antes do primeiro comentário
    // deste login no `ticket`; com `antesDe`/`depoisDe` (número de ticket), antes/depois do comentário deste
    // login naquele ticket. Cada uma acontece uma vez (`_corridas`).
    let corridas = [];
    try { corridas = process.env.GH_FALSO_CORRIDA ? [JSON.parse(process.env.GH_FALSO_CORRIDA)].flat() : []; } catch { corridas = []; }
    const feitas = new Set(t._corridas ?? []);
    t[n] = tk;
    const proximo = () => (t._seq = (t._seq ?? 1000) + 1);
    const aplicar = momento => corridas.forEach((c, i) => {
      if (feitas.has(i)) return;
      const gatilho = momento === 'antes' ? (c.antesDe ?? (c.depoisDe === undefined ? c.ticket : undefined)) : c.depoisDe;
      if (gatilho === undefined || String(gatilho) !== n) return;
      const alvo = String(c.ticket);
      const ta = alvo === n ? tk : ticketDe(t, alvo);
      ta.comments.push({ author: c.autor, body: c.body, numero: proximo() });
      if (!ta.assignees.includes(c.autor)) ta.assignees.push(c.autor);
      t[alvo] = ta;
      feitas.add(i);
    });
    aplicar('antes');
    tk.comments.push({ author: login, body: corpo, numero: proximo() });
    const meu = tk.comments.at(-1).numero;
    aplicar('depois');
    t._corridas = [...feitas];
    gravarTickets(t);
    responder(0, `https://github.com/exemplo/loja/issues/${n}#issuecomment-${meu}\n`);
  }

  // edit
  for (const a of opcoes('--add-assignee').flatMap(s => s.split(','))) if (!tk.assignees.includes(quem(a))) tk.assignees.push(quem(a));
  for (const a of opcoes('--remove-assignee').flatMap(s => s.split(','))) tk.assignees = tk.assignees.filter(x => x !== quem(a));
  const novos = opcoes('--add-label').flatMap(s => s.split(','));
  const semRotulo = novos.find(l => !rotuloExiste(t, l));
  if (semRotulo) responder(1, '', `failed to update https://github.com/exemplo/loja/issues/${n}: '${semRotulo}' not found\n`);
  for (const l of novos) if (!tk.labels.includes(l)) tk.labels.push(l);
  for (const l of opcoes('--remove-label').flatMap(s => s.split(','))) tk.labels = tk.labels.filter(x => x !== l);
  t[n] = tk;
  gravarTickets(t);
  responder(0, `https://github.com/exemplo/loja/issues/${n}\n`);
}

responder(0, '');
