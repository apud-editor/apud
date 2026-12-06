// Gera PDFs de prova para conferir a parte 5f-5a no navegador: arrastar para a gaveta e para a Biblioteca.
// Uso: npm run pdfs-de-prova -- <pasta de saída>   (sem a pasta, vai para testes/prova/saida/pdfs/)
// Nenhum é um artigo de verdade: são PDFs mínimos feitos por src/pdf/pdf-de-prova.ts.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PASTA_PROVA } from "./prova-lib";
import { pdfDeProva, xmpComDoi } from "../src/pdf/pdf-de-prova";

const pasta = process.argv[2] ?? join(PASTA_PROVA, "saida", "pdfs");
mkdirSync(pasta, { recursive: true });

const pagina = (titulo: string, ...mais: string[]) => [{ texto: "REVISTA DE PROVA - v. 1, n. 1", tamanho: 9 }, { texto: titulo, tamanho: 20 }, { texto: "Autor de Prova", tamanho: 12 }, ...mais.map((texto) => ({ texto }))];
const salvar = (nome: string, bytes: Uint8Array) => {
  writeFileSync(join(pasta, nome), bytes);
  console.log(`  ${nome}`);
};

salvar("com-doi-no-texto.pdf", pdfDeProva({ paginas: [pagina("Pedagogia da autonomia: saberes necessários", "DOI: 10.1590/prova.2020.001")] }));
salvar("com-doi-no-xmp.pdf", pdfDeProva({ paginas: [pagina("Letramento digital na formação docente")], xmp: xmpComDoi("10.5555/do.xmp", "Letramento digital na formação docente") }));
salvar("com-isbn.pdf", pdfDeProva({ paginas: [[{ texto: "Metodologia da pesquisa", tamanho: 24 }], [{ texto: "Editora de Prova" }], [{ texto: "Dados de catalogação" }, { texto: "ISBN 978-85-359-1484-9" }]] }));
salvar("sem-doi-com-titulo.pdf", pdfDeProva({ paginas: [pagina("A escola e o letramento nas séries iniciais", "Resumo: texto de prova.")] }));
salvar("sem-doi-sem-titulo.pdf", pdfDeProva({ paginas: [[{ texto: "oi" }]] }));
salvar("doi-so-no-fim.pdf", pdfDeProva({ paginas: [pagina("Artigo com referências no fim"), [{ texto: "Corpo do artigo." }], [{ texto: "Referências" }, { texto: "SILVA, J. Obra citada. doi:10.1111/citada.no.fim" }]] }));
salvar("escaneado.pdf", pdfDeProva({ paginas: [[], []] }));
salvar("nao-e-pdf.pdf", new TextEncoder().encode("isto é só um texto"));
console.log(`PDFs de prova em ${pasta}`);
