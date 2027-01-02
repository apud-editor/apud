// O número das figuras e das tabelas em romanos ou em letras (R27o-7): a mesma conta vale para o PDF, o Word, a tela, as
// listas e as referências cruzadas.
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { aplicarAjustes } from "./ajustes";
import { alvosDasReferencias } from "./alvos";
import { modeloEmbutido } from "./embutidos";
import { numerarIlustracoes } from "./ilustracoes";

const com = (nome: string, ajustes: Record<string, string>) => {
  const r = aplicarAjustes(modeloEmbutido(nome), ajustes);
  if (r.recusadas.length) throw new Error(r.mensagens.map((m) => m.texto).join("\n"));
  return r.modelo;
};
const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
const figura = (especie?: string): Bloco => ({ tipo: "figura", imagem: "x", ...(especie ? { especie } : {}), titulo: [{ texto: "T" }], fonte: [] }) as Bloco;
const tabela = (especie?: "quadro"): Bloco => ({ tipo: "tabela", cabecalho: 1, linhas: [[[{ texto: "a" }]]], ...(especie ? { especie } : {}), titulo: [{ texto: "T" }], fonte: [] }) as unknown as Bloco;
const codigo: Bloco = { tipo: "codigo", codigo: "x", titulo: [], fonte: [] } as unknown as Bloco;
const blocos = [titulo("Um"), figura(), tabela(), titulo("Dois"), figura(), figura("Quadro"), tabela("quadro"), tabela(), tabela(), codigo];
const numeros = (nome: string, ajustes: Record<string, string>) => numerarIlustracoes(blocos, com(nome, ajustes)).map((n) => `${n.rotulo} ${n.numeroEscrito}`);

describe("a forma do número das figuras e das tabelas", () => {
  it("cada uma tem a dela; o quadro segue as figuras, e o código fica em arábicos", () => {
    expect(numeros("ABNT", { "Ilustrações › Tabela › forma do número": "romanos" })).toEqual(["Figura 1", "Tabela I", "Figura 2", "Quadro 1", "Quadro 2", "Tabela II", "Tabela III", "Código 1"]);
    expect(numeros("ABNT", { "Ilustrações › Figura › forma do número": "letras" })).toEqual(["Figura A", "Tabela 1", "Figura B", "Quadro A", "Quadro B", "Tabela 2", "Tabela 3", "Código 1"]);
  });

  it("onde o quadro conta como tabela, ele segue a tabela", () => {
    expect(numeros("APA", { "Ilustrações › Tabela › forma do número": "romanos" })).toEqual(["Figura 1", "Tabela I", "Figura 2", "Figura 3", "Tabela II", "Tabela III", "Tabela IV", "Código 1"]);
  });

  it("por capítulo, só muda o número dela, e não o do capítulo", () => {
    expect(numeros("ABNT", { "Ilustrações › numeração": "por capítulo", "Ilustrações › Tabela › forma do número": "romanos" }).filter((n) => n.startsWith("Tabela"))).toEqual(["Tabela 1.I", "Tabela 2.I", "Tabela 2.II"]);
  });

  it("a referência cruzada acompanha", () => {
    const comId = blocos.map((b, i) => ({ ...b, id: `b${i}` })) as Bloco[];
    const m = com("ABNT", { "Ilustrações › Tabela › forma do número": "romanos", "Ilustrações › Tabela › na referência": "Tab. 1" });
    const textos = alvosDasReferencias(comId, m, { tipo: "artigo", titulo: "" }).map((a) => a.texto);
    expect(textos).toEqual(expect.arrayContaining(["Tab. I", "Tab. II", "Tab. III", "Figura 1"]));
  });
});
