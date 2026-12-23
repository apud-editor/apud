// Dos blocos guardados para o texto do editor, e de volta (R15c). Contas puras. Nada se perde no caminho: o que o editor não
// mostra (a obra original de uma citação, de onde ela se soltou) vai nos atributos do nó.

import type { Fragment, Node as NoPM, Schema } from "@tiptap/pm/model";
import { MARCAS, type AnotacaoQueAparece, type BlocoDaAnotacao, type BlocoProprio, type ConteudoDoBloco, type CorDoMarcaTexto, type TextoDaAnotacao, type TipoDeTexto, type TrechoDaAnotacao } from "../modelo";

// ---- o texto ---------------------------------------------------------------------------------------------------------

/** O texto guardado como nós do editor: cada "\n" é uma quebra de linha. */
export function nosDoTexto(schema: Schema, texto: TextoDaAnotacao): NoPM[] {
  return texto.flatMap(({ texto: t, marcas = [], marcaTexto }) => {
    const dele = [...marcas.map((m) => schema.marks[m].create()), ...(marcaTexto ? [schema.marks.marcaTexto.create({ cor: marcaTexto })] : [])];
    return t.split("\n").flatMap((linha, i) => [...(i ? [schema.nodes.quebra.create(null, null, dele)] : []), ...(linha ? [schema.text(linha, dele)] : [])]);
  });
}

/** O texto de um nó, com os pedaços de marcas iguais juntos. */
export function textoDoNo(conteudo: Fragment | NoPM): TextoDaAnotacao {
  const saida: TrechoDaAnotacao[] = [];
  conteudo.forEach((no) => {
    const texto = no.isText ? (no.text ?? "") : no.type.name === "quebra" ? "\n" : "";
    if (!texto) return;
    const nomes = new Set(no.marks.map((m) => m.type.name));
    const marcas = MARCAS.filter((m) => nomes.has(m));
    const marcaTexto = no.marks.find((m) => m.type.name === "marcaTexto")?.attrs.cor as CorDoMarcaTexto | undefined;
    const ultimo = saida.at(-1);
    if (ultimo && ultimo.marcaTexto === marcaTexto && (ultimo.marcas ?? []).join() === marcas.join()) ultimo.texto += texto;
    else saida.push({ texto, ...(marcas.length ? { marcas } : {}), ...(marcaTexto ? { marcaTexto } : {}) });
  });
  return saida;
}

// ---- os blocos -------------------------------------------------------------------------------------------------------

export function noDoBloco(schema: Schema, b: BlocoDaAnotacao): NoPM {
  if (b.tipo === "divisoria") return schema.nodes.divisoria.create({ codigo: b.codigo });
  const c: ConteudoDoBloco = b.tipo === "aparece" ? b.copia : b;
  const ligacao = { codigo: b.codigo, obra: b.obra ?? null, anotacao: b.tipo === "aparece" ? b.anotacao : null, soltaDe: b.tipo === "aparece" ? null : (b.soltaDe ?? null) };
  if (c.tipo !== "citacao") return schema.nodes.linha.create({ ...ligacao, tipo: c.tipo, feita: c.tipo === "tarefa" && c.feita }, nosDoTexto(schema, c.texto));
  return schema.nodes.citacao.create({ ...ligacao, localizador: c.localizador ?? null, original: c.original ?? null, referenciaOriginal: c.referenciaOriginal ?? null }, [
    schema.nodes.trecho.create(null, nosDoTexto(schema, c.trecho)),
    ...(c.comentario?.some((t) => t.texto) ? [schema.nodes.comentario.create(null, nosDoTexto(schema, c.comentario))] : []),
  ]);
}

const prontos = new WeakMap<NoPM, BlocoDaAnotacao>();

/** O bloco de um nó de cima. O mesmo nó dá sempre o mesmo objeto: numa página grande, só o bloco que mudou se refaz. */
export function blocoDoNo(no: NoPM): BlocoDaAnotacao {
  const pronto = prontos.get(no);
  if (pronto) return pronto;
  const a = no.attrs;
  const codigo = a.codigo as string;
  let bloco: BlocoDaAnotacao;
  if (no.type.name === "divisoria") bloco = { codigo, tipo: "divisoria" };
  else {
    let c: ConteudoDoBloco;
    if (no.type.name === "citacao") {
      const comentario = no.childCount > 1 ? textoDoNo(no.child(1)) : [];
      c = {
        tipo: "citacao",
        trecho: textoDoNo(no.child(0)),
        ...(a.localizador ? { localizador: a.localizador } : {}),
        ...(comentario.length ? { comentario } : {}),
        ...(a.original !== null ? { original: a.original } : {}),
        ...(a.referenciaOriginal ? { referenciaOriginal: a.referenciaOriginal } : {}),
      };
    } else c = a.tipo === "tarefa" ? { tipo: "tarefa", feita: !!a.feita, texto: textoDoNo(no) } : { tipo: a.tipo as TipoDeTexto, texto: textoDoNo(no) };
    bloco =
      a.anotacao && a.obra
        ? ({ codigo, tipo: "aparece", anotacao: a.anotacao, obra: a.obra, copia: c } satisfies AnotacaoQueAparece)
        : ({ codigo, ...c, ...(a.obra ? { obra: a.obra } : {}), ...(a.soltaDe ? { soltaDe: a.soltaDe } : {}) } as BlocoProprio);
  }
  prontos.set(no, bloco);
  return bloco;
}

export const linhaVazia = (schema: Schema, codigo: string | null = null) => schema.nodes.linha.create({ codigo });
/** Um lugar de escrever: a linha de texto sem nada. A que mora na página de uma obra não é: escrever nela mudaria a de lá. */
export const ehLinhaVazia = (no: NoPM | null | undefined) => no?.type.name === "linha" && no.attrs.tipo === "texto" && !no.attrs.anotacao && no.content.size === 0;

/** O texto da página, com uma linha vazia no fim, onde se continua a escrever. */
export function docDosBlocos(schema: Schema, blocos: readonly BlocoDaAnotacao[], codigoNovo: () => string): NoPM {
  const nos = blocos.map((b) => noDoBloco(schema, b));
  if (!ehLinhaVazia(nos.at(-1))) nos.push(linhaVazia(schema, codigoNovo()));
  return schema.topNodeType.create(null, nos);
}

/**
 * Os blocos da página. A linha vazia do fim é só o lugar de escrever: fica de fora enquanto não teve nada (`jaGuardado` diz se
 * o código dela já está na página).
 */
export function blocosDoDoc(doc: NoPM, jaGuardado: (codigo: string) => boolean = () => false): BlocoDaAnotacao[] {
  const blocos: BlocoDaAnotacao[] = [];
  doc.forEach((no) => void blocos.push(blocoDoNo(no)));
  let fim = doc.childCount;
  while (fim && ehLinhaVazia(doc.child(fim - 1)) && !jaGuardado(doc.child(fim - 1).attrs.codigo as string)) fim--;
  return blocos.slice(0, fim);
}
