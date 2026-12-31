// A página do teste da figura em PDF e em SVG (figura-em-pdf.test.ts): as mesmas funções do programa, com o desenho do PDF trocado
// por um quadrado (o do programa mora num worker, que esta página não tem).

import { imagemNaTela } from "../../src/editor/figura-na-tela";
import { svgNaPagina } from "../../src/pdf/svg-na-pagina";
import "../../src/estilo/indice.css";

const pedidos: number[] = [];

/** Vinte gráficos em PDF numa área que rola, um embaixo do outro. */
function porVinte() {
  const area = document.getElementById("a")!;
  for (let i = 0; i < 20; i++) {
    const quadro = document.createElement("div");
    quadro.className = "figura-imagem";
    const { el } = imagemNaTela({ id: `g${i}`, formato: "pdf", dados: "AAAA", largura: 245, altura: 173 }, () => {}, async (_b, o) => {
      pedidos.push(i);
      const tela = document.createElement("canvas");
      tela.width = o!.largura!;
      tela.height = Math.round((o!.largura! * 173) / 245);
      const blob = await new Promise<Blob>((f) => tela.toBlob((b) => f(b!)));
      return { png: new Uint8Array(await blob.arrayBuffer()), largura: tela.width, altura: tela.height };
    });
    quadro.append(el);
    area.append(quadro);
  }
}

/** Desenha o SVG e diz o tamanho e quantos pontos têm tinta. */
async function desenharSvg(svg: string, largura: number) {
  const feito = await svgNaPagina(new TextEncoder().encode(svg), largura);
  if (!feito) return null;
  const imagem = await createImageBitmap(new Blob([feito.png as BlobPart], { type: "image/png" }));
  const tela = new OffscreenCanvas(imagem.width, imagem.height);
  const c = tela.getContext("2d")!;
  c.drawImage(imagem, 0, 0);
  const { data } = c.getImageData(0, 0, tela.width, tela.height);
  let tinta = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 40) tinta++;
  return { largura: imagem.width, altura: imagem.height, tinta: tinta / (data.length / 4) };
}

Object.assign(window, {
  porVinte,
  desenharSvg,
  pedidos: () => [...pedidos],
  medidas: () => Array.from(document.querySelectorAll<HTMLImageElement>("#a img"), (i) => [Math.round(i.getBoundingClientRect().width), Math.round(i.getBoundingClientRect().height)]),
  pronto: true,
});
