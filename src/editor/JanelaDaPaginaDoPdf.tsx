// A janela que pergunta qual página de um PDF entra na figura (R27e-2). Só aparece quando o arquivo tem mais de uma. As
// miniaturas se desenham quando chegam perto da parte à vista: um artigo inteiro tem dezenas de páginas.

import { useEffect, useRef, useState } from "react";
import { Botao } from "../pecas/Botao";
import { aoTeclarNoGrupo } from "../pecas/grupo-de-opcoes";
import { Janela } from "../pecas/Janela";
import type { DesenharPdf } from "../pdf/desenho";
import { desenharNoWorker } from "../pdf/motor-do-desenho";
import type { PdfParaEscolher } from "./figura-em-pdf";

/** A largura do desenho da miniatura, em pixels: o dobro da que ela ocupa na tela. */
const LARGURA_DO_DESENHO = 264;

interface Props {
  pdf: PdfParaEscolher;
  aoEscolher: (pagina: number) => void;
  aoFechar: () => void;
  desenhar?: DesenharPdf;
}

export default function JanelaDaPaginaDoPdf({ pdf, aoEscolher, aoFechar, desenhar = desenharNoWorker }: Props) {
  const [escolhida, setEscolhida] = useState("1");
  const paginas = Array.from({ length: pdf.paginas }, (_, i) => String(i + 1));
  const usar = () => aoEscolher(Number(escolhida));
  return (
    <Janela
      titulo="Qual página entra na figura?"
      largura={680}
      focoInicial='[aria-checked="true"]'
      frase={<span className="pp-arquivo">{pdf.nome}</span>}
      aoFechar={aoFechar}
      acoes={
        <>
          <Botao altura={36} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" altura={36} onClick={usar}>
            Usar esta página
          </Botao>
        </>
      }
    >
      <div
        className="pp-paginas"
        role="radiogroup"
        aria-label="Página do PDF"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            usar();
          } else aoTeclarNoGrupo(e, paginas, escolhida, setEscolhida);
        }}
      >
        {paginas.map((p) => (
          <button key={p} type="button" role="radio" className="pp-pagina" aria-checked={p === escolhida} tabIndex={p === escolhida ? 0 : -1} onClick={() => setEscolhida(p)} onDoubleClick={() => aoEscolher(Number(p))}>
            <Miniatura pdf={pdf} pagina={Number(p)} desenhar={desenhar} />
            <span>Página {p}</span>
          </button>
        ))}
      </div>
    </Janela>
  );
}

function Miniatura({ pdf, pagina, desenhar }: { pdf: PdfParaEscolher; pagina: number; desenhar: DesenharPdf }) {
  const lugar = useRef<HTMLSpanElement>(null);
  const [endereco, setEndereco] = useState<string>();
  useEffect(() => {
    let atual = true;
    let feito: string | undefined;
    const pedir = () =>
      void desenhar(pdf.bytes, { largura: LARGURA_DO_DESENHO, pagina })
        .catch(() => undefined)
        .then((desenho) => {
          if (!atual || !desenho) return;
          feito = URL.createObjectURL(new Blob([desenho.png as BlobPart], { type: "image/png" }));
          setEndereco(feito);
        });
    const vigia =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entradas) => {
            if (!entradas.some((e) => e.isIntersecting)) return;
            vigia?.disconnect();
            pedir();
          });
    if (vigia && lugar.current) vigia.observe(lugar.current);
    else pedir();
    return () => {
      atual = false;
      vigia?.disconnect();
      if (feito) URL.revokeObjectURL(feito);
    };
  }, [pdf, pagina, desenhar]);
  return (
    <span ref={lugar} className="pp-miniatura">
      {endereco ? <img src={endereco} alt="" /> : <span className="pp-folha" />}
    </span>
  );
}
