// A velocidade das citações num estilo importado (14a-2): quando só uma
// citação muda, ou entra uma nova, o processador refaz só ela
// (processCitationCluster), e não todas. Este teste confere que o resultado é
// o mesmo da montagem inteira, numa sequência de edições ao acaso, num estilo
// numérico (os números de depois mudam juntos) e num de autor e data (as
// letras e os desempates).

import { describe, expect, it, vi } from "vitest";
import { estiloDoZotero, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { normaDoTrabalho } from "../modelos/norma";
import { montarCitacoes, type ObraNaChamada, type PedacoDaLista } from "./lista";
import { pedidoAoEstilo } from "./do-estilo";
import { documentoVazio, type Bloco, type Documento, type Referencia } from "../documento/modelo";
import CSL from "citeproc";

vi.setConfig({ testTimeout: 120_000 });

const SOBRENOMES = ["Silva", "Souza", "Lima", "Costa", "Silva"];
const REFS: Referencia[] = Array.from({ length: 12 }, (_, i) => ({
  id: `r${i}`,
  tipo: "livro",
  autores: [{ sobrenome: SOBRENOMES[i % 5], prenomes: i % 2 ? "Ana" : "Bruno" }],
  titulo: `Obra ${i}`,
  data: { ano: 2000 + (i % 3) },
  editora: "Vozes",
  cidade: "Petrópolis",
}));

/** Um gerador de números ao acaso que se repete (a mesma sequência a cada vez que o teste roda). */
function aoAcaso(semente: number) {
  let s = semente;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s % n;
  };
}

const citacaoAoAcaso = (sorteio: (n: number) => number): Bloco => ({
  tipo: "paragrafo",
  trechos: [
    { texto: "Texto " },
    {
      citacao: {
        tipo: "parenteses",
        obras: Array.from({ length: 1 + sorteio(2) }, () => ({ referencia: `r${sorteio(12)}`, ...(sorteio(3) === 0 ? { localizador: { tipo: "pagina" as const, valor: String(1 + sorteio(90)) } } : {}) })),
      },
    },
  ],
});

const texto = (pedacos: PedacoDaLista[]) => pedacos.map((p) => p.texto).join("");

/** A montagem inteira, num processador novo: o mesmo estilo com um comentário a mais (outro estilo guardado). */
let rodada = 0;
function inteira(csl: string, itens: Parameters<typeof montarCitacoes>[1], chamadas: ObraNaChamada[][]) {
  rodada++;
  return montarCitacoes(csl.replace("</style>", `<!-- conferência ${rodada} --></style>`), itens, chamadas);
}

/** Quantas vezes o processador refez tudo e quantas refez só uma chamada. */
function contando<T>(f: () => T): { feito: T; tudo: number; uma: number } {
  const proto = CSL.Engine.prototype as unknown as Record<"rebuildProcessorState" | "processCitationCluster", (...a: unknown[]) => unknown>;
  const conta = { tudo: 0, uma: 0 };
  const antes = { tudo: proto.rebuildProcessorState, uma: proto.processCitationCluster };
  proto.rebuildProcessorState = function (this: unknown, ...a: unknown[]) {
    conta.tudo++;
    return antes.tudo.apply(this, a);
  };
  proto.processCitationCluster = function (this: unknown, ...a: unknown[]) {
    conta.uma++;
    return antes.uma.apply(this, a);
  };
  try {
    return { feito: f(), ...conta };
  } finally {
    proto.rebuildProcessorState = antes.tudo;
    proto.processCitationCluster = antes.uma;
  }
}

function conferirEdicoes(csl: string, perfil: ReturnType<typeof normaDoTrabalho>["perfil"], semente: number) {
  const sorteio = aoAcaso(semente);
  const vezes = { tudo: 0, uma: 0 };
  let blocos: Bloco[] = Array.from({ length: 8 }, () => citacaoAoAcaso(sorteio));
  for (let passo = 0; passo < 40; passo++) {
    // Uma edição: mudar uma citação, pôr uma nova, apagar uma ou trocar duas de lugar.
    const tipo = sorteio(4);
    const k = sorteio(blocos.length);
    if (tipo === 0) blocos = blocos.map((b, i) => (i === k ? citacaoAoAcaso(sorteio) : b));
    else if (tipo === 1) blocos = [...blocos.slice(0, k), citacaoAoAcaso(sorteio), ...blocos.slice(k)];
    else if (tipo === 2 && blocos.length > 2) blocos = blocos.filter((_, i) => i !== k);
    else if (blocos.length > 1) {
      const j = (k + 1) % blocos.length;
      blocos = blocos.map((b, i) => (i === k ? blocos[j] : i === j ? blocos[k] : b));
    }
    const doc: Documento = { ...documentoVazio(), referencias: REFS, blocos: [...blocos, { tipo: "referencias" }] };
    const { itens, chamadas } = pedidoAoEstilo(doc, perfil, csl);
    const { feito: rapido, tudo, uma } = contando(() => montarCitacoes(csl, itens, chamadas, false));
    vezes.tudo += tudo;
    vezes.uma += uma;
    const certo = inteira(csl, itens, chamadas);
    expect(rapido.citacoes.map(texto), `passo ${passo}`).toEqual(certo.citacoes.map(texto));
    // A lista do mesmo processador, pedida depois (a Prévia), bate com a da montagem inteira.
    if (passo % 5 === 0) expect(montarCitacoes(csl, itens, chamadas).lista!.referencias.map((r) => texto(r.pedacos)), `passo ${passo}`).toEqual(certo.lista!.referencias.map((r) => texto(r.pedacos)));
  }
  // As duas formas rodaram: refazer só uma chamada (mudar, pôr) e refazer tudo (apagar, trocar de lugar, obra nova).
  expect(vezes.uma).toBeGreaterThan(5);
  expect(vezes.tudo).toBeGreaterThan(5);
}

describe("refazer só as citações que mudaram (14a-2)", () => {
  it("no Vancouver, dá o mesmo que montar tudo de novo", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl");
    const n = normaDoTrabalho(modelo, estilosDoApud());
    conferirEdicoes(n.csl, n.perfil, 7);
  });

  it("no IEEE, dá o mesmo que montar tudo de novo", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "ieee.csl");
    const n = normaDoTrabalho(modelo, estilosDoApud());
    conferirEdicoes(n.csl, n.perfil, 11);
  });

  it("num estilo de autor e data (a APA do Zotero, com as letras 2000a), dá o mesmo que montar tudo de novo", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "ieee.csl");
    const n = normaDoTrabalho(modelo, estilosDoApud());
    conferirEdicoes(estiloDoZotero("apa.csl"), n.perfil, 23);
  });

  it("mudar uma citação não refaz as outras do zero: o processador guarda o que tinha", () => {
    const { modelo } = modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl");
    const n = normaDoTrabalho(modelo, estilosDoApud());
    const csl = n.csl.replace("</style>", "<!-- guarda --></style>");
    const blocos = (pagina: string): Bloco[] => [
      { tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "r1" }] } }] },
      { tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "r2", localizador: { tipo: "pagina", valor: pagina } }] } }] },
      { tipo: "referencias" },
    ];
    const pedido = (pagina: string) => pedidoAoEstilo({ ...documentoVazio(), referencias: REFS, blocos: blocos(pagina) }, n.perfil, csl);
    const a = pedido("1");
    montarCitacoes(csl, a.itens, a.chamadas, false);
    const b = pedido("2");
    const rebuild = vi.fn();
    // Espia o processador: a segunda volta não pode chamar o rebuildProcessorState.
    const r = montarCitacoesEspiando(csl, b, rebuild);
    expect(r.citacoes.map(texto)).toEqual(["(1)", "(2)"]);
    expect(rebuild).not.toHaveBeenCalled();
  });
});

/** Monta as citações com o rebuildProcessorState do processador espiado. */
function montarCitacoesEspiando(csl: string, pedido: { itens: Parameters<typeof montarCitacoes>[1]; chamadas: ObraNaChamada[][] }, espia: () => void) {
  const proto = CSL.Engine.prototype as unknown as { rebuildProcessorState: (...a: unknown[]) => unknown };
  const antes = proto.rebuildProcessorState;
  proto.rebuildProcessorState = function (this: unknown, ...a: unknown[]) {
    espia();
    return antes.apply(this, a);
  };
  try {
    return montarCitacoes(csl, pedido.itens, pedido.chamadas, false);
  } finally {
    proto.rebuildProcessorState = antes;
  }
}
