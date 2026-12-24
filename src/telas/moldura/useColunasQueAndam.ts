// As colunas da tela de escrita andam sem refazer a página (R18b): a Estrutura, a coluna da direita, a Prévia e o texto.
//
// Antes, a largura da gaveta era animada, e a cada quadro o navegador media e arrumava o trabalho inteiro: num de 50
// páginas, de 40 a 100 ms por quadro. Agora a página vai de uma vez para o lugar final, uma medida só, e o que anda é o
// desenho dela (`transform`), que a placa de vídeo move sem perguntar nada à página:
// 1. logo antes de a tela mudar, guarda-se onde cada peça está (`AntesDeMudar`), mesmo no meio de outro movimento;
// 2. a tela muda, e o texto vai para o lugar dele (useTextoNoLugar.ts, que corre antes deste);
// 3. cada peça parte de onde estava e desliza até onde ficou, em 0,24 s.
// Interrompido no meio, o movimento novo parte de onde o de antes ia. No fim, nada fica escrito nas peças.
//
// A gaveta que muda de largura fica, enquanto anda, com a maior das duas larguras, e uma margem negativa devolve a diferença:
// para a página, ela já tem a largura final. O conteúdo da gaveta da esquerda não anda: ela o descobre e o cobre.

import { useLayoutEffect, useRef, type RefObject } from "react";
import { CURVA, podeAnimar } from "../../tema/saida";
import { TEMPO_DA_GAVETA_MS } from "./GavetaDaMoldura";

/** Onde cada coisa está na tela, em px. */
export interface LugarDasColunas {
  /** A borda esquerda do texto escrito, e a direita da folha (onde fica a barra de rolagem). */
  texto: number;
  folha: number;
  /** A borda direita da gaveta da esquerda e a borda esquerda do que está aberto à direita. */
  esquerda: number;
  direita: number;
}

const gavetaDe = (raiz: HTMLElement, lado: "esquerda" | "direita") => raiz.querySelector<HTMLElement>(`:scope > .md-gaveta[data-lado="${lado}"]`);
const dentroDe = (gaveta: HTMLElement | null) => gaveta?.querySelector<HTMLElement>(":scope > .md-gaveta__dentro:not([data-saindo])") ?? null;
const folhaDe = (raiz: HTMLElement) => raiz.querySelector<HTMLElement>(":scope > .folha");

/** A borda onde a gaveta da direita encosta: a da tira de ícones (ou a da tela, sem ela, no modo foco). */
function fimDaDireita(raiz: HTMLElement): number {
  // Sem `:scope >`: a tira fica dentro da região dela (ColunaDeIcones.tsx). Sem achá-la, as colunas passavam 48 px do lugar.
  const tira = raiz.querySelector(".md-tira")?.getBoundingClientRect();
  return tira?.width ? tira.left : raiz.getBoundingClientRect().right;
}

export function medirAsColunas(raiz: HTMLElement): LugarDasColunas | null {
  const folha = folhaDe(raiz);
  const texto = folha?.querySelector<HTMLElement>(":scope .texto");
  if (!folha || !texto) return null;
  // No modo foco, a coluna da direita fica montada, mas fora da tela (sem largura nenhuma).
  const direita = dentroDe(gavetaDe(raiz, "direita"))?.getBoundingClientRect();
  const esquerda = gavetaDe(raiz, "esquerda");
  const comeco = raiz.getBoundingClientRect().left;
  return {
    texto: texto.getBoundingClientRect().left + parseFloat(getComputedStyle(texto).paddingLeft),
    folha: folha.getBoundingClientRect().right,
    esquerda: esquerda && dentroDe(esquerda) ? esquerda.getBoundingClientRect().right : comeco,
    direita: Math.min(direita?.width ? direita.left : Infinity, fimDaDireita(raiz)),
  };
}

export class ColunasQueAndam {
  private antes: LugarDasColunas | null = null;
  private andando: Animation[] = [];
  private limpar: (() => void)[] = [];

  constructor(private raiz: () => HTMLElement | null) {}

  /** Verdadeiro no meio de um movimento: a folha está com uma largura emprestada, e o texto não se arruma por ela. */
  get emMovimento() {
    return this.andando.length > 0;
  }

  /** Logo antes de a tela mudar: guarda o lugar de tudo e tira o movimento que estava no meio. */
  fotografar() {
    const raiz = this.raiz();
    this.antes = raiz && podeAnimar() ? medirAsColunas(raiz) : null;
    this.parar();
  }

  /** Tudo no lugar final, já. */
  parar() {
    const andando = this.andando;
    this.andando = [];
    for (const a of andando) a.cancel();
    for (const f of this.limpar.splice(0)) f();
  }

  /** A tela mudou: cada peça parte de onde estava. */
  partir() {
    const raiz = this.raiz();
    const antes = this.antes;
    this.antes = null;
    if (!raiz || !antes || !podeAnimar()) return;
    const agora = medirAsColunas(raiz);
    const folha = folhaDe(raiz);
    if (!agora || !folha) return;
    const esquerda = gavetaDe(raiz, "esquerda");
    const direita = gavetaDe(raiz, "direita");
    const comeco = raiz.getBoundingClientRect().left;
    const fim = fimDaDireita(raiz);

    // Todas as medidas primeiro; depois, o que se escreve.
    const larguraDaEsquerda = esquerda?.hasAttribute("data-aberta") ? agora.esquerda - comeco : 0;
    const eraDaEsquerda = antes.esquerda - comeco;
    const camada = !!direita?.hasAttribute("data-camada");
    const daDireita = dentroDe(direita);
    const larguraDaDireita = direita?.hasAttribute("data-aberta") ? fim - agora.direita : 0;
    const eraDaDireita = Math.min(fim - antes.direita, camada ? (daDireita?.offsetWidth ?? 0) : Infinity);
    const anda = antes.texto - agora.texto;

    if (esquerda && Math.abs(larguraDaEsquerda - eraDaEsquerda) > 0.5) {
      const maior = Math.max(larguraDaEsquerda, eraDaEsquerda);
      this.emprestar(esquerda, maior, larguraDaEsquerda, "margin-right");
      this.andar(esquerda, eraDaEsquerda - maior, larguraDaEsquerda - maior);
      this.andar(dentroDe(esquerda), maior - eraDaEsquerda, maior - larguraDaEsquerda);
    }
    if (direita && daDireita && Math.abs(larguraDaDireita - eraDaDireita) > 0.5) {
      const maior = Math.max(larguraDaDireita, eraDaDireita);
      if (!camada) this.emprestar(direita, maior, larguraDaDireita, "margin-left");
      this.andar(camada ? daDireita : direita, maior - eraDaDireita, maior - larguraDaDireita);
      // Encolhendo sem fechar (a Prévia dá o lugar às Referências): o conteúdo já está no lugar dele, e não anda.
      if (!camada && larguraDaDireita > 0 && larguraDaDireita < maior) this.andar(daDireita, maior - larguraDaDireita, 0);
    }
    if (Math.abs(anda) > 0.5) {
      // Abrindo a coluna, a folha vai ficar mais estreita: enquanto anda, ela continua até onde ia, por baixo da coluna.
      const sobra = antes.folha - (agora.folha + anda);
      if (sobra > 0) this.escrever(folha, "margin-right", `${-sobra}px`);
      this.andar(folha, anda, 0);
    }
    const lugarDoLocalizar = raiz.querySelector<HTMLElement>(":scope > .localizar-lugar");
    if (lugarDoLocalizar && antes.folha !== agora.folha) this.andar(lugarDoLocalizar, antes.folha - agora.folha, 0);

    const ultima = this.andando.at(-1);
    if (ultima) ultima.onfinish = () => this.andando.at(-1) === ultima && this.parar();
  }

  private andar(el: HTMLElement | null, de: number, ate: number) {
    if (!el) return;
    this.andando.push(el.animate({ transform: [`translateX(${de}px)`, `translateX(${ate}px)`] }, { duration: TEMPO_DA_GAVETA_MS, easing: CURVA, fill: "both" }));
  }

  private emprestar(gaveta: HTMLElement, maior: number, daPagina: number, margem: "margin-left" | "margin-right") {
    gaveta.toggleAttribute("data-andando", true);
    this.limpar.push(() => gaveta.removeAttribute("data-andando"));
    this.escrever(gaveta, "min-width", `${maior}px`);
    this.escrever(gaveta, margem, `${daPagina - maior}px`);
  }

  private escrever(el: HTMLElement, nome: string, valor: string) {
    el.style.setProperty(nome, valor);
    this.limpar.push(() => el.style.removeProperty(nome));
  }
}

/** Chame depois do `useTextoNoLugar`: o movimento parte com a página já no lugar final. `chave` muda quando as colunas mudam. */
export function useColunasQueAndam(raiz: RefObject<HTMLElement | null>, colunas: ColunasQueAndam, chave: string) {
  const primeira = useRef(true);
  useLayoutEffect(() => {
    if (primeira.current) primeira.current = false;
    else colunas.partir();
  }, [chave, colunas]);
  useLayoutEffect(() => () => colunas.parar(), [colunas, raiz]);
}
