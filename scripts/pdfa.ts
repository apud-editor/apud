// Monta os trabalhos de teste em PDF/A (6e), pelo compilador do navegador (o mesmo
// do programa), e, se o veraPDF estiver à mão, valida cada um.
//
// Uso:
//   npm run pdfa                          monta e grava em testes/prova/saida/pdfa/
//   VERAPDF=<pasta com os .jar> npm run pdfa   também valida com o veraPDF (precisa do Java)
//
// O veraPDF (https://verapdf.org, licença GPL ou MPL) não vem com o Apud. Para ter os .jar:
// um pom.xml com a dependência org.verapdf.apps:greenfield-apps (1.28.2 na 6e) e
// `mvn dependency:copy-dependencies -DoutputDirectory=lib`; VERAPDF é a pasta "lib".
// Cada trabalho precisa passar no perfil 2B (PDF/A-2b).
//
// Desde a 6b-1c, as imagens em PDF (a ficha, a capa) são desenhadas antes, como no
// programa (o pdf.js pelo caminho do Node): dois casos as têm.

import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createTypstCompiler, initOptions, loadFonts } from "@myriaddreamin/typst.ts";
import { documentoParaTypstComLista as documentoParaTypst } from "../src/conversor/com-lista";
import { arquivosDasImagens } from "../src/conversor/elementos";
import { FONTES_DAS_EQUACOES, FONTES_DO_APUD } from "../src/conversor/motor";
import { PADRAO_DO_PDFA, pdfNoPadrao } from "../src/conversor/padrao-do-pdf";
import { trabalhoDesenhadoParaPdfa } from "../src/exportar/pdfa";
import { desenharNoNode } from "../src/pdf/desenho-no-node";
import { carregarNorma, comoNaNorma, documentoDeProva, documentoDoArtigo, normaDoArtigo, PASTA_PROVA, PASTA_TESTES, type NormaDoArtigo } from "./prova-lib";
import { normaDaProvaDeCodigo } from "./prova-de-codigo";
import { COMO_NO_LATEX, normaDaProvaDeFisica, trabalhoDeFisica } from "./prova-de-fisica";
import { trabalhoDeTabelas } from "./prova-de-tabelas";
import { PROVAS_DOS_TITULOS, trabalhoDosTitulos } from "./prova-dos-titulos";
import { trabalhoDeTeste } from "./trabalho-de-teste";
import { comAFichaEmPdf, comPdfsDeVerdade, pedidoDoCaso, type Pedido } from "./word-lib";

const SAIDA = join(PASTA_PROVA, "saida", "pdfa");
mkdirSync(SAIDA, { recursive: true });

const fontes = [...FONTES_DO_APUD, ...FONTES_DAS_EQUACOES].map((n) => new Uint8Array(readFileSync(join("public", "fontes", n))));

const compilador = createTypstCompiler();
await compilador.init({
  getModule: () => ({ module_or_path: readFileSync("node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm") }) as unknown as WebAssembly.Module,
  beforeBuild: [initOptions.disableDefaultFontAssets(), loadFonts(fontes)],
});

const casos = [
  { nome: "prova-abnt", doc: documentoDeProva().documento, norma: carregarNorma("abnt.txt") },
  { nome: "prova-apa", doc: documentoDeProva().documento, norma: carregarNorma("apa.txt") },
  { nome: "trabalho-de-teste-abnt", doc: trabalhoDeTeste().documento, norma: carregarNorma("abnt.txt") },
  { nome: "trabalho-de-teste-apa", doc: trabalhoDeTeste().documento, norma: carregarNorma("apa.txt") },
];
// R22: os mesmos trabalhos com a Latin Modern, que é .otf (contornos PostScript) e pede uma parte da fonte diferente no PDF.
casos.push({ nome: "trabalho-de-teste-abnt-latin-modern", doc: trabalhoDeTeste().documento, norma: carregarNorma("abnt.txt", { "Texto › fonte": "Latin Modern" }) });
casos.push({ nome: "prova-apa-latin-modern", doc: documentoDeProva().documento, norma: carregarNorma("apa.txt", { "Texto › fonte": "Latin Modern", "Texto › tamanho": "10 pt" }) });
// R27a-1: as equações, nas duas letras de matemática.
for (const [nome, letra] of [["fisica-latin-modern", undefined], ["fisica-times", "Times New Roman"]] as const) {
  const norma = normaDaProvaDeFisica(letra);
  casos.push({ nome, doc: trabalhoDeFisica(norma), norma: norma as ReturnType<typeof carregarNorma> });
}
// R27o-3: com as opções do LaTeX, o texto na Latin Modern de 12 e os títulos na Latin Modern Sans.
{
  const norma = normaDaProvaDeFisica(undefined, COMO_NO_LATEX);
  casos.push({ nome: "fisica-como-no-latex", doc: trabalhoDeFisica(norma), norma: norma as ReturnType<typeof carregarNorma> });
}
// R27e-2: as figuras em PDF, desenhadas, e as colunas "Pela vírgula".
for (const qual of ["do LaTeX", "beiradas"] as const) {
  const norma = normaDaProvaDeCodigo();
  casos.push({ nome: qual === "do LaTeX" ? "tabelas-e-graficos-em-pdf" : "tabelas-casos-de-beirada", doc: trabalhoDeTabelas(norma, qual), norma: norma as ReturnType<typeof carregarNorma> });
}
// R27e-3: a fórmula no título, que também vai para as propriedades do arquivo.
for (const { arquivo, artigo } of PROVAS_DOS_TITULOS) {
  const norma = carregarNorma(arquivo);
  casos.push({ nome: artigo ? "titulos-apa" : "titulos-abnt", doc: trabalhoDosTitulos(norma, artigo), norma });
}
// 6b-1c: a ficha e a capa e a folha de rosto em PDF, desenhadas.
const doPedido = (nome: string, p: Pedido) => ({ nome, doc: p.doc, norma: { modelo: p.modelo, csl: p.opcoes.csl } as ReturnType<typeof carregarNorma> });
casos.push(doPedido("ficha-em-pdf-abnt", comAFichaEmPdf(pedidoDoCaso("ficha-pagina-inteira-abnt"))));
casos.push(doPedido("capa-e-rosto-em-pdf-abnt", comPdfsDeVerdade(pedidoDoCaso("capa-em-pdf-abnt"))));
// Os artigos de teste (testes/artigos), cada um na norma ou no estilo dele.
const PASTA_DOS_ARTIGOS = join(PASTA_TESTES, "artigos");
for (const pasta of readdirSync(PASTA_DOS_ARTIGOS, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "saida")) {
  const dir = join(PASTA_DOS_ARTIGOS, pasta.name);
  const trabalho = JSON.parse(readFileSync(join(dir, "trabalho.json"), "utf8")) as NormaDoArtigo & { tipo?: "artigo" };
  const lido = documentoDoArtigo(dir);
  const { norma } = normaDoArtigo(trabalho);
  casos.push({ nome: `artigo-${pasta.name}`, doc: lido.documento, norma: { modelo: norma.modelo, csl: norma.csl } as ReturnType<typeof carregarNorma> });
}

const verapdf = process.env.VERAPDF;
let falhou = false;
for (const caso of casos) {
  const norma = caso.norma;
  const t = await trabalhoDesenhadoParaPdfa(comoNaNorma(caso.doc, norma.modelo), norma.modelo, desenharNoNode);
  if (t.imagensEmPdf.length) {
    console.error(`✗ ${caso.nome}: não se desenharam: ${t.imagensEmPdf.join(", ")}`);
    falhou = true;
  }
  for (const a of arquivosDasImagens(t.doc, t.modelo)) compilador.mapShadow(a.caminho, a.dados);
  compilador.addSource("/trabalho.typ", documentoParaTypst(t.doc, t.modelo, { titulo: caso.nome, csl: norma.csl, paraPdfa: true }));
  const r = pdfNoPadrao(compilador, "/trabalho.typ", PADRAO_DO_PDFA);
  if (!r.result) {
    console.error(`✗ ${caso.nome}: o Typst não montou o PDF/A: ${r.diagnostics?.join("; ")}`);
    falhou = true;
    continue;
  }
  const arquivo = join(SAIDA, `${caso.nome}.pdf`);
  writeFileSync(arquivo, r.result);
  if (!verapdf) {
    console.log(`  ${arquivo}`);
    continue;
  }
  const v = spawnSync("java", ["-cp", `${verapdf}/*`, "org.verapdf.apps.GreenfieldCliWrapper", "--flavour", "2b", "--format", "text", arquivo], { encoding: "utf8" });
  const linha = v.stdout.split("\n").find((l) => /^(PASS|FAIL)/.test(l)) ?? v.stderr;
  console.log(`${linha.startsWith("PASS") ? "✓" : "✗"} ${caso.nome}: ${linha.split(" ")[0]}`);
  if (!linha.startsWith("PASS")) falhou = true;
}
if (!verapdf) console.log("\n(Sem VERAPDF: os PDF/A foram montados, mas não validados.)");
process.exit(falhou ? 1 : 0);
