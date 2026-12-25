// Abrir e recolher a Abertura (R18b): ela desenrola e recolhe em 0,24 s, aparecendo e sumindo junto, e o texto de baixo acompanha.
//
// Como nas colunas (useColunasQueAndam.ts), a página vai de uma vez para o lugar final, e o que anda é o desenho: o texto
// desliza de onde estava até onde ficou, e a Abertura aparece por trás dele. Nenhuma altura fica presa, e num trabalho
// comprido nada se mede a cada quadro. Só se anima a parte que cabe na tela. Ao recolher, quem some é uma cópia.
//
// O que está à vista não pula: se a linha "Abertura" está à vista, ela fica onde está; se só o texto está, ele fica; se a
// pessoa estava no meio da Abertura e a recolhe, a linha vem para o alto da folha.

import { useLayoutEffect, useRef, type RefObject } from "react";
import { animar, copiar, CURVA, podeAnimar } from "../tema/saida";
import { TEMPO_DA_GAVETA_MS } from "./moldura/GavetaDaMoldura";
import { zoomDe } from "../pecas/zoom";

/** A folga da linha "Abertura" até o alto da folha, quando ela é trazida para lá, em px. */
const FOLGA_NO_ALTO = 12;
/** Os lados da Abertura que o recorte não corta: a alça e o ⚙ moram na margem do texto. */
const LADOS = "-200px";

interface Antes {
  rolagem: number;
  linha: DOMRect;
  /** Onde o texto começava. */
  texto: number;
  /** A opacidade do que se abria, se outro movimento estava no meio. */
  forca: number;
  copia: HTMLElement | null;
  /** Onde o que se recolhe começava. */
  dentro: number;
}

/** `secao`: a Abertura inteira, com a linha (`.ab-divisor`) e o que se desenrola (`.ab-dentro`). */
export function useDesenrolar(secao: RefObject<HTMLElement | null>, aberta: boolean) {
  const antes = useRef<Antes | null>(null);
  const andando = useRef<Animation[]>([]);
  const saindo = useRef<HTMLElement | null>(null);

  const folhaDe = (el: HTMLElement) => el.closest<HTMLElement>("main.folha");
  const linhaDe = (el: HTMLElement) => el.querySelector<HTMLElement>(":scope > .ab-divisor");
  const dentroDe = (el: HTMLElement) => el.querySelector<HTMLElement>(":scope > .ab-dentro:not([data-saindo])");
  /** O que vem depois da Abertura na folha: o texto, e o que se prende a ele. */
  const deBaixo = (el: HTMLElement) => {
    const irmaos: HTMLElement[] = [];
    for (let e = el.nextElementSibling; e; e = e.nextElementSibling) if (e instanceof HTMLElement) irmaos.push(e);
    return irmaos;
  };

  /** Acaba já: tudo no lugar final. */
  const terminar = () => {
    for (const a of andando.current.splice(0)) a.cancel();
    saindo.current?.remove();
    saindo.current = null;
  };

  /** Logo antes de ela abrir ou recolher: onde tudo está, mesmo no meio de outro movimento. */
  const fotografar = () => {
    const el = secao.current;
    const folha = el && folhaDe(el);
    const linha = el && linhaDe(el);
    const texto = el && deBaixo(el)[0];
    if (!el || !folha || !linha || !texto) return;
    const dentro = dentroDe(el);
    const foto: Antes = { rolagem: folha.scrollTop, linha: linha.getBoundingClientRect(), texto: texto.getBoundingClientRect().top, forca: dentro ? Number(getComputedStyle(dentro).opacity) : 0, copia: null, dentro: 0 };
    terminar();
    if (dentro) {
      foto.dentro = dentro.getBoundingClientRect().top;
      if (podeAnimar()) foto.copia = copiar(dentro);
    }
    antes.current = foto;
  };

  // Depois dos efeitos que levam a um bloco (focarDepois): se eles rolaram a folha, a pessoa foi levada, e nada se anima.
  useLayoutEffect(() => {
    const foto = antes.current;
    antes.current = null;
    const el = secao.current;
    const folha = el && folhaDe(el);
    const linha = el && linhaDe(el);
    const texto = el ? deBaixo(el) : [];
    if (!foto || !el || !folha || !linha || !texto.length) return;
    const caixa = folha.getBoundingClientRect();
    const linhaAVista = foto.linha.bottom > caixa.top;
    const soOTexto = !linhaAVista && foto.texto <= caixa.top;
    if (aberta && linhaAVista && folha.scrollTop !== foto.rolagem) return;
    const agora = linha.getBoundingClientRect();
    if (linhaAVista) folha.scrollTop += agora.top - foto.linha.top;
    else if (soOTexto) folha.scrollTop += texto[0].getBoundingClientRect().top - foto.texto;
    else if (!aberta) folha.scrollTop += agora.top - caixa.top - FOLGA_NO_ALTO;
    if (soOTexto || !podeAnimar()) return;

    const linhaNova = linha.getBoundingClientRect();
    const textoNovo = texto[0].getBoundingClientRect().top;
    // Abaixo do pé da folha nada se vê: o texto sai de lá, ou só vai até lá.
    const de = Math.min(foto.texto, caixa.bottom);
    const ate = Math.min(textoNovo, caixa.bottom);
    if (Math.abs(de - ate) < 1) return;
    const andar = (e: HTMLElement, quadros: Parameters<typeof animar>[1], curva = CURVA) => {
      const a = animar(e, quadros, TEMPO_DA_GAVETA_MS, curva, { fill: "both" });
      if (a) andando.current.push(a);
    };
    // A Abertura cresce com o zoom do texto (R20b), e o que se escreve nela também: as contas são em px da tela.
    const zoom = zoomDe(el);
    /** A parte de `e` (que começa em `alto`, com `altura`) entre a linha "Abertura" e o texto que anda. */
    const recorte = (alto: number, altura: number, pe: number, cobertoPelaLinha: number) => `inset(${cobertoPelaLinha / zoom}px ${LADOS} ${Math.max(0, alto + altura - pe) / zoom}px ${LADOS})`;

    for (const e of texto) andar(e, { transform: [`translateY(${de - textoNovo}px)`, `translateY(${ate - textoNovo}px)`] });
    if (!linhaAVista) andar(linha, { transform: [`translateY(${(Math.max(foto.linha.top, caixa.top - linhaNova.height) - linhaNova.top) / zoom}px)`, "none"] });
    const dentro = dentroDe(el);
    if (dentro) {
      const d = dentro.getBoundingClientRect();
      andar(dentro, { clipPath: [recorte(d.top, d.height, de, 0), recorte(d.top, d.height, ate, 0)] });
      andar(dentro, { opacity: [foto.forca, 1] }, "linear");
    } else if (foto.copia) {
      const copia = foto.copia;
      const secaoAgora = el.getBoundingClientRect();
      Object.assign(copia.style, { position: "absolute", top: `${(foto.dentro - secaoAgora.top) / zoom}px`, left: `${(linhaNova.left - secaoAgora.left) / zoom}px`, width: `${linhaNova.width / zoom}px` });
      el.appendChild(copia);
      saindo.current = copia;
      const altura = copia.offsetHeight * zoom;
      const coberto = Math.max(0, linhaNova.bottom - foto.dentro);
      andar(copia, { clipPath: [recorte(foto.dentro, altura, de, Math.max(0, Math.min(coberto, caixa.top - foto.dentro))), recorte(foto.dentro, altura, ate, coberto)] });
      andar(copia, { opacity: [foto.forca, 0] }, "linear");
    }
    const relogio = window.setTimeout(terminar, TEMPO_DA_GAVETA_MS);
    return () => window.clearTimeout(relogio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => terminar, []);

  return { fotografar, terminar };
}
