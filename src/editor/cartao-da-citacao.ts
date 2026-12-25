// O cartão da citação (5e-3, decisão 32): ao passar o mouse numa citação do texto, um cartão pequeno diz
// de que obra ela é (autor, ano com a letra, título) e avisa o que falta nela. Referências: Zotero e Obsidian.
//
// Aqui só a conta (o que o cartão diz) e o desenho (um elemento solto na tela). Quem liga os dois à
// citação do texto é o nó da citação (extensoes.ts).

import type { Referencia } from "../documento/modelo";
import type { CitacaoMontada } from "../citacoes/motor";
import { notaSemAsReferencias, numeroQueSai, pedacosDaLatina, pedacosDaNota, type NotaMontada, type ReferenciasDasNotas } from "../citacoes/notas";
import { resumoDaReferencia } from "../referencias/lista";
import { ondeFica } from "./posicao";
import { posicaoDoRetangulo, topoLivre } from "./seguir";
import { aoMudarDeTamanho } from "../pecas/zoom";

export interface ObraNoCartao {
  autores: string;
  /** O ano, com a letra quando a citação a mostra ("2020a"). */
  ano: string;
  titulo: string;
  /** No sistema numérico (14b-2): o número da obra, quando a citação é de uma obra só e o texto dela o mostra. */
  numero?: string;
}

export interface ConteudoDoCartao {
  obras: ObraNoCartao[];
  /** Quantas obras da citação ficaram de fora do cartão. */
  mais: number;
  /** O que falta na citação (a mesma frase do aviso da janelinha). */
  avisos: string[];
  /**
   * A nota do Apud (14d), como sai: "Nota 2: SILVA, 2020, p. 15.". Com a
   * referência completa quando o processador já a montou.
   */
  nota?: string;
}

/** Quantas obras cabem no cartão: uma citação "(A; B; C; D)" não vira uma lista comprida. */
export const OBRAS_NO_CARTAO = 3;

/**
 * O número de uma citação numérica de uma obra só: "(1)", "[2]", "3, p. 4" ou "(5, p. 4)". Uma citação de
 * várias obras ("(1, 2)", "[1–3]") não diz qual número é de qual obra, e o cartão não o mostra.
 */
function numeroDaCitacao(texto: string): string | undefined {
  return /^[([]?(\d+)(?:[)\]]|,\s*[^\d\s]|$)/.exec(texto.trim())?.[1];
}

/**
 * O que o cartão diz de uma citação montada, ou `null` quando não há o que dizer (uma fala sem referência
 * e sem aviso). `referencias` são as obras do trabalho. O ano leva a letra (2020a) quando a citação é de
 * uma obra só e o texto da citação a mostra.
 */
export function conteudoDoCartao(montada: CitacaoMontada | undefined, referencias: Referencia[], referenciaDaNota?: ReferenciasDasNotas): ConteudoDoCartao | null {
  if (!montada) return null;
  const porId = new Map(referencias.map((r) => [r.id, r]));
  const chamada = montada.pedacos.map((p) => p.texto).join("");
  // No sistema de notas (14d), o ano e a letra estão na nota: a forma curta dela também conta.
  const texto = montada.nota ? `${chamada} ${notaSemAsReferencias(montada.nota).map((p) => p.texto).join("")}` : chamada;
  // Na ordem em que o texto da citação as escreve (a norma pode pôr as obras em ordem alfabética): o cartão
  // segue o que a pessoa lê. O que o texto não mostra (um autor só por sigla) fica depois, como veio.
  const ondeAparece = (r: Referencia): number => {
    const primeiro = r.autores[0];
    const nome = primeiro ? ("instituicao" in primeiro ? primeiro.instituicao : primeiro.sobrenome) : "";
    const i = nome ? texto.toLowerCase().indexOf(nome.toLowerCase()) : -1;
    return i < 0 ? Number.POSITIVE_INFINITY : i;
  };
  const obras = montada.obras
    .flatMap((id) => (porId.has(id) ? [porId.get(id)!] : []))
    .map((r, i) => ({ r, i, onde: ondeAparece(r) }))
    .sort((a, b) => a.onde - b.onde || a.i - b.i)
    .map(({ r }) => r);
  const doCartao = obras.slice(0, OBRAS_NO_CARTAO).map((r): ObraNoCartao => {
    const { autores, ano, titulo } = resumoDaReferencia(r);
    const comLetra = obras.length === 1 ? texto.match(new RegExp(`\\b(${ano}[a-z])\\b`))?.[1] : undefined;
    const numero = obras.length === 1 ? numeroDaCitacao(chamada) : undefined;
    return { autores, ano: comLetra ?? ano, titulo, ...(numero ? { numero } : {}) };
  });
  // As mensagens vêm para seguir o "Atenção:" da janelinha, em minúscula: aqui abrem a frase.
  const avisos = [...new Set(montada.avisos.map((a) => a.mensagem.charAt(0).toUpperCase() + a.mensagem.slice(1)))];
  // Com a latina (14d-2), as duas formas: ela vale na mesma página da nota de que depende, e a outra, noutra página.
  const nota = montada.nota?.numero !== undefined ? `Nota ${numeroQueSai(montada.nota)}: ${notaComALatina(montada.nota, referenciaDaNota)}` : undefined;
  if (!doCartao.length && !avisos.length && !nota) return null;
  return { obras: doCartao, mais: Math.max(0, obras.length - OBRAS_NO_CARTAO), avisos, ...(nota ? { nota } : {}) };
}

// ---------------------------------------------------------------------------
// O desenho

/** Quanto o mouse espera em cima da citação antes do cartão aparecer: passar por cima sem querer não acende nada. */
export const ESPERA_DO_CARTAO_MS = 450;

let cartao: HTMLElement | null = null;
let relogio: ReturnType<typeof setTimeout> | undefined;
let parar: (() => void) | null = null;

/** Esconde o cartão (e cancela o que estava para aparecer). */
export function esconderOCartao() {
  clearTimeout(relogio);
  relogio = undefined;
  cartao?.remove();
  cartao = null;
  parar?.();
  parar = null;
}

function desenhar(c: ConteudoDoCartao): HTMLElement {
  const el = document.createElement("div");
  el.className = "cartao-da-citacao";
  el.setAttribute("role", "tooltip");
  for (const o of c.obras) {
    const obra = document.createElement("div");
    obra.className = "cartao-obra";
    const linha = document.createElement("div");
    linha.className = "cartao-quem";
    const autores = document.createElement("b");
    autores.textContent = o.autores;
    if (o.numero) {
      const numero = document.createElement("span");
      numero.className = "cartao-numero";
      numero.textContent = o.numero;
      linha.append(numero);
    }
    linha.append(autores, ` · ${o.ano}`);
    const titulo = document.createElement("div");
    titulo.className = "cartao-titulo";
    titulo.textContent = o.titulo;
    obra.append(linha, titulo);
    el.append(obra);
  }
  if (c.nota) {
    const nota = document.createElement("div");
    nota.className = "cartao-nota";
    nota.textContent = c.nota;
    el.append(nota);
  }
  if (c.mais) {
    const mais = document.createElement("div");
    mais.className = "cartao-mais";
    mais.textContent = c.mais === 1 ? "e mais 1 obra" : `e mais ${c.mais} obras`;
    el.append(mais);
  }
  for (const a of c.avisos) {
    const aviso = document.createElement("div");
    aviso.className = "cartao-aviso";
    aviso.textContent = a;
    el.append(aviso);
  }
  return el;
}

/** Mostra o cartão logo abaixo (ou acima, se não couber) da âncora, sem passar do cabeçalho nem da lateral. */
function mostrar(ancora: HTMLElement, c: ConteudoDoCartao) {
  esconderOCartao();
  const el = desenhar(c);
  el.style.visibility = "hidden";
  document.body.append(el);
  const p = posicaoDoRetangulo(ancora.getBoundingClientRect());
  const { x, y } = ondeFica(p, el.offsetWidth, el.offsetHeight, window.innerWidth, window.innerHeight, topoLivre());
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.visibility = "";
  cartao = el;
  // Rolar, clicar ou digitar fecha o cartão: ele não acompanha a citação (é só uma espiada).
  const fechar = () => esconderOCartao();
  document.addEventListener("scroll", fechar, true);
  document.addEventListener("mousedown", fechar, true);
  document.addEventListener("keydown", fechar, true);
  window.addEventListener("blur", fechar);
  const pararDeOuvir = aoMudarDeTamanho(fechar);
  parar = () => {
    document.removeEventListener("scroll", fechar, true);
    document.removeEventListener("mousedown", fechar, true);
    document.removeEventListener("keydown", fechar, true);
    window.removeEventListener("blur", fechar);
    pararDeOuvir();
  };
}

/** O mouse entrou na citação: o cartão aparece depois da espera, se ele ainda estiver lá. */
export function agendarOCartao(ancora: HTMLElement, conteudo: () => ConteudoDoCartao | null) {
  esconderOCartao();
  relogio = setTimeout(() => {
    relogio = undefined;
    const c = ancora.isConnected ? conteudo() : null;
    if (c) mostrar(ancora, c);
  }, ESPERA_DO_CARTAO_MS);
}

/** A nota no cartão: "Ibid., p. 5. Em outra página: SILVA, 2020, p. 5." com a latina; sem ela, a nota. */
function notaComALatina(nota: NotaMontada, referencias?: ReferenciasDasNotas): string {
  const deSempre = pedacosDaNota(nota, referencias).map((p) => p.texto).join("");
  const latina = pedacosDaLatina(nota);
  return latina ? `${latina.map((p) => p.texto).join("")} Em outra página: ${deSempre}` : deSempre;
}
