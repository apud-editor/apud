// @vitest-environment jsdom
// R27o-7: o .docx com as figuras e as tabelas no fim, o número em romanos e a legenda corrida volta a abrir com elas inteiras.

import { describe, expect, it } from "vitest";
import { apendice, artigoDeProva, fig, h, NO_FIM, p, tab, trabalhoCom } from "../../../scripts/figuras-e-tabelas-de-prova";
import { textoSimples, type Bloco } from "../../documento/modelo";
import { documentoParaWordComLista } from "../../word/com-lista";
import { semORotulo } from "./corpo-comum";
import { lerDocx } from "./docx";
import { traduzir } from "./tradutor";

async function volta(blocos: Bloco[], ajustes: Record<string, string>, arquivo = "abnt.txt") {
  const { doc, modelo, csl } = trabalhoCom(blocos, ajustes, arquivo);
  const lido = await traduzir(lerDocx(await documentoParaWordComLista(doc, modelo, { csl })).documento);
  return lido.blocos;
}
const ilustracoes = (blocos: Bloco[]) =>
  blocos.flatMap((b) => (b.tipo === "figura" || b.tipo === "tabela" ? [`${b.tipo}: ${textoSimples(b.titulo).trim()} [${textoSimples(b.fonte).trim()}]${b.nota?.length ? ` (${textoSimples(b.nota).trim()})` : ""}`] : []));
const soltos = (blocos: Bloco[]) => blocos.flatMap((b) => (b.tipo === "paragrafo" ? [textoSimples(b.trechos).trim()] : [])).filter((t) => /Figura|Tabela|explicação/i.test(t) && !/^(abre|segue)/.test(t));

describe("o .docx da R27o-7 aberto de novo", () => {
  it("as que foram para o fim voltam inteiras, no fim", async () => {
    const blocos = await volta(artigoDeProva(), NO_FIM);
    expect(ilustracoes(blocos)).toEqual(["tabela: Dadost1 [Origemt1]", "tabela: Dadost2 [Origemt2]", "figura: Primeira [Autoriaf1]", "figura: Segunda [Autoriaf2]", "figura: Terceira [Autoriaf3]", "figura: Anexada [Autoriaf4]"]);
    expect(soltos(blocos)).toEqual([]);
  });

  it("o número em romanos ou em letras e a barra não ficam no título", async () => {
    for (const forma of ["romanos", "letras"])
      for (const numeração of ["sequência única", "por capítulo"]) {
        const ajustes = { "Ilustrações › Figura › forma do número": forma, "Ilustrações › Tabela › forma do número": forma, "Ilustrações › Identificação › separador": "barra", ...(numeração === "por capítulo" ? { "Ilustrações › numeração": numeração } : {}) };
        const blocos = await volta([h("Um"), fig("a"), fig("b"), tab("c", 2), tab("d", 2)], ajustes);
        expect(ilustracoes(blocos), `${forma} ${numeração}`).toEqual(["figura: Desenhoa [Autoriaa]", "figura: Desenhob [Autoriab]", "tabela: Dadosc [Origemc]", "tabela: Dadosd [Origemd]"]);
      }
  });

  it("por capítulo, a figura e a tabela do apêndice (“Figura A.1”) também voltam só com o título", async () => {
    const blocos = await volta([h("Um"), p("texto"), apendice("ROTEIRO"), fig("a"), tab("c", 2)], { "Ilustrações › numeração": "por capítulo" });
    expect(ilustracoes(blocos)).toEqual(["figura: Desenhoa [Autoriaa]", "tabela: Dadosc [Origemc]"]);
  });

  it("numa legenda em que o Word não conta o número, a letra é do título: nada se perde", () => {
    const legenda = (texto: string) => semORotulo([{ tipo: "texto", texto }]).map((x) => (x.tipo === "texto" ? x.texto : "")).join("");
    for (const titulo of ["Vitamina C – níveis", "Figura civil – estudo", "Retrato D. Pedro II", "Foto A. C. Jobim", "Gráfico CD: gravação", "Mapa C", "Desenho A-B"]) expect(legenda(titulo)).toBe(titulo);
    expect(legenda("Tabela 2.4 | Dados")).toBe("Dados");
  });

  it("a nota na linha do título não se perde", async () => {
    const nota = { nota: [{ texto: "A explicação segue." }] };
    for (const onde of ["em cima", "embaixo"]) {
      const blocos = await volta([h("Um"), fig("a", nota), tab("c", 2, nota), fig("s", { ...nota, fonte: [] })], { "Ilustrações › Fonte e nota › lugar da nota": "na linha do título", "Ilustrações › Figura › lugar da identificação": onde, "Ilustrações › Tabela › lugar da identificação": onde });
      expect(ilustracoes(blocos), onde).toEqual(["figura: Desenhoa [Autoriaa A explicação segue.]", "tabela: Dadosc [Origemc A explicação segue.]", "figura: Desenhos [A explicação segue.]"]);
      expect(soltos(blocos), onde).toEqual([]);
    }
  });
});
