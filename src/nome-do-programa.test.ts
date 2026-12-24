// O programa se chama "Apud Editor" (R12a): "apud" também é a citação de segunda mão, e o nome curto confunde.
// Este teste lê os textos do programa (as frases entre aspas e o texto das telas, nunca os comentários nem os nomes
// no código) e barra quem diga "Apud" sem "Editor" logo depois. Nas frases de ajuda e nos avisos, prefira não dizer o
// nome: tire o sujeito ou diga "o programa".
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const SRC = __dirname;
const RAIZ = join(SRC, "..");

/** O que continua dizendo só "Apud", uma linha por caso, com o motivo. */
const PODEM_FICAR: { trecho: RegExp; motivo: string }[] = [
  { trecho: /Arquivos do Apud/g, motivo: "o nome da pasta no computador, que não muda" },
  { trecho: /^(Do|Modelos do) Apud$/g, motivo: "os modelos que vêm prontos (decisão do Francisco)" },
  { trecho: /^Lista do Apud$/g, motivo: "o nome interno da lista no .docx, que o programa procura pelo nome" },
  { trecho: /Gerado pelo Apud/g, motivo: "comentário do código Typst, que está nos gabaritos" },
  { trecho: /^Anotações do Apud \($/g, motivo: "o nome sugerido do arquivo de \"Exportar tudo…\" (escolha do Francisco, no prompt da R15f)" },
  { trecho: /^Apud, grifo e tradução$/g, motivo: "o apud da citação, e não o programa" },
  { trecho: /^Apud\/\{\}/g, motivo: "o nome com que o programa se apresenta aos sites" },
];

const SOZINHO = /\bApud\b(?!\s+Editor\b)/;
const dizSoApud = (texto: string) => SOZINHO.test(PODEM_FICAR.reduce((t, p) => t.replace(p.trecho, ""), texto.trim()));

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
  });
}

/** As frases de um arquivo .ts/.tsx: aspas, crases e o texto solto no JSX. */
function frases(caminho: string): string[] {
  const fonte = ts.createSourceFile(caminho, readFileSync(caminho, "utf8"), ts.ScriptTarget.Latest, false, caminho.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const achadas: string[] = [];
  const olhar = (no: ts.Node) => {
    if (ts.isStringLiteralLike(no) || ts.isJsxText(no) || ts.isTemplateHead(no) || ts.isTemplateMiddle(no) || ts.isTemplateTail(no)) achadas.push(no.text);
    ts.forEachChild(no, olhar);
  };
  olhar(fonte);
  return achadas;
}

describe("o nome do programa", () => {
  it("nenhuma frase de src/ diz \"Apud\" sem \"Editor\"", () => {
    const achados = arquivos(SRC)
      .filter((a) => /\.tsx?$/.test(a) && !/\.test\.tsx?$/.test(a))
      .flatMap((a) => frases(a).filter(dizSoApud).map((f) => `${a.slice(SRC.length + 1)}: ${f.trim()}`));
    expect(achados).toEqual([]);
  });

  it("nem as frases das janelas do Windows (lib.rs)", () => {
    const rust = readFileSync(join(RAIZ, "src-tauri/src/lib.rs"), "utf8");
    const semComentarios = rust
      .split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n")
      .replaceAll('join("Apud")', ""); // a pasta Documentos > Apud, que não muda
    const achadas = [...semComentarios.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]).filter(dizSoApud);
    expect(achadas).toEqual([]);
  });

  it("o programa instalado, a janela e o tipo de arquivo dizem o nome novo", () => {
    const conf = JSON.parse(readFileSync(join(RAIZ, "src-tauri/tauri.conf.json"), "utf8"));
    expect(conf.productName).toBe("Apud Editor");
    expect(conf.app.windows[0].title).toBe("Apud Editor");
    expect(conf.bundle.fileAssociations[0].description).toBe("Trabalho do Apud Editor");
    expect(conf.identifier).toBe("app.apud.editor"); // é ele que guarda as preferências: não muda
    expect(readFileSync(join(RAIZ, "index.html"), "utf8")).toContain("<title>Apud Editor</title>");
    expect(readFileSync(join(RAIZ, "scripts/atualizacoes.ts"), "utf8")).toContain("`Apud Editor (teste ${n})`");
  });
});
