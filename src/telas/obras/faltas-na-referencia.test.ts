// O que falta, em amarelo, na referência pronta do formulário (R6j, M-53): pelo motor de verdade (citeproc, sem worker),
// os nomes dos campos que faltam chegam inteiros à referência, entre os marcadores, e a tela os separa.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { montarLista } from "../../citacoes/lista";
import { conferirModelos, type Arquivo } from "../../modelos/conferir";
import { normaDoTrabalho } from "../../modelos/norma";
import { formularioVazio } from "../../referencias/formulario";
import { esbocoDaReferencia, obrasNoEstilo, type MontarItens } from "../../referencias/previa-do-formulario";
import { comAsFaltas, fraseDasFaltas, pedacosComFaltas } from "./faltas-na-referencia";

const PASTA = join(import.meta.dirname, "..", "..", "..", "modelos");
const lerPasta = (p: string): Arquivo[] =>
  readdirSync(p)
    .filter((n) => n.endsWith(".txt"))
    .map((nome) => ({ nome, conteudo: readFileSync(join(p, nome), "utf8") }));
const ESTILOS = readdirSync(join(PASTA, "estilos"))
  .filter((n) => n.endsWith(".csl"))
  .map((nome) => ({ nome, conteudo: readFileSync(join(PASTA, "estilos", nome), "utf8") }));
const MODELOS = [...lerPasta(PASTA), ...lerPasta(join(PASTA, "exemplos"))];
const norma = (arquivo: string) => normaDoTrabalho(conferirModelos(MODELOS).find((x) => x.arquivo === arquivo)!.resolvido!, ESTILOS);

describe("o que falta na referência pronta (R6j)", () => {
  it("a frase: “Falta: x”, “Faltam: x e y”, “Faltam: x, y e z”; nada quando não falta", () => {
    expect(fraseDasFaltas([])).toBeNull();
    expect(fraseDasFaltas([{ rotulo: "Revista" }])).toBe("Falta: revista");
    expect(fraseDasFaltas([{ rotulo: "Revista" }, { rotulo: "Páginas" }])).toBe("Faltam: revista e páginas");
    expect(fraseDasFaltas([{ rotulo: "Cidade" }, { rotulo: "Editora" }, { rotulo: "Ano" }])).toBe("Faltam: cidade, editora e ano");
  });

  for (const arquivo of ["abnt.txt", "apa.txt"]) {
    it(`no ${arquivo}: o livro sem editora mostra “[editora]” separado do resto, e o resto sai como sempre`, async () => {
      const n = norma(arquivo);
      const montar: MontarItens = async (itens) => montarLista(n.csl, itens);
      const f = formularioVazio("livro");
      f.texto.titulo = "Psicologia política";
      f.autores = [{ tipo: "pessoa", sobrenome: "Martín-Baró", prenomes: "Ignacio" }];
      f.data = { ano: "1989", mes: "", dia: "" };
      const r = esbocoDaReferencia(comAsFaltas(f, [{ chave: "editora", rotulo: "Editora" }]), { existentes: [] })!;
      const [pedacos] = await obrasNoEstilo([r], n.perfil, montar);
      const partes = pedacosComFaltas(pedacos);
      expect(partes.filter((p) => p.falta).map((p) => p.texto)).toEqual(["editora"]);
      const resto = partes.filter((p) => !p.falta).map((p) => p.texto).join("");
      expect(resto).toContain("Psicologia política");
      expect(resto).not.toMatch(/[\uE000\uE001]/);
    });
  }

  it("sem falta, o formulário não muda", () => {
    const f = formularioVazio("livro");
    expect(comAsFaltas(f, [])).toBe(f);
  });
});
