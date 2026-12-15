import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { sinalNoGrupo } from './arvore.mjs';
import { ErroDeUso } from './caminhos.mjs';

// Executa o git com lista de argumentos (sem shell). Nunca lança. Processo que não rodou
// ou que morreu por sinal (status nulo, inclusive pelo `timeoutMs`) sai com código 127. `entrada` vai no stdin.
// Com prazo, o git nasce em grupo de processos próprio (POSIX), e o prazo encerra o grupo: o ssh e o auxiliar de
// https que ele chama continuariam vivos depois dele. Fora do grupo do terminal, o ssh também não pede frase-senha.
// Limite: o Ctrl+C no terminal encerra o ah, e não esse grupo, que fica sem prazo.
export function git(args, { cwd, env, timeoutMs, entrada } = {}) {
  const r = spawnSync('git', args, {
    cwd, env: env ?? process.env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
    ...(timeoutMs ? { timeout: Math.ceil(timeoutMs), detached: process.platform !== 'win32' } : {}),
    ...(entrada !== undefined ? { input: entrada } : {}),
  });
  if (timeoutMs && (r.error || r.status == null)) sinalNoGrupo(r.pid, 'SIGKILL');
  if (r.error) return { codigo: 127, saida: '', erro: String(r.error.message ?? r.error), ...(r.error.code === 'ETIMEDOUT' ? { semResposta: true } : {}) };
  if (r.status == null) return { codigo: 127, saida: r.stdout ?? '', erro: r.stderr || `o git morreu (${r.signal ?? 'sem código'})` };
  return { codigo: r.status, saida: r.stdout ?? '', erro: r.stderr ?? '' };
}

export function ramoAtual(cwd, env) {
  const r = git(['symbolic-ref', '--short', '-q', 'HEAD'], { cwd, env });
  return r.codigo === 0 ? r.saida.trim() : null;
}

export function topoDe(cwd, env) {
  const r = git(['rev-parse', '--show-toplevel'], { cwd, env });
  return r.codigo === 0 ? r.saida.trim() : null;
}

export function limpo(cwd, env) {
  const r = git(['status', '--porcelain'], { cwd, env });
  return r.codigo === 0 && r.saida.trim() === '';
}

export function existeRamo(cwd, ramo, { remoto = false, env } = {}) {
  const ref = remoto ? `refs/remotes/${remoto === true ? 'origin' : remoto}/${ramo}` : `refs/heads/${ramo}`;
  return git(['show-ref', '--verify', '--quiet', ref], { cwd, env }).codigo === 0;
}

// Prazo das consultas ao servidor e do push que apaga um ramo lá: rede travada não segura o comando.
// Fixo, sem troca por variável de ambiente (decisão do autor em 15/12/2026).
export const PRAZO_DA_CONSULTA_MS = 20000;
// O que falta quando o git falha por credencial; entra no `Faça:` das chamadas de rede.
export const CREDENCIAL_GUARDADA = 'o ah roda o git sem pedir senha no terminal, e a credencial precisa estar guardada: gh auth setup-git no https, ssh-add no ssh';

// As chamadas de rede que o harness faz sozinho: sem credencial guardada, o git falha na hora, em vez de esperar no
// terminal um nome de usuário ou uma senha que o agente não digita. O prazo conta a chamada inteira, e não o silêncio:
// `semResposta` pode ser um servidor mudo ou só lento.
export function gitDeRede(args, { cwd, env, timeoutMs } = {}) {
  const r = git(args, { cwd, env: { ...(env ?? process.env), GIT_TERMINAL_PROMPT: '0' }, timeoutMs });
  return r.semResposta ? { ...r, erro: `o git não terminou em ${String(timeoutMs / 1000).replace('.', ',')} s (servidor lento ou sem resposta)` } : r;
}

// A linha que diz a causa do erro do git: a da referência recusada no push, ou a primeira que não é aviso nem endereço
// do push. A causa do ssh e a do pre-push vêm antes da frase genérica do git (`fatal: Could not read from remote…`).
export function linhaDoErro(r) {
  const linhas = (r.erro || r.saida || `código ${r.codigo}`).split('\n').filter(l => l.trim() !== '');
  const linha = linhas.find(l => l.startsWith(' ! [')) ?? linhas.find(l => !/^(warning:|to |para |@@@)/i.test(l)) ?? linhas[0];
  return (linha ?? `código ${r.codigo}`).trim().slice(0, 200);
}

// Os ramos do servidor do remoto, perguntados agora (`git ls-remote`), e não lidos das referências locais, que podem
// ser antigas. Devolve `{ ramos }` (Map do nome para o topo) ou `{ falha }` se a consulta não rodou. `ramo`: só ele.
export function ramosNoServidor(remoto, { cwd, env, timeoutMs, ramo = '*' } = {}) {
  // LC_ALL=C: as mensagens do git saem em inglês, como nas extensões, e não mudam com a máquina.
  const r = gitDeRede(['ls-remote', '--', remoto, `refs/heads/${ramo}`], { cwd, env: { ...(env ?? process.env), LC_ALL: 'C' }, timeoutMs });
  if (r.codigo !== 0) return { falha: linhaDoErro(r) };
  // O padrão do ls-remote casa pelo fim do nome: só contam as linhas que começam por refs/heads/.
  const linhas = r.saida.split('\n').map(l => l.split('\t')).filter(([, nome]) => nome?.startsWith('refs/heads/'));
  return { ramos: new Map(linhas.map(([oid, nome]) => [nome.slice('refs/heads/'.length), oid])) };
}

// O topo de um ramo no servidor: `{ oid }` (null se o ramo não existe lá) ou `{ falha }`.
export function ramoNoServidor(remoto, ramo, opcoes = {}) {
  const { ramos, falha } = ramosNoServidor(remoto, { ...opcoes, ramo });
  return falha ? { falha } : { oid: ramos.get(ramo) ?? null };
}

// Apaga o ramo no servidor, só se ele ainda está em `topo`. Devolve `{}`, `{ jaApagado: true }` (o ramo já não
// existia lá) ou `{ falha }`. Sem resposta no prazo, não pergunta de novo: a espera dobraria.
export function apagarRamoNoServidor(remoto, ramo, topo, opcoes = {}) {
  const r = gitDeRede(['push', `--force-with-lease=refs/heads/${ramo}:${topo}`, remoto, '--delete', ramo], opcoes);
  if (r.codigo === 0) return {};
  if (!r.semResposta && ramoNoServidor(remoto, ramo, opcoes).oid === null) return { jaApagado: true };
  return { falha: linhaDoErro(r) };
}

const OPERACOES = [['rebase-merge', 'rebase'], ['rebase-apply', 'rebase'], ['MERGE_HEAD', 'merge'], ['CHERRY_PICK_HEAD', 'cherry-pick'], ['BISECT_LOG', 'bisect']];
// Como terminar ou abortar cada operação.
export const SAIDA_DA_OPERACAO = {
  rebase: 'git rebase --continue (ou git rebase --abort)',
  merge: 'git commit para terminar o merge (ou git merge --abort)',
  'cherry-pick': 'git cherry-pick --continue (ou git cherry-pick --abort)',
  bisect: 'git bisect reset',
};

// Operação do git em andamento no worktree (`rebase`, `merge`, `cherry-pick`, `bisect`) ou null; o caminho de cada
// marca vem de `git rev-parse --git-path`, resolvido no próprio worktree.
export function operacaoEmAndamento(wt, env) {
  for (const [arquivo, nome] of OPERACOES) {
    const r = git(['rev-parse', '--git-path', arquivo], { cwd: wt, env });
    if (r.codigo !== 0) continue;
    if (fs.existsSync(path.resolve(wt, r.saida.trim()))) return nome;
  }
  return null;
}

// Operação em andamento ou worktree fora do ramo da frente: a recusa (com `comando` na saída) ou null.
// A operação vem antes: com conflito, mandar commitar as alterações concluiria a operação com os marcadores.
export function recusaDoWorktree(frente, wt, env, comando) {
  const op = operacaoEmAndamento(wt, env);
  if (op) {
    return new ErroDeUso(`O worktree ${wt} tem um ${op} em andamento.\nPróximo passo: termine ou aborte a operação no worktree (${SAIDA_DA_OPERACAO[op]}) e rode ${comando} de novo`);
  }
  const ramo = ramoAtual(wt, env);
  if (ramo !== frente.ramo) {
    return new ErroDeUso(`O worktree ${wt} está fora do ramo ${frente.ramo} (${ramo ? `no ramo ${ramo}` : 'HEAD solto'}).\n`
      + `Próximo passo: volte ao ramo da frente (git -C ${wt} switch ${frente.ramo}), trazendo para ele os commits que fez fora (git cherry-pick ou git merge), e rode ${comando} de novo`);
  }
  return null;
}
