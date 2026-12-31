// A peça do HTML da porta de entrada (16a): lê o que o Word, o Google Docs, o LibreOffice e uma página
// da web põem na área de transferência (tudo chega como HTML) e o arquivo .html, e entrega a forma
// comum (forma.ts). Vem a estrutura, e não a aparência.
//
// Cada programa escreve o HTML do seu jeito (os exemplos de verdade estão em testes/colar/):
// - **o Word** não usa <ul>/<ol>: o item de lista é um parágrafo com `mso-list:l0 level2 lfo1` no estilo,
//   e o marcador vem entre os comentários condicionais `<![if !supportLists]>` … `<![endif]>`. O título
//   pode vir como <h1> ou como um estilo com `mso-outline-level` (no próprio parágrafo ou na folha de
//   estilos do alto). A nota é um par de links (`#_ftn1` no texto, `#_ftnref1` na nota, no fim, num
//   `div` com `mso-element:footnote`); o comentário fica num `div` com `mso-element:comment-list`; a caixa
//   de texto é um `div` com `v:shape`; a imagem aponta para um arquivo temporário do computador de quem
//   copiou (`file:///…/clip_image001.png`), que a página não consegue ler;
// - **o Google Docs** embrulha tudo num `<b style="font-weight:normal">` e marca o negrito e o itálico no
//   estilo de cada <span>; as listas são <ul>/<ol>, e o nível vem em `aria-level`;
// - **o LibreOffice** escreve as notas como `sdfootnote` (o mesmo par de links) e as listas de dentro às
//   vezes direto dentro da lista de fora;
// - **a equação** (R27b) vem do Word escondida num comentário (`[if gte msEquation 12]`), ao lado da imagem dela, e das páginas em
//   MathML, visível ou escondido, com a imagem ou o desenho do lado (a Wikipédia, o KaTeX, o MathJax): só uma das duas entra;
// - **uma página da web** traz <h1>…<h6>, <p>, <blockquote>, <ul>, <table>, <figure> com <figcaption>.
//
// A nota de qualquer um deles é achada pelo par de links: o número no texto aponta para a nota, e a nota
// aponta de volta para o número (o mesmo jeito do Word, do LibreOffice, do Google Docs, do Pandoc e da
// Wikipédia).
//
// Precisa do DOMParser (o do navegador, ou o do jsdom nos testes).

import { linguagemDeFora } from "../../codigo/linguagens";
import { doTex, type EquacaoDeFora } from "../../equacoes/de-fora";
import { doMathml, textoDoMathml } from "../../equacoes/do-mathml";
import { doWord, nomeDoElemento, textoDoWord } from "../../equacoes/do-word";
import { equacoesDaTabela, legendaDeTabela, numeroDoLado } from "./equacoes";
import { comecoDoTexto, textoCorrido, type AvisoDeFora, type BlocoDeFora, type CelulaDeFora, type DocumentoDeFora, type ImagemDeFora, type ItemDeFora, type MarcaDeFora, type PedacoDeFora } from "./forma";

export interface OpcoesDoHtml {
  /**
   * O HTML é um arquivo inteiro (e não um trecho colado): numa página com um texto principal marcado
   * (<main> ou <article>), só ele entra, e a conferência diz que o resto da página (os menus, o
   * rodapé) ficou de fora.
   */
  arquivo?: boolean;
}

/** Elementos que nunca têm texto do trabalho. */
const IGNORADOS = new Set(["head", "title", "meta", "link", "style", "script", "template", "noscript", "base", "input", "button", "select", "textarea", "option", "datalist", "canvas", "map", "area", "colgroup", "col", "source", "track", "param", "wbr"]);
/** Elementos sem texto do trabalho que não entram, mas a pessoa precisa saber. */
const SEM_LUGAR: Record<string, string> = {
  iframe: "Conteúdo de outra página (vídeo, mapa…)",
  video: "Vídeo",
  audio: "Áudio",
  object: "Conteúdo incorporado",
  embed: "Conteúdo incorporado",
  svg: "Desenho",
};
/**
 * O que as páginas põem em volta de uma fórmula: a Wikipédia, o KaTeX e o MathJax (de todas as versões). Cada um deles a traz mais
 * de uma vez (o desenho, o MathML para os leitores de tela, uma imagem de reserva), às vezes escondida: ela se lê uma vez só.
 */
const EM_VOLTA_DA_FORMULA = ".katex-display, .katex, mjx-container, .MathJax_Display, .MathJax_SVG_Display, .MathJax, .MathJax_SVG, .mwe-math-element";
const FORMULA_EM_LINHA_PROPRIA = '.katex-display, mjx-container[display="true"], .MathJax_Display, .MathJax_SVG_Display, math[display="block"], math[mode="display"], .mwe-math-element-block, .mwe-math-fallback-image-display';
/** A imagem que a Wikipédia põe no lugar da fórmula, com o código dela no texto alternativo. */
const codigoDaImagem = (el: Element): string | null => {
  const alt = el.tagName === "IMG" ? (el.getAttribute("alt") ?? "").trim() : "";
  return alt && (/\bmwe-math-fallback/.test(el.className) || /^\{\\(?:display|text)style\b/.test(alt)) ? alt : null;
};
const ehDeFormula = (el: Element): boolean => el.tagName.toLowerCase() === "math" || el.matches(EM_VOLTA_DA_FORMULA) || codigoDaImagem(el) !== null;

/** Elementos de bloco: começam um bloco novo e terminam o de antes. */
const DE_BLOCO = new Set([
  "address", "article", "aside", "blockquote", "body", "center", "dd", "details", "dialog", "div", "dl", "dt", "fieldset", "figcaption", "figure",
  "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "li", "main", "menu", "nav", "ol", "p", "pre", "section", "summary", "table", "ul",
]);

/** A folha de estilos do Word: o que cada classe de parágrafo é. */
interface Estilos {
  nivel: Map<string, number>;
  citacao: Set<string>;
  lista: Set<string>;
}

/** Lê HTML e entrega a forma comum. */
export function lerHtml(html: string, opcoes: OpcoesDoHtml = {}): DocumentoDeFora {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return new LeitorDeHtml(doc, opcoes).ler();
}

/** O HTML veio de uma planilha (Excel, Calc, Google Planilhas)? Então o Apud cola como hoje (a grade). */
export function ehDePlanilha(html: string): boolean {
  return (
    /<meta[^>]+content=["']?Excel\.Sheet/i.test(html) ||
    /urn:schemas-microsoft-com:office:excel/i.test(html) ||
    /google-sheets-html-origin|data-sheets-value/i.test(html) ||
    /<td[^>]*\s(sdval|sdnum)=/i.test(html)
  );
}

/** Um item de lista antes de virar árvore: o nível (1 é o de fora) e os parágrafos. */
interface ItemPlano {
  nivel: number;
  numerada: boolean;
  paragrafos: PedacoDeFora[][];
  /** Os códigos que estavam no item (R27d-1): a lista se parte neles. */
  codigos?: BlocoDeFora[];
}

class LeitorDeHtml {
  private avisos: AvisoDeFora[] = [];
  /** Os avisos do bloco que está sendo lido: ganham o "perto" quando o bloco termina. */
  private avisosDoBloco: AvisoDeFora[] = [];
  private estilos: Estilos;
  /** O número da nota no texto → o lugar do texto da nota. */
  private notas = new Map<Element, Element>();
  /** Os lugares das notas e dos comentários: lidos à parte, nunca no texto. */
  private foraDoTexto = new Set<Element>();
  /** Os links de volta, de dentro da nota para o número (não entram no texto da nota). */
  private linksDeVolta = new Set<Element>();
  /** Dentro de uma célula de tabela (a figura não cabe ali). */
  private naCelula = 0;

  constructor(
    private doc: Document,
    private opcoes: OpcoesDoHtml,
  ) {
    this.estilos = lerEstilos(doc);
  }

  ler(): DocumentoDeFora {
    this.limparComentariosCondicionais();
    this.acharComentarios();
    this.acharNotas();
    const raiz = this.raiz();
    const blocos = this.blocos(raiz);
    return { blocos, avisos: this.avisos };
  }

  // -------------------------------------------------------------------------
  // Antes de ler

  /** Numa página inteira com <main> ou <article>, só o texto principal; o resto vai para a conferência. */
  private raiz(): Element {
    const corpo = this.doc.body ?? this.doc.documentElement;
    if (!this.opcoes.arquivo) return corpo;
    for (const seletor of ["main", "article", "[role=main]"]) {
      const achados = corpo.querySelectorAll(seletor);
      if (achados.length === 1) {
        const principal = achados[0];
        const total = (corpo.textContent ?? "").replace(/\s+/g, "").length;
        const dentro = (principal.textContent ?? "").replace(/\s+/g, "").length;
        // As notas da página às vezes ficam fora do texto principal: elas continuam valendo.
        if (total - dentro > 0) this.avisos.push({ grupo: "naoVeio", rotulo: "O resto da página, fora do texto principal (menus, rodapé)" });
        return principal;
      }
    }
    return corpo;
  }

  /**
   * Os comentários condicionais do Word (`<![if !supportLists]>` … `<![endif]>`): o marcador da lista sai
   * do texto (e fica guardado no parágrafo, para saber se a lista é numerada); no título, o número
   * fica, como escrito ("1.1 Contexto"); a quebra de linha repetida sai. A equação vem num comentário (`[if gte msEquation 12]`),
   * que os navegadores não leem, com uma imagem dela ao lado para eles: fica a equação, e a imagem só vira um aviso sem ela (R27b).
   */
  private limparComentariosCondicionais() {
    const comentarios: Comment[] = [];
    const andar = this.doc.createTreeWalker(this.doc, 128 /* NodeFilter.SHOW_COMMENT */);
    for (let n = andar.nextNode(); n; n = andar.nextNode()) comentarios.push(n as Comment);
    for (const c of comentarios) {
      if (!c.parentNode) continue;
      const equacao = /^\[if gte msEquation \d+\]>([\s\S]*?)(?:<!\[endif\])?$/.exec(c.data)?.[1];
      if (equacao !== undefined) {
        const lugar = this.doc.createElement("span");
        lugar.setAttribute("data-apud-equacao", String(this.doWord.push(equacao) - 1));
        c.replaceWith(lugar);
        continue;
      }
      const condicao = /^\s*\[if ([^\]]+)\]\s*$/.exec(c.data)?.[1]?.trim();
      if (!condicao) continue;
      const faixa: ChildNode[] = [];
      let fim: ChildNode | null = null;
      for (let s = c.nextSibling; s; s = s.nextSibling) {
        if (s.nodeType === 8 && /^\s*\[endif\]\s*$/.test((s as Comment).data)) {
          fim = s;
          break;
        }
        faixa.push(s);
      }
      if (!fim) continue;
      if (condicao === "!supportLists") {
        const marcador = faixa.map((s) => s.textContent ?? "").join("").replace(/[\s ]+/g, " ").trim();
        const bloco = c.parentElement?.closest("p, li, h1, h2, h3, h4, h5, h6, div");
        if (bloco && this.nivelDoTitulo(bloco)) {
          faixa.forEach((s) => s.remove());
          if (marcador) c.replaceWith(this.doc.createTextNode(`${marcador} `));
        } else {
          faixa.forEach((s) => s.remove());
          bloco?.setAttribute("data-apud-marcador", marcador);
        }
      } else if (condicao === "!supportLineBreakNewLine" || condicao === "!supportEmptyParas") {
        faixa.forEach((s) => s.remove());
      } else if (condicao === "!msEquation") {
        faixa.forEach((s) => s.remove());
        let antes = c.previousSibling;
        while (antes && !(antes.textContent ?? "").trim() && !(antes.nodeType === 1 && ((antes as Element).hasAttribute("data-apud-equacao") || (antes as Element).querySelector("[data-apud-equacao]")))) antes = antes.previousSibling;
        if (!antes || (antes.textContent ?? "").trim()) {
          const aviso = this.doc.createElement("span");
          aviso.setAttribute("data-apud-equacao", "");
          c.replaceWith(aviso);
        }
      }
      c.remove();
      fim.remove();
    }
  }

  /** As equações que o Word escondeu nos comentários, na ordem. */
  private doWord: string[] = [];

  /** A fórmula de um elemento da página, ou o aviso com o que deu para ler dela. */
  private formula(el: Element): PedacoDeFora[] {
    const math = el.tagName.toLowerCase() === "math" ? el : el.querySelector("math");
    const propria = !!el.closest(FORMULA_EM_LINHA_PROPRIA) || !!math?.matches(FORMULA_EM_LINHA_PROPRIA) || !!el.querySelector(FORMULA_EM_LINHA_PROPRIA);
    const imagem = [el, ...Array.from(el.querySelectorAll("img"))].map(codigoDaImagem).find((x) => x !== null);
    const guardado = [el, ...Array.from(el.querySelectorAll("[data-mathml]"))].map((e) => e.getAttribute("data-mathml")).find(Boolean);
    const doMathJax = guardado ? this.doc.createElement("template") : null;
    if (doMathJax) doMathJax.innerHTML = guardado!;
    const lido = math ?? doMathJax?.content.querySelector("math");
    // O MathJax 2 deixa o código num <script> depois do desenho.
    let ao = el.nextElementSibling;
    while (ao && !/^math\/tex/.test(ao.getAttribute("type") ?? "") && ao.matches(EM_VOLTA_DA_FORMULA)) ao = ao.nextElementSibling;
    const script = !lido && /^math\/tex/.test(ao?.getAttribute("type") ?? "") ? (ao!.textContent ?? "") : null;
    const tex = imagem ?? script;
    const achada: EquacaoDeFora | null = (lido ? doMathml(lido, { propria }) : null) ?? (tex ? doTex(tex, { daPagina: true }) : null);
    if (achada) return [{ tipo: "formula", ...achada, ...(propria ? { propria: true } : {}) }];
    const detalhe = (lido && textoDoMathml(lido)) || tex || (el.textContent ?? "").replace(/\s+/g, " ").trim() || el.getAttribute("aria-label") || el.querySelector("[aria-label]")?.getAttribute("aria-label")?.trim();
    // Só o desenho (o MathJax em SVG, sem o MathML do lado) também se avisa: quem lê o texto precisa saber que ali havia uma fórmula.
    this.avisar({ grupo: "naoVeio", rotulo: "Equação", ...(detalhe ? { detalhe } : {}) });
    return [];
  }

  /** A equação colada do Word (o XML dela, que o leitor da página mistura com as etiquetas do HTML). */
  private formulaDoWord(el: Element): PedacoDeFora[] {
    const xml = this.doWord[Number(el.getAttribute("data-apud-equacao") || -1)];
    if (xml === undefined) {
      this.avisar({ grupo: "naoVeio", rotulo: "Equação" });
      return [];
    }
    // No HTML, `<m:sty m:val="p"/>` não fecha a etiqueta, e o que vem depois entraria nela.
    const corpo = new DOMParser().parseFromString(xml.replace(/<([a-z][\w:]*)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/>/gi, "<$1$2></$1>"), "text/html").body;
    const todos = Array.from(corpo.querySelectorAll("*"));
    const equacoes = todos.filter((e) => nomeDoElemento(e) === "m:omath");
    const bloco = el.closest("p, li, div, td, h1, h2, h3, h4, h5, h6");
    const doLado = (bloco?.textContent ?? "").trim();
    const propria = todos.some((e) => nomeDoElemento(e) === "m:omathpara");
    const lida = doWord(equacoes, { propria: propria || (bloco?.querySelectorAll("[data-apud-equacao]").length === 1 && (!doLado || !!numeroDoLado(doLado))) });
    if (lida) return [{ tipo: "formula", ...lida, ...(propria ? { propria } : {}) }];
    const detalhe = equacoes.map(textoDoWord).join(" ").trim();
    this.avisar({ grupo: "naoVeio", rotulo: "Equação", ...(detalhe ? { detalhe } : {}) });
    return [];
  }

  /** Os pares de links das notas: o número no texto aponta para a nota, e a nota aponta de volta. */
  private acharNotas() {
    const porNome = new Map<string, Element>();
    for (const el of Array.from(this.doc.querySelectorAll("[id], a[name]"))) {
      for (const nome of [el.getAttribute("id"), el.getAttribute("name")]) if (nome && !porNome.has(nome)) porNome.set(nome, el);
    }
    for (const numero of Array.from(this.doc.querySelectorAll('a[href^="#"]'))) {
      // O link de dentro de uma nota já achada é o de volta, e não o número de outra nota.
      if (numero.classList.contains("msocomanchor") || [...this.foraDoTexto].some((lugar) => lugar.contains(numero))) continue;
      const destino = porNome.get(decodeURIComponent((numero.getAttribute("href") ?? "").slice(1)));
      // A nota vem depois do número, no fim do texto (em todos os programas).
      if (!destino || destino === numero || !(numero.compareDocumentPosition(destino) & 4 /* DOCUMENT_POSITION_FOLLOWING */)) continue;
      // Os nomes do número: o do próprio link e os de quem o embrulha (a Wikipédia põe o id no <sup>).
      const nomes = new Set<string>();
      for (let el: Element | null = numero, i = 0; el && i < 3; el = el.parentElement, i++) {
        for (const nome of [el.getAttribute("id"), el.getAttribute("name")]) if (nome) nomes.add(nome);
      }
      const volta = (a: Element) => a.tagName === "A" && nomes.has(decodeURIComponent((a.getAttribute("href") ?? "").replace(/^#/, "")));
      const voltas = volta(destino) ? [destino] : Array.from(destino.querySelectorAll('a[href^="#"]')).filter(volta);
      if (!voltas.length) continue;
      const lugar = volta(destino) ? lugarDaNota(destino) : destino;
      if (!lugar || lugar.contains(numero)) continue;
      this.notas.set(numero, lugar);
      this.foraDoTexto.add(lugar);
      voltas.forEach((v) => this.linksDeVolta.add(v));
    }
    // A lista das notas do Word e do LibreOffice (com a linha de cima) sai do texto inteira.
    for (const el of Array.from(this.doc.querySelectorAll("div[style]"))) {
      if (/mso-element:\s*(footnote|endnote)-list/i.test(el.getAttribute("style") ?? "")) this.foraDoTexto.add(el);
    }
  }

  /** Os comentários do Word: o texto de cada um vai para "não veio". */
  private acharComentarios() {
    for (const lista of Array.from(this.doc.querySelectorAll("div[style]"))) {
      if (!/mso-element:\s*comment-list/i.test(lista.getAttribute("style") ?? "")) continue;
      this.foraDoTexto.add(lista);
      for (const comentario of Array.from(lista.querySelectorAll(".msocomtxt"))) {
        const copia = comentario.cloneNode(true) as Element;
        copia.querySelectorAll("a.msocomoff, .MsoCommentReference").forEach((a) => a.remove());
        const texto = (copia.textContent ?? "").replace(/[\s ]+/g, " ").trim();
        const ancora = this.doc.querySelector(`a.msocomanchor[href="#${comentario.querySelector("a[name]")?.getAttribute("name") ?? ""}"]`);
        const perto = ancora ? comecoDoTexto(ancora.closest("p, li, h1, h2, h3, h4, h5, h6, td")?.textContent?.replace(/\[[A-Z]{1,4}\d+\]/g, "") ?? "") : undefined;
        this.avisos.push({ grupo: "naoVeio", rotulo: "Comentário", ...(texto ? { detalhe: texto } : {}), ...(perto ? { perto } : {}) });
      }
    }
  }

  // -------------------------------------------------------------------------
  // Os blocos

  /** O nível de título de um elemento (h1 a h6, ou o estilo do Word com nível de tópico); 0 se não é título. */
  private nivelDoTitulo(el: Element): number {
    const tag = el.tagName.toLowerCase();
    if (/^h[1-6]$/.test(tag)) return Number(tag[1]);
    const estilo = el.getAttribute("style") ?? "";
    const doEstilo = /mso-outline-level:\s*(\d)/i.exec(estilo)?.[1];
    if (doEstilo) return Number(doEstilo);
    for (const classe of Array.from(el.classList)) {
      const n = this.estilos.nivel.get(classe.toLowerCase());
      if (n) return n;
    }
    // O LibreOffice às vezes escreve <p role="heading" aria-level="2">.
    if (el.getAttribute("role") === "heading") return Number(el.getAttribute("aria-level")) || 1;
    return 0;
  }

  /** O nível do item de lista do Word (o parágrafo com `mso-list`); 0 se não é item. */
  private nivelDoItemDoWord(el: Element): number {
    const estilo = el.getAttribute("style") ?? "";
    const m = /mso-list:\s*l\d+\s+level(\d+)/i.exec(estilo);
    if (m) return Number(m[1]);
    if (/mso-list:\s*(none|skip)/i.test(estilo)) return 0;
    if (el.hasAttribute("data-apud-marcador") || Array.from(el.classList).some((c) => this.estilos.lista.has(c.toLowerCase()))) return 1;
    return 0;
  }

  private ehCitacao(el: Element): boolean {
    return Array.from(el.classList).some((c) => this.estilos.citacao.has(c.toLowerCase()));
  }

  /** Lê os blocos de dentro de um elemento: o texto solto entre blocos vira um parágrafo, como no navegador. */
  private blocos(pai: Element): BlocoDeFora[] {
    const saida: BlocoDeFora[] = [];
    let solto: PedacoDeFora[] = [];
    /** Os itens de lista em sequência (do Word, ou de listas vizinhas do Google Docs), até a lista acabar. */
    let lista: ItemPlano[] = [];
    let citacao: PedacoDeFora[][] = [];
    const fecharSolto = () => {
      if (solto.some((p) => p.tipo !== "texto" || p.texto.trim())) this.porBloco(saida, { tipo: "paragrafo", conteudo: aparar(solto) });
      else this.soltarAvisos(saida);
      solto = [];
    };
    const fecharLista = () => {
      this.porLista(saida, lista);
      lista = [];
    };
    const fecharCitacao = () => {
      if (citacao.length) this.porBloco(saida, { tipo: "citacaoLonga", paragrafos: citacao });
      citacao = [];
    };
    const fecharTudo = () => {
      fecharSolto();
      fecharLista();
      fecharCitacao();
    };

    for (const no of Array.from(pai.childNodes)) {
      if (no.nodeType === 3) {
        // O espaço entre os blocos não conta.
        if (solto.length || (no.textContent ?? "").trim()) solto.push(...this.emLinha(no, []));
        continue;
      }
      if (no.nodeType !== 1) continue;
      const el = no as Element;
      const tag = el.tagName.toLowerCase();
      if (this.foraDoTexto.has(el)) continue;
      if (ehDeFormula(el)) {
        fecharLista();
        fecharCitacao();
        solto.push(...this.emLinha(el, []));
        continue;
      }
      if (this.escondido(el)) continue;
      if (IGNORADOS.has(tag)) continue;
      // As listas vizinhas são uma lista só (o Google Docs e o LibreOffice põem cada nível numa lista própria).
      if (tag === "ul" || tag === "ol") {
        fecharSolto();
        fecharCitacao();
        lista.push(...this.itensDaLista(el, 0));
        continue;
      }
      // Um elemento de linha com blocos dentro (o <b> em volta de tudo do Google Docs) é só um embrulho.
      if (!DE_BLOCO.has(tag) && tag !== "img" && temBlocoDentro(el)) {
        fecharTudo();
        saida.push(...this.blocos(el));
        continue;
      }
      if (!DE_BLOCO.has(tag) && !(tag === "img" && this.naCelula === 0)) {
        if (lista.length || citacao.length) {
          if (!(el.textContent ?? "").trim() && !el.querySelector("img, [data-apud-equacao]") && !el.hasAttribute("data-apud-equacao")) continue;
          fecharLista();
          fecharCitacao();
        }
        solto.push(...this.emLinha(el, []));
        continue;
      }
      // O item de lista do Word: um parágrafo com `mso-list`.
      const nivelDoItem = tag === "p" || tag === "div" ? this.nivelDoItemDoWord(el) : 0;
      if (nivelDoItem && !this.nivelDoTitulo(el)) {
        fecharSolto();
        fecharCitacao();
        const marcador = el.getAttribute("data-apud-marcador") ?? "";
        lista.push({ nivel: nivelDoItem, numerada: marcadorNumerado(marcador), paragrafos: [this.conteudoDoBloco(el)] });
        continue;
      }
      if ((tag === "p" || tag === "div") && this.ehCitacao(el) && !temBlocoDentro(el)) {
        fecharSolto();
        fecharLista();
        citacao.push(this.conteudoDoBloco(el));
        continue;
      }
      fecharTudo();
      this.elementoDeBloco(el, tag, saida);
    }
    fecharTudo();
    return saida;
  }

  /** Põe o bloco na saída, com os avisos que ficaram esperando o lugar dele. */
  private porBloco(saida: BlocoDeFora[], b: BlocoDeFora) {
    saida.push(b);
    const perto = comecoDoTexto(textoDeBlocoDeFora(b));
    for (const a of this.avisosDoBloco) this.avisos.push({ ...a, ...(a.perto || !perto ? {} : { perto }) });
    this.avisosDoBloco = [];
    if (b.tipo !== "figura") this.soltarPendentes(saida);
  }

  /** Uma lista, partida nos códigos que há dentro dela. */
  private porLista(saida: BlocoDeFora[], itens: ItemPlano[]) {
    let grupo: ItemPlano[] = [];
    const fechar = () => {
      if (grupo.some((i) => i.paragrafos.length) || (grupo.length && !grupo.some((i) => i.codigos))) this.porBloco(saida, { tipo: "lista", numerada: grupo[0].numerada, itens: arvore(grupo) });
      grupo = [];
    };
    for (const item of itens) {
      grupo.push(item);
      if (!item.codigos) continue;
      fechar();
      for (const c of item.codigos) this.porBloco(saida, c);
    }
    fechar();
  }

  /** O código de um <pre> (R27d-1), linha por linha como a página o mostra; a linguagem vem da classe. */
  private codigo(pre: Element, saida: BlocoDeFora[], numerado = /\b(?:line-?numbers|linenums|numberSource|numberLines)\b/i.test(classesEmVolta(pre))) {
    const codigo = textoDoPre(pre);
    if (!codigo.trim()) return;
    const linguagem = linguagemDaPagina(pre);
    this.porBloco(saida, { tipo: "codigo", codigo, ...(linguagem ? { linguagem } : {}), ...(numerado ? { numerarLinhas: true } : {}) });
  }

  /** Os avisos de um bloco que não ficou (só tinha um vídeo, por exemplo): o lugar é depois do bloco de antes. */
  private soltarAvisos(saida: BlocoDeFora[]) {
    if (!this.avisosDoBloco.length) return;
    const antes = saida[saida.length - 1];
    const texto = antes ? textoDeBlocoDeFora(antes) : "";
    for (const a of this.avisosDoBloco) this.avisos.push({ ...a, ...(a.perto || !texto ? {} : { perto: `depois de “${comecoDoTexto(texto)}”` }) });
    this.avisosDoBloco = [];
    this.soltarPendentes(saida);
  }

  /** As figuras achadas no meio de um bloco entram logo depois dele. */
  private soltarPendentes(saida: BlocoDeFora[]) {
    const pendentes = this.pendentes;
    this.pendentes = [];
    for (const f of pendentes) this.porBloco(saida, f);
  }

  private avisar(a: AvisoDeFora) {
    this.avisosDoBloco.push(a);
  }

  private elementoDeBloco(el: Element, tag: string, saida: BlocoDeFora[]) {
    if (tag === "hr") return;
    if (tag === "table") return this.tabela(el as HTMLTableElement, saida);
    if (tag === "ul" || tag === "ol") {
      const itens = this.itensDaLista(el, 0);
      this.porLista(saida, itens);
      return;
    }
    if (tag === "img") return this.figura(el as HTMLImageElement, saida);
    if (tag === "figure") {
      const imagens = el.querySelectorAll("img");
      const legenda = el.querySelector("figcaption");
      if (imagens.length === 1 && !el.querySelector("table")) {
        const titulo = legenda ? this.conteudoDoBloco(legenda) : undefined;
        return this.figura(imagens[0] as HTMLImageElement, saida, titulo);
      }
    }
    if (tag === "blockquote") {
      let grupo: BlocoDeFora[] = [];
      const fechar = () => {
        const paragrafos = this.paragrafosDe(grupo);
        if (paragrafos.length) this.porBloco(saida, { tipo: "citacaoLonga", paragrafos });
        grupo = [];
      };
      for (const b of this.blocos(el)) {
        if (b.tipo !== "codigo") {
          grupo.push(b);
          continue;
        }
        fechar();
        this.porBloco(saida, b);
      }
      fechar();
      return;
    }
    if (tag === "pre") {
      this.codigo(el, saida);
      return;
    }
    // A caixa de texto do Word: o texto entra no lugar dela.
    if (el.hasAttribute("v:shape") || (tag === "div" && el.classList.contains("shape"))) {
      if ((el.textContent ?? "").trim()) this.avisos.push({ grupo: "simples", rotulo: "Caixa de texto (o texto entrou como parágrafo)", perto: comecoDoTexto(el.textContent ?? "") });
      saida.push(...this.blocos(el));
      return;
    }
    if (temBlocoDentro(el)) {
      saida.push(...this.blocos(el));
      return;
    }
    const nivel = this.nivelDoTitulo(el);
    const conteudo = this.conteudoDoBloco(el);
    if (!textoCorrido(conteudo) && !conteudo.some((p) => p.tipo === "nota" || p.tipo === "formula")) {
      this.soltarAvisos(saida);
      this.soltarPendentes(saida);
      return;
    }
    if (nivel) {
      this.porBloco(saida, { tipo: "titulo", nivel, conteudo });
      return;
    }
    if (/\bMso(Title|Subtitle)\b/.test(el.getAttribute("class") ?? "") && textoCorrido(conteudo)) {
      this.avisar({ grupo: "simples", rotulo: "Título do documento (entrou como parágrafo; o título do trabalho vai nos Dados)", detalhe: textoCorrido(conteudo) });
    }
    this.porBloco(saida, { tipo: "paragrafo", conteudo });
  }

  /** Os parágrafos de uns blocos (a citação longa): títulos e listas viram parágrafos. */
  private paragrafosDe(blocos: readonly BlocoDeFora[]): PedacoDeFora[][] {
    const paragrafos: PedacoDeFora[][] = [];
    for (const b of blocos) {
      if (b.tipo === "paragrafo" || b.tipo === "titulo") paragrafos.push(b.conteudo);
      else if (b.tipo === "citacaoLonga") paragrafos.push(...b.paragrafos);
      else if (b.tipo === "lista") paragrafos.push(...b.itens.flatMap(paragrafosDoItem));
      else if (b.tipo === "tabela") paragrafos.push(...b.linhas.flatMap((l) => l.flatMap((c) => c.conteudo)));
      // A figura não cabe na citação: entra logo depois dela.
      else this.pendentes.push(b);
    }
    return paragrafos;
  }

  /** O conteúdo de um bloco que só tem texto (o parágrafo, o título, a legenda). */
  private conteudoDoBloco(el: Element): PedacoDeFora[] {
    return aparar(this.emLinha(el, []));
  }

  /** Os itens de uma lista, já com o nível (as listas de dentro, um nível abaixo). */
  private itensDaLista(lista: Element, nivelDeFora: number): ItemPlano[] {
    const numerada = lista.tagName.toLowerCase() === "ol";
    const itens: ItemPlano[] = [];
    /** O último item desta lista (e não de uma lista de dentro). */
    let ultimoItemDaLista: ItemPlano | null = null;
    for (const filho of Array.from(lista.children)) {
      const tag = filho.tagName.toLowerCase();
      if (this.escondido(filho) || this.foraDoTexto.has(filho)) continue;
      if (tag === "ul" || tag === "ol") {
        // O LibreOffice põe a lista de dentro direto na de fora (às vezes sem nenhum item antes: um nível a mais).
        const anterior = ultimoItemDaLista;
        itens.push(...this.itensDaLista(filho, anterior ? anterior.nivel : nivelDeFora + 1));
        continue;
      }
      if (tag !== "li") continue;
      const aria = Number(filho.getAttribute("aria-level"));
      const nivel = aria > 0 ? aria : nivelDeFora + 1;
      const item: ItemPlano = { nivel, numerada, paragrafos: [] };
      itens.push(item);
      ultimoItemDaLista = item;
      // Fora as listas de dentro, o item é lido como um bloco: os parágrafos dele são os do item.
      const proprio = filho.cloneNode(true) as Element;
      const dentro = Array.from(filho.children).filter((c) => /^(ul|ol)$/i.test(c.tagName));
      Array.from(proprio.children)
        .filter((c) => /^(ul|ol)$/i.test(c.tagName))
        .forEach((c) => c.remove());
      for (const b of this.blocos(proprio)) {
        if (b.tipo === "paragrafo" || b.tipo === "titulo") item.paragrafos.push(b.conteudo);
        else if (b.tipo === "citacaoLonga") item.paragrafos.push(...b.paragrafos);
        else if (b.tipo === "lista") item.paragrafos.push(...b.itens.flatMap(paragrafosDoItem));
        else if (b.tipo === "tabela") item.paragrafos.push(...b.linhas.flatMap((l) => l.flatMap((c) => c.conteudo)));
        // O código parte a lista: ele fica no lugar dele, entre os itens (R27d-1).
        else if (b.tipo === "codigo") (item.codigos ??= []).push(b);
        // A figura não cabe no item: entra logo depois da lista.
        else this.pendentes.push(b);
      }
      for (const sub of dentro) itens.push(...this.itensDaLista(sub, nivel));
    }
    return itens;
  }

  private tabela(tabela: HTMLTableElement, saida: BlocoDeFora[]) {
    const linhas = Array.from(tabela.rows).filter((r) => r.closest("table") === tabela && !this.escondido(r));
    const celulas = linhas.map((r) => Array.from(r.cells));
    // A tabela de uma célula só (ou a que o Word usa para posicionar a caixa de texto) não é tabela: é uma caixa.
    if ((celulas.length === 1 && celulas[0].length === 1) || tabela.closest('[style*="vglayout"]')) {
      for (const celula of celulas.flat()) saida.push(...this.blocos(celula));
      return;
    }
    // Os números das linhas numa célula e o código na outra: é como muitas páginas mostram um código.
    const pres = celulas.length === 1 && celulas[0].length === 2 ? celulas[0].map((c) => c.querySelector("pre")) : [];
    if (pres[0] && pres[1] && /^\s*\d+(?:\s+\d+)*\s*$/.test(textoDoPre(pres[0]))) return this.codigo(pres[1], saida, true);
    this.naCelula++;
    const grade: CelulaDeFora[][] = celulas.map((linha) =>
      linha.map((td) => ({
        conteudo: this.paragrafosDaCelula(td),
        ...(td.colSpan > 1 ? { colunas: td.colSpan } : {}),
        ...(td.rowSpan > 1 ? { linhas: td.rowSpan } : {}),
      })),
    );
    this.naCelula--;
    const legenda = tabela.caption ? this.conteudoDoBloco(tabela.caption) : undefined;
    const equacoes = legenda?.length && legendaDeTabela(legenda) ? null : equacoesDaTabela(grade);
    if (equacoes) {
      for (const { formula } of equacoes) this.porBloco(saida, { tipo: "paragrafo", conteudo: [formula] });
      return;
    }
    let cabecalho: number | null = null;
    if (tabela.tHead) cabecalho = Array.from(tabela.tHead.rows).length;
    else {
      let n = 0;
      while (n < celulas.length && celulas[n].length && celulas[n].every((c) => c.tagName === "TH")) n++;
      if (n) cabecalho = n;
    }
    this.porBloco(saida, { tipo: "tabela", linhas: grade, cabecalho, ...(legenda && legenda.length ? { titulo: legenda } : {}) });
  }

  /** Os parágrafos de uma célula: o que não cabe numa célula do Apud (a lista, a tabela, a imagem) vira texto e é avisado. */
  private paragrafosDaCelula(td: Element): PedacoDeFora[][] {
    const paragrafos: PedacoDeFora[][] = [];
    const perto = comecoDoTexto(td.textContent ?? "");
    for (const b of this.blocos(td)) {
      if (b.tipo === "paragrafo" || b.tipo === "titulo") paragrafos.push(b.conteudo);
      else if (b.tipo === "citacaoLonga") paragrafos.push(...b.paragrafos);
      else if (b.tipo === "lista") {
        this.avisos.push({ grupo: "simples", rotulo: "Lista dentro de uma tabela (entrou como texto)", perto });
        paragrafos.push(...b.itens.flatMap(paragrafosDoItem));
      } else if (b.tipo === "tabela") {
        this.avisos.push({ grupo: "simples", rotulo: "Tabela dentro de uma tabela (entrou como texto)", perto });
        paragrafos.push(...b.linhas.flatMap((l) => l.flatMap((c) => c.conteudo)));
      } else if (b.tipo === "codigo") paragrafos.push(...linhasComoTexto(b.codigo));
    }
    return paragrafos;
  }

  private figura(img: HTMLImageElement, saida: BlocoDeFora[], titulo?: PedacoDeFora[]) {
    const src = img.getAttribute("src") ?? "";
    const descricao = (img.getAttribute("alt") ?? "").trim() || nomeDoEndereco(src);
    if (this.naCelula) {
      this.avisos.push({ grupo: "naoVeio", rotulo: "Imagem dentro de uma tabela", ...(descricao ? { detalhe: descricao } : {}) });
      return;
    }
    const imagem = imagemDoEndereco(src, img);
    const caminho = imagem ? null : caminhoDoArquivo(src);
    this.porBloco(saida, { tipo: "figura", ...(imagem ? { imagem } : {}), ...(caminho ? { caminho } : {}), ...(descricao ? { descricao } : {}), ...(titulo && titulo.length ? { titulo } : {}) });
  }

  private escondido(el: Element): boolean {
    const estilo = (el.getAttribute("style") ?? "").toLowerCase();
    return el.hasAttribute("hidden") || /display:\s*none|mso-hide:\s*all|visibility:\s*hidden/.test(estilo) || el.getAttribute("aria-hidden") === "true";
  }

  // -------------------------------------------------------------------------
  // O texto de dentro do bloco

  /**
   * O texto de um nó, com as marcas. Uma imagem no meio do texto (fora de uma célula) vira uma figura
   * logo depois do bloco dela (`pendentes`).
   */
  private emLinha(no: Node, marcas: MarcaDeFora[]): PedacoDeFora[] {
    if (no.nodeType === 3) {
      const texto = (no.textContent ?? "").replace(/[ \t\n\r\f]+/g, " ");
      const tamanho = texto.trim() ? tamanhoEscrito(no.parentElement) : null;
      return texto ? [{ tipo: "texto", texto, ...(marcas.length ? { marcas: [...marcas] } : {}), ...(tamanho ? { tamanho } : {}) }] : [];
    }
    if (no.nodeType !== 1) return [];
    const el = no as Element;
    const tag = el.tagName.toLowerCase();
    if (this.foraDoTexto.has(el)) return [];
    // Antes do que está escondido: a página esconde o MathML da fórmula, e mostra o desenho.
    if (ehDeFormula(el)) return this.formula(el);
    if (IGNORADOS.has(tag) || this.escondido(el) || this.linksDeVolta.has(el)) return [];
    if (el.hasAttribute("data-apud-equacao")) return this.formulaDoWord(el);
    if (SEM_LUGAR[tag]) {
      const detalhe = nomeDoEndereco(el.getAttribute("src") ?? el.getAttribute("data") ?? "");
      this.avisar({ grupo: "naoVeio", rotulo: SEM_LUGAR[tag], ...(detalhe ? { detalhe } : {}) });
      return [];
    }
    if (tag === "br") return [{ tipo: "quebra" }];
    if (tag === "img") {
      const descricao = (el.getAttribute("alt") ?? "").trim() || nomeDoEndereco(el.getAttribute("src") ?? "");
      if (this.naCelula) this.avisar({ grupo: "naoVeio", rotulo: "Imagem dentro de uma tabela", ...(descricao ? { detalhe: descricao } : {}) });
      else {
        const imagem = imagemDoEndereco(el.getAttribute("src") ?? "", el);
        const caminho = imagem ? null : caminhoDoArquivo(el.getAttribute("src") ?? "");
        this.pendentes.push({ tipo: "figura", ...(imagem ? { imagem } : {}), ...(caminho ? { caminho } : {}), ...(descricao ? { descricao } : {}) });
      }
      return [];
    }
    // O marcador de lista que o Word deixou fora dos comentários condicionais.
    if (/mso-list:\s*ignore/i.test(el.getAttribute("style") ?? "")) return [];
    // Os comentários do Word no meio do texto ([FD1]) e as marcas deles.
    if (el.classList.contains("msocomanchor") || el.classList.contains("MsoCommentReference")) return [];
    // O texto apagado com o controle de alterações não entra; o inserido entra.
    if (tag === "del" || el.classList.contains("msoDel")) {
      const texto = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (texto) this.avisar({ grupo: "naoVeio", rotulo: "Texto apagado com o controle de alterações", detalhe: texto });
      return [];
    }
    if (tag === "a") {
      const lugar = this.notas.get(el);
      if (lugar) return [{ tipo: "nota", conteudo: this.textoDaNota(lugar) }];
    }
    // O sublinhado de um link é do link, e não da pessoa (R15a). A âncora sem endereço (a que o Word põe nos títulos) não é um link.
    const novas = marcasDoElemento(el, tag, marcas).filter((m) => m !== "sublinhado" || !el.closest("a[href]"));
    const pedacos = Array.from(el.childNodes).flatMap((filho) => this.emLinha(filho, novas));
    if (tag === "a") {
      const endereco = (el.getAttribute("href") ?? "").trim();
      const texto = textoCorrido(pedacos);
      if (/^(https?:|mailto:|ftp:)/i.test(endereco) && texto && !mesmoEndereco(texto, endereco)) {
        this.avisar({ grupo: "naoVeio", rotulo: "Endereço de um link (o texto entrou, o endereço não)", detalhe: `${texto}: ${endereco.replace(/^mailto:/i, "")}` });
      }
    }
    return pedacos;
  }

  /** As figuras achadas no meio de um título ou de uma legenda: entram depois do bloco. */
  private pendentes: BlocoDeFora[] = [];

  /** O texto da nota, num parágrafo só (a nota do Apud tem um parágrafo), sem o número de volta. */
  private textoDaNota(lugar: Element): PedacoDeFora[] {
    const partes: PedacoDeFora[][] = [];
    const lerParte = (el: Element) => {
      const pedacos = aparar(Array.from(el.childNodes).flatMap((f) => this.emLinhaDaNota(f)));
      if (pedacos.length) partes.push(pedacos);
    };
    if (temBlocoDentro(lugar)) {
      for (const filho of Array.from(lugar.childNodes)) {
        if (filho.nodeType === 1 && DE_BLOCO.has((filho as Element).tagName.toLowerCase())) lerParte(filho as Element);
        else if (filho.nodeType === 3 && (filho.textContent ?? "").trim()) partes.push(aparar(this.emLinhaDaNota(filho)));
      }
    } else lerParte(lugar);
    const saida: PedacoDeFora[] = [];
    partes.forEach((p, i) => {
      if (i) saida.push({ tipo: "texto", texto: " " });
      saida.push(...p);
    });
    // O número da nota que ficou fora do link ("1 Texto" no LibreOffice, "^" na Wikipédia).
    const primeiro = saida[0];
    if (primeiro?.tipo === "texto") primeiro.texto = primeiro.texto.replace(/^[\s ]*(\[\d+\]|\^|↑)[\s ]*/, "");
    return aparar(saida);
  }

  /** Dentro da nota: o mesmo texto, sem outra nota (a nota do Apud não tem nota dentro) e sem figura. */
  private emLinhaDaNota(no: Node): PedacoDeFora[] {
    const antes = this.pendentes;
    this.pendentes = [];
    const pedacos = this.emLinha(no, []);
    for (const f of this.pendentes) if (f.tipo === "figura") this.avisar({ grupo: "naoVeio", rotulo: "Imagem dentro de uma nota", ...(f.descricao ? { detalhe: f.descricao } : {}) });
    this.pendentes = antes;
    return pedacos.flatMap((p) => (p.tipo === "nota" ? p.conteudo : [p]));
  }
}

// ---------------------------------------------------------------------------
// Peças pequenas

/** A folha de estilos do alto (a do Word): as classes com nível de tópico, as de citação e as de lista. */
function lerEstilos(doc: Document): Estilos {
  const estilos: Estilos = { nivel: new Map(), citacao: new Set(), lista: new Set() };
  const texto = Array.from(doc.querySelectorAll("style"))
    .map((s) => s.textContent ?? "")
    .join("\n");
  for (const m of texto.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const classes = [...m[1].matchAll(/\.([A-Za-z0-9_-]+)/g)].map((c) => c[1].toLowerCase());
    if (!classes.length) continue;
    const corpo = m[2];
    const nivel = /mso-outline-level:\s*(\d)/i.exec(corpo)?.[1];
    const nome = /mso-style-name:\s*"?([^";]+)"?/i.exec(corpo)?.[1] ?? "";
    for (const c of classes) {
      if (nivel) estilos.nivel.set(c, Number(nivel));
      if (/^msoquote$|^msointensequote$/.test(c) || /cita[çc][ãa]o|quote/i.test(nome)) estilos.citacao.add(c);
      if (/mso-list:\s*l\d/i.test(corpo)) estilos.lista.add(c);
    }
  }
  // As classes do Word que são citação mesmo sem a folha de estilos (no trecho colado ela vem junto, mas por garantia).
  estilos.citacao.add("msoquote");
  estilos.citacao.add("msointensequote");
  return estilos;
}

/** As marcas de um elemento, por cima das de fora (o estilo vale mais que a etiqueta, como no navegador). */
function marcasDoElemento(el: Element, tag: string, de: MarcaDeFora[]): MarcaDeFora[] {
  const marcas = new Set(de);
  if (tag === "b" || tag === "strong") marcas.add("negrito");
  if (tag === "i" || tag === "em" || tag === "cite" || tag === "dfn" || tag === "var") marcas.add("italico");
  if (tag === "u") marcas.add("sublinhado");
  if (tag === "code" || tag === "samp" || tag === "tt") marcas.add("codigo");
  // Um exclui o outro (R23): vale o de dentro.
  if (tag === "sup") {
    marcas.add("sobrescrito");
    marcas.delete("subscrito");
  }
  if (tag === "sub") {
    marcas.add("subscrito");
    marcas.delete("sobrescrito");
  }
  const estilo = (el.getAttribute("style") ?? "").toLowerCase();
  const peso = /(?:^|;)\s*font-weight:\s*([a-z0-9]+)/.exec(estilo)?.[1];
  if (peso) {
    if (peso === "bold" || peso === "bolder" || Number(peso) >= 600) marcas.add("negrito");
    else marcas.delete("negrito");
  }
  const forma = /(?:^|;)\s*font-style:\s*([a-z]+)/.exec(estilo)?.[1];
  if (forma) {
    if (forma === "italic" || forma === "oblique") marcas.add("italico");
    else if (forma === "normal") marcas.delete("italico");
  }
  // Como no navegador, o "none" de um elemento de dentro não tira o traço que vem de fora; só o da própria etiqueta.
  const traco = /(?:^|;)\s*text-decoration(?:-line)?:([^;]*)/.exec(estilo)?.[1];
  if (traco) {
    if (/\bunderline\b/.test(traco)) marcas.add("sublinhado");
    else if (/\bnone\b/.test(traco) && !de.includes("sublinhado")) marcas.delete("sublinhado");
  }
  const alinhamento = /(?:^|;)\s*vertical-align:\s*([a-z]+)/.exec(estilo)?.[1];
  if (alinhamento === "super") {
    marcas.add("sobrescrito");
    marcas.delete("subscrito");
  } else if (alinhamento === "sub") {
    marcas.add("subscrito");
    marcas.delete("sobrescrito");
  } else if (alinhamento === "baseline") {
    marcas.delete("sobrescrito");
    marcas.delete("subscrito");
  }
  return [...marcas];
}

/** Onde fica o texto de uma nota, a partir do link de volta (o número dentro dela). */
function lugarDaNota(volta: Element): Element | null {
  for (let el = volta.parentElement; el && el.tagName !== "BODY"; el = el.parentElement) {
    const estilo = el.getAttribute("style") ?? "";
    if (/mso-element:\s*(footnote|endnote)\s*(;|$)/i.test(estilo)) return el;
    if (/^sd(foot|end)note\d+$/i.test(el.getAttribute("id") ?? "")) return el;
    if (el.tagName === "LI") return el;
  }
  // O Google Docs e outros: o <div> da nota, se só esta nota estiver nele; senão, o parágrafo.
  const div = volta.closest("div");
  if (div && div.tagName !== "BODY" && div.querySelectorAll('a[href^="#"]').length === 1) return div;
  return volta.closest("p");
}

/** As linhas de um código onde só cabe texto (uma célula, uma nota), cada uma um parágrafo. */
export const linhasComoTexto = (codigo: string): PedacoDeFora[][] =>
  codigo.split("\n").flatMap((l) => (l.trim() ? [[{ tipo: "texto" as const, texto: l.trim(), marcas: ["codigo" as const] }]] : []));

/** Os números das linhas e o botão de copiar, que as páginas põem dentro do código e não são dele. */
const FORA_DO_CODIGO = "button, style, script, .lineno, .linenos, .line-number, .line-numbers-rows, .hljs-ln-numbers, .gutter";

/** O texto de um <pre>, com as linhas que a página mostra: as de texto, as de <br> e as que vêm uma em cada bloco. */
function textoDoPre(pre: Element): string {
  let texto = "";
  const comecarLinha = () => {
    if (texto && !texto.endsWith("\n")) texto += "\n";
  };
  const ler = (no: Node) => {
    if (no.nodeType === 3) {
      texto += (no.textContent ?? "").replace(/\r\n?/g, "\n");
      return;
    }
    if (no.nodeType !== 1) return;
    const el = no as Element;
    const tag = el.tagName.toLowerCase();
    if (el.matches(FORA_DO_CODIGO)) return;
    if (tag === "br") {
      texto += "\n";
      return;
    }
    const bloco = tag !== "code" && tag !== "pre" && DE_BLOCO.has(tag);
    if (bloco) comecarLinha();
    el.childNodes.forEach(ler);
    if (bloco) comecarLinha();
  };
  pre.childNodes.forEach(ler);
  // No recuo, o espaço que não quebra é só o jeito de a página o mostrar: num programa, ele seria um erro.
  return texto.replace(/^[ \t\u00a0]+/gm, (r) => r.replace(/\u00a0/g, " ")).replace(/\n$/, "");
}

/** As classes do <pre>, do <code> dentro dele e das caixas em volta: é onde as páginas dizem a linguagem. */
function classesEmVolta(pre: Element): string {
  const code = pre.querySelector("code");
  const emVolta: Element[] = [];
  for (let el: Element | null = pre, i = 0; el && i < 3 && !(i && el.querySelectorAll("pre").length > 1); el = el.parentElement, i++) emVolta.push(el);
  return [...(code ? [code] : []), ...emVolta].map((el) => el.getAttribute("class") ?? "").join(" ");
}

/** A linguagem que a página diz: `language-python`, `lang-r`, `highlight-source-js`, `brush: sql`, `sourceCode python`. */
function linguagemDaPagina(pre: Element): string | undefined {
  const escrita = [pre.querySelector("code"), pre, pre.parentElement].map((el) => el?.getAttribute("data-lang") ?? el?.getAttribute("data-language")).find(Boolean);
  const classes = classesEmVolta(pre);
  const m = /(?:^|\s)(?:language-|lang-|highlight-source-|highlight-(?!text)|brush:\s*|sourceCode\s+(?!sourceCode))([\w+#.-]+)/.exec(classes);
  return linguagemDeFora(escrita ?? m?.[1]);
}

const temBlocoDentro = (el: Element) => Array.from(el.children).some((c) => DE_BLOCO.has(c.tagName.toLowerCase()));

/** Os itens planos em árvore, pelo nível. */
function arvore(itens: ItemPlano[]): ItemDeFora[] {
  const raiz: ItemDeFora[] = [];
  const pilha: Array<{ nivel: number; filhos: ItemDeFora[] }> = [{ nivel: 0, filhos: raiz }];
  for (const item of itens) {
    while (pilha.length > 1 && pilha[pilha.length - 1].nivel >= item.nivel) pilha.pop();
    const novo: ItemDeFora = { paragrafos: item.paragrafos.length ? item.paragrafos : [[]] };
    const pai = pilha[pilha.length - 1];
    pai.filhos.push(novo);
    novo.subitens = [];
    pilha.push({ nivel: item.nivel, filhos: novo.subitens });
  }
  const limpar = (lista: ItemDeFora[]) =>
    lista.forEach((i) => {
      if (i.subitens?.length) limpar(i.subitens);
      else delete i.subitens;
    });
  limpar(raiz);
  return raiz;
}

/** O texto de um bloco lido, para dizer "perto de …". */
function textoDeBlocoDeFora(b: BlocoDeFora): string {
  switch (b.tipo) {
    case "paragrafo":
    case "titulo":
      return textoCorrido(b.conteudo);
    case "citacaoLonga":
      return b.paragrafos.map(textoCorrido).join(" ");
    case "lista":
      return b.itens.flatMap(paragrafosDoItem).map(textoCorrido).join(" ");
    case "tabela":
      return b.linhas.flatMap((l) => l.flatMap((c) => c.conteudo.map(textoCorrido))).join(" ");
    case "figura":
      return b.titulo ? textoCorrido(b.titulo) : "";
    case "codigo":
      return b.codigo;
    case "algoritmo":
      return b.linhas.map((l) => textoCorrido(l.conteudo)).join(" ");
    case "listaDeReferencias":
    case "enunciado":
      return "";
  }
}

const paragrafosDoItem = (i: ItemDeFora): PedacoDeFora[][] => [...i.paragrafos, ...(i.subitens ?? []).flatMap(paragrafosDoItem)];

/** O marcador do Word é de lista numerada (1., a), iv.)? Senão, de marcadores (·, o, §, –). */
function marcadorNumerado(marcador: string): boolean {
  return /^\(?([0-9]+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)º°]/.test(marcador.trim()) || /^[0-9]+(\.[0-9]+)*$/.test(marcador.trim());
}

/** Tira os espaços do começo e do fim do bloco (inclusive o espaço que não quebra que o Word põe nos parágrafos vazios). */
function aparar(pedacos: PedacoDeFora[]): PedacoDeFora[] {
  const saida = pedacos.map((p) => (p.tipo === "texto" ? { ...p, texto: limparEspacos(p.texto) } : p));
  while (saida.length && saida[0].tipo === "quebra") saida.shift();
  while (saida.length && saida[saida.length - 1].tipo === "quebra") saida.pop();
  const primeiro = saida[0];
  if (primeiro?.tipo === "texto") primeiro.texto = primeiro.texto.replace(/^[\s ]+/, "");
  const ultimo = saida[saida.length - 1];
  if (ultimo?.tipo === "texto") ultimo.texto = ultimo.texto.replace(/[\s ]+$/, "");
  // Junto de uma quebra, o espaço sobra.
  for (let i = 0; i < saida.length; i++) {
    const p = saida[i];
    if (p.tipo !== "texto") continue;
    if (saida[i - 1]?.tipo === "quebra") p.texto = p.texto.replace(/^[\s ]+/, "");
    if (saida[i + 1]?.tipo === "quebra") p.texto = p.texto.replace(/[\s ]+$/, "");
  }
  return saida.filter((p) => p.tipo !== "texto" || p.texto);
}

/**
 * O espaço que não quebra: um sozinho entre duas palavras fica (como em "p. 15", feito de propósito);
 * vários espaços juntos (o Word os escreve assim) viram um espaço comum.
 */
function limparEspacos(texto: string): string {
  return texto.replace(/[  ]{2,}/g, " ");
}

/** O nome do arquivo de um endereço, para dizer qual imagem não veio. */
function nomeDoEndereco(src: string): string {
  if (!src || src.startsWith("data:")) return "";
  const limpo = src.split(/[?#]/)[0];
  try {
    return decodeURIComponent(limpo.split(/[\\/]/).pop() ?? "");
  } catch {
    return limpo.split(/[\\/]/).pop() ?? "";
  }
}

/**
 * O caminho do arquivo de um endereço `file:` (16b): o Word põe a imagem copiada num arquivo temporário
 * ("file:///C:/Users/…/msohtmlclip1/01/clip_image002.png"). Nulo para os outros endereços.
 */
export function caminhoDoArquivo(src: string): string | null {
  const m = /^file:\/\/(?:localhost)?\/*(.+)$/i.exec(src.trim());
  if (!m) return null;
  let caminho: string;
  try {
    caminho = decodeURIComponent(m[1]);
  } catch {
    caminho = m[1];
  }
  // "C:/…" no Windows; "/tmp/…" nos outros sistemas.
  return /^[a-z]:[\\/]/i.test(caminho) ? caminho : `/${caminho}`;
}

/** O texto do link é o próprio endereço (então nada se perde)? */
function mesmoEndereco(texto: string, endereco: string): boolean {
  const limpo = (s: string) => s.trim().replace(/^mailto:/i, "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "").toLowerCase();
  return limpo(texto) === limpo(endereco);
}

const FORMATOS: Record<string, ImagemDeFora["formato"]> = { png: "png", jpeg: "jpeg", jpg: "jpeg", gif: "gif", webp: "webp", "svg+xml": "svg" };

/** A imagem de um endereço `data:` (a única que dá para ler sem a internet nem o computador de quem copiou). */
function imagemDoEndereco(src: string, img: Element): ImagemDeFora | null {
  const m = /^data:image\/([a-z0-9.+-]+)(;[^,]*)?,(.*)$/is.exec(src.trim());
  if (!m) return null;
  const formato = FORMATOS[m[1].toLowerCase()];
  if (!formato) return null;
  let bytes: Uint8Array;
  try {
    if ((m[2] ?? "").includes("base64")) {
      const bin = atob(m[3].replace(/\s+/g, ""));
      bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    } else bytes = new TextEncoder().encode(decodeURIComponent(m[3]));
  } catch {
    return null;
  }
  if (!bytes.length) return null;
  const largura = Number(img.getAttribute("width")) || undefined;
  const altura = Number(img.getAttribute("height")) || undefined;
  return { bytes, formato, nome: (img.getAttribute("alt") ?? "").trim() || `imagem.${formato === "jpeg" ? "jpg" : formato}`, ...(largura && altura ? { largura, altura } : {}) };
}

/**
 * O tamanho da letra escrito no estilo do elemento ou no de um dos de fora (`font-size: 14pt`, `18.6667px`), em
 * pontos (16f: só a pista do título feito à mão com a letra maior). Nulo quando ninguém diz.
 */
function tamanhoEscrito(el: Element | null): number | null {
  for (let atual = el, n = 0; atual && n < 12; atual = atual.parentElement, n++) {
    const m = /(?:^|;)\s*font-size:\s*([\d.]+)\s*(pt|px)\b/i.exec(atual.getAttribute("style") ?? "");
    if (m) {
      const v = Number(m[1]) * (m[2].toLowerCase() === "px" ? 0.75 : 1);
      return v > 0 ? Math.round(v * 2) / 2 : null;
    }
  }
  return null;
}
