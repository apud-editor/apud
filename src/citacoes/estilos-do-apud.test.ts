// A lista dos estilos do próprio Apud (R0c-7, A-M7): escrita uma vez só
// (ESTILOS_DO_APUD, citacoes/estilo-importado.ts). A forma dos dados
// (citacoes/preparar.ts) e as ligações das regras (citacoes/estilos.ts) têm
// uma entrada para cada um, nem mais nem menos (o compilador também cobra), e
// a pasta modelos/estilos tem esses e os estilos prontos, nada além.

import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ehEstiloDoApud, ESTILOS_DO_APUD, ESTILOS_PRONTOS } from "./estilo-importado";
import { LIGACOES_DOS_ESTILOS } from "./estilos";
import { FORMA_DOS_DADOS } from "./preparar";

const PASTA_DOS_ESTILOS = join(import.meta.dirname, "..", "..", "modelos", "estilos");
const ordenados = (nomes: Iterable<string>) => [...nomes].sort();

describe("os estilos do Apud, escritos uma vez", () => {
  it("a forma dos dados e as ligações têm um para cada estilo do Apud", () => {
    expect(ordenados(Object.keys(FORMA_DOS_DADOS))).toEqual(ordenados(ESTILOS_DO_APUD));
    expect(ordenados(Object.keys(LIGACOES_DOS_ESTILOS))).toEqual(ordenados(ESTILOS_DO_APUD));
  });

  it("a pasta modelos/estilos tem os estilos do Apud e os prontos (com os pais), nada além", () => {
    const prontos = ESTILOS_PRONTOS.flatMap((e) => [e.nome, ...(e.pai ? [e.pai] : [])]);
    const naPasta = readdirSync(PASTA_DOS_ESTILOS).filter((n) => n.endsWith(".csl"));
    expect(ordenados(naPasta)).toEqual(ordenados(new Set([...ESTILOS_DO_APUD, ...prontos])));
  });

  it("um estilo importado não é do Apud, mesmo com um nome parecido", () => {
    expect(ESTILOS_DO_APUD.every(ehEstiloDoApud)).toBe(true);
    expect(ehEstiloDoApud("apa-importado.csl")).toBe(false);
    expect(ehEstiloDoApud("ieee.csl")).toBe(false);
  });
});
