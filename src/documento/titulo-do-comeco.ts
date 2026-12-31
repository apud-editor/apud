// O título do trabalho no começo do texto (R14h, versão 55 do formato): na APA,
// a primeira página de texto começa pelo título. Ele é um Título 1 como os
// outros, com uma marca (`Titulo.doTrabalho`) que diz que foi o programa que o
// pôs. A marca fica no arquivo e não aparece na tela.
//
// Enquanto o bloco com a marca é o primeiro do texto e igual ao título do
// trabalho, ele não é um capítulo: fica fora do sumário e do cabeçalho, não
// recomeça as notas nem a "primeira vez" das citações, não separa as listas de
// referências por capítulo, não começa em página ímpar, não conta palavras e não
// sai no Markdown. Editado ou mudado de lugar, ele é um Título 1 qualquer. Um
// Título 1 que a pessoa escreveu, sem a marca, sempre é um capítulo.
//
// Quem pergunta "este bloco começa um capítulo?" usa `ehCapitulo`, com o
// `tituloDoComeco` do mesmo texto: é uma pergunta só, para o PDF, o Word, o
// Markdown, as citações, a contagem e o editor.

import { textoDe } from "./lista";
import { tituloPorExtensoEmTrechos } from "./titulo-com-forma";
import { ehFormula, ehTexto, textoSimples, type Bloco, type DadosDoTrabalho, type Documento, type Excecoes, type Titulo, type Trecho } from "./modelo";

/** "Título: subtítulo", como sai no começo do texto. Sem título, vazio. */
export function tituloPorExtenso(d: Pick<DadosDoTrabalho, "titulo" | "subtitulo">): string {
  const titulo = d.titulo.trim();
  const subtitulo = d.subtitulo?.trim();
  return titulo && subtitulo ? `${titulo}: ${subtitulo}` : titulo;
}

const semEspacosAMais = (s: string) => s.replace(/\s+/g, " ").trim();

/** O texto escrito num título é o título do trabalho? Só os espaços a mais não contam: outra letra já é uma edição da pessoa. */
export const igualAoTitulo = (texto: string, titulo: string): boolean => semEspacosAMais(texto) === semEspacosAMais(titulo);

const vazio = (trechos: Trecho[]) => trechos.every((t) => ehTexto(t) && !t.texto.trim());

/**
 * O título do trabalho no começo do texto: o bloco com a marca, se ele é o
 * primeiro (os parágrafos e os títulos vazios, que não saem, não contam), de
 * nível 1 e igual ao título do trabalho (`tituloPorExtenso`). A formatação e uma
 * nota da pessoa nele não mudam isso.
 */
export function tituloDoComeco(texto: readonly Bloco[], titulo: string): Titulo | undefined {
  for (const b of texto) {
    if (b.tipo === "titulo" && b.doTrabalho && b.nivel === 1 && igualAoTitulo(textoSimples(b.trechos), titulo)) return b;
    if (!((b.tipo === "paragrafo" || b.tipo === "titulo") && vazio(b.trechos))) return undefined;
  }
  return undefined;
}

/** O título no começo do texto de um documento. */
export const tituloDoComecoDe = (doc: Pick<Documento, "blocos" | "dados">): Titulo | undefined => tituloDoComeco(textoDe(doc), tituloPorExtenso(doc.dados));

/** O bloco começa um capítulo: todo Título 1, menos o do começo do texto (`tituloDoComeco`). */
export const ehCapitulo = (b: Bloco, doComeco: Titulo | undefined): b is Titulo => b.tipo === "titulo" && b.nivel === 1 && b !== doComeco;

/** O título só tem o que está nos Dados (o texto e as fórmulas de lá, R27e-3): tirá-lo não perde uma nota nem uma citação da pessoa. */
export function soTemOsDados(b: Titulo, dados: Parameters<typeof tituloPorExtensoEmTrechos>[0]): boolean {
  const deLa = new Set(tituloPorExtensoEmTrechos(dados).flatMap((t) => (ehFormula(t) ? [t.formula] : [])));
  return b.trechos.every((t) => ehTexto(t) || (ehFormula(t) && deLa.has(t.formula)));
}

/** O "só este" que o programa grava no título do começo quando o modelo numera os títulos ou os põe em página nova. */
export const DO_COMECO: Readonly<Record<string, string>> = { "numerar sozinho": "não", "página nova": "não" };

/** O "só este" do título do começo que é da pessoa: o que o programa gravou não é uma diferença da norma. */
export function excecoesDaPessoa(excecoes: Excecoes | undefined): Excecoes | undefined {
  const ficam = Object.entries(excecoes ?? {}).filter(([nome, valor]) => DO_COMECO[nome] !== valor);
  return ficam.length ? Object.fromEntries(ficam) : undefined;
}
