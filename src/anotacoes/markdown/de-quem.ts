// De onde é um trecho, no fim dele, num arquivo de Markdown (R15f): a página, a obra (se não é a da página de anotações) e a obra
// original. Escrito como numa citação, para quem lê em qualquer editor:
//
//   (p. 31)                                     só a página
//   (em: art. 5º)                               o que não é página nem capítulo
//   (Silva, 2019, *Ética*, p. 31)               de outra obra
//   (Conama, 2005 *apud* Silva, 2019, p. 31)    a obra original, lida nesta
//
// O título em itálico é o que liga o trecho a uma obra da Biblioteca na volta: autor e ano se repetem.

import type { Biblioteca } from "../../biblioteca/biblioteca";
import { localizadorDoTexto, textoDoLocalizador } from "../../citacoes/localizador";
import type { Localizador } from "../../documento/referencias";
import { LITERAL } from "../../trazer/texto/fonte";
import type { NomeDaObra, ObraDaAnotacao, TextoDaAnotacao, TrechoDaAnotacao } from "../modelo";
import { nomesDasObras, obraDaAnotacao, type ComoSeChama } from "../tela/lista";

const SEM_OBRA = "obra não identificada";

/** O nome sem o título: "Silva, 2019". */
const autorEAno = (n: NomeDaObra) => [n.autores, n.ano].filter(Boolean).join(", ");

// ---- a página --------------------------------------------------------------------------------------------------------

/** O que, sozinho entre parênteses, só pode ser um lugar da obra. "(art. 5º)" pode ser do próprio trecho. */
const LUGAR_CLARO = /^(p|pp|págs?|pags?|páginas?|f|fls?|folhas?|cap|caps|capítulos?|seção|posição|slide|loc)$/iu;

/** "p. 31", "cap. 3". Nulo se não é claro. */
function lugarClaro(t: string): Localizador | null {
  const m = /^(\p{L}+)\.?\s*\S/u.exec(t);
  if (!m || !LUGAR_CLARO.test(m[1])) return null;
  const pagina = /^(?:pp?|págs?|pags?|páginas?)\.?\s*(\d.*)$/iu.exec(t);
  return localizadorDoTexto(pagina ? pagina[1] : t);
}

/** "p. 31"; o resto, como na tela. */
const lugar = (l: Localizador) => (l.tipo === "pagina" ? `p. ${l.valor}` : textoDoLocalizador(l));

/** Qualquer lugar, depois de "em:" ou do nome da obra. */
function qualquerLugar(t: string): Localizador | null {
  const lido = localizadorDoTexto(t);
  if (lido && lugar(lido) === t) return lido;
  const pagina = /^p\. (.+)$/s.exec(t);
  if (pagina) return { tipo: "pagina", valor: pagina[1] };
  const partes = /^(\S+) (.+)$/s.exec(t);
  return partes ? { tipo: "outro", rotulo: partes[1], valor: partes[2] } : t ? { tipo: "outro", rotulo: "", valor: t } : null;
}

const oMesmoLugar = (a: Localizador | null, b: Localizador) => JSON.stringify(a) === JSON.stringify(b.tipo === "pagina" ? { tipo: "pagina", valor: b.valor } : { tipo: "outro", rotulo: b.rotulo, valor: b.valor });

// ---- escrever --------------------------------------------------------------------------------------------------------

export interface DeOndeVem {
  localizador?: Localizador;
  /** A obra do trecho, se não é a da página. */
  obra?: NomeDaObra;
  original?: string;
  /** O nome da obra original, se ela está na Biblioteca. */
  referenciaOriginal?: NomeDaObra;
  /** A obra de que a página é, se é de uma. */
  daPagina?: NomeDaObra;
}

/** O que vai entre os parênteses, ou nada. */
export function deOndeVem({ localizador, obra, original, referenciaOriginal, daPagina }: DeOndeVem): TextoDaAnotacao {
  const onde = localizador ? lugar(localizador) : "";
  const titulo = (n: NomeDaObra): TrechoDaAnotacao => ({ texto: n.titulo, marcas: ["italico"] });
  const partes: TextoDaAnotacao[] = [];
  if (original !== undefined || referenciaOriginal) {
    const dela: TextoDaAnotacao = [...(original ? [{ texto: original }] : []), ...(referenciaOriginal ? [{ texto: original ? ", " : "" }, titulo(referenciaOriginal)] : [])];
    const lida: TextoDaAnotacao = obra ? comTitulo(obra, titulo) : daPagina ? (autorEAno(daPagina) ? [{ texto: autorEAno(daPagina) }] : [titulo(daPagina)]) : [{ texto: SEM_OBRA }];
    partes.push([...dela, { texto: " " }, { texto: "apud", marcas: ["italico"] }, { texto: " " }, ...lida]);
  } else if (obra) partes.push(comTitulo(obra, titulo));
  if (localizador) partes.push([{ texto: partes.length || oMesmoLugar(lugarClaro(onde), localizador) ? onde : `em: ${onde}` }]);
  if (!partes.length) return [];
  return [{ texto: "(" }, ...partes.flatMap((p, i) => [...(i ? [{ texto: ", " }] : []), ...p]), { texto: ")" }].filter((t) => t.texto);
}
const comTitulo = (n: NomeDaObra, titulo: (n: NomeDaObra) => TrechoDaAnotacao): TextoDaAnotacao => [...(autorEAno(n) ? [{ texto: `${autorEAno(n)}, ` }] : []), titulo(n)];

// ---- ler -------------------------------------------------------------------------------------------------------------

/** O que o arquivo diz de onde é o trecho, antes de se procurar na Biblioteca. */
export interface OndeEscrito {
  localizador?: Localizador;
  /** Tudo o que estava entre os parênteses, para voltar ao trecho se a obra não for achada. */
  escrito?: TextoDaAnotacao;
  original?: string;
  tituloDaOriginal?: string;
  /** Depois do *apud* (ou sozinho): o autor e o ano, o título e o lugar. Sem o título, o nome e o lugar estão juntos em `resto`. */
  obra?: { nome: string; titulo: string } | { resto: string } | "nenhuma";
}

interface Letra {
  c: string;
  /** Escrita com a barra: é texto. */
  literal: boolean;
  de: TrechoDaAnotacao;
}
const letras = (t: TextoDaAnotacao): Letra[] =>
  t.flatMap((de) => {
    const saida: Letra[] = [];
    for (const c of de.texto) {
      if (c === LITERAL) {
        if (saida.length) saida[saida.length - 1].literal = true;
      } else saida.push({ c, literal: false, de });
    }
    return saida;
  });
const texto = (l: readonly Letra[]) => l.map((x) => x.c).join("");
function juntar(l: readonly Letra[]): TextoDaAnotacao {
  const saida: TextoDaAnotacao = [];
  let antes: TrechoDaAnotacao | null = null;
  for (const { c, de } of l) {
    if (de === antes) saida[saida.length - 1].texto += c;
    else saida.push({ ...de, texto: c });
    antes = de;
  }
  return saida;
}
const simples = (l: Letra) => !l.de.marcas?.length && !l.de.marcaTexto;
const soItalico = (l: Letra) => l.de.marcas?.join() === "italico" && !l.de.marcaTexto;

/**
 * O trecho sem o que diz de onde ele é, e o que isso diz. Sem os sinais de literal. `haAntes`: isto é só a última linha dele, e
 * "p. 31" sozinho é a página.
 */
export function lerDeOndeVem(t: TextoDaAnotacao, haAntes = false): { trecho: TextoDaAnotacao; onde?: OndeEscrito } {
  const l = letras(t);
  while (l.length && !l[l.length - 1].c.trim()) l.pop();
  // Um ponto depois do parêntese é o do trecho: "… assim (p. 31)."
  const ponto = l.length > 1 && l[l.length - 1].c === "." && l[l.length - 2].c === ")" ? l.length - 1 : l.length;
  const fecha = l[ponto - 1];
  if (fecha?.c === ")" && !fecha.literal && simples(fecha)) {
    let abre = -1;
    for (let i = ponto - 1, fundo = 0; i >= 0; i--) {
      if (l[i].literal) continue;
      if (l[i].c === ")") fundo++;
      else if (l[i].c === "(" && --fundo === 0) {
        abre = i;
        break;
      }
    }
    const onde = abre >= 0 ? entreParenteses(l.slice(abre + 1, ponto - 1)) : null;
    if (onde) {
      const antes = l.slice(0, abre);
      while (antes.length && !antes[antes.length - 1].c.trim()) antes.pop();
      return { trecho: juntar([...antes, ...l.slice(ponto)]), onde: onde.obra ? { ...onde, escrito: juntar(l.slice(abre, ponto)) } : onde };
    }
  }
  // Solto no fim, só depois de o trecho ter acabado: "… assim. p. 31", ou numa linha só dele.
  const solto = /(^|[.!?…"”’»)\n]\s*)(pp?\.\s*\d+(?:\s*[-–]\s*\d+)?)\.?$/.exec(texto(l));
  if (solto) {
    const comeco = [...texto(l).slice(0, solto.index + solto[1].length)].length;
    const localizador = lugarClaro(solto[2]);
    if (localizador && (comeco || haAntes) && l.slice(comeco).every((x) => !x.literal && simples(x))) {
      const antes = l.slice(0, comeco);
      while (antes.length && !antes[antes.length - 1].c.trim()) antes.pop();
      return { trecho: juntar(antes), onde: { localizador } };
    }
  }
  return { trecho: juntar(l) };
}

function entreParenteses(dentro: Letra[]): OndeEscrito | null {
  const l = dentro.map((x) => (x.c === "\n" ? { ...x, c: " " } : x));
  const tudo = texto(l);
  if (l.every((x) => !x.literal)) {
    const claro = lugarClaro(tudo);
    if (claro) return { localizador: claro };
  }
  const em = /^em: (.+)$/s.exec(tudo);
  if (em && !l[2].literal && l.every(simples)) {
    const localizador = qualquerLugar(em[1]);
    return localizador && { localizador };
  }
  if (!l.every((x) => simples(x) || soItalico(x))) return null;
  // A última "apud" em itálico: antes dela, a original; depois, a obra lida.
  let apud = -1;
  for (let i = l.length - 6; i >= 0; i--) if (texto(l.slice(i, i + 6)) === " apud " && l.slice(i + 1, i + 5).every(soItalico) && simples(l[i]) && simples(l[i + 5])) apud = Math.max(apud, i);
  const lida = apud < 0 ? l : l.slice(apud + 6);
  const saida: OndeEscrito = {};
  if (apud >= 0) {
    const { antes, titulo, depois } = comItalico(l.slice(0, apud));
    if (depois) return null;
    if (titulo) saida.tituloDaOriginal = titulo;
    if (antes) saida.original = titulo ? antes.replace(/, $/, "") : antes;
  }
  const { antes, titulo, depois } = comItalico(lida);
  if (titulo) {
    if ((antes && !antes.endsWith(", ")) || (depois && !depois.startsWith(", "))) return null;
    saida.obra = { nome: antes.replace(/, $/, ""), titulo };
    if (depois) {
      const localizador = qualquerLugar(depois.slice(2));
      if (!localizador) return null;
      saida.localizador = localizador;
    }
    return saida;
  }
  if (apud < 0) return null;
  if (antes === SEM_OBRA || antes.startsWith(`${SEM_OBRA}, `)) {
    saida.obra = "nenhuma";
    const localizador = qualquerLugar(antes.slice(SEM_OBRA.length + 2));
    return { ...saida, ...(localizador ? { localizador } : {}) };
  }
  return { ...saida, obra: { resto: antes } };
}

/** O pedaço em itálico, um só, e o que há antes e depois dele. */
function comItalico(l: Letra[]): { antes: string; titulo: string; depois: string } {
  const de = l.findIndex(soItalico);
  if (de < 0) return { antes: texto(l), titulo: "", depois: "" };
  let ate = l.length;
  while (!soItalico(l[ate - 1])) ate--;
  return { antes: texto(l.slice(0, de)), titulo: texto(l.slice(de, ate)), depois: texto(l.slice(ate)) };
}

// ---- achar na Biblioteca -----------------------------------------------------------------------------------------------

/** As obras da Biblioteca pelo título, com o nome que cada uma tem na tela e nos arquivos ("Silva", "2019a"). */
export interface ObrasPeloTitulo {
  achar: (titulo: string, nome?: string) => ObraDaAnotacao | null;
  /** O nome de uma obra, pelo código. */
  nome: (o: ObraDaAnotacao) => NomeDaObra;
}

/** Autor, ano e título, como a tela os diz. */
export const nomeNoArquivo = (chamar: ComoSeChama, o: ObraDaAnotacao): NomeDaObra => {
  const n = chamar(o);
  return { autores: n.embaixo === "sem autor" ? "" : n.nome, ano: n.ano, titulo: n.titulo };
};

const umaLinha = (t: string) => t.replace(/\s+/g, " ").trim();

export function obrasPeloTitulo(b: Biblioteca, chamar: ComoSeChama = nomesDasObras(b)): ObrasPeloTitulo {
  let porTitulo: Map<string, Array<{ obra: ObraDaAnotacao; nome: string }>> | null = null;
  return {
    nome: (o) => nomeNoArquivo(chamar, o),
    achar(titulo, nome) {
      if (!porTitulo) {
        porTitulo = new Map();
        for (const o of b.obras) {
          const obra = obraDaAnotacao(o);
          const n = nomeNoArquivo(chamar, obra);
          const chave = umaLinha(n.titulo);
          porTitulo.set(chave, [...(porTitulo.get(chave) ?? []), { obra, nome: autorEAno(n) }]);
        }
      }
      const comOTitulo = porTitulo.get(umaLinha(titulo)) ?? [];
      const iguais = nome === undefined ? comOTitulo : comOTitulo.filter((x) => x.nome === nome);
      // A letra do ano ("2019a") depende das outras obras da Biblioteca: noutro computador, pode ser outra.
      const semLetra = (t: string) => t.replace(/(\d{4})[a-z]$/, "$1");
      const parecidas = iguais.length || nome === undefined ? iguais : comOTitulo.filter((x) => semLetra(x.nome) === semLetra(nome));
      return parecidas.length === 1 ? parecidas[0].obra : null;
    },
  };
}

export interface DeOndeE {
  localizador?: Localizador;
  obra?: ObraDaAnotacao;
  original?: string;
  referenciaOriginal?: string;
}

/** As obras que o arquivo diz, na Biblioteca. Nulo se alguma não foi achada com certeza: o que estava escrito fica no trecho. */
export function acharDeOndeE(onde: OndeEscrito, obras: ObrasPeloTitulo, daPagina: ObraDaAnotacao | null): DeOndeE | null {
  const saida: DeOndeE = { ...(onde.localizador ? { localizador: onde.localizador } : {}), ...(onde.original !== undefined ? { original: onde.original } : {}) };
  const { obra } = onde;
  if (obra && obra !== "nenhuma") {
    if ("titulo" in obra) {
      const achada = obras.achar(obra.titulo, obra.nome);
      if (!achada) return null;
      if (achada.codigo !== daPagina?.codigo) saida.obra = achada;
    } else {
      const nome = daPagina && autorEAno(obras.nome(daPagina));
      if (!nome || (obra.resto !== nome && !obra.resto.startsWith(`${nome}, `))) return null;
      const localizador = obra.resto === nome ? null : qualquerLugar(obra.resto.slice(nome.length + 2));
      if (localizador) saida.localizador = localizador;
    }
  }
  if (onde.tituloDaOriginal) {
    const original = obras.achar(onde.tituloDaOriginal);
    if (!original) return null;
    saida.referenciaOriginal = original.codigo;
  }
  return saida;
}
