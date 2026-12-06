// As contas da tela de trazer PDFs (5f-5a), separadas da tela para os testes: de cada PDF lido ao que a tela mostra.

import { novoIdDeReferencia } from "../documento/modelo";
import { AVISO_DO_DOI_DE_OUTRA_OBRA } from "../pdf/achados";
import type { LeituraDoPdf } from "../pdf/ler-obra";
import { avisoDaBuscaPeloTitulo, buscaDoPdf, motivoSemIdentificador, type DesfechoDoPdf } from "../pdf/obra-do-pdf";
import type { BuscaInicial } from "./BuscaDeObra";
import type { ObraDaLista, PdfSemObra } from "./TrazerObras";

/**
 * O que um PDF só deixa pronto no campo de buscar (a gaveta e o Painel): o DOI ou ISBN achado (a busca roda sozinha) ou, sem eles,
 * o título que se leu, para a pessoa conferir e buscar (o campo abre vazio quando não há um título confiável).
 */
export function buscaDeUmPdf(leitura: LeituraDoPdf): Omit<BuscaInicial, "chave"> {
  const texto = buscaDoPdf(leitura);
  if (texto) return { texto, buscarJa: true, doPdf: { nome: leitura.nome, primeiraPagina: leitura.primeiraPagina } };
  return { texto: leitura.titulo ?? "", buscarJa: false, aviso: avisoDaBuscaPeloTitulo(leitura.nome, motivoSemIdentificador(leitura), leitura.titulo) };
}

/** A busca pelo título de um PDF da lista em que a obra não foi achada. */
export const buscaPeloTituloDe = (p: PdfSemObra): Omit<BuscaInicial, "chave"> => ({ texto: p.titulo ?? "", buscarJa: false, aviso: avisoDaBuscaPeloTitulo(p.nome, p.motivo, p.titulo) });

/**
 * A lista de vários PDFs: as obras achadas (cada uma diz de onde veio, e o aviso de que o DOI pode ser de outra obra fica à vista) e, à
 * parte, os PDFs sem obra. Os códigos não se repetem entre as obras lidas juntas nem com os `existentes` (cada busca sorteou o dela
 * sem saber das outras). Os cancelados ficam de fora.
 */
export function listaDosPdfs(desfechos: readonly DesfechoDoPdf[], existentes: Iterable<string>, sorteio?: () => number): { obras: ObraDaLista[]; semObra: PdfSemObra[] } {
  const obras: ObraDaLista[] = [];
  const semObra: PdfSemObra[] = [];
  const usados = new Set(existentes);
  for (const d of desfechos) {
    if (d.tipo === "achou") {
      const id = usados.has(d.referencia.id) ? novoIdDeReferencia(usados, sorteio) : d.referencia.id;
      usados.add(id);
      obras.push({
        referencia: id === d.referencia.id ? d.referencia : { ...d.referencia, id },
        perdas: [],
        nota: `pelo ${d.via === "doi" ? "DOI" : "ISBN"} achado em ${d.nome}`,
        alerta: d.avisos.includes(AVISO_DO_DOI_DE_OUTRA_OBRA) ? AVISO_DO_DOI_DE_OUTRA_OBRA : undefined,
        origemDaBusca: { servico: d.origem, busca: d.via, avisos: d.avisos, doPdf: d.nome },
      });
    } else if (d.tipo === "sem-obra") semObra.push({ nome: d.nome, motivo: d.motivo, titulo: d.titulo });
  }
  return { obras, semObra };
}

/** A frase do alto da lista de PDFs. */
export function introducaoDosPdfs(pdfs: number, achadas: number): string {
  const li = `Li ${pdfs === 1 ? "1 PDF" : `${pdfs} PDFs`}`;
  return achadas === 0
    ? `${li} e não achei nenhuma obra. Use “Buscar pelo título” em cada um.`
    : `${li} e achei ${achadas === 1 ? "1 obra" : `${achadas} obras`}. Marque as que quer trazer; clique em “Conferir” para ver ou corrigir uma obra antes.`;
}
