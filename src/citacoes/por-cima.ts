// As mudanças por cima de um estilo CSL (parte 4a-3, decisão 10 da V2).
//
// Um estilo importado de uma revista é um pequeno programa, escrito por
// outros, sem as marcas que os estilos do Apud têm (citacoes/estilos.ts). Mesmo
// assim, cinco mudanças funcionam em qualquer estilo, como a prova mostrou em
// quatro estilos reais (claude/prova-v2-motor-referencias.md): o Apud muda o
// arquivo do estilo por programa, ao carregar, e a pessoa não edita nada.
//   - o et al.: a partir de quantos autores e quantos nomes antes dele;
//   - os prenomes: por extenso ou só as iniciais;
//   - entre os dois últimos autores: "e", "&" ou nada;
//   - o sobrenome em maiúsculas (ou como escrito);
//   - as palavras: "Disponível em", "Acesso em", "In" e os meses abreviados.
//
// Escolha do Francisco (01/12/2026): as mudanças valem só na lista de
// referências; a citação no texto fica como o estilo da revista faz. O et al.
// é a exceção: tem uma regra para a citação e outra para a lista. Para mexer
// só na lista, o Apud faz uma cópia das "macros" (os pedaços do estilo que a
// citação e a lista chamam, como "author") que a lista usa, com o nome
// começando por "apud-lista-", e muda só a cópia. Desde a 5c, a ordem da
// lista (<sort>) usa as cópias também: a lista se ordena como escreve.
//
// Sem pedido ("como no estilo", o valor do Em branco), o estilo fica como
// veio, letra por letra: a lista sai como no Zotero.
//
// O nome curto da revista e as maiúsculas nos títulos ficam para a 5c
// (escolha do Francisco, 01/12/2026).

import type { PerfilResolvido } from "../perfis/tipos";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import { ehComoNoEstilo, lerEtAl, type EtAlPorCima } from "../modelos/valores";
import { aplicarForma, REGRA_DA_FORMA, type DadosDoEstilo, type FormaDaLista } from "./forma-da-lista";
import { formaDosDados } from "./preparar";

/** As mudanças que o modelo pede (undefined: como no estilo). */
export interface MudancasPorCima {
  etAlNaCitacao?: EtAlPorCima;
  etAlNaLista?: EtAlPorCima;
  prenomes?: "por extenso" | "iniciais";
  antesDoUltimo?: "e" | "&" | "nenhum";
  sobrenome?: "maiúsculas" | "como escrito";
  /** As palavras, pelo nome do termo do CSL ("available at", "accessed", "in"). */
  palavras?: Record<string, string>;
  /** Os meses abreviados, de janeiro a dezembro. */
  meses?: string[];
  /**
   * O nome da revista na lista (5c, decisão 30): "abreviado" pede a forma
   * curta (o dado vem do campo da referência; sem ele, sai o nome inteiro);
   * "por extenso" tira a forma curta de um estilo que a pede (o Vancouver).
   */
  nomeDaRevista?: "por extenso" | "abreviado";
  /** A forma das peças na lista (R27o-5, forma-da-lista.ts). */
  forma?: FormaDaLista;
}

/** Os dados que o Apud põe de um jeito próprio nos estilos dele (citacoes/preparar.ts). */
export function dadosDoEstilo(perfil: PerfilResolvido): DadosDoEstilo {
  const forma = formaDosDados(perfil);
  return { anoEscrito: forma !== "csl", subtituloAParte: forma === "abnt" };
}

/** As mudanças por cima pedidas pelo modelo (a lista única de regras, modelos/citacoes.ts). */
export function mudancasDoModelo(perfil: PerfilResolvido): MudancasPorCima {
  const r = new LeitorDeCitacoes(perfil);
  const pedido = (nome: string) => (ehComoNoEstilo(r.valor(nome)) ? undefined : r.texto(nome));
  const m: MudancasPorCima = {};
  const etAlCitacao = pedido("estilo, et al. na citação");
  if (etAlCitacao) m.etAlNaCitacao = lerEtAl(etAlCitacao);
  const etAlLista = pedido("estilo, et al. na lista");
  if (etAlLista) m.etAlNaLista = lerEtAl(etAlLista);
  const prenomes = pedido("estilo, prenomes");
  if (prenomes) m.prenomes = prenomes as MudancasPorCima["prenomes"];
  const antes = pedido("estilo, antes do último autor");
  if (antes) m.antesDoUltimo = antes as MudancasPorCima["antesDoUltimo"];
  // Nos estilos do Apud, quem escreve o sobrenome em maiúsculas é o Apud, nos dados
  // (citacoes/preparar.ts), por causa da entidade subordinada: BRASIL. Ministério da Saúde.
  const sobrenome = formaDosDados(perfil) === "csl" ? pedido("estilo, sobrenome") : undefined;
  if (sobrenome) m.sobrenome = sobrenome as MudancasPorCima["sobrenome"];
  const palavras: Record<string, string> = {};
  for (const [regra, termo] of PALAVRAS) {
    const t = pedido(regra);
    if (t) palavras[termo] = t;
  }
  if (Object.keys(palavras).length) m.palavras = palavras;
  const revista = pedido("estilo, nome da revista");
  if (revista) m.nomeDaRevista = revista as MudancasPorCima["nomeDaRevista"];
  const meses = r.valor("estilo, meses");
  if (meses.tipo === "meses") m.meses = meses.itens;
  const forma = Object.fromEntries(Object.entries(REGRA_DA_FORMA).flatMap(([opcao, regra]) => (pedido(regra) ? [[opcao, pedido(regra)]] : []))) as FormaDaLista;
  if (Object.keys(forma).length) m.forma = forma;
  return m;
}

/** As regras das palavras e o termo do CSL de cada uma. */
const PALAVRAS: ReadonlyArray<[regra: string, termo: string]> = [
  ["estilo, rótulo do endereço", "available at"],
  ["estilo, rótulo do acesso", "accessed"],
  ["estilo, in", "in"],
];

/** Não há nada a mudar. */
export const semMudancas = (m: MudancasPorCima) => Object.values(m).every((v) => v === undefined);

/**
 * As mudanças pedidas pelo modelo, aplicadas no estilo. Sem pedido, o estilo
 * volta como veio. O idioma é o dos termos do CSL do trabalho (3n-3a).
 */
export function aplicarMudancasDoModelo(csl: string, perfil: PerfilResolvido, idioma = "pt-BR"): string {
  const { forma, ...m } = mudancasDoModelo(perfil);
  const mudado = aplicarMudancasPorCima(csl, m, idioma);
  return forma ? formaGuardada(mudado, forma, idioma, dadosDoEstilo(perfil)) : mudado;
}

/** As últimas formas pedidas: abrir o estilo leva alguns milésimos, e a norma do trabalho se monta a cada tecla. */
const guardadas = new Map<string, string>();
function formaGuardada(csl: string, forma: FormaDaLista, idioma: string, dados: DadosDoEstilo): string {
  const chave = JSON.stringify([forma, idioma, dados, csl]);
  let pronto = guardadas.get(chave);
  if (pronto === undefined) guardadas.set(chave, (pronto = aplicarForma(csl, forma, idioma, dados)));
  while (guardadas.size > 8) guardadas.delete(guardadas.keys().next().value!);
  return pronto;
}

// ---------------------------------------------------------------------------
// As etiquetas do XML

interface Etiqueta {
  tipo: "abre" | "fecha" | "vazia";
  nome: string;
  inicio: number;
  fim: number;
  texto: string;
}

/** As etiquetas do XML, na ordem, sem as de dentro dos comentários. */
function etiquetasDe(xml: string): Etiqueta[] {
  const saida: Etiqueta[] = [];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([\w:-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  for (const m of xml.matchAll(re)) {
    if (m[2] === undefined) continue;
    const tipo = m[1] ? "fecha" : m[4] ? "vazia" : "abre";
    saida.push({ tipo, nome: m[2], inicio: m.index!, fim: m.index! + m[0].length, texto: m[0] });
  }
  return saida;
}

/** A etiqueta que fecha a que abre em `i` (ou a própria, se for vazia). */
function fechamento(etiquetas: Etiqueta[], i: number): number {
  if (etiquetas[i].tipo !== "abre") return i;
  let nivel = 0;
  for (let j = i; j < etiquetas.length; j++) {
    const e = etiquetas[j];
    if (e.nome !== etiquetas[i].nome) continue;
    if (e.tipo === "abre") nivel++;
    else if (e.tipo === "fecha" && --nivel === 0) return j;
  }
  throw new Error(`o estilo está estragado: a etiqueta <${etiquetas[i].nome}> não fecha`);
}

const atributo = (etiqueta: string, nome: string) => etiqueta.match(new RegExp(`\\s${nome}="([^"]*)"`))?.[1];

export function escaparXml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Troca, liga ou remove (null) atributos de uma etiqueta de abertura (ou vazia). */
function mudarAtributos(etiqueta: string, mudancas: Record<string, string | null>): string {
  const partes = etiqueta.match(/^<([\w:-]+)([\s\S]*?)(\/?)>$/);
  if (!partes) return etiqueta;
  const [, nome, corpo, fecha] = partes;
  const atributos: Array<[string, string]> = [...corpo.matchAll(/([\w:-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]]);
  for (const [a, valor] of Object.entries(mudancas)) {
    const i = atributos.findIndex(([n]) => n === a);
    if (valor === null) {
      if (i >= 0) atributos.splice(i, 1);
    } else if (i >= 0) atributos[i][1] = escaparXml(valor);
    else atributos.push([a, escaparXml(valor)]);
  }
  return `<${nome}${atributos.map(([n, v]) => ` ${n}="${v}"`).join("")}${fecha}>`;
}

/** Um trecho a trocar no texto: de `inicio` a `fim`, pelo `texto`. */
interface Troca {
  inicio: number;
  fim: number;
  texto: string;
}

function aplicarTrocas(xml: string, trocas: Troca[]): string {
  let saida = xml;
  for (const t of [...trocas].sort((a, b) => b.inicio - a.inicio || b.fim - a.fim)) saida = saida.slice(0, t.inicio) + t.texto + saida.slice(t.fim);
  return saida;
}

// ---------------------------------------------------------------------------
// A cópia das macros da lista

/** O começo do nome das cópias das macros que a lista usa. */
export const PREFIXO_DA_LISTA = "apud-lista-";

interface Macro {
  nome: string;
  inicio: number;
  fim: number;
  /** O texto de dentro (vazio numa macro vazia). */
  corpo: string;
}

function macrosDe(xml: string, etiquetas: Etiqueta[]): Map<string, Macro> {
  const macros = new Map<string, Macro>();
  etiquetas.forEach((e, i) => {
    if (e.nome !== "macro" || e.tipo === "fecha") return;
    const nome = atributo(e.texto, "name");
    if (!nome) return;
    const j = fechamento(etiquetas, i);
    macros.set(nome, { nome, inicio: e.inicio, fim: etiquetas[j].fim, corpo: e.tipo === "vazia" ? "" : xml.slice(e.fim, etiquetas[j].inicio) });
  });
  return macros;
}

const chamadas = (texto: string) => [...texto.matchAll(/\smacro="([^"]+)"/g)].map((m) => m[1]);

/** As macros que um trecho usa, também as que elas usam (sem repetir). */
function alcancadas(texto: string, macros: Map<string, Macro>): Set<string> {
  const vistas = new Set<string>();
  const fila = chamadas(texto);
  while (fila.length) {
    const nome = fila.shift()!;
    const macro = macros.get(nome);
    if (vistas.has(nome) || !macro) continue;
    vistas.add(nome);
    fila.push(...chamadas(macro.corpo));
  }
  return vistas;
}

/** Os trechos <layout> de um elemento (da citação ou da lista), de onde a forma começa; com `tambem`, outros (o <sort>). */
function layouts(etiquetas: Etiqueta[], dono: "citation" | "bibliography", tambem: readonly string[] = []): Array<{ inicio: number; fim: number }> {
  const i = etiquetas.findIndex((e) => e.nome === dono && e.tipo !== "fecha");
  if (i < 0) return [];
  const fim = fechamento(etiquetas, i);
  const saida: Array<{ inicio: number; fim: number }> = [];
  for (let j = i + 1; j < fim; j++) {
    if ((etiquetas[j].nome === "layout" || tambem.includes(etiquetas[j].nome)) && etiquetas[j].tipo !== "fecha") {
      const k = fechamento(etiquetas, j);
      saida.push({ inicio: etiquetas[j].inicio, fim: etiquetas[k].fim });
      j = k;
    }
  }
  return saida;
}

/**
 * A lista passa a chamar cópias das macros que ela usa ("apud-lista-author"),
 * para as mudanças da lista não mexerem na citação. As cópias entram logo
 * depois da última macro. Desde a 5c, a ordem da lista (<sort>) também usa as
 * cópias: a lista se ordena como ela escreve os nomes (SILVA, J. antes de
 * SILVA, J. P.), como acontecia com as marcas dos estilos do Apud.
 */
function separarAsMacrosDaLista(xml: string): string {
  const etiquetas = etiquetasDe(xml);
  const macros = macrosDe(xml, etiquetas);
  const daLista = layouts(etiquetas, "bibliography", ["sort"]);
  if (!daLista.length || !macros.size) return xml;
  const usadas = new Set<string>();
  for (const l of daLista) for (const n of alcancadas(xml.slice(l.inicio, l.fim), macros)) usadas.add(n);
  if (!usadas.size) return xml;
  const renomear = (texto: string) => texto.replace(/(\smacro=")([^"]+)(")/g, (todo, a: string, nome: string, b: string) => (usadas.has(nome) ? `${a}${PREFIXO_DA_LISTA}${nome}${b}` : todo));
  const copias = [...usadas].map((n) => `\n  <macro name="${PREFIXO_DA_LISTA}${escaparXml(n)}">${renomear(macros.get(n)!.corpo)}</macro>`).join("");
  const ultima = Math.max(...[...macros.values()].map((m) => m.fim));
  const trocas: Troca[] = daLista.map((l) => ({ inicio: l.inicio, fim: l.fim, texto: renomear(xml.slice(l.inicio, l.fim)) }));
  trocas.push({ inicio: ultima, fim: ultima, texto: copias });
  return aplicarTrocas(xml, trocas);
}

// ---------------------------------------------------------------------------
// As mudanças

/** Os atributos do et al. pedido ("todos os autores": um limite que não se alcança, como a APA faz). */
function atributosDoEtAl(e: EtAlPorCima): Record<string, string | null> {
  const [min, primeiros] = e === "todos" ? ["999", "999"] : [String(e.aPartirDe), String(e.primeiros)];
  return {
    "et-al-min": min,
    "et-al-use-first": primeiros,
    "et-al-subsequent-min": null,
    "et-al-subsequent-use-first": null,
    "et-al-use-last": null,
  };
}

/**
 * As opções dos nomes que o Apud muda e que podem estar na raiz (<style>):
 * descem para a citação e a lista antes da mudança.
 */
const OPCOES_QUE_DESCEM = ["and", "initialize", "initialize-with", "et-al-min", "et-al-use-first", "et-al-subsequent-min", "et-al-subsequent-use-first", "et-al-use-last"] as const;

/** Um et al. escrito num nome que quer dizer "nunca" (a APA e o Chicago usam 100 e 99 nas formas curtas). */
const etAlQueNuncaAparece = (etiqueta: string) => Number(atributo(etiqueta, "et-al-min") ?? "0") >= 50;

/** As mudanças dos nomes de um trecho (a lista e as cópias das macros dela, ou a citação). */
interface MudancasDosNomes {
  etAl?: EtAlPorCima;
  prenomes?: MudancasPorCima["prenomes"];
  antesDoUltimo?: MudancasPorCima["antesDoUltimo"];
  sobrenome?: MudancasPorCima["sobrenome"];
}

function atributosDoNome(etiqueta: string, m: MudancasDosNomes): Record<string, string | null> {
  const mudancas: Record<string, string | null> = {};
  if (m.etAl && atributo(etiqueta, "et-al-min") !== undefined && !etAlQueNuncaAparece(etiqueta)) Object.assign(mudancas, atributosDoEtAl(m.etAl));
  if (m.prenomes === "por extenso") mudancas.initialize = "false";
  if (m.prenomes === "iniciais") {
    mudancas.initialize = null;
    if (atributo(etiqueta, "initialize-with") === undefined) mudancas["initialize-with"] = ". ";
  }
  if (m.antesDoUltimo) mudancas.and = m.antesDoUltimo === "e" ? "text" : m.antesDoUltimo === "&" ? "symbol" : null;
  return mudancas;
}

const SOBRENOME_EM_MAIUSCULAS = `<name-part name="family" text-case="uppercase"/>`;

/**
 * Muda os nomes (<name>) dentro dos trechos: os atributos (et al., prenomes,
 * "e" ou "&") e o sobrenome (a peça <name-part name="family">). Um <names>
 * sem <name> (fora de um <substitute>, onde ele herda o de cima) ganha um,
 * quando o sobrenome vai em maiúsculas.
 */
function mudarNomes(xml: string, trechos: Array<{ inicio: number; fim: number }>, m: MudancasDosNomes): Troca[] {
  const etiquetas = etiquetasDe(xml);
  const dentro = (e: Etiqueta) => trechos.some((t) => e.inicio >= t.inicio && e.fim <= t.fim);
  const trocas: Troca[] = [];
  const pilha: string[] = [];
  for (let i = 0; i < etiquetas.length; i++) {
    const e = etiquetas[i];
    if (e.tipo === "fecha") {
      if (pilha[pilha.length - 1] === e.nome) pilha.pop();
      continue;
    }
    if (e.tipo === "abre") pilha.push(e.nome);
    if (!dentro(e)) continue;

    if (e.nome === "name") {
      const atributos = mudarAtributos(e.texto, atributosDoNome(e.texto, m));
      if (!m.sobrenome) {
        if (atributos !== e.texto) trocas.push({ inicio: e.inicio, fim: e.fim, texto: atributos });
        continue;
      }
      if (e.tipo === "vazia") {
        const peca = m.sobrenome === "maiúsculas" ? SOBRENOME_EM_MAIUSCULAS : "";
        trocas.push({ inicio: e.inicio, fim: e.fim, texto: peca ? `${atributos.replace(/\s*\/>$/, ">")}${peca}</name>` : atributos });
        continue;
      }
      trocas.push({ inicio: e.inicio, fim: e.fim, texto: atributos });
      // A peça do sobrenome, dentro do <name>.
      const j = fechamento(etiquetas, i);
      const familia = etiquetas.slice(i + 1, j).find((x) => x.nome === "name-part" && x.tipo !== "fecha" && atributo(x.texto, "name") === "family");
      if (familia) {
        const caixa = m.sobrenome === "maiúsculas" ? "uppercase" : null;
        trocas.push({ inicio: familia.inicio, fim: familia.fim, texto: mudarAtributos(familia.texto, { "text-case": caixa }) });
      } else if (m.sobrenome === "maiúsculas") trocas.push({ inicio: e.fim, fim: e.fim, texto: SOBRENOME_EM_MAIUSCULAS });
      continue;
    }

    if (e.nome === "names" && m.sobrenome === "maiúsculas") {
      // Dentro de um <substitute>, o <names> sem <name> herda o <name> do <names> de cima.
      const ancestrais = e.tipo === "abre" ? pilha.slice(0, -1) : pilha;
      if (ancestrais.includes("substitute")) continue;
      if (e.tipo === "vazia") {
        trocas.push({ inicio: e.inicio, fim: e.fim, texto: `${e.texto.replace(/\s*\/>$/, ">")}<name>${SOBRENOME_EM_MAIUSCULAS}</name></names>` });
        continue;
      }
      // Um <name> direto deste <names> (e não de um <names> dentro do <substitute> dele).
      const j = fechamento(etiquetas, i);
      let nivel = 0;
      let temNome = false;
      for (let k = i + 1; k < j; k++) {
        const x = etiquetas[k];
        if (x.nome === "substitute" && x.tipo === "abre") nivel++;
        if (x.nome === "substitute" && x.tipo === "fecha") nivel--;
        if (nivel === 0 && x.nome === "name" && x.tipo !== "fecha") temNome = true;
      }
      if (!temNome) trocas.push({ inicio: e.fim, fim: e.fim, texto: `<name>${SOBRENOME_EM_MAIUSCULAS}</name>` });
    }
  }
  return trocas;
}

/** O nome da revista (container-title) na lista: a forma curta ou o nome inteiro, só nos trechos da lista. */
function mudarRevista(xml: string, nome: NonNullable<MudancasPorCima["nomeDaRevista"]>): string {
  const etiquetas = etiquetasDe(xml);
  const macros = macrosDe(xml, etiquetas);
  const trechos = [...layouts(etiquetas, "bibliography"), ...[...macros.values()].filter((x) => x.nome.startsWith(PREFIXO_DA_LISTA))];
  const trocas: Troca[] = [];
  for (const e of etiquetas) {
    if (e.nome !== "text" || e.tipo === "fecha" || atributo(e.texto, "variable") !== "container-title") continue;
    if (!trechos.some((t) => e.inicio >= t.inicio && e.fim <= t.fim)) continue;
    trocas.push({ inicio: e.inicio, fim: e.fim, texto: mudarAtributos(e.texto, { form: nome === "abreviado" ? "short" : null }) });
  }
  return aplicarTrocas(xml, trocas);
}

/**
 * As palavras pedidas, acertadas ao jeito do estilo (5c; medido nos 2.866
 * estilos independentes do catálogo do Zotero):
 *   - o estilo que já põe os dois-pontos depois do termo (suffix=": ", 138
 *     estilos): a palavra pedida perde os dela ("Disponível em:" vira
 *     "Disponível em"), para não sair "Disponível em::";
 *   - o estilo que escreve o acesso em dois termos, "acesso" e "em" (6
 *     estilos, 4 deles em pt-BR, como o da UFRGS): o segundo termo sai, e fica
 *     um espaço no lugar dele, para não sair "Acesso em em".
 * O estilo que escreve a palavra direto, sem termo (199 estilos, nenhum em
 * pt-BR), continua sem a troca: o caso raro se resolve escrevendo à mão (5d).
 */
function palavrasNoEstilo(xml: string, palavras: Record<string, string>): { xml: string; palavras: Record<string, string> } {
  const acertadas: Record<string, string> = {};
  for (const [termo, texto] of Object.entries(palavras)) {
    const doisPontos = new RegExp(`<text\\b[^>]*\\bterm="${termo}"[^>]*\\bsuffix=":`).test(xml);
    acertadas[termo] = doisPontos ? texto.replace(/\s*:\s*$/, "") : texto;
  }
  let saida = xml;
  if (palavras.accessed !== undefined) saida = saida.replace(/(<text\b[^>]*\bterm="accessed"[^>]*\/>\s*)<text\b[^>]*\bterm="at"[^>]*\/>/g, '$1<text value=" "/>');
  return { xml: saida, palavras: acertadas };
}

/**
 * As palavras: um bloco de termos do idioma do trabalho dentro do estilo (o
 * pt-BR; 3n-3a: o en-US num trabalho em inglês), que vale mais que o arquivo
 * de termos.
 */
function mudarPalavras(xml: string, palavras: Record<string, string>, meses: string[] | undefined, idioma: string): string {
  const termos: Array<[nome: string, forma: string | undefined, texto: string]> = Object.entries(palavras).map(([n, t]) => [n, undefined, t]);
  meses?.forEach((t, i) => termos.push([`month-${String(i + 1).padStart(2, "0")}`, "short", t]));
  if (!termos.length) return xml;
  const escrever = ([nome, forma, texto]: (typeof termos)[number]) => `<term name="${escaparXml(nome)}"${forma ? ` form="${forma}"` : ""}>${escaparXml(texto)}</term>`;

  const etiquetas = etiquetasDe(xml);
  const i = etiquetas.findIndex((e) => e.nome === "locale" && e.tipo === "abre" && atributo(e.texto, "xml:lang") === idioma);
  if (i < 0) {
    // Sem um bloco do idioma: um novo, logo depois do <info>.
    const info = etiquetas.find((e) => e.nome === "info" && e.tipo === "fecha");
    const onde = info ? info.fim : (etiquetas.find((e) => e.nome === "style" && e.tipo === "abre")?.fim ?? 0);
    const bloco = `\n  <locale xml:lang="${idioma}">\n    <terms>\n${termos.map((t) => `      ${escrever(t)}`).join("\n")}\n    </terms>\n  </locale>`;
    return xml.slice(0, onde) + bloco + xml.slice(onde);
  }
  // O estilo já tem um bloco do idioma: os termos dele com o mesmo nome e a mesma forma saem, e os nossos entram.
  const fim = fechamento(etiquetas, i);
  const trocas: Troca[] = [];
  let termosDoBloco: Etiqueta | undefined;
  for (let j = i + 1; j < fim; j++) {
    const e = etiquetas[j];
    if (e.nome === "terms" && e.tipo === "abre") termosDoBloco = e;
    if (e.nome !== "term" || e.tipo === "fecha") continue;
    const k = fechamento(etiquetas, j);
    const nome = atributo(e.texto, "name");
    const forma = atributo(e.texto, "form") ?? "long";
    if (termos.some(([n, f]) => n === nome && (f ?? "long") === forma)) trocas.push({ inicio: e.inicio, fim: etiquetas[k].fim, texto: "" });
    j = k;
  }
  const novos = termos.map((t) => `\n      ${escrever(t)}`).join("");
  if (termosDoBloco) trocas.push({ inicio: termosDoBloco.fim, fim: termosDoBloco.fim, texto: novos });
  else trocas.push({ inicio: etiquetas[i].fim, fim: etiquetas[i].fim, texto: `\n    <terms>${novos}\n    </terms>` });
  return aplicarTrocas(xml, trocas);
}

/**
 * O estilo com as mudanças por cima pedidas. Sem nenhuma, o estilo volta como
 * veio, letra por letra.
 */
export function aplicarMudancasPorCima(csl: string, m: MudancasPorCima, idioma = "pt-BR"): string {
  if (semMudancas(m)) return csl;
  const naLista: MudancasDosNomes = { etAl: m.etAlNaLista, prenomes: m.prenomes, antesDoUltimo: m.antesDoUltimo, sobrenome: m.sobrenome };
  const mudaNomes = Object.values(naLista).some((v) => v !== undefined) || m.etAlNaCitacao !== undefined;
  let xml = mudaNomes || m.nomeDaRevista ? separarAsMacrosDaLista(csl) : csl;
  if (m.nomeDaRevista) xml = mudarRevista(xml, m.nomeDaRevista);

  if (mudaNomes) {
    const etiquetas = etiquetasDe(xml);
    const macros = macrosDe(xml, etiquetas);
    const trocas: Troca[] = [];
    const raiz = etiquetas.find((e) => e.nome === "style" && e.tipo === "abre");
    const citacao = etiquetas.find((e) => e.nome === "citation" && e.tipo !== "fecha");
    const lista = etiquetas.find((e) => e.nome === "bibliography" && e.tipo !== "fecha");

    // A lista: o <layout> dela e as cópias das macros que ela usa.
    const trechosDaLista = [...layouts(etiquetas, "bibliography"), ...[...macros.values()].filter((x) => x.nome.startsWith(PREFIXO_DA_LISTA))];
    trocas.push(...mudarNomes(xml, trechosDaLista, naLista));
    // A citação: o <layout> dela e as macros que ele usa (as de antes; a lista usa as cópias).
    if (m.etAlNaCitacao) {
      const daCitacao = layouts(etiquetas, "citation");
      const usadas = new Set(daCitacao.flatMap((l) => [...alcancadas(xml.slice(l.inicio, l.fim), macros)]));
      trocas.push(...mudarNomes(xml, [...daCitacao, ...[...macros.values()].filter((x) => usadas.has(x.nome))], { etAl: m.etAlNaCitacao }));
    }

    // As opções dos nomes que a citação e a lista herdam. As da raiz (<style>) descem para a
    // <citation> e a <bibliography> (o mesmo, pelo CSL): o citeproc-js não deixa a lista
    // desfazer um "initialize" da raiz, e não há "and" vazio para desfazer o "and" da raiz.
    const naRaiz: Record<string, string | null> = {};
    const naCitacao: Record<string, string | null> = {};
    const naListaToda: Record<string, string | null> = {};
    for (const a of OPCOES_QUE_DESCEM) {
      const daRaiz = atributo(raiz?.texto ?? "", a);
      if (daRaiz === undefined) continue;
      naRaiz[a] = null;
      if (citacao && atributo(citacao.texto, a) === undefined) naCitacao[a] = daRaiz;
      if (lista && atributo(lista.texto, a) === undefined) naListaToda[a] = daRaiz;
    }
    if (m.etAlNaCitacao) Object.assign(naCitacao, atributosDoEtAl(m.etAlNaCitacao));
    if (m.etAlNaLista) Object.assign(naListaToda, atributosDoEtAl(m.etAlNaLista));
    if (m.prenomes === "por extenso") naListaToda.initialize = "false";
    if (m.prenomes === "iniciais") {
      naListaToda.initialize = null;
      if (lista && atributo(lista.texto, "initialize-with") === undefined) naListaToda["initialize-with"] = atributo(raiz?.texto ?? "", "initialize-with") ?? ". ";
    }
    if (m.antesDoUltimo) naListaToda.and = m.antesDoUltimo === "e" ? "text" : m.antesDoUltimo === "&" ? "symbol" : null;
    if (raiz && Object.keys(naRaiz).length) trocas.push({ inicio: raiz.inicio, fim: raiz.fim, texto: mudarAtributos(raiz.texto, naRaiz) });
    if (citacao && Object.keys(naCitacao).length) trocas.push({ inicio: citacao.inicio, fim: citacao.fim, texto: mudarAtributos(citacao.texto, naCitacao) });
    if (lista && Object.keys(naListaToda).length) trocas.push({ inicio: lista.inicio, fim: lista.fim, texto: mudarAtributos(lista.texto, naListaToda) });
    xml = aplicarTrocas(xml, trocas);
  }

  const noEstilo = palavrasNoEstilo(xml, m.palavras ?? {});
  return mudarPalavras(noEstilo.xml, noEstilo.palavras, m.meses, idioma);
}
