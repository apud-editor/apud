// Os nomes dos campos do CSL-JSON que o Apud guarda sem lugar (`semForma`), como a tela os diz: no aviso do que
// ficou de fora ao trazer (5f-2) e na linha do que está guardado com a obra, no formulário (R0c-2).

/** O nome de cada campo do CSL-JSON que pode ficar de fora, como a tela o diz. */
export const NOME_DO_CAMPO: Record<string, string> = {
  note: "o campo Extra (note)",
  // Os que ficam guardados quando não se leem (R0c-8): o autor e a data escritos de um jeito que o Apud não entende.
  author: "os autores",
  issued: "a data",
  accessed: "a data de acesso",
  "original-date": "a data da obra original",
  submitted: "a data do depósito",
  "container-author": "os autores da obra maior",
  translator: "os tradutores",
  publisher: "a editora",
  DOI: "o DOI",
  keyword: "as palavras-chave",
  PMID: "o PMID",
  PMCID: "o PMCID",
  "title-short": "o título curto",
  "collection-editor": "quem organizou a coleção",
  "reviewed-author": "o autor da obra resenhada",
  "reviewed-title": "o título da obra resenhada",
  "event-date": "a data do evento",
  "available-date": "a data em que ficou disponível",
  dimensions: "as dimensões",
  section: "a seção",
  status: "a situação (no prelo…)",
  source: "a fonte (o catálogo de onde veio)",
  references: "as referências",
  "archive-place": "a cidade do arquivo",
  jurisdiction: "a jurisdição",
  chapter: "o número do capítulo",
  editor: "os organizadores",
  number: "o número",
  issue: "o número do fascículo",
  medium: "o suporte",
  genre: "o gênero",
  archive: "o arquivo",
  archive_location: "o lugar no arquivo",
  authority: "a autoridade",
};

/** O nome do campo de fora como rótulo: "o campo Extra (note)" vira "Extra (note)"; o que não está na lista fica como veio. */
export function rotuloDoCampoDeFora(campo: string): string {
  const nome = NOME_DO_CAMPO[campo]?.replace(/^(?:o campo |os |as |o |a )/, "");
  return nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : campo;
}
