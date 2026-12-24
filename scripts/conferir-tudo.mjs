// As duas conferências daqui, que rodam os passos na ordem e param no primeiro que falhar:
//   npm run conferir       a rápida, antes de abrir um PR: monta o programa e roda só os testes do que mudou.
//                          Os testes todos rodam no check "Testes" do GitHub, e nada entra no main sem ele.
//   npm run conferir-tudo  tudo o que o check "Testes" roda, para quando vale a pena ver antes.
//
// Quando todos passam, grava um arquivo de marca (.conferir-tudo-ok, fora do git)
// com a identificação do commit testado. O gancho de .claude/hooks/antes-do-pr.mjs
// lê essa marca e só deixa abrir o PR se ela for do commit atual.
//
// Está em Node puro (sem bash) para funcionar igual no Windows, no Mac e no Linux.
// A lista dos passos mora SÓ aqui: o CLAUDE.md manda rodar este script, e o teste
// scripts/conferir-tudo.test.ts confere que ela e o check "Testes" do GitHub rodam a mesma coisa.

import { execFileSync, spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const NOME_DA_MARCA = ".conferir-tudo-ok";

export const PASSOS = [
  { nome: "Montar o programa (build)", comando: "npm run build" },
  { nome: "Conferir os modelos", comando: "npm run conferir-modelos" },
  { nome: "Testes", comando: "npm test" },
  { nome: "Gravação dos arquivos (Rust)", comando: "cargo test --manifest-path src-tauri/arquivos/Cargo.toml" },
  { nome: "Leitor de páginas (Rust)", comando: "cargo test --manifest-path src-tauri/leitor/Cargo.toml" },
  { nome: "Regras da atualização (Rust)", comando: "cargo test --manifest-path src-tauri/atualizacao/Cargo.toml" },
  { nome: "Documento de prova", comando: "npm run prova" },
  { nome: "PDF de exemplo", comando: "npm run exemplo-pdf" },
  { nome: "Artigos de teste", comando: "npm run artigos" },
];

// A rápida. O vitest acha sozinho os testes ligados aos arquivos que mudaram desde o main (o commit e o que veio antes dele).
export const PASSOS_DA_RAPIDA = [
  PASSOS[0],
  PASSOS[1],
  { nome: "Conferir os tipos dos testes", comando: "npx tsc -p tsconfig.node.json" },
  { nome: "Testes do que mudou", comando: "npx vitest run --changed origin/main --passWithNoTests" },
];

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");

const git = (...args) => execFileSync("git", args, { cwd: RAIZ, encoding: "utf8" }).trimEnd();
const mudancasSemCommit = () => git("status", "--porcelain");

const curto = (commit) => commit.slice(0, 7);

const minutos = (ms) => (ms < 60_000 ? `${Math.round(ms / 1000)} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`);

function principal() {
  if (process.argv.includes("--listar")) {
    // Usado pelo teste, para comparar a lista com o check do GitHub.
    console.log(JSON.stringify({ marca: NOME_DA_MARCA, passos: PASSOS, rapida: PASSOS_DA_RAPIDA }));
    return 0;
  }

  const rapida = process.argv.includes("--rapida");
  const passos = rapida ? PASSOS_DA_RAPIDA : PASSOS;
  const comando = rapida ? "npm run conferir" : "npm run conferir-tudo";

  // Uma marca antiga nunca pode sobreviver a uma nova rodada.
  rmSync(join(RAIZ, NOME_DA_MARCA), { force: true });

  let commit;
  let sujo;
  try {
    commit = git("rev-parse", "HEAD");
    sujo = mudancasSemCommit();
  } catch {
    console.error("✗ Não consegui ler o git deste repositório. Rode este comando dentro da pasta do Apud.");
    return 1;
  }
  if (sujo) {
    const arquivos = sujo.split("\n").length;
    console.error(
      `✗ Há ${arquivos} arquivo(s) com mudanças sem commit. A marca diz "estes testes passaram neste commit", ` +
        "e isso só é verdade com tudo salvo num commit.\n" +
        `  Faça o commit e rode ${comando} de novo.`,
    );
    return 1;
  }

  if (rapida) {
    // Sem o main de agora, "o que mudou" seria contado desde um main velho: só rodaria testes a mais.
    spawnSync("git", ["fetch", "--quiet", "origin", "main"], { cwd: RAIZ, stdio: "ignore" });
  }

  console.log(`Conferindo o commit ${curto(commit)}: ${passos.length} passos, na ordem; paro no primeiro que falhar.\n`);
  const inicio = Date.now();
  for (const [i, passo] of passos.entries()) {
    console.log(`\n━━ Passo ${i + 1} de ${passos.length}: ${passo.nome}  (${passo.comando})\n`);
    const t = Date.now();
    // shell: true faz o "npm" e o "cargo" funcionarem também no Windows.
    const r = spawnSync(passo.comando, { cwd: RAIZ, shell: true, stdio: "inherit" });
    if (r.status !== 0) {
      console.error(
        `\n✗ O passo ${i + 1} falhou (${passo.nome}${r.status === null ? "" : `, código ${r.status}`}). ` +
          `Parei aqui: ${passos.length - i - 1} passo(s) não rodaram e a marca não foi gravada.\n` +
          `  Corrija, faça commit e rode ${comando} de novo.`,
      );
      return 1;
    }
    console.log(`\n✓ Passo ${i + 1} passou (${minutos(Date.now() - t)}).`);
  }

  // Os testes não podem ter mexido no commit nem deixado arquivos soltos: senão a marca mentiria.
  let depois;
  try {
    depois = { commit: git("rev-parse", "HEAD"), sujo: mudancasSemCommit() };
  } catch {
    depois = { commit: "", sujo: "?" };
  }
  if (depois.commit !== commit || depois.sujo) {
    console.error(
      "\n✗ Todos os passos passaram, mas o commit mudou ou os testes mexeram em arquivos do repositório:\n" +
        `${depois.sujo || "(o commit mudou)"}\n` +
        "  Não gravei a marca. Se são os .apud de testes/artigos, o formato do arquivo mudou de versão e o\n" +
        "  `npm run artigos` os regravou: confira o que mudou, faça o commit deles e " +
        `rode ${comando} de novo.\n` +
        "  Se são outros arquivos, eles devem entrar no commit ou no .gitignore.",
    );
    return 1;
  }

  writeFileSync(join(RAIZ, NOME_DA_MARCA), JSON.stringify({ commit, conferidoEm: new Date().toISOString(), passos: passos.length }, null, 2) + "\n");
  console.log(`\n✓ Tudo passou em ${minutos(Date.now() - inicio)}. Marca gravada para o commit ${curto(commit)}: já pode abrir o PR.`);
  return 0;
}

// Só roda quando chamado como comando; quem importa este arquivo só pega a lista.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = principal();
}
