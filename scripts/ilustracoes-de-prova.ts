// As mudanças no documento de prova que a 3n-2a usa (as ilustrações por
// dentro): os testes do conversor (src/conversor/ilustracoes-por-dentro.test.ts),
// os casos do gabarito do código (scripts/codigo-lib.ts) e o .apud de exemplo
// (testes/exemplos/ilustracoes-por-dentro.apud). Cada uma recebe o documento e
// devolve outro, sem mexer no de entrada.

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import type { BlocoDaAbertura } from "../src/documento/modelo";

/**
 * O documento de prova com três figuras a mais, logo depois da primeira, cada
 * uma com uma espécie que a ABNT lista (Fotografia, Mapa, Fotografia), e, na
 * Abertura, as listas de ilustrações pedidas no lugar da que havia (undefined:
 * a lista de todas juntas; uma espécie: a lista dela).
 */
export const comEspecies =
  (listas: (string | undefined)[]) =>
  (d: DocumentoDeAntes): DocumentoDeAntes => {
    const figura = d.blocos.find((b) => b.tipo === "figura")!;
    const outra = (especie: string, titulo: string) => ({ ...figura, id: undefined, especie, titulo: [{ texto: titulo }] });
    const i = d.blocos.indexOf(figura) + 1;
    const blocos = [
      ...d.blocos.slice(0, i),
      outra("Fotografia", "Fachada do serviço"),
      outra("Mapa", "Território atendido"),
      outra("Fotografia", "Sala de espera"),
      ...d.blocos.slice(i),
    ];
    const semListas = d.abertura.blocos.filter((b) => b.tipo !== "listaDeIlustracoes");
    const depois = semListas.findIndex((b) => b.tipo === "listaDeTabelas" || b.tipo === "listaDeSiglas" || b.tipo === "listaDeSimbolos" || b.tipo === "sumario");
    const lugar = depois === -1 ? semListas.length : depois;
    const novas: BlocoDaAbertura[] = listas.map((especie) => (especie ? { tipo: "listaDeIlustracoes", especie } : { tipo: "listaDeIlustracoes" }));
    return { ...d, blocos, abertura: { ...d.abertura, blocos: [...semListas.slice(0, lugar), ...novas, ...semListas.slice(lugar)] } };
  };

/** A identificação da figura embaixo e centralizada, e a tabela em cima, como num modelo de faculdade. */
export const REGRAS_DA_IDENTIFICACAO_EMBAIXO: [elemento: string, propriedade: string, valor: string][] = [
  ["ilustracoes.figura", "lugar da identificação", "embaixo"],
  ["ilustracoes.figura", "alinhamento da identificação", "centralizado"],
  ["ilustracoes.figura", "alinhamento da fonte", "centralizado"],
];
