// Citar mais leve (parte 3i): as contas do que se faz com uma citação SEM abrir
// a janela completa. Funções puras, sem tela e sem editor, para testar sem
// navegador. Quatro usos:
//
//   1. a janelinha embaixo da citação: trocar a página, trocar a obra, tirar
//      uma obra, acrescentar outra;
//   2. o ";" do "@": acrescentar a obra que a pessoa escolheu à citação que
//      acabou de inserir;
//   3. o localizador digitado: depois da citação, ", 15" vira a página dela;
//   4. o que a janelinha mostra (as mesmas linhas em qualquer norma).
//
// Nada de norma fica aqui. Quem escreve "(Silva, 2019, p. 15)" na ABNT ou na
// APA continua sendo o motor de citações. E nada aqui supõe "autor e data": a
// citação pode virar um número ou uma nota nos sistemas que vêm depois.
//
// O que cada função devolve passa pela mesma conferência do arquivo
// (conferirCitacao), como o que a janela completa monta (janela.ts).

import { conferirCitacao } from "../arquivos/formato";
import { obrasDaCitacao, type Citacao, type FormaDoAutorNoTexto, type Localizador, type ObraCitada, type Referencia } from "../documento/modelo";
import { temNomeConhecido } from "./nome-completo";
import { localizadorDoTexto } from "./rapida";

export type Resultado = { ok: true; citacao: Citacao } | { ok: false; mensagem: string };

// ---------------------------------------------------------------------------
// O localizador como texto: "15", "4-5", "1:56", "cap. 3"

/** O localizador como a pessoa o escreveria no campo da janelinha ("" quando não há). */
export function textoDoLocalizador(l?: Localizador): string {
  if (!l) return "";
  if (l.tipo === "pagina") return l.valor;
  // O tempo do vídeo ou áudio é um localizador sem tipo.
  return l.rotulo.trim() ? `${l.rotulo} ${l.valor}` : l.valor;
}

export type LeituraDoLocalizador = { ok: true; localizador?: Localizador } | { ok: false; mensagem: string };

/** Lê o campo: vazio tira o localizador; o resto precisa ser uma página, um tempo ou "tipo número". */
export function lerLocalizador(texto: string): LeituraDoLocalizador {
  const t = texto.trim();
  if (!t) return { ok: true };
  const l = localizadorDoTexto(t);
  if (!l) return { ok: false, mensagem: `Não entendi “${t}”. Escreva a página (15 ou 4-5), o tempo (1:56) ou o tipo e o número (cap. 3).` };
  return { ok: true, localizador: l };
}

// ---------------------------------------------------------------------------
// Mexer nas obras de uma citação

/** A citação com outras obras no lugar das que tinha. Só vale para as que têm obra (não para a fala sem referência). */
function comAsObras(c: Citacao, obras: ObraCitada[]): Citacao {
  switch (c.tipo) {
    case "parenteses":
      return { ...c, obras };
    case "narrativa":
    case "apud":
      return { ...c, obra: obras[0] };
    case "sem-referencia":
      return c;
  }
}

const conferida = (c: Citacao): Resultado => {
  const ok = conferirCitacao(c);
  return ok ? { ok: true, citacao: ok } : { ok: false, mensagem: "Não consegui montar esta citação. Confira os campos." };
};

const JA_ESTA = "Esta obra já está na citação. Para duas páginas da mesma obra, escreva as duas na página (4, 9).";

/**
 * Troca o localizador da obra número `indice`. Se o texto é o mesmo que o campo
 * mostrava, a citação volta idêntica (confirmar sem mexer não muda nada, mesmo
 * quando o localizador tem uma forma que o campo escreve diferente).
 */
export function trocarLocalizador(c: Citacao, indice: number, texto: string): Resultado {
  const obras = obrasDaCitacao(c);
  const obra = obras[indice];
  if (!obra) return { ok: false, mensagem: "Esta citação não tem obra para pôr a página." };
  if (texto.trim() === textoDoLocalizador(obra.localizador)) return { ok: true, citacao: c };
  const lido = lerLocalizador(texto);
  if (!lido.ok) return lido;
  const { localizador: _antigo, ...resto } = obra;
  const nova: ObraCitada = lido.localizador ? { ...resto, localizador: lido.localizador } : resto;
  return conferida(comAsObras(c, obras.map((o, i) => (i === indice ? nova : o))));
}

export type ResultadoDasPaginas = { ok: true; citacao: Citacao } | { ok: false; mensagem: string; indice: number };

/**
 * Põe na citação o que está nos campos de página da janelinha (um texto por
 * obra). Quem não mudou volta idêntico. Para no primeiro campo que não se
 * entende, dizendo qual é.
 */
export function aplicarPaginas(c: Citacao, paginas: string[]): ResultadoDasPaginas {
  let atual = c;
  const n = obrasDaCitacao(c).length;
  for (let i = 0; i < n; i++) {
    const r = trocarLocalizador(atual, i, paginas[i] ?? "");
    if (!r.ok) return { ok: false, mensagem: r.mensagem, indice: i };
    atual = r.citacao;
  }
  return { ok: true, citacao: atual };
}

/** Troca a obra número `indice` por outra da lista; a página e as marcas (grifo, tradução) continuam. */
export function trocarObra(c: Citacao, indice: number, referencia: string): Resultado {
  const obras = obrasDaCitacao(c);
  if (!obras[indice]) return { ok: false, mensagem: "Esta citação não tem obra para trocar." };
  if (obras.some((o, i) => i !== indice && o.referencia === referencia)) return { ok: false, mensagem: JA_ESTA };
  return conferida(comAsObras(c, obras.map((o, i) => (i === indice ? { ...o, referencia } : o))));
}

/**
 * Só a citação entre parênteses e a com o autor no texto aceitam outra obra
 * sem a janela. Citação de citação (apud) e fala sem referência têm uma forma
 * própria: ficam na janela completa.
 */
export function podeAcrescentarObra(c: Citacao): boolean {
  return c.tipo === "parenteses" || c.tipo === "narrativa";
}

/**
 * Acrescenta uma obra no fim da citação. A citação com o autor no texto passa
 * a ser entre parênteses (autor no texto só vale com uma obra, como na janela
 * completa). A marca de citação direta continua.
 */
export function acrescentarObra(c: Citacao, referencia: string, localizador?: Localizador, depois?: string): Resultado {
  if (!podeAcrescentarObra(c)) return { ok: false, mensagem: "Para acrescentar outra obra a esta citação, use “Mais opções…”." };
  const obras = obrasDaCitacao(c);
  if (obras.some((o) => o.referencia === referencia)) return { ok: false, mensagem: JA_ESTA };
  const nova: ObraCitada = { referencia, ...(localizador ? { localizador } : {}), ...(depois?.trim() ? { depois: depois.trim() } : {}) };
  const direta = c.tipo !== "sem-referencia" && c.direta ? { direta: true as const } : {};
  const aMao = c.tipo !== "sem-referencia" && c.aMao ? { aMao: c.aMao } : {};
  return conferida({ tipo: "parenteses", ...direta, obras: [...obras, nova], ...aMao });
}

/** O texto livre de uma obra (5d-2): o que vem antes e o que vem depois dela dentro da citação. */
export interface TextoLivre {
  antes: string;
  depois: string;
}

/** O texto livre de cada obra da citação, como a janelinha o mostra. */
export function textosLivresDa(c: Citacao): TextoLivre[] {
  return obrasDaCitacao(c).map((o) => ({ antes: o.antes ?? "", depois: o.depois ?? "" }));
}

/**
 * Põe na citação o texto livre escrito nas caixas da janelinha (um par por
 * obra, "cf." e "grifos no original"). Um texto vazio tira o que havia; quem não
 * mudou volta idêntico. As outras partes da citação (o que se escreveu à mão, a
 * página, o grifo) continuam.
 */
export function aplicarTextosLivres(c: Citacao, textos: TextoLivre[]): Citacao {
  const obras = obrasDaCitacao(c);
  if (!obras.length) return c;
  const novas = obras.map((o, i) => {
    const antes = (textos[i]?.antes ?? o.antes ?? "").trim();
    const depois = (textos[i]?.depois ?? o.depois ?? "").trim();
    if (antes === (o.antes ?? "") && depois === (o.depois ?? "")) return o;
    const { antes: _a, depois: _d, ...resto } = o;
    return { ...resto, ...(antes ? { antes } : {}), ...(depois ? { depois } : {}) };
  });
  if (novas.every((o, i) => o === obras[i])) return c;
  const r = conferida(comAsObras(c, novas));
  return r.ok ? r.citacao : c;
}

/** Tira a obra número `indice` (a citação entre parênteses precisa ficar com pelo menos uma). */
export function tirarObra(c: Citacao, indice: number): Resultado {
  if (c.tipo !== "parenteses" || c.obras.length < 2 || !c.obras[indice]) return { ok: false, mensagem: "A citação precisa de pelo menos uma obra." };
  return conferida({ ...c, obras: c.obras.filter((_, i) => i !== indice) });
}

// ---------------------------------------------------------------------------
// O localizador digitado depois da citação

/**
 * O que a pessoa escreveu depois da citação (a vírgula e o que vem depois)
 * é um localizador? ", 15" sim; ", que afirma" e ", e" não. Devolve o
 * localizador, ou null quando é só pontuação e texto.
 */
export function localizadorDepoisDaVirgula(escrito: string): Localizador | null {
  const m = escrito.match(/^,[ \t]*(\S.*)$/s);
  return m ? localizadorDoTexto(m[1]) : null;
}

/**
 * Põe o localizador digitado na citação, quando cabe: uma obra só e ainda sem
 * localizador. Com várias obras não dá para saber de qual é; com a fala sem
 * referência não há onde pôr. Nesses casos devolve null e o texto fica como
 * foi escrito.
 */
export function comLocalizadorDigitado(c: Citacao, l: Localizador): Citacao | null {
  if (c.tipo === "sem-referencia") return null;
  const obras = obrasDaCitacao(c);
  if (obras.length !== 1 || obras[0].localizador) return null;
  const r = conferida(comAsObras(c, [{ ...obras[0], localizador: l }]));
  return r.ok ? r.citacao : null;
}

/** Os tipos de localizador que se escrevem antes do número, por extenso e abreviados ("p.", "art.", "capítulo"). */
const TIPOS_DE_LOCALIZADOR = [
  ...["p", "pp", "pág", "pag", "págs", "pags", "página", "pagina", "páginas", "paginas", "f", "fl", "fls", "folha", "folhas"],
  ...["art", "arts", "artigo", "artigos", "inc", "inciso", "incisos", "al", "alínea", "alinea", "par", "parágrafo", "paragrafo", "cl", "cláusula", "clausula"],
  ...["cap", "caps", "capítulo", "capitulo", "capítulos", "capitulos", "sec", "seç", "seção", "secao", "item", "itens", "n", "núm", "num", "número", "numero"],
  ...["v", "vol", "vols", "volume", "t", "tomo", "l", "ln", "linha", "linhas", "loc", "local", "posição", "posicao", "slide", "slides", "nota", "min", "minuto"],
  ...["fig", "figura", "tab", "tabela", "quadro", "gráfico", "grafico", "ver", "verso", "versos", "vers", "versículo", "versiculo", "estrofe", "canto", "ato", "cena"],
];

/**
 * O que foi escrito depois da citação ainda pode virar um localizador? ", ", ", 1", ", p", ", art. " e ", 3:2" sim;
 * ", que", ", 15 " e ", 15c" não. É o que mantém a citação aberta (R14g).
 */
export function podeVirarLocalizador(escrito: string): boolean {
  const m = escrito.match(/^,\s?(.*)$/su);
  if (!m) return false;
  const t = m[1];
  if (!t || /^\d+(?:[-–]\d*)?$/.test(t) || /^\d{1,2}(?::\d{0,2}){1,2}(?:[-–](?:\d{1,2}(?::\d{0,2}){0,2})?)?$/.test(t)) return true;
  const comTipo = t.match(/^(§|\p{L}+)(\.?)(\s?)(.*)$/su);
  if (!comTipo) return false;
  const [, tipo, ponto, espaco, numero] = comTipo;
  const escritoAssim = tipo.toLocaleLowerCase("pt-BR");
  if (tipo !== "§") {
    // Só o começo do tipo ("ca", de "cap."): a pessoa ainda está escrevendo a palavra.
    if (!ponto && !espaco && !numero) return TIPOS_DE_LOCALIZADOR.some((n) => n.startsWith(escritoAssim));
    if (!TIPOS_DE_LOCALIZADOR.includes(escritoAssim)) return false;
  }
  return !numero || /^\d[\p{L}\d\-–/º°ª§]*$/u.test(numero);
}

/** O localizador escrito depois da citação e quanto do que foi escrito é dele (o resto é a pontuação que o fechou). */
export interface LocalizadorEscrito {
  localizador: Localizador;
  tamanho: number;
}

/** O que depois de um localizador mostra que ele acabou: um espaço ou uma pontuação, nunca outra letra. */
const FIM_DO_LOCALIZADOR = /^[\s.,;:)\]?!…"'”’»]/u;

/** O localizador no começo do que foi escrito depois da citação: ", 15" em ", 15.", nada em ", 15casos" nem em ", que". */
export function localizadorNoComeco(escrito: string): LocalizadorEscrito | null {
  for (let n = escrito.length; n > 1; n--) {
    const parte = escrito.slice(0, n);
    const resto = escrito.slice(n);
    if ((resto && !FIM_DO_LOCALIZADOR.test(resto)) || !/[\p{L}\d§º°ª]$/u.test(parte) || !podeVirarLocalizador(parte)) continue;
    const localizador = localizadorDepoisDaVirgula(parte);
    if (localizador) return { localizador, tamanho: n };
  }
  return null;
}

/** A última obra da citação aceita uma página? (Ela existe e ainda não tem.) */
export function ultimaObraSemLocalizador(c: Citacao): boolean {
  const ultima = c.tipo === "sem-referencia" ? undefined : obrasDaCitacao(c).at(-1);
  return !!ultima && !ultima.localizador;
}

/** Põe o localizador na última obra da citação, a que acabou de entrar (R14g). Null se ela já tem um. */
export function comLocalizadorNaUltima(c: Citacao, l: Localizador): Citacao | null {
  if (!ultimaObraSemLocalizador(c)) return null;
  const obras = obrasDaCitacao(c);
  const r = conferida(comAsObras(c, obras.map((o, i) => (i === obras.length - 1 ? { ...o, localizador: l } : o))));
  return r.ok ? r.citacao : null;
}

// ---------------------------------------------------------------------------
// O que a janelinha mostra

/** Uma linha da janelinha: uma obra da citação e a página dela. */
export interface LinhaDaJanelinha {
  indice: number;
  referencia: string;
  /** O que o campo da página mostra ao abrir. */
  pagina: string;
  /** O texto livre antes e depois da obra (5d-2). */
  antes: string;
  depois: string;
}

/** As ações da janelinha, na ordem em que aparecem. A tela só escreve o nome de cada uma. */
export type AcaoDaJanelinha = "outra-obra" | "mais-opcoes" | "escrever-a-mao" | "voltar-ao-automatico" | "remover";

export interface DescricaoDaJanelinha {
  linhas: LinhaDaJanelinha[];
  acoes: AcaoDaJanelinha[];
}

/**
 * O que a janelinha mostra para uma citação. É a mesma em qualquer norma: a
 * norma só muda o texto que o motor escreve na pré-visualização, não os campos.
 *
 * "Escrever à mão" (parte 5d-2, decisão 6): no menu ⋯ da janelinha, entre
 * "Mais opções…" e "Remover citação"; abre a janela completa na seção dele. Com
 * o texto já escrito à mão, o menu oferece "Voltar ao automático". Na janela
 * completa, é a última das seções (seções.ts).
 */
export function descreverJanelinha(c: Citacao): DescricaoDaJanelinha {
  const linhas = obrasDaCitacao(c).map((o, indice) => ({
    indice,
    referencia: o.referencia,
    pagina: textoDoLocalizador(o.localizador),
    antes: o.antes ?? "",
    depois: o.depois ?? "",
  }));
  const acoes: AcaoDaJanelinha[] = [];
  if (podeAcrescentarObra(c)) acoes.push("outra-obra");
  acoes.push("mais-opcoes");
  if (c.tipo !== "sem-referencia") acoes.push(c.aMao ? "voltar-ao-automatico" : "escrever-a-mao");
  acoes.push("remover");
  return { linhas, acoes };
}

// ---------------------------------------------------------------------------
// A forma do autor (5c-2): a linha "Como entra no texto" da janelinha e da
// janela de citar. Uma citação de uma obra só pode estar entre parênteses ou
// com o autor no texto, e com o autor no texto guarda a forma do nome
// (`Citacao.autor`, 5c-1): o sobrenome (sem o campo), o nome completo ou só o
// ano. As formas ficam numa linha só, como o "Suprimir autor" do Zotero
// (escolha do Francisco, 02/12/2026: a caixa "Autor no texto" virou parte dela).

//
// Desde a 5g-2, a obra em que alguma pessoa tem o nome pelo qual é conhecida
// (diferente do nome do cadastro) tem cinco: o nome conhecido e o nome do
// cadastro são dois botões (escolha do Francisco, 06/12/2026). Nas outras, os
// dois dão o mesmo texto, e fica o "nome completo".

export type FormaNoTexto = "parenteses" | "sobrenome" | FormaDoAutorNoTexto;

/** As formas, na ordem da linha: (Pavan, 2025) · Pavan (2025) · Juliana Pavan (2025) · Juliana Martins Pavan (2025) · (2025). */
export const FORMAS_NO_TEXTO: readonly FormaNoTexto[] = ["parenteses", "sobrenome", "nome completo", "nome do cadastro", "só o ano"];

/** As formas da linha para a obra: as cinco quando ela tem nome conhecido; senão, as quatro, sem o "nome do cadastro". */
export function formasNoTexto(obra: Referencia | undefined): readonly FormaNoTexto[] {
  return temNomeConhecido(obra) ? FORMAS_NO_TEXTO : FORMAS_NO_TEXTO.filter((f) => f !== "nome do cadastro");
}

/**
 * O botão aceso para a forma da citação: numa obra sem nome conhecido, o
 * "nome do cadastro" (de quando ela tinha) é o mesmo texto do "nome completo".
 */
export function formaNaLinha(forma: FormaNoTexto, obra: Referencia | undefined): FormaNoTexto {
  return forma === "nome do cadastro" && !temNomeConhecido(obra) ? "nome completo" : forma;
}

/**
 * A forma de uma citação, se ela pode trocar de forma: só a de uma obra, entre
 * parênteses ou com o autor no texto. Com várias obras, a citação de citação e
 * a fala sem referência não têm a linha (null).
 */
export function formaNoTexto(c: Citacao): FormaNoTexto | null {
  if (c.tipo === "parenteses") return c.obras.length === 1 ? "parenteses" : null;
  if (c.tipo === "narrativa") return c.autor ?? "sobrenome";
  return null;
}

/** A mesma citação na forma pedida (a obra, a página e a citação direta ficam). Sem a linha, volta como está. */
export function comFormaNoTexto(c: Citacao, forma: FormaNoTexto): Citacao {
  if (formaNoTexto(c) === null || formaNoTexto(c) === forma) return c;
  const obra = obrasDaCitacao(c)[0];
  const direta = c.tipo !== "sem-referencia" && c.direta ? { direta: true } : {};
  // O texto escrito à mão (5d) continua: só a pessoa o tira ("voltar ao automático").
  const aMao = c.tipo !== "sem-referencia" && c.aMao ? { aMao: c.aMao } : {};
  const nova: Citacao =
    forma === "parenteses"
      ? { tipo: "parenteses", ...direta, obras: [obra], ...aMao }
      : { tipo: "narrativa", ...direta, obra, ...(forma === "sobrenome" ? {} : { autor: forma }), ...aMao };
  return conferirCitacao(nova) ?? c;
}

/**
 * A citação como exemplo de cada forma, com o nome da própria obra e sem a
 * página: "Pavan (2025)", e não "Pavan (2025, p. 4)". A linha mostra só o
 * jeito do nome; a página aparece na prévia "Na norma", embaixo.
 */
export function exemploDaForma(c: Citacao, forma: FormaNoTexto): Citacao {
  const obra = obrasDaCitacao(c)[0];
  if (!obra || formaNoTexto(c) === null) return c;
  return comFormaNoTexto({ tipo: "parenteses", obras: [{ referencia: obra.referencia }] }, forma);
}
