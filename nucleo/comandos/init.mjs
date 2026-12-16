import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErroDeUso, arquivoDaMaquina, dirEstado as caminhoDoEstado } from '../lib/caminhos.mjs';
import { PADROES, carregarConfig, validarConfig } from '../lib/config.mjs';
import { gravarJson, lerJson } from '../lib/estado.mjs';
import { siglaValida, siglaDeLogin } from '../lib/frente.mjs';
import { PRAZO_DA_CONSULTA_MS, existeRamo, git, gitDeRede, linhaDoErro, ramoAtual } from '../lib/git.mjs';
import { ARQUIVO_CI, MARCA_DA_CI, temComando, verificacoesExigiveis } from '../lib/ci.mjs';
import { consultarProtecao, loginAtual, protegerRamo, repoAtual } from '../lib/github.mjs';
import { INSTALACAO, ganchosMesclados } from '../lib/ganchos.mjs';
import { VERSAO } from '../versao.mjs';
import { baiaCalada, textoDaAbertura } from '../marca/baia.mjs';
import { arquivosDaCopia, commitDoClone, listarArquivosDoNucleo, listaDoManifesto, montarManifesto, sha256DoNucleo } from '../lib/copia.mjs';

export const descricao = 'instala o harness neste projeto, a partir do clone do agent-harness; pela cópia instalada, prepara só esta máquina';
export const uso = 'ah init [--projeto <nome>] [--sigla <sigla>] [--agentes claude-code,antigravity|nenhum] [--teste "<comando>"] [--sem-protecao] [--sobrescrever]';
export const requisitos = { config: false, sessao: false };

const RAIZ_DO_HARNESS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AGENTES_SUPORTADOS = Object.keys(INSTALACAO);
// `--agentes nenhum`: projeto sem ganchos (só de Codex ou OpenCode, que ainda não têm adaptador).
const NENHUM = 'nenhum';
const SEM_ADAPTADOR = ['codex', 'opencode'];
// sha256 do docs/agents/sessoes-paralelas.md de cada versão publicada: igual a um deles, ninguém do projeto o editou, e
// ele acompanha o clone. Ao mudar o modelo, acrescente o novo e mantenha os anteriores.
export const SESSOES_PUBLICADAS = [
  '0fafa5e2a3bbf58b825462de6cc69c70009ba0a8443c1a39704acaa24366c266', // 0.4.0
  '9f66f8bb8029407711007e0aebb88e855d1b5dc3f26bc820a8b9de8a8f32b3db', // 0.5.0
  '42d89bca84be3763f1f04165a08d96f0dfd780a0cdb61014a3afa267c2851512', // 0.6.0 e 0.6.1
  '8f8c33118b2f94776f57585de15ff433f6604e5ebb629c450f674a19ad409431', // 0.7.0 a 0.7.2
];
const ENTRADA_GITKEEP = '.harness/extensoes/.gitkeep';
const PREFIXO_NUCLEO = '.harness/nucleo/';
const COM_VALOR = new Set(['--projeto', '--sigla', '--agentes', '--teste']);
const ARQUIVO_AGENTS = 'AGENTS.md';
const ARQUIVO_CLAUDE_MD = 'CLAUDE.md';
// O Claude Code ignora o AGENTS.md quando existe um CLAUDE.md; a linha abaixo importa o AGENTS.md para dentro dele.
export const LINHA_DO_CLAUDE = '@AGENTS.md';
const MARCA_INICIO = '<!-- agent-harness: início';
const MARCA_FIM = '<!-- agent-harness: fim -->';
const semPonto = t => String(t).replace(/[.\s]+$/, '');

export { listarArquivosDoNucleo };

function lerOpcoes(args) {
  const o = { sobrescrever: false, 'sem-protecao': false };
  for (let i = 0; i < args.length; i++) {
    let [nome, valor] = args[i].startsWith('--') && args[i].includes('=') ? [args[i].slice(0, args[i].indexOf('=')), args[i].slice(args[i].indexOf('=') + 1)] : [args[i], undefined];
    if (nome === '--sobrescrever' && valor === undefined) { o.sobrescrever = true; continue; }
    if (nome === '--sem-protecao' && valor === undefined) { o['sem-protecao'] = true; continue; }
    if (!COM_VALOR.has(nome)) {
      throw new ErroDeUso(`Opção desconhecida: ${args[i].slice(0, 40)}\nPróximo passo: use ${uso}`);
    }
    if (valor === undefined) {
      valor = args[++i];
      if (valor === undefined || valor.startsWith('--')) throw new ErroDeUso(`A opção ${nome} precisa de um valor.\nPróximo passo: escreva ${nome} <valor>`);
    }
    o[nome.slice(2)] = valor;
  }
  return o;
}

function nomeDeProjetoPadrao(raiz) {
  const nome = path.basename(raiz).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!nome) throw new ErroDeUso('Não consegui tirar o nome do projeto da pasta.\nPróximo passo: rode ah init --projeto <nome>');
  return nome;
}

function montarConfig(modeloJson, o, raiz) {
  const cfg = JSON.parse(modeloJson);
  cfg.projeto = o.projeto ?? nomeDeProjetoPadrao(raiz);
  if (o.teste !== undefined) cfg.ci.comandoDeTeste = o.teste;
  if (typeof cfg.ci.comandoDeTeste === 'string') textoDeYaml(cfg.ci.comandoDeTeste, 'ci.comandoDeTeste');
  if (o.agentes !== undefined) {
    const lista = o.agentes.split(',').map(s => s.trim()).filter(Boolean);
    if (lista.includes(NENHUM) && lista.length > 1) {
      throw new ErroDeUso(`--agentes ${NENHUM} não se mistura com outros agentes: ${lista.join(',').slice(0, 60)}\nPróximo passo: use --agentes ${NENHUM} sozinho (projeto sem ganchos) ou só a lista dos agentes, como --agentes ${AGENTES_SUPORTADOS.join(',')}`);
    }
    const ruim = lista.find(a => a !== NENHUM && !AGENTES_SUPORTADOS.includes(a));
    if (SEM_ADAPTADOR.includes(ruim)) {
      throw new ErroDeUso(`o ${ruim} ainda não tem adaptador de ganchos, e o init não tem o que instalar para ele\nPróximo passo: num projeto só de Codex ou OpenCode, use --agentes ${NENHUM}; com o Claude Code ou o Antigravity no grupo, use --agentes ${AGENTES_SUPORTADOS.join(',')} (só os que vão usar)`);
    }
    if (lista.length === 0 || ruim) {
      throw new ErroDeUso(`Agente não suportado: ${String(ruim ?? o.agentes).slice(0, 40)}\nPróximo passo: use --agentes ${AGENTES_SUPORTADOS.join(',')}, ou --agentes ${NENHUM} para um projeto sem ganchos`);
    }
    cfg.agentes = lista[0] === NENHUM ? [] : lista;
  }
  const v = validarConfig(cfg);
  if (!v.ok) {
    const e = v.erros[0];
    throw new ErroDeUso(`Valor inválido para ${e.campo}: ${e.motivo}\nPróximo passo: corrija a opção e rode ah init de novo`);
  }
  return cfg;
}

// Texto de um escalar YAML numa linha, sempre entre aspas simples (o `'` dobra). Recusa o que não cabe
// numa linha (quebra de linha e outros caracteres de controle; o tab vale) e as expressões `${{ }}` do Actions.
export function textoDeYaml(texto, campo) {
  if (/[\u0000-\u0008\u000a-\u001f\u007f\u0085\u2028\u2029]/.test(texto)) {
    throw new ErroDeUso(`Valor inválido para ${campo}: não pode ter quebra de linha nem caractere de controle\nPróximo passo: escreva o comando numa linha só (use um script do projeto se precisar de vários passos)`);
  }
  if (texto.includes('${{')) {
    throw new ErroDeUso(`Valor inválido para ${campo}: expressões do Actions (\${{ }}) não entram pelo comando da CI\nPróximo passo: edite o arquivo da CI (${ARQUIVO_CI}) à mão`);
  }
  return `'${texto.replaceAll("'", "''")}'`;
}

// Texto do workflow a partir do modelo; trabalho sem comando nasce desligado.
// Substituição por função: o texto do usuário nunca é lido como padrão ($$, $&, $').
function textoDaCi(modelo, base, ci) {
  const desligado = chave => (temComando(ci[chave]) ? '' : '    if: false\n');
  const comando = chave => textoDeYaml(temComando(ci[chave]) ? ci[chave] : `echo "defina ci.${chave} em .harness/config.json"`, `ci.${chave}`);
  const valores = {
    BASE: textoDeYaml(base, 'git.base'),
    DESLIGADO: desligado('comandoDeTeste'), COMANDO: comando('comandoDeTeste'),
    SEGURANCA_DESLIGADA: desligado('comandoDeSeguranca'), COMANDO_DE_SEGURANCA: comando('comandoDeSeguranca'),
  };
  // Numa passada só: um comando que tenha o texto de outra marca não é trocado.
  return modelo.replace(/\{\{([A-Z_]+)\}\}/g, (_, marca) => valores[marca]);
}

function resolverSigla(o, amb, arquivoMaquina) {
  const gravado = lerJson(arquivoMaquina, null);
  const login = loginAtual({ cwd: amb.raiz, env: amb.env });
  if (o.sigla !== undefined && !siglaValida(o.sigla)) {
    throw new ErroDeUso(`Sigla inválida: ${o.sigla.slice(0, 20)}\nPróximo passo: use de 2 a 4 letras minúsculas, como --sigla as`);
  }
  let sigla = o.sigla ?? (siglaValida(gravado?.sigla) ? gravado.sigla : null);
  let proposta = false;
  if (!sigla && login) {
    const p = siglaDeLogin(login);
    if (siglaValida(p)) { sigla = p; proposta = true; }
  }
  if (!sigla) {
    throw new ErroDeUso(`Não consegui decidir a sigla${login ? '' : ' (sem gh, não sei o seu login)'}.\nPróximo passo: rode ah init --sigla <sigla>, com 2 a 4 letras minúsculas`);
  }
  return { sigla, proposta, login: login ?? (typeof gravado?.login === 'string' ? gravado.login : 'local'), gravado };
}

const ocorrencias = (texto, marca) => texto.split(marca).length - 1;

// `atual` com `trecho` entre as marcas `inicio` e `fim`: {texto, aviso}. Só troca o trecho quando há exatamente um
// par de marcas, com o fim depois do início; sem marcas, acrescenta no fim; marca faltando ou repetida não reescreve
// nada do que existe: acrescenta o trecho novo no fim (uma vez só) e avisa. O fim de linha do arquivo (CRLF ou LF) é
// mantido. `inicio` é o começo da marca (o resto dela pode mudar); `arquivo`, `dono` e `comando` entram no aviso.
export function trechoEntreMarcas(atual, trecho, { inicio, fim: marcaFim, arquivo, dono = 'do harness', comando = 'ah init' }) {
  if (atual === null) return { texto: trecho, aviso: null };
  const fimDeLinha = atual.includes('\r\n') ? '\r\n' : '\n';
  const novo = trecho.replace(/\r?\n/g, fimDeLinha);
  const acrescentado = () => `${atual}${atual === '' || atual.endsWith(fimDeLinha) ? '' : fimDeLinha}${atual === '' ? '' : fimDeLinha}${novo}`;
  const ini = ocorrencias(atual, inicio);
  const fim = ocorrencias(atual, marcaFim);
  if (ini === 0 && fim === 0) return { texto: acrescentado(), aviso: null };
  const i = atual.indexOf(inicio);
  const f = atual.indexOf(marcaFim);
  if (ini === 1 && fim === 1 && f > i) {
    let depois = f + marcaFim.length;
    if (atual.startsWith(fimDeLinha, depois)) depois += fimDeLinha.length;
    return { texto: atual.slice(0, i) + novo + atual.slice(depois), aviso: null };
  }
  return {
    texto: atual.endsWith(novo) ? atual : acrescentado(),
    aviso: `${arquivo} tem as marcas ${dono} incompletas ou repetidas; não mexi no que existe e acrescentei o trecho novo no fim.\nFaça: apague do ${arquivo} o trecho antigo e as marcas soltas, deixe só o trecho do fim e rode ${comando} de novo\n`,
  };
}

// AGENTS.md com o trecho do harness (as regras em trechoEntreMarcas).
export const agentsComTrecho = (atual, trecho) => trechoEntreMarcas(atual, trecho, { inicio: MARCA_INICIO, fim: MARCA_FIM, arquivo: ARQUIVO_AGENTS });

// CLAUDE.md com a linha `@AGENTS.md`: {texto, muda}. Sem arquivo, nasce só com a linha; se alguma linha
// já é `@AGENTS.md` (em qualquer posição), nada muda; senão a linha entra no topo, seguida de uma linha
// em branco, e o resto fica como está. O fim de linha do arquivo (CRLF ou LF) é mantido.
export function claudeComLinha(atual) {
  if (atual === null || atual.trim() === '') return { texto: `${LINHA_DO_CLAUDE}\n`, muda: true };
  if (atual.split(/\r?\n/).some(l => l.trim() === LINHA_DO_CLAUDE)) return { texto: atual, muda: false };
  const fimDeLinha = atual.includes('\r\n') ? '\r\n' : '\n';
  return { texto: `${LINHA_DO_CLAUDE}${fimDeLinha}${fimDeLinha}${atual}`, muda: true };
}

// CLAUDE.md que é link simbólico para o próprio AGENTS.md do projeto (ln -s AGENTS.md CLAUDE.md):
// o Claude Code lê o AGENTS.md por ele, então não há nada a fazer.
export function claudeEhLinkParaAgents(raiz) {
  try {
    if (!fs.lstatSync(path.join(raiz, ARQUIVO_CLAUDE_MD)).isSymbolicLink()) return false;
    return fs.realpathSync(path.join(raiz, ARQUIVO_CLAUDE_MD)) === fs.realpathSync(path.join(raiz, ARQUIVO_AGENTS));
  } catch { return false; }
}

function raizReal(p) {
  let atual = path.resolve(p);
  for (;;) {
    try { return path.join(fs.realpathSync(atual), path.relative(atual, path.resolve(p))); } catch { /* sobe */ }
    const pai = path.dirname(atual);
    if (pai === atual) return path.resolve(p);
    atual = pai;
  }
}

export async function executar(args, amb) {
  const o = lerOpcoes(args);
  const raiz = amb.raiz;
  const dirNucleo = path.join(RAIZ_DO_HARNESS, 'nucleo');
  const dirModelos = path.join(RAIZ_DO_HARNESS, 'modelos');
  if (!fs.existsSync(path.join(dirModelos, 'ah'))) {
    // Cópia instalada num projeto que já tem o harness: só a máquina (segunda máquina, clone novo).
    if (fs.existsSync(path.join(raiz, '.harness', 'config.json'))) return prepararMaquina(o, amb);
    throw new ErroDeUso('Este núcleo é a cópia instalada no projeto, não o clone do agent-harness.\nPróximo passo: rode o init a partir do clone do agent-harness (node <clone>/nucleo/bin/ah.mjs init)');
  }
  if (fs.realpathSync(raiz) === fs.realpathSync(RAIZ_DO_HARNESS)) {
    throw new ErroDeUso('Este é o próprio clone do agent-harness, não um projeto de destino.\nPróximo passo: entre na pasta do projeto e rode o init de lá, usando o caminho do clone');
  }

  // Sem nenhum commit não há de onde criar os ramos nem onde commitar o harness: recusa antes de gravar qualquer coisa.
  if (git(['rev-parse', '--verify', '-q', 'HEAD^{commit}'], { cwd: raiz, env: amb.env }).codigo !== 0) {
    throw new ErroDeUso('o repositório ainda não tem commit\nPróximo passo: faça o primeiro commit (git commit --allow-empty -m "começo") e rode ah init de novo');
  }

  const arquivoMaquina = arquivoDaMaquina(amb.env, process.platform, os.homedir());
  const sigla = resolverSigla(o, amb, arquivoMaquina);
  const configExiste = fs.existsSync(path.join(raiz, '.harness', 'config.json'));
  const cfg = montarConfig(fs.readFileSync(path.join(dirModelos, 'config.json'), 'utf8'), o, raiz);
  const adotado = configExiste ? null : ramoAdotado(raiz, cfg.git, amb.env);
  if (adotado) cfg.git.base = adotado;

  const configLida = configExiste ? lerJson(path.join(raiz, '.harness', 'config.json'), {}) : null;
  // A configuração existente nunca é reescrita: um --teste diferente do que ela tem seria ignorado em silêncio
  // (a CI sairia com o comando antigo). Recusa antes de gravar qualquer coisa e diz onde mudar.
  if (configExiste && o.teste !== undefined && o.teste !== (configLida?.ci?.comandoDeTeste ?? null)) {
    const atual = configLida?.ci?.comandoDeTeste;
    throw new ErroDeUso(`a configuração já existe e o init não a reescreve: --teste ${JSON.stringify(o.teste.slice(0, 80))} não seria aplicado (ci.comandoDeTeste atual: ${typeof atual === 'string' ? JSON.stringify(atual.slice(0, 80)) : 'nenhum'})\nPróximo passo: ponha o comando em ci.comandoDeTeste no .harness/config.json e rode ah init de novo; o init reescreve a CI com ele`);
  }
  // Pela mesma razão, --projeto e --agentes diferentes do que a configuração tem são recusados (igual, passa).
  if (configExiste && o.projeto !== undefined && o.projeto !== configLida?.projeto) {
    const atual = configLida?.projeto;
    throw new ErroDeUso(`a configuração já existe e o init não a reescreve: --projeto ${JSON.stringify(o.projeto.slice(0, 40))} não seria aplicado (projeto atual: ${typeof atual === 'string' ? JSON.stringify(atual.slice(0, 40)) : 'nenhum'})\nPróximo passo: rode sem --projeto, ou mude projeto no .harness/config.json (o estado local fica na pasta do nome antigo)`);
  }
  if (configExiste && o.agentes !== undefined) {
    const atuais = Array.isArray(configLida?.agentes) ? configLida.agentes : [];
    const igual = cfg.agentes.length === atuais.length && cfg.agentes.every(a => atuais.includes(a));
    if (!igual) {
      throw new ErroDeUso(`a configuração já existe e o init não a reescreve: --agentes ${cfg.agentes.join(',') || NENHUM} não seria aplicado (agentes atuais: ${atuais.length ? atuais.join(',').slice(0, 80) : 'nenhum'})\nPróximo passo: ponha a lista em agentes no .harness/config.json e rode ah init de novo; o init instala os ganchos dos agentes de lá`);
    }
  }
  // Os agentes que valem são os da configuração: comparada com a lista padrão, uma instalação feita com
  // --agentes sairia como "Mantive como estavam: .harness/config.json" a cada init, sem ninguém ter mexido nela.
  if (configExiste && Array.isArray(configLida?.agentes)) cfg.agentes = configLida.agentes;
  // Pela mesma razão, o ramo de integração gravado (a dev adotada na primeira instalação, por exemplo).
  if (configExiste && typeof configLida?.git?.base === 'string') cfg.git.base = configLida.git.base;
  const configFinal = configExiste
    ? { git: { ...PADROES.git, ...(configLida?.git ?? {}) }, github: { ...PADROES.github, ...(configLida?.github ?? {}) }, ci: { ...PADROES.ci, ...(configLida?.ci ?? {}) } }
    : cfg;
  const textoCi = textoDaCi(fs.readFileSync(path.join(dirModelos, 'ci', 'ah-ci.yml'), 'utf8'), configFinal.git.base, configFinal.ci);

  let agentesFinais = cfg.agentes;
  try {
    if (configExiste) agentesFinais = lerJson(path.join(raiz, '.harness', 'config.json'), {})?.agentes ?? cfg.agentes;
  } catch { /* configuração ilegível: valem as opções; o resto do init avisa */ }
  // Valida o arquivo de ganchos de todos os agentes antes de gravar qualquer coisa: um inválido recusa o init inteiro.
  const ganchos = (Array.isArray(agentesFinais) ? agentesFinais : []).filter(a => Object.hasOwn(INSTALACAO, a))
    .map(agente => ({ arquivo: INSTALACAO[agente].arquivo, texto: ganchosMesclados(raiz, dirModelos, agente) }));

  const real = fs.realpathSync(raiz);
  const criados = [];
  const sobrescritos = [];
  const conflitos = [];
  const mantidos = [];
  const mesclados = [];
  const atualizados = [];

  // Grava `conteudo` em `rel` (caminho com "/"), sem sair da raiz do projeto nem seguir links.
  function colocar(rel, conteudo, { modo, nunca = false, mescla = false, atualizaSe = null } = {}) {
    const destino = path.join(raiz, ...rel.split('/'));
    const pai = raizReal(path.dirname(destino));
    if (pai !== real && !pai.startsWith(real + path.sep)) {
      throw new ErroDeUso(`O destino sai do projeto: ${rel}\nPróximo passo: remova o link simbólico no caminho e rode ah init de novo`);
    }
    const escrever = () => {
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, conteudo, { mode: modo });
      if (modo !== undefined && process.platform !== 'win32') fs.chmodSync(destino, modo);
    };
    let st = null;
    try { st = fs.lstatSync(destino); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (!st) { escrever(); criados.push(rel); return; }
    if (st.isFile()) {
      if (fs.readFileSync(destino).equals(conteudo)) {
        if (modo !== undefined && process.platform !== 'win32') fs.chmodSync(destino, modo);
        return;
      }
      if (nunca) { mantidos.push(rel); return; }
      if (mescla) { escrever(); mesclados.push(rel); return; }
      if (atualizaSe && atualizaSe(fs.readFileSync(destino, 'utf8'))) { escrever(); atualizados.push(rel); return; }
      if (!o.sobrescrever) { conflitos.push(rel); return; }
      escrever(); sobrescritos.push(rel); return;
    }
    // O que nunca é trocado fica também quando é link simbólico: o link não é seguido nem apagado.
    if (st.isSymbolicLink() && nunca) { mantidos.push(rel); return; }
    if (st.isSymbolicLink() && o.sobrescrever) { fs.unlinkSync(destino); escrever(); sobrescritos.push(rel); return; }
    conflitos.push(rel);
  }

  // 1. Núcleo e manifesto. Os documentos (roteiro de adaptação e referência) e os modelos copiados
  // (trecho do AGENTS.md, ganchos que o doctor confere) acompanham o clone sem perguntar.
  const { arquivos, ignorados } = arquivosDaCopia(RAIZ_DO_HARNESS);
  for (const a of arquivos) {
    const acompanha = a.rel.startsWith('docs/') || a.rel.startsWith('modelos/');
    colocar(PREFIXO_NUCLEO + a.rel, fs.readFileSync(a.origem), acompanha ? { atualizaSe: () => true } : {});
  }
  const commit = commitDoClone(RAIZ_DO_HARNESS, amb.env);
  const arquivoManifesto = PREFIXO_NUCLEO + 'MANIFEST.json';
  const anterior = lerJson(path.join(raiz, ...arquivoManifesto.split('/')), null);
  const manifesto = montarManifesto({ versao: VERSAO, commit, arquivos });
  if (!(anterior && anterior.versao === VERSAO && anterior.commit === commit && JSON.stringify(listaDoManifesto(anterior)) === JSON.stringify(manifesto.arquivos))) {
    colocar(arquivoManifesto, Buffer.from(`${JSON.stringify(manifesto, null, 2)}\n`));
  }

  // 2. Configuração e extensões: nunca sobrescritas.
  colocar('.harness/config.json', Buffer.from(`${JSON.stringify(cfg, null, 2)}\n`), { nunca: true });
  colocar(ENTRADA_GITKEEP, Buffer.alloc(0), { nunca: true });

  // 3. Entrada do harness e documentos.
  colocar('tools/ah', fs.readFileSync(path.join(dirModelos, 'ah')), { modo: 0o755 });
  colocar('tools/ah.cmd', fs.readFileSync(path.join(dirModelos, 'ah.cmd')));
  colocar('docs/agents/sessoes-paralelas.md', fs.readFileSync(path.join(dirModelos, 'sessoes-paralelas.md')),
    { atualizaSe: atual => SESSOES_PUBLICADAS.includes(sha256DoNucleo(atual)) });
  // O histórico das frentes é dado do projeto (o close grava nele), como a configuração: nasce do modelo
  // quando falta e nunca é trocado, nem com --sobrescrever.
  colocar('docs/agents/historico-das-frentes.md', fs.readFileSync(path.join(dirModelos, 'historico-das-frentes.md')), { nunca: true });

  // AGENTS.md: o trecho do harness entre marcas; o resto do arquivo fica.
  // Link simbólico: não é trocado por arquivo nem com --sobrescrever; o init diz o que fazer.
  let agentsSt = null;
  try { agentsSt = fs.lstatSync(path.join(raiz, ARQUIVO_AGENTS)); } catch { /* não existe */ }
  if (agentsSt?.isSymbolicLink()) {
    amb.avisar(`${ARQUIVO_AGENTS} é um link simbólico; não mexi nele.\nFaça: copie para o arquivo de destino do link o trecho de .harness/nucleo/modelos/agents-trecho.md\n`);
  } else {
    const agentsAtual = agentsSt?.isFile() ? fs.readFileSync(path.join(raiz, ARQUIVO_AGENTS), 'utf8') : null;
    const agents = agentsComTrecho(agentsAtual, fs.readFileSync(path.join(dirModelos, 'agents-trecho.md'), 'utf8'));
    if (agents.aviso) amb.avisar(agents.aviso);
    colocar(ARQUIVO_AGENTS, Buffer.from(agents.texto), { mescla: true });
  }

  // CLAUDE.md: só com o Claude Code. Link simbólico não é seguido: o init diz o que fazer.
  if (Array.isArray(agentesFinais) && agentesFinais.includes('claude-code')) {
    let claudeSt = null;
    try { claudeSt = fs.lstatSync(path.join(raiz, ARQUIVO_CLAUDE_MD)); } catch { /* não existe */ }
    if (claudeSt?.isSymbolicLink()) {
      if (!claudeEhLinkParaAgents(raiz)) amb.avisar(`${ARQUIVO_CLAUDE_MD} é um link simbólico; não mexi nele.\nFaça: acrescente a linha ${LINHA_DO_CLAUDE} ao arquivo de destino do link\n`);
    } else {
      const claudeAtual = claudeSt?.isFile() ? fs.readFileSync(path.join(raiz, ARQUIVO_CLAUDE_MD), 'utf8') : null;
      colocar(ARQUIVO_CLAUDE_MD, Buffer.from(claudeComLinha(claudeAtual).texto), { mescla: true });
    }
  }

  // Ganchos dos agentes: o conteúdo já é a mescla do arquivo atual, então pode trocá-lo.
  for (const { arquivo, texto } of ganchos) if (texto !== null) colocar(arquivo, Buffer.from(texto), { mescla: true });
  if (agentesFinais?.includes?.('antigravity') && process.platform === 'win32') {
    amb.avisar('o gancho do Antigravity não foi ensaiado no Windows; sem sh, o agy bloqueia todas as ferramentas.\nFaça: rode tools/ah doctor dentro do agy e, se as ferramentas falharem, tire antigravity de agentes no .harness/config.json\n');
  }

  // CI modelo: o init reescreve o arquivo enquanto ele tiver a marca do harness (o comando pode ter mudado na configuração).
  colocar(ARQUIVO_CI, Buffer.from(textoCi), { atualizaSe: atual => atual.includes(MARCA_DA_CI) });

  // 4. Sigla na máquina.
  gravarSigla(arquivoMaquina, sigla);
  // O clone de origem fica no estado do projeto, que é da máquina: o doctor compara o núcleo com ele.
  const projeto = typeof configLida?.projeto === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(configLida.projeto) ? configLida.projeto : cfg.projeto;
  try {
    gravarJson(path.join(caminhoDoEstado(projeto, amb.env, process.platform, os.homedir()), 'origem.json'), { clone: fs.realpathSync(RAIZ_DO_HARNESS) });
  } catch { /* sem como registrar: o doctor só não confere a origem */ }

  // 5. Ramos locais que faltam.
  const ramosCriados = criarRamosQueFaltam(raiz, configFinal.git, amb);

  // 6. Proteção dos ramos no servidor: falha nunca derruba o init.
  const protegidos = [];
  const jaProtegidos = [];
  const passouAExigir = [];
  const exigiveis = verificacoesExigiveis(raiz, configFinal.ci);
  const nomesDaCi = exigiveis.join(', ');
  if (!o['sem-protecao']) {
    const remoto = configFinal.git.remoto;
    const opcoes = { cwd: raiz, env: amb.env };
    if (git(['remote', 'get-url', remoto], opcoes).codigo !== 0) {
      amb.avisar(`Sem o remoto ${remoto.slice(0, 40)}: não protegi os ramos no servidor. Só a trava local protege.\nFaça: adicione o remoto, dê o primeiro push e rode ah init de novo\n`);
    } else {
      const repo = configFinal.github?.repo ?? repoAtual(opcoes);
      for (const ramo of configFinal.git.protegidos) {
        const nome = ramo.slice(0, 60);
        const ls = gitDeRede(['ls-remote', '--exit-code', '--heads', remoto, `refs/heads/${ramo}`], { ...opcoes, timeoutMs: PRAZO_DA_CONSULTA_MS });
        if (ls.codigo === 2) { amb.avisar(`${nome} ainda não está no remoto; rode ah init de novo depois do primeiro push\n`); continue; }
        if (ls.codigo !== 0) {
          amb.avisar(`Não consegui consultar o remoto (${linhaDoErro(ls)}); proteção não conferida. Rode ah init de novo quando o remoto responder.\n`);
          break;
        }
        // O PUT substitui as regras existentes: só se chama quando o ramo está sem proteção ou com a do próprio
        // harness, a que falta exigir a CI (o comando de teste costuma chegar depois da proteção).
        const atual = consultarProtecao(ramo, { ...opcoes, repo });
        if (atual.estado === 'desconhecido') { amb.avisar(`Sem proteção no servidor para ${nome}: ${semPonto(atual.motivo)}. Só a trava local protege.\n`); continue; }
        const proteger = exigidas => protegerRamo(ramo, { ...opcoes, repo, exigidas });
        const semExigencia = motivo => amb.avisar(`O GitHub não aceitou exigir a CI em ${nome}: ${semPonto(motivo)}.\nFaça: depois da primeira execução da CI num PR, rode ah init de novo\n`);
        if (atual.estado === 'protegido') {
          const faltam = exigiveis.filter(v => !atual.exigidas?.includes(v));
          if (faltam.length && atual.doHarness) {
            const r = proteger([...atual.exigidas, ...faltam]);
            if (r.ok) passouAExigir.push(`${nome}: a proteção passou a exigir a CI (${faltam.join(', ')})`);
            else semExigencia(r.motivo);
            continue;
          }
          jaProtegidos.push(nome);
          if (faltam.length) {
            amb.avisar(atual.exigidas
              ? `A proteção de ${nome} não exige a CI (${faltam.join(', ')}) e tem regras que não são do harness; não mexi nelas.\nFaça: no GitHub, na proteção do ramo, ligue a exigência de verificações e marque ${faltam.join(', ')}\n`
              : `Não consegui ler a proteção de ${nome} para saber se ela exige a CI (${nomesDaCi}).\nFaça: confira no GitHub, na proteção do ramo, se ela exige ${nomesDaCi}\n`);
          }
          continue;
        }
        let r = proteger(exigiveis);
        if (!r.ok && exigiveis.length) {
          // Melhor o ramo protegido sem a exigência do que aberto.
          const { motivo } = r;
          r = proteger([]);
          if (r.ok) { semExigencia(motivo); protegidos.push(ramo); continue; }
        }
        if (r.ok) protegidos.push(exigiveis.length ? `${ramo} (com a CI exigida: ${nomesDaCi})` : ramo);
        else amb.avisar(`Sem proteção no servidor para ${nome}: ${semPonto(r.motivo)}. Só a trava local protege.\n`);
      }
    }
  }
  if (!temComando(configFinal.ci.comandoDeTeste)) {
    amb.avisar('CI criada desligada: defina ci.comandoDeTeste em .harness/config.json e rode ah init de novo\n');
  }

  // Relatório. Antes dele, a abertura do Baia Harness (desenho da Baia, seção 2.2): só na primeira instalação
  // (sem .harness/config.json antes deste init) que termina sem recusa e sem arquivo deixado de lado. Nada sai na
  // saída padrão antes dela. AH_BAIA=0 a cala, como cala a extensão baia.
  if (!baiaCalada(amb.env) && !configExiste && !conflitos.length) amb.escrever(`${textoDaAbertura()}\n`);
  const dosArquivos = criados.filter(r => !r.startsWith(PREFIXO_NUCLEO));
  const doNucleo = criados.filter(r => r.startsWith(PREFIXO_NUCLEO)).length;
  const linhas = [];
  if (doNucleo) linhas.push(`  ${PREFIXO_NUCLEO} (${doNucleo} arquivos)`);
  linhas.push(...dosArquivos.map(r => `  ${r}`), ...ramosCriados.map(linhaDoRamo));
  if (linhas.length) amb.escrever(`Criei:\n${linhas.join('\n')}\n`);
  if (adotado) amb.escrever(`Adotei o ramo ${adotado} como ramo de integração: o repositório já o tinha, e não há ${PADROES.git.base}. Para trocar, mude git.base no .harness/config.json e rode ah init de novo.\n`);
  if (sobrescritos.length) amb.escrever(`Sobrescrevi:\n${sobrescritos.map(r => `  ${r}`).join('\n')}\n`);
  if (atualizados.length) amb.escrever(`Atualizei:\n${atualizados.map(r => `  ${r}`).join('\n')}\n`);
  if (protegidos.length) amb.escrever(`Protegi no servidor: ${protegidos.join(', ')}\n`);
  for (const linha of passouAExigir) amb.escrever(`${linha}\n`);
  for (const nome of jaProtegidos) amb.escrever(`${nome} já está protegido no servidor; não alterei\n`);
  if (mesclados.length) amb.escrever(`Acrescentei os ganchos do harness em:\n${mesclados.map(r => `  ${r}`).join('\n')}\n`);
  if (mantidos.length) amb.escrever(`Mantive como estavam:\n${mantidos.map(r => `  ${r}`).join('\n')}\n`);
  if (ignorados.length) amb.escrever(`Não copiei links simbólicos do núcleo:\n${ignorados.map(r => `  ${r}`).join('\n')}\n`);
  if (sigla.proposta) amb.escrever(`Sigla proposta: ${sigla.sigla}. Para trocar: ah init --sigla <outra>\n`);
  if (conflitos.length) {
    amb.avisar(`Não sobrescrevi:\n${conflitos.map(r => `  ${r}`).join('\n')}\nFaça: confira a diferença e rode ah init --sobrescrever se quiser trocar esses arquivos\n`);
    return 1;
  }
  // O CLAUDE.md só é do harness com o Claude Code: sem ele, o do projeto não entra no commit.
  const caminhos = CAMINHOS_DO_COMMIT.filter(c => c !== ARQUIVO_CLAUDE_MD || agentesFinais?.includes?.('claude-code'));
  amb.escrever(passosDoCommit(raiz, configFinal.git.base, amb.env, { caminhos: [...caminhos, ...ganchos.map(g => g.arquivo)] }));
  return 0;
}

function gravarSigla(arquivoMaquina, s) {
  gravarJson(arquivoMaquina, { ...(s.gravado ?? {}), sigla: s.sigla, login: s.login });
}

// Na primeira instalação, a `dev` que o repositório já usa vira o ramo de integração quando não há o do padrão
// (`develop`), nem local nem do remoto. Só olha as referências que o git já tem, sem rede: num clone, as do remoto
// vêm junto. Devolve o ramo adotado ou null.
function ramoAdotado(raiz, cfgGit, env) {
  const existe = r => existeRamo(raiz, r, { env }) || existeRamo(raiz, r, { remoto: cfgGit.remoto, env });
  return !existe(cfgGit.base) && existe('dev') ? 'dev' : null;
}

// Cria os ramos locais que faltam (a base e os protegidos), sem trocar de ramo e sem empurrar; devolve os criados.
// Numa segunda máquina, o clone novo só tem o ramo de integração, às vezes com trabalho ainda não publicado. A
// origem do ramo que falta é, nesta ordem: o mesmo ramo no remoto (origin/stage); o primeiro protegido local; o
// primeiro protegido do remoto (origin/main); o ramo atual.
function criarRamosQueFaltam(raiz, cfgGit, amb) {
  const noRemoto = r => existeRamo(raiz, r, { remoto: cfgGit.remoto, env: amb.env });
  const doRemoto = r => `refs/remotes/${cfgGit.remoto}/${r}`;
  const origemDe = ramo => {
    if (noRemoto(ramo)) return doRemoto(ramo);
    const local = cfgGit.protegidos.find(r => existeRamo(raiz, r, { env: amb.env }));
    if (local) return local;
    const remoto = cfgGit.protegidos.find(noRemoto);
    if (remoto) return doRemoto(remoto);
    return ramoAtual(raiz, amb.env) ?? 'HEAD';
  };
  const criados = [];
  for (const ramo of [cfgGit.base, ...cfgGit.protegidos]) {
    if (existeRamo(raiz, ramo, { env: amb.env })) continue;
    const r = !ramo.startsWith('-') && git(['branch', ramo, origemDe(ramo)], { cwd: raiz, env: amb.env });
    if (r && r.codigo === 0) criados.push(ramo);
    else amb.avisar(`Não criei o ramo ${ramo.slice(0, 60)}: ${(r ? r.erro.trim() : 'nome inválido') || 'o git recusou'}\n`);
  }
  return criados;
}

const linhaDoRamo = ramo => `  ramo ${ramo} (local)`;
const emLista = nomes => (nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0]);
const OPCOES_DA_INSTALACAO = ['sobrescrever', 'projeto', 'agentes', 'teste'];

// Modo restrito: o init da cópia instalada (.harness/nucleo/), num projeto que já tem .harness/config.json. Faz só o
// que é desta máquina e não depende do clone: grava a sigla e cria os ramos locais que faltam. Não grava nenhum
// arquivo do repositório, não faz commit, não mexe na proteção do servidor nem no origem.json do estado.
function prepararMaquina(o, amb) {
  const usada = OPCOES_DA_INSTALACAO.find(n => (n === 'sobrescrever' ? o.sobrescrever : o[n] !== undefined));
  if (usada) {
    throw new ErroDeUso(`--${usada} é da instalação, e este init roda na cópia instalada, que só prepara a máquina.\nPróximo passo: para instalar o que falta do harness, rode node <clone>/nucleo/bin/ah.mjs init na pasta do projeto. Para trocar o núcleo pelo de um clone mais novo, rode tools/ah atualizar --de <clone>`);
  }
  const cfg = carregarConfig(amb.raiz);
  const arquivoMaquina = arquivoDaMaquina(amb.env, process.platform, os.homedir());
  const sigla = resolverSigla(o, amb, arquivoMaquina);
  gravarSigla(arquivoMaquina, sigla);
  const criados = criarRamosQueFaltam(amb.raiz, cfg.git, amb);

  const linhas = ['Preparei só esta máquina: o harness já está instalado no projeto.'];
  linhas.push(sigla.proposta ? `Sigla proposta: ${sigla.sigla}. Para trocar: tools/ah init --sigla <outra>` : `Sigla desta máquina: ${sigla.sigla}`);
  if (criados.length) linhas.push('Criei:', ...criados.map(linhaDoRamo));
  else linhas.push(`Os ramos ${emLista([cfg.git.base, ...cfg.git.protegidos])} já existiam.`);
  linhas.push('Não mexi nos arquivos do harness no projeto. Para instalar o que falta (ganchos, CI, tools/ah), rode node <clone>/nucleo/bin/ah.mjs init. Para trocar o núcleo, rode tools/ah atualizar --de <clone>.');
  linhas.push('Agora rode: tools/ah doctor');
  amb.escrever(`${linhas.join('\n')}\n`);
  return 0;
}

// Caminhos que o init grava e que entram no commit do harness. Os arquivos de ganchos entram à parte, só os
// dos agentes instalados: o .agents/hooks.json próprio de um projeto sem o Antigravity não é do harness.
const CAMINHOS_DO_COMMIT = ['.harness', 'tools/ah', 'tools/ah.cmd', ARQUIVO_AGENTS, ARQUIVO_CLAUDE_MD, 'docs/agents/sessoes-paralelas.md', 'docs/agents/historico-das-frentes.md', ARQUIVO_CI];
const MENSAGEM_DO_COMMIT = 'chore: instala o agent-harness';

// As frentes partem do ramo de integração: o commit do harness tem de ir para lá, senão o worktree
// nasce sem tools/ah e o gancho não existe. Diz os comandos exatos.
export function passosDoCommit(raiz, base, env, { caminhos: candidatos = CAMINHOS_DO_COMMIT, mensagem = MENSAGEM_DO_COMMIT, falta = null } = {}) {
  const caminhos = candidatos.filter(c => fs.existsSync(path.join(raiz, ...c.split('/'))));
  const pendentes = git(['status', '--porcelain', '--untracked-files=all', '--', ...caminhos], { cwd: raiz, env }).saida.trim() !== '';
  const atual = ramoAtual(raiz, env);
  const naBase = git(['cat-file', '-e', `refs/heads/${base}:tools/ah`], { cwd: raiz, env }).codigo === 0;
  if (!pendentes && naBase) return 'Agora rode: tools/ah doctor\n';
  const passos = [];
  if (atual !== base) passos.push(`git switch ${base}`);
  if (pendentes) {
    passos.push(`git add -- ${caminhos.join(' ')}`, `git commit -m "${mensagem}"`);
  } else if (atual && atual !== base) {
    passos.push(`git merge ${atual}`);
  }
  return `${falta ?? `Falta levar o harness para o ramo de integração ${base} (as frentes partem dele; fora dele não há tools/ah nem gancho)`}:\n${passos.map(l => `  ${l}`).join('\n')}\nDepois rode: tools/ah doctor\n`;
}
