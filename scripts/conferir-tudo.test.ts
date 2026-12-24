// Testa o gancho .claude/hooks/antes-do-pr.mjs e a lista de scripts/conferir-tudo.mjs.
// O gancho é rodado de verdade (como o Claude Code o roda: um JSON na entrada, o código de
// saída e o stderr como resposta), dentro de um repositório git de mentira.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { load } from "js-yaml";
import { afterEach, describe, expect, it } from "vitest";

const RAIZ = join(import.meta.dirname, "..");
const GANCHO = join(RAIZ, ".claude", "hooks", "antes-do-pr.mjs");
const SCRIPT = join(RAIZ, "scripts", "conferir-tudo.mjs");
const FRASE = "rode npm run conferir antes de abrir o PR";

const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const pastas: string[] = [];
afterEach(() => {
  for (const p of pastas.splice(0)) rmSync(p, { recursive: true, force: true });
});

/** Um repositório de mentira, com um commit, o .gitignore da marca e a árvore limpa. */
function repositorio(): { pasta: string; marca: string; head: () => string } {
  const pasta = mkdtempSync(join(tmpdir(), "apud-gancho-"));
  pastas.push(pasta);
  const { marca } = JSON.parse(spawnSync("node", [SCRIPT, "--listar"], { encoding: "utf8" }).stdout) as { marca: string };
  git(pasta, "init", "-q");
  git(pasta, "config", "user.email", "teste@exemplo.com");
  git(pasta, "config", "user.name", "Teste");
  git(pasta, "config", "commit.gpgsign", "false");
  writeFileSync(join(pasta, ".gitignore"), `${marca}\n`);
  writeFileSync(join(pasta, "a.txt"), "um\n");
  git(pasta, "add", "-A");
  git(pasta, "commit", "-q", "-m", "primeiro");
  return { pasta, marca: join(pasta, marca), head: () => git(pasta, "rev-parse", "HEAD") };
}

/** Roda o gancho como o Claude Code roda. */
function gancho(comando: string, cwd: string, ferramenta = "Bash") {
  const r = spawnSync("node", [GANCHO], {
    input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: ferramenta, tool_input: { command: comando }, cwd }),
    encoding: "utf8",
  });
  return { codigo: r.status, erro: r.stderr };
}

describe("o gancho antes de abrir o PR", () => {
  it("deixa passar o que não é abrir PR, mesmo sem a marca", () => {
    const { pasta } = repositorio();
    for (const c of ["npm test", "git push -u origin minha-branch", "gh pr list", "gh pr view 12", 'gh pr list --search "pr create"']) {
      expect(gancho(c, pasta).codigo, c).toBe(0);
    }
  });

  it("não confunde falar em 'gh pr create' (mensagem de commit, echo) com abrir o PR", () => {
    const { pasta } = repositorio();
    expect(gancho('git commit -m "o gancho barra o gh pr create"', pasta).codigo).toBe(0);
    expect(gancho("echo gh pr create", pasta).codigo).toBe(0);
  });

  it("bloqueia o PR sem a marca, com a mensagem pedida", () => {
    const { pasta } = repositorio();
    const r = gancho('gh pr create --title "x" --body "y"', pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain(FRASE);
    expect(r.erro).toContain("não existe");
  });

  it("bloqueia a marca de outro commit", () => {
    const { pasta, marca, head } = repositorio();
    writeFileSync(marca, JSON.stringify({ commit: head() }));
    writeFileSync(join(pasta, "a.txt"), "dois\n");
    git(pasta, "commit", "-q", "-am", "segundo");
    const r = gancho("gh pr create", pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain(FRASE);
    expect(r.erro).toContain("outro commit");
  });

  it("bloqueia mudanças sem commit, mesmo com a marca do commit atual (arquivo mudado ou novo)", () => {
    const { pasta, marca, head } = repositorio();
    writeFileSync(marca, JSON.stringify({ commit: head() }));
    writeFileSync(join(pasta, "a.txt"), "mudou\n");
    let r = gancho("gh pr create", pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain(FRASE);
    expect(r.erro).toContain("sem commit");
    git(pasta, "checkout", "--", "a.txt");
    writeFileSync(join(pasta, "novo.txt"), "solto\n");
    r = gancho("gh pr create", pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain("novo.txt");
  });

  it("conta como mudança sem commit também o .apud de testes/artigos regravado", () => {
    const { pasta, marca, head } = repositorio();
    mkdirSync(join(pasta, "testes", "artigos", "um"), { recursive: true });
    writeFileSync(join(pasta, "testes", "artigos", "um", "a.apud"), "{}\n");
    git(pasta, "add", "-A");
    git(pasta, "commit", "-q", "-m", "artigo");
    writeFileSync(marca, JSON.stringify({ commit: head() }));
    expect(gancho("gh pr create", pasta).codigo).toBe(0);
    writeFileSync(join(pasta, "testes", "artigos", "um", "a.apud"), '{ "regravado": true }\n');
    const r = gancho("gh pr create", pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain("a.apud");
  });

  it("bloqueia a marca ilegível", () => {
    const { pasta, marca } = repositorio();
    writeFileSync(marca, "isto não é json");
    expect(gancho("gh pr create", pasta).codigo).toBe(2);
  });

  it("libera quando a marca é do commit atual e não há mudanças soltas", () => {
    const { pasta, marca, head } = repositorio();
    writeFileSync(marca, JSON.stringify({ commit: head() }));
    const r = gancho("gh pr create --title x", pasta);
    expect(r.codigo).toBe(0);
    expect(r.erro).toBe("");
  });

  it("bloqueia (e não libera) quando não consegue ler o git", () => {
    const pasta = mkdtempSync(join(tmpdir(), "apud-sem-git-"));
    pastas.push(pasta);
    const r = gancho("gh pr create", pasta);
    expect(r.codigo).toBe(2);
    expect(r.erro).toContain(FRASE);
  });

  it("pega as formas de escrever o comando, no Bash e no PowerShell", () => {
    const { pasta } = repositorio();
    const formas = [
      "gh pr create",
      "gh   pr   create --fill",
      "cd /algum/lugar && gh pr create --title x",
      "git push -u origin b; gh pr create",
      "git push -u origin b\ngh pr create --body-file corpo.md",
      "gh --repo apud-editor/apud pr create",
      "gh -R apud-editor/apud pr create",
      "GH_TOKEN=abc gh pr create",
      'bash -c "gh pr create --fill"',
      "echo $(gh pr create --fill)",
      "gh.exe pr create",
    ];
    for (const c of formas) {
      expect(gancho(c, pasta).codigo, c).toBe(2);
      expect(gancho(c, pasta, "PowerShell").codigo, `PowerShell: ${c}`).toBe(2);
    }
  });

  it("pega o PR aberto pela API (o jeito das sessões na nuvem, onde o gh pr create é recusado)", () => {
    const { pasta } = repositorio();
    const formas = [
      "gh api repos/apud-editor/apud/pulls -f title=x -f head=b -f base=main -f body=y",
      "gh api repos/apud-editor/apud/pulls -F body=@/tmp/corpo.md -f title=x -f head=b -f base=main",
      "gh api repos/{owner}/{repo}/pulls --method POST --input pr.json",
      "gh api -X POST repos/apud-editor/apud/pulls",
      "gh api repos/apud-editor/apud/pulls --method=POST",
      "git push -u origin b && gh api repos/o/r/pulls -f title=x -f head=b -f base=main",
      "gh api repos/o/r/pulls -f title='a; b | c' -f head=b -f base=main",
      "gh api repos/o/r/pulls -f title=x -F draft=true",
      "GH_TOKEN=abc gh api /repos/o/r/pulls -f title=x",
    ];
    for (const c of formas) {
      expect(gancho(c, pasta).codigo, c).toBe(2);
      expect(gancho(c, pasta, "PowerShell").codigo, `PowerShell: ${c}`).toBe(2);
    }
    const r = gancho(formas[0], pasta);
    expect(r.erro).toContain(FRASE);
  });

  it("deixa passar o que usa a API mas não abre PR (listar, ver, comentar, marcar como pronto, outros endereços)", () => {
    const { pasta } = repositorio();
    const livres = [
      "gh api repos/o/r/pulls",
      "gh api repos/o/r/pulls?state=open",
      "gh api repos/o/r/pulls -X GET -f state=open",
      "gh api repos/o/r/pulls/12",
      "gh api repos/o/r/pulls/12/comments -f body=oi",
      "gh api repos/o/r/pulls/12/ccr/ready_for_review -X POST",
      "gh api repos/o/r/pulls/12 -X PATCH -f state=closed",
      "gh api repos/o/r/issues -f title=x",
      "gh api user",
      "gh api repos/o/r/pulls/12 ; gh api repos/o/r/issues -f title=x",
      "echo gh api repos/o/r/pulls -f title=x",
      'git commit -m "abre o PR com gh api repos/o/r/pulls -f title=x"',
    ];
    for (const c of livres) expect(gancho(c, pasta).codigo, c).toBe(0);
  });

  it("ignora o que chega sem comando ou com lixo na entrada", () => {
    const { pasta } = repositorio();
    const semComando = spawnSync("node", [GANCHO], { input: JSON.stringify({ tool_name: "Bash", tool_input: {}, cwd: pasta }), encoding: "utf8" });
    expect(semComando.status).toBe(0);
    const lixo = spawnSync("node", [GANCHO], { input: "isto não é json", encoding: "utf8" });
    expect(lixo.status).toBe(0);
  });
});

describe("o .claude/settings.json", () => {
  const config = JSON.parse(readFileSync(join(RAIZ, ".claude", "settings.json"), "utf8"));
  const grupo = config.hooks.PreToolUse[0];
  const gancho1 = grupo.hooks[0];

  it("liga o gancho nas duas ferramentas de terminal (a do Windows é PowerShell)", () => {
    expect(grupo.matcher).toBe("Bash|PowerShell");
  });

  it("aponta para um script que existe e falha fechado", () => {
    expect(gancho1.type).toBe("command");
    expect(gancho1.command).toBe("node");
    expect(gancho1.args).toEqual(["${CLAUDE_PROJECT_DIR}/.claude/hooks/antes-do-pr.mjs"]);
    expect(gancho1.onFailure).toBe("block");
  });
});

describe("a lista de scripts/conferir-tudo.mjs", () => {
  const { marca, passos, rapida } = JSON.parse(spawnSync("node", [SCRIPT, "--listar"], { encoding: "utf8" }).stdout) as {
    marca: string;
    passos: { nome: string; comando: string }[];
    rapida: { nome: string; comando: string }[];
  };
  const receita = load(readFileSync(join(RAIZ, ".github", "workflows", "testes.yml"), "utf8")) as {
    jobs: Record<string, { needs?: string[]; if?: string; strategy?: { matrix: { parte: number[] } }; env?: Record<string, string>; steps: { run?: string }[] }>;
  };

  it("o check 'Testes' do GitHub roda tudo o que ela roda, e ela cobre tudo o que ele roda", () => {
    // O conferir-tudo chama o "npm test"; o GitHub o faz em dois: os tipos e os testes, estes divididos em partes.
    const nossos = passos.flatMap((p) => (p.comando === "npm test" ? ["npx tsc -p tsconfig.node.json", "npx vitest run --shard=$PARTE/3"] : [p.comando]));
    expect(JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).scripts.test).toBe("tsc -p tsconfig.node.json && vitest run");
    const doGitHub = [...receita.jobs.parte.steps, ...receita.jobs.resto.steps].flatMap((p) => p.run ?? []).filter((c) => c !== "npm ci" && !c.startsWith("git status"));
    expect(doGitHub.sort()).toEqual(nossos.sort());
  });

  it("as três partes dos testes rodam todas", () => {
    expect(receita.jobs.parte.strategy!.matrix.parte).toEqual([1, 2, 3]);
    expect(receita.jobs.parte.env!.PARTE).toBe("${{ matrix.parte }}");
  });

  it("o sinal que a trava do main exige se chama 'testes', roda sempre e só passa se todas as partes passaram", () => {
    const { testes, ...outros } = receita.jobs;
    expect([...testes.needs!].sort()).toEqual(Object.keys(outros).sort());
    expect(testes.if).toBe("always()");
    expect(testes.env!.RESULTADOS).toBe("${{ join(needs.*.result, ' ') }}");
    const sinal = (resultados: string) => spawnSync("bash", ["-e", "-c", testes.steps[0].run!], { env: { ...process.env, RESULTADOS: resultados } }).status;
    expect(sinal("success success")).toBe(0);
    for (const r of ["failure success", "success failure", "success cancelled", "skipped skipped", "success skipped", "success", ""]) expect(sinal(r), r).not.toBe(0);
  });

  it("a rápida monta o programa, confere os modelos e os tipos e roda os testes do que mudou", () => {
    expect(rapida.map((p) => p.comando)).toEqual(["npm run build", "npm run conferir-modelos", "npx tsc -p tsconfig.node.json", "npx vitest run --changed origin/main --passWithNoTests"]);
    expect(JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).scripts.conferir).toBe("node scripts/conferir-tudo.mjs --rapida");
  });

  it("só usa comandos que existem no package.json", () => {
    const scripts = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")).scripts as Record<string, string>;
    expect(scripts["conferir-tudo"]).toBe("node scripts/conferir-tudo.mjs");
    for (const { comando } of passos) {
      const m = comando.match(/^npm (?:run )?(\S+)$/);
      if (m) expect(scripts, comando).toHaveProperty(m[1]);
    }
  });

  it("usa a mesma marca do gancho e do .gitignore", () => {
    expect(readFileSync(GANCHO, "utf8")).toContain(`const NOME_DA_MARCA = "${marca}";`);
    expect(readFileSync(join(RAIZ, ".gitignore"), "utf8").split("\n")).toContain(marca);
  });
});

describe("o npm run conferir-tudo (o script, com passos de mentira numa cópia)", () => {
  /** Copia o script para um repositório de mentira e troca os passos pelos dados. */
  function comPassos(comandos: string[]) {
    const { pasta } = repositorio();
    mkdirSync(join(pasta, "scripts"), { recursive: true });
    mkdirSync(join(pasta, "testes", "artigos", "um"), { recursive: true });
    writeFileSync(join(pasta, "testes", "artigos", "um", "a.apud"), '{ "versao": 1 }\n');
    const fonte = readFileSync(SCRIPT, "utf8").replace(
      /export const PASSOS = \[[\s\S]*?\n\];/,
      `export const PASSOS = ${JSON.stringify(comandos.map((comando, i) => ({ nome: `Passo ${i + 1}`, comando })))};`,
    );
    writeFileSync(join(pasta, "scripts", "conferir-tudo.mjs"), fonte);
    git(pasta, "add", "-A");
    git(pasta, "commit", "-q", "-m", "script");
    const rodar = () => spawnSync("node", ["scripts/conferir-tudo.mjs"], { cwd: pasta, encoding: "utf8" });
    return { pasta, rodar, marca: join(pasta, ".conferir-tudo-ok") };
  }
  const ok = `node -e "process.exit(0)"`;
  const regravaOApud = `node -e "require('fs').writeFileSync('testes/artigos/um/a.apud','{ \\"versao\\": 2 }\\n')"`;

  it("grava a marca do commit testado quando tudo passa e nada fica sujo", () => {
    const { pasta, rodar, marca } = comPassos([ok, ok]);
    const r = rodar();
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(readFileSync(marca, "utf8")).commit).toBe(git(pasta, "rev-parse", "HEAD"));
  });

  it("para no primeiro passo que falha e não grava a marca", () => {
    const { rodar, marca } = comPassos([ok, `node -e "process.exit(3)"`, `node -e "console.log('NAO-DEVIA-RODAR')"`]);
    const r = rodar();
    expect(r.status).toBe(1);
    expect(r.stdout).not.toContain("NAO-DEVIA-RODAR");
    expect(existsSync(marca)).toBe(false);
  });

  it("quando os testes regravam o .apud (o formato subiu de versão), não grava a marca e pede o commit", () => {
    const { pasta, rodar, marca } = comPassos([ok, regravaOApud]);
    const r = rodar();
    expect(r.status).toBe(1);
    expect(existsSync(marca)).toBe(false);
    expect(r.stderr).toContain("testes/artigos/um/a.apud");
    expect(r.stderr).toContain("faça o commit deles");
    // Depois do commit dos regravados, a rodada seguinte passa e grava a marca.
    git(pasta, "add", "-A");
    git(pasta, "commit", "-q", "-m", "regravados");
    const de_novo = rodar();
    expect(de_novo.status, de_novo.stderr).toBe(0);
    expect(existsSync(marca)).toBe(true);
  });

  it("nem começa com mudanças sem commit, e apaga a marca velha", () => {
    const { pasta, rodar, marca } = comPassos([ok]);
    writeFileSync(marca, JSON.stringify({ commit: "velho" }));
    writeFileSync(join(pasta, "solto.txt"), "x\n");
    const r = rodar();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("sem commit");
    expect(existsSync(marca)).toBe(false);
  });
});
