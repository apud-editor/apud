// O que uma pessoa copia de um PDF, linha por linha, num leitor que não mexe nos espaços: as letras que estão no arquivo, na ordem dele.
// O pdf.js, sozinho, junta os espaços seguidos; aqui se lê cada letra desenhada. Só para os testes (R27d-1).

import type { Pdfjs } from "../src/pdf/leitor";

interface Letra {
  unicode?: string;
}
interface PaginaLida {
  getOperatorList: () => Promise<{ fnArray: number[]; argsArray: unknown[][] }>;
}

export async function comoSeCopia(pdf: Uint8Array): Promise<string[]> {
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as Pdfjs;
  const { OPS } = pdfjs as unknown as { OPS: Record<string, number> };
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf) }).promise;
  const linhas: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const { fnArray, argsArray } = await ((await doc.getPage(n)) as unknown as PaginaLida).getOperatorList();
    const alturas: number[] = [];
    let y = 0;
    let daLetra = 0;
    let antes: number | undefined;
    fnArray.forEach((f, i) => {
      if (f === OPS.save) alturas.push(y);
      else if (f === OPS.restore) y = alturas.pop() ?? 0;
      else if (f === OPS.transform) y += (argsArray[i] as number[])[5];
      else if (f === OPS.setTextMatrix) daLetra = Object.values((argsArray[i] as unknown as [Record<number, number>])[0])[5];
      else if (f === OPS.showText) {
        const escrito = (argsArray[i][0] as (Letra | number)[]).map((g) => (typeof g === "number" ? "" : (g.unicode ?? ""))).join("");
        const aqui = y + daLetra;
        if (antes === undefined || Math.abs(aqui - antes) > 3) linhas.push(escrito);
        else linhas[linhas.length - 1] += escrito;
        antes = aqui;
      }
    });
  }
  return linhas;
}
