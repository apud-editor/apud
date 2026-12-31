// Os títulos com fórmula e com índice (R27e-3) no formulário da obra: entram, saem iguais, seguem o "Passar para minúsculas" e vão do
// livro para o capítulo. Quem muda só o texto não deixa para trás uma aparência que não é mais dele.

import { describe, expect, it } from "vitest";
import { t } from "../../scripts/prova-dos-titulos";
import type { Referencia } from "../documento/modelo";
import { comOTitulo, comoTitulo, MARCAS_DO_TITULO_DA_OBRA, trechosDoTitulo, type ComTitulo } from "../documento/titulo-com-forma";
import { capituloDoLivro, comOTituloNoCampo, formularioParaReferencia, formularioVazio, referenciaParaFormulario, trechosDoCampo, type Formulario } from "./formulario";
import { tituloParaMinusculas, tituloPedeMinusculas } from "./minusculas";

const com = <T extends ComTitulo>(d: T, titulo: string, campo: "titulo" | "subtitulo" = "titulo"): T => comOTitulo(d, campo, t(titulo), MARCAS_DO_TITULO_DA_OBRA);
const trechos = (s: string) => {
  const { texto, forma } = comoTitulo(t(s), MARCAS_DO_TITULO_DA_OBRA);
  return forma ?? [{ texto }];
};
const OBRA: Referencia = com(
  com({ id: "o1", tipo: "artigo", autores: [{ sobrenome: "Alves", prenomes: "Bia" }], titulo: "", data: { ano: 2020 }, publicacao: com({ titulo: "", volume: "3" }, "Anais do $\\pi$") } as Referencia, "Jatos a $\\sqrt{s}=5$ TeV"),
  "o CO~2~",
  "subtitulo",
);
const salvar = (f: Formulario, base?: Referencia) => {
  const r = formularioParaReferencia(f, { existentes: [], base });
  if (!r.ok) throw new Error(JSON.stringify(r.erros));
  return r.referencia;
};

describe("os títulos no formulário da obra", () => {
  it("abrir e salvar sem mexer devolve a mesma obra", () => {
    expect(salvar(referenciaParaFormulario(OBRA), OBRA)).toEqual(OBRA);
  });

  it("escrever uma fórmula: o atalho do trabalho vai por extenso, e o espaço a mais sai", () => {
    const f = comOTituloNoCampo(formularioVazio("livro"), "titulo", [{ texto: "  O valor  de " }, { formula: "\\R", vale: "\\mathbb{R}", legivel: "ℝ" }, { texto: " " }]);
    const r = salvar({ ...f, autores: OBRA.autores.map(() => ({ tipo: "pessoa", sobrenome: "Alves", prenomes: "" })) });
    expect(r.titulo).toBe("O valor de R");
    expect(r.formaDoTitulo).toEqual([{ texto: "O valor de " }, { formula: "\\mathbb{R}", legivel: "R" }]);
  });

  it("um título trocado só no texto, ou apagado, não guarda a aparência de antes", () => {
    const f = referenciaParaFormulario(OBRA);
    const r = salvar({ ...f, texto: { ...f.texto, titulo: "Outro", subtitulo: "", "publicacao.titulo": "Revista" } }, OBRA);
    expect(r).toEqual({ ...OBRA, titulo: "Outro", subtitulo: undefined, formaDoTitulo: undefined, formaDoSubtitulo: undefined, publicacao: { titulo: "Revista", volume: "3" } });
    expect(JSON.stringify(r)).not.toContain("formula");
  });

  it("o capítulo novo leva o título do livro com a fórmula", () => {
    const f = capituloDoLivro({ ...OBRA, tipo: "livro", publicacao: undefined });
    expect(trechosDoCampo(f, "publicacao.titulo")).toEqual(trechosDoTitulo(OBRA));
  });
});

describe("“Passar para minúsculas” com fórmula", () => {
  const passar = (s: string, primeira?: "como estava") => tituloParaMinusculas(trechos(s), primeira);

  it("não muda a fórmula nem o índice", () => {
    expect(passar("Estudo De Jatos A $\\sqrt{S_{NN}}$ No TiO~X~ Quente")).toEqual(trechos("Estudo de jatos a $\\sqrt{S_{NN}}$ no TiO~X~ quente"));
    expect(passar("PRODUÇÃO DE $W^+$ E $Z$")).toEqual(trechos("Produção de $W^+$ e $Z$"));
  });

  it("o título que começa pela fórmula não ganha maiúscula depois dela", () => {
    expect(passar("$B^0$ Em Colisões Novas")).toEqual(trechos("$B^0$ em colisões novas"));
    expect(passar("$B^0$ DECAYS IN HIGH ENERGY")).toEqual(trechos("$B^0$ decays in high energy"));
    expect(passar("Um Limite Novo", "como estava")).toEqual(trechos("Um limite novo"));
  });

  it("as letras da fórmula não fazem o título parecer em maiúsculas", () => {
    expect(tituloPedeMinusculas(trechos("$ABCDEFG$ em gases"))).toBe(false);
    expect(tituloPedeMinusculas(trechos("Estudo De Jatos Quentes $x$"))).toBe(true);
  });
});
