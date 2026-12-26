// O texto na tela, do jeito de cada um (R20c): como a pessoa quer ver o texto. Aqui, o que se guarda e o que vai para a
// página; o desenho é do CSS (src/estilo/texto-na-tela.css).
//
// - É da pessoa, e não do trabalho: mora neste computador, como o tema e o zoom, e vale para todos os trabalhos. Não entra
//   no .apud, não marca o trabalho como mudado e não entra no Ctrl+Z. O PDF, o Word e o Markdown não o conhecem.
// - O tamanho é o zoom (telas/zoom-do-texto.ts), e não mora aqui.
// - No padrão, nenhum atributo vai para a página: o texto é o de sempre.
// - Um valor guardado que não faz sentido volta ao padrão só naquele ajuste.

import { useSyncExternalStore } from "react";

export const CHAVE_DO_TEXTO_NA_TELA = "apud:texto-na-tela";

export const LETRAS = [
  { valor: "padrao", rotulo: "Padrão", fonte: "IBM Plex Sans" },
  { valor: "livro", rotulo: "Livro", fonte: "Literata" },
  { valor: "nitida", rotulo: "Nítida", fonte: "Atkinson Hyperlegible Next" },
  { valor: "maquina", rotulo: "Máquina", fonte: "IBM Plex Mono" },
] as const;
export const ESPACOS = [
  { valor: "justo", rotulo: "Justo" },
  { valor: "normal", rotulo: "Normal" },
  { valor: "folgado", rotulo: "Folgado" },
] as const;
export const ALINHAMENTOS = [
  { valor: "esquerda", rotulo: "À esquerda" },
  { valor: "justificado", rotulo: "Justificado" },
] as const;
export const LARGURAS = [
  { valor: "estreita", rotulo: "Estreita", px: 500 },
  { valor: "normal", rotulo: "Normal", px: 580 },
  { valor: "larga", rotulo: "Larga", px: 660 },
] as const;
export const FUNDOS = [
  { valor: "padrao", rotulo: "Padrão" },
  { valor: "papel", rotulo: "Papel" },
  { valor: "cinza", rotulo: "Cinza" },
  { valor: "contraste", rotulo: "Contraste" },
] as const;

export interface TextoNaTela {
  letra: (typeof LETRAS)[number]["valor"];
  espaco: (typeof ESPACOS)[number]["valor"];
  alinhamento: (typeof ALINHAMENTOS)[number]["valor"];
  largura: (typeof LARGURAS)[number]["valor"];
  fundo: (typeof FUNDOS)[number]["valor"];
  afastadas: boolean;
  linhaNoMeio: boolean;
}

export const TEXTO_PADRAO: TextoNaTela = { letra: "padrao", espaco: "normal", alinhamento: "esquerda", largura: "normal", fundo: "padrao", afastadas: false, linhaNoMeio: false };

export const larguraDoTexto = (t: TextoNaTela): number => LARGURAS.find((l) => l.valor === t.largura)!.px;

export const noPadrao = (t: TextoNaTela): boolean => (Object.keys(TEXTO_PADRAO) as (keyof TextoNaTela)[]).every((k) => t[k] === TEXTO_PADRAO[k]);

interface Armazem {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): Armazem | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function lerTextoGuardado(armazem: Armazem | null = armazemPadrao()): TextoNaTela {
  let g: Record<string, unknown> = {};
  try {
    const lido: unknown = JSON.parse(armazem?.getItem(CHAVE_DO_TEXTO_NA_TELA) ?? "null");
    if (lido && typeof lido === "object") g = lido as Record<string, unknown>;
  } catch {
    // O que está guardado não se lê: o padrão.
  }
  const um = <V extends string>(opcoes: readonly { valor: V }[], v: unknown, padrao: V): V => (opcoes.some((o) => o.valor === v) ? (v as V) : padrao);
  return {
    letra: um(LETRAS, g.letra, TEXTO_PADRAO.letra),
    espaco: um(ESPACOS, g.espaco, TEXTO_PADRAO.espaco),
    alinhamento: um(ALINHAMENTOS, g.alinhamento, TEXTO_PADRAO.alinhamento),
    largura: um(LARGURAS, g.largura, TEXTO_PADRAO.largura),
    fundo: um(FUNDOS, g.fundo, TEXTO_PADRAO.fundo),
    afastadas: g.afastadas === true,
    linhaNoMeio: g.linhaNoMeio === true,
  };
}

/** Os atributos do <html> para estas escolhas; o que está no padrão não tem atributo (null). */
export const atributosDoTexto = (t: TextoNaTela): Record<string, string | null> => ({
  "data-letra": t.letra === "padrao" ? null : t.letra,
  "data-espaco": t.espaco === "normal" ? null : t.espaco,
  "data-alinhar": t.alinhamento === "esquerda" ? null : t.alinhamento,
  "data-largura": t.largura === "normal" ? null : t.largura,
  "data-fundo": t.fundo === "padrao" ? null : t.fundo,
  "data-afastadas": t.afastadas ? "" : null,
  "data-linha-no-meio": t.linhaNoMeio ? "" : null,
});

function aplicar(t: TextoNaTela) {
  if (typeof document === "undefined") return;
  for (const [nome, valor] of Object.entries(atributosDoTexto(t))) {
    if (valor === null) document.documentElement.removeAttribute(nome);
    else document.documentElement.setAttribute(nome, valor);
  }
}

/** Traz os arquivos da letra antes de ela ser posta: as linhas não quebram de novo na frente da pessoa. */
export function carregarALetra(letra: TextoNaTela["letra"]): Promise<unknown> | null {
  const fontes = typeof document === "undefined" ? undefined : document.fonts;
  if (letra === "padrao" || !fontes?.load) return null;
  const { fonte } = LETRAS.find((l) => l.valor === letra)!;
  const faces = ["400", "500", "600", "700"].flatMap((peso) => ["normal", "italic"].map((estilo) => `${estilo} ${peso} 18px "${fonte}"`));
  return Promise.all(faces.map((f) => fontes.load(f, "aáçõ Łš").catch(() => null)));
}

let atual: TextoNaTela | null = null;
const ouvintes = new Set<() => void>();
/** Quem precisa medir antes de o texto mudar e acertar depois (o lugar do texto): devolve o que fazer depois. */
const emVolta = new Set<() => () => void>();

export const lerTextoNaTela = (): TextoNaTela => (atual ??= lerTextoGuardado());

/** O que a pessoa escolheu por último, mesmo que a letra ainda esteja chegando: é o que as Preferências mostram, para a seta
 * seguinte partir dali. */
export const lerTextoEscolhido = (): TextoNaTela => pedida ?? lerTextoNaTela();

export const ouvirTextoNaTela = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};

export const cercarAMudancaDoTexto = (f: () => () => void) => {
  emVolta.add(f);
  return () => void emVolta.delete(f);
};

function por(novo: TextoNaTela) {
  const depois = [...emVolta].map((f) => f());
  atual = novo;
  aplicar(novo);
  ouvintes.forEach((f) => f());
  depois.forEach((f) => f());
}

/** O pedido mais novo: a letra que ainda está chegando não passa por cima de uma escolha feita depois. */
let pedida: TextoNaTela | null = null;

export function mudarTextoNaTela(parte: Partial<TextoNaTela>): void {
  const novo = { ...(pedida ?? lerTextoNaTela()), ...parte };
  try {
    armazemPadrao()?.setItem(CHAVE_DO_TEXTO_NA_TELA, JSON.stringify(novo));
  } catch {
    // O computador recusou: vale até fechar o programa.
  }
  const chegando = parte.letra ? carregarALetra(parte.letra) : null;
  if (!chegando && !pedida) return por(novo);
  pedida = novo;
  ouvintes.forEach((f) => f());
  void (chegando ?? carregarALetra(novo.letra) ?? Promise.resolve()).then(() => {
    if (pedida !== novo) return;
    pedida = null;
    por(novo);
  });
}

/** Antes da primeira tela, como o tema: o texto já abre com as escolhas. */
export function aplicarTextoNaTelaInicial(): void {
  const t = lerTextoNaTela();
  aplicar(t);
  void carregarALetra(t.letra);
}

export const useTextoEscolhido = (): TextoNaTela => useSyncExternalStore(ouvirTextoNaTela, lerTextoEscolhido, lerTextoEscolhido);

/** Só para os testes: volta ao zero, relendo o que está guardado. */
export function zerarTextoNaTela(): void {
  atual = null;
  pedida = null;
  aplicar(lerTextoNaTela());
  ouvintes.forEach((f) => f());
}
