// A imagem de uma figura, na tela do texto: um <img> e, quando ela é um PDF (R27e-2), o desenho da página dele.
//
// O PDF só se desenha quando a figura chega perto da parte à vista, para um trabalho com vinte gráficos abrir depressa, e na
// largura em que ela aparece: se a pessoa aumenta o zoom do texto, ela se desenha de novo, maior. Até lá, o lugar dela já tem o
// tamanho certo, e o texto não pula. O desenho não vai para o trabalho.

import { deBase64, PNG_EM_BRANCO } from "../conversor/elementos";
import type { Imagem } from "../documento/modelo";
import type { DesenharPdf } from "../pdf/desenho";
import { desenharNoWorker } from "../pdf/motor-do-desenho";
import { enderecoDaImagem } from "./imagens";

/** A largura do desenho sobe de tanto em tanto, para não se refazer a cada pixel. */
const PASSO_DA_LARGURA = 800;
const LARGURA_MAXIMA = 3200;

/** O que já foi desenhado, por imagem e largura: rolar o texto para lá e para cá não desenha outra vez. */
const guardados = new Map<string, Promise<Blob | null>>();
const GUARDADOS_NO_MAXIMO = 40;

function desenho(imagem: Imagem, largura: number, desenhar: DesenharPdf): Promise<Blob | null> {
  const chave = `${imagem.id}@${largura}`;
  let feito = guardados.get(chave);
  if (!feito) {
    feito = desenhar(deBase64(imagem.dados), { largura, ...(imagem.pagina ? { pagina: imagem.pagina } : {}) })
      .then((p) => (p ? new Blob([p.png as BlobPart], { type: "image/png" }) : null))
      .catch(() => null);
    // O que não se desenhou pode ter sido um tropeço: na próxima vez, tenta de novo.
    void feito.then((b) => !b && guardados.delete(chave));
  }
  guardados.delete(chave);
  guardados.set(chave, feito);
  for (const velha of guardados.keys()) {
    if (guardados.size <= GUARDADOS_NO_MAXIMO) break;
    guardados.delete(velha);
  }
  return feito;
}

/** O que o lugar da figura diz quando o PDF dela não se desenha. */
export const NAO_SE_DESENHA = "Atenção: não foi possível desenhar o PDF desta figura.";

export interface ImagemNaTela {
  el: HTMLImageElement;
  /** Para de vigiar: a figura saiu da tela ou trocou de imagem. */
  soltar: () => void;
}

/** O <img> da figura. `aoFalhar`: o PDF não se desenhou. */
export function imagemNaTela(imagem: Imagem, aoFalhar: () => void, desenhar: DesenharPdf = desenharNoWorker): ImagemNaTela {
  const el = document.createElement("img");
  el.alt = imagem.nome ?? "Imagem da figura";
  if (imagem.formato !== "pdf") {
    el.src = enderecoDaImagem(imagem);
    return { el, soltar: () => {} };
  }
  el.className = "figura-em-pdf";
  el.src = `data:image/png;base64,${PNG_EM_BRANCO}`;
  if (imagem.largura && imagem.altura) {
    // O tamanho natural: o PDF conta em pontos (72 por polegada), e a tela, em 96. A largura escolhida e a da parte mandam nele.
    el.width = Math.round((imagem.largura * 96) / 72);
    el.style.aspectRatio = `${imagem.largura} / ${imagem.altura}`;
  }
  let solta = false;
  let desenhada = 0;
  let perto = false;
  let endereco = "";
  const desenharSePrecisar = () => {
    if (solta || !perto) return;
    const precisa = (el.getBoundingClientRect().width || el.clientWidth) * (window.devicePixelRatio || 1);
    const largura = Math.min(LARGURA_MAXIMA, Math.max(1, Math.ceil(precisa / PASSO_DA_LARGURA)) * PASSO_DA_LARGURA);
    if (largura <= desenhada) return;
    desenhada = largura;
    void desenho(imagem, largura, desenhar).then((blob) => {
      if (solta || desenhada !== largura) return;
      if (!blob) {
        if (!endereco) return aoFalhar();
        // O desenho maior (com o zoom) falhou: fica o que já estava, e na próxima medida se tenta de novo.
        desenhada = Number(el.dataset.desenhada);
        return;
      }
      // O endereço vale enquanto a figura está na tela: a cópia que se arrasta leva o mesmo.
      const antigo = endereco;
      endereco = URL.createObjectURL(blob);
      el.src = endereco;
      if (antigo) URL.revokeObjectURL(antigo);
      el.dataset.desenhada = String(largura);
    });
  };
  const vigia =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
          (entradas) => {
            perto = entradas[entradas.length - 1].isIntersecting;
            desenharSePrecisar();
          },
          // Uma tela antes e uma depois: ao rolar, a figura já chega desenhada. Quem rola é a área do texto, e não a janela.
          { rootMargin: "100% 0px", scrollMargin: "100% 0px" } as IntersectionObserverInit,
        );
  const medidas = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(desenharSePrecisar);
  vigia?.observe(el);
  medidas?.observe(el);
  if (!vigia) {
    perto = true;
    desenharSePrecisar();
  }
  return {
    el,
    soltar: () => {
      solta = true;
      vigia?.disconnect();
      medidas?.disconnect();
      if (endereco) URL.revokeObjectURL(endereco);
    },
  };
}
