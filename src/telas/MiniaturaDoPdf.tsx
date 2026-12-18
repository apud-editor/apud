// A miniatura da primeira página de um PDF pronto (17b, pendência 9): a capa, a
// folha de rosto, a página em branco e a ficha catalográfica em PDF, na tela da
// Abertura. Antes era o ícone "PDF" e o nome do arquivo.
//
// É o mesmo desenho que leva a página ao Word e ao PDF/A (src/pdf/desenho.ts, 6b-1c),
// numa resolução de miniatura, dentro do worker. Enquanto desenha, a caixa do
// ícone mostra a abelha das esperas pequenas (a espera só aparece se demorar);
// se o PDF não desenha (estragado, com senha), fica o ícone, como antes.

import { useEffect, useState } from "react";
import { deBase64 } from "../conversor/elementos";
import type { Imagem } from "../documento/modelo";
import IconeDaPeca from "../pecas/Icone";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { LARGURA_DA_MINIATURA, type DesenharPdf } from "../pdf/desenho";
import { desenharNoWorker } from "../pdf/motor-do-desenho";

/** O desenho da miniatura de um PDF em base64, como um endereço de imagem (blob:); undefined quando o PDF não desenha. */
export async function miniaturaDoPdf(dados: string, desenhar: DesenharPdf = desenharNoWorker): Promise<string | undefined> {
  const pagina = await desenhar(deBase64(dados), { largura: LARGURA_DA_MINIATURA });
  return pagina ? URL.createObjectURL(new Blob([pagina.png as BlobPart], { type: "image/png" })) : undefined;
}

export default function MiniaturaDoPdf({ imagem, alt = "", desenhar }: { imagem: Imagem; alt?: string; desenhar?: DesenharPdf }) {
  const [miniatura, setMiniatura] = useState<string | undefined>(undefined);
  const [desenhando, setDesenhando] = useState(true);
  const espera = useEspera(desenhando);
  useEffect(() => {
    let atual = true;
    let url: string | undefined;
    setMiniatura(undefined);
    setDesenhando(true);
    void miniaturaDoPdf(imagem.dados, desenhar)
      .catch(() => undefined)
      .then((feita) => {
        url = feita;
        if (!atual) {
          if (feita) URL.revokeObjectURL(feita);
          return;
        }
        setMiniatura(feita);
        setDesenhando(false);
      });
    return () => {
      atual = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imagem.dados, desenhar]);

  // A miniatura só entra depois que a abelha (se apareceu) termina a página.
  if (miniatura && !espera.visivel) return <img className="ab-ficha-miniatura" src={miniatura} alt={alt} />;
  return (
    <span className="ab-ficha-pdf" aria-hidden="true">
      {espera.visivel ? <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} /> : <IconeDaPeca nome="trabalho" tamanho={20} />}
      <span>{desenhando ? "Desenhando" : "PDF"}</span>
    </span>
  );
}
