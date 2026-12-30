import { pecasDe, textoDe } from "../documento/lista";
import { ehFormula, ehNota, textoSimples, textosDosBlocos, type Bloco, type BlocoDaAbertura, type Documento, type Trecho } from "../documento/modelo";
import { lerFormula } from "./ler";
import { formulaEmTexto } from "./texto";

// Os avisos das equações (R27a-1): a fórmula que o programa não entende, que sai como o código, e a equação larga demais, que
// sai menor. Nenhum impede o arquivo.

interface FormulaComErro {
  codigo: string;
  motivo: string;
  /** "na seção “Método”", "no resumo", "no começo do texto". */
  lugar: string;
}

/** Quantas o aviso mostra por extenso: com mais, ele vira uma parede. */
const POR_EXTENSO = 3;

const curto = (s: string, letras = 40): string => {
  const limpo = s.replace(/\s+/g, " ").trim();
  return [...limpo].length > letras ? `${[...limpo].slice(0, letras - 1).join("")}…` : limpo;
};

/** As fórmulas de um texto, também as de dentro das notas de rodapé. */
const formulasDe = (trechos: readonly Trecho[]): string[] => trechos.flatMap((t) => (ehFormula(t) ? [t.formula] : ehNota(t) ? formulasDe(t.nota.trechos) : []));

const comErro = (codigos: string[], lugar: string): FormulaComErro[] =>
  codigos.flatMap((codigo) => {
    const { erro } = lerFormula(codigo);
    return erro ? [{ codigo, motivo: erro.motivo, lugar }] : [];
  });

/** As fórmulas do texto que não se entendem, na ordem, cada uma com o lugar. */
function doTexto(blocos: readonly Bloco[]): FormulaComErro[] {
  let lugar = "no começo do texto";
  return blocos.flatMap((b) => {
    if (b.tipo === "titulo" || b.tipo === "apendice" || b.tipo === "anexo") {
      const titulo = textoSimples(b.trechos);
      const nome = b.tipo === "titulo" ? "na seção" : b.tipo === "apendice" ? "no apêndice" : "no anexo";
      if (titulo.trim()) lugar = `${nome} “${curto(titulo)}”`;
    }
    return comErro(b.tipo === "equacao" ? [b.formula] : textosDosBlocos([b]).flatMap(formulasDe), lugar);
  });
}

function mensagem(erros: FormulaComErro[]): string | null {
  if (!erros.length) return null;
  const uma = (f: FormulaComErro) => `“${curto(f.codigo)}”, ${f.lugar} (${f.motivo})`;
  if (erros.length === 1) return `Não entendi a fórmula ${uma(erros[0])}. Ela sai como o código, do jeito que foi escrita.`;
  const resto = erros.length - POR_EXTENSO;
  return `Não entendi ${erros.length} fórmulas, que saem como o código: ${erros.slice(0, POR_EXTENSO).map(uma).join("; ")}${resto > 0 ? `; e mais ${resto}` : ""}.`;
}

/** O aviso das fórmulas do texto que não se entendem, para quem escreve. */
export const avisoDasFormulasDoTexto = (blocos: readonly Bloco[]): string | null => mensagem(doTexto(blocos));

/** O mesmo do trabalho inteiro, com os resumos. */
export function avisoDasFormulas(doc: Documento): string | null {
  const dosResumos = pecasDe(doc).flatMap((p) => (p.tipo === "resumo" ? comErro(formulasDe(p.trechos), "no resumo") : []));
  return mensagem([...dosResumos, ...doTexto(textoDe(doc))]);
}

/** Todas as fórmulas do trabalho, na ordem: dos resumos e do texto. */
export const formulasDoTrabalho = (abertura: readonly BlocoDaAbertura[], texto: readonly Bloco[]): string[] => [
  ...abertura.flatMap((p) => (p.tipo === "resumo" ? formulasDe(p.trechos) : [])),
  ...texto.flatMap((b) => (b.tipo === "equacao" ? [b.formula] : textosDosBlocos([b]).flatMap(formulasDe))),
];

/** O trabalho tem alguma fórmula (no texto, numa nota ou num resumo). */
export const temFormula = (doc: Documento): boolean =>
  pecasDe(doc).some((p) => p.tipo === "resumo" && formulasDe(p.trechos).length > 0) ||
  textoDe(doc).some((b) => (b.tipo === "equacao" ? !!b.formula.trim() : textosDosBlocos([b]).some((t) => formulasDe(t).length > 0)));

/** O aviso das equações que o motor encolheu para caber na linha. `blocos`: o lugar de cada uma no texto. */
export function avisoDasLargas(doc: Documento, blocos: readonly number[]): string | null {
  const texto = textoDe(doc);
  const nomes = [...new Set(blocos)].flatMap((i) => {
    const b = texto[i];
    return b?.tipo === "equacao" ? [`“${curto(formulaEmTexto(b.formula))}”`] : [];
  });
  if (!nomes.length) return null;
  if (nomes.length === 1) return `A equação ${nomes[0]} é mais larga que a linha e saiu menor, para caber. Para ela voltar ao tamanho normal, divida-a em duas linhas.`;
  const resto = nomes.length - POR_EXTENSO;
  return `${nomes.length} equações são mais largas que a linha e saíram menores, para caber: ${nomes.slice(0, POR_EXTENSO).join("; ")}${resto > 0 ? `; e mais ${resto}` : ""}. Para voltarem ao tamanho normal, divida cada uma em duas linhas.`;
}
