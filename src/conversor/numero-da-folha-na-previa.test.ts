// R8d, linha 61 da lista final: o alto da Prévia mostra o número impresso na folha ("Página 2 · folha 18 de 33"). Para isso, só
// na Prévia (com as marcas dos blocos), o primeiro plano de cada folha que leva o número deixa uma marca com o número, e o fim do
// texto junta todas: (folha, número). No PDF, nada muda.
import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { documentoVazio, type BlocoDaAbertura } from "../documento/modelo";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import { MARCA_DOS_NUMEROS } from "./typst";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });

const capitulos = Array.from({ length: 2 }, (_, k) => [
  { tipo: "titulo" as const, nivel: 1 as const, trechos: [{ texto: `Capítulo ${k + 1}` }] },
  { tipo: "paragrafo" as const, trechos: [{ texto: "Texto do capítulo. ".repeat(60) }] },
]).flat();

function doc(abertura: BlocoDaAbertura[]): DocumentoDeAntes {
  return {
    ...documentoVazio(),
    dados: { ...documentoVazio().dados, tipo: "tcc", titulo: "Escuta no CAPS", autores: ["Ana Souza"], instituicao: "Univali", cidade: "Itajaí", ano: 2026 },
    abertura: { blocos: abertura, guardados: [], semIdentificacao: false },
    blocos: capitulos,
  };
}

function codigo(d: DocumentoDeAntes, arquivo: string, marcarBlocos: boolean): string {
  const n = carregarNorma(arquivo);
  return documentoParaTypst(naListaDoTrabalho(d, n.modelo), n.modelo, { csl: n.csl, marcarBlocos });
}

function numeros(d: DocumentoDeAntes, arquivo: string): [number, string][] {
  mapearImagens(compilador, d);
  const lista = compilador.query({ mainFileContent: codigo(d, arquivo, true) }, { selector: `<${MARCA_DOS_NUMEROS}>`, field: "value" }) as [number, string][][];
  return lista[0] ?? [];
}

describe("o número impresso em cada folha, na Prévia (R8d, linha 61)", () => {
  it("ABNT com capa, folha de rosto e resumo: o número só aparece no texto, e é a contagem desde a folha de rosto", () => {
    const d = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "resumo", idioma: "pt-BR", trechos: [{ texto: "Um resumo curto." }], palavrasChave: [] }]);
    const n = numeros(d, "abnt.txt");
    // A capa não conta; a folha de rosto é a 1 e o resumo a 2: o texto começa na folha 4, que leva o número 3.
    expect(n[0]).toEqual([4, "3"]);
    for (const [folha, numero] of n) expect(Number(numero), `folha ${folha}`).toBe(folha - 1);
    // Nenhuma folha da Abertura leva número.
    expect(n.some(([folha]) => folha < 4)).toBe(false);
  });

  it("APA: o número aparece desde a página de título, igual à folha", () => {
    const d = doc([{ tipo: "capa" }]);
    const n = numeros(d, "apa.txt");
    expect(n.length).toBeGreaterThan(1);
    for (const [folha, numero] of n) expect(numero).toBe(String(folha));
  });

  it("no PDF (sem as marcas da Prévia), o código do número da página não muda", () => {
    const d = doc([{ tipo: "capa" }, { tipo: "folhaDeRosto" }]);
    const pdf = codigo(d, "abnt.txt", false);
    expect(pdf).not.toContain("apud-numero-da-folha");
    expect(pdf).not.toContain(MARCA_DOS_NUMEROS);
    // Com as marcas, só se acrescenta: tirando a marca, o código é o mesmo.
    const previa = codigo(d, "abnt.txt", true);
    const semAMarca = previa.replace(/\{ (place\(.*?\)\)); \[#metadata\(counter\(page\)\.display\("[^"]*"\)\) <apud-numero-da-folha>\] \}/g, "$1");
    expect(semAMarca.split("\n").filter((l) => !l.includes("apud-"))).toEqual(pdf.split("\n").filter((l) => !l.includes("apud-")));
  });
});
