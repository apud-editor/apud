// Os movimentos do que está dentro do cartão do pop-up "Anotar lendo" (R15i). O desenho de antes é olhado logo antes da troca, e o novo
// sai de onde o antigo estava: a colmeia e o nome deslizam, o que saiu se apaga por cima, o que entra vem de cima para baixo, e o que se
// dobra leva a própria altura. O tamanho do cartão é de Caixa.tsx, e a abelha e o mel, de src/marca/MarcaDoPopUp.tsx.
//
// O desenho parado é sempre o da folha de estilo. Aqui só se anima por cima dele, e quem é interrompido segue de onde está.

import { VOO_DE_FORA } from "../../marca/MarcaDoPopUp";
import { semMovimento } from "../../tema/movimento";

/** O que o pop-up mostra: três jeitos de estar aberto com uma anotação ou uma lista, e o resto é recolhido. "voando": foi salvar, e as
 * palavras ainda não vieram; "demorou": a abelha pousou, e a resposta não chegou. */
export type Modo = "pastilha" | "voando" | "demorou" | "salva" | "descartada" | "vazio" | "escrito" | "obras" | "trabalhos";

/** Tudo o que, mudando, se move. */
export interface Cena {
  modo: Modo;
  /** Só com algo escrito. */
  tipo: "citacao" | "texto" | "";
  /** O nome que se lê no alto, ou o aviso no lugar dele; vazio enquanto a abelha voa. */
  nome: string;
  /** "Desfazer" está à vista. */
  desfazer: boolean;
  /** O que está aberto entre o que se dobra. */
  dobras: string;
}

export const CURVA = "cubic-bezier(.2, .8, .2, 1)";
/** Uma dobra, e o que cresce sem trocar de conteúdo. */
export const DOBRAR_MS = 240;

const RECOLHIDO = new Set<Modo>(["pastilha", "voando", "demorou", "salva", "descartada"]);
const LISTA = new Set<Modo>(["obras", "trabalhos"]);
export const recolhido = (c: Cena) => RECOLHIDO.has(c.modo);
export const mesmaCena = (a: Cena, b: Cena) => a.modo === b.modo && a.tipo === b.tipo && a.nome === b.nome && a.desfazer === b.desfazer && a.dobras === b.dobras;

/** Quanto tempo o cartão leva de um tamanho ao outro. */
export function tempoDoCartao(era: Cena, e: Cena): number {
  if (recolhido(era)) return !recolhido(e) ? 280 : e.modo === "pastilha" ? 240 : e.modo === "demorou" ? 200 : 220;
  if (recolhido(e)) return e.modo === "pastilha" ? 230 : e.modo === "descartada" ? 240 : 260;
  if (LISTA.has(e.modo)) return 300;
  if (LISTA.has(era.modo)) return era.nome === e.nome ? 240 : 260;
  return era.modo === e.modo ? DOBRAR_MS : 300;
}

type Ponto = readonly [number, number];
interface Copia {
  el: HTMLElement;
  x: number;
  y: number;
  largura: number;
  altura: number;
  /** O que rola por dentro: a cópia começa rolada do mesmo jeito. */
  rolados: number[];
}

/** O desenho de antes da troca. */
export interface Olhada {
  marca: Ponto | null;
  nome: Ponto | null;
  comAAbelha: { quadros: Keyframe[]; tempo: EffectTiming; agora: CSSNumberish | null } | null;
  /** O que há no botão do nome: o nome com o ano, a setinha, "· não salva". */
  rotulo: Copia | null;
  noNome: Copia | null;
  acoes: Copia | null;
  desfazer: Copia | null;
  corpo: Copia | null;
  campo: { y: number; translate: string } | null;
  barra: string;
  /** De cada uma, a altura agora, a do fim e o que há dentro. */
  dobras: Map<string, { altura: number; ate: number; dentro: HTMLElement | null }>;
  escolhida: { x: number; largura: number } | null;
}

const NOSSAS = "al";
/** O nome que desliza junto com a abelha: outra mudança no meio não o apressa, porque ela também segue. */
const COM_A_ABELHA = "al-com-a-abelha";
const ROLAM = ".al-campo__lugar, .ap-menu__lista";
const CORPO = ".al-corpo, .al-lista";
const lugarNa = (caixa: Element, el: Element): DOMRect => {
  const [c, r] = [caixa.getBoundingClientRect(), el.getBoundingClientRect()];
  return new DOMRect(r.left - c.left - caixa.clientLeft, r.top - c.top - caixa.clientTop, r.width, r.height);
};
const doConteudo = (caixa: Element, seletor: string) => caixa.querySelector<HTMLElement>(`:scope > .al-dentro ${seletor}`);
const nossas = (el: Element, subtree = true) => el.getAnimations({ subtree }).filter((a) => a.id === NOSSAS);
/** Para medir o lugar do fim. O que não se mede de novo segue no movimento em que está. */
const parar = (el: Element | null) => el && nossas(el, false).forEach((a) => a.cancel());
const comAAbelha = (el: Element | null) => el?.getAnimations().find((a) => a.id === COM_A_ABELHA);

/** Uma cópia sem vida, parada como o original está neste quadro, mesmo no meio de um movimento. */
function copiar(caixa: Element, el: HTMLElement | null): Copia | null {
  if (!el) return null;
  const r = lugarNa(caixa, el);
  const copia = el.cloneNode(true) as HTMLElement;
  const [de, para] = [el, copia].map((x) => [x, ...Array.from(x.querySelectorAll<HTMLElement>("*"))]);
  for (const a of nossas(el)) {
    const i = de.indexOf((a.effect as KeyframeEffect).target as HTMLElement);
    if (i < 0) continue;
    const { opacity, transform, translate, scale } = getComputedStyle(de[i]);
    // O lugar da peça inteira já é o que se mediu.
    Object.assign(para[i].style, { opacity, ...(i ? { transform, translate, scale } : {}) });
  }
  copia.inert = true;
  copia.setAttribute("aria-hidden", "true");
  copia.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  copia.querySelectorAll(".al-saindo").forEach((x) => x.remove());
  return { el: copia, x: r.x, y: r.y, largura: r.width, altura: r.height, rolados: Array.from(el.querySelectorAll(ROLAM), (x) => x.scrollTop) };
}

const chaveDaDobra = (el: HTMLElement) => el.dataset.dobra!;
/** A altura que uma dobra terá no fim, esteja ela onde estiver agora. */
const alturaDobrada = (el: HTMLElement) => Array.from(el.children).find((x) => !x.classList.contains("al-saindo"))?.getBoundingClientRect().height ?? 0;
/** O que falta para o conteúdo ter a altura do fim, com as dobras no meio do caminho. */
export const faltaDobrar = (dentro: Element) => Array.from(dentro.querySelectorAll<HTMLElement>("[data-dobrando]")).reduce((soma, el) => soma + alturaDobrada(el) - el.getBoundingClientRect().height, 0);

/** Onde o fundo claro da escolhida está, a partir da faixa. */
function lugarDaEscolhida(caixa: Element) {
  const el = doConteudo(caixa, ".al-pe [role=radio][aria-checked=true]");
  if (!el) return null;
  const { translate, width } = getComputedStyle(el, "::before");
  return { x: el.offsetLeft + (parseFloat(translate) || 0), largura: parseFloat(width) || el.offsetWidth };
}

export function olhar(caixa: HTMLElement | null): Olhada | null {
  if (!caixa || semMovimento() || typeof caixa.animate !== "function") return null;
  const ponto = (seletor: string): Ponto | null => {
    const el = doConteudo(caixa, seletor);
    if (!el) return null;
    const { x, y } = lugarNa(caixa, el);
    return [x, y];
  };
  const [campo, barra] = [doConteudo(caixa, ".al-campo--trecho"), doConteudo(caixa, ".al-barra")];
  const junto = comAAbelha(doConteudo(caixa, ".al-nome"));
  return {
    marca: ponto(".mk-volta"),
    nome: ponto(".al-nome__rotulo"),
    comAAbelha: junto ? { quadros: (junto.effect as KeyframeEffect).getKeyframes(), tempo: junto.effect!.getTiming(), agora: junto.currentTime } : null,
    rotulo: copiar(caixa, doConteudo(caixa, ".al-nome__rotulo")),
    noNome: copiar(caixa, doConteudo(caixa, ".al-nome")),
    acoes: copiar(caixa, doConteudo(caixa, ".al-acoes")),
    desfazer: copiar(caixa, doConteudo(caixa, ".al-desfazer")),
    corpo: copiar(caixa, doConteudo(caixa, CORPO)),
    campo: campo && { y: lugarNa(caixa, campo).y, translate: getComputedStyle(campo).translate },
    barra: barra ? getComputedStyle(barra).scale : "",
    dobras: new Map(
      Array.from(caixa.querySelectorAll<HTMLElement>(":scope > .al-dentro .al-dobra"), (el) => [chaveDaDobra(el), { altura: el.getBoundingClientRect().height, ate: alturaDobrada(el), dentro: copiar(caixa, el.lastElementChild as HTMLElement | null)?.el ?? null }]),
    ),
    escolhida: lugarDaEscolhida(caixa),
  };
}

const animar = (el: Element | null | undefined, quadros: Keyframe[], ms: number, { depois = 0, curva = CURVA, ...mais }: { depois?: number; curva?: string; pseudoElement?: string } = {}) =>
  el?.animate(quadros, { duration: ms, delay: depois, easing: curva, fill: "backwards", id: NOSSAS, ...mais });
const aparecer = (el: Element | null | undefined, ms: number, depois = 0) => animar(el, [{ opacity: 0 }, { opacity: 1 }], ms, { depois, curva: "linear" });

/** Põe a cópia na página, e ela se apaga e vai embora. `lugar`: onde ela estava; nulo, o da folha de estilo. */
function sair(onde: Element, c: Copia | null, lugar: Ponto | null = c && [c.x, c.y], { quadros, ms = 80, curva = "linear" }: { quadros?: (era: string) => Keyframe[]; ms?: number; curva?: string } = {}) {
  if (!c) return;
  c.el.classList.add("al-saindo");
  if (lugar) Object.assign(c.el.style, { left: `${lugar[0]}px`, top: `${lugar[1]}px`, width: `${c.largura}px`, height: `${c.altura}px` });
  onde.append(c.el);
  c.el.querySelectorAll(ROLAM).forEach((x, i) => (x.scrollTop = c.rolados[i] ?? 0));
  const forca = c.el.style.opacity || "1";
  c.el.animate(quadros?.(forca) ?? [{ opacity: forca }, { opacity: 0 }], { duration: ms, easing: curva, fill: "forwards" }).onfinish = () => c.el.remove();
}

/** Os blocos do corpo, de cima para baixo. */
const blocos = (caixa: Element, e: Cena) =>
  Array.from(
    caixa.querySelectorAll<HTMLElement>(
      (LISTA.has(e.modo) ? [".ap-menu__busca", ".ap-menu__lista > *", ".ap-menu__fixas", ".ap-menu__pe", ".al-cartao > .al-erro"] : [".al-escrever", ".al-dobra > *", ".al-tambem", ".al-pe"]).map((s) => `:scope > .al-dentro ${s}`).join(", "),
    ),
  );

/** A anotação continua a mesma, e só um pedaço dela abre ou fecha. */
function dobrar(caixa: HTMLElement, foto: Olhada) {
  const todas = Array.from(caixa.querySelectorAll<HTMLElement>(":scope > .al-dentro .al-dobra"), (el) => ({ el, ate: alturaDobrada(el), era: foto.dobras.get(chaveDaDobra(el)) ?? { altura: 0, ate: 0, dentro: null } }));
  if (todas.every(({ ate, era }) => Math.abs(ate - era.ate) < 0.5)) return;
  let alguma = false;
  // Uma mudou de fim: todas partem juntas, com o cartão, de onde estão.
  for (const { el, ate, era } of todas) {
    parar(el);
    delete el.dataset.dobrando;
    el.querySelectorAll(".al-saindo").forEach((x) => x.remove());
    if (Math.abs(ate - era.altura) < 0.5) continue;
    alguma = true;
    const vez = String(performance.now());
    el.dataset.dobrando = vez;
    const forca = era.dentro?.style.opacity || (era.dentro ? "1" : "0");
    if (ate) {
      if (forca !== "1") animar(el.firstElementChild, [{ opacity: forca }, { opacity: 1 }], 200, { depois: 60, curva: "linear" });
    } else if (era.dentro) {
      era.dentro.classList.add("al-saindo");
      el.append(era.dentro);
      era.dentro.animate([{ opacity: forca }, { opacity: 0 }], { duration: 120, fill: "forwards" });
    }
    animar(el, [{ height: `${era.altura}px` }, { height: `${ate}px` }], DOBRAR_MS)!.onfinish = () => {
      if (el.dataset.dobrando !== vez) return;
      delete el.dataset.dobrando;
      el.querySelectorAll(".al-saindo").forEach((x) => x.remove());
      if (!caixa.querySelector(":scope > .al-dentro [data-dobrando]")) delete caixa.dataset.peParado;
    };
  }
  // Trocado de volta antes de andar: já está no lugar.
  if (!alguma) return void delete caixa.dataset.peParado;
  // Com o canto parado embaixo, o conteúdo se prende embaixo enquanto dobra: o pé não sai do lugar em nenhum quadro. Só se o cartão tem
  // agora a altura do conteúdo; no meio de outro movimento, os dois chegam juntos.
  const dentro = caixa.querySelector(":scope > .al-dentro")!;
  const certo = Math.abs(dentro.getBoundingClientRect().height + 2 - caixa.getBoundingClientRect().height) < 1;
  if (certo && "baixo" in caixa.dataset && !("rola" in caixa.dataset)) caixa.dataset.peParado = "";
}

/** Do desenho de antes ao de agora. */
export function mover(caixa: HTMLElement, foto: Olhada, era: Cena, e: Cena) {
  const ms = tempoDoCartao(era, e);
  const [eraFechado, fechou] = [recolhido(era), recolhido(e)];
  const achar = (s: string) => doConteudo(caixa, s);
  if (era.modo !== e.modo) delete caixa.dataset.peParado;

  // ---- a colmeia e o nome: os mesmos, de um lugar ao outro ----

  const [nome, rotulo, marca] = [achar(".al-nome"), achar(".al-nome__rotulo"), achar(".mk-volta")];
  const diferenca = (de: Ponto, medido: HTMLElement): Ponto => {
    const la = lugarNa(caixa, medido);
    return [de[0] - la.x, de[1] - la.y];
  };
  const deslizar = (el: HTMLElement, [dx, dy]: Ponto) => Math.hypot(dx, dy) > 0.1 && animar(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], ms);
  [nome, marca].forEach(parar);
  if (marca && foto.marca) deslizar(marca, diferenca(foto.marca, marca));
  if (nome && rotulo && foto.nome) {
    if ((era.modo === "vazio") !== (e.modo === "vazio")) {
      comAAbelha(nome)?.cancel();
      const [dx, dy] = diferenca(foto.nome, rotulo);
      deslizar(nome, [0, dy]);
      const { vai, espera, volta, curva } = VOO_DE_FORA;
      if (Math.abs(dx) > 0.1) nome.animate([{ translate: `${dx}px 0px` }, { translate: "0px 0px" }], { duration: e.modo === "vazio" ? vai : volta, delay: e.modo === "vazio" ? espera : 0, easing: curva, fill: "backwards", id: COM_A_ABELHA });
    } else {
      const { comAAbelha: junto } = foto;
      if (junto && !comAAbelha(nome)) nome.animate(junto.quadros, { ...junto.tempo, id: COM_A_ABELHA } as KeyframeAnimationOptions).currentTime = junto.agora;
      deslizar(nome, diferenca(foto.nome, rotulo));
    }
  }

  const trocou = era.nome !== e.nome;
  if (nome && rotulo) {
    const noBotao: Ponto = [rotulo.offsetLeft, rotulo.offsetTop];
    if (trocou && era.nome) sair(nome, foto.rotulo, noBotao, { quadros: (forca) => [{ opacity: forca, transform: "none" }, { opacity: 0, transform: "translateY(-8px)" }], ms: 110, curva: "ease-in" });
    if (trocou && e.nome) animar(rotulo, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 220, { depois: era.nome ? 80 : 0 });
    if (eraFechado !== fechou) {
      // O ano, a setinha e "· não salva" se apagam no lugar; o nome, que é o mesmo, não.
      const c = foto.noNome;
      const [velho, obra] = [c?.el.querySelector<HTMLElement>(".al-nome__rotulo"), c?.el.querySelector<HTMLElement>(".al-nome__obra")];
      if (c && velho && obra && foto.nome) {
        (trocou ? velho : obra).style.visibility = "hidden";
        c.el.className = "al-no-nome";
        sair(nome, c, [noBotao[0] - (foto.nome[0] - c.x), noBotao[1] - (foto.nome[1] - c.y)]);
      }
      nome.querySelectorAll(":scope > .al-nome__rotulo > .al-nome__ano, :scope > .ap-icone, :scope > .al-nome__resto").forEach((el) => aparecer(el, 160, 110));
    }
  }
  if (eraFechado && !fechou) aparecer(achar(".al-acoes"), 160, 110);
  if (!eraFechado && fechou) sair(caixa, foto.acoes, null);
  if (e.desfazer && !era.desfazer) aparecer(achar(".al-desfazer"), e.modo === "descartada" ? 180 : 150, e.modo === "descartada" ? 80 : 0);
  if (era.desfazer && !e.desfazer) sair(caixa, foto.desfazer);

  // ---- o corpo ----

  if (era.modo === e.modo) {
    if (fechou || LISTA.has(e.modo)) return;
    dobrar(caixa, foto);
    if (era.tipo === e.tipo) return;
    const parado = (v: string, igual: string) => (v === "none" || !v ? igual : v);
    const [campo, barra] = [achar(".al-campo--trecho"), achar(".al-barra")];
    parar(campo);
    if (campo && foto.campo) animar(campo, [{ translate: parado(foto.campo.translate, "0px") }, { translate: parado(getComputedStyle(campo).translate, "0px") }], DOBRAR_MS);
    if (barra) animar(barra, [{ scale: parado(foto.barra, "1 1") }, { scale: parado(getComputedStyle(barra).scale, "1 1") }], DOBRAR_MS);
    const agora = achar(".al-pe [role=radio][aria-checked=true]");
    if (agora && foto.escolhida) {
      const { x, largura } = foto.escolhida;
      animar(agora, [{ translate: `${x - agora.offsetLeft}px`, width: `${largura}px` }, { translate: "0px", width: `${agora.offsetWidth}px` }], 200, { pseudoElement: "::before" });
    }
    return;
  }
  if (eraFechado && fechou) return;

  /** Entre o vazio e o escrito, o campo é o mesmo: quem digita não vê o campo nem o cursor piscarem. */
  const oMesmoCampo = [era.modo, e.modo].every((m) => m === "vazio" || m === "escrito");
  const digitou = oMesmoCampo && e.tipo !== "citacao";
  const campo = achar(".al-campo--trecho");
  parar(campo);
  if (digitou) foto.corpo?.el.querySelector<HTMLElement>(".al-escrever > .al-campo")?.style.setProperty("visibility", "hidden");
  sair(caixa, foto.corpo);
  if (fechou) return;
  if (digitou && campo && foto.campo) {
    const dy = foto.campo.y - lugarNa(caixa, campo).y;
    if (Math.abs(dy) > 0.1) animar(campo, [{ transform: `translateY(${dy}px)` }, { transform: "none" }], ms);
    aparecer(achar(".al-escrever > .ap-botao"), 200, 60);
  }
  const lista = LISTA.has(e.modo);
  blocos(caixa, e)
    .filter((el) => !(digitou && el.matches(".al-escrever")))
    .forEach((el, i) => animar(el, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], lista ? 160 : 200, { depois: 60 + Math.min(i, 10) * (lista ? 9 : 20) }));
  if (e.tipo === "citacao") animar(achar(".al-barra"), [{ scale: "1 0" }, { scale: "1 1" }], 320, { depois: 60 });
}
