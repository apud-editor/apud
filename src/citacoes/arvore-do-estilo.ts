// O estilo CSL como uma árvore, e a parte dele que monta a lista de referências aberta por tipo de obra (R27o-5).
//
// As mudanças de por-cima.ts trocam um atributo ou uma palavra, e para isso basta achar a etiqueta no texto. As da forma da
// lista (forma-da-lista.ts) tiram uma peça de um lugar e põem em outro, só num tipo de obra: o ano do artigo, o volume, a
// cidade. Num estilo, essas peças estão espalhadas em "macros" (pedaços com nome) cheias de "se for artigo…, se for livro…".
// Por isso o Apud abre a lista uma vez para cada tipo, com as macros no lugar em que são chamadas e as perguntas sobre o tipo
// já respondidas. O que fica é só o que aquele tipo mostra, na ordem em que mostra.
//
// Na volta, os tipos que não mudaram continuam no estilo como veio, e os que ficaram iguais entre si se escrevem uma vez só.

/** Um elemento do estilo. Num `<text macro="…">` aberto, os filhos são o que a macro escreve. */
export interface No {
  nome: string;
  at: Record<string, string>;
  filhos: No[];
  /** O texto de dentro (só os termos e a ficha do estilo têm). */
  texto?: string;
  /** Um `<text>` que chama uma macro, já aberto: os filhos são o corpo dela. */
  macro?: true;
}

const desescapar = (t: string) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");
const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const no = (nome: string, at: Record<string, string> = {}, filhos: No[] = []): No => ({ nome, at, filhos });

/** O texto XML em árvore: os elementos de cima, sem os comentários. */
export function lerArvore(xml: string): No[] {
  const raiz = no("raiz");
  const pilha = [raiz];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([\w:-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g;
  for (const m of xml.matchAll(re)) {
    const dentro = pilha[pilha.length - 1];
    if (m[5] !== undefined) {
      if (m[5].trim()) dentro.texto = (dentro.texto ?? "") + desescapar(m[5]);
      continue;
    }
    if (m[2] === undefined) continue;
    if (m[1]) {
      if (pilha.length < 2 || dentro.nome !== m[2]) throw new Error(`o estilo está estragado: </${m[2]}> fora do lugar`);
      pilha.pop();
      continue;
    }
    const at: Record<string, string> = {};
    for (const a of m[3].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) at[a[1]] = desescapar(a[2] ?? a[3]);
    const novo = no(m[2], at);
    dentro.filhos.push(novo);
    if (!m[4]) pilha.push(novo);
  }
  return raiz.filhos;
}

const etiqueta = (n: No) => `<${n.nome}${Object.entries(n.at).map(([a, v]) => ` ${a}="${escapar(v)}"`).join("")}`;

/** As macros novas que a escrita pede, pelo corpo: duas iguais viram uma só. */
export class MacrosNovas {
  private nomes = new Map<string, string>();
  constructor(private prefixo: string) {}
  /** O nome da macro com esse corpo. */
  nome(corpo: string): string {
    let nome = this.nomes.get(corpo);
    if (!nome) this.nomes.set(corpo, (nome = `${this.prefixo}${this.nomes.size + 1}`));
    return nome;
  }
  xml(): string {
    return [...this.nomes].map(([corpo, nome]) => `\n  <macro name="${nome}">${corpo}</macro>`).join("");
  }
}

/** A árvore de volta em XML. Cada macro aberta vira uma macro nova, chamada no lugar da antiga. */
export function escreverArvore(nos: readonly No[], macros: MacrosNovas): string {
  return nos
    .map((n) => {
      if (n.macro) return `${etiqueta({ ...n, at: { ...n.at, macro: macros.nome(escreverArvore(n.filhos, macros)) } })}/>`;
      const dentro = (n.texto === undefined ? "" : escapar(n.texto)) + escreverArvore(n.filhos, macros);
      return dentro ? `${etiqueta(n)}>${dentro}</${n.nome}>` : `${etiqueta(n)}/>`;
    })
    .join("");
}

// ---------------------------------------------------------------------------
// A lista aberta num tipo de obra

/** A pergunta de um `<if>` sobre o tipo: sim, não, ou o resto da pergunta (sem o tipo), que só a obra responde. */
function perguntaDoTipo(at: Record<string, string>, tipo: string): boolean | Record<string, string> {
  if (at.type === undefined) return at;
  const { type, ...resto } = at;
  const ehDoTipo = type.split(/\s+/).includes(tipo);
  const temOutras = Object.keys(resto).some((a) => a !== "match");
  const match = at.match ?? "all";
  if (match === "any") return ehDoTipo ? true : temOutras ? resto : false;
  if (match === "none") return ehDoTipo ? false : temOutras ? resto : true;
  return !ehDoTipo ? false : temOutras ? resto : true;
}

/**
 * Os elementos abertos para um tipo de obra: as macros no lugar em que são chamadas e as perguntas sobre o tipo respondidas.
 * `noLugarDoAutor`: dentro de um `<substitute>`, em que cada filho é uma alternativa, e não uma sequência.
 */
export function abrirNoTipo(nos: readonly No[], tipo: string, macros: ReadonlyMap<string, readonly No[]>, noLugarDoAutor = false, abertas: readonly string[] = []): No[] {
  const saida: No[] = [];
  for (const n of nos) {
    if (n.nome === "text" && n.at.macro !== undefined) {
      const nome = n.at.macro;
      const corpo = macros.get(nome);
      if (!corpo || abertas.includes(nome)) throw new Error(`o estilo está estragado: a macro “${nome}” não existe ou chama ela mesma`);
      const filhos = abrirNoTipo(corpo, tipo, macros, false, [...abertas, nome]);
      saida.push({ nome: "text", at: { ...n.at }, filhos, macro: true });
      continue;
    }
    if (n.nome !== "choose") {
      saida.push({ ...n, at: { ...n.at }, filhos: abrirNoTipo(n.filhos, tipo, macros, n.nome === "substitute", abertas) });
      continue;
    }
    const ramos: No[] = [];
    for (const ramo of n.filhos) {
      const pergunta = ramo.nome === "else" ? true : perguntaDoTipo(ramo.at, tipo);
      if (pergunta === false) continue;
      const filhos = abrirNoTipo(ramo.filhos, tipo, macros, false, abertas);
      if (pergunta === true) {
        ramos.push(no("else", {}, filhos));
        break;
      }
      ramos.push(no(ramos.length ? "else-if" : "if", pergunta, filhos));
    }
    if (!ramos.length) continue;
    if (ramos[0].nome !== "else") saida.push(no("choose", {}, ramos));
    else if (noLugarDoAutor && ramos[0].filhos.length > 1) saida.push(no("group", {}, ramos[0].filhos));
    else saida.push(...ramos[0].filhos);
  }
  return saida;
}
