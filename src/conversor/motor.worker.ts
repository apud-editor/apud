// O motor Typst, rodando separado da tela (um "worker"): montar as páginas de
// um trabalho longo leva um tempo, e a digitação não pode travar enquanto isso.

import { createTypstCompiler, createTypstFontBuilder, createTypstRenderer, initOptions, loadFonts } from "@myriaddreamin/typst.ts";
import compiladorWasm from "@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url";
import renderizadorWasm from "@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm?url";
import type { ArquivoDoTypst } from "./elementos";
import { doEndereco } from "./wasm";
import { comOsLugaresNoMotor, ETIQUETA_DOS_LUGARES, type LugaresMedidos } from "./lugar-das-figuras";
import { pdfNoPadrao, type PadraoDoPdf } from "./padrao-do-pdf";
import type { NumeroDaFolha, PosicaoDoBloco } from "../telas/acompanhar";

export type Pedido =
  | { tipo: "iniciar"; fontes: Uint8Array[] }
  /** As letras de novo, todas, com as das equações (R27a-1): o motor já andava sem elas. */
  | { tipo: "letras"; fontes: Uint8Array[] }
  | { tipo: "previa"; id: number; typst: string; arquivos: ArquivoDoTypst[] }
  | { tipo: "pdf"; id: number; typst: string; arquivos: ArquivoDoTypst[]; padrao?: PadraoDoPdf };

export type Resposta =
  | { tipo: "pronto" }
  | { tipo: "letras"; erro?: string }
  | { tipo: "previa"; id: number; svg: string; posicoes: PosicaoDoBloco[]; numeros: NumeroDaFolha[]; largas?: number[] }
  | { tipo: "pdf"; id: number; pdf: Uint8Array; largas?: number[] }
  /** `quebrou`: um erro do WebAssembly (o Typst quebrou por dentro); o motor.ts troca o worker (R0c-11, B-S2). */
  | { tipo: "erro"; id: number | null; mensagem: string; quebrou?: true };

const compilador = createTypstCompiler();
const renderizador = createTypstRenderer();
let pronto: Promise<void> | null = null;

const ARQUIVO = "/trabalho.typ";

/** Quantas montagens um pedaço pronto espera sem ser usado antes de sair da memória. */
const MONTAGENS_NA_MEMORIA = 5;

function mensagemDoTypst(diagnosticos: unknown[] | undefined): string {
  const linhas = (diagnosticos ?? []).map((d) => (typeof d === "string" ? d : JSON.stringify(d)));
  return linhas.length ? linhas.join("\n") : "o Typst não conseguiu montar as páginas";
}

/** O código com o lugar de cada figura que flutua (R27o-4). O texto sem nenhuma volta igual, sem montar nada. */
function comAsFigurasNoLugar(typst: string): Promise<string> {
  return comOsLugaresNoMotor(typst, async (texto) => {
    compilador.addSource(ARQUIVO, texto);
    try {
      const lista = await compilador.runWithWorld({ mainFilePath: ARQUIVO }, async (mundo) => {
        await mundo.compile();
        return mundo.query({ selector: `<${ETIQUETA_DOS_LUGARES}>`, field: "value" }) as Promise<unknown>;
      });
      return (Array.isArray(lista) ? lista[0] : undefined) as LugaresMedidos | undefined;
    } catch {
      // Não montou: a montagem de verdade, logo depois, diz o erro.
      return undefined;
    }
  });
}

async function compilar(typst: string, arquivos: ArquivoDoTypst[], formato: 0 | 1, padrao?: PadraoDoPdf): Promise<Uint8Array> {
  // As imagens das figuras ficam guardadas no motor: cada uma chega uma vez só (motor.ts).
  for (const a of arquivos) compilador.mapShadow(a.caminho, a.dados);
  compilador.addSource(ARQUIVO, await comAsFigurasNoLugar(typst));
  // O PDF comum e a Prévia seguem o caminho de sempre; só o PDF/A escolhe o padrão (6e).
  const r = padrao ? pdfNoPadrao(compilador, ARQUIVO, padrao) : await compilador.compile({ mainFilePath: ARQUIVO, format: formato, diagnostics: "unix" });
  if (!r.result) throw new Error(mensagemDoTypst(r.diagnostics));
  return r.result;
}

/** As equações que saíram menores (R27a-1), pelas marcas que elas deixaram. O texto sem equação em linha própria nem é consultado. */
async function largasDe(typst: string, consultar: (selector: string) => Promise<unknown>): Promise<number[]> {
  if (!typst.includes("#apud-equacao(")) return [];
  try {
    const lista = await consultar("<apud-equacao-larga>");
    return Array.isArray(lista) ? lista.filter((n): n is number => typeof n === "number") : [];
  } catch {
    // Sem as marcas: só falta o aviso.
    return [];
  }
}

/** O que o motor devolve da montagem: um resultado ou as mensagens de erro. */
type Montagem = { result?: Uint8Array; diagnostics?: unknown[] };

/**
 * A prévia: as páginas no formato vetorial e onde cada bloco do texto ficou
 * (página e altura), pelas marcas que o conversor pôs. As duas coisas saem da
 * mesma montagem. Se a consulta das marcas falhar, a prévia só não acompanha o
 * cursor: nada de erro.
 */
async function montarPrevia(typst: string, arquivos: ArquivoDoTypst[]): Promise<{ vetor: Uint8Array; posicoes: PosicaoDoBloco[]; numeros: NumeroDaFolha[]; largas: number[] }> {
  for (const a of arquivos) compilador.mapShadow(a.caminho, a.dados);
  compilador.addSource(ARQUIVO, await comAsFigurasNoLugar(typst));
  return compilador.runWithWorld({ mainFilePath: ARQUIVO }, async (mundo) => {
    const r = mundo.vector({ diagnostics: "unix" }) as Montagem;
    if (!r.result) throw new Error(mensagemDoTypst(r.diagnostics));
    let posicoes: PosicaoDoBloco[] = [];
    try {
      const lista: unknown = await mundo.query({ selector: "<apud-posicoes>", field: "value" });
      const primeira = Array.isArray(lista) ? lista[0] : undefined;
      if (Array.isArray(primeira)) posicoes = primeira as PosicaoDoBloco[];
    } catch {
      // Sem as marcas: a prévia não acompanha o cursor.
    }
    // O número impresso em cada folha (R8d, linha 61). Sem ele, o alto da Prévia mostra só a conta das folhas.
    let numeros: NumeroDaFolha[] = [];
    try {
      const lista: unknown = await mundo.query({ selector: "<apud-numeros>", field: "value" });
      const primeira = Array.isArray(lista) ? lista[0] : undefined;
      if (Array.isArray(primeira)) numeros = primeira as NumeroDaFolha[];
    } catch {
      // Sem as marcas: só a conta das folhas.
    }
    const largas = await largasDe(typst, (selector) => mundo.query({ selector, field: "value" }));
    return { vetor: r.result, posicoes, numeros, largas };
  });
}

self.onmessage = async (e: MessageEvent<Pedido>) => {
  const p = e.data;
  const responder = (r: Resposta, transferir: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(r, transferir);
  try {
    if (p.tipo === "iniciar") {
      pronto = Promise.all([
        compilador.init({
          getModule: () => doEndereco(compiladorWasm),
          // Sem internet: as fontes vêm do programa e do Windows, nunca de um servidor.
          beforeBuild: [initOptions.disableDefaultFontAssets(), loadFonts(p.fontes)],
        }),
        renderizador.init({ getModule: () => doEndereco(renderizadorWasm) }),
      ]).then(() => undefined);
      await pronto;
      responder({ tipo: "pronto" });
      return;
    }
    if (!pronto) throw new Error("o motor ainda não foi iniciado");
    await pronto;
    if (p.tipo === "letras") {
      const letras = createTypstFontBuilder();
      await letras.init({ getModule: () => doEndereco(compiladorWasm) });
      for (const f of p.fontes) await letras.addFontData(f);
      await letras.build(async (prontas) => compilador.setFonts(prontas));
      responder({ tipo: "letras" });
      return;
    }
    if (p.tipo === "previa") {
      // 0 = formato "vetorial", que o renderizador transforma nas páginas da prévia.
      const { vetor, posicoes, numeros, largas } = await montarPrevia(p.typst, p.arquivos);
      // Só o desenho das páginas: sem os scripts de interação do Typst.
      const svg = await renderizador.renderSvg({
        format: "vector",
        artifactContent: vetor,
        data_selection: { body: true, defs: true, css: true, js: false },
      });
      responder({ tipo: "previa", id: p.id, svg, posicoes, numeros, largas });
    } else {
      const pdf = await compilar(p.typst, p.arquivos, 1, p.padrao);
      const largas = await largasDe(p.typst, (selector) =>
        // As páginas já montadas valem de novo: o motor as guarda.
        compilador.runWithWorld({ mainFilePath: ARQUIVO }, async (mundo) => {
          await mundo.compile();
          return mundo.query({ selector, field: "value" }) as Promise<unknown>;
        }),
      );
      responder({ tipo: "pdf", id: p.id, pdf, largas }, [pdf.buffer]);
    }
  } catch (erro) {
    if (p.tipo === "letras") return responder({ tipo: "letras", erro: erro instanceof Error ? erro.message : String(erro) });
    const quebrou = erro instanceof WebAssembly.RuntimeError;
    responder({ tipo: "erro", id: "id" in p ? p.id : null, mensagem: erro instanceof Error ? erro.message : String(erro), ...(quebrou ? { quebrou: true as const } : {}) });
  } finally {
    // O Typst guarda o que montou para a próxima vez, e sem esta limpeza guardaria todas as versões do trabalho, até faltar
    // memória numa tarde de escrita (R17c). Fica o que as últimas montagens usaram: a Prévia continua tão rápida quanto antes.
    if (p.tipo === "previa" || p.tipo === "pdf") await compilador.evictCache(MONTAGENS_NA_MEMORIA).catch(() => undefined);
  }
};
