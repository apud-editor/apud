// A forma das referências (R27o-5) em estilos que o Apud não conhece: uma amostra do catálogo, espalhada pelo alfabeto. Com
// todas as opções mudadas, a lista sai na mesma ordem, as chamadas do texto também, e nenhuma obra perde o título, o ano ou um
// autor nem ganha pontuação dobrada.
//
//   APUD_CATALOGO=1/4 npx vitest run src/citacoes/forma-no-catalogo.test.ts      (o catálogo inteiro, em quatro partes)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { beforeAll, expect, it, vi } from "vitest";
import { estilosDoApud } from "../../scripts/prova-lib";
import type { Referencia } from "../documento/modelo";
import { CatalogoDoZotero } from "./catalogo";
import { paraCslJson } from "./csl-json";
import { estiloParaMontar } from "./estilo-importado";

import { aplicarForma, type FormaDaLista } from "./forma-da-lista";
import { montarCitacoes, montarLista, textoDaReferencia } from "./lista";

vi.setConfig({ testTimeout: 1_200_000 });

const PASTA = join(__dirname, "..", "..", "public", "catalogo");
let catalogo: CatalogoDoZotero;
beforeAll(async () => {
  catalogo = await CatalogoDoZotero.abrir({
    indice: async () => readFileSync(join(PASTA, "indice.json"), "utf8"),
    pacote: async () => readFileSync(join(PASTA, "estilos.bin")),
    descomprimir: async (b) => new Uint8Array(brotliDecompressSync(b)),
  });
});

const OBRAS = [
  // Sem autor: vários estilos não a escrevem na lista, e as seguintes não podem trocar de dados com ela.
  { id: "verbete", tipo: "verbete", autores: [], titulo: "Abacaxi", publicacao: { titulo: "Aurélio" }, data: { ano: 2010 } },
  { id: "artigo", tipo: "artigo", autores: [{ sobrenome: "Drachler", prenomes: "Maria de Lourdes" }, { sobrenome: "Castro", prenomes: "Janice" }], titulo: "Equidade na saúde", publicacao: { titulo: "Revista Alfa", volume: "25", numero: "3" }, paginas: "275-296", data: { ano: 2005, mes: 3, dia: 23 } },
  { id: "pergunta", tipo: "artigo", autores: [{ sobrenome: "Reis", prenomes: "Elisa" }], titulo: "Para onde vai a escola?", publicacao: { titulo: "Revista Beta", volume: "7" }, paginas: "11-15", data: { ano: 1982 } },
  { id: "livro", tipo: "livro", autores: [{ sobrenome: "Sachs", prenomes: "Ignacy" }], titulo: "Ecodesenvolvimento", data: { ano: 1986 }, cidade: "São Paulo", editora: "Vértice", edicao: "2" },
  { id: "capitulo", tipo: "capitulo", autores: [{ sobrenome: "Costa", prenomes: "Helena" }], titulo: "O acolhimento", publicacao: { titulo: "Saúde coletiva", organizadores: [{ sobrenome: "Melo", prenomes: "Rui" }] }, paginas: "9-30", data: { ano: 2021 }, cidade: "Porto Alegre", editora: "Artmed" },
  { id: "pagina", tipo: "site", autores: [{ sobrenome: "Morais", prenomes: "Tiago" }], titulo: "A rotina do serviço", data: { ano: 2024 }, url: "https://exemplo.org/rotina", acesso: { ano: 2025, mes: 5, dia: 15 } },
] as unknown as Referencia[];
const ITENS = OBRAS.map((o) => paraCslJson(o));
const CHAMADAS = OBRAS.map((o) => [{ id: o.id }]);

const FORMAS: FormaDaLista[] = [
  { tituloDoArtigo: "entre aspas", tituloDoLivro: "itálico", destaqueDaRevista: "negrito", ano: "depois dos autores", volume: "25(3):275-296", paginas: "abreviadas", dataDoArtigo: "só o ano", entreCidadeEEditora: "vírgula", dataDoAcesso: "em números", enderecoEntreSinais: "sim", particulas: "tirar" },
  { tituloDoArtigo: "sem aspas", tituloDoLivro: "entre aspas", destaqueDaRevista: "sem destaque", ano: "no fim", volume: "v. 25, n. 3, p. 275-296", paginas: "inteiras", dataDoArtigo: "completa", entreCidadeEEditora: "dois-pontos", dataDoAcesso: "por extenso", enderecoEntreSinais: "não", particulas: "manter" },
  { ano: "depois dos autores" },
  { ano: "no fim" },
];
const DOBRADA = /\.\.(?!\.)|,,|;;|\(\)|\[\]|“”|[,;:]\s+[,;:.]|\?[”"]?\./g;
const conta = (t: string, r: RegExp) => (t.match(r) ?? []).length;

/** O que a forma estragou num estilo (vazio: nada). */
function defeitos(csl: string): string[] {
  const achados: string[] = [];
  const ler = (c: string) => montarLista(c, ITENS).referencias.map((r) => ({ id: r.id, texto: textoDaReferencia(r) }));
  let antes: ReturnType<typeof ler>;
  try {
    antes = ler(csl);
  } catch {
    return []; // O processador não lê o estilo com uma destas obras, mesmo sem mudança nenhuma.
  }
  const chamadas = JSON.stringify(montarCitacoes(csl, ITENS, CHAMADAS, false));
  for (const forma of FORMAS) {
    const novo = aplicarForma(csl, forma, "pt-BR", { anoEscrito: false, subtituloAParte: false });
    const depois = ler(novo);
    if (depois.map((r) => r.id).join() !== antes.map((r) => r.id).join()) achados.push("a ordem da lista mudou");
    if (JSON.stringify(montarCitacoes(novo, ITENS, CHAMADAS, false)) !== chamadas) achados.push("a chamada no texto mudou");
    depois.forEach(({ id, texto }, i) => {
      const velho = antes[i].texto;
      const obra = OBRAS.find((o) => o.id === id)!;
      const pecas = [obra.titulo!.replace("?", ""), String(obra.data!.ano), (obra.autores![0] as { sobrenome: string } | undefined)?.sobrenome ?? "", ...(obra.tipo === "artigo" ? [(obra.publicacao as { volume: string }).volume] : [])];
      const contem = (t: string, p: string) => t.toLowerCase().includes(p.toLowerCase());
      for (const p of pecas) if (contem(velho, p) && !contem(texto, p)) achados.push(`perdeu “${p}”: ${velho} → ${texto}`);
      if (conta(texto, DOBRADA) > conta(velho, DOBRADA)) achados.push(`pontuação dobrada: ${velho} → ${texto}`);
    });
  }
  return achados;
}

it("a amostra do catálogo sai inteira com todas as opções mudadas", async () => {
  const proprios = catalogo.indice.estilos.filter((e) => !e.p);
  const [parte, partes] = (process.env.APUD_CATALOGO ?? "").split("/").map(Number);
  const escolhidos = partes ? proprios.filter((_, i) => i % partes === parte - 1) : proprios.filter((e, i) => i % 97 === 5 || e.a === "sorbonne-student-law-review");
  const saida: Record<string, string[]> = {};
  for (const e of escolhidos) {
    const r = await catalogo.paraImportar(e);
    if (!r.ok) continue;
    const pronto = estiloParaMontar(r.estilo.nome, r.estilo.estilos, estilosDoApud());
    if (typeof pronto === "string") continue;
    const achados = defeitos(pronto.conteudo);
    if (achados.length) saida[e.a] = achados;
  }
  expect(escolhidos.length).toBeGreaterThan(20);
  expect(saida).toEqual({});
});
