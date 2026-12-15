import fs from 'node:fs';
import path from 'node:path';
import { ErroDeUso } from '../lib/caminhos.mjs';
import { comTrava, registrarEvento } from '../lib/estado.mjs';
import { expandirPastasMaes, ignoradosDasExtensoes, reagir, recusaAntesDeFechar, separarIgnorados } from '../lib/extensoes.mjs';
import { frentesDa, gravarFrente, lerFrente, linhaDoHistorico, listarFrentesTolerante, nomeValido, removerFrente } from '../lib/frente.mjs';
import { CREDENCIAL_GUARDADA, PRAZO_DA_CONSULTA_MS, SAIDA_DA_OPERACAO, apagarRamoNoServidor, existeRamo, git, operacaoEmAndamento, ramoAtual, ramoNoServidor, ramosNoServidor } from '../lib/git.mjs';
import { loginAtual, prsIntegrados } from '../lib/github.mjs';
import { reenviarComAviso, temDoTicket } from '../lib/pendentes.mjs';
import { apagarFechamento, fechamentoDa, gravarFechamento } from '../lib/fechamento.mjs';
import { FACA_GH_SEM_ASSOCIACAO, MOTIVO_GH_SEM_ASSOCIACAO, confirmarRetomada, desfazerAbertura, liberarTickets, quemTemAFrente, sessoesDaquiDaFrente, ticketsJaFechados } from '../lib/reserva.mjs';
import { gravarSessao, idCurto, lerSessao, tocarSinal } from '../lib/sessao.mjs';
import { aberturaParada, fechamentoEmCurso, inicioDoProcesso, prazoMs, vidaDaSessao } from '../lib/vida.mjs';

export const descricao = 'fecha a frente da sessão sem perder trabalho';
export const uso = 'ah close [<nome>] [--resumo "<texto>"] [--descartar-ignorados]';
export const requisitos = { config: true, sessao: true, repositorio: true };

const ARQUIVO_DO_HISTORICO = 'docs/agents/historico-das-frentes.md';
const MAX_LISTA = 20;
// Espera pela trava `frentes` depois do comentário de fechamento (fase 3 e retirada da marca), como a do atualizar:
// o close que já comentou não deve cair por um comando curto de outra sessão. AH_CLOSE_ESPERA_DA_TRAVA_MS troca o
// valor (testes).
const ESPERA_DA_TRAVA_MS = 30000;
// Recusa depois do comentário de fechamento: o close seguinte termina sem comentar de novo.
const JA_COMENTADO = 'os tickets já receberam o comentário de fechamento, e o próximo ah close não comenta de novo';
// O mesmo, quando um close anterior parou no meio do comentário (marca `comentando`).
const COMENTARIO_COMECADO = 'um ah close anterior começou o comentário de fechamento nos tickets, e o próximo ah close só comenta nos que faltam';

function lerOpcoes(args) {
  const o = { nome: null, resumo: undefined, descartarIgnorados: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) {
      if (o.nome !== null) throw new ErroDeUso(`Argumento a mais: ${arg.slice(0, 40)}\nPróximo passo: use ${uso}`);
      o.nome = arg;
      continue;
    }
    const igual = arg.indexOf('=');
    const nome = igual >= 0 ? arg.slice(0, igual) : arg;
    if (nome === '--descartar-ignorados' && igual < 0) { o.descartarIgnorados = true; continue; }
    if (nome !== '--resumo') throw new ErroDeUso(`Opção desconhecida: ${arg.slice(0, 40)}\nPróximo passo: use ${uso}`);
    let valor = igual >= 0 ? arg.slice(igual + 1) : args[++i];
    // Sem "=", um valor que começa por "--" seria outra opção: não o engolimos.
    if (valor === undefined || (igual < 0 && valor.startsWith('--'))) {
      throw new ErroDeUso('A opção --resumo precisa de um valor.\nPróximo passo: escreva --resumo "<texto>" (ou --resumo=<texto> se o texto começa por --)');
    }
    if (valor.trim() === '') throw new ErroDeUso('O resumo está vazio.\nPróximo passo: escreva o texto ou tire a opção --resumo');
    o.resumo = valor;
  }
  return o;
}

const recusa = (motivo, saida) => new ErroDeUso(`${motivo}\nPróximo passo: ${saida}`);
const mesmoCaminho = (a, b) => {
  try { return fs.realpathSync(a) === fs.realpathSync(b); } catch { return path.resolve(a) === path.resolve(b); }
};

const recusaDaExtensao = (d, frente) => recusa(d.falhou
  ? `a extensão ${d.extensao} falhou em antesDeFechar: ${d.motivo}`
  : `a extensão ${d.extensao} não deixa fechar a frente ${frente.id} ${frente.nome}: ${d.motivo}`, d.saida);

function listaCortada(itens, rotulo) {
  const linhas = itens.slice(0, MAX_LISTA).map(i => `    ${i}`);
  if (itens.length > MAX_LISTA) linhas.push(`    ... e mais ${itens.length - MAX_LISTA} ${rotulo}`);
  return linhas;
}

export async function executar(args, amb) {
  await reenviarComAviso(amb.dirEstado, { cwd: amb.raiz, env: amb.env }, amb.avisar);
  const o = lerOpcoes(args);
  if (o.nome !== null && !nomeValido(o.nome)) {
    throw recusa(`Nome de frente inválido: ${o.nome.slice(0, 40) || '(vazio)'}`, 'use o nome que ah board mostra (ex.: ah close carrinho)');
  }
  const { raiz, env, dirEstado, config: cfg } = amb;
  const g = (a, cwd = raiz) => git(a, { cwd, env });
  const base = cfg.git.base;
  const remoto = cfg.git.remoto;
  const temRemoto = g(['remote']).saida.split('\n').includes(remoto);
  const esperaDaTrava = Number(env.AH_CLOSE_ESPERA_DA_TRAVA_MS) > 0 ? Number(env.AH_CLOSE_ESPERA_DA_TRAVA_MS) : ESPERA_DA_TRAVA_MS;

  // 1. Recusas que não dependem do estado.
  const t = git(['rev-parse', '--show-toplevel'], { cwd: amb.cwd, env });
  if (t.codigo !== 0) {
    throw recusa(`Não consegui conferir em que checkout estou: ${(t.erro || `código ${t.codigo}`).trim().split('\n')[0].slice(0, 200)}`, 'resolva o que o git descreve (ou rode ah doctor) e repita ah close; nada foi apagado');
  }
  const topo = t.saida.trim();
  if (topo && !mesmoCaminho(topo, raiz)) {
    throw recusa('O ah close não roda de dentro de um worktree de frente.', `rode no checkout principal: cd ${raiz}`);
  }

  // Conferências do git sobre a frente. Conferência que não consegue rodar é recusa, nunca "nada a perder".
  const falhou = (oque, r) => recusa(`Não consegui conferir ${oque}: ${(r.erro || r.saida || `código ${r.codigo}`).trim().split('\n')[0].slice(0, 200)}`, 'resolva o que o git descreve (ou rode ah doctor) e repita ah close; nada foi apagado');
  const existeRef = (ref, oque) => {
    const r = g(['show-ref', '--verify', '--quiet', ref]);
    if (r.codigo === 0) return true;
    if (r.codigo === 1) return false;
    throw falhou(oque, r);
  };
  // Onde está o trabalho da frente: lido na primeira fase e de novo na última (o handoff pode ter empurrado no meio).
  const lerRefs = frente => {
    const refRamo = `refs/heads/${frente.ramo}`;
    const refRemoto = `refs/remotes/${remoto}/${frente.ramo}`;
    const temRamo = existeRef(refRamo, `se o ramo ${frente.ramo} existe`);
    const temRamoRemoto = existeRef(refRemoto, `se o ramo ${frente.ramo} existe no remoto`);
    return { wt: frente.worktree, temWt: fs.existsSync(frente.worktree), refRamo, refRemoto, temRamo, temRamoRemoto };
  };
  // Os ignorados de que as extensões cuidam (P5, interface.md): lidos na fase 1, para a frente, e reusados na
  // conferência final. A extensão que falha avisa, e os itens dela seguem a conferência de sempre.
  let declarados = [];
  const lerDeclarados = async frente => {
    const r = await ignoradosDasExtensoes(amb, frente, { dentroDaTrava: true, avisar: amb.avisar });
    for (const f of r.falhas) amb.avisar(`Aviso: a extensão ${f.extensao} falhou em ignorados: ${f.motivo}; os itens ignorados dela seguem a conferência de sempre.\n`);
    declarados = r.declarados;
  };
  const topoDe = ref => g(['rev-parse', '--verify', '-q', ref]).saida.trim();
  // Tira a referência local de um ramo que o servidor não tem mais (o que o git fetch --prune faria), só se ela
  // ainda aponta para `topo`. Quem chama já provou que os commits dela foram integrados.
  const apagarRefAntiga = (frente, refRemoto, topo) => {
    const r = g(['update-ref', '-d', refRemoto, topo]);
    if (r.codigo === 0) return;
    amb.avisar(`Aviso: o ramo ${frente.ramo} foi apagado no servidor, e não consegui tirar a referência ${remoto}/${frente.ramo} desta máquina (${(r.erro || `código ${r.codigo}`).trim().split('\n')[0].slice(0, 200)}); enquanto ela existir, o nome ${frente.nome} não abre de novo.\n`
      + `Faça: git branch -dr ${remoto}/${frente.ramo}\n`);
  };
  // Os commits do ramo da frente que nenhuma das referências de `excluir` contém, um por linha.
  const commitsFora = (frente, refRamo, excluir) => {
    const r = g(['log', '--format=%h %s', refRamo, '--not', ...excluir]);
    if (r.codigo !== 0) throw falhou(`os commits do ramo ${frente.ramo}`, r);
    return r.saida.split('\n').filter(Boolean);
  };
  // Os commits do HEAD do worktree fora de todo ramo local e do que `excluir` contém, um por linha. Com o HEAD num
  // ramo, nenhum: o ramo os guarda.
  const commitsDoHead = (wt, excluir) => {
    const r = g(['log', '--format=%h %s', 'HEAD', '--not', '--branches', ...excluir], wt);
    if (r.codigo !== 0) throw falhou(`os commits do HEAD do worktree ${wt}`, r);
    return r.saida.split('\n').filter(Boolean);
  };
  // A referência da base do remoto conta sem consulta, como na decisão de apagar o ramo remoto: o que está nela já foi
  // enviado, e o servidor à frente dela não muda isso.
  const refBaseRemota = `refs/remotes/${remoto}/${base}`;
  const daBaseRemota = g(['show-ref', '--verify', '--quiet', refBaseRemota]).codigo === 0 ? [refBaseRemota] : [];
  // A linha dos commits do ramo fora da base e do remoto. Com remoto, a frente pode ter entrado por um PR integrado
  // por squash: o commit novo do squash não contém os do ramo, e só o GitHub sabe que o PR os levou.
  const semIntegrar = ramo => `git merge --no-ff ${ramo} na ${base}, ou git push -u ${remoto} ${ramo}`;
  const linhaDosCommits = (frente, n, oque, saida) => `commits do ramo ${frente.ramo} que não estão na ${base} nem no remoto (${n})${oque}; saída: ${saida}`;
  // Devolve a lista de problemas ({texto, itens, commits}; `commits` é o número de commits soltos do ramo) e lança
  // recusa se alguma conferência não rodar. Com `peloPr` (o PR integrado tem o topo do ramo), esses commits não contam.
  // `doServidor`: os topos que o servidor confirmou, no lugar das referências locais do remoto, para o HEAD do worktree.
  const conferir = (frente, { wt, temWt, refRamo, refRemoto, temRamo, temRamoRemoto, doServidor = [`--remotes=${remoto}`] }, peloPr = false) => {
    const problemas = [];
    const problema = (texto, itens, commits = 0) => problemas.push({ texto, itens, commits });
    if (temWt) {
      // O git worktree remove apaga o estado da operação em andamento e o reflog do worktree. Com a operação, o
      // HEAD é passageiro: ela vem antes. Sem ela, contam os commits do HEAD fora de todo ramo local e do remoto
      // (HEAD solto com commit novo); o HEAD no ramo da frente ou em outro ramo não deixa nenhum.
      const op = operacaoEmAndamento(wt, env);
      if (op) {
        problema(`um ${op} em andamento no worktree; saída: termine ou aborte a operação no worktree ${wt} (${SAIDA_DA_OPERACAO[op]}) e repita ah close`, []);
      } else {
        const soltos = commitsDoHead(wt, doServidor);
        if (soltos.length) {
          const onde = ramoAtual(wt, env) ?? 'HEAD solto';
          problema(`commits do HEAD do worktree (${onde}) que não estão em nenhum ramo local nem no remoto (${soltos.length}); saída: guarde-os num ramo (git -C ${wt} branch <nome-novo>) ou leve-os para o ramo da frente (git -C ${wt} switch ${frente.ramo} e git -C ${wt} cherry-pick <commits>), e repita ah close`, listaCortada(soltos, 'commits'));
        }
      }
      const st = g(['status', '--porcelain'], wt);
      if (st.codigo !== 0) throw falhou(`as alterações do worktree ${wt}`, st);
      const sujos = st.saida.split('\n').filter(Boolean);
      if (sujos.length) {
        problema(`alterações não commitadas no worktree (${sujos.length}); saída: commit no worktree (git -C ${wt} add -A && git -C ${wt} commit)`, listaCortada(sujos, 'arquivos'));
      }
    }
    if (temRamo && !peloPr) {
      const perdidos = commitsFora(frente, refRamo, [`refs/heads/${base}`, ...(temRamoRemoto ? [refRemoto] : [])]);
      if (perdidos.length) {
        const saida = temRemoto
          ? `se a frente entrou na ${base} por um PR, o ah close o confere no GitHub quando só restar este item; se não foi integrada, ${semIntegrar(frente.ramo)}`
          : semIntegrar(frente.ramo);
        problema(linhaDosCommits(frente, perdidos.length, '', saida), listaCortada(perdidos, 'commits'), perdidos.length);
      }
    }
    if (temWt && !o.descartarIgnorados) {
      const ig = g(['ls-files', '-z', '-o', '-i', '--exclude-standard', '--directory'], wt);
      if (ig.codigo !== 0) throw falhou(`os arquivos ignorados do worktree ${wt}`, ig);
      // Descartável de extensão não conta como perda (o git worktree remove o apaga); guardado aponta o comando
      // da extensão, que leva o item para um lugar durável; o resto, como sempre.
      const listarDentro = pasta => {
        // --literal-pathspecs: o nome da pasta é caminho, não padrão (`:` no começo, `[`, `*` e `?` viram texto).
        const r = g(['--literal-pathspecs', 'ls-files', '-z', '-o', '-i', '--exclude-standard', '--', pasta], wt);
        if (r.codigo !== 0) throw falhou(`os arquivos ignorados de ${pasta} no worktree ${wt}`, r);
        return r.saida.split('\0').filter(Boolean);
      };
      const itens = expandirPastasMaes(ig.saida.split('\0').filter(Boolean), declarados, listarDentro);
      const { guardados, outros } = separarIgnorados(itens, declarados);
      for (const g of guardados) {
        problema(`itens ignorados que a extensão ${g.extensao} guarda (${g.itens.length}); saída: ${g.guardar} e repita ah close (o --descartar-ignorados apagaria junto)`, listaCortada(g.itens, 'itens'));
      }
      if (outros.length) {
        problema(`itens ignorados no worktree (${outros.length}; pasta inteira conta como um), que o git não guarda; saída: copie o que importa de ${wt}, ou repita com --descartar-ignorados`, listaCortada(outros, 'itens'));
      }
    }
    return problemas;
  };
  const recusarProblemas = (frente, problemas, depois = '') => {
    const corpo = problemas.map(({ texto, itens }) => [`- ${texto}`, ...itens].join('\n')).join('\n');
    throw new ErroDeUso(`Fechar a frente ${frente.id} ${frente.nome} perderia trabalho.\nPróximo passo: ${corpo}${depois}`);
  };
  // Recusa da fase 2 quando nenhum PR integrado termina no topo do ramo; `r` é a resposta de prsIntegrados.
  // `nota` diz por que o ramo remoto não conta (apagado no servidor).
  const recusarSemPr = (frente, { topo, problema, temWt, temRamoRemoto, refRemoto, nota = '' }, r, depois) => {
    const wt = frente.worktree;
    const naoFoi = `se a frente não foi integrada, ${semIntegrar(frente.ramo)}`;
    const soltosDesde = oid => g(['log', '--format=%h %s', `${oid}..${topo}`]).saida.split('\n').filter(Boolean);
    // Um PR cujo topo está na história do ramo: os commits depois dele são os que ele não levou (o mais recente,
    // o que deixa menos de fora).
    const anteriores = (r.prs ?? []).filter(p => g(['merge-base', '--is-ancestor', p.headRefOid, topo]).codigo === 0)
      .map(pr => ({ pr, soltos: soltosDesde(pr.headRefOid) })).sort((a, b) => a.soltos.length - b.soltos.length);
    let texto;
    let itens = problema.itens;
    if (r.falha) {
      texto = linhaDosCommits(frente, problema.commits, `${nota}, e não consegui conferir no GitHub se um PR integrado os levou (${r.falha})`,
        `resolva o que o gh descreve (rede, gh auth login) e repita ah close; ${naoFoi}`);
    } else if (anteriores.length) {
      const { pr, soltos } = anteriores[0];
      // Sem o worktree, o rebase vai num worktree recriado (no checkout principal, trocaria o ramo dele). Com o ramo
      // remoto no topo antigo, o ramo reaplicado só sobe com --force-with-lease.
      const rebase = `git -C ${wt} rebase --onto ${base} ${pr.headRefOid}`;
      const reaplicar = temWt ? rebase : `git worktree add ${wt} ${frente.ramo} e ${rebase}`;
      // O --force-with-lease só quando o ramo remoto não tem nada que o local não tenha.
      const remotoAtras = temRamoRemoto && g(['merge-base', '--is-ancestor', refRemoto, topo]).codigo === 0;
      const prNovo = remotoAtras ? `PR novo, enviado com git push --force-with-lease ${remoto} ${frente.ramo}, ou merge` : 'PR novo ou merge';
      const doRemoto = temRamoRemoto && !remotoAtras
        ? `; o ramo remoto ${frente.ramo} tem commits que o local não tem (git log ${frente.ramo}..${remoto}/${frente.ramo}); traga-os antes de enviar, sem --force` : '';
      texto = `commits do ramo ${frente.ramo} que o PR #${pr.number}, integrado na ${base}, não levou (${soltos.length}); saída: traga o PR para a ${base} local (git pull ${remoto} ${base}) e reaplique no ramo só esses commits (${reaplicar}); depois integre o ramo (${prNovo}) e repita ah close${doRemoto}`;
      itens = listaCortada(soltos, 'commits');
    } else if (r.prs.length) {
      // O PR recebeu commits no GitHub antes de ser integrado: o topo dele não está no ramo local.
      const pr = r.prs[0];
      texto = linhaDosCommits(frente, problema.commits, `${nota}, e o PR #${pr.number}, integrado na ${base}, termina em ${pr.headRefOid.slice(0, 7)}, que não está no ramo`,
        `traga o topo do PR para o ramo (git -C ${wt} fetch ${remoto} pull/${pr.number}/head e git -C ${wt} merge --ff-only FETCH_HEAD) e repita ah close`);
    } else {
      texto = linhaDosCommits(frente, problema.commits, `${nota}, e o GitHub não tem PR do ramo integrado na ${base}`, naoFoi);
    }
    recusarProblemas(frente, [{ ...problema, texto, itens }], depois);
  };
  // Worktree com submódulos: o `git worktree remove` sem --force também recusa sempre. A regra é a do git: a pasta
  // `modules` do worktree existe, ou um submódulo do índice tem repositório na pasta dele.
  const comSubmodulos = wt => {
    const m = g(['rev-parse', '--git-path', 'modules'], wt);
    if (m.codigo === 0 && fs.existsSync(path.resolve(wt, m.saida.trim()))) return true;
    const ls = g(['ls-files', '--stage', '-z'], wt);
    return ls.codigo === 0 && ls.saida.split('\0').some(l => l.startsWith('160000 ') && fs.existsSync(path.join(wt, l.split('\t')[1] ?? '', '.git')));
  };
  // Worktree trancado (`git worktree lock`): o remove simples recusa sempre; melhor saber antes de mexer nos tickets.
  const trancado = wt => {
    const l = g(['worktree', 'list', '--porcelain']);
    if (l.codigo !== 0) throw falhou('os worktrees do git', l);
    for (const bloco of l.saida.split(/\n\s*\n/)) {
      const linhas = bloco.split('\n');
      const caminho = linhas.find(x => x.startsWith('worktree '))?.slice(9);
      if (!caminho || !mesmoCaminho(caminho, wt)) continue;
      const lk = linhas.find(x => x === 'locked' || x.startsWith('locked '));
      return lk === undefined ? null : (lk.slice(7).trim() || 'sem motivo');
    }
    return null;
  };
  const linhaJaGravada = frente => {
    try {
      return fs.readFileSync(path.join(raiz, ...ARQUIVO_DO_HISTORICO.split('/')), 'utf8').split('\n')
        .some(l => l.startsWith('- ') && l.includes(` · ${frente.id} · ${frente.nome} · `));
    } catch { return false; }
  };
  const foraDaBase = depois => recusa(`O checkout principal não está no ramo de integração ${base}.`, `no checkout principal (${raiz}) rode git switch ${base}${depois}`);

  // O registro da frente guarda o processo deste close (`fechando`) entre as fases: outro close, o handoff, o
  // takeover e a retomada recusam enquanto ele vive; morto, a marca não vale e o close seguinte termina.
  const processoDeste = { pid: process.pid, inicio: inicioDoProcesso(process.pid) };
  const eDeste = f => Boolean(f?.fechando) && f.fechando.pid === processoDeste.pid && (f.fechando.inicio ?? null) === processoDeste.inicio;
  let nomeDaMarca = null;
  const tirarMarca = () => {
    try {
      const f = lerFrente(dirEstado, nomeDaMarca);
      if (eDeste(f)) {
        delete f.fechando;
        gravarFrente(dirEstado, f);
      }
    } catch { /* registro ilegível ou apagado: a marca de um processo morto não vale */ }
  };

  // Abertura parada: a desistência nos tickets fora da trava; depois, sob a trava, tira o registro se ainda é deste
  // close (só então: outro processo que o tomou responde por ele).
  async function desfazerAbrindo(frente) {
    const oGh = { cwd: raiz, env, avisar: amb.avisar };
    const login = loginAtual(oGh) ?? frente.abertaPor ?? 'local';
    const r = desfazerAbertura({ frente, login, sessao: amb.sessaoId, rotulo: cfg.github.rotuloDeReserva, dirEstado }, oGh);
    if (r.naoLidos.length) {
      amb.avisar(`Aviso: não consegui ler ${r.naoLidos.map(n => `#${n}`).join(', ')}; confira à mão se a frente ${frente.id} ainda está de responsável e com o rótulo lá.\n`);
    }
    if (r.semAssociacao.length) {
      amb.avisar(`Aviso: não desfiz a reserva em ${r.semAssociacao.map(n => `#${n}`).join(', ')}: ${MOTIVO_GH_SEM_ASSOCIACAO}, e sem ele não sei se a frente ${frente.id} ainda segura o ticket; confira à mão o responsável e o rótulo.\nFaça: ${FACA_GH_SEM_ASSOCIACAO}\n`);
    }
    for (const f of r.ficaram) {
      amb.avisar(`Aviso: @${f.login} continua de responsável no ticket #${f.ticket} (${f.motivo}).${f.motivo.startsWith('outra') ? '' : ` Se precisar, tire à mão: gh issue edit ${f.ticket} --remove-assignee ${f.login}`}\n`);
    }
    await comTrava(dirEstado, 'frentes', async () => {
      const atual = lerFrente(dirEstado, frente.nome);
      const deste = atual?.id === frente.id && atual.estado === 'abrindo' && atual.processo?.pid === processoDeste.pid
        && (atual.processo?.inicio ?? null) === processoDeste.inicio;
      if (!deste) {
        throw recusa(`O registro da frente ${frente.nome} mudou enquanto eu desfazia a abertura (${atual ? `agora ${atual.id}, ${atual.estado}` : 'sumiu'}); não mexi nele.`,
          `rode ah board para ver como ela está${r.tickets.length ? `; nos tickets: ${r.texto}` : ''}`);
      }
      removerFrente(dirEstado, frente.nome);
      for (const id of new Set([amb.sessaoId, frente.dona].filter(Boolean))) {
        const s = lerSessao(dirEstado, id);
        if (s && (s.frente?.nome ?? s.frente) === frente.nome) gravarSessao(dirEstado, { ...s, frente: null });
      }
      registrarEvento(dirEstado, { tipo: 'abertura-desfeita', sessao: amb.sessaoId, id: frente.id, nome: frente.nome, frente: frente.nome, tickets: r.tickets });
      await reagir('depoisDeFechar', amb, { frente, dentroDaTrava: true, soLocal: false, aberturaDesfeita: true });
    }, { venceMs: 120000 });
    const sobras = [];
    if (existeRamo(raiz, frente.ramo, { env })) sobras.push(`git branch -D ${frente.ramo}`);
    if (typeof frente.worktree === 'string' && fs.existsSync(frente.worktree)) sobras.unshift(`git worktree remove ${frente.worktree}`);
    if (sobras.length) amb.avisar(`Sobrou coisa com esse nome. Para limpar à mão (confira antes se há trabalho a guardar):\n${sobras.map(x => `  ${x}`).join('\n')}\n`);
    amb.escrever(`Abertura de ${frente.id} ${frente.nome} desfeita.${r.texto ? ` Reserva: ${r.texto}.` : ''}\n`);
    return 0;
  }

  // Fase 1, sob a trava: recusas locais, conferências de perda de trabalho, antesDeFechar e a marca `fechando`.
  const fase1 = await comTrava(dirEstado, 'frentes', async () => {
    const sessao = lerSessao(dirEstado, amb.sessaoId);
    if (sessao) tocarSinal(dirEstado, amb.sessaoId);
    const nomeDaSessao = sessao?.frente ? (sessao.frente.nome ?? sessao.frente) : null;
    const nome = o.nome ?? nomeDaSessao;
    if (!nome) throw recusa('Esta sessão não tem frente.', 'rode ah board para ver as frentes abertas');
    if (!nomeValido(nome)) {
      throw recusa(`A sessão aponta para um nome de frente inválido: ${String(nome).slice(0, 40)}`, 'rode ah doctor');
    }
    const frente = lerFrente(dirEstado, nome);

    if (!frente) {
      // A sessão aponta para uma frente sem registro: libera a sessão e diz o que sobrou.
      if (nomeDaSessao !== nome) throw recusa(`Não achei a frente ${nome} no estado.`, 'rode ah board para ver as frentes abertas');
      sessao.frente = null;
      gravarSessao(dirEstado, sessao);
      registrarEvento(dirEstado, { tipo: 'fechamento-sem-registro', sessao: amb.sessaoId, nome, frente: nome });
      amb.avisar(`Aviso: a frente ${nome} não tem registro no estado; soltei a frente da sessão.\n`);
      const ramo = cfg.git.prefixo + nome;
      const sobras = [];
      if (existeRamo(raiz, ramo, { env })) sobras.push(`git branch -D ${ramo}`);
      const wt = g(['worktree', 'list', '--porcelain']).saida.split('\n').filter(l => l.startsWith('worktree ')).map(l => l.slice(9)).find(p => path.basename(p) === nome);
      if (wt) sobras.unshift(`git worktree remove ${wt}`);
      if (sobras.length) amb.avisar(`Sobrou coisa com esse nome. Para limpar à mão (confira antes se há trabalho a guardar):\n${sobras.map(s => `  ${s}`).join('\n')}\n`);
      amb.escrever(`Sessão ${idCurto(amb.sessaoId)} sem frente.\n`);
      return { fim: 0 };
    }
    // Registro `abrindo`: com o ah open ainda rodando, recusa; parado, só desfaz a abertura (sem histórico,
    // sem commit, sem "fechada" nos tickets) e só nos tickets cujo marcador ativo é desta frente.
    if (frente.estado === 'abrindo') {
      let vivaOutra = false;
      if (frente.dona && frente.dona !== amb.sessaoId) {
        try { vivaOutra = vidaDaSessao(dirEstado, frente.dona, { config: cfg }).estado === 'viva'; } catch { vivaOutra = false; }
      }
      if (!aberturaParada(frente, vivaOutra)) {
        throw recusa(`A frente ${frente.id} ${frente.nome} está sendo aberta agora (sessão ${frente.dona ?? 'sem dona'}${frente.processo ? `, processo ${frente.processo.pid}` : ''}).`,
          `espere esse ah open terminar (ah board mostra quando ela fica ativa) e, se ainda quiser, rode ah close ${frente.nome}`);
      }
      // As extensões também conferem a abertura desfeita (podem ter gravado na frente no meio do open).
      const daExtensao = await recusaAntesDeFechar(amb, { frente, dentroDaTrava: true, aberturaDesfeita: true });
      if (daExtensao) throw recusaDaExtensao(daExtensao, frente);
      // O registro passa a guardar o processo deste close: enquanto ele vive, outro open (ou close) vê uma abertura
      // em curso e espera; a leitura dos tickets e a desistência rodam fora da trava.
      let atual = frente;
      try { atual = lerFrente(dirEstado, frente.nome) ?? frente; } catch { /* vale a que temos */ }
      atual.processo = processoDeste;
      gravarFrente(dirEstado, atual);
      return { abrindo: atual };
    }
    // Outras frentes com arquivo ilegível não param este close (a do nome dado, sim: lerFrente recusa acima).
    for (const n of listarFrentesTolerante(dirEstado).ilegiveis) {
      amb.avisar(`Aviso: arquivo de frente ilegível: ${path.join(dirEstado, 'frentes', `${n}.json`)} (rode ah doctor)\n`);
    }
    // Outro close desta frente no meio (entre as fases, com a rede): espera ele terminar.
    if (fechamentoEmCurso(frente)) {
      throw recusa(`A frente ${frente.id} ${frente.nome} está sendo fechada agora (processo ${frente.fechando.pid}).`,
        `espere esse ah close terminar (ah board mostra fechando enquanto ele roda) e, se a frente continuar no quadro, rode ah close ${frente.nome}`);
    }
    // Frente de outra sessão: se a dona não está viva (encerrada, morta, sem registro) ou a frente
    // está passada (sem dona), esta sessão fecha, com as mesmas conferências; com a dona viva, recusa
    // com o id inteiro.
    let daEncerrada = false;
    let vidaDaDona = null;
    if (frente.dona !== amb.sessaoId) {
      vidaDaDona = frente.dona ? vidaDaSessao(dirEstado, frente.dona, { config: cfg }) : null;
      if (vidaDaDona?.estado === 'viva') {
        throw recusa(`A frente ${frente.id} ${frente.nome} é da sessão ${frente.dona}, que ainda está aberta, não desta.`,
          `peça à sessão dona que rode ah close; se ela parou, espere o sinal de vida dela vencer (sessoes.prazoDoSinalMin, hoje ${Math.round(prazoMs(cfg) / 60000)} min), confira em ah board que a frente aparece órfã e repita ah close ${frente.nome}`);
      }
      daEncerrada = true;
    }

    if (ramoAtual(raiz, env) !== base) throw foraDaBase('');
    const stHist = g(['status', '--porcelain', '--', ARQUIVO_DO_HISTORICO]);
    if (stHist.codigo !== 0) {
      throw recusa(`Não consegui conferir ${ARQUIVO_DO_HISTORICO}: ${(stHist.erro || `código ${stHist.codigo}`).trim().split('\n')[0].slice(0, 200)}`, 'resolva o que o git descreve (ou rode ah doctor) e repita ah close; nada foi apagado');
    }
    const arqSujo = stHist.saida.trim() !== '';
    // Sujo só pela linha desta frente (de um close anterior que parou no meio): segue e termina.
    if (arqSujo && !linhaJaGravada(frente)) {
      throw recusa(`O checkout principal tem alterações em ${ARQUIVO_DO_HISTORICO}.`, `commit ou descarte essas alterações (git -C ${raiz} diff ${ARQUIVO_DO_HISTORICO}) e rode ah close de novo`);
    }

    // 2. Nada se perde.
    if (!o.descartarIgnorados) await lerDeclarados(frente);
    const refs = lerRefs(frente);
    const primeiros = conferir(frente, refs);
    // Só os commits do ramo impedem o fechamento: a fase 2 pergunta ao GitHub se um PR integrado os levou.
    const soCommits = temRemoto && primeiros.length === 1 && primeiros[0].commits;
    if (primeiros.length && !soCommits) recusarProblemas(frente, primeiros);
    const tranca = refs.temWt ? trancado(refs.wt) : null;
    if (tranca !== null) {
      throw recusa(`O worktree ${refs.wt} está trancado no git (${tranca.slice(0, 120)}); o git não o remove.`,
        `se ninguém mais o usa, destranque com git worktree unlock ${refs.wt} e rode ah close de novo; nada foi apagado`);
    }
    if (refs.temWt && comSubmodulos(refs.wt)) {
      throw recusa(`O worktree ${refs.wt} tem submódulos, e o git não remove worktree com submódulos.`,
        `veja os commits dos submódulos que não estão em nenhum remoto (git -C ${refs.wt} submodule foreach --recursive 'git log --oneline HEAD --branches --not --remotes') e empurre o que aparecer para o remoto do submódulo, porque a remoção forçada apaga o que só existe neles; depois, git worktree remove --force ${refs.wt} e ah close de novo; nada foi apagado`);
    }
    // As extensões conferem o que é delas (antesDeFechar) antes de qualquer mudança; a que recusa (ou falha) para
    // o close aqui. O que ela gravou na frente volta para o objeto que o close grava adiante.
    const daExtensao = await recusaAntesDeFechar(amb, { frente, dentroDaTrava: true });
    if (daExtensao) throw recusaDaExtensao(daExtensao, frente);
    try {
      const relida = lerFrente(dirEstado, frente.nome);
      if (relida?.extensoes !== undefined) frente.extensoes = relida.extensoes;
    } catch { /* fica o que já estava no objeto */ }
    if (frente.estado === 'passada' && (frente.tickets ?? []).length && fechamentoDa(dirEstado, frente)?.situacao !== 'comentado') {
      const presos = frente.tickets.filter(n => temDoTicket(dirEstado, n));
      if (presos.length) {
        throw recusa(`Não fechei ${frente.nome}: há operações desta máquina na fila para ${presos.map(n => `#${n}`).join(', ')} que precisam sair antes.`,
          `tente de novo com rede: ah close ${frente.nome}; nada foi apagado`);
      }
    }
    frente.fechando = processoDeste;
    gravarFrente(dirEstado, frente);
    nomeDaMarca = frente.nome;
    const squash = soCommits ? { topo: topoDe(refs.refRamo), problema: primeiros[0], temWt: refs.temWt, temRamoRemoto: refs.temRamoRemoto, refRemoto: refs.refRemoto } : null;
    // Commits do ramo fora da base, quando a conferência acima contou com a referência local do ramo remoto. Ela pode
    // ser antiga (ramo apagado no servidor, sem fetch --prune): a fase 2 pergunta ao servidor antes de contar com ela.
    const foraDaBaseLocal = refs.temRamo && refs.temRamoRemoto ? commitsFora(frente, refs.refRamo, [`refs/heads/${base}`]) : [];
    const noRemoto = foraDaBaseLocal.length ? { commits: foraDaBaseLocal, topo: topoDe(refs.refRamo), topoDaRef: topoDe(refs.refRemoto) } : null;
    // O mesmo para o HEAD do worktree (HEAD solto) com commits que só as referências do remoto guardam.
    const headNoRemoto = refs.temWt && commitsDoHead(refs.wt, daBaseRemota).length > 0;
    return { frente, daEncerrada, vidaDaDona, refs, squash, noRemoto, headNoRemoto };
  }, { venceMs: 120000 });
  if (fase1.fim !== undefined) return fase1.fim;
  if (fase1.abrindo) return desfazerAbrindo(fase1.abrindo);
  let { frente } = fase1;
  const { daEncerrada, vidaDaDona } = fase1;
  const temTickets = (frente.tickets ?? []).length > 0;

  // Fase 2, fora da trava (rede): o ramo remoto no servidor, o PR integrado, quem tem a frente passada, e o
  // comentário de fechamento nos tickets.
  // Frente passada com tickets: outra máquina pode tê-la retomado, ou retomá-la enquanto este close comenta.
  // Então este close primeiro toma a frente pela mesma corrida da retomada (marcador `retomada` desta sessão) e
  // só então a fecha como própria; se outra a tem (ou ganha a corrida), tira só o registro e o worktree daqui.
  let soLocal = null;
  // O que o close só local fez nos tickets: nada, ou desfez a retomada que comentou para tomar a frente.
  let nosTickets = 'Não comentei nem mexi nos tickets';
  // Este close terminou o passo dos tickets (comentou, ou não havia o que comentar).
  let comentou = false;
  // O comentário de fechamento de um close anterior (marca em fechamentos/): `comentado` em todos os tickets, ou
  // `jaComentados`, os tickets onde saiu o de um close que parou no meio dele (marca `comentando`).
  const marca = temTickets ? fechamentoDa(dirEstado, frente) : null;
  let comentado = marca?.situacao === 'comentado';
  let jaComentados = [];
  let primeira;
  const oGh = { cwd: raiz, env, avisar: amb.avisar };
  // A prova é a igualdade do topo, com PR de qualquer data. A data só escolhe os PRs que a recusa cita: o nome do
  // ramo volta a valer depois de um close, e o PR de uma frente anterior com o mesmo nome não fala desta (sem data de
  // abertura no registro, valem todos).
  const depoisDaAbertura = prs => {
    const aberta = Date.parse(frente.abertaEm ?? '');
    return Number.isNaN(aberta) ? prs : prs.filter(p => Date.parse(p.mergedAt) >= aberta);
  };
  // O PR integrado na base que termina no topo do ramo (conferido no GitHub), ou null.
  let prDoRamo = null;
  // O que o servidor respondeu sobre o ramo remoto, quando a conferência dos commits contou com ele: `{ oid }`, o
  // topo confirmado (o mesmo da referência local), ou `{ apagado: true }`. Sem consulta, null.
  let servidor = null;
  // Os topos das referências do remoto que o servidor confirmou, quando só elas guardam commits do HEAD do worktree.
  let doServidor = daBaseRemota;
  const jaComentou = !marca ? '' : `\n(${marca.situacao === 'comentado' ? JA_COMENTADO : COMENTARIO_COMECADO})`;
  const oServidor = { cwd: raiz, env, timeoutMs: PRAZO_DA_CONSULTA_MS };
  const resolvaARede = `resolva o que o git descreve (rede, acesso ao remoto ${remoto}; ${CREDENCIAL_GUARDADA}) e repita ah close`;
  try {
    let { squash } = fase1;
    if (fase1.headNoRemoto) {
      const { wt } = fase1.refs;
      const guarde = `guarde-os num ramo (git -C ${wt} branch <nome-novo>)`;
      const s = ramosNoServidor(remoto, oServidor);
      if (s.falha) {
        throw recusa(`Não fechei ${frente.nome}: há commits do HEAD do worktree que não estão em nenhum ramo local, e não consegui conferir no servidor se os ramos do ${remoto}, que os guardariam, ainda existem (${s.falha}).`,
          `${resolvaARede} ${frente.nome}, ou ${guarde}; nada foi apagado${jaComentou}`);
      }
      const prefixo = `refs/remotes/${remoto}/`;
      const daqui = g(['for-each-ref', '--format=%(objectname) %(refname)', prefixo]).saida.split('\n').filter(Boolean)
        .map(l => l.split(' ')).map(([oid, ref]) => ({ oid, la: s.ramos.get(ref.slice(prefixo.length)) }));
      doServidor = [...daBaseRemota, ...daqui.filter(r => r.la === r.oid).map(r => r.oid)];
      const soltos = commitsDoHead(wt, doServidor);
      const onde = ramoAtual(wt, env) ?? 'HEAD solto';
      // O ramo está no servidor com outro topo: só o fetch diz se ele ainda tem os commits.
      const mudaram = daqui.filter(r => r.la && r.la !== r.oid).map(r => r.oid);
      if (soltos.length && !commitsDoHead(wt, [...doServidor, ...mudaram]).length) {
        throw recusa(`Não fechei ${frente.nome}: os commits do HEAD do worktree (${onde}) não estão em nenhum ramo local, e os ramos do ${remoto} que os guardam mudaram no servidor depois do último fetch.`,
          `atualize as referências (git fetch ${remoto}) e repita ah close ${frente.nome}, ou ${guarde}; nada foi apagado${jaComentou}`);
      }
      if (soltos.length) {
        recusarProblemas(frente, [{
          texto: `commits do HEAD do worktree (${onde}) que não estão em nenhum ramo local, e o servidor não confirma o ramo do ${remoto} que os guarda (${soltos.length}); saída: ${guarde} e repita ah close`,
          itens: listaCortada(soltos, 'commits'),
        }], jaComentou);
      }
    }
    if (fase1.noRemoto) {
      const { commits, topo, topoDaRef } = fase1.noRemoto;
      const s = ramoNoServidor(remoto, frente.ramo, oServidor);
      if (s.falha) {
        throw recusa(`Não fechei ${frente.nome}: há commits do ramo ${frente.ramo} que não estão na ${base}, e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe (${s.falha}).`,
          `${resolvaARede} ${frente.nome}; nada foi apagado${jaComentou}`);
      }
      if (s.oid !== null && s.oid !== topoDaRef) {
        throw recusa(`Não fechei ${frente.nome}: o ramo ${frente.ramo} mudou no servidor (topo ${s.oid.slice(0, 7)}), e a referência ${remoto}/${frente.ramo} desta máquina ficou em ${topoDaRef.slice(0, 7)}.`,
          `traga o ramo do servidor (git fetch ${remoto}) e repita ah close ${frente.nome}; nada foi apagado${jaComentou}`);
      }
      servidor = s.oid === null ? { apagado: true } : { oid: s.oid };
      // Apagado no servidor: a referência local não conta, e os commits passam pela conferência do PR integrado.
      if (servidor.apagado) {
        squash = {
          topo, temWt: fase1.refs.temWt, temRamoRemoto: false, refRemoto: fase1.refs.refRemoto,
          problema: { itens: listaCortada(commits, 'commits'), commits: commits.length },
          nota: `, porque o ramo foi apagado no servidor (a referência ${remoto}/${frente.ramo} desta máquina é antiga)`,
        };
      }
    }
    // Um PR integrado na base cujo topo é o topo do ramo local prova que todo commit do ramo estava nele (o squash
    // cria um commit novo, que não os contém). Antes de qualquer comentário; a fase 3 reconfere o topo do ramo.
    if (squash) {
      const r = prsIntegrados(frente.ramo, base, oGh);
      prDoRamo = r.prs?.find(p => p.headRefOid === squash.topo) ?? null;
      if (!prDoRamo) recusarSemPr(frente, squash, r.prs ? { prs: depoisDaAbertura(r.prs) } : r, jaComentou);
    }
    if (marca?.situacao === 'comentando') {
      const r = ticketsJaFechados({ frente, dirEstado }, oGh);
      if (!r.ok) {
        throw recusa(`Não fechei ${frente.nome}: um ah close anterior parou no meio do comentário de fechamento, e preciso do GitHub para saber em que tickets ele saiu (${r.motivo}).`,
          `tente de novo com rede: ah close ${frente.nome}; nada foi apagado`);
      }
      jaComentados = r.feitos;
      comentado = frente.tickets.every(n => r.feitos.includes(n));
    }
    // O close que comentou o fechamento (em todos os tickets ou em parte) já conferiu quem tem a frente e a tomou.
    if (frente.estado === 'passada' && temTickets && !comentado && !jaComentados.length) {
      const login = loginAtual(oGh) ?? frente.abertaPor ?? 'local';
      const rotulo = cfg.github.rotuloDeReserva;
      const semRede = motivo => recusa(`Não fechei ${frente.nome}: preciso do GitHub para confirmar que ninguém retomou ${frente.nome} (${motivo}).`,
        `tente de novo com rede: ah close ${frente.nome}; nada foi apagado`);
      // Com um gh que não informa o authorAssociation, nenhum marcador vale: não dá para saber quem tem a frente.
      const semAssociacao = (detalhe = '') => recusa(`Não fechei ${frente.nome}: ${MOTIVO_GH_SEM_ASSOCIACAO}, e sem ele não consigo confirmar nos tickets que ninguém retomou ${frente.nome}${detalhe}.`,
        `${FACA_GH_SEM_ASSOCIACAO} e rode ah close ${frente.nome} de novo; nada foi apagado`);
      const sessoesDaqui = sessoesDaquiDaFrente(dirEstado, frente, [frente.passadaPor, frente.passadaDe]);
      const q = quemTemAFrente({ frente, login, sessao: amb.sessaoId, rotulo, sessoesDaqui }, oGh);
      if (q.situacao === 'sem-rede') throw semRede(q.motivo);
      if (q.situacao === 'sem-associacao') throw semAssociacao();
      if (q.situacao === 'outra') soLocal = `a frente ${q.id} está ativa com @${q.login} em outra máquina`;
      if (q.situacao === 'solta') soLocal = `nos tickets a frente ${frente.id} já não está passada (fechada em outra máquina)`;
      if (['passada', 'propria', 'daqui'].includes(q.situacao)) {
        const tipo = q.situacao === 'daqui' ? 'tomada' : 'retomada';
        const r = confirmarRetomada({ frente, login, sessao: amb.sessaoId, rotulo, dirEstado, proprios: q.proprios ?? [], tipo }, oGh);
        if (!r.ok && (r.vencedor || r.fechada)) {
          soLocal = r.vencedor ? `a frente ${frente.id} foi retomada antes por @${r.vencedor.login} em outra máquina` : `${r.motivo}, em outra máquina`;
          nosTickets = `Nos tickets, desfiz a retomada deste close (${r.como})`;
        }
        else if (!r.ok && r.semAssociacao) throw semAssociacao(` (tickets: ${r.como})`);
        else if (!r.ok) throw semRede(`${r.motivo}; ${r.como}`);
        else frente.reserva = { ...(frente.reserva ?? { tickets: [...frente.tickets] }), logins: r.logins };
      }
    }

    // Resumo: o que o usuário deu, ou o título do último commit do ramo.
    let resumo = o.resumo;
    if (resumo === undefined) {
      const t = fase1.refs.temRamo ? g(['log', '-1', '--format=%s', fase1.refs.refRamo]).saida.trim() : '';
      resumo = t || 'sem resumo';
    }
    resumo = resumo.replace(/\r\n?/g, '\n').trim();
    primeira = resumo.split('\n').map(l => l.trim()).find(Boolean) ?? 'sem resumo';

    // 3. Tickets: comentário de fechamento (livre) e, com reserva, sai responsável e rótulo. Não fecha ticket.
    // Uma vez só, mesmo se o close for repetido: a marca em fechamentos/ é gravada antes (`comentando`) e depois
    // (`comentado`) do comentário, fora da trava, e sobrevive a recusa, trava ocupada e processo morto.
    if (!comentado && !soLocal) {
      if (temTickets) {
        gravarFechamento(dirEstado, frente, 'comentando');
        const login = loginAtual(oGh) ?? frente.abertaPor ?? 'local';
        const r = liberarTickets({ frente, resumo, login, rotulo: cfg.github.rotuloDeReserva, dirEstado, sessao: amb.sessaoId, pular: jaComentados }, oGh);
        gravarFechamento(dirEstado, frente, 'comentado');
        for (const ticket of r.comentariosNaFila) {
          amb.avisar(`Aviso: não consegui comentar no ticket #${ticket}; o comentário ficou na fila; sai no próximo comando com rede.\n`);
        }
        for (const ticket of r.edicoesNaFila) {
          amb.avisar(`Aviso: não consegui tirar responsável e rótulo do ticket #${ticket}; a edição ficou na fila; sai no próximo comando com rede.\n`);
        }
        // Os perdidos (nem a fila aceitou) já foram avisados com o comando para fazer à mão.
      }
      comentou = true;
    }
  } catch (e) {
    // A marca sai sob a trava; se nem assim, fica a de um processo que vai morrer, que não vale.
    try { await comTrava(dirEstado, 'frentes', async () => tirarMarca(), { esperaMs: esperaDaTrava, venceMs: 120000 }); } catch { /* vale a recusa original */ }
    throw e;
  }
  // Os tickets já têm o comentário de fechamento (deste close ou de um anterior): toda recusa daqui em diante o diz.
  const ticketsComentados = temTickets && !soLocal && (comentou || comentado);
  const depoisDoComentario = ticketsComentados ? `; ${JA_COMENTADO}` : '; nada foi apagado';

  // Fase 3, sob a trava (com espera longa: os tickets já podem ter o comentário): reconfere, remove worktree e
  // ramo, grava o histórico e tira o registro.
  let dentroDaFase3 = false;
  let fase3;
  try {
    fase3 = await comTrava(dirEstado, 'frentes', async () => {
      dentroDaFase3 = true;
      const relida = lerFrente(dirEstado, frente.nome);
      if (!relida || relida.id !== frente.id || !eDeste(relida) || relida.estado !== frente.estado) {
        tirarMarca();
        // A marca do comentário só vale para o mesmo id e o mesmo estado; senão é sobra, e o close seguinte confere
        // e comenta de novo.
        const valeAMarca = relida?.id === frente.id && relida.estado === frente.estado;
        if (!valeAMarca) apagarFechamento(dirEstado, frente.nome, frente.id);
        const depois = !ticketsComentados || valeAMarca ? depoisDoComentario : '; os tickets já receberam o comentário de fechamento deste close';
        throw recusa(`A frente ${frente.nome} mudou durante o fechamento (agora: ${relida ? `${relida.id}, ${relida.estado}` : 'sem registro'}).`,
          `rode ah board para ver como ela está${depois}`);
      }
      // Vale o registro relido (notas, dona e campos de extensão gravados no meio), com a reserva que a fase de rede decidiu.
      frente = { ...relida, reserva: frente.reserva };
      if (comentou) gravarFrente(dirEstado, frente);
      try {
        return await fecharSobTrava();
      } catch (e) {
        tirarMarca();
        throw e;
      }
    }, { esperaMs: esperaDaTrava, venceMs: 120000 });
  } catch (e) {
    if (!e?.travaPresa || dentroDaFase3) throw e;
    throw recusa(`${e.message}; o fechamento da frente ${frente.id} ${frente.nome} parou antes de remover o worktree.`,
      `${e.proximo}; depois rode ah close ${frente.nome} de novo${depoisDoComentario}`);
  }

  // Apaga o ramo da frente integrada pelo PR, depois da remoção do worktree dela. Só se o topo ainda é o do PR: um
  // commit pode ter entrado depois da reconferência. O branch -D recusa sozinho o ramo em uso, em rebase ou em bisect
  // noutro worktree. Devolve 'avancou' se o ramo ganhou commits depois do topo do PR, 'reescrito' se não contém mais
  // esse topo e tem commits que o PR não levou, ou null.
  // Limite: a leitura do topo e o branch -D não são um passo só. Sem o worktree da frente, só uma escrita à mão no
  // ramo (git branch -f, por exemplo) nesse instante escaparia da conferência.
  function apagarRamoDoPr(refRamo) {
    const { headRefOid, number } = prDoRamo;
    const curto = headRefOid.slice(0, 7);
    const agora = topoDe(refRamo);
    if (agora === headRefOid) {
      const d = g(['branch', '-D', '--', frente.ramo]);
      if (d.codigo !== 0) {
        amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo} (${(d.erro || d.saida || `código ${d.codigo}`).trim().split('\n')[0]}).\n`
          + `Faça: resolva o que o git descreve, confira que o topo ainda é ${curto} (git rev-parse ${frente.ramo}) e apague: git branch -D ${frente.ramo}\n`);
      }
      return null;
    }
    if (agora === '') {
      // Sumiu: nada a apagar. Existe e não se lê (ref quebrada, por exemplo): fica, com aviso. O `verify` sem valor
      // do update-ref só passa se a ref não existe, e não muda nada.
      const v = git(['update-ref', '--stdin'], { cwd: raiz, env, entrada: `verify ${refRamo}\n` });
      if (v.codigo !== 0) {
        amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo}: não consegui ler o topo dele depois da conferência do PR #${number} (${(v.erro || v.saida || `código ${v.codigo}`).trim().split('\n')[0]}).\n`
          + `Faça: resolva o que o git descreve (ou rode ah doctor), confira que o topo é ${curto} (git rev-parse ${frente.ramo}) e apague: git branch -D ${frente.ramo}\n`);
      }
      return null;
    }
    const novos = g(['log', '--format=%h %s', `${headRefOid}..${refRamo}`]).saida.split('\n').filter(Boolean);
    if (!novos.length) {
      amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo}: o topo dele mudou para ${agora.slice(0, 7)} depois da conferência do PR #${number}, e o ramo ficou.\n`
        + `Faça: confira o ramo (git log ${frente.ramo}) antes de apagá-lo.\n`);
      return null;
    }
    const lista = listaCortada(novos, 'commits').join('\n');
    if (g(['merge-base', '--is-ancestor', headRefOid, agora]).codigo !== 0) {
      amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo}: ele foi reescrito depois da conferência do PR #${number} e não contém mais o topo do PR (${curto}); estes commits dele não estão no PR:\n${lista}\n`
        + `Faça: confira o ramo (git log ${frente.ramo}) e integre o que o PR não levou (PR novo ou merge) antes de apagá-lo.\n`);
      return 'reescrito';
    }
    amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo}: ele ganhou commits depois da conferência do PR #${number}, e o PR não os levou:\n${lista}\n`
      + 'Faça: integre esses commits (PR novo ou merge) antes de apagar o ramo.\n');
    return 'avancou';
  }

  async function fecharSobTrava() {
    // Recusa daqui em diante: os tickets já podem ter o comentário de fechamento; o close seguinte não comenta de novo.
    const depois = depoisDoComentario;
    if (ramoAtual(raiz, env) !== base) throw foraDaBase(depois);
    // 4. Reconfere (os comentários demoram) e remove o worktree: depois daqui o que falhar vira aviso.
    const lidas = lerRefs(frente);
    // A referência do ramo remoto só conta se ainda aponta para o topo que o servidor confirmou na fase 2.
    const refs = { ...lidas, doServidor, temRamoRemoto: lidas.temRamoRemoto && Boolean(servidor?.oid) && topoDe(lidas.refRemoto) === servidor.oid };
    const { wt, temWt, refRamo, refRemoto, temRamo, temRamoRemoto } = refs;
    // O PR só vale se o topo do ramo ainda é o dele, conferido na fase 2.
    const peloPr = Boolean(prDoRamo) && temRamo && topoDe(refRamo) === prDoRamo.headRefOid;
    const novos = conferir(frente, refs, peloPr);
    if (novos.length) recusarProblemas(frente, novos, ticketsComentados ? `\n(${JA_COMENTADO})` : '');
    if (temWt) {
      // Nunca com --force: o remove simples já apaga os ignorados, e só falha com alteração ou arquivo novo, que
      // pode ser trabalho escrito depois da reconferência.
      const r = g(['worktree', 'remove', '--', wt]);
      if (r.codigo !== 0) {
        throw recusa(`O git não removeu o worktree ${wt}: ${(r.erro || r.saida || `código ${r.codigo}`).trim().split('\n')[0]} (apareceu alteração ou arquivo novo depois da conferência?)`,
          `confira o que apareceu (git -C ${wt} status), guarde ou apague e rode ah close de novo${depois}`);
      }
    } else {
      g(['worktree', 'prune']);
    }
    // O -D só vale se o topo do ramo, lido depois da remoção do worktree, ainda está na base ou no ref remoto que o
    // servidor confirmou. Com o
    // PR, só se o topo ainda é o dele (apagarRamoDoPr). O -d não serve: com upstream (o push -u do handoff), o git
    // compara o ramo com ele, e não com a base, e recusa o ramo integrado cujo upstream ficou atrás.
    const ancestral = ref => g(['merge-base', '--is-ancestor', refRamo, ref]).codigo === 0;
    const salvo = ancestral(`refs/heads/${base}`) || (temRamoRemoto && ancestral(refRemoto));
    let ramoDoPr = null;
    if (temRamo && peloPr) ramoDoPr = apagarRamoDoPr(refRamo);
    else if (temRamo && !salvo) {
      amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo}: o topo dele não está mais na ${base} nem no remoto.\n`
        + `Faça: confira o ramo (git log ${frente.ramo}) e, se o trabalho dele já foi integrado, apague: git branch -D ${frente.ramo}\n`);
    } else if (temRamo) {
      const r = g(['branch', '-D', '--', frente.ramo]);
      if (r.codigo !== 0) {
        amb.avisar(`Aviso: não apaguei o ramo ${frente.ramo} (${(r.erro || r.saida || `código ${r.codigo}`).trim().split('\n')[0]}).\n`
          + `Faça: resolva o que o git descreve, confira que git log ${base}..${frente.ramo} vem vazio e apague: git branch -D ${frente.ramo}\n`);
      }
    }

    // 5. Histórico (não no fechamento só local: a frente continua em outra máquina).
    const arquivo = path.join(raiz, ...ARQUIVO_DO_HISTORICO.split('/'));
    if (!soLocal) try {
      if (!linhaJaGravada(frente)) {
        const atual = fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : '';
        fs.mkdirSync(path.dirname(arquivo), { recursive: true });
        fs.writeFileSync(arquivo, `${atual}${atual === '' || atual.endsWith('\n') ? '' : '\n'}${linhaDoHistorico(frente, primeira, new Date())}\n`);
      }
      const a = g(['add', '--', ARQUIVO_DO_HISTORICO]);
      const c = a.codigo === 0 ? g(['commit', '-m', `docs(frentes): fecha ${frente.id} ${frente.nome}`, '--', ARQUIVO_DO_HISTORICO]) : a;
      const nada = c.codigo !== 0 && g(['status', '--porcelain', '--', ARQUIVO_DO_HISTORICO]).saida.trim() === '';
      if (c.codigo !== 0 && !nada) {
        amb.avisar(`Aviso: não consegui commitar o histórico (${(c.erro || c.saida).trim().split('\n')[0]}). Faça à mão: git -C ${raiz} commit ${ARQUIVO_DO_HISTORICO} -m "docs(frentes): fecha ${frente.id} ${frente.nome}"\n`);
      }
    } catch (e) {
      amb.avisar(`Aviso: não consegui gravar o histórico (${e.message}). Acrescente à mão ao fim de ${ARQUIVO_DO_HISTORICO} a linha: ${linhaDoHistorico(frente, primeira, new Date())}\n`);
    }

    // 6. Estado.
    removerFrente(dirEstado, frente.nome);
    apagarFechamento(dirEstado, frente.nome, frente.id);
    // O foco que apontava para a frente fechada passa para a frente mais nova que sobrou à sessão (ou nenhuma).
    const soltarFoco = s => {
      if (!s || (s.frente?.nome ?? s.frente) !== frente.nome) return;
      s.frente = frentesDa(listarFrentesTolerante(dirEstado).frentes, s.id).at(-1)?.nome ?? null;
      gravarSessao(dirEstado, s);
    };
    for (const id of new Set([amb.sessaoId, fase1.frente.dona, frente.dona].filter(Boolean))) soltarFoco(lerSessao(dirEstado, id));
    registrarEvento(dirEstado, { tipo: soLocal ? 'fechamento-local' : 'fechamento', sessao: amb.sessaoId, id: frente.id, nome: frente.nome, frente: frente.nome, aberta: frente.abertaEm, fechada: new Date().toISOString() });
    await reagir('depoisDeFechar', amb, { frente, dentroDaTrava: true, soLocal: Boolean(soLocal) });

    // Ramo apagado no servidor: não há o que apagar lá. A referência local antiga sai se o PR levou tudo o que
    // ela tem (o topo dela é o do PR); senão fica, com aviso, porque só ela guarda os commits a mais.
    if (servidor?.apagado) {
      if (lidas.temRamoRemoto && prDoRamo) {
        const daRef = topoDe(refRemoto);
        if (daRef === prDoRamo.headRefOid) apagarRefAntiga(frente, refRemoto, daRef);
        else {
          amb.avisar(`Aviso: a referência ${remoto}/${frente.ramo} desta máquina ficou: o ramo foi apagado no servidor, e ela tem commits que o PR #${prDoRamo.number} não levou; enquanto ela existir, o nome ${frente.nome} não abre de novo.\n`
            + `Faça: confira esses commits (git log ${prDoRamo.headRefOid.slice(0, 7)}..${remoto}/${frente.ramo}), guarde o que importa (git branch <nome-novo> ${remoto}/${frente.ramo}) e rode git branch -dr ${remoto}/${frente.ramo}\n`);
        }
      }
      return { remota: null, ramoDoPr };
    }
    // O ramo remoto sai depois da trava (rede); aqui só se decide, com as referências locais.
    if (!lidas.temRamoRemoto || soLocal) return { remota: null, ramoDoPr };
    const naBaseRemota = g(['merge-base', '--is-ancestor', refRemoto, `refs/remotes/${remoto}/${base}`]).codigo === 0;
    const naBaseLocal = !naBaseRemota && g(['merge-base', '--is-ancestor', refRemoto, `refs/heads/${base}`]).codigo === 0;
    const topo = topoDe(refRemoto);
    return { remota: { naBaseRemota, naBaseLocal, topo }, ramoDoPr };
  }

  // Fora da trava: o ramo remoto da frente integrada (o handoff o empurra) sai também, senão o nome fica preso no
  // open. Sai quando o topo dele está contido em <remoto>/<base> (a referência de acompanhamento, sem fetch novo: o
  // trabalho já está no remoto) e não avançou lá (lease no topo conhecido). Contido só na base local: fica, com
  // aviso. Fora das duas, sai quando um PR integrado na base termina no topo dele (conferido no GitHub, ou o da
  // fase 2); senão fica, com aviso. Nunca recusa.
  const { remota } = fase3;
  let prDoRemoto = null;
  let semConferir = null;
  if (remota && !remota.naBaseRemota && !remota.naBaseLocal) {
    if (prDoRamo?.headRefOid === remota.topo) prDoRemoto = prDoRamo;
    else {
      const r = prsIntegrados(frente.ramo, base, oGh);
      prDoRemoto = r.prs?.find(p => p.headRefOid === remota.topo) ?? null;
      semConferir = r.falha ?? null;
    }
  }
  const seJaApagado = ` (se o git responder que o ramo não existe no servidor, ele já foi apagado lá: git branch -dr ${remoto}/${frente.ramo})`;
  if (remota?.naBaseRemota || prDoRemoto) {
    const r = apagarRamoNoServidor(remoto, frente.ramo, remota.topo, oServidor);
    // O ramo pode já não existir no servidor (o GitHub o apaga depois do merge do PR), só com a referência desta
    // máquina. O trabalho dela está integrado (por isso o push): ela sai, sem aviso.
    if (r.jaApagado) apagarRefAntiga(frente, `refs/remotes/${remoto}/${frente.ramo}`, remota.topo);
    else if (r.falha) {
      amb.avisar(`Aviso: não apaguei o ramo remoto ${frente.ramo} (${r.falha}); enquanto ele existir, o nome ${frente.nome} não abre de novo.\n`
        + `Faça: git fetch ${remoto}, confira que git log ${remoto}/${base}..${remoto}/${frente.ramo} vem vazio (nada fora da ${base}) e apague: git push ${remoto} --delete ${frente.ramo}${seJaApagado}\n`);
    }
  } else if (remota?.naBaseLocal) {
    amb.avisar(`Aviso: o ramo remoto ${frente.ramo} ficou porque a ${base} ainda não foi enviada (o trabalho dele está só na ${base} local); enquanto ele existir, o nome ${frente.nome} não abre de novo.\n`
      + `Faça: git push ${remoto} ${base} e depois git push ${remoto} --delete ${frente.ramo}${seJaApagado}\n`);
  } else if (semConferir) {
    amb.avisar(`Aviso: não apaguei o ramo remoto ${frente.ramo}: o topo dele não está na ${base}, e não consegui conferir no GitHub se um PR integrado termina nele (${semConferir}); enquanto ele existir, o nome ${frente.nome} não abre de novo.\n`
      + `Faça: resolva o que o gh descreve; se o trabalho dele já foi integrado, apague: git push ${remoto} --delete ${frente.ramo}\n`);
  } else if (remota) {
    amb.avisar(`Aviso: o ramo remoto ${frente.ramo} ficou: o topo dele não está na ${base}, e nenhum PR integrado na ${base} termina nele; enquanto ele existir, o nome ${frente.nome} não abre de novo.\n`
      + `Faça: se o trabalho dele já foi integrado, apague: git push ${remoto} --delete ${frente.ramo}\n`);
  }

  // 7. Saída.
  if (soLocal) {
    amb.escrever(`Registro local da frente ${frente.id} ${frente.nome} fechado: ${soLocal}. ${nosTickets}, e o histórico não mudou.\n`);
    return 0;
  }
  amb.escrever(`Frente ${frente.id} ${frente.nome} fechada.\n`);
  const pr = prDoRamo ?? prDoRemoto;
  if (pr) {
    const ate = `O PR #${pr.number} integrou o ramo ${frente.ramo} na ${base} até ${pr.headRefOid.slice(0, 7)}`;
    amb.escrever(fase3.ramoDoPr === 'avancou' ? `${ate}; os commits depois dele ficaram no ramo.\n`
      : fase3.ramoDoPr === 'reescrito' ? `${ate}; o ramo foi reescrito depois e ficou, com commits que o PR não levou.\n`
        : `O PR #${pr.number} integrou o ramo ${frente.ramo} na ${base}.\n`);
    const commit = pr.mergeCommit?.oid;
    if (/^[0-9a-f]{40}$/.test(commit ?? '') && g(['merge-base', '--is-ancestor', commit, `refs/heads/${base}`]).codigo !== 0) {
      amb.escrever(`A ${base} local ainda não tem o commit do PR; antes do push, traga-o: git pull ${remoto} ${base}\n`);
    }
  }
  if (daEncerrada && frente.estado === 'passada') {
    const por = !frente.passadaPor ? ''
      : frente.passadaPor === 'continuacao-sem-vinculo' ? ' numa continuação de sessão sem vínculo'
        : ` pela sessão ${idCurto(frente.passadaPor)}`;
    amb.escrever(`A frente estava passada${por}, sem dona; esta sessão a fechou.\n`);
  } else if (daEncerrada) {
    const como = vidaDaDona?.estado === 'morta' ? `que não está viva (${vidaDaDona.motivo})` : 'já encerrada';
    amb.escrever(`A frente era da sessão ${fase1.frente.dona ?? '(sem dona)'}, ${como}; esta sessão a fechou.\n`);
  }
  if (temRemoto) amb.escrever(`Falta: git push ${remoto} ${base}\n`);
  return 0;
}
