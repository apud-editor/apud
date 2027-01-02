// O que se colou, limitado ao que cabe onde a pessoa está (16f-2): a nota, um texto da Abertura (colar-no-campo.ts) e, se há uma
// fórmula, a célula, a legenda e os outros lugares de uma linha só (colar.ts, R27b).

import { formulaEmTexto } from "../equacoes/texto";
import { ehFormula, ehTexto, textoSimples, type Bloco, type ItemDeLista, type Trecho, type TrechoDeTexto } from "../documento/modelo";
import { comecoDoTexto } from "../trazer/texto/forma";
import type { Conferencia, LinhaDaConferencia } from "../trazer/texto/tradutor";

/** O campo: a nota (um parágrafo, com citações), um texto da Abertura com vários parágrafos ou com um só, e o resumo (vários, de frases). */
export type JeitoDoCampo = "nota" | "paragrafos" | "unico" | "resumo";

const textoDe = (trechos: readonly Trecho[]) => textoSimples(trechos).replace(/\s+/g, " ").trim();

/**
 * O texto traduzido, limitado ao que o campo aceita: só parágrafos, com o itálico, o negrito, o sublinhado, o sobrescrito e o subscrito (e, na
 * nota, as citações). Na nota e no campo de um parágrafo só, um parágrafo. A conferência ganha o que mudou. `comFormulas`: o campo
 * aceita uma fórmula na frase.
 */
export function limitarAoCampo(blocos: readonly Bloco[], conferencia: Conferencia, jeito: JeitoDoCampo, comFormulas = jeito === "nota"): { paragrafos: Trecho[][]; conferencia: Conferencia } {
  const simples: LinhaDaConferencia[] = conferencia.simples.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] }));
  const naoVeio: LinhaDaConferencia[] = conferencia.naoVeio.map((l) => ({ ...l, ocorrencias: [...l.ocorrencias] }));
  const avisar = (linhas: LinhaDaConferencia[], rotulo: string, o: { detalhe?: string; perto?: string }) => {
    let l = linhas.find((x) => x.rotulo === rotulo);
    if (!l) linhas.push((l = { rotulo, ocorrencias: [] }));
    l.ocorrencias.push({ ...(o.detalhe ? { detalhe: o.detalhe } : {}), ...(o.perto ? { perto: o.perto } : {}) });
  };
  const paragrafos: Trecho[][] = [];
  const equacoes = new Set<Trecho[]>();
  /** Os trechos que cabem: o texto e, na nota, as citações e as referências cruzadas; a nota de dentro não cabe. */
  const cabem = (trechos: readonly Trecho[]): Trecho[] => {
    const saida: Trecho[] = [];
    for (const t of trechos) {
      if (ehTexto(t)) saida.push(t);
      else if ("nota" in t) avisar(naoVeio, "Nota de rodapé (aqui não cabe nota)", { detalhe: textoDe(t.nota.trechos as Trecho[]), perto: comecoDoTexto(textoDe(trechos)) });
      else if (ehFormula(t) && !comFormulas) {
        const lida = formulaEmTexto(t);
        avisar(simples, "Fórmula (aqui ela entrou como texto)", { detalhe: lida });
        saida.push({ texto: lida });
      } else if (jeito === "nota" || ehFormula(t)) saida.push(t);
      else avisar(naoVeio, "Citação ligada a uma obra (aqui não cabe citação)", { perto: comecoDoTexto(textoDe(trechos)) });
    }
    return saida;
  };
  const itens = (is: readonly ItemDeLista[]): Trecho[][] => is.flatMap((i) => [i.trechos, ...(i.maisParagrafos ?? []), ...itens(i.subitens ?? [])]);
  for (const b of blocos) {
    switch (b.tipo) {
      case "paragrafo":
        paragrafos.push(cabem(b.trechos));
        break;
      case "titulo":
        avisar(simples, "Título (entrou como parágrafo)", { detalhe: textoDe(b.trechos) });
        paragrafos.push(cabem(b.trechos));
        break;
      case "citacaoLonga":
        avisar(simples, "Citação longa (entrou como parágrafo)", { perto: comecoDoTexto(b.paragrafos.map(textoDe).join(" ")) });
        for (const p of b.paragrafos) paragrafos.push(cabem(p));
        break;
      case "lista":
        avisar(simples, "Lista (os itens entraram como parágrafos)", { perto: comecoDoTexto(itens(b.itens).map(textoDe).join(" ")) });
        for (const p of itens(b.itens)) paragrafos.push(cabem(p));
        break;
      case "tabela":
        avisar(simples, "Tabela (cada linha entrou como um parágrafo)", { perto: comecoDoTexto(b.linhas.flat().map(textoDe).join(" ")) });
        for (const linha of b.linhas) paragrafos.push(linha.flatMap((c, k) => (k ? [{ texto: " " }, ...cabem(c)] : cabem(c))));
        break;
      case "equacao":
        paragrafos.push(cabem([{ formula: b.formula, ...(b.vale === undefined ? {} : { vale: b.vale }) }]));
        equacoes.add(paragrafos[paragrafos.length - 1]);
        break;
      case "codigo": {
        // Um código com várias linhas (R27d-1): cada linha com texto, com a letra de código.
        avisar(simples, "Código (cada linha entrou como um parágrafo)", { perto: comecoDoTexto(b.codigo.replace(/\s+/g, " ").trim()) });
        for (const linha of b.codigo.split("\n")) if (linha.trim()) paragrafos.push([{ texto: linha.trim(), marcas: ["codigo"] }]);
        break;
      }
      case "algoritmo":
        avisar(simples, "Algoritmo (cada linha entrou como um parágrafo)", { perto: comecoDoTexto(b.linhas.map((l) => textoDe(l.trechos)).join(" ")) });
        for (const l of b.linhas) paragrafos.push(cabem(l.trechos));
        break;
      case "figura":
        avisar(naoVeio, "Figura (aqui não cabe figura)", { detalhe: textoDe(b.titulo ?? []) || undefined });
        break;
      default:
        break;
    }
  }
  const comTexto = paragrafos.filter((p) => p.some((t) => !ehTexto(t) || t.texto.trim()));
  const juntos = (ps: Trecho[][]) => ps.flatMap((p, k) => (k ? [{ texto: " " } as TrechoDeTexto, ...p] : p));
  // No resumo, a equação em linha própria entra na frase de antes, e o que continua a frase (em minúscula) também (R27o-8).
  const grupos: Trecho[][][] = [];
  comTexto.forEach((p, k) => {
    const continua = k > 0 && (equacoes.has(p) || (equacoes.has(comTexto[k - 1]) && /^[\p{Ll},;.)]/u.test(textoDe(p))));
    if (continua) grupos[grupos.length - 1].push(p);
    else grupos.push([p]);
  });
  const saida = jeito === "paragrafos" ? comTexto : jeito === "resumo" ? grupos.map(juntos) : [juntos(comTexto)].filter((p) => p.length);
  return { paragrafos: saida, conferencia: { ...conferencia, simples, naoVeio, sugestoes: [] } };
}
