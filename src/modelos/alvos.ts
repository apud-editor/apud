// O que a referência cruzada escreve (R23): "Tabela 2", "seção 2.1", "“Método”", "Apêndice A".
//
// Uma conta só, para a tela, a lista do "#", o PDF, o Word, o Markdown, o Localizar e a contagem de palavras. Ela junta
// as contas que já existiam: o número da figura e da tabela (ilustracoes.ts), o do título (titulos.ts), a letra do
// apêndice (documento/partes.ts).
//
// - O título com número, do Apud ou escrito à mão pela pessoa: "seção 2.1", sem o ponto que o modelo põe no fim.
// - O título sem número: o texto dele entre aspas curvas. Só o texto: uma nota, uma citação ou outra referência dentro
//   do título não vem junto (a nota sairia duas vezes, e duas referências que se apontam não acabariam nunca).
// - O apêndice e o anexo: o rótulo do modelo e a letra, como no texto, mas nunca todo em maiúsculas. A seção numerada de um deles
//   (R27o-3), o rótulo e o número: "Apêndice A.1".
// - A parte de uma figura (R26b): o número da figura e a letra, sem parênteses: "Figura 3.1b". A letra é maiúscula ou
//   minúscula como o modelo a põe na figura.
// - A equação em linha própria com número (R27a-1): "equação 3" ou "equação (3)", como o modelo diz; com um número em cada
//   linha, ou letras, cada linha também ("equação 3b"). A que ficou sem número continua sendo achada, para a referência dizer
//   isso em vez de dizer que ela foi apagada.
// - O enunciado com número (R27c): "teorema 2.1", com a palavra do tipo no idioma do trabalho. O que ficou sem número diz isso.
// - O item de uma lista em sequência dentro de um enunciado (R27c): "item (iii) do teorema 2.1".
// - A linha de um código de programação (R27d-1): "linha 7 do Código 1". Só se oferece com as linhas numeradas; a que já era citada
//   continua dizendo o número dela depois de a numeração sair.
// - A linha de um algoritmo (R27d-2): "linha 5 do Algoritmo 1", igual. A que ficou vazia, ou virou a Entrada, não tem número, e a
//   referência diz isso.
// - A forma do modelo (R27o-3): "Eq. (3)", "Fig. 2", "Tab. 1", "Sec. 2.1" ou "Seção 2.1". A palavra abreviada não começa uma frase:
//   ali ela vai por inteiro, com maiúscula ("Equação (3) mostra…").
// - "Só o número" (`soNumero`): o número ou a letra, quando o alvo tem; sem número, o texto de sempre.

import { CODIGO_DA_EQUACAO, linhasDoCodigo } from "../documento/equacao";
import { ehIlustracao, ehNota, ehReferenciaCruzada, textosDosBlocos, textoSimples, trechosNaOrdemDeLeitura, type Algoritmo, type Bloco, type Codigo, type Documento, type Enunciado, type Equacao, type Ilustracao, type ItemDeLista, type Lista, type ParteDepoisDoTexto, type ReferenciaCruzada, type TipoDeTrabalho, type Titulo, type Trecho } from "../documento/modelo";
import { CODIGO_DA_LINHA, linhasDoPrograma } from "../documento/codigo";
import { textoDe } from "../documento/lista";
import { CODIGO_DO_ENUNCIADO, CODIGO_DO_ITEM, todosOsItens } from "../documento/enunciados";
import { letrasDasPartes, partesComLetra, type ParteDoBloco } from "../documento/partes";
import { tituloDoComeco, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { nomeEntreAspas } from "../percurso/aspas";
import type { FormulaEscrita } from "../equacoes/ler";
import { formulaEmTexto } from "../equacoes/texto";
import { formaDaLista, marcadorNoMolde } from "../forma/listas";
import { idiomaDoModelo, numerarEnunciados, palavraDoEnunciado, type NumeroDoEnunciado } from "./enunciados";
import { formaDasEquacoes, numerarEquacoes, numeroNaEquacao } from "./equacoes";
import { linhasDoAlgoritmo } from "./algoritmo";
import { valorEfetivo } from "./herdar";
import { numerarIlustracoes, REFERENCIA_SEM_ALVO } from "./ilustracoes";
import { FORMAS_NA_REFERENCIA_DA_FIGURA, FORMAS_NA_REFERENCIA_DA_SECAO, FORMAS_NA_REFERENCIA_DA_TABELA } from "./elementos";
import { formaDasPartes, letraDaParte } from "./partes-da-figura";
import { formaDosTitulos, numeraSozinho, numeroEscritoNoTitulo } from "./titulos";
import type { ModeloResolvido } from "./tipos";

/** Os blocos que uma referência cruzada pode apontar. */
export type BlocoApontado = Ilustracao | Titulo | ParteDepoisDoTexto | Equacao | Enunciado | Lista;

export interface Alvo {
  /** O bloco apontado. Uma parte de figura (R26b) diz a figura dela, e qual parte é em `parte`. */
  bloco: BlocoApontado;
  /** O código do bloco ou da parte; ausente enquanto ninguém aponta para ele. */
  id?: string;
  /** A parte de uma figura: a posição dela (a partir de 0) e a letra que vai depois do número da figura ("b"). */
  parte?: { posicao: number; letra: string };
  /** A linha de um código de programação (R27d-1) ou de um algoritmo (R27d-2), a partir de 0; sem ela, o bloco inteiro. */
  linhaDoCodigo?: number;
  /** Uma equação (R27a-1): qual linha é o alvo (a partir de 0; sem ela, o conjunto) e se ela ficou sem número. */
  equacao?: { linha?: number; semNumero?: true };
  /** Um enunciado (R27c) que ficou sem número: a referência diz isso. */
  enunciado?: { semNumero?: true };
  /** O item de uma lista (R27c); o bloco é a lista, e `rotulo`, o do enunciado em que ela está. */
  item?: ItemDeLista;
  rotulo?: Enunciado;
  /** O marcador como a lista o escreve ("a)"), quando a referência o encurta. */
  marcador?: string;
  /** O item é de uma sub-lista: o número dele traz o de cima, e o campo do Word não o escreve assim. */
  daSubLista?: true;
  /** Não tem nada escrito e não sai na página: a referência não leva a lugar nenhum. */
  naoSai?: true;
  /** O alvo existe, mas não se oferece: o item de uma lista que não é de um enunciado com número. */
  soPeloCodigo?: true;
  /** A posição do bloco no texto. */
  indice: number;
  /** "Tabela 2", "seção 2.1", "“Método”", "Apêndice A". */
  texto: string;
  /** O texto no começo de uma frase, quando o modelo abrevia a palavra (R27o-3): "Equação (3)", e não "Eq. (3)". */
  noComeco?: string;
  /** O número (ou a letra) sozinho; ausente quando o alvo não tem. */
  numero?: string;
  /** O número é posto pelo Apud: no Word, um campo que se atualiza. */
  numeroDoApud?: true;
  /** O título escrito no alvo, sem o número: só o texto. */
  titulo: string;
  /** O mesmo alvo de outro, achado por outro código (a linha de uma equação que passou a ter um número só). */
  outroCodigo?: true;
  /** O título do trabalho no começo do texto (R14h): não é uma seção, e a lista do "#" não o oferece. */
  doComeco?: true;
}

/** O que a conta precisa saber do trabalho, além do texto e do modelo. */
export interface TrabalhoDosAlvos {
  tipo: TipoDeTrabalho;
  /** O título do trabalho, por extenso (`tituloPorExtenso`): o bloco dele no começo do texto não é uma seção. */
  titulo: string;
}

/** A palavra "seção" no meio de uma frase, em cada idioma do Apud. */
const SECAO: Record<string, string> = { "pt-BR": "seção", en: "Section", es: "sección", fr: "section", it: "sezione", de: "Abschnitt" };

/** A palavra "equação" no meio de uma frase, em cada idioma do Apud. */
const EQUACAO: Record<string, string> = { "pt-BR": "equação", en: "Equation", es: "ecuación", fr: "équation", it: "equazione", de: "Gleichung" };

/** As palavras abreviadas (R27o-3). A figura e a tabela se reconhecem pelo rótulo do modelo, em qualquer idioma: só estas têm abreviação. */
const EQUACAO_ABREVIADA: Record<string, string> = { "pt-BR": "Eq.", en: "Eq.", es: "Ec.", fr: "Éq.", it: "Eq.", de: "Gl." };
const SECAO_ABREVIADA: Record<string, string> = { "pt-BR": "Sec.", en: "Sec.", es: "Sec.", fr: "Sect.", it: "Sez.", de: "Abschn." };
const ILUSTRACAO_ABREVIADA: Record<string, string> = {
  figura: "Fig.", figure: "Fig.", abbildung: "Abb.", tabela: "Tab.", table: "Tab.", tabla: "Tab.", tableau: "Tab.", tabella: "Tab.", tabelle: "Tab.",
};
const comMaiuscula = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/** O que o modelo escreve numa referência: a opção "na referência" do elemento. */
const naReferencia = (modelo: ModeloResolvido, elemento: string) => valorEfetivo(modelo, elemento, "na referência")?.texto;

/** A abreviação do rótulo de uma ilustração, quando o modelo a pede e ela existe. */
function rotuloAbreviado(modelo: ModeloResolvido, tipo: Ilustracao["tipo"], rotulo: string): string | undefined {
  const [elemento, abreviada] = tipo === "figura" ? ["ilustracoes.figura", FORMAS_NA_REFERENCIA_DA_FIGURA[1]] : tipo === "tabela" ? ["ilustracoes.tabela", FORMAS_NA_REFERENCIA_DA_TABELA[1]] : [];
  return elemento && naReferencia(modelo, elemento) === abreviada ? ILUSTRACAO_ABREVIADA[rotulo.trim().toLocaleLowerCase()] : undefined;
}

/** As abreviações comuns antes de uma referência ("cf. Eq. (3)"): o ponto delas não acaba a frase. */
const ABREVIACAO_ANTES = /(?:^|[^\p{L}])(?:cf|ex|vs|v|p|pp|f|fls?|al|obs|i\.\s?e|e\.\s?g|eqs?|figs?|tabs?|secs?|seçs?|caps?|arts?|refs?|n|ns|vols?|eds?|orgs?|op|cit|id|ibid|aprox|profa?|dra?|sra?)\.$/iu;

/**
 * Se a referência começa uma frase: nada antes dela no parágrafo, ou um ponto final. `antes` e `depois` são o texto em volta; uma
 * citação, uma nota ou uma fórmula conta como uma letra. A citação encostada no ponto ("foi visto.[1]") é da frase que acabou, e as
 * aspas que se abrem são da que começa. Entre parênteses, ela fica abreviada, como é o costume. Sozinha no seu lugar (uma célula da tabela), ela não é uma frase.
 */
export function comecaAFrase(antes: string, depois: string): boolean {
  const semAbrir = antes.replace(/(?<=^|\s)[“‘"]+$/u, "");
  const de = semAbrir.trimEnd().replace(/(?<=[.!?…]["”’»)\]]*)\uFFFC+$/u, "");
  if (!de) return /[\p{L}\uFFFC]/u.test(depois);
  return /\s$/u.test(semAbrir) && /[.!?…]["”’»)\]]*$/u.test(de) && !ABREVIACAO_ANTES.test(de);
}

/** O texto em volta de cada trecho, para `comecaAFrase`. */
const emVolta = (ts: readonly Trecho[]) => ts.map((t) => ("texto" in t ? t.texto : "nota" in t ? "" : "\uFFFC")).join("");

/** As referências de um texto que começam uma frase. */
function referenciasNoComeco(textos: readonly Trecho[][]): Set<ReferenciaCruzada> {
  const saida = new Set<ReferenciaCruzada>();
  const ver = (ts: readonly Trecho[]) =>
    ts.forEach((t, i) => {
      if (ehNota(t)) ver(t.nota.trechos);
      else if (ehReferenciaCruzada(t) && comecaAFrase(emVolta(ts.slice(0, i)), emVolta(ts.slice(i + 1)))) saida.add(t.referenciaCruzada);
    });
  textos.forEach(ver);
  return saida;
}

const EQUACAO_APAGADA = "[equação apagada]";
const EQUACAO_SEM_NUMERO = "[equação sem número]";

const ENUNCIADO_APAGADO = "[enunciado apagado]";
const ITEM_APAGADO = "[item apagado]";
const LINHA_APAGADA = "[linha apagada]";
const LINHA_SEM_NUMERO = "[linha sem número]";
const ITEM_SEM_NUMERO = "[item sem número]";

/** O começo do código dos títulos, dos apêndices e dos anexos: por ele, a referência sabe dizer o que foi apagado. */
export const CODIGO_DA_SECAO = "sec-";
const SECAO_APAGADA = "[seção apagada]";

const simNao = (modelo: ModeloResolvido, elemento: string, propriedade: string) => {
  const v = valorEfetivo(modelo, elemento, propriedade)?.valor;
  return v?.tipo === "simnao" && v.valor;
};

/** "APÊNDICE", no meio de uma frase, é "Apêndice"; um rótulo que não é todo em maiúsculas fica como está. */
const semGritar = (s: string) => (s === s.toLocaleUpperCase() ? s.charAt(0) + s.slice(1).toLocaleLowerCase() : s);

/** "Apêndice" ou "Anexo", como o modelo o escreve, no meio de uma frase. */
const rotuloDaParte = (modelo: ModeloResolvido, tipo: ParteDoBloco["tipo"]) => semGritar(valorEfetivo(modelo, `depois.${tipo}`, "rótulo")?.texto ?? (tipo === "anexo" ? "Anexo" : "Apêndice"));

const umaLinha = (trechos: Trecho[]) => textoSimples(trechos).replace(/\s+/g, " ").trim();
const soOTexto = (b: Titulo | ParteDepoisDoTexto | Ilustracao) => umaLinha("trechos" in b ? b.trechos : b.titulo);
const comId = (id: string | undefined) => (id ? { id } : {});

/** O texto do título entre aspas: as que já estavam nele, retas ou curvas, viram as de dentro. */
const entreAspas = (titulo: string) => nomeEntreAspas(titulo.replace(/[“”]/g, '"'));

/** Se o título sai no trabalho: um texto, uma citação ou uma nota. O vazio não sai, não conta e não é alvo. */
const temAlgo = (b: Titulo) => b.trechos.some((t) => !("texto" in t) || t.texto.trim());

/**
 * O número de seção que a pessoa escreveu em cada título. O que tem ponto ("2.1", "2.") é um número. O sozinho ("2") só é
 * quando a palavra seguinte começa em maiúscula e ele é o 1 ou tem vizinho (outro título começa em 1 ou em 3): o "10" de
 * "10 anos de estágio" é do título, e a referência não pode mandar o leitor para uma seção 10 que não existe.
 */
function numerosEscritos(titulos: string[], naParte: readonly boolean[]): ReturnType<typeof numeroEscritoNoTitulo>[] {
  const lidos = titulos.map((t, i) => numeroEscritoNoTitulo(t, naParte[i])).map((n) => (n && !n.numero.includes(".") && !/^[^\p{L}]*\p{Lu}/u.test(n.resto) ? undefined : n));
  const primeiros = new Set(lidos.flatMap((n) => (n ? [Number.parseInt(n.numero, 10)] : [])));
  return lidos.map((n) => {
    if (!n || n.numero.includes(".")) return n;
    const k = Number(n.numero);
    return k === 1 || primeiros.has(k - 1) || primeiros.has(k + 1) ? n : undefined;
  });
}

/** A palavra "linha" e como ela se liga ao código, em cada idioma. O artigo sai do fim do rótulo, que é do modelo ("Código", "Listagem"). */
const LINHA: Readonly<Record<string, { palavra: string; de: (rotulo: string) => string }>> = {
  "pt-BR": { palavra: "linha", de: (r) => (/(?:[^m]a|gem|[cs]ão|dade)$/iu.test(r) ? "da " : "do ") },
  en: { palavra: "line", de: () => "of " },
  es: { palavra: "línea", de: (r) => (/(?:[^m]a|[cs]ión|dad)$/iu.test(r) ? "de la " : "del ") },
  fr: { palavra: "ligne", de: (r) => (/^[aeiouyâàéèêîïôûh]/iu.test(r) ? "de l’" : "du ") },
  it: { palavra: "riga", de: (r) => (/^[aeiouàèéìòù]/iu.test(r) ? "dell’" : /[^m]a$/iu.test(r) ? "della " : /^(?:s[^aeiou]|z)/iu.test(r) ? "dello " : "del ") },
  de: { palavra: "Zeile", de: () => "von " },
};

/** A palavra "linha" em qualquer idioma, e o que a liga ao código: por elas, a referência que volta de um .docx se reconhece inteira. */
export const PALAVRAS_DA_LINHA: readonly string[] = Object.values(LINHA).map((l) => l.palavra);
export const LIGACOES_DA_LINHA: readonly string[] = ["do ", "da ", "of ", "de la ", "del ", "de l’", "du ", "dell’", "della ", "dello ", "von "];

/** Cada bloco que uma referência pode apontar, na ordem do texto, com o que ela escreve. */
export function alvosDasReferencias(blocos: Bloco[], modelo: ModeloResolvido, trabalho: TrabalhoDosAlvos): Alvo[] {
  const dasPartes = formaDasPartes(modelo);
  const idioma = modelo.traducao?.idioma.codigo ?? "pt-BR";
  const linha = LINHA[idioma] ?? LINHA["pt-BR"];
  const alvos: Alvo[] = numerarIlustracoes(blocos, modelo).flatMap((n) => {
    const { bloco, indice } = n;
    const inteiro = `${n.rotulo} ${n.numeroEscrito}`;
    const abreviado = rotuloAbreviado(modelo, bloco.tipo, n.rotulo);
    const daFigura: Alvo = { bloco, ...comId(bloco.id), indice, texto: abreviado ? `${abreviado} ${n.numeroEscrito}` : inteiro, ...(abreviado ? { noComeco: inteiro } : {}), numero: n.numeroEscrito, numeroDoApud: true, titulo: soOTexto(bloco) };
    if (bloco.tipo === "codigo") {
      const { numerarLinhas, linhasCitadas = [] } = bloco;
      if (!numerarLinhas && !linhasCitadas.length) return [daFigura];
      const linhas = linhasDoPrograma(bloco.codigo);
      const daLinha = (i: number, id?: string, outro?: boolean): Alvo => ({
        bloco, ...comId(id), linhaDoCodigo: i, indice, texto: `${linha.palavra} ${i + 1} ${linha.de(n.rotulo)}${daFigura.texto}`, numero: String(i + 1), titulo: linhas[i].trim(),
        ...(numerarLinhas ? {} : { soPeloCodigo: true as const }), ...(outro ? { outroCodigo: true as const } : {}),
      });
      const citadas = linhasCitadas.filter((l) => l.linha < linhas.length).map((l, k, todas) => ({ ...l, outro: todas.findIndex((o) => o.linha === l.linha) !== k }));
      if (!numerarLinhas) return [daFigura, ...citadas.map((l) => daLinha(l.linha, l.id, l.outro))];
      const primeiras = new Map(citadas.filter((l) => !l.outro).map((l) => [l.linha, l.id]));
      return [daFigura, ...linhas.map((_, i) => daLinha(i, primeiras.get(i))), ...citadas.filter((l) => l.outro).map((l) => daLinha(l.linha, l.id, true))];
    }
    if (bloco.tipo === "algoritmo") {
      const saem = new Map(linhasDoAlgoritmo(bloco, modelo).flatMap((l) => (l.indice === undefined ? [] : [[l.indice, l] as const])));
      return [
        daFigura,
        ...bloco.linhas.flatMap((l, i): Alvo[] => {
          const sai = saem.get(i);
          const seOferece = !bloco.semNumeros && sai?.numero !== undefined;
          if (!seOferece && !l.id) return [];
          return [{
            bloco, ...comId(l.id), linhaDoCodigo: i, indice, titulo: umaLinha(l.trechos),
            ...(sai?.numero === undefined ? { texto: LINHA_SEM_NUMERO } : { texto: `${linha.palavra} ${sai.numero} ${linha.de(n.rotulo)}${daFigura.texto}`, numero: String(sai.numero) }),
            ...(seOferece ? {} : { soPeloCodigo: true as const }), ...(sai ? {} : { naoSai: true as const }),
          }];
        }),
      ];
    }
    const partes = (bloco.tipo === "figura" && bloco.partes) || [];
    return [
      daFigura,
      ...partes.map((p, posicao): Alvo => {
        const letra = letraDaParte(dasPartes, posicao);
        return { bloco, ...comId(p.id), parte: { posicao, letra }, indice, texto: daFigura.texto + letra, ...(daFigura.noComeco ? { noComeco: daFigura.noComeco + letra } : {}), numero: n.numeroEscrito + letra, numeroDoApud: true, titulo: umaLinha(p.legenda ?? []) };
      }),
    ];
  });

  const partes = partesComLetra(blocos);
  const titulos = blocos.flatMap((bloco, indice) => (bloco.tipo === "titulo" && temAlgo(bloco) ? [{ bloco, indice }] : []));
  const formas = formaDosTitulos(
    modelo,
    titulos.map(({ bloco, indice }) => ({ nivel: bloco.nivel, excecoes: bloco.excecoes, numaParte: partes[indice] })),
    trabalho.tipo,
  );
  const doComeco = tituloDoComeco(blocos, trabalho.titulo);
  const porExtenso = SECAO[idioma] ?? SECAO["pt-BR"];
  const daSecao = naReferencia(modelo, "titulos");
  const abreviada = daSecao === FORMAS_NA_REFERENCIA_DA_SECAO[2];
  const secao = abreviada ? (SECAO_ABREVIADA[idioma] ?? SECAO_ABREVIADA["pt-BR"]) : daSecao === FORMAS_NA_REFERENCIA_DA_SECAO[1] ? comMaiuscula(porExtenso) : porExtenso;
  // O número escrito à mão, onde o modelo não numera (num apêndice, nenhum numera). O título do trabalho não é uma seção.
  const escritos = numerosEscritos(titulos.map(({ bloco, indice }) => (bloco !== doComeco && (partes[indice] || !numeraSozinho(modelo, bloco.nivel)) ? soOTexto(bloco) : "")), formas.map((f) => !!f.naParte));
  titulos.forEach(({ bloco, indice }, i) => {
    const inteiro = soOTexto(bloco);
    const escrito = escritos[i];
    const doApud = formas[i].numero;
    const numero = (doApud ?? escrito?.numero)?.replace(/\.$/, "");
    const titulo = escrito?.resto ?? inteiro;
    if (!numero && !titulo) return;
    // A seção numerada de um apêndice (R27o-3): "Apêndice A.1", com o rótulo do modelo.
    const daParte = formas[i].naParte && rotuloDaParte(modelo, formas[i].naParte.tipo);
    alvos.push({
      bloco,
      ...comId(bloco.id),
      indice,
      texto: numero ? `${daParte ?? secao} ${numero}` : entreAspas(titulo),
      ...(numero && abreviada && !daParte ? { noComeco: `${comMaiuscula(porExtenso)} ${numero}` } : {}),
      ...(numero ? { numero } : {}),
      ...(doApud ? { numeroDoApud: true as const } : {}),
      titulo,
      ...(bloco === doComeco ? { doComeco: true as const } : {}),
    });
  });

  for (const [bloco, { letra, quantas }] of letrasDasPartes(blocos)) {
    if (bloco.tipo !== "apendice" && bloco.tipo !== "anexo") continue;
    const elemento = `depois.${bloco.tipo}`;
    const rotulo = rotuloDaParte(modelo, bloco.tipo);
    const comLetra = quantas > 1 || simNao(modelo, elemento, "letra quando há um só");
    alvos.push({
      bloco,
      ...comId(bloco.id),
      indice: blocos.indexOf(bloco),
      texto: comLetra ? `${rotulo} ${letra}` : rotulo,
      ...(comLetra ? { numero: letra } : {}),
      titulo: soOTexto(bloco),
    });
  }
  alvos.push(...alvosDasEquacoes(blocos, modelo, idioma));
  alvos.push(...alvosDosEnunciados(blocos, modelo));
  return alvos.sort((a, b) => a.indice - b.indice);
}

/**
 * As equações em linha própria: o conjunto, quando ele tem um número, e cada linha que tem o seu. O código do conjunto e o de cada
 * linha sempre levam a algum lugar enquanto a equação existe: quem apontava o conjunto, e agora cada linha tem o seu número, chega
 * à primeira; quem apontava uma linha, e agora o conjunto tem um só, chega a ele.
 */
function alvosDasEquacoes(blocos: Bloco[], modelo: ModeloResolvido, idioma: string): Alvo[] {
  const saida: Alvo[] = [];
  const forma = formaDasEquacoes(modelo);
  const porExtenso = EQUACAO[idioma] ?? EQUACAO["pt-BR"];
  const palavra = forma.abreviadaNaReferencia ? (EQUACAO_ABREVIADA[idioma] ?? EQUACAO_ABREVIADA["pt-BR"]) : porExtenso;
  const numeros = new Map(numerarEquacoes(blocos, modelo).map((n) => [n.bloco as Bloco, n]));
  blocos.forEach((bloco, indice) => {
    if (bloco.tipo !== "equacao") return;
    const n = numeros.get(bloco);
    const comNumero = (numero: string, titulo: FormulaEscrita, id?: string, linha?: number): Alvo => {
      const escrito = forma.parentesesNaReferencia ? numeroNaEquacao(numero, forma) : numero;
      return { bloco, ...comId(id), equacao: linha === undefined ? {} : { linha }, indice, texto: `${palavra} ${escrito}`, ...(forma.abreviadaNaReferencia ? { noComeco: `${comMaiuscula(porExtenso)} ${escrito}` } : {}), numero: escrito, titulo: formulaEmTexto(titulo) };
    };
    const semNumero = (id: string, linha?: number): Alvo => ({ bloco, id, equacao: { ...(linha === undefined ? {} : { linha }), semNumero: true }, indice, texto: EQUACAO_SEM_NUMERO, titulo: formulaEmTexto(bloco) });

    const doConjunto = n?.numero !== undefined ? comNumero(n.numero, bloco, bloco.id) : undefined;
    if (doConjunto) saida.push(doConjunto);
    const codigos = n?.linhas ? linhasDoCodigo(bloco) : [];
    const dasLinhas = (n?.linhas ?? []).map((l, i) => (l.numero !== undefined ? comNumero(l.numero, { formula: codigos[i] }, bloco.linhas?.[i]?.id, i) : undefined));
    saida.push(...dasLinhas.filter((a) => a !== undefined));

    // Os códigos que o arquivo guarda e que ainda não levam a lugar nenhum.
    if (bloco.id && !doConjunto) {
      const primeira = dasLinhas.find((a) => a !== undefined);
      saida.push(primeira ? { ...primeira, id: bloco.id, outroCodigo: true } : semNumero(bloco.id));
    }
    (bloco.linhas ?? []).forEach(({ id }, i) => {
      if (!id || dasLinhas[i]) return;
      saida.push(doConjunto && !n?.linhas ? { ...doConjunto, id, outroCodigo: true } : semNumero(id, i));
    });
  });
  return saida;
}

/** A palavra "item" e como ela se liga ao enunciado, em cada idioma. O artigo é do tipo; com o "outro nome" não se sabe qual é. */
const ITEM: Readonly<Record<string, { palavra: string; de: (e: Enunciado["especie"]) => string }>> = (() => {
  const conforme = (padrao: string, outros: Partial<Record<Enunciado["especie"], string>>) => (e: Enunciado["especie"]) => outros[e] ?? padrao;
  return {
    "pt-BR": { palavra: "item", de: conforme("do ", { proposicao: "da ", definicao: "da ", observacao: "da ", demonstracao: "da " }) },
    en: { palavra: "item", de: () => "of " },
    es: { palavra: "ítem", de: conforme("del ", { proposicao: "de la ", definicao: "de la ", observacao: "de la ", demonstracao: "de la " }) },
    fr: { palavra: "point", de: conforme("du ", { proposicao: "de la ", definicao: "de la ", exemplo: "de l’", observacao: "de la ", demonstracao: "de la " }) },
    it: { palavra: "punto", de: conforme("del ", { proposicao: "della ", definicao: "della ", exemplo: "dell’", observacao: "dell’", demonstracao: "della " }) },
    de: { palavra: "Punkt", de: () => "von " },
  };
})();

/** A palavra "item" em qualquer idioma, e o que a liga ao enunciado: por elas, a referência que volta de um .docx se reconhece inteira. */
export const PALAVRAS_DO_ITEM: readonly string[] = [...new Set(Object.values(ITEM).map((i) => i.palavra))];
export const LIGACOES_DO_ITEM: readonly string[] = [...new Set(Object.values(ITEM).flatMap((i) => (["teorema", "proposicao", "exemplo", "observacao"] as const).map(i.de)))];

/** Os idiomas em que o nome do tipo leva maiúscula no meio da frase, como a palavra "equação" ("Equation", "Gleichung"). */
const COM_MAIUSCULA: ReadonlySet<string> = new Set(["en", "de"]);

/** "Teorema" no meio de uma frase é "teorema"; uma sigla ("H1", "TFC") fica como está. */
export const noMeioDaFrase = (palavra: string, idioma: string) =>
  COM_MAIUSCULA.has(idioma) || /^\p{Lu}[\p{Lu}\p{N}]/u.test(palavra) ? palavra : palavra.charAt(0).toLocaleLowerCase() + palavra.slice(1);

/** O marcador como a referência o escreve: "a)" é "a", "1." é "1", "(iii)" fica. */
const marcadorNaReferencia = (escrito: string) => (escrito.startsWith("(") ? escrito : escrito.replace(/[.):]+$/u, ""));

/** O que se lê do enunciado na lista do "#": o nome dele ou, sem nome, o começo do texto. */
function comoSeAcha(n: NumeroDoEnunciado): string {
  if (n.nome.length) return umaLinha(n.nome);
  return textosDosBlocos(n.blocos).map(umaLinha).find(Boolean) ?? n.blocos.flatMap((b) => (b.tipo === "equacao" ? [formulaEmTexto(b)] : []))[0] ?? "";
}

/** Os enunciados com número e os itens das listas em sequência deles; e, pelo código, os que perderam o número. */
function alvosDosEnunciados(blocos: Bloco[], modelo: ModeloResolvido): Alvo[] {
  const saida: Alvo[] = [];
  if (!blocos.some((b) => b.tipo === "enunciado" || b.tipo === "lista")) return saida;
  const idioma = idiomaDoModelo(modelo);
  const { palavra: item, de } = ITEM[idioma] ?? ITEM["pt-BR"];
  const numeros = numerarEnunciados(blocos, modelo);
  const doBloco = new Map(numeros.flatMap((n) => n.blocos.map((b) => [b, n] as const)));
  const doRotulo = new Map(numeros.map((n) => [n.rotulo as Bloco, n]));
  blocos.forEach((bloco, indice) => {
    if (bloco.tipo === "enunciado") {
      const n = doRotulo.get(bloco);
      const palavra = noMeioDaFrase(palavraDoEnunciado(bloco, idioma), idioma);
      if (n?.numero !== undefined) saida.push({ bloco, ...comId(bloco.id), enunciado: {}, indice, texto: `${palavra} ${n.numero}`, numero: n.numero, numeroDoApud: true, titulo: comoSeAcha(n) });
      else if (bloco.id) saida.push({ bloco, id: bloco.id, enunciado: { semNumero: true }, indice, texto: `[${palavra} sem número]`, titulo: n ? comoSeAcha(n) : "", ...(n ? {} : { naoSai: true as const }) });
      return;
    }
    if (bloco.tipo !== "lista") return;
    const n = doBloco.get(bloco);
    if (!n && !todosOsItens(bloco.itens).some((i) => i.id)) return;
    const { moldes } = formaDaLista(modelo, bloco.excecoes);
    const daLista = bloco.sequencia ? moldes.emSequencia : moldes.semSequencia;
    // Um item vazio não sai e não conta (a mesma conta do PDF). O da sub-lista ("b", dentro do "a", é "ab") só se acha pelo código.
    const dosItens = (itens: readonly ItemDeLista[], deCima: string | undefined) => {
      const molde = deCima === undefined ? daLista : (moldes.sub ?? daLista);
      let ordem = 0;
      for (const i of itens) {
        const temAlgo = [i.trechos, ...(i.maisParagrafos ?? [])].find((p) => p.some((t) => !("texto" in t) || t.texto.trim()));
        const titulo = temAlgo ? umaLinha(temAlgo) : "";
        const marcador = temAlgo ? marcadorNoMolde(molde, ordem++).trim() : "";
        const proprio = temAlgo && molde.tipo !== "sinal" ? marcadorNaReferencia(marcador) : undefined;
        if (i.subitens?.length) dosItens(i.subitens, proprio ?? "");
        if (proprio === undefined) {
          if (i.id) saida.push({ bloco, id: i.id, item: i, soPeloCodigo: true, indice, texto: ITEM_SEM_NUMERO, titulo, ...(temAlgo ? {} : { naoSai: true as const }) });
          continue;
        }
        const seOferece = n?.numero !== undefined && deCima === undefined;
        if (!seOferece && !i.id) continue;
        const numero = deCima ? `${deCima}${/\d$/.test(deCima) && /^\d/.test(proprio) ? "." : ""}${proprio}` : proprio;
        const { especie } = n?.rotulo ?? {};
        const doEnunciado = n && `${noMeioDaFrase(n.palavra, idioma)}${n.numero === undefined ? "" : ` ${n.numero}`}`;
        const texto = !n || !especie ? `${item} ${numero}` : especie === "outro" ? `${doEnunciado}, ${item} ${numero}` : `${item} ${numero} ${de(especie)}${doEnunciado}`;
        saida.push({ bloco, ...comId(i.id), item: i, ...(n ? { rotulo: n.rotulo } : {}), ...(marcador === numero ? {} : { marcador }), ...(deCima === undefined ? {} : { daSubLista: true as const }), ...(seOferece ? {} : { soPeloCodigo: true as const }), indice, texto, numero, titulo });
      }
    };
    dosItens(bloco.itens, undefined);
  });
  return saida;
}

/** O que se oferece a quem procura um alvo: sem o título do trabalho, sem a equação e o enunciado sem número e sem o que já está na lista por outro código. */
export const alvoSeOferece = (a: Alvo) => !a.doComeco && !a.equacao?.semNumero && !a.enunciado?.semNumero && !a.soPeloCodigo && !a.outroCodigo;

/** Os alvos que alguém pode apontar pelo código, para a referência achar o dela. */
export function alvosPeloId(alvos: readonly Alvo[]): Map<string, Alvo> {
  const saida = new Map<string, Alvo>();
  for (const a of alvos) if (a.id && !saida.has(a.id)) saida.set(a.id, a);
  return saida;
}

/** O que a referência escreve quando o alvo não está mais no trabalho. */
export const semOAlvo = (id: string): string => 
  (id.startsWith(CODIGO_DA_SECAO) ? SECAO_APAGADA : id.startsWith(CODIGO_DA_EQUACAO) ? EQUACAO_APAGADA : id.startsWith(CODIGO_DO_ENUNCIADO) ? ENUNCIADO_APAGADO : id.startsWith(CODIGO_DO_ITEM) ? ITEM_APAGADO : id.startsWith(CODIGO_DA_LINHA) ? LINHA_APAGADA : REFERENCIA_SEM_ALVO);

/** O texto de uma referência cruzada; `noComeco`: ela começa uma frase. */
export function textoDaReferenciaCruzada(alvos: ReadonlyMap<string, Pick<Alvo, "texto" | "numero" | "noComeco">>, r: ReferenciaCruzada, noComeco = false): string {
  const alvo = alvos.get(r.alvo);
  if (!alvo) return semOAlvo(r.alvo);
  return (r.soNumero && alvo.numero) || (noComeco && alvo.noComeco) || alvo.texto;
}

/** O que o texto tem para apontar e o que ele aponta: a conta das três saídas (PDF, Word e Markdown). */
export interface AlvosDoTrabalho {
  /** O texto de uma referência e o alvo dela (sem ele, o alvo foi apagado). */
  daReferencia(r: ReferenciaCruzada): { texto: string; alvo?: Alvo };
  /** Os títulos, apêndices e anexos que alguém aponta, também de dentro de uma nota, com a posição de cada um (a partir de 1). */
  secoesApontadas: Map<BlocoApontado, number>;
  /** Os enunciados e os itens de lista que alguém aponta (R27c), com a posição de cada um (a partir de 1). */
  enunciadosApontados: Map<Enunciado | ItemDeLista, number>;
  /** As linhas de código e de algoritmo que alguém aponta (R27d-1), pela posição de cada uma no bloco; as repetidas levam à mesma. */
  linhasApontadas: Map<Codigo | Algoritmo, Set<number>>;
  /** As figuras, tabelas, códigos e algoritmos de que alguém quer "só o número", ou que se citam abreviadas ("Fig. 2"): no Word, o campo lê só ele. */
  soPeloNumero: Set<BlocoApontado>;
  /** Se há alguma referência cruzada no texto. */
  temReferencias: boolean;
}

export function alvosDoTrabalho(doc: Documento, modelo: ModeloResolvido): AlvosDoTrabalho {
  const blocos = textoDe(doc);
  const textos = textosDosBlocos(blocos);
  const referencias = textos.flatMap((ts) => trechosNaOrdemDeLeitura(ts).flatMap(({ trecho }) => (ehReferenciaCruzada(trecho) ? [trecho.referenciaCruzada] : [])));
  const alvos = alvosDasReferencias(blocos, modelo, { tipo: doc.dados.tipo, titulo: tituloPorExtenso(doc.dados) });
  const pelosIds = alvosPeloId(alvos);
  const noComeco = alvos.some((a) => a.noComeco) ? referenciasNoComeco(textos) : new Set<ReferenciaCruzada>();
  const ehSecao = (b: BlocoApontado) => !ehIlustracao(b) && b.tipo !== "equacao" && b.tipo !== "enunciado" && b.tipo !== "lista";
  const apontados = new Set(referencias.flatMap((r) => pelosIds.get(r.alvo)?.bloco ?? []));
  const doEnunciado = (a: Alvo | undefined) => (a?.naoSai ? undefined : (a?.item ?? (a?.bloco.tipo === "enunciado" ? a.bloco : undefined)));
  const enunciados = new Set(referencias.flatMap((r) => doEnunciado(pelosIds.get(r.alvo)) ?? []));
  const linhasApontadas = new Map<Codigo | Algoritmo, Set<number>>();
  for (const r of referencias) {
    const a = pelosIds.get(r.alvo);
    if (a?.linhaDoCodigo === undefined || a.naoSai || (a.bloco.tipo !== "codigo" && a.bloco.tipo !== "algoritmo")) continue;
    if (!linhasApontadas.has(a.bloco)) linhasApontadas.set(a.bloco, new Set());
    linhasApontadas.get(a.bloco)!.add(a.linhaDoCodigo);
  }
  return {
    daReferencia: (r) => ({ texto: textoDaReferenciaCruzada(pelosIds, r, noComeco.has(r)), alvo: pelosIds.get(r.alvo) }),
    secoesApontadas: new Map(alvos.filter((a) => apontados.has(a.bloco) && ehSecao(a.bloco)).map((a, i) => [a.bloco, i + 1])),
    enunciadosApontados: new Map([...enunciados].map((x, i) => [x, i + 1])),
    linhasApontadas,
    soPeloNumero: new Set(referencias.flatMap((r) => { const a = pelosIds.get(r.alvo); return a && (r.soNumero || (a.noComeco && !noComeco.has(r))) && a.linhaDoCodigo === undefined ? [a.bloco] : []; }).filter(ehIlustracao)),
    temReferencias: referencias.length > 0,
  };
}
