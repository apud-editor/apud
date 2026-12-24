// O Markdown de uma página de anotações e o que se importa do Notion (R15f). O que sai volta igual: a página inteira, sorteada.

import { describe, expect, it } from "vitest";
import type { Biblioteca } from "../../biblioteca/biblioteca";
import type { Localizador, Referencia } from "../../documento/referencias";
import { CORES_DO_MARCA_TEXTO, MARCAS, type ConteudoDoBloco, type ObraDaAnotacao, type PaginaDeAnotacoes, type TextoDaAnotacao } from "../modelo";
import { chaveDoBloco } from "../somar";
import { nomesDasObras, obraDaAnotacao } from "../tela/lista";
import { textoArrumado } from "./corrido";
import { nomeNoArquivo, obrasPeloTitulo } from "./de-quem";
import { paginaEmMarkdown } from "./escrever";
import { blocosPara, lerPagina } from "./ler";

const livro = (id: string, sobrenome: string, ano: string, titulo: string): Referencia => ({ id, tipo: "livro", titulo, autores: sobrenome ? [{ sobrenome, prenomes: "Ana" }] : [], ano: Number(ano) }) as unknown as Referencia;
const biblioteca = {
  obras: [
    livro("r1", "Silva", "2019", "Ética e *cuidado* [no] serviço"),
    livro("r2", "Silva", "2019", "Outra obra: (um) estudo, 2ª ed."),
    livro("r3", "Costa", "2005", "Resolução n. 5"),
    livro("r4", "", "2010", "Sem autor, com vírgula"),
  ].map((obra, i) => ({ codigo: `o${i}`, obra, criadaEm: "", mudadaEm: "" })),
} as unknown as Biblioteca;
const obras: ObraDaAnotacao[] = biblioteca.obras.map(obraDaAnotacao);
const chamar = nomesDasObras(biblioteca);
const nome = (o: ObraDaAnotacao) => nomeNoArquivo(chamar, "codigo" in o ? (obras.find((x) => x.codigo === o.codigo) ?? o) : o);

function sorteador(semente: number) {
  let x = (semente + 1) * 2654435761;
  const n = (ate: number) => {
    x = Math.imul(x ^ (x >>> 15), 2246822507);
    x = Math.imul(x ^ (x >>> 13), 3266489909);
    x ^= x >>> 16;
    return (x >>> 0) % ate;
  };
  return { n, um: <T,>(l: readonly T[]): T => l[n(l.length)], talvez: (em: number) => n(em) === 0 };
}

const PEDACOS = ["casa", "a escuta", "ética", " ", " ", " e ", ", ", ". ", "*", "**", "_", "__", "~", "~~", "=", "==", "`", "[", "]", "(", ")", "<", ">", "<u>", "</mark>", "#", "# ", "- ", "1. ", "+ ", "1) ", "[ ] ", "[x] ", "\\", "|", "&amp;", "!", "![", "](", "$", "$$", "%%", "^[", "[^1]", ":", ": ", "::: ", "---", "***", "p. 31", "(p. 31)", "(em: x)", "apud", "Comentário:", "Referência: ", "Nota: ", "https://exemplo.org/a_b", "www.exemplo.org", "@silva2020", "[@silva2020]", "[[nota]]", "“aspas”", "é", "😀", "{.classe}", " ^abc123", "\t", "bem-", "\"", "'", "…"];

function texto(s: ReturnType<typeof sorteador>, { quebra = true, vazio = false } = {}): TextoDaAnotacao {
  const t: TextoDaAnotacao = [];
  const quantos = vazio && s.talvez(6) ? 0 : 1 + s.n(5);
  for (let i = 0; i < quantos; i++) {
    let x = "";
    for (let j = 0; j <= s.n(4); j++) x += s.um(PEDACOS);
    if (quebra && s.talvez(4)) x += s.talvez(4) ? "\n\n" : "\n";
    const marcas = s.talvez(2) ? MARCAS.filter(() => s.talvez(3)) : [];
    t.push({ texto: x, ...(marcas.length ? { marcas } : {}), ...(s.talvez(4) ? { marcaTexto: s.um(CORES_DO_MARCA_TEXTO) } : {}) });
  }
  return t;
}

const LOCALIZADORES: Localizador[] = [{ tipo: "pagina", valor: "31" }, { tipo: "pagina", valor: "31-32" }, { tipo: "pagina", valor: "xii" }, { tipo: "outro", rotulo: "cap.", valor: "3" }, { tipo: "outro", rotulo: "art.", valor: "5º" }, { tipo: "outro", rotulo: "", valor: "1:56" }] as Localizador[];

function pagina(semente: number): { p: PaginaDeAnotacoes; daPagina: ObraDaAnotacao | null; titulo: string } {
  const s = sorteador(semente);
  const daPagina = s.talvez(3) ? null : s.um(obras);
  const blocos = Array.from({ length: 1 + s.n(8) }, (_, i) => {
    const codigo = `a${i}`;
    const tipo = s.um(["texto", "texto", "titulo", "subtitulo", "item", "item", "item-numerado", "tarefa", "citacao", "citacao", "citacao", "divisoria"] as const);
    if (tipo === "divisoria") return { codigo, tipo };
    if (tipo === "tarefa") return { codigo, tipo, feita: s.talvez(2), texto: texto(s) };
    if (tipo !== "citacao") return { codigo, tipo, texto: texto(s, { vazio: true }) };
    const outra = s.talvez(4) ? s.um(obras) : null;
    return {
      codigo,
      tipo,
      trecho: texto(s, { vazio: true }),
      ...(s.talvez(2) ? { localizador: s.um(LOCALIZADORES) } : {}),
      ...(s.talvez(2) ? { comentario: texto(s) } : {}),
      ...(s.talvez(5) ? { original: s.um(["Conama, 2005", "Freud", "Brasil, 1988, art. 5º"]) } : {}),
      ...(s.talvez(8) ? { referenciaOriginal: s.um(obras).codigo } : {}),
      ...(outra && outra.codigo !== daPagina?.codigo ? { obra: outra } : {}),
    };
  }) as PaginaDeAnotacoes["blocos"];
  const dono = daPagina ? ({ tipo: "obra", obra: daPagina } as const) : ({ tipo: "ninguem", titulo: "Anotações *soltas*" } as const);
  return { p: { codigo: "p1", dono, criadaEm: "", mudadaEm: "", blocos }, daPagina, titulo: daPagina ? nome(daPagina).titulo : "Anotações *soltas*" };
}

/** O que a página diz, sem o que não se vê: as linhas em branco e os espaços nas pontas. */
function oQueDiz(blocos: ReadonlyArray<object>): string[] {
  return (blocos as PaginaDeAnotacoes["blocos"]).flatMap((b) => {
    if (b.tipo === "divisoria" || b.tipo === "aparece") return ["—"];
    let c = b as ConteudoDoBloco & { obra?: ObraDaAnotacao };
    if (c.tipo === "citacao") {
      const { comentario, ...resto } = c;
      const dito = textoArrumado(comentario ?? []);
      c = { ...resto, trecho: textoArrumado(c.trecho), ...(dito.length ? { comentario: dito } : {}) };
      if (!c.trecho.length && !dito.length && !c.localizador && !c.original && !c.referenciaOriginal) return [];
    } else {
      c = { ...c, texto: textoArrumado(c.texto) };
      if (!c.texto.length) return [];
    }
    return [chaveDoBloco({ ...c, codigo: "" })];
  });
}

async function vaiEVolta(semente: number): Promise<void> {
  const { p, daPagina, titulo } = pagina(semente);
  const md = paginaEmMarkdown(p, { titulo, ...(daPagina ? { referencia: [{ texto: "SILVA, Ana. " }, { texto: titulo, marcas: ["negrito" as const] }, { texto: ". 2019." }], daPagina: nome(daPagina) } : {}), nomeDaObra: nome });
  const lida = await lerPagina(md, "");
  const volta = blocosPara(lida, obrasPeloTitulo(biblioteca, chamar), daPagina);
  const [quero, veio] = [oQueDiz(p.blocos), oQueDiz(volta)];
  if (lida.titulo !== titulo || JSON.stringify(quero) !== JSON.stringify(veio)) {
    const i = quero.findIndex((x, j) => x !== veio[j]);
    throw new Error(`semente ${semente}, título “${lida.titulo}”, bloco ${i}:\nquero ${quero[i]}\nveio  ${veio[i]}\n${md}`);
  }
}

const [DE, ATE] = (process.env.APUD_SORTEIOS ?? "0 60").split(" ").map(Number);

describe("o Markdown de uma página volta igual", () => {
  it("sorteada, com todas as marcas, comentários, páginas e obras", async () => {
    const erros: string[] = [];
    for (let s = DE; s < ATE; s++) await vaiEVolta(s).catch((e: Error) => erros.push(e.message));
    expect(erros.length + (erros[0] ? `\n${erros.slice(0, 6).join("\n=====\n")}` : "")).toBe("0");
  });
});
