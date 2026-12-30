import type { Alfabeto } from "./catalogo";
import {
  acentuado, comIndices, comLimite, daLinha, deConta, DE_CRESCER, doTex, ehAcento, emCodigo, funcao, indicesDoLado, juntarTexto, ladoDaChave, linhasDoLimite, NaoSeTraz, nomeReto, numeroEscrito, pecasDoTexto, reconhecidas, soPodeSerFuncao, soltas, tabelaEntre,
  umaPeca, type EquacaoDeFora, type JeitoDoTexto, type Leitura, type Matriz,
} from "./de-fora";
import { doUnicode, ehNomeDeFuncao, funcaoTemLimites } from "./latex";
import type { No } from "./ler";

// Da equação das páginas (MathML) para a nossa árvore, e dela para o código (R27b). Vale para o que se cola do navegador (a
// Wikipédia, o KaTeX, o MathJax) e para o .odt do LibreOffice, que guarda a equação na mesma língua.
//
// - Se a página traz junto o código em LaTeX (`annotation` do tipo `application/x-tex`), vale ele. A do .odt é a língua do
//   LibreOffice (`StarMath 5.0`), e não entra.
// - O MathML não diz se um parêntese cresce por vontade de quem escreveu. Ele só vira `\left…\right` se o que tem dentro é alto:
//   em volta de uma letra, o desenho é o mesmo.
// - O tamanho de linha própria que envolve a fórmula inteira (a Wikipédia põe em todas) não entra no trabalho.

const nomeDe = (e: Element): string => (e.localName || e.nodeName).toLowerCase().replace(/^.*:/, "");
const letrasDe = (e: Element): string => (e.textContent ?? "").replace(/[ \t\r\n]+/g, " ").trim();
const atributo = (e: Element, nome: string): string => {
  const a = Array.from(e.attributes).find((x) => x.name.replace(/^.*:/, "").toLowerCase() === nome);
  return (a?.value ?? "").trim().toLowerCase();
};

const VARIANTES: Readonly<Record<string, Alfabeto>> = {
  normal: "reto", bold: "negrito", italic: "italico", "bold-italic": "negritoItalico", "double-struck": "dupla", script: "caligrafica", "bold-script": "caligrafica", fraktur: "gotica", "bold-fraktur": "gotica",
  "sans-serif": "semSerifa", "bold-sans-serif": "semSerifa", "sans-serif-italic": "semSerifa", "sans-serif-bold-italic": "semSerifa", monospace: "maquina",
};
const SEM_PAR = /^(?:bold-script|bold-fraktur|bold-sans-serif|sans-serif-italic|sans-serif-bold-italic)$/;

/** O jeito do texto comum que corresponde a cada alfabeto. */
const DO_ALFABETO: Readonly<Partial<Record<Alfabeto, JeitoDoTexto>>> = { negrito: { negrito: true }, italico: { italico: true }, negritoItalico: { negrito: true, italico: true }, semSerifa: { letra: "semSerifa" }, maquina: { letra: "maquina" } };

const ESPACOS: Readonly<Record<string, number>> = { veryverythinmathspace: 1 / 18, verythinmathspace: 2 / 18, thinmathspace: 3 / 18, mediummathspace: 4 / 18, thickmathspace: 5 / 18, verythickmathspace: 6 / 18, veryverythickmathspace: 7 / 18 };
const EM_EM: Readonly<Record<string, number>> = { em: 1, ex: 0.43, px: 1 / 16, pt: 1 / 12, pc: 1, cm: 28.35 / 12, mm: 2.835 / 12, in: 6 };

/** A largura de um espaço, em letras. */
function largura(valor: string): number {
  const negativo = /^negative/.test(valor);
  const deNome = ESPACOS[valor.replace(/^negative/, "")];
  if (deNome) return negativo ? -deNome : deNome;
  const m = /^(-?[\d.]+)\s*([a-z]*)$/.exec(valor);
  const em = m ? Number(m[1]) * (EM_EM[m[2] || "em"] ?? 0) : 0;
  // As páginas arredondam: 0,167 é o `\,`.
  const decimoOitavo = Math.round(em * 18);
  return Math.abs(em - decimoOitavo / 18) < 0.003 ? decimoOitavo / 18 : em;
}

const ABREM = "([{⟨⌊⌈⟮〈";
const FECHAM = ")]}⟩⌋⌉⟯〉";

/** Uma peça da linha; `sinal`: um parêntese (ou barra) que pode crescer, "" para o lado que ficou sem. */
interface Item {
  nos: No[];
  sinal?: string;
  /** A página disse que ele é o de uma ponta. */
  cerca?: true;
}

interface Jeito {
  /** O tamanho de linha própria: ali os limites da soma ficam em cima e embaixo, e a fração sai grande. */
  grande: boolean;
  variante?: string;
}

/** O que é mais alto que uma letra com índice. */
const alto = (nos: readonly No[]): boolean =>
  nos.some((n) => {
    if (["fracao", "matriz", "casos", "contas", "cerca", "empilhar", "chave", "linhasDoLimite"].includes(n.tipo)) return true;
    if (n.tipo === "sinal") return n.papel === "grande";
    if (n.tipo === "indices") return [n.base ? [n.base] : [], n.sobe ?? [], n.desce ?? []].some(alto);
    if (n.tipo === "grupo") return alto(n.nos);
    return "dentro" in n && Array.isArray(n.dentro) && alto(n.dentro);
  });

class LeitorDoMathml {
  readonly leitura: Leitura = {};
  /** O número de cada linha da tabela, quando a página os traz. */
  numeros: (string | undefined)[] = [];

  lista(es: readonly Element[], j: Jeito): No[] {
    const itens = es.flatMap((e) => this.itens(e, j));
    const nos: No[] = [];
    for (const no of this.fechados(itens)) {
      // A vírgula decimal: `10{,}5`.
      const [a, b] = [nos[nos.length - 1], nos[nos.length - 2]];
      if (no.tipo === "numero" && a?.tipo === "grupo" && a.nos.length === 1 && a.nos[0].tipo === "sinal" && a.nos[0].sinal === "," && b?.tipo === "numero") nos.splice(-2, 2, { ...b, numero: `${b.numero},${no.numero}` });
      else if (no.tipo === "texto" && a?.tipo === "texto") nos[nos.length - 1] = { tipo: "texto", pedacos: [...a.pedacos, ...no.pedacos] };
      else if (no.tipo === "indices" && !no.base && no.linhas && a && a.tipo !== "indices") nos[nos.length - 1] = { ...no, base: a };
      else nos.push(no);
    }
    const semGrupos = comOModulo(this.combinacoes(comOsEspacos(nos))).map((n): No => (n.tipo === "grupo" && n.nos.length === 1 && n.nos[0].tipo === "sinal" && n.nos[0].sinal === "," ? n.nos[0] : n));
    return reconhecidas(semGrupos).map((n): No => (n.tipo === "matriz" && !n.borda[0] && !n.borda[1] && !n.tracos && !n.filetes && n.colunas ? emConta(n) : n));
  }

  /** A combinação (`\\binom`) do MathJax: a fração sem traço entre dois parênteses de tamanho pedido. */
  private combinacoes(nos: No[]): No[] {
    return nos.flatMap((n, i) => {
      const parentese = (x: No | undefined, sinal: string) => x?.tipo === "delimitador" && x.sinal === sinal;
      const daqui = (k: number) => !!nos[k] && this.semTraco.has(nos[k]) && parentese(nos[k - 1], "(") && parentese(nos[k + 1], ")");
      if (daqui(i + 1) || daqui(i - 1)) return [];
      return daqui(i) ? [this.entre("(", ")", [[n]], [])] : [n];
    });
  }

  private filhos(e: Element): Element[] {
    return Array.from(e.children).filter((f) => !/^(?:annotation|annotation-xml|script|style)$/.test(nomeDe(f)));
  }

  private itens(e: Element, j: Jeito): Item[] {
    const nome = nomeDe(e);
    // Um desenho feito com a borda do elemento não tem como vir.
    if (/border(?:-[a-z]+)?\s*:/.test(atributo(e, "style"))) throw new NaoSeTraz("borda");
    const variante = atributo(e, "mathvariant") || j.variante;
    switch (nome) {
      case "mi":
      case "mn":
      case "mo":
      case "ms":
      case "mtext":
        return e.children.length && nome !== "mtext" ? this.composto(e, nome, { ...j, ...(variante ? { variante } : {}) }) : this.solto(e, nome, variante);
      case "mspace": {
        const em = atributo(e, "linebreak") === "newline" ? 0 : largura(atributo(e, "width"));
        // O espaço da ponta de um texto não se vê numa página: o Pandoc o repete do lado, como espaço da fórmula. Aqui, o do texto vale.
        const [antes, depois] = [e.previousElementSibling, e.nextElementSibling];
        const repetido = (antes && nomeDe(antes) === "mtext" && /\S[ \n]$/.test(antes.textContent ?? "")) || (depois && nomeDe(depois) === "mtext" && /^[ \n]\S/.test(depois.textContent ?? ""));
        return em && !(repetido && em < 0.4) ? [{ nos: [{ tipo: "espaco", em }] }] : [];
      }
      case "mrow":
      case "mpadded":
      case "math":
      case "span": {
        const filhos = this.filhos(e);
        // A vírgula sozinha num grupo é a decimal; a lista decide.
        if (filhos.length === 1 && nomeDe(filhos[0]) === "mo" && letrasDe(filhos[0]) === ",") return [{ nos: [{ tipo: "grupo", nos: pecasDoTexto([{ texto: ",", alfabeto: "italico" }], this.leitura) }] }];
        if (nome === "mpadded" && filhos.length === 1 && nomeDe(filhos[0]) === "mphantom") {
          const semNada = (qual: string) => temAtributo(e, qual) && !largura(atributo(e, qual));
          return [{ nos: [{ tipo: "esconder", largura: !semNada("width"), altura: !(semNada("height") && semNada("depth")), dentro: this.lista(this.filhos(filhos[0]), j) }] }];
        }
        const nos = this.lista(filhos, { ...j, ...(variante ? { variante } : {}) });
        // O parêntese de um grupo só dele ainda pode fazer par com o de fora.
        if (filhos.length === 1 && nomeDe(filhos[0]) === "mo") return this.itens(filhos[0], { ...j, ...(variante ? { variante } : {}) });
        return [{ nos }];
      }
      case "mstyle":
        return [{ nos: this.comTamanho(e, { ...j, ...(variante ? { variante } : {}) }) }];
      case "semantics":
      case "maction": {
        const [primeiro] = this.filhos(e);
        return primeiro ? this.itens(primeiro, j) : [];
      }
      case "none":
      case "mprescripts":
      case "malignmark":
      case "maligngroup":
        return [];
      default:
        return [{ nos: this.peca(e, nome, { ...j, ...(variante ? { variante } : {}) }) }];
    }
  }

  /** O KaTeX põe peças inteiras dentro de um `mo`: o "mod", o sinal com alguma coisa em cima. */
  private composto(e: Element, nome: string, j: Jeito): Item[] {
    const nos = this.lista(this.filhos(e), j);
    const reto = nome === "mo" ? nomeReto(nos) : null;
    if (reto === null) return [{ nos }];
    return [{ nos: [reto === "mod" ? { tipo: "sinal", sinal: "mod", papel: "conta" } : funcao(reto, funcaoTemLimites(reto))] }];
  }

  /** Um `mstyle` no meio da fórmula: a fração que ele deixa maior ou menor que o lugar dela. */
  private comTamanho(e: Element, j: Jeito): No[] {
    const pedido = atributo(e, "displaystyle");
    const grande = pedido ? pedido === "true" : j.grande;
    const nos = this.lista(this.filhos(e), { ...j, grande });
    if (grande === j.grande) return nos;
    return nos.map((n) => (n.tipo === "fracao" && !n.tamanho ? { ...n, tamanho: grande ? "grande" : "pequeno" } : n));
  }

  private solto(e: Element, nome: string, variante: string | undefined): Item[] {
    // O LibreOffice escreve a vírgula do "0,5" como uma letra: é a decimal, sem respiro depois.
    if (nome === "mi" && letrasDe(e) === ",") return [{ nos: [{ tipo: "grupo", nos: pecasDoTexto([{ texto: ",", alfabeto: "italico" }], this.leitura) }] }];
    if (nome === "mtext" || nome === "ms") {
      const cru = (e.textContent ?? "").replace(/[ \t]*[\r\n]+[ \t]*/g, "\n").replace(/^\n+|\n+$/g, "").replace(/\n/g, " ");
      if (!cru) return [];
      if (/⧸/.test(cru)) throw new NaoSeTraz("sinal cortado");
      if (/^[\s\u00a0\u200a\u2063]+$/.test(cru)) {
        // O KaTeX escreve o espaço negativo com um sinal invisível no fim.
        const em = pecasDoTexto([{ texto: cru.replace(/ /g, "\u00a0").replace(/\u2005(\u200a?)/g, (_, fino) => (fino ? "\u2005" : "\u205f")), alfabeto: "italico" }], this.leitura).reduce((soma, n) => soma + (n.tipo === "espaco" ? n.em : 0), 0);
        return em ? [{ nos: [{ tipo: "espaco", em: cru.includes("\u2063") ? -em : em }] }] : [];
      }
      const jeito: JeitoDoTexto = {
        ...(variante?.includes("bold") ? { negrito: true as const } : {}), ...(variante?.includes("italic") ? { italico: true as const } : {}), ...(variante === "monospace" ? { letra: "maquina" as const } : variante?.includes("sans") ? { letra: "semSerifa" as const } : {}),
      };
      const nos: No[] = [];
      if (nome === "ms") juntarTexto(nos, `"${cru}"`, jeito);
      else
        for (const c of cru.replace(/\u00a0/g, " ")) {
          // A letra de outro alfabeto que vem no próprio sinal ("𝖳").
          const doBloco = doUnicode(c);
          juntarTexto(nos, doBloco?.letra ?? c, { ...jeito, ...(doBloco ? DO_ALFABETO[doBloco.alfabeto] : {}) });
        }
      return [{ nos }];
    }
    const texto = letrasDe(e).replace(/[\u2061-\u2064\u200b]/g, "");
    if (nome === "mo") return this.operador(e, texto, variante);
    if (!texto) return [];
    if (nome === "mn" && /^\d[\d.,]*$/.test(texto) && !/[.,]$/.test(texto)) return [{ nos: [{ tipo: "numero", numero: texto, alfabeto: (variante && variante !== "normal" && VARIANTES[variante]) || "italico" }] }];
    if (variante && SEM_PAR.test(variante)) this.leitura.mudou = true;
    if (nome === "mi" && (texto.length > 1 || variante === "normal") && /^[\p{L} \u00a0\u2009\u2006-]+$/u.test(texto) && !/\p{M}/u.test(texto)) {
      const limpo = texto.replace(/[\s\u00a0]+/g, " ");
      if (limpo === "mod") return [{ nos: [{ tipo: "sinal", sinal: "mod", papel: "conta" }] }];
      // O "aplicar a função", que não se vê, vem depois do nome dela: é o que diz que "tr" é uma função.
      const aplica = /^\u2061$/.test(e.nextElementSibling?.textContent?.trim() ?? "") || atributo(e, "data-mjx-texclass") === "op";
      if ((!variante || variante === "normal") && (aplica || (limpo.length > 1 && (ehNomeDeFuncao(limpo) || soPodeSerFuncao(limpo))))) return [{ nos: [funcao(limpo, funcaoTemLimites(limpo))] }];
    }
    const uma = [...texto].length === 1;
    const alfabeto = (variante ? VARIANTES[variante] : undefined) ?? (nome === "mn" || uma ? "italico" : "reto");
    // A barra e a dupla barra escritas como letra são as de um módulo ou de uma norma.
    if (/^[|∣]$/.test(texto)) return [{ nos: [{ tipo: "sinal", sinal: "|", papel: "letra" }] }];
    if (/^[‖∥]$/.test(texto)) return [{ nos: [{ tipo: "sinal", sinal: "‖", papel: "letra" }] }];
    return [{ nos: pecasDoTexto([{ texto, alfabeto }], this.leitura) }];
  }

  private operador(e: Element, texto: string, variante: string | undefined): Item[] {
    const cresce = atributo(e, "stretchy") !== "false";
    const cerca = !!atributo(e, "fence") || !!atributo(e, "data-mwe-fence") || /^(?:open|close)$/.test(atributo(e, "data-mjx-texclass"));
    if (!texto) return cresce && cerca ? [{ nos: [], sinal: "" }] : [];
    texto = texto.replace(/[\u2006\u2009\u00a0]/g, " ");
    if ([...texto].length > 1 && /^[\p{L} ]+$/u.test(texto)) {
      if (texto === "mod") return [{ nos: [{ tipo: "sinal", sinal: "mod", papel: "conta" }] }];
      return [{ nos: [funcao(texto, funcaoTemLimites(texto))] }];
    }
    if (texto === ":" && atributo(e, "data-mjx-texclass") === "punct") return [{ nos: [{ tipo: "sinal", sinal: ":", papel: "pontuacao" }] }];
    const barra = /^[|∣‖∥]$/.test(texto);
    const comoLetra = barra && (cerca || !!atributo(e, "stretchy") || texto === "|" || texto === "‖");
    const nos: No[] = comoLetra ? [{ tipo: "sinal", sinal: /[|∣]/.test(texto) ? "|" : "‖", papel: "letra" }] : pecasDoTexto([{ texto, alfabeto: variante === "bold" ? "negrito" : "italico" }], this.leitura);
    // O tamanho pedido à mão (`\big`).
    const em = largura(atributo(e, "minsize"));
    if (em > 1 && atributo(e, "minsize") === atributo(e, "maxsize") && DE_CRESCER.has(texto)) {
      const lado = ABREM.includes(texto) ? "abre" : FECHAM.includes(texto) ? "fecha" : "letra";
      const pronto = [1.2, 1.8, 2.4, 3].reduce((a, b) => (Math.abs(b - em) < Math.abs(a - em) ? b : a));
      return [{ nos: [{ tipo: "delimitador", sinal: DE_CRESCER.get(texto) ?? texto, em: Math.abs(em - 1.623) < 0.01 ? 1.8 : Math.abs(em - 2.047) < 0.01 ? 2.4 : Math.abs(em - 2.47) < 0.01 ? 3 : pronto, lado }] }];
    }
    return cresce && DE_CRESCER.has(texto) && !/[<>/↑↓↕⇑⇓⇕]/.test(texto) && (!barra || comoLetra) ? [{ nos, sinal: DE_CRESCER.get(texto), ...(cerca ? { cerca: true as const } : {}) }] : [{ nos }];
  }

  /** Junta os pares de parênteses que crescem em volta de alguma coisa alta. */
  private fechados(itens: Item[]): No[] {
    const nos = (de: Item[]): No[] => de.flatMap((i) => i.nos);
    const pilha: Item[][] = [[]];
    const abertos: string[] = [];
    // A linha que começa e acaba num sinal que cresce é um `\left…\right`, também quando os dois são barras ou um deles falta.
    const [primeiro] = itens;
    const ultimo = itens[itens.length - 1];
    if (itens.length > 2 && primeiro.sinal !== undefined && ultimo.sinal !== undefined && !(ABREM.includes(primeiro.sinal || "x") && FECHAM.includes(ultimo.sinal || "x"))) {
      const meio = itens.slice(1, -1);
      const partes: Item[][] = [[]];
      const meios: string[] = [];
      for (const i of meio)
        if (i.sinal === "|" || i.sinal === "‖") {
          meios.push(i.sinal);
          partes.push([]);
        } else partes[partes.length - 1].push(i);
      const lidas = partes.map((p) => this.fechados(p));
      if (lidas.some(alto) && !(meios.length && /[|‖]/.test(primeiro.sinal + ultimo.sinal))) return [this.entre(primeiro.sinal, ultimo.sinal, lidas, meios)];
      if (lidas.some(alto) && meios.length % 2 === 0) return this.barras(itens);
    }
    // O que só tem o sinal do fim: o KaTeX não escreve o lado vazio.
    if (itens.length > 1 && ultimo.cerca && ultimo.sinal && !ABREM.includes(ultimo.sinal) && !itens.slice(0, -1).some((i) => i.sinal !== undefined)) {
      const dentro = nos(itens.slice(0, -1));
      if (alto(dentro)) return [this.entre("", ultimo.sinal, [dentro], [])];
    }
    for (const item of itens) {
      if (item.sinal && ABREM.includes(item.sinal)) {
        pilha.push([item]);
        abertos.push(item.sinal);
      } else if (item.sinal && FECHAM.includes(item.sinal) && abertos.length) {
        const dentro = (pilha.pop() as Item[]).slice(1);
        const abre = abertos.pop() as string;
        const partes: Item[][] = [[]];
        for (const i of dentro) if (i.sinal === "|") partes.push([]); else partes[partes.length - 1].push(i);
        const inteiro = nos(dentro);
        const alta = alto(inteiro);
        pilha[pilha.length - 1].push({
          nos: !alta ? [...pecasDoTexto([{ texto: abre, alfabeto: "italico" }], this.leitura), ...inteiro, ...item.nos] : [partes.length === 2 ? this.entre(abre, item.sinal, partes.map(nos), ["|"]) : this.entre(abre, item.sinal, [inteiro], [])],
        });
      } else pilha[pilha.length - 1].push(item);
    }
    // A chave que não fecha, na frente de um sistema.
    while (pilha.length > 1) {
      const [abre, ...dentro] = pilha.pop() as Item[];
      const sinal = abertos.pop() as string;
      const cheios = dentro.filter((i) => i.sinal !== "");
      const [so] = cheios[0]?.nos ?? [];
      const tabela = cheios[0]?.nos.length === 1 && so.tipo === "matriz" && !so.borda[0] && !so.borda[1] ? so : null;
      const fechouVazio = dentro[dentro.length - 1]?.sinal === "";
      const depois = pilha[pilha.length - 1];
      if (tabela) depois.push({ nos: [this.entre(sinal, "", [[tabela]], [])] }, ...cheios.slice(1));
      else if (fechouVazio && alto(nos(cheios))) depois.push({ nos: [this.entre(sinal, "", [nos(cheios)], [])] });
      else depois.push({ nos: abre.nos }, ...dentro);
    }
    return this.barras(pilha[0]);
  }

  /** As barras que crescem, aos pares: `\left|…\right|`. */
  private barras(itens: Item[]): No[] {
    const saida: No[] = [];
    for (let i = 0; i < itens.length; i++) {
      const { sinal, nos } = itens[i];
      const fim = sinal && /[|‖]/.test(sinal) ? itens.findIndex((x, k) => k > i && x.sinal === sinal) : -1;
      const dentro = fim > 0 ? itens.slice(i + 1, fim).flatMap((x) => x.nos) : [];
      if (fim > 0 && dentro.length && alto(dentro)) {
        saida.push(this.entre(sinal as string, sinal as string, [dentro], []));
        i = fim;
      } else saida.push(...nos);
    }
    return saida;
  }

  private entre(abre: string, fecha: string, partes: No[][], meios: string[]): No {
    const [so] = partes[0];
    if (partes.length === 1 && partes[0].length === 1) {
      if (so.tipo === "matriz") {
        if (abre === "(" && fecha === ")" && this.semTraco.has(so)) return { tipo: "fracao", cima: so.linhas[0][0], baixo: so.linhas[1][0], combinacao: true };
        return tabelaEntre(abre, fecha, so);
      }
    }
    return { tipo: "cerca", abre, fecha, partes, meios };
  }
  /** As frações sem traço: entre parênteses, são a combinação (`\binom`). */
  private readonly semTraco = new WeakSet<No>();

  private peca(e: Element, nome: string, j: Jeito): No[] {
    const filhos = this.filhos(e);
    const de = (k: number, grande = false) => (filhos[k] ? this.lista([filhos[k]], { ...j, grande }) : []);
    const limite = (k: number) => linhasDoLimite(de(k));
    const exige = (n: number) => {
      if (filhos.length !== n) throw new NaoSeTraz(nome);
    };
    switch (nome) {
      case "mfrac": {
        exige(2);
        if (atributo(e, "bevelled") === "true") return [...soltas(de(0)), { tipo: "letra", letra: "/", alfabeto: "italico", sinal: true }, ...soltas(de(1))];
        if (/^0(?:\D|$)/.test(atributo(e, "linethickness"))) {
          const no: No = { tipo: "matriz", borda: ["", ""], linhas: [[de(0)], [de(1)]] };
          this.semTraco.add(no);
          return [no];
        }
        return [{ tipo: "fracao", cima: de(0), baixo: de(1) }];
      }
      case "msqrt":
        return [{ tipo: "raiz", dentro: this.lista(filhos, j) }];
      case "mroot": {
        exige(2);
        const grau = de(1);
        return [{ tipo: "raiz", dentro: de(0, j.grande), ...(grau.length ? { grau } : {}) }];
      }
      case "msub":
        exige(2);
        return indicesDoLado(de(0, j.grande), { desce: limite(1) }, j.grande);
      case "msup":
        exige(2);
        return indicesDoLado(de(0, j.grande), { sobe: limite(1) }, j.grande);
      case "msubsup":
        exige(3);
        return indicesDoLado(de(0, j.grande), { desce: limite(1), sobe: limite(2) }, j.grande);
      case "munder":
      case "mover":
        exige(2);
        return this.emVolta(e, filhos, nome === "mover" ? "cima" : "baixo", j);
      case "munderover": {
        exige(3);
        return comLimite(comLimite(de(0, j.grande), "baixo", limite(1), j.grande), "cima", limite(2), j.grande);
      }
      case "mmultiscripts":
        return this.dosDoisLados(filhos, j);
      case "mtable":
        return [this.tabela(e, filhos, j)];
      case "mfenced": {
        const [abre, fecha] = [atributo(e, "open") || (temAtributo(e, "open") ? "" : "("), atributo(e, "close") || (temAtributo(e, "close") ? "" : ")")];
        const separadores = temAtributo(e, "separators") ? [...atributo(e, "separators").replace(/\s/g, "")] : [","];
        const dentro = filhos.flatMap((f, k) => [...(k && separadores.length ? pecasDoTexto([{ texto: separadores[Math.min(k - 1, separadores.length - 1)], alfabeto: "italico" }], this.leitura) : []), ...this.lista([f], j)]);
        const [a, b] = [abre, fecha].map((c) => (c ? DE_CRESCER.get(c) : ""));
        if (a === undefined || b === undefined) throw new NaoSeTraz("parêntese");
        if (alto(dentro) || !a !== !b) return [this.entre(a, b, [dentro], [])];
        const parentese = (c: string) => (/[|‖]/.test(c) ? [{ tipo: "sinal", sinal: c, papel: "letra" } as No] : c ? pecasDoTexto([{ texto: c, alfabeto: "italico" }], this.leitura) : []);
        return [...parentese(a), ...dentro, ...parentese(b)];
      }
      case "menclose":
        return [this.envolta(atributo(e, "notation"), this.lista(filhos, j))];
      case "mphantom":
        return [{ tipo: "esconder", largura: true, altura: true, dentro: this.lista(filhos, j) }];
      default:
        throw new NaoSeTraz(nome);
    }
  }

  /** Uma coisa em cima ou embaixo da outra: o acento, o traço, a chave, o limite. */
  private emVolta(e: Element, [base, marca]: Element[], onde: "cima" | "baixo", j: Jeito): No[] {
    const dentro = this.lista([base], j);
    const so = umSo(marca);
    const sinal = so && nomeDe(so) !== "mtext" ? letrasDe(so) : "";
    if (sinal && [...sinal].length <= 3) {
      if (ladoDaChave(sinal) === onde) return [{ tipo: "chave", onde, sinal, dentro }];
      if (onde === "baixo" && /^[_―‾¯ˉ\u0332\u0305]$/.test(sinal)) return [{ tipo: "traco", onde, dentro }];
      const pedido = atributo(e, "accent") === "true" || (so && atributo(so, "accent") === "true");
      const [b] = dentro;
      const letra = !(dentro.length === 1 && (b.tipo === "sinal" || b.tipo === "seta" || b.tipo === "funcao"));
      if (onde === "cima" && letra && ehAcento(sinal) && (pedido || !/^[∘°.\-−∼_]$/.test(sinal))) return [acentuado(sinal, dentro)];
    }
    return comLimite(dentro, onde, linhasDoLimite(this.lista([marca], { ...j, grande: false })), j.grande);
  }

  /** Índices dos dois lados: o número de massa e o atômico antes do símbolo. */
  private dosDoisLados([base, ...outros]: Element[], j: Jeito): No[] {
    if (!base) throw new NaoSeTraz("mmultiscripts");
    const meio = outros.findIndex((f) => nomeDe(f) === "mprescripts");
    const [depois, antes] = meio < 0 ? [outros, []] : [outros.slice(0, meio), outros.slice(meio + 1)];
    const pares = (es: Element[]) => {
      const [desce, sobe] = [0, 1].map((r) => es.filter((_, k) => k % 2 === r).flatMap((f) => this.lista([f], { ...j, grande: false })));
      return { ...(sobe.length ? { sobe } : {}), ...(desce.length ? { desce } : {}) };
    };
    const [a, d] = [pares(antes), pares(depois)];
    const letra = this.lista([base], j);
    return [...(a.sobe || a.desce ? comIndices([], a) : []), ...(d.sobe || d.desce ? comIndices(letra, d) : letra)];
  }

  private envolta(notacao: string, dentro: No[]): No {
    const quais = new Set(notacao.split(/\s+/).filter(Boolean));
    const [sobe, desce] = [quais.delete("updiagonalstrike"), quais.delete("downdiagonalstrike")];
    let nos: No[] = sobe || desce ? [{ tipo: "riscar", como: sobe && desce ? "xis" : sobe ? "sobe" : "desce", dentro }] : dentro;
    if (quais.delete("top")) nos = [{ tipo: "traco", onde: "cima", dentro: nos }];
    if (quais.delete("bottom")) nos = [{ tipo: "traco", onde: "baixo", dentro: nos }];
    if (quais.delete("box") || quais.delete("roundedbox")) nos = [{ tipo: "caixa", dentro: nos }];
    if (quais.size || nos === dentro) throw new NaoSeTraz("borda");
    return umaPeca(nos) as No;
  }

  private tabela(e: Element, filas: Element[], j: Jeito): Matriz {
    const grande = atributo(e, "displaystyle") === "true";
    // A equação numerada do KaTeX: a fórmula no meio, e o número na última célula.
    const [unica] = filas;
    const quatro = filas.length === 1 ? this.filhos(unica) : [];
    if (quatro.length === 4 && atributo(e, "width") === "100%" && atributo(quatro[0], "width") === "50%") {
      this.numeros = [numeroEscrito(letrasDe(quatro[3]))];
      return { tipo: "matriz", borda: ["", ""], linhas: [[this.lista(this.filhos(quatro[1]), j)]] };
    }
    const linhas: No[][][] = [];
    const lados: (string | undefined)[] = [];
    const daTabela = atributo(e, "columnalign").split(/\s+/).filter(Boolean);
    const numeros: (string | undefined)[] = [];
    for (const fila of filas) {
      const comNumero = nomeDe(fila) === "mlabeledtr";
      const celulas = this.filhos(fila).filter((c) => !/\b(?:mtr-glue|mml-eqn-num)\b/.test(atributo(c, "class")));
      const numero = comNumero ? celulas.shift() : undefined;
      numeros.push(numero && numeroEscrito(letrasDe(numero)));
      const daFila = atributo(fila, "columnalign").split(/\s+/).filter(Boolean);
      linhas.push(
        celulas.map((c, k) => {
          const estilo = /text-align\s*:\s*(left|right|center)/.exec(atributo(c, "style"))?.[1] ?? /columnalign-(l|r|c)\b/.exec(atributo(c, "class"))?.[1];
          const lado = atributo(c, "columnalign") || estilo || daFila[k] || daFila[daFila.length - 1];
          if (lado && nomeDe(c) === "mtd") lados[k] ??= lado;
          const conta = (daTabela[0] ?? lado ?? "").startsWith("r");
          return this.lista(this.filhos(c), { ...j, grande: grande || (conta && j.grande) });
        }),
      );
    }
    if (!linhas.length || filas.some((f) => !/^m(?:labeled)?tr$/.test(nomeDe(f)))) throw new NaoSeTraz("tabela");
    if (numeros.some(Boolean)) this.numeros = numeros;
    // A última linha vazia é um `\\` que sobrou.
    while (linhas.length > 1 && linhas[linhas.length - 1].every((c) => !c.length)) linhas.pop();
    const quantas = Math.max(...linhas.map((l) => l.length));
    const colunas = Array.from({ length: quantas }, (_, k): "l" | "c" | "r" => {
      const lado = (lados[k] ?? daTabela[k] ?? daTabela[daTabela.length - 1] ?? "c")[0];
      return lado === "l" || lado === "r" ? lado : "c";
    });
    const riscos = (nome: string, n: number) => {
      const quais = atributo(e, nome).split(/\s+/).filter(Boolean);
      return Array.from({ length: Math.max(n - 1, 0) }, (_, k) => k + 1).filter((k) => /solid|dashed/.test(quais[k - 1] ?? quais[quais.length - 1] ?? ""));
    };
    const [tracos, filetes] = [riscos("columnlines", quantas), riscos("rowlines", linhas.length)];
    const comColunas = colunas.some((c) => c !== "c") || tracos.length > 0;
    return { tipo: "matriz", borda: ["", ""], linhas, ...(comColunas ? { colunas } : {}), ...(tracos.length ? { tracos } : {}), ...(filetes.length ? { filetes } : {}) };
  }
}

/** Saem os espaços que se anulam e os que a página põe em volta de um sinal, porque o navegador não os põe. */
function comOsEspacos(nos: readonly No[]): No[] {
  const saida: No[] = [];
  for (const no of nos) {
    const ultimo = saida[saida.length - 1];
    if (no.tipo === "espaco" && ultimo?.tipo === "espaco" && no.em * ultimo.em < 0) saida[saida.length - 1] = { tipo: "espaco", em: ultimo.em + no.em };
    else saida.push(no);
  }
  const larga = (n: No | undefined, em: number) => n?.tipo === "espaco" && Math.abs(n.em - em) < 0.02;
  const proprio = (n: No | undefined) => n?.tipo === "sinal" && (n.sinal === "mod" || /[⟹⟸⟺]/.test(n.sinal));
  return saida
    .map((n, i): No => (n.tipo === "sinal" && n.sinal === ":" && larga(saida[i + 1], 6 / 18) ? { tipo: "sinal", sinal: ":", papel: "pontuacao" } : n))
    .filter((n, i, todas) => {
      if (n.tipo !== "espaco") return true;
      const [antes, depois] = [todas[i - 1], todas[i + 1]];
      if (Math.abs(n.em) < 0.001) return false;
      if ((proprio(antes) || proprio(depois)) && n.em < 0.34) return false;
      const colon = (x: No | undefined) => x?.tipo === "sinal" && x.sinal === ":" && x.papel === "pontuacao";
      return !(colon(antes) && larga(n, 6 / 18)) && !(colon(depois) && larga(n, -1 / 18));
    });
}

/** As colunas "à direita, à esquerda…" são as de uma conta. O `eqnarray` antigo tem o "=" numa coluna só dele. */
function emConta(n: Matriz): No {
  const colunas = (n.colunas ?? []).join("");
  if (deConta(n.colunas ?? [])) return { tipo: "contas", alinhada: true, linhas: n.linhas };
  if (/^rcl?$/.test(colunas)) return { tipo: "contas", alinhada: true, linhas: n.linhas.map(([a, ...resto]) => [a ?? [], resto.flat()]) };
  return n;
}

/** "(mod n)", que o LaTeX escreve com `\\pmod`, com o espaço dele. */
function comOModulo(nos: No[]): No[] {
  const k = nos.findIndex((n, i) => n.tipo === "sinal" && n.sinal === "(" && nos[i + 1]?.tipo === "sinal" && (nos[i + 1] as { sinal: string }).sinal === "mod");
  const fim = k < 0 ? -1 : nos.findIndex((n, i) => i > k && n.tipo === "sinal" && n.sinal === ")");
  if (fim < 0) return nos;
  const antes = nos.slice(0, k);
  if (antes[antes.length - 1]?.tipo === "espaco") antes.pop();
  return [...antes, { tipo: "modulo", comParenteses: true, dentro: nos.slice(k + 2, fim) }, ...comOModulo(nos.slice(fim + 1))];
}

const temAtributo = (e: Element, nome: string): boolean => Array.from(e.attributes).some((a) => a.name.toLowerCase() === nome);

/** O único elemento de um lugar, por dentro dos grupos. */
function umSo(e: Element): Element | null {
  if (/^m(?:row|style|padded)$/.test(nomeDe(e))) return e.children.length === 1 ? umSo(e.children[0]) : null;
  return e;
}

/** O código que a página traz junto da fórmula. */
function anotacaoEmTex(math: Element): string | undefined {
  for (const a of Array.from(math.getElementsByTagName("*"))) if (nomeDe(a) === "annotation" && /^(?:application\/x-(?:la)?tex|text\/x-latex|latex|tex)$/.test(atributo(a, "encoding"))) return a.textContent ?? undefined;
  return undefined;
}

/** O tamanho que envolve a fórmula inteira. */
function porDentro(es: Element[]): { es: Element[]; grande?: boolean } {
  let grande: boolean | undefined;
  for (;;) {
    const cheios = es.filter((e) => !/^annotation/.test(nomeDe(e)));
    const [so] = cheios;
    if (cheios.length !== 1 || !/^(?:mrow|mstyle|semantics)$/.test(nomeDe(so))) return { es, ...(grande === undefined ? {} : { grande }) };
    const pedido = nomeDe(so) === "mstyle" ? atributo(so, "displaystyle") : "";
    if (pedido) grande = pedido === "true";
    if (atributo(so, "mathvariant")) return { es, ...(grande === undefined ? {} : { grande }) };
    es = nomeDe(so) === "semantics" ? Array.from(so.children).slice(0, 1) : Array.from(so.children);
  }
}

/** A equação de uma página em código. `propria`: ela ocupa a linha. Null: não há como trazê-la, e a pessoa vê o texto. */
export function doMathml(math: Element, { propria = false } = {}): EquacaoDeFora | null {
  const tex = anotacaoEmTex(math);
  const pronta = tex === undefined ? null : doTex(tex, { daPagina: true });
  if (pronta) return pronta;
  const leitor = new LeitorDoMathml();
  try {
    const { es, grande } = porDentro(Array.from(math.children));
    let nos = leitor.lista(es, { grande: grande ?? propria });
    // A tabela de uma célula só é o jeito da página de pôr a equação no lugar.
    const [so] = nos;
    if (nos.length === 1 && so.tipo === "matriz" && !so.borda[0] && !so.borda[1] && so.linhas.length === 1 && so.linhas[0].length === 1) [[nos]] = so.linhas;
    const eq = emCodigo(propria || nos.some((n) => n.tipo === "contas") ? daLinha(nos) : nos, leitor.leitura);
    if (!eq || !leitor.numeros.some(Boolean)) return eq;
    return leitor.numeros.length === 1 ? { ...eq, numero: leitor.numeros[0] } : { ...eq, numeros: leitor.numeros };
  } catch (e) {
    if (e instanceof NaoSeTraz) return null;
    throw e;
  }
}

/** O texto da equação, para mostrar quando ela não veio: o código que a página traz, ou as letras dela. */
export function textoDoMathml(math: Element): string {
  const tex = anotacaoEmTex(math);
  if (tex?.trim()) return tex.replace(/\s+/g, " ").trim();
  const letras: string[] = [];
  const andar = (e: Element) => {
    if (/^annotation/.test(nomeDe(e))) return;
    if (!e.children.length) letras.push(letrasDe(e));
    else for (const f of Array.from(e.children)) andar(f);
  };
  andar(math);
  return letras.join(" ").replace(/[\u2061-\u2064\u200b]/g, "").replace(/\s+/g, " ").trim();
}
