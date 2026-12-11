// As citações do Zotero e do Mendeley num .docx (16b) e as do Zotero num .odt (16e): os plugins guardam,
// dentro de cada citação do texto, os dados de cada obra no CSL-JSON. Aqui eles passam pelo caminho de trazer obras (trazer/csl-json.ts) e viram as
// obras do documento (DocumentoDeFora.obras), cada uma uma vez só, e as citações apontam para elas pela chave
// (a forma comum da 16c, a mesma das citações do Pandoc). Quem cria o trabalho liga as obras à biblioteca
// (ligarOTrabalhoNovo), sem repetir uma obra que já está lá.

import type { Localizador } from "../../documento/modelo";
import { mesmaObra } from "../../biblioteca/mesma-obra";
import { deCslJson } from "../csl-json";
import type { AvisoDeFora, ObraCitadaDeFora, ObraDeFora, PedacoDeFora } from "./forma";

/** Uma obra dentro de uma citação, como o plugin a guardou. */
export interface ObraDoPlugin {
  /** Os dados da obra no CSL-JSON. */
  item: unknown;
  /** O que identifica a obra no programa (o endereço do Zotero, o código do Mendeley): a mesma obra citada duas vezes vira uma só. */
  uri?: string;
  /** Onde, dentro da obra: o rótulo do CSL ("page", "chapter") e o valor ("15", "3"). */
  localizador?: { rotulo: string; valor: string };
  /** O "prefix" e o "suffix" do CSL ("cf.", "grifo nosso"). */
  antes?: string;
  depois?: string;
  /** "Suprimir autor" do Zotero: a pessoa escreveu o nome na frase, e a citação põe só o ano. */
  soOAno?: boolean;
}

/** A citação guardada num campo ou num controle: o programa e o JSON dela, já lido. */
export interface DadosDaCitacao {
  programa: string;
  json: Record<string, unknown>;
}

/** O JSON depois de "CSL_CITATION" (a instrução do campo, já juntada dos vários pedaços em que o Word a parte). */
export function jsonDaInstrucao(instrucao: string, programa: string): DadosDaCitacao | null {
  const de = instrucao.indexOf("{");
  const ate = instrucao.lastIndexOf("}");
  if (de < 0 || ate <= de) return null;
  try {
    const json = JSON.parse(instrucao.slice(de, ate + 1));
    return json && typeof json === "object" ? { programa, json } : null;
  } catch {
    return null;
  }
}

/** O texto e as obras de uma citação do plugin, como ele os guardou no JSON. */
export function itensDaCitacao(dados: DadosDaCitacao | null, programa: string, texto: string): { itens: ObraDoPlugin[]; texto: string } {
  const j = dados?.json ?? {};
  const itens = Array.isArray(j.citationItems) ? (j.citationItems as Array<Record<string, unknown>>) : [];
  const textoDaCitacao =
    texto.trim() ||
    textoDe((j.properties as Record<string, unknown> | undefined)?.plainCitation) ||
    textoDe((j.mendeley as Record<string, unknown> | undefined)?.formattedCitation) ||
    textoDe((j.manualOverride as Record<string, unknown> | undefined)?.citeprocText);
  const obras: ObraDoPlugin[] = itens
    .filter((it) => it && typeof it === "object" && it.itemData && typeof it.itemData === "object")
    .map((it) => {
      const uris = Array.isArray(it.uris) ? it.uris : Array.isArray(it.uri) ? it.uri : typeof it.uri === "string" ? [it.uri] : [];
      const uri = typeof uris[0] === "string" ? uris[0] : it.id !== undefined ? `${programa}:${String(it.id)}` : undefined;
      const locator = textoDe(it.locator);
      return {
        item: it.itemData,
        ...(uri ? { uri } : {}),
        ...(locator ? { localizador: { rotulo: textoDe(it.label) || "page", valor: locator } } : {}),
        ...(textoDe(it.prefix) ? { antes: textoDe(it.prefix) } : {}),
        ...(textoDe(it.suffix) ? { depois: textoDe(it.suffix) } : {}),
        ...(it["suppress-author"] === true || it["suppress-author"] === "true" ? { soOAno: true } : {}),
      };
    });
  return { itens: obras, texto: textoDaCitacao };
}

const textoDe = (v: unknown): string => (typeof v === "string" ? v.replace(/<[^>]+>/g, "").trim() : typeof v === "number" ? String(v) : "");

/** O aviso de que a lista de referências do plugin não entrou: no lugar dela entra a do Apud. */
export const avisoDaLista = (programa: string): AvisoDeFora => ({ grupo: "naoVeio", rotulo: `Lista de referências do ${programa} (no lugar dela entrou a do Apud, montada pelas citações)` });

/** As obras das citações de um .docx, juntadas enquanto o leitor anda pelo texto. */
export class ObrasDoWord {
  readonly obras: ObraDeFora[] = [];
  /** A chave da obra já trazida, pelo que identifica a obra no programa. */
  private porUri = new Map<string, string>();

  constructor(private avisar: (a: AvisoDeFora) => void) {}

  /**
   * A citação do plugin: ligada às obras que se leem. Sem nenhuma obra que se leia, fica o texto que o
   * programa escreveu, e a conferência avisa. Uma só obra com o "Suprimir autor" vira a citação com só o ano.
   */
  citacao(programa: string, itens: readonly ObraDoPlugin[], texto: string): PedacoDeFora[] {
    const obras: ObraCitadaDeFora[] = [];
    let semObra = 0;
    for (const o of itens) {
      const chave = this.obra(o, programa);
      if (!chave) {
        semObra++;
        continue;
      }
      const localizador = localizadorDoCsl(o.localizador);
      obras.push({ chave, ...(localizador ? { localizador } : {}), ...(o.antes?.trim() ? { antes: o.antes.trim() } : {}), ...(o.depois?.trim() ? { depois: o.depois.trim().replace(/^,\s*/, "") } : {}) });
    }
    const detalhe = texto.trim() ? { detalhe: texto.trim() } : {};
    if (!obras.length) {
      this.avisar({ grupo: "simples", rotulo: `Citação do ${programa} sem os dados da obra (ficou como texto)`, ...detalhe });
      return texto.trim() ? [{ tipo: "texto", texto }] : [];
    }
    if (semObra) this.avisar({ grupo: "naoVeio", rotulo: `Obra de uma citação do ${programa} sem os dados (a citação ficou sem ela)`, ...detalhe });
    const soOAno = obras.length === 1 && itens.length === 1 && itens[0].soOAno;
    return [{ tipo: "citacao", forma: soOAno ? "soAno" : "parenteses", obras, textoOriginal: texto }];
  }

  /** A chave da obra: a que já veio (pelo endereço do programa ou pelos dados) ou uma nova. Nula quando os dados não se leem. */
  private obra(o: ObraDoPlugin, programa: string): string | null {
    const ja = o.uri ? this.porUri.get(o.uri) : undefined;
    if (ja) return ja;
    const trazida = deCslJson(o.item, { existentes: this.obras.map((x) => x.chave) });
    if ("erro" in trazida) return null;
    let chave = this.obras.find((x) => mesmaObra(x.referencia, trazida.referencia))?.chave;
    if (!chave) {
      chave = trazida.referencia.id;
      this.obras.push({ chave, referencia: trazida.referencia });
      const titulo = trazida.referencia.titulo?.trim();
      for (const perda of trazida.perdas) this.avisar({ grupo: "simples", rotulo: `Obra do ${programa} com um dado que mudou ao entrar`, detalhe: titulo ? `${titulo}: ${perda}` : perda });
    }
    if (o.uri) this.porUri.set(o.uri, chave);
    return chave;
  }
}

/**
 * Os rótulos do CSL para os outros lugares da obra (o Apud guarda o rótulo como a pessoa o lê: "cap. 3").
 * A página fica só com o número (o rótulo vem do modelo); o tempo de um vídeo também.
 */
const ROTULOS_DO_CSL: Record<string, string> = {
  act: "ato",
  appendix: "apêndice",
  article: "art.",
  book: "liv.",
  canon: "cân.",
  chapter: "cap.",
  column: "col.",
  elocation: "local.",
  equation: "eq.",
  figure: "fig.",
  folio: "f.",
  issue: "n.",
  line: "l.",
  note: "nota",
  number: "n.",
  opus: "op.",
  paragraph: "par.",
  part: "pt.",
  rule: "regra",
  scene: "cena",
  section: "seç.",
  "sub verbo": "s.v.",
  "sub-verbo": "s.v.",
  table: "tab.",
  title: "tít.",
  verse: "v.",
  volume: "v.",
};

function localizadorDoCsl(l: ObraDoPlugin["localizador"]): Localizador | undefined {
  const valor = l?.valor.trim();
  if (!l || !valor) return undefined;
  const rotulo = l.rotulo.trim().toLowerCase();
  if (!rotulo || rotulo === "page") return { tipo: "pagina", valor };
  if (rotulo === "timestamp") return { tipo: "outro", rotulo: "", valor };
  return { tipo: "outro", rotulo: ROTULOS_DO_CSL[rotulo] ?? rotulo, valor };
}
