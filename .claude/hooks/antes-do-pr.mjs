// Gancho (hook) do Claude Code: roda ANTES de uma chamada à ferramenta de terminal
// (Bash ou PowerShell) e barra o `gh pr create` se os testes não passaram no commit atual.
// Configurado em .claude/settings.json. Não roda teste nenhum: só lê a marca que o
// `npm run conferir-tudo` grava (scripts/conferir-tudo.mjs).
//
// Protocolo (documentação oficial dos ganchos): o Claude Code manda um JSON pela entrada padrão
// (tool_name, tool_input.command, cwd). Saída 0 = nada a opor; saída 2 = bloqueia, e o que
// estiver na saída de erro (stderr) volta para o Claude como o motivo.
//
// Este arquivo é independente de propósito (não importa nada do projeto): se um import
// quebrasse, o gancho falharia justamente no dia em que ele precisa funcionar.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Igual a NOME_DA_MARCA de scripts/conferir-tudo.mjs; o teste confere que os dois combinam.
const NOME_DA_MARCA = ".conferir-tudo-ok";
const PEDIDO = "rode npm run conferir-tudo antes de abrir o PR";
// Igual a GERADOS_PELOS_TESTES de scripts/conferir-tudo.mjs (o teste confere): arquivos que o
// `npm run artigos` regrava a cada rodada e que não contam como "mudança sem commit".
const GERADOS_PELOS_TESTES = ["testes/artigos/*/*.apud"];

// `gh pr create` no começo de um comando: depois de ;, &&, ||, |, quebra de linha, ( , `$(`,
// crase, ou dentro de `bash -c "..."`. Aceita variáveis na frente (FOO=1 gh ...) e opções globais do
// gh antes do "pr" (gh --repo a/b pr create). Falar de "gh pr create" dentro de uma mensagem de
// commit ou de um echo não conta: ali ele não está no começo de um comando.
const COMECO = String.raw`(?:^|[;&|\n(\x60]|\$\(|\b(?:bash|sh|zsh)\s+-c\s+["'])\s*`;
const VARIAVEIS = String.raw`(?:[A-Za-z_]\w*=\S*\s+)*`;
const OPCOES_DO_GH = String.raw`(?:-{1,2}[\w-]+(?:=\S+)?\s+(?:[^-\s]\S*\s+)?)*`;
const ABRE_PR = new RegExp(`${COMECO}${VARIAVEIS}gh(?:\\.exe)?\\s+${OPCOES_DO_GH}pr\\s+create\\b`);

export const abreOPR = (comando) => ABRE_PR.test(comando);

const curto = (commit) => String(commit).slice(0, 7);

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// Devolve a lista de problemas (vazia = pode abrir o PR).
export function problemasAntesDoPR(cwd) {
  const raiz = git(cwd, "rev-parse", "--show-toplevel");
  const head = git(raiz, "rev-parse", "HEAD");
  const sujos = git(raiz, "status", "--porcelain", "--", ".", ...GERADOS_PELOS_TESTES.map((g) => `:(exclude)${g}`)).split("\n").filter(Boolean);
  const problemas = [];

  const caminho = join(raiz, NOME_DA_MARCA);
  if (!existsSync(caminho)) {
    problemas.push("Os testes ainda não rodaram aqui: a marca de que passaram não existe.");
  } else {
    let marca;
    try {
      marca = JSON.parse(readFileSync(caminho, "utf8"));
    } catch {
      marca = null;
    }
    if (!marca || typeof marca.commit !== "string") {
      problemas.push("A marca dos testes está ilegível.");
    } else if (marca.commit !== head) {
      problemas.push(`Os testes passaram em outro commit (${curto(marca.commit)}); o commit atual é ${curto(head)}.`);
    }
  }
  if (sujos.length) {
    const exemplos = sujos.slice(0, 3).map((l) => l.trim()).join(", ");
    problemas.push(`Há ${sujos.length} arquivo(s) com mudanças sem commit (${exemplos}${sujos.length > 3 ? ", …" : ""}).`);
  }
  return problemas;
}

function principal() {
  let entrada;
  try {
    entrada = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return 0; // Sem entrada legível não há comando para julgar.
  }
  const comando = entrada?.tool_input?.command;
  if (typeof comando !== "string" || !abreOPR(comando)) return 0;

  // A partir daqui é um PR de verdade: qualquer falha do gancho BLOQUEIA (nunca deixa passar sem conferir).
  let problemas;
  try {
    problemas = problemasAntesDoPR(entrada.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd());
  } catch (erro) {
    problemas = [`Não consegui conferir o git (${String(erro?.message ?? erro).split("\n")[0]}).`];
  }
  if (problemas.length === 0) return 0;

  console.error(
    `PR bloqueado: ${PEDIDO}.\n` +
      problemas.map((p) => `- ${p}`).join("\n") +
      "\nDepois de commitar tudo e rodar o npm run conferir-tudo até o fim (ele grava a marca), abra o PR de novo.",
  );
  return 2;
}

process.exitCode = principal();
