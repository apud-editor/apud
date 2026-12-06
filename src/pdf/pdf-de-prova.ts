// PDFs de prova para os testes da parte 5f-5a (arrastar o PDF): pequenos, feitos aqui, sem nenhum
// artigo de verdade. Cada um é um PDF mínimo e correto (a tabela de posições é calculada), com o
// texto em Helvetica, os dados do arquivo (título, assunto…) e o XMP que o teste pedir.
//
// Só os testes (e a conferência no Chrome, por scripts/pdfs-de-prova.ts) usam este arquivo.

export interface LinhaDeProva {
  texto: string;
  /** O tamanho da letra em pontos; o padrão é 11. */
  tamanho?: number;
}

export interface OpcoesDoPdfDeProva {
  /** As páginas, cada uma com as linhas de cima para baixo. Uma página sem linhas fica em branco (só imagem). */
  paginas: LinhaDeProva[][];
  /** O dicionário de informações do PDF (Title, Author, Subject, Keywords e outros). */
  info?: Record<string, string>;
  /** O texto XMP guardado no PDF (onde muitas revistas gravam o DOI). */
  xmp?: string;
}

/** O texto em bytes de um byte por letra (as letras de prova ficam no Latin-1). */
const emBytes = (texto: string): number[] => Array.from(texto, (c) => c.charCodeAt(0) & 0xff);

/** Um texto de PDF entre parênteses, com a barra e os parênteses protegidos. */
const literal = (t: string) => `(${t.replace(/[\\()]/g, (c) => `\\${c}`)})`;

export function pdfDeProva(opcoes: OpcoesDoPdfDeProva): Uint8Array {
  const objetos: string[] = [];
  /** Põe o objeto e devolve o número dele (o primeiro é o 1). */
  const novo = (conteudo: string) => objetos.push(conteudo);

  const nPaginas = opcoes.paginas.length;
  // Números fixos: 1 catálogo, 2 páginas, 3 fonte; depois, para cada página, a página e o conteúdo; no fim, as informações e o XMP.
  const primeiraPagina = 4;
  const numeroDoInfo = primeiraPagina + nPaginas * 2;
  const numeroDoXmp = numeroDoInfo + 1;
  const temInfo = !!opcoes.info && Object.keys(opcoes.info).length > 0;

  novo(`<< /Type /Catalog /Pages 2 0 R${opcoes.xmp ? ` /Metadata ${numeroDoXmp} 0 R` : ""} >>`);
  novo(`<< /Type /Pages /Count ${nPaginas} /Kids [${opcoes.paginas.map((_, i) => `${primeiraPagina + i * 2} 0 R`).join(" ")}] >>`);
  novo(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
  opcoes.paginas.forEach((linhas, i) => {
    novo(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${primeiraPagina + i * 2 + 1} 0 R >>`);
    let y = 780;
    const desenho = linhas.length
      ? linhas
          .map((l) => {
            const tamanho = l.tamanho ?? 11;
            const linha = `BT /F1 ${tamanho} Tf 50 ${y} Td ${literal(l.texto)} Tj ET`;
            y -= Math.round(tamanho * 1.6);
            return linha;
          })
          .join("\n")
      : "0.8 g 100 100 300 200 re f"; // sem letras: um retângulo, como uma página escaneada
    novo(`<< /Length ${emBytes(desenho).length} >>\nstream\n${desenho}\nendstream`);
  });
  if (temInfo) {
    novo(`<< ${Object.entries(opcoes.info!).map(([k, v]) => `/${k} ${literal(v)}`).join(" ")} >>`);
  } else novo("<< >>");
  if (opcoes.xmp) novo(`<< /Type /Metadata /Subtype /XML /Length ${emBytes(opcoes.xmp).length} >>\nstream\n${opcoes.xmp}\nendstream`);

  const saida: number[] = emBytes("%PDF-1.4\n%âãÏÓ\n");
  const posicoes: number[] = [];
  objetos.forEach((o, i) => {
    posicoes.push(saida.length);
    saida.push(...emBytes(`${i + 1} 0 obj\n${o}\nendobj\n`));
  });
  const inicioDaTabela = saida.length;
  const total = objetos.length + 1;
  let tabela = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (const p of posicoes) tabela += `${String(p).padStart(10, "0")} 00000 n \n`;
  tabela += `trailer\n<< /Size ${total} /Root 1 0 R${temInfo ? ` /Info ${numeroDoInfo} 0 R` : ""} >>\nstartxref\n${inicioDaTabela}\n%%EOF\n`;
  saida.push(...emBytes(tabela));
  return Uint8Array.from(saida);
}

/** O XMP de uma revista, com o DOI no lugar onde elas o gravam (prism:doi). */
export const xmpComDoi = (doi: string, tituloDaObra = "Artigo de prova") => {
  // O XMP é UTF-8 e o gerador escreve um byte por letra: as letras fora do ASCII vão como entidades (&#225;).
  const titulo = tituloDaObra.replace(/[^\x00-\x7f]/g, (c) => `&#${c.codePointAt(0)};`);
  return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:prism="http://prismstandard.org/namespaces/basic/2.0/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${titulo}</rdf:li></rdf:Alt></dc:title><prism:doi>${doi}</prism:doi></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
};
