import type { Alfabeto } from "./catalogo";
import {
  acentuado, comIndices, comLimite, deConta, emCodigo, funcao, ladoDaChave, NaoSeTraz, nomeReto, pecasDoTexto, reconhecidas, SETAS, tabelaEntre, umaPeca,
  type Corrido, type EquacaoDeFora, type Leitura,
} from "./de-fora";
import { funcaoTemLimites } from "./latex";
import type { No, PedacoDoTexto } from "./ler";

// Da equação do Word (OMML) para a nossa árvore, e dela para o código (R27b). É o caminho de volta de `omml.ts`: o que o Apud
// exportou volta igual, e o que o Word, o LibreOffice e o Pandoc escrevem entra pelo mesmo leitor.
//
// O XML vem do arquivo .docx ou, ao colar do Word, de um comentário escondido na página, misturado com `<span>` e `<i>`, e com as
// letras muitas vezes soltas em `<m:r>`, sem o `<m:t>`. As duas formas se leem aqui.

/** O nome do elemento com o prefixo de sempre ("m:sSup" → "m:ssup"), venha do XML ou da página. */
export function nomeDoElemento(e: Element): string {
  const nome = e.nodeName.toLowerCase();
  if (e.namespaceURI?.endsWith("/math")) return `m:${e.localName.toLowerCase()}`;
  if (e.namespaceURI?.includes("wordprocessingml")) return `w:${e.localName.toLowerCase()}`;
  return nome;
}
const daMatematica = (e: Element): boolean => nomeDoElemento(e).startsWith("m:");

/** Os filhos que contam, passando por dentro do que só envolve (`<span>`, `<i>`, uma inserção do controle de alterações). */
function* filhos(e: Element): Generator<Element> {
  for (const f of Array.from(e.children)) {
    const nome = nomeDoElemento(f);
    if (nome === "w:del" || nome === "w:movefrom" || nome === "del") continue;
    if (nome.startsWith("m:") || nome === "w:r" || nome === "w:rpr" || nome === "w:br" || nome === "br" || nome === "w:t" || nome === "w:sym") yield f;
    else yield* filhos(f);
  }
}
const filho = (e: Element | undefined, nome: string): Element | undefined => {
  const procurado = `m:${nome.toLowerCase()}`;
  if (e) for (const f of filhos(e)) if (nomeDoElemento(f) === procurado) return f;
  return undefined;
};
/** O valor de uma propriedade: `undefined` se ela não está lá. */
function valor(pr: Element | undefined, nome: string): string | undefined {
  const e = filho(pr, nome);
  if (!e) return undefined;
  return Array.from(e.attributes).find((a) => a.name.replace(/^.*:/, "").toLowerCase() === "val")?.value ?? "";
}
/** Um "liga e desliga": presente sem valor é ligado. */
const ligado = (pr: Element | undefined, nome: string, semEle = false): boolean => {
  const v = valor(pr, nome);
  return v === undefined ? semEle : !["0", "off", "false"].includes(v.toLowerCase());
};

const DO_SCR: Readonly<Record<string, Alfabeto>> = { script: "caligrafica", "double-struck": "dupla", fraktur: "gotica", "sans-serif": "semSerifa", monospace: "maquina" };
const DO_STY: Readonly<Record<string, Alfabeto>> = { p: "reto", b: "negrito", bi: "negritoItalico" };

/** O texto que se lê de um pedaço: o do `<m:t>`, ou o que está solto no `<m:r>`. */
function textoDoRun(r: Element): string {
  let t = "";
  const andar = (e: Element, preservado: boolean) => {
    for (const n of Array.from(e.childNodes)) {
      if (n.nodeType === 3) {
        // Na página, a quebra de linha do código não é espaço da fórmula.
        const s = n.nodeValue ?? "";
        t += preservado ? s : s.replace(/\s*[\r\n]+\s*/g, " ");
      } else if (n.nodeType === 1) {
        const nome = nomeDoElemento(n as Element);
        if (nome === "m:rpr" || nome === "w:rpr" || nome === "w:br" || nome === "br") continue;
        if (nome === "w:sym") throw new NaoSeTraz("sinal da letra Symbol");
        andar(n as Element, preservado || nome === "m:t" || nome === "w:t");
      }
    }
  };
  andar(r, false);
  return t;
}

class LeitorDoWord {
  readonly leitura: Leitura = {};
  numero: string | undefined;
  /** Quantas contas em volta. */
  private contas = 0;

  /** O conteúdo de um lugar (`m:e`, `m:num`…). `propria`: ali os limites da soma ficam em cima e embaixo. */
  lista(e: Element | undefined, propria: boolean): No[] {
    if (!e) return [];
    const nos: No[] = [];
    let corrido: Corrido[] = [];
    const soltar = () => {
      if (corrido.length) pecasDoTexto(corrido, this.leitura, nos);
      corrido = [];
    };
    for (const f of filhos(e)) {
      const nome = nomeDoElemento(f);
      if (nome === "m:argpr" || nome === "m:ctrlpr" || nome === "w:rpr" || nome === "w:br" || nome === "br") continue;
      if (nome === "m:r" || nome === "w:r") {
        const pr = filho(f, "rPr");
        const texto = textoDoRun(f);
        if (!texto) continue;
        if (ligado(pr, "nor") || nome === "w:r") {
          soltar();
          juntarTexto(nos, texto, jeitoDoTexto(f));
        } else corrido.push({ texto, alfabeto: DO_SCR[valor(pr, "scr") ?? ""] ?? DO_STY[valor(pr, "sty") ?? ""] ?? "italico" });
        continue;
      }
      if (!nome.startsWith("m:") || nome.endsWith("pr")) continue;
      soltar();
      nos.push(...this.peca(f, nome.slice(2), propria));
    }
    soltar();
    return reconhecidas(nos);
  }

  /** Um limite ou um índice. Várias linhas nele são as do `\substack`. */
  private indice(e: Element | undefined): No[] {
    const nos = this.lista(e, false);
    const [so] = nos;
    if (nos.length !== 1) return nos;
    if (so.tipo === "contas" && !so.alinhada) return [{ tipo: "linhasDoLimite", linhas: so.linhas.map((l) => l.flat()) }];
    if (so.tipo === "matriz" && !so.borda[0] && !so.borda[1] && !so.colunas && so.linhas.length > 1 && so.linhas.every((l) => l.length === 1)) return [{ tipo: "linhasDoLimite", linhas: so.linhas.map((l) => l[0]) }];
    return nos;
  }

  private peca(e: Element, nome: string, propria: boolean): No[] {
    const pr = filho(e, `${nome}Pr`);
    const de = (qual: string, p = propria) => this.lista(filho(e, qual), p);
    switch (nome) {
      case "omath":
        return this.lista(e, propria);
      case "acc":
        return [acentuado(valor(pr, "chr") || "\u0302", de("e"))];
      case "bar":
        return [this.traco(valor(pr, "pos") === "top", de("e"))];
      case "borderbox":
        return [this.borda(pr, de("e"))];
      case "box":
        return this.caixa(ligado(pr, "opEmu"), de("e"));
      case "d":
        return this.parenteses(e, pr, propria);
      case "eqarr":
        return this.conta(e);
      case "f": {
        const [num, den] = [filho(e, "num"), filho(e, "den")];
        const [cima, baixo] = [this.lista(num, false), this.lista(den, false)];
        const tipo = valor(pr, "type") ?? "bar";
        if (tipo === "lin" || tipo === "skw") return [...soltas(cima), { tipo: "letra", letra: "/", alfabeto: "italico", sinal: true }, ...soltas(baixo)];
        const argSz = Number(valor(filho(num, "argPr"), "argSz") ?? 0);
        const tamanho = argSz > 0 && !this.contas ? ({ tamanho: "grande" } as const) : argSz < 0 ? ({ tamanho: "pequeno" } as const) : {};
        if (tipo === "noBar") return [{ tipo: "matriz", borda: ["", ""], linhas: [[cima], [baixo]] }];
        return [{ tipo: "fracao", cima, baixo, ...tamanho }];
      }
      case "func":
        return this.funcao(e, propria);
      case "groupchr":
        return [this.chave(pr, e)];
      case "limlow":
      case "limupp":
        return comLimite(de("e"), nome === "limlow" ? "baixo" : "cima", this.indice(filho(e, "lim")), propria);
      case "m":
        return [this.tabela(e, pr)];
      case "nary":
        return this.operador(e, pr, propria);
      case "phant": {
        const dentro = de("e");
        if (ligado(pr, "show", true)) return dentro;
        return [{ tipo: "esconder", largura: !ligado(pr, "zeroWid"), altura: !(ligado(pr, "zeroAsc") && ligado(pr, "zeroDesc")), dentro }];
      }
      case "rad": {
        const grau = ligado(pr, "degHide") ? [] : de("deg", false);
        return [{ tipo: "raiz", dentro: de("e"), ...(grau.length ? { grau } : {}) }];
      }
      case "spre":
        return [...comIndices([], { sobe: this.indice(filho(e, "sup")), desce: this.indice(filho(e, "sub")) }), ...de("e")];
      case "ssub":
        return this.indices(de("e"), { desce: this.indice(filho(e, "sub")) }, propria);
      case "ssup":
        return this.indices(de("e"), { sobe: this.indice(filho(e, "sup")) }, propria);
      case "ssubsup":
        return this.indices(de("e"), { sobe: this.indice(filho(e, "sup")), desce: this.indice(filho(e, "sub")) }, propria);
      default:
        throw new NaoSeTraz(nome);
    }
  }

  /** O índice de um nome de função fica do lado dele: em linha própria, o do limite iria para baixo. */
  private indices(base: No[], quais: { sobe?: No[]; desce?: No[] }, propria: boolean): No[] {
    const nos = comIndices(base, quais);
    const [no] = nos;
    if (nos.length !== 1 || no.tipo !== "indices" || !propria) return nos;
    if (no.base?.tipo === "funcao" && no.base.limites) return [{ ...no, base: { ...no.base, limites: false } }];
    if (no.base?.tipo === "sinal" && no.base.papel === "grande" && no.base.limites) return [{ ...no, base: { ...no.base, semLimites: true } }];
    return nos;
  }

  /** O traço em cima e embaixo. Em volta de uma tabela sem borda, é a linha horizontal dela. */
  private traco(emCima: boolean, dentro: No[]): No {
    const [so] = dentro;
    if (dentro.length === 1 && so.tipo === "matriz" && !so.borda[0] && !so.borda[1]) return { ...so, colunas: so.colunas ?? so.linhas[0].map(() => "c" as const), filetes: [...(so.filetes ?? []), emCima ? 0 : so.linhas.length] };
    return { tipo: "traco", onde: emCima ? "cima" : "baixo", dentro };
  }

  private borda(pr: Element | undefined, dentro: No[]): No {
    const lados = ["hideTop", "hideBot", "hideLeft", "hideRight"].filter((h) => ligado(pr, h)).length;
    const [sobe, desce] = [ligado(pr, "strikeBLTR"), ligado(pr, "strikeTLBR")];
    if (ligado(pr, "strikeH") || ligado(pr, "strikeV") || (lados && lados < 4)) throw new NaoSeTraz("borda");
    const riscado: No[] = sobe || desce ? [{ tipo: "riscar", como: sobe && desce ? "xis" : sobe ? "sobe" : "desce", dentro }] : dentro;
    return lados ? (umaPeca(riscado) ?? { tipo: "grupo", nos: [] }) : { tipo: "caixa", dentro: riscado };
  }

  private caixa(opera: boolean, dentro: No[]): No[] {
    const [so] = dentro;
    if (dentro.length !== 1) return opera ? [{ tipo: "papel", papel: "relacao", dentro }] : [{ tipo: "grupo", nos: dentro }];
    // O "&" de verdade, dentro de uma conta em que ele alinha.
    if (so.tipo === "letra" && so.letra === "&") return [{ tipo: "grupo", nos: dentro }];
    if (so.tipo === "sinal" && so.sinal === ":") return [{ tipo: "sinal", sinal: ":", papel: "pontuacao" }];
    if (!opera) return so.tipo === "sinal" ? [{ tipo: "grupo", nos: dentro }] : dentro;
    if (so.tipo === "seta" || so.tipo === "sinal") return dentro;
    const base = so.tipo === "empilhar" ? so.base : [];
    return base.length === 1 && base[0].tipo === "sinal" ? dentro : [{ tipo: "papel", papel: "relacao", dentro }];
  }

  private parenteses(e: Element, pr: Element | undefined, propria: boolean): No[] {
    const [abre, fecha, meio] = [valor(pr, "begChr") ?? "(", valor(pr, "endChr") ?? ")", valor(pr, "sepChr") ?? "|"].map((c) => c.replace(/\u200b/g, "").trim());
    const es = Array.from(filhos(e)).filter((f) => nomeDoElemento(f) === "m:e");
    // O parêntese que não cresce é o que se escreve sem `\left`.
    if (!ligado(pr, "grow", true)) return [...solto(abre, "abre"), ...es.flatMap((f, k) => [...(k ? solto(meio, "relacao") : []), ...this.lista(f, propria)]), ...solto(fecha, "fecha")];
    const [so] = es;
    const f = es.length === 1 ? sozinho(so) : undefined;
    if (f && nomeDoElemento(f) === "m:f" && valor(filho(f, "fPr"), "type") === "noBar" && abre === "(" && fecha === ")") {
      const argSz = Number(valor(filho(filho(f, "num"), "argPr"), "argSz") ?? 0);
      return [{ tipo: "fracao", cima: this.lista(filho(f, "num"), false), baixo: this.lista(filho(f, "den"), false), combinacao: true, ...(argSz ? { tamanho: argSz > 0 ? "grande" : "pequeno" } : {}) }];
    }
    const partes = es.map((x) => this.lista(x, propria));
    const matrizes = partes.map((p) => (p.length === 1 && p[0].tipo === "matriz" ? p[0] : null));
    if (partes.length > 1 && meio === "|" && matrizes.every((m) => m !== null) && new Set(matrizes.map((m) => m?.linhas.length)).size === 1) return [this.aumentada(abre, fecha, matrizes as Matriz[])];
    if (partes.length === 1) {
      const [unica] = partes[0];
      if (partes[0].length === 1 && unica.tipo === "matriz") return [tabelaEntre(abre, fecha, unica)];
      // O sistema que se faz no Word: a chave em volta de uma lista de equações.
      if (partes[0].length === 1 && unica.tipo === "contas" && abre === "{" && !fecha && !unica.alinhada) return [{ tipo: "casos", lado: "abre", linhas: unica.linhas.map((l) => [l.flat()]) }];
    }
    for (const c of [abre, fecha, ...(partes.length > 1 ? [meio] : [])]) if (c && !DE_CRESCER.has(c)) throw new NaoSeTraz(`sinal ${c}`);
    return [{ tipo: "cerca", abre: DE_CRESCER.get(abre) ?? "", fecha: DE_CRESCER.get(fecha) ?? "", partes, meios: partes.slice(1).map(() => DE_CRESCER.get(meio) ?? "") }];
  }

  /** As matrizes lado a lado, com um traço entre elas: a matriz aumentada. */
  private aumentada(abre: string, fecha: string, matrizes: Matriz[]): No {
    const tracos: number[] = [];
    let quantas = 0;
    for (const m of matrizes) {
      if (quantas) tracos.push(quantas);
      quantas += Math.max(...m.linhas.map((l) => l.length));
    }
    // A haste que não se vê, posta na exportação para as linhas terem a mesma altura dos dois lados.
    const semHaste = (l: No[][]): No[][] => l.map((c, k) => (!k && c[0]?.tipo === "esconder" && !c[0].largura && c[0].altura ? c.slice(1) : c));
    const colunas = matrizes.flatMap((m) => m.colunas ?? Array.from({ length: Math.max(...m.linhas.map((l) => l.length)) }, () => "c" as const));
    return tabelaEntre(abre, fecha, { tipo: "matriz", borda: ["", ""], linhas: matrizes[0].linhas.map((_, i) => matrizes.flatMap((m) => semHaste(m.linhas[i]))), colunas, tracos });
  }

  private tabela(e: Element, pr: Element | undefined): No {
    const linhas = Array.from(filhos(e)).filter((f) => nomeDoElemento(f) === "m:mr").map((mr) => Array.from(filhos(mr)).filter((f) => nomeDoElemento(f) === "m:e").map((c) => this.lista(c, false)));
    const colunas: ("l" | "c" | "r")[] = [];
    for (const mc of filhos(filho(pr, "mcs") ?? e)) {
      if (nomeDoElemento(mc) !== "m:mc") continue;
      const mcPr = filho(mc, "mcPr");
      const lado = ({ left: "l", right: "r" } as const)[valor(mcPr, "mcJc") as "left" | "right"] ?? "c";
      for (let k = Math.min(Number(valor(mcPr, "count") || 1) || 1, 64); k > 0; k--) colunas.push(lado);
    }
    if (!linhas.length) throw new NaoSeTraz("matriz vazia");
    const largura = Math.max(...linhas.map((l) => l.length));
    const lados = colunas.slice(0, largura);
    return { tipo: "matriz", borda: ["", ""], linhas, ...(lados.some((c) => c !== "c") ? { colunas: lados } : {}) };
  }

  private chave(pr: Element | undefined, e: Element): No {
    const sinal = valor(pr, "chr") || "⏟";
    const emCima = valor(pr, "pos") === "top";
    const dentro = this.lista(filho(e, "e"), false);
    const lado = ladoDaChave(sinal);
    if (lado) return { tipo: "chave", onde: lado, sinal, dentro };
    if (SETAS.has(sinal)) return { tipo: "seta", sinal, cima: emCima ? [] : dentro, baixo: emCima ? dentro : [] };
    if (/^[¯‾_\u0305\u0332]$/.test(sinal)) return { tipo: "traco", onde: emCima ? "cima" : "baixo", dentro };
    throw new NaoSeTraz(`sinal ${sinal}`);
  }

  private operador(e: Element, pr: Element | undefined, propria: boolean): No[] {
    const chr = valor(pr, "chr") || "∫";
    const [sinal, ...mais] = pecasDoTexto([{ texto: chr, alfabeto: "italico" }], this.leitura);
    if (mais.length || !sinal) throw new NaoSeTraz(`sinal ${chr}`);
    const lugar = valor(pr, "limLoc");
    const sub = ligado(pr, "subHide") ? [] : this.indice(filho(e, "sub"));
    const sup = ligado(pr, "supHide") ? [] : this.indice(filho(e, "sup"));
    let base: No = sinal;
    if (sinal.tipo === "sinal" && sinal.papel === "grande" && propria && lugar && (sub.length || sup.length)) {
      if (lugar === "undOvr" && !sinal.limites) base = { ...sinal, forcado: true };
      if (lugar === "subSup" && sinal.limites) base = { ...sinal, semLimites: true };
    }
    const comTudo = sub.length || sup.length ? comIndices([base], { ...(sup.length ? { sobe: sup } : {}), ...(sub.length ? { desce: sub } : {}) }) : [base];
    return [...comTudo, ...this.lista(filho(e, "e"), propria)];
  }

  private funcao(e: Element, propria: boolean): No[] {
    const fName = this.lista(filho(e, "fName"), propria);
    const argumento = this.lista(filho(e, "e"), propria);
    const [so] = fName;
    // O nome escrito em letras retas é o de uma função, seja qual for: "posto", "Var".
    const pronta = (nos: No[], limites: boolean): No | null => {
      if (nos.length === 1 && nos[0].tipo === "funcao") return nos[0];
      const nome = nomeReto(nos);
      return nome === null ? null : funcao(nome, limites || funcaoTemLimites(nome.trim()));
    };
    if (fName.length === 1 && (so.tipo === "indices" || so.tipo === "empilhar")) {
      const base = so.tipo === "indices" ? (so.base ? [so.base] : []) : so.base;
      const nome = pronta(base, so.tipo === "empilhar" && propria);
      if (nome) return [so.tipo === "indices" ? { ...so, base: nome } : ({ tipo: "indices", base: nome, [so.onde === "cima" ? "sobe" : "desce"]: so.nota } as No), ...argumento];
      if (so.tipo === "empilhar" && propria) return [{ tipo: "indices", base: { tipo: "papel", papel: "grande", dentro: base }, [so.onde === "cima" ? "sobe" : "desce"]: so.nota } as No, ...argumento];
      return [...fName, ...argumento];
    }
    const nome = pronta(fName, false);
    return [...(nome ? [nome] : fName), ...argumento];
  }

  /** As equações uma embaixo da outra. O "&" alinha; o segundo de cada par só separa. O "#" do Word é o número. */
  private conta(e: Element): No[] {
    // As linhas de uma conta saem grandes também dentro da frase: `\dfrac` ali seria repetir.
    this.contas++;
    const linhas = Array.from(filhos(e)).filter((f) => nomeDoElemento(f) === "m:e").map((f) => this.celulas(this.lista(f, true)));
    this.contas--;
    if (!linhas.length) return [];
    if (linhas.length === 1 && linhas[0].length === 1) return linhas[0][0];
    return [{ tipo: "contas", alinhada: linhas.some((l) => l.length > 1), linhas }];
  }

  celulas(nos: No[]): No[][] {
    const celulas: No[][] = [[]];
    for (const [i, no] of nos.entries()) {
      if (no.tipo === "letra" && no.letra === "&") celulas.push([]);
      else if (no.tipo === "letra" && no.letra === "#") {
        this.numero = numeroDe(nos.slice(i + 1));
        if (!this.numero) throw new NaoSeTraz("sinal #");
        break;
      } else celulas[celulas.length - 1].push(no);
    }
    // O vão entre dois pares de colunas é da conta, e não da fórmula.
    return celulas.map((c, k) => {
      const [primeira] = c;
      if (k < 2 || k % 2 || primeira?.tipo !== "espaco") return c;
      return primeira.em > 2.01 ? [{ ...primeira, em: primeira.em - 2 }, ...c.slice(1)] : c.slice(1);
    });
  }
}

type Matriz = Extract<No, { tipo: "matriz" }>;

/** Os sinais que crescem com o que está dentro. */
const DE_CRESCER: ReadonlyMap<string, string> = new Map([
  ...["(", ")", "[", "]", "{", "}", "|", "‖", "⟨", "⟩", "⌊", "⌋", "⌈", "⌉", "⟮", "⟯", "/", "↑", "↓", "↕", "⇑", "⇓", "⇕"].map((c) => [c, c] as const),
  ["∣", "|"], ["∥", "‖"], ["〈", "⟨"], ["〉", "⟩"], ["<", "⟨"], [">", "⟩"],
]);

const solto = (sinal: string, papel: "abre" | "fecha" | "relacao"): No[] => (sinal ? [{ tipo: "sinal", sinal, papel: /[|‖]/.test(sinal) ? "letra" : papel }] : []);

/** As partes da fração escrita na linha ("a/b"): mais de uma peça vai entre parênteses, para não mudar a conta. */
function soltas(nos: No[]): No[] {
  const uma = umaPeca(nos);
  return uma && (uma.tipo === "letra" || uma.tipo === "numero" || uma.tipo === "indices" || uma.tipo === "cerca" || uma.tipo === "raiz") ? [uma] : nos.every((n) => n.tipo === "letra" || n.tipo === "numero") ? nos : [...solto("(", "abre"), ...nos, ...solto(")", "fecha")];
}

/** O único elemento de matemática de um lugar. */
function sozinho(e: Element): Element | undefined {
  const dentro = Array.from(filhos(e)).filter((f) => daMatematica(f) && !nomeDoElemento(f).endsWith("pr"));
  return dentro.length === 1 ? dentro[0] : undefined;
}

/** O número escrito do lado da equação: "(3)", "[2.1]". */
function numeroDe(nos: No[]): string | undefined {
  const texto = nos.map((n) => (n.tipo === "cerca" ? numeroDe(n.partes.flat()) : n.tipo === "letra" ? n.letra : n.tipo === "numero" ? n.numero : n.tipo === "sinal" ? n.sinal : n.tipo === "texto" ? n.pedacos.map((p) => ("texto" in p ? p.texto : "")).join("") : "\u0000")).join("");
  return /^\s*[([]?\s*([\p{L}\d]+(?:[.\-−–][\p{L}\d]+)*)\s*[)\]]?\s*$/u.exec(texto)?.[1];
}

function jeitoDoTexto(r: Element): Omit<Extract<PedacoDoTexto, { texto: string }>, "texto"> {
  let rPr: Element | undefined;
  for (const f of filhos(r)) if (nomeDoElemento(f) === "w:rpr") rPr = f;
  const tem = (nome: string) => {
    const e = rPr && Array.from(rPr.children).find((f) => nomeDoElemento(f) === `w:${nome}`);
    return !!e && !["0", "off", "false", "none"].includes((e.getAttribute("w:val") ?? "").toLowerCase());
  };
  const fonte = rPr && Array.from(rPr.children).find((f) => nomeDoElemento(f) === "w:rfonts");
  return { ...(tem("b") ? { negrito: true } : {}), ...(tem("i") ? { italico: true } : {}), ...(fonte?.getAttribute("w:ascii") === "Courier New" ? { letra: "maquina" } : {}) };
}

function juntarTexto(nos: No[], texto: string, jeito: Omit<Extract<PedacoDoTexto, { texto: string }>, "texto">): void {
  const limpo = texto.replace(/[\u200b\ufeff]/g, "");
  if (!limpo) return;
  const ultimo = nos[nos.length - 1];
  if (ultimo?.tipo !== "texto") return void nos.push({ tipo: "texto", pedacos: [{ texto: limpo, ...jeito }] });
  const p = ultimo.pedacos[ultimo.pedacos.length - 1];
  if (p && "texto" in p && !p.negrito === !jeito.negrito && !p.italico === !jeito.italico && p.letra === jeito.letra) nos[nos.length - 1] = { tipo: "texto", pedacos: [...ultimo.pedacos.slice(0, -1), { ...p, texto: p.texto + limpo }] };
  else nos[nos.length - 1] = { tipo: "texto", pedacos: [...ultimo.pedacos, { texto: limpo, ...jeito }] };
}

/** A tabela solta que é a linha inteira: a conta alinhada e as linhas no centro, do jeito do Pandoc. */
function daLinha(nos: No[]): No[] {
  const [so] = nos;
  if (nos.length !== 1 || so.tipo !== "matriz" || so.borda[0] || so.borda[1] || so.tracos || so.filetes) return nos;
  if (so.colunas && deConta(so.colunas)) return [{ tipo: "contas", alinhada: true, linhas: so.linhas }];
  if (!so.colunas && so.linhas.every((l) => l.length === 1) && so.linhas.length > 1) return [{ tipo: "contas", alinhada: false, linhas: so.linhas }];
  return nos;
}

/** A primeira relação de uma linha: é nela que as linhas partidas se alinham. */
const naRelacao = (nos: No[]): number => nos.findIndex((n) => n.tipo === "sinal" && n.papel === "relacao");

/**
 * A equação do Word em código. `propria`: ela ocupa a linha. Devolve null se alguma coisa dela não tem como vir: ela "não veio", e
 * a pessoa vê o texto. Várias equações do mesmo parágrafo (uma por linha) são as linhas de uma conta.
 */
export function doWord(equacoes: readonly Element[], { propria = false } = {}): EquacaoDeFora | null {
  const leitor = new LeitorDoWord();
  try {
    const linhas = equacoes.map((e) => daLinha(leitor.lista(e, propria))).filter((l) => l.length);
    if (linhas.length < 2) return emCodigo(linhas[0] ?? [], leitor.leitura, leitor.numero);
    const alinhar = linhas.map(naRelacao);
    const alinhada = alinhar.every((k) => k >= 0);
    return emCodigo([{ tipo: "contas", alinhada, linhas: linhas.map((l, k) => (alinhada ? [l.slice(0, alinhar[k]), l.slice(alinhar[k])] : [l])) }], leitor.leitura, leitor.numero);
  } catch (e) {
    if (e instanceof NaoSeTraz) return null;
    throw e;
  }
}

/** O texto da equação, para mostrar quando ela não veio. */
export function textoDoWord(e: Element): string {
  const partes: string[] = [];
  const andar = (x: Element) => {
    for (const f of filhos(x)) {
      const nome = nomeDoElemento(f);
      if (nome === "m:r" || nome === "w:r") {
        try {
          partes.push(textoDoRun(f));
        } catch {
          partes.push("?");
        }
      } else if (!nome.endsWith("pr")) andar(f);
    }
  };
  andar(e);
  return partes.join(" ").replace(/[\u200b\u2061-\u2064]/g, "").replace(/\s+/g, " ").trim();
}
