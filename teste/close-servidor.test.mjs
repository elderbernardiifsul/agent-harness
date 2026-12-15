// O ramo remoto só guarda os commits da frente se o servidor confirma que ele existe. A referência local
// `origin/<ramo>` fica antiga quando o ramo é apagado no servidor e ninguém roda `git fetch --prune`. Quando só ela
// guarda commits do ramo fora da base, o close consulta o servidor (`git ls-remote`), fora da trava do estado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { criarProjeto, outraMaquina } from './apoio/repo.mjs';

const RAMO = 'feature/carrinho';
const REF_LOCAL = `refs/remotes/origin/${RAMO}`;
const dirDe = p => path.join(p.estado, 'loja');
const arquivoDaFrente = p => path.join(dirDe(p), 'frentes', 'carrinho.json');
const lerF = p => JSON.parse(fs.readFileSync(arquivoDaFrente(p), 'utf8'));
const comentarios = p => p.ghChamadas().filter(c => c.argv[0] === 'issue' && c.argv[1] === 'comment');
const topoDe = (p, ref) => p.git(['rev-parse', ref]).saida.trim();
const temRamo = p => /feature\/carrinho/.test(p.git(['branch', '--list']).saida);
const temRefLocal = p => p.git(['show-ref', '--verify', '--quiet', REF_LOCAL]).codigo === 0;
const temRamoNoServidor = p => p.git(['--git-dir', p.remoto, 'show-ref', '--verify', '--quiet', `refs/heads/${RAMO}`]).codigo === 0;
const commitar = (p, wt, arquivo, msg) => {
  fs.writeFileSync(path.join(wt, arquivo), arquivo);
  p.git(['add', arquivo], { cwd: wt });
  assert.equal(p.git(['commit', '-m', msg], { cwd: wt }).codigo, 0);
  return topoDe(p, RAMO);
};

// Frente carrinho (ticket #1) com um commit, empurrada para o remoto.
function comFrente() {
  const p = criarProjeto();
  assert.equal(p.ah(['open', 'carrinho', '--tickets', '1']).codigo, 0);
  const wt = lerF(p).worktree;
  commitar(p, wt, 'a.txt', 'feat: a');
  assert.equal(p.git(['push', '-u', 'origin', RAMO], { cwd: wt }).codigo, 0);
  return { p, wt };
}

// O ramo some do servidor, e esta máquina não roda o fetch --prune: a referência local fica.
const apagarNoServidor = p => {
  assert.equal(p.git(['--git-dir', p.remoto, 'update-ref', '-d', `refs/heads/${RAMO}`]).codigo, 0);
  assert.equal(temRefLocal(p), true);
};

// O squash do GitHub: um commit novo na develop com o conteúdo de `ref`, enviado ao remoto; a develop local volta
// para antes dele (o desenvolvedor ainda não trouxe o squash).
function squash(p, ref = RAMO) {
  assert.equal(p.git(['merge', '--squash', ref]).codigo, 0);
  assert.equal(p.git(['commit', '-m', 'feat: a (#12)']).codigo, 0);
  const commit = topoDe(p, 'HEAD');
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  assert.equal(p.git(['reset', '--hard', 'HEAD~1']).codigo, 0);
  return commit;
}
const pr = (p, topo, commit) => p.ghPrs([{
  number: 12, headRefName: RAMO, headRefOid: topo, baseRefName: 'develop', state: 'MERGED', mergedAt: new Date().toISOString(),
  mergeCommit: { oid: commit },
}]);

const nadaMudou = (p, wt) => {
  assert.ok(fs.existsSync(wt));
  assert.equal(temRamo(p), true);
  assert.equal(lerF(p).fechando, undefined);
  assert.equal(comentarios(p).length, 1);
};

test('ramo apagado no servidor sem integração, com a referência local antiga: recusa, e depois do push o close passa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  apagarNoServidor(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /commits do ramo feature\/carrinho que não estão na develop nem no remoto \(1\), porque o ramo foi apagado no servidor \(a referência origin\/feature\/carrinho desta máquina é antiga\), e o GitHub não tem PR do ramo integrado na develop; saída: se a frente não foi integrada, git merge --no-ff feature\/carrinho na develop, ou git push -u origin feature\/carrinho/);
  assert.match(r.erro, /feat: a/);
  nadaMudou(p, wt);
  assert.equal(p.git(['push', '-u', 'origin', RAMO], { cwd: wt }).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
  assert.equal(temRamo(p), false);
});

test('ramo apagado no servidor depois do PR, sem fetch --prune: fecha pelo PR, a referência antiga sai e o nome abre de novo', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const topo = topoDe(p, RAMO);
  pr(p, topo, squash(p));
  apagarNoServidor(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Frente as-1 carrinho fechada\.\nO PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
  assert.ok(!fs.existsSync(wt));
  assert.equal(temRamo(p), false);
  assert.equal(temRefLocal(p), false);
  assert.doesNotMatch(r.erro, /ramo remoto|referência/);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
});

test('referência antiga com commit que o PR não levou: o close fecha pelo PR, e ela fica, com aviso', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, RAMO);
  // Um commit que só a referência local do ramo remoto guarda: empurrado, e o ramo local volta para antes dele.
  const aMais = commitar(p, wt, 'b.txt', 'feat: b de outra máquina');
  assert.equal(p.git(['push', 'origin', RAMO], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['reset', '--hard', doPr], { cwd: wt }).codigo, 0);
  pr(p, doPr, squash(p));
  apagarNoServidor(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\./);
  assert.equal(temRamo(p), false);
  assert.equal(topoDe(p, REF_LOCAL), aMais);
  assert.match(r.erro, new RegExp(`Aviso: a referência origin/feature/carrinho desta máquina ficou: o ramo foi apagado no servidor, e ela tem commits que o PR #12 não levou; enquanto ela existir, o nome carrinho não abre de novo\\.\\nFaça: confira esses commits \\(git log ${doPr.slice(0, 7)}\\.\\.origin/feature/carrinho\\), guarde o que importa \\(git branch <nome-novo> origin/feature/carrinho\\) e rode git fetch --prune origin`));
});

test('servidor fora do alcance com os commits só no ramo remoto: recusa, e com o servidor de volta o close passa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['remote', 'set-url', 'origin', path.join(path.dirname(p.raiz), 'nao-existe.git')]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /^Recusado: Não fechei carrinho: há commits do ramo feature\/carrinho que não estão na develop, e não consegui conferir no servidor se o ramo remoto, que os guardaria, ainda existe \(.+\)\.\nFaça: resolva o que o git descreve \(rede, acesso ao remoto origin; o ah close não pede senha no terminal, e a credencial do git precisa estar guardada: gh auth setup-git\) e repita ah close carrinho; nada foi apagado/m);
  nadaMudou(p, wt);
  assert.equal(p.git(['remote', 'set-url', 'origin', p.remoto]).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
  assert.equal(temRamo(p), false);
});

test('ramo remoto com outro topo no servidor: recusa e manda o fetch; depois dele o close passa', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const antigo = topoDe(p, RAMO);
  // Outra máquina empurrou um commit a mais; aqui, o ramo e a referência local continuam no topo antigo.
  const novo = commitar(p, wt, 'b.txt', 'feat: b de outra máquina');
  assert.equal(p.git(['push', 'origin', RAMO], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['reset', '--hard', antigo], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['update-ref', REF_LOCAL, antigo]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, new RegExp(`^Recusado: Não fechei carrinho: o ramo feature/carrinho mudou no servidor \\(topo ${novo.slice(0, 7)}\\), e a referência origin/feature/carrinho desta máquina ficou em ${antigo.slice(0, 7)}\\.\\nFaça: traga o ramo do servidor \\(git fetch origin\\) e repita ah close carrinho; nada foi apagado`, 'm'));
  nadaMudou(p, wt);
  assert.equal(p.git(['fetch', 'origin']).codigo, 0);
  const s = p.ah(['close']);
  assert.equal(s.codigo, 0, s.erro);
  assert.equal(temRamo(p), false);
  assert.equal(temRamoNoServidor(p), true);
});

test('frente integrada na base local fecha sem consultar o servidor', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', RAMO, '-m', 'merge']).codigo, 0);
  assert.equal(p.git(['remote', 'set-url', 'origin', path.join(path.dirname(p.raiz), 'nao-existe.git')]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(temRamo(p), false);
  // Sem consulta, nenhuma falha de rede aparece; o único aviso é o da develop ainda não enviada.
  assert.doesNotMatch(r.erro, /não consegui/);
  assert.equal(r.erro.match(/^Aviso:/gm).length, 1);
  assert.match(r.erro, /^Aviso: o ramo remoto feature\/carrinho ficou porque a develop ainda não foi enviada/m);
});

test('a consulta ao servidor roda fora da trava do estado', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  const gitReal = ['/usr/bin/git', '/bin/git', '/usr/local/bin/git'].find(c => fs.existsSync(c));
  assert.ok(gitReal);
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  const trava = path.join(dirDe(p), 'travas', 'frentes', 'dono.json');
  const espia = path.join(dir, 'consultas');
  fs.writeFileSync(path.join(dir, 'git'),
    `#!/bin/sh\nif [ "$1" = ls-remote ]; then if [ -e "${trava}" ]; then echo presa >> "${espia}"; else echo livre >> "${espia}"; fi; fi\nexec ${gitReal} "$@"\n`, { mode: 0o755 });
  const r = p.ah(['close'], { env: { PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(fs.readFileSync(espia, 'utf8'), 'livre\n');
});

test('ramo todo na base, apagado no servidor depois do merge do PR, sem fetch --prune: fecha sem aviso, e a referência antiga sai', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', RAMO, '-m', 'merge']).codigo, 0);
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  apagarNoServidor(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.doesNotMatch(r.erro, /ramo remoto|referência/);
  assert.equal(temRefLocal(p), false);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
});

test('ramo apagado no servidor, com commit local que o PR não levou: a recusa não manda o --force-with-lease', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, RAMO);
  pr(p, doPr, squash(p));
  apagarNoServidor(p);
  commitar(p, wt, 'b.txt', 'feat: b só daqui');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /commits do ramo feature\/carrinho que o PR #12, integrado na develop, não levou \(1\)/);
  assert.match(r.erro, /depois integre o ramo \(PR novo ou merge\) e repita ah close/);
  assert.doesNotMatch(r.erro, /force-with-lease/);
  assert.match(r.erro, /feat: b só daqui/);
  assert.doesNotMatch(r.erro, /feat: a$/m);
});

test('ramo apagado no servidor sem integração, com um commit na referência antiga e outro só local: a recusa conta os dois', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  apagarNoServidor(p);
  commitar(p, wt, 'b.txt', 'feat: b só daqui');
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /nem no remoto \(2\), porque o ramo foi apagado no servidor/);
  assert.match(r.erro, /feat: a$/m);
  assert.match(r.erro, /feat: b só daqui/);
  nadaMudou(p, wt);
});

test('o ramo avança para a referência antiga entre a consulta e a última fase: recusa, e o ramo fica', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  const doPr = topoDe(p, RAMO);
  const aMais = commitar(p, wt, 'b.txt', 'feat: b de outra máquina');
  assert.equal(p.git(['push', 'origin', RAMO], { cwd: wt }).codigo, 0);
  assert.equal(p.git(['reset', '--hard', doPr], { cwd: wt }).codigo, 0);
  pr(p, doPr, squash(p));
  apagarNoServidor(p);
  // Logo depois da consulta ao servidor, o ramo local avança para o commit que só a referência antiga guarda.
  const gitReal = ['/usr/bin/git', '/bin/git', '/usr/local/bin/git'].find(c => fs.existsSync(c));
  assert.ok(gitReal);
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  fs.writeFileSync(path.join(dir, 'git'),
    `#!/bin/sh\nif [ "$1" = ls-remote ]; then ${gitReal} "$@"; c=$?; ${gitReal} -C "${wt}" merge -q --ff-only origin/${RAMO} >/dev/null 2>&1; exit $c; fi\nexec ${gitReal} "$@"\n`, { mode: 0o755 });
  const r = p.ah(['close'], { env: { PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /commits do ramo feature\/carrinho que não estão na develop nem no remoto \(2\)/);
  assert.equal(topoDe(p, RAMO), aMais);
  assert.ok(fs.existsSync(wt));
});

test('a consulta ao servidor e o push que apaga o ramo remoto rodam sem pedido de senha no terminal', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  pr(p, topoDe(p, RAMO), squash(p));
  const gitReal = ['/usr/bin/git', '/bin/git', '/usr/local/bin/git'].find(c => fs.existsSync(c));
  assert.ok(gitReal);
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  const espia = path.join(dir, 'rede');
  fs.writeFileSync(path.join(dir, 'git'),
    `#!/bin/sh\nif [ "$1" = ls-remote ] || [ "$1" = push ]; then echo "$1 \${GIT_TERMINAL_PROMPT:-ligado}" >> "${espia}"; fi\nexec ${gitReal} "$@"\n`, { mode: 0o755 });
  const env = { PATH: `${dir}${path.delimiter}${process.env.PATH}`, GIT_TERMINAL_PROMPT: undefined };
  const r = p.ah(['close'], { env });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(fs.readFileSync(espia, 'utf8'), 'ls-remote 0\npush 0\n');
  assert.equal(temRamoNoServidor(p), false);
});

test('develop ainda não enviada e ramo já apagado no servidor: o aviso diz o que fazer quando o push --delete falha', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', RAMO, '-m', 'merge']).codigo, 0);
  apagarNoServidor(p);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.erro, /Aviso: o ramo remoto feature\/carrinho ficou porque a develop ainda não foi enviada \(o trabalho dele está só na develop local\); enquanto ele existir, o nome carrinho não abre de novo\.\nFaça: git push origin develop e depois git push origin --delete feature\/carrinho \(se o git responder que o ramo não existe no servidor, ele já foi apagado lá: git fetch --prune origin\)\n/);
  // O que o aviso manda, na ordem: o push --delete falha, e o fetch --prune tira a referência antiga.
  assert.equal(p.git(['push', 'origin', 'develop']).codigo, 0);
  const d = p.git(['push', 'origin', '--delete', RAMO]);
  assert.notEqual(d.codigo, 0);
  assert.equal(p.git(['fetch', '--prune', 'origin']).codigo, 0);
  assert.equal(temRefLocal(p), false);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
});

test('frente passada, com o ramo apagado no servidor depois do PR e a referência antiga: fecha pelo PR, e a referência sai', t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.ah(['handoff']).codigo, 0);
  pr(p, topoDe(p, RAMO), squash(p));
  apagarNoServidor(p);
  const r = p.ah(['close', 'carrinho'], { env: { AH_SESSAO: 'sessao-teste-0002' } });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Frente as-1 carrinho fechada\.\nO PR #12 integrou o ramo feature\/carrinho na develop\.\n/);
  assert.equal(temRamo(p), false);
  assert.equal(temRefLocal(p), false);
});

test('frente passada que outra máquina retomou, com o ramo apagado no servidor depois do PR: fecha só o registro local, e a referência sai', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.ah(['handoff']).codigo, 0);
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  assert.equal(q.ah(['open', 'carrinho']).codigo, 0);
  pr(p, topoDe(p, RAMO), squash(p));
  apagarNoServidor(p);
  const antes = p.ghTicket(1);
  const r = p.ah(['close', 'carrinho'], { env: { AH_SESSAO: 'sessao-teste-0002' } });
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /Registro local da frente as-1 carrinho fechado: a frente as-1 está ativa com @carla-dias em outra máquina\. Não comentei nem mexi nos tickets/);
  assert.deepEqual(p.ghTicket(1), antes);
  assert.ok(!fs.existsSync(wt));
  assert.equal(temRamo(p), false);
  assert.equal(temRefLocal(p), false);
});

test('frente passada que outra máquina retomou, com o ramo apagado no servidor sem integração: recusa, e nada sai desta máquina', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.ah(['handoff']).codigo, 0);
  const q = outraMaquina(p, { sessao: 'sessao-c-0003', login: 'carla-dias', sigla: 'cd' });
  t.after(() => q.limpar());
  assert.equal(q.ah(['open', 'carrinho']).codigo, 0);
  apagarNoServidor(p);
  const antes = p.ghTicket(1);
  const r = p.ah(['close', 'carrinho'], { env: { AH_SESSAO: 'sessao-teste-0002' } });
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /nem no remoto \(1\), porque o ramo foi apagado no servidor \(a referência origin\/feature\/carrinho desta máquina é antiga\), e o GitHub não tem PR do ramo integrado na develop/);
  assert.deepEqual(p.ghTicket(1), antes);
  assert.ok(fs.existsSync(wt));
  assert.equal(temRamo(p), true);
  assert.equal(temRefLocal(p), true);
});

test('frente sem worktree, com o ramo apagado no servidor depois do PR: fecha pelo PR, e o nome abre de novo', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  pr(p, topoDe(p, RAMO), squash(p));
  apagarNoServidor(p);
  assert.equal(p.git(['worktree', 'remove', wt]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /O PR #12 integrou o ramo feature\/carrinho na develop\./);
  assert.equal(temRamo(p), false);
  assert.equal(temRefLocal(p), false);
  const o = p.ah(['open', 'carrinho']);
  assert.equal(o.codigo, 0, o.erro);
});

test('frente sem worktree, com o ramo apagado no servidor sem integração: recusa, e o ramo local fica', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  apagarNoServidor(p);
  assert.equal(p.git(['worktree', 'remove', wt]).codigo, 0);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /nem no remoto \(1\), porque o ramo foi apagado no servidor/);
  assert.equal(temRamo(p), true);
  assert.equal(lerF(p).fechando, undefined);
  assert.equal(comentarios(p).length, 1);
});

test('ramo apagado no servidor e o gh falhando na conferência do PR: a recusa traz os dois motivos, e nada muda', t => {
  const { p, wt } = comFrente();
  t.after(() => p.limpar());
  pr(p, topoDe(p, RAMO), squash(p));
  apagarNoServidor(p);
  p.ghResponder([{ prefixo: ['pr', 'list'], codigo: 1, erro: 'error connecting to api.github.com\n' }]);
  const r = p.ah(['close']);
  assert.equal(r.codigo, 1, r.saida);
  assert.match(r.erro, /nem no remoto \(1\), porque o ramo foi apagado no servidor \(a referência origin\/feature\/carrinho desta máquina é antiga\), e não consegui conferir no GitHub se um PR integrado os levou \(error connecting to api\.github\.com\); saída: resolva o que o gh descreve \(rede, gh auth login\) e repita ah close/);
  nadaMudou(p, wt);
  assert.equal(temRefLocal(p), true);
});

test('frente integrada na base local, com a develop ainda não enviada: o close não chama a rede pelo git', { skip: process.platform === 'win32' ? 'git de ensaio em sh' : false }, t => {
  const { p } = comFrente();
  t.after(() => p.limpar());
  assert.equal(p.git(['merge', '--no-ff', RAMO, '-m', 'merge']).codigo, 0);
  const gitReal = ['/usr/bin/git', '/bin/git', '/usr/local/bin/git'].find(c => fs.existsSync(c));
  assert.ok(gitReal);
  const dir = fs.mkdtempSync(path.join(path.dirname(p.raiz), 'git-espia-'));
  const espia = path.join(dir, 'rede');
  fs.writeFileSync(path.join(dir, 'git'),
    `#!/bin/sh\ncase "$1" in ls-remote|push|fetch|pull) echo "$1" >> "${espia}";; esac\nexec ${gitReal} "$@"\n`, { mode: 0o755 });
  const r = p.ah(['close'], { env: { PATH: `${dir}${path.delimiter}${process.env.PATH}` } });
  assert.equal(r.codigo, 0, r.erro);
  assert.equal(fs.existsSync(espia), false);
});
