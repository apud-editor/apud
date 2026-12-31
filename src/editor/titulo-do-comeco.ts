// O título do trabalho no começo do texto, no editor (R14h). O bloco é um Título
// 1 como os outros, com uma marca invisível (o atributo `doTrabalho`). Aqui fica
// o que o editor faz com ele enquanto ele é o primeiro do texto e igual ao
// título do trabalho (a regra é a de documento/titulo-do-comeco.ts):
//   - mudou o título nos Dados do trabalho: o texto do bloco muda junto. Os
//     Dados não passam pelo Ctrl+Z, e esta mudança também não: o Ctrl+Z segue
//     desfazendo o que a pessoa escreveu, sem parar nela;
//   - o Ctrl+Z trouxe de volta um bloco com um título que os Dados já mudaram: o
//     texto dele se acerta com o de agora;
//   - mudou o modelo ou o tipo do trabalho: o "só este" que o deixa sem número e
//     sem página nova entra onde os títulos têm os dois, e sai onde não têm.
// Editado pela pessoa, ele é dela: nada disto vale mais.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import { ehFormula, type DadosDoTrabalho, type Excecoes, type TipoDeTrabalho, type TrechoDoTitulo } from "../documento/modelo";
import { comoNoTexto, juntos, MARCAS_DO_TITULO, temAparencia, tituloPorExtensoEmTrechos } from "../documento/titulo-com-forma";
import { igualAoTitulo, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { excecoesDoComeco, excecoesNoOutroModelo } from "../forma/titulo-do-comeco";
import type { ModeloResolvido } from "../modelos/tipos";
import { MARCA_DO_EDITOR, NO_DA_FORMULA, trechosNoEditor } from "../documento/tiptap";
import { formulaEmTexto } from "../equacoes/texto";
import { formulaDoNo } from "./equacoes-no-texto";
import { andouNoHistorico, aplicandoConfiguracao } from "./historico-unico";
import { cortarNumerosEscritos, type TitulosDoTrabalho } from "./titulos";

interface NoNoTexto {
  no: NoPM;
  pos: number;
}

const ehNoDeFormula = (f: NoPM) => f.type.name === NO_DA_FORMULA;
const formulasDo = (no: NoPM): string[] => no.content.content.filter(ehNoDeFormula).map((f) => formulaDoNo(f).formula);
/** Só o que está escrito, com a fórmula em texto: as notas e as citações do título não contam. */
const soOTexto = (no: NoPM) => no.content.content.map((f) => (f.isText ? f.text : f.type.name === NO_DA_FORMULA ? formulaEmTexto(formulaDoNo(f)) : "")).join("");
const vazio = (no: NoPM) => no.content.content.every((f) => f.isText && !f.text?.trim());

/** O primeiro bloco do texto que `serve`, sem contar os parágrafos e os títulos vazios de antes dele. */
function primeiroComAMarca(doc: NoPM, serve: (texto: string) => boolean): NoNoTexto | null {
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const no = doc.child(i);
    const titulo = no.type.name === "heading";
    if (titulo && no.attrs.doTrabalho && no.attrs.level === 1 && serve(soOTexto(no))) return { no, pos };
    if (!((titulo || no.type.name === "paragraph") && vazio(no))) return null;
    pos += no.nodeSize;
  }
  return null;
}

/** O título do trabalho no começo do texto do editor (a mesma regra do `tituloDoComeco`), ou null. */
export const tituloDoComecoNoEditor = (doc: NoPM, titulo: string): NoNoTexto | null => primeiroComAMarca(doc, (texto) => igualAoTitulo(texto, titulo));

/**
 * Escreve o título novo no bloco. Só troca o pedaço que mudou, para o resto
 * ficar com o itálico, a nota e o que mais a pessoa pôs nele.
 */
function trocarOTexto(tr: Transaction, { no, pos }: NoNoTexto, novo: string) {
  const antigo = soOTexto(no);
  // Com uma fórmula da pessoa no título, ele fica como está: o título dos Dados é texto puro, e trocar o bloco a apagaria.
  if (antigo === novo || formulasDo(no).length) return;
  const menor = Math.min(antigo.length, novo.length);
  let comeco = 0;
  while (comeco < menor && antigo[comeco] === novo[comeco]) comeco++;
  let fim = 0;
  while (fim < menor - comeco && antigo[antigo.length - 1 - fim] === novo[novo.length - 1 - fim]) fim++;
  // Os pedaços de texto do bloco que caem no trecho trocado, com a posição de cada um no editor.
  const apagar: Array<{ de: number; ate: number }> = [];
  let lidos = 0;
  let onde = pos + 1 + no.content.size;
  let achou = false;
  no.forEach((filho, desloc) => {
    if (!filho.isText) return;
    const tamanho = filho.text!.length;
    const inicio = pos + 1 + desloc;
    if (!achou && comeco <= lidos + tamanho) {
      onde = inicio + comeco - lidos;
      achou = true;
    }
    const de = Math.max(comeco, lidos);
    const ate = Math.min(antigo.length - fim, lidos + tamanho);
    if (de < ate) apagar.push({ de: inicio + de - lidos, ate: inicio + ate - lidos });
    lidos += tamanho;
  });
  // O texto entra antes de o antigo sair, para levar a formatação de onde ele está.
  const entra = novo.slice(comeco, novo.length - fim);
  for (const p of apagar.reverse()) {
    if (p.de === onde && entra) tr.insertText(entra, p.de, p.ate);
    else tr.delete(p.de, p.ate);
  }
  if (entra && !apagar.some((p) => p.de === onde)) tr.insertText(entra, onde);
}

/** O título dos Dados: o texto e a aparência. */
interface Escrito {
  titulo: string;
  trechos: readonly TrechoDoTitulo[];
}
const mesmoEscrito = (a: Escrito, b: Escrito) => a.titulo === b.titulo && JSON.stringify(a.trechos) === JSON.stringify(b.trechos);

/** Uma letra ou uma fórmula do título, para achar o que mudou. `letras`: quantas ela ocupa no texto legível. */
interface Unidade {
  letras: number;
  chave: string;
  trecho: TrechoDoTitulo;
}
const unidadesDe = (trechos: readonly TrechoDoTitulo[]): Unidade[] =>
  trechos.flatMap((t): Unidade[] => {
    if (ehFormula(t)) return [{ letras: t.legivel.length, chave: JSON.stringify([t.formula, t.vale]), trecho: t }];
    const marcas = t.marcas?.length ? { marcas: t.marcas } : {};
    return [...t.texto].map((c) => ({ letras: c.length, chave: c + (t.marcas ?? []).join(), trecho: { texto: c, ...marcas } }));
  });
const quantasLetras = (us: readonly Unidade[]) => us.reduce((s, u) => s + u.letras, 0);

/**
 * O mesmo quando o título dos Dados tem, ou tinha, uma aparência (R27e-3): o pedaço que mudou sai inteiro, com as fórmulas, e entra
 * o novo. O que está fora dele, com a formatação e as notas da pessoa, fica.
 */
function trocarOTitulo(tr: Transaction, achado: NoNoTexto, de: Escrito, para: Escrito) {
  if (!temAparencia(de.trechos) && !temAparencia(para.trechos)) return trocarOTexto(tr, achado, para.titulo);
  const { no, pos } = achado;
  const deLa = new Set(de.trechos.flatMap((t) => (ehFormula(t) ? [t.formula] : [])));
  // Uma fórmula que a pessoa pôs só ali não sai.
  if (formulasDo(no).some((f) => !deLa.has(f))) return;
  const escrito = soOTexto(no);
  const antigo = unidadesDe(escrito === de.titulo ? de.trechos : [{ texto: escrito }]);
  const novo = unidadesDe(para.trechos);
  const menor = Math.min(antigo.length, novo.length);
  let antes = 0;
  while (antes < menor && antigo[antes].chave === novo[antes].chave) antes++;
  let depois = 0;
  while (depois < menor - antes && antigo[antigo.length - 1 - depois].chave === novo[novo.length - 1 - depois].chave) depois++;
  const comeco = quantasLetras(antigo.slice(0, antes));
  const fim = escrito.length - quantasLetras(antigo.slice(antigo.length - depois));
  let lidas = 0;
  let onde: number | undefined;
  const apagar: Array<{ de: number; ate: number }> = [];
  no.forEach((filho, desloc) => {
    if (!filho.isText && !ehNoDeFormula(filho)) return;
    const inicio = pos + 1 + desloc;
    const letras = filho.isText ? filho.text!.length : formulaEmTexto(formulaDoNo(filho)).length;
    if (filho.isText) {
      if (onde === undefined && comeco <= lidas + letras) onde = inicio + comeco - lidas;
      const [a, b] = [Math.max(comeco, lidas), Math.min(fim, lidas + letras)];
      if (a < b) apagar.push({ de: inicio + a - lidas, ate: inicio + b - lidas });
    } else {
      if (onde === undefined && comeco < lidas + letras) onde = inicio;
      if (lidas < fim && lidas + letras > comeco) apagar.push({ de: inicio, ate: inicio + 1 });
    }
    lidas += letras;
  });
  const lugar = onde ?? pos + 1 + no.content.size;
  // O que entra leva o negrito e o sublinhado de onde está; o itálico e os índices são os dos Dados.
  const { schema } = tr.doc.type;
  const dosDados = new Set(MARCAS_DO_TITULO.map((m) => MARCA_DO_EDITOR[m]));
  const daqui = tr.doc.resolve(lugar).marks().filter((m) => !dosDados.has(m.type.name));
  const entram = trechosNoEditor(comoNoTexto(juntos(novo.slice(antes, novo.length - depois).map((u) => u.trecho)))).map((j) => {
    const n = schema.nodeFromJSON(j);
    return n.isText ? n.mark(daqui.reduce((ms, m) => m.addToSet(ms), n.marks)) : n;
  });
  for (const p of apagar.reverse()) tr.delete(p.de, p.ate);
  if (entram.length) tr.insert(lugar, entram);
}

type NoModelo = { modelo: ModeloResolvido; tipo: TipoDeTrabalho };

/** Acerta o "só este" do título do começo depois que o modelo (ou o tipo do trabalho) mudou. Diz se mudou algo. */
function acertarNoOutroModelo(tr: Transaction, titulo: string, antes: NoModelo, depois: NoModelo): boolean {
  const achado = tituloDoComecoNoEditor(tr.doc, titulo);
  if (!achado) return false;
  const excecoes = (achado.no.attrs.excecoes as Excecoes | null) ?? undefined;
  const novas = excecoesNoOutroModelo(excecoes, antes, depois);
  if (JSON.stringify(novas ?? null) === JSON.stringify(excecoes ?? null)) return false;
  tr.setNodeMarkup(achado.pos, undefined, { ...achado.no.attrs, excecoes: novas ?? null });
  return true;
}

/**
 * O que os títulos do texto precisam numa mudança de configuração, no mesmo passo do Ctrl+Z dela (`mudarConfiguracao`).
 * Lê o modelo de antes ao ser chamada; a função que devolve corre com o modelo novo já posto. `junto`: o que mais muda no
 * texto (R6k-4: o "só este" dos blocos), que vem primeiro.
 */
export function osTitulosJunto(titulos: TitulosDoTrabalho, junto?: (tr: Transaction) => void): (tr: Transaction) => void {
  const antes = titulos.modelo && { modelo: titulos.modelo, tipo: titulos.tipo };
  return (tr) => {
    junto?.(tr);
    if (!titulos.modelo) return;
    // O título do trabalho no começo do texto continua sem número e sem página nova (R14h).
    if (antes) acertarNoOutroModelo(tr, titulos.titulo, antes, { modelo: titulos.modelo, tipo: titulos.tipo });
    // O número escrito à mão nos títulos sai com a numeração automática.
    cortarNumerosEscritos(tr, titulos.modelo);
  };
}

/** Tira o título do começo, se ele continua igual ao do trabalho. Com uma nota ou uma citação da pessoa, ele fica. */
export function tirarOTituloDoComeco(tr: Transaction, dados: DadosDoTrabalho): void {
  const achado = tituloDoComecoNoEditor(tr.doc, tituloPorExtenso(dados));
  if (!achado) return;
  const deLa = new Set(tituloPorExtensoEmTrechos(dados).flatMap((t) => (ehFormula(t) ? [t.formula] : [])));
  if (achado.no.content.content.some((f) => !f.isText && !(ehNoDeFormula(f) && deLa.has(formulaDoNo(f).formula)))) return;
  const { pos, no } = achado;
  if (tr.doc.childCount === 1) tr.replaceWith(pos, pos + no.nodeSize, tr.doc.type.schema.nodes.paragraph.create());
  else tr.delete(pos, pos + no.nodeSize);
}

/** Põe o título do trabalho no começo do texto, com a marca. */
export function porOTituloNoComeco(tr: Transaction, dados: DadosDoTrabalho, modelo: ModeloResolvido): void {
  const { schema } = tr.doc.type;
  const excecoes = excecoesDoComeco(modelo, dados.tipo) ?? null;
  tr.insert(0, schema.nodes.heading.create({ level: 1, doTrabalho: true, excecoes }, trechosNoEditor(comoNoTexto(tituloPorExtensoEmTrechos(dados))).map((j) => schema.nodeFromJSON(j))));
}

interface Estado extends Escrito {
  /** O bloco segue os Dados. Conta-se quando o texto muda, e não a cada letra dos Dados: um título que a pessoa editou não volta a segui-los porque os Dados ficaram iguais a ele por acaso. */
  acompanha: boolean;
  /** Os títulos que o trabalho já teve desde que abriu, para o Ctrl+Z que traz um deles de volta. */
  anteriores: Escrito[];
}

type Aviso = Escrito | { acertou: true };

const CHAVE = new PluginKey<Estado>("tituloDoComeco");

export const tituloDoComecoNoTexto = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "tituloDoComeco",
    addProseMirrorPlugins() {
      return [
        new Plugin<Estado>({
          key: CHAVE,
          state: {
            init: (_, { doc }) => ({ titulo: titulos.titulo, trechos: titulos.trechos, acompanha: !!tituloDoComecoNoEditor(doc, titulos.titulo), anteriores: [] }),
            apply(tr, valor) {
              const aviso = tr.getMeta(CHAVE) as Aviso | undefined;
              if (aviso && "titulo" in aviso) return { ...valor, titulo: aviso.titulo, trechos: aviso.trechos, anteriores: valor.titulo && !valor.anteriores.some((a) => mesmoEscrito(a, valor)) ? [...valor.anteriores, { titulo: valor.titulo, trechos: valor.trechos }] : valor.anteriores };
              if (aviso) return { ...valor, acompanha: true };
              return tr.docChanged ? { ...valor, acompanha: !!tituloDoComecoNoEditor(tr.doc, valor.titulo) } : valor;
            },
          },
          appendTransaction(trs, _antes, estado) {
            const { acompanha, anteriores, ...agora } = CHAVE.getState(estado)!;
            if (acompanha || !trs.some((t) => t.docChanged && andouNoHistorico(t))) return null;
            const achado = primeiroComAMarca(estado.doc, (texto) => anteriores.some((a) => igualAoTitulo(texto, a.titulo)));
            if (!achado) return null;
            const formulas = formulasDo(achado.no).join("\n");
            const como = anteriores.filter((a) => igualAoTitulo(soOTexto(achado.no), a.titulo));
            const de = como.find((a) => a.trechos.flatMap((t) => (ehFormula(t) ? [t.formula] : [])).join("\n") === formulas) ?? como[0];
            const tr = estado.tr.setMeta(CHAVE, { acertou: true } satisfies Aviso).setMeta("addToHistory", false);
            trocarOTitulo(tr, achado, de, agora);
            return tr;
          },
          view(v) {
            let noModelo: NoModelo | null = titulos.modelo && { modelo: titulos.modelo, tipo: titulos.tipo };
            const pararDeOuvirOTitulo = titulos.ouvirOTitulo(() => {
              const { acompanha, ...antes } = CHAVE.getState(v.state)!;
              const agora: Escrito = { titulo: titulos.titulo, trechos: titulos.trechos };
              if (mesmoEscrito(antes, agora)) return;
              const tr = v.state.tr.setMeta(CHAVE, agora satisfies Aviso).setMeta("addToHistory", false);
              const achado = acompanha ? tituloDoComecoNoEditor(tr.doc, antes.titulo) : null;
              if (achado) trocarOTitulo(tr, achado, antes, agora);
              v.dispatch(tr);
            });
            const pararDeOuvirOModelo = titulos.ouvir(() => {
              const antes = noModelo;
              noModelo = titulos.modelo && { modelo: titulos.modelo, tipo: titulos.tipo };
              // Numa mudança de configuração, isto entra no passo dela (Editor.tsx); no Ctrl+Z, o histórico já devolve o bloco como era.
              if (!antes || !noModelo || aplicandoConfiguracao(v)) return;
              const tr = v.state.tr.setMeta("addToHistory", false);
              if (acertarNoOutroModelo(tr, titulos.titulo, antes, noModelo)) v.dispatch(tr);
            });
            return {
              destroy: () => {
                pararDeOuvirOTitulo();
                pararDeOuvirOModelo();
              },
            };
          },
        }),
      ];
    },
  });
