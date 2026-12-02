// "As obras mudaram na biblioteca" (5e-2): o texto da faixa e as linhas da
// janela, no jeito de "o modelo mudou" (o-modelo-mudou.ts). Só conta, sem tela.
//
// Uma obra do trabalho mudou na biblioteca quando foi corrigida em outro
// trabalho (src/biblioteca: `oQueMudouNaBiblioteca`). A janela mostra, por obra,
// cada campo que mudou, do que está no trabalho para o que está na biblioteca.

import type { Autor, Data, Evento, Publicacao, Referencia } from "../documento/modelo";
import { ehInstituicao } from "../documento/modelo";
import type { ObraQueMudou } from "../biblioteca/biblioteca";
import { NOME_DO_TIPO_NA_TELA } from "../referencias/formulario";
import { resumoDaReferencia } from "../referencias/lista";

/** Os nomes dos campos como o formulário da obra os escreve. */
export const ROTULO_DO_CAMPO: Record<string, string> = {
  tipo: "Tipo",
  autores: "Autores",
  titulo: "Título",
  subtitulo: "Subtítulo",
  data: "Data",
  dataIncerta: "Data incerta",
  edicao: "Edição",
  cidade: "Cidade",
  editora: "Editora",
  paginas: "Páginas",
  numeroEletronico: "Número do artigo",
  folhas: "Total de folhas",
  tipoDoTrabalho: "Tipo do trabalho",
  grau: "Grau",
  repositorio: "Repositório",
  serie: "Série",
  numeroNaSerie: "Número na série",
  ementa: "Ementa",
  perfil: "Perfil",
  tipoDaPostagem: "Tipo da postagem",
  evento: "Evento",
  publicacao: "Publicada em",
  doi: "DOI",
  url: "Endereço",
  acesso: "Acesso em",
  autoresOrganizadores: "Organizadores",
  notas: "Notas",
};

const SEM_VALOR = "(vazio)";

const nomeDoAutor = (a: Autor) => (ehInstituicao(a) ? a.instituicao : a.prenomes ? `${a.sobrenome}, ${a.prenomes}` : a.sobrenome);

const dataEmTexto = (d: Data) => [d.dia ? String(d.dia).padStart(2, "0") : "", d.mes ? String(d.mes).padStart(2, "0") : "", String(d.ano)].filter(Boolean).join("/");

const juntar = (partes: Array<string | undefined>) => partes.filter((p): p is string => !!p && p.trim() !== "").join(" · ");

const publicacaoEmTexto = (p: Publicacao) =>
  juntar([
    p.subtitulo ? `${p.titulo}: ${p.subtitulo}` : p.titulo,
    p.cidade,
    p.volume ? `v. ${p.volume}` : undefined,
    p.numero ? `n. ${p.numero}` : undefined,
    p.tituloAbreviado ? `abreviado: ${p.tituloAbreviado}` : undefined,
    p.organizadores?.length ? `org.: ${p.organizadores.map(nomeDoAutor).join("; ")}` : undefined,
  ]);

const eventoEmTexto = (e: Evento) => juntar([e.numero ? `${e.numero}. ${e.nome}` : e.nome, e.ano, e.cidade]);

/** O valor de um campo da obra como a janela o escreve, ou "(vazio)". */
export function valorDoCampo(r: Referencia, campo: string): string {
  const v = (r as unknown as Record<string, unknown>)[campo];
  if (v === undefined || v === null || v === "") return SEM_VALOR;
  switch (campo) {
    case "tipo":
      return NOME_DO_TIPO_NA_TELA[r.tipo];
    case "autores":
      return r.autores.length ? r.autores.map(nomeDoAutor).join("; ") : SEM_VALOR;
    case "data":
    case "acesso":
      return dataEmTexto(v as Data);
    case "publicacao":
      return publicacaoEmTexto(v as Publicacao) || SEM_VALOR;
    case "evento":
      return eventoEmTexto(v as Evento) || SEM_VALOR;
    case "autoresOrganizadores":
      return v ? "sim" : "não";
    default:
      return typeof v === "string" || typeof v === "number" ? String(v) : SEM_VALOR;
  }
}

/** Uma mudança de campo: o que está no trabalho e o que está na biblioteca. */
export interface MudancaDeCampo {
  campo: string;
  rotulo: string;
  antes: string;
  depois: string;
}

/** Uma obra da janela. */
export interface LinhaDaObraQueMudou {
  /** O código da obra no trabalho. */
  obra: string;
  /** "Freire (1987)". */
  titulo: string;
  /** O título da obra, para quem não reconhece só pelo autor. */
  nome: string;
  mudancas: MudancaDeCampo[];
}

/** Quantos campos a linha mostra antes do "e mais N". */
export const CAMPOS_POR_OBRA = 5;

/** As linhas da janela, na ordem em que as obras mudaram. A obra que o trabalho já não tem fica de fora. */
export function linhasDasObrasQueMudaram(mudaram: readonly ObraQueMudou[], referencias: readonly Referencia[]): LinhaDaObraQueMudou[] {
  const porCodigo = new Map(referencias.map((r) => [r.id, r]));
  return mudaram.flatMap((m) => {
    const doTrabalho = porCodigo.get(m.obra);
    if (!doTrabalho) return [];
    const resumo = resumoDaReferencia(doTrabalho);
    return [
      {
        obra: m.obra,
        titulo: `${resumo.autores} (${resumo.ano})`,
        nome: resumo.titulo,
        mudancas: m.campos.map((campo) => ({
          campo,
          rotulo: ROTULO_DO_CAMPO[campo] ?? campo,
          antes: valorDoCampo(doTrabalho, campo),
          depois: valorDoCampo(m.naBiblioteca.obra, campo),
        })),
      },
    ];
  });
}

/** A frase da faixa: "1 obra deste trabalho mudou na biblioteca." */
export function fraseDaFaixa(quantas: number): string {
  return quantas === 1 ? "1 obra deste trabalho mudou na biblioteca." : `${quantas} obras deste trabalho mudaram na biblioteca.`;
}

/** O aviso depois da resposta da pessoa. */
export function avisoDepoisDeDecidir(atualizadas: number, total: number): string {
  if (atualizadas === total) return total === 1 ? "A obra foi atualizada neste trabalho." : "As obras foram atualizadas neste trabalho.";
  if (atualizadas === 0) return total === 1 ? "A obra continua como estava neste trabalho." : "As obras continuam como estavam neste trabalho.";
  return `${atualizadas} de ${total} obras foram atualizadas. As outras continuam como estavam neste trabalho.`;
}
