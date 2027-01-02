// O trabalho de prova do título com fórmula (R27e-3): a fórmula, o itálico, o sobrescrito e o subscrito no título, no subtítulo e no
// título em inglês, e em títulos de obras. Texto próprio, dados fictícios. Um TCC na ABNT, com as folhas em que o título sai, e um
// artigo na APA, com o título na página de título, no cabeçalho e no começo do texto.
//
// Uso: npx tsx scripts/prova-dos-titulos.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown dos dois

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Referencia, type Resumo, type Trecho } from "../src/documento/modelo";
import { comOsAtalhos } from "../src/documento/atalhos";
import { comOTitulo, MARCAS_DO_TITULO_DA_OBRA } from "../src/documento/titulo-com-forma";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import { comecandoPeloTitulo } from "../src/forma/titulo-do-comeco";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, carregarNorma } from "./prova-lib";

/** "com $x^2$, _itálico_, ~subscrito~, ^sobrescrito^ e [[obra]]" em trechos. */
export const t = (escrito: string): Trecho[] =>
  escrito.split(/(\$[^$]*\$|_[^_]+_|~[^~]+~|\^[^^]+\^|\[\[[^\]]*\]\])/).flatMap((p): Trecho[] => {
    if (!p) return [];
    if (p.length > 2 && p.startsWith("$")) return [{ formula: p.slice(1, -1) }];
    if (p.startsWith("[[")) return [{ citacao: { tipo: "parenteses", obras: p.slice(2, -2).split(",").map((referencia) => ({ referencia })) } }];
    const marca = ({ _: "italico", "~": "subscrito", "^": "sobrescrito" } as const)[p[0] as "_"];
    return p.length > 2 && marca && p.endsWith(p[0]) ? [{ texto: p.slice(1, -1), marcas: [marca] }] : [{ texto: p }];
  });
const p = (escrito: string): Bloco => ({ tipo: "paragrafo", trechos: t(escrito) });
const h = (nivel: 1 | 2, escrito: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(escrito) });

const obra = (dados: Partial<Referencia> & Pick<Referencia, "id">, titulo: string, subtitulo?: string): Referencia => {
  const r = comOTitulo({ tipo: "artigo", autores: [], ...dados, titulo: "" } as Referencia, "titulo", t(titulo), MARCAS_DO_TITULO_DA_OBRA);
  return subtitulo ? comOTitulo(r, "subtitulo", t(subtitulo), MARCAS_DO_TITULO_DA_OBRA) : r;
};
const REFERENCIAS: Referencia[] = [
  obra({ id: "cms", autores: [{ sobrenome: "Prado", prenomes: "Marina" }], publicacao: { titulo: "Revista de Física", volume: "12", paginas: "3-19" }, data: { ano: 2024 } } as never, "Produção de ítrio a $\\sqrt{s_{NN}}=5{,}02$ TeV"),
  obra({ id: "decaimento", autores: [{ sobrenome: "Lima", prenomes: "Rui" }], publicacao: { titulo: "Física Hoje", volume: "3", paginas: "1-9" }, data: { ano: 2023 } } as never, "O decaimento $B^0_s\\to\\mu^+\\mu^-$", "um limite novo"),
  obra({ id: "carbono", tipo: "livro", autores: [{ sobrenome: "Alves", prenomes: "Bia" }], editora: "Exemplo", cidade: "Recife", data: { ano: 2020 } } as never, "O ciclo do CO~2~ no solo"),
  obra({ id: "semautor", publicacao: { titulo: "Notas de Física", volume: "1", paginas: "2-4" }, data: { ano: 2022 } } as never, "$\\hbar\\omega$ em átomos frios de rubídio e de lítio"),
];
const TEXTO: Bloco[] = [
  h(1, "Introdução"),
  p("A produção já foi medida [[cms]], e o decaimento também [[decaimento]]. O carbono do solo é outro assunto [[carbono]], como a nota sem autor [[semautor]]."),
  h(1, "O valor de $x_i$ e o H~x~ de _Homo sapiens_"),
  p("Um parágrafo."),
  { tipo: "referencias" } as Bloco,
];

const EM_INGLES = "Correlations at $\\raiz=5.02$ TeV in p~T~ bins of _Homo sapiens_";
const base = (artigo: boolean): Documento => {
  const vazio = documentoVazio();
  const comTitulo = comOTitulo({ ...vazio.dados, tipo: artigo ? "artigo" : "tcc" } as Documento["dados"], "titulo", t(artigo ? "Correlações a $\\raiz=5{,}02$ TeV" : "Correlações a $\\raiz=5{,}02$ TeV e x~i~ em _Homo sapiens_"));
  return {
    ...vazio,
    dados: { ...comOTitulo(comTitulo, "subtitulo", t("o caso do $\\hbar\\omega$ e do p~T~")), autores: ["Marina Alves Prado"], orientador: "Rui Teles Moura", cidade: "Florianópolis", ano: 2026, instituicao: "Universidade de Exemplo", curso: "Física", banca: [{ orientador: true }] } as Documento["dados"],
    atalhos: [{ nome: "raiz", valor: "\\sqrt{s_{NN}}" }] as never,
    blocos: TEXTO,
    referencias: REFERENCIAS,
  };
};
const resumo = (idioma: string, titulo?: string): Resumo => ({ ...(titulo ? comOTitulo({ titulo: "" }, "titulo", t(titulo)) : {}), tipo: "resumo", idioma, paragrafos: [t("O resumo, com $\\hbar\\omega$.") as never], palavrasChave: ["um", "dois"] }) as Resumo;

/** O trabalho de prova, com os atalhos já valendo. `artigo`: na APA, com o título também no começo do texto. */
export function trabalhoDosTitulos(norma: Pick<NormaDoTrabalho, "modelo">, artigo = false): Documento {
  const doc = comOsAtalhos(base(artigo) as Documento);
  const blocos = artigo ? [{ tipo: "paginaDeTitulo" }, resumo("pt-BR"), resumo("en", EM_INGLES)] : [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "folhaDeAprovacao" }, resumo("pt-BR"), resumo("en", EM_INGLES), { tipo: "sumario" }];
  const naLista = comOsAtalhos(naListaDoTrabalho({ ...doc, abertura: { guardados: [], semIdentificacao: false, blocos: blocos as never } } as never, norma.modelo));
  return artigo ? comecandoPeloTitulo(naLista, norma.modelo) : naLista;
}

/** Os dois trabalhos, com a norma de cada um. */
export const PROVAS_DOS_TITULOS = [
  { nome: "Prova dos títulos (ABNT)", arquivo: "abnt.txt", artigo: false, ajustes: {} },
  { nome: "Prova dos títulos (APA)", arquivo: "apa.txt", artigo: true, ajustes: {} },
] as const;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? "testes/titulos/saida";
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  for (const { nome, arquivo, artigo, ajustes } of PROVAS_DOS_TITULOS) {
    const norma = carregarNorma(arquivo, ajustes);
    const doc = trabalhoDosTitulos(norma, artigo);
    const agora = "2026-12-31T12:00:00.000Z";
    writeFileSync(join(pasta, `${nome}.apud`), escreverArquivo({ nome, modelo: carregarModelo(arquivo), ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: doc }));
    writeFileSync(join(pasta, `${nome}.docx`), await documentoParaWordComLista(doc, norma.modelo, { titulo: nome, csl: norma.csl }));
    writeFileSync(join(pasta, `${nome}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { titulo: nome, csl: norma.csl } as never).texto);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo: nome, csl: norma.csl });
    writeFileSync(join(pasta, `${nome}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${nome}.pdf`), compilador.pdf(r.result));
  }
}
