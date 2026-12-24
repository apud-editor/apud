// O que entra nas anotações e sai delas pela aba (R15f): "Importar…", "Exportar tudo…" e "Exportar em Word…" ou "Markdown…". Aqui
// se liga: a escolha do arquivo, a conta (importar.ts, arquivo-de-tudo.ts, exportar.ts) e o aviso do fim.

import { armazenamento, arquivosDeAnotacoes, nomeDoDocx, nomeDoMarkdown, rodandoNoPrograma, type Armazenamento, type ArquivosDeAnotacoes } from "../../arquivos/armazenamento";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { nomeDoCaminho } from "../../exportar/lembrancas";
import { avisar } from "../../pecas/Aviso";
import type { EstiloDoFormulario } from "../../telas/estilo-do-formulario";
import { escreverTudo, EXTENSAO_DO_ARQUIVO_DE_TUDO, lerTudo, nomeDoArquivoDeTudo, tudoParaExportar } from "../arquivo-de-tudo";
import { bytesDaPagina, nomesParaExportar, type FormatoDaPagina } from "../exportar";
import { diaDe } from "../guardada";
import { importarTudo, type Importacao, type Lojas } from "../importar";
import { SEM_ETIQUETAS, type PaginaDeAnotacoes } from "../modelo";
import type { OQueEntrou } from "../somar";
import type { DadosDasAnotacoes } from "./dados";
import { comAno, TITULO_PROVISORIO } from "./lista";

/** Quem escolhe e grava os arquivos. Os testes trocam. */
export interface GuardaDeFora extends Pick<Armazenamento, "exportarDocx" | "exportarMarkdown" | "mostrarArquivo"> {
  anotacoes: ArquivosDeAnotacoes;
  /** Há uma pasta para mostrar (no programa instalado). */
  mostra: boolean;
}
export const GUARDA_DE_FORA: GuardaDeFora = {
  anotacoes: arquivosDeAnotacoes,
  mostra: rodandoNoPrograma,
  exportarDocx: (...a) => armazenamento.exportarDocx(...a),
  exportarMarkdown: (...a) => armazenamento.exportarMarkdown(...a),
  mostrarArquivo: (c) => armazenamento.mostrarArquivo(c),
};

const EXTENSOES_DO_MARKDOWN = [".md", ".markdown", ".mdown", ".mkd"];
export const EXTENSOES_PARA_IMPORTAR = [...EXTENSOES_DO_MARKDOWN, ".zip", EXTENSAO_DO_ARQUIVO_DE_TUDO];

const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));
const quantas = (n: number, uma: string, varias: string) => (n === 1 ? `1 ${uma}` : `${n} ${varias}`);
const emLista = (nomes: readonly string[]) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : (nomes[0] ?? ""));
/** Os nomes de poucas páginas; de muitas, só quantas. */
const quais = (nomes: readonly string[]) => (nomes.length > 3 ? `${nomes.length} páginas` : emLista(nomes.map((n) => `“${n}”`)));

// ---- o que entrou ----------------------------------------------------------------------------------------------------

/** "Entraram 3 páginas, 12 anotações em páginas que já existiam e 2 obras." */
export function fraseDoQueEntrou({ paginas, anotacoes, obras, etiquetas }: Omit<OQueEntrou, "deFora">): string {
  const partes = [
    ...(paginas ? [quantas(paginas, "página", "páginas")] : []),
    ...(anotacoes ? [`${quantas(anotacoes, "anotação", "anotações")} em páginas que já existiam`] : []),
    ...(obras ? [quantas(obras, "obra", "obras")] : []),
    ...(etiquetas ? [quantas(etiquetas, "etiqueta", "etiquetas")] : []),
  ];
  return partes.length ? `${paginas + anotacoes + obras + etiquetas === 1 ? "Entrou" : "Entraram"} ${emLista(partes)}.` : "As anotações entraram.";
}

const fraseDeFora = (deFora: readonly string[]) => (deFora.length ? ` ${deFora.length === 1 ? "Ficou" : "Ficaram"} de fora ${quais(deFora)}, porque a página daqui não abriu.` : "");

/** O aviso do fim de uma importação, com "Desfazer". */
export function avisarDaImportacao(feita: Importacao): void {
  if (!feita.ok) return void avisar({ texto: `Nada foi importado. ${feita.erro}`, erro: true });
  const { desfazer, entrou } = feita;
  if (!desfazer) return void avisar({ texto: `Não havia nada novo: ${entrou.deFora.length ? "o que abriu" : "tudo"} já está nas anotações.${fraseDeFora(entrou.deFora)}`, fica: true });
  avisar({
    texto: fraseDoQueEntrou(entrou) + fraseDeFora(entrou.deFora),
    fica: true,
    acoes: [
      {
        rotulo: "Desfazer",
        aoClicar: () => void desfazer().then((motivo) => motivo !== null && avisar({ texto: `O que entrou saiu da tela, mas isso não foi salvo: ${motivo}. O programa tenta de novo na próxima mudança.`, erro: true })),
      },
    ],
  });
}

// ---- importar --------------------------------------------------------------------------------------------------------

const termina = (nome: string, extensoes: readonly string[]) => extensoes.some((e) => nome.toLowerCase().endsWith(e));

/** Os arquivos escolhidos: os de Markdown vão para a janela; o de "Exportar tudo…" entra direto, porque só soma. */
export async function escolherParaImportar(lojas: Lojas, trabalhos: () => Promise<readonly LinhaDoPainel[]>, guarda: GuardaDeFora = GUARDA_DE_FORA): Promise<File[] | null> {
  let arquivos: File[] | null;
  try {
    arquivos = await guarda.anotacoes.escolher(EXTENSOES_PARA_IMPORTAR);
  } catch (e) {
    avisar({ texto: `Não consegui abrir o arquivo: ${mensagem(e)}.`, erro: true });
    return null;
  }
  if (!arquivos?.length) return null;
  const deOutro = arquivos.filter((a) => !termina(a.name, EXTENSOES_PARA_IMPORTAR));
  if (deOutro.length) return void avisar({ texto: `“${deOutro[0].name}” não é um arquivo de anotações, nem .md, nem .zip.`, erro: true }), null;
  const deTudo = arquivos.filter((a) => termina(a.name, [EXTENSAO_DO_ARQUIVO_DE_TUDO]));
  if (!deTudo.length) return arquivos;
  if (arquivos.length > 1) return void avisar({ texto: `Importe “${deTudo[0].name}” sozinho: ele já traz todas as anotações.`, erro: true }), null;

  const tirar = avisar({ texto: "Importando as anotações", espera: true });
  let feita: Importacao;
  try {
    const lido = lerTudo(await deTudo[0].text());
    feita = lido.ok ? await importarTudo(lojas, lido.valor, await trabalhos()) : { ok: false, erro: `“${deTudo[0].name}” ${lido.motivo === "mais-novo" ? "" : "não abriu: "}${lido.erro}.` };
  } catch (e) {
    feita = { ok: false, erro: `${mensagem(e)}.` };
  }
  tirar();
  avisarDaImportacao(feita);
  return null;
}

// ---- exportar --------------------------------------------------------------------------------------------------------

function avisarDoExportado(texto: string, onde: string, guarda: GuardaDeFora) {
  avisar({
    texto,
    fica: true,
    ...(guarda.mostra
      ? { acoes: [{ rotulo: "Mostrar na pasta", aoClicar: () => void guarda.mostrarArquivo(onde).catch((e: unknown) => avisar({ texto: `Não consegui mostrar o arquivo: ${mensagem(e)}.`, erro: true })) }] }
      : {}),
  });
}

export async function exportarTudo(dados: Pick<DadosDasAnotacoes, "loja" | "biblioteca" | "problemas" | "chamar">, guarda: GuardaDeFora = GUARDA_DE_FORA): Promise<void> {
  const { loja, biblioteca, problemas, chamar } = dados;
  // Sem os dados das obras, o arquivo não serviria no outro computador.
  if (!biblioteca) return void avisar({ texto: "Não exportei as anotações: a Biblioteca não abriu, e os dados das obras vão no arquivo.", erro: true });
  try {
    const etiquetas = loja.etiquetas();
    const texto = escreverTudo(tudoParaExportar(loja.atual() ?? new Map(), etiquetas?.tipo === "pronta" ? etiquetas.etiquetas : SEM_ETIQUETAS, biblioteca));
    const onde = await guarda.anotacoes.exportarTudo(nomeDoArquivoDeTudo(diaDe(new Date())), texto);
    if (!onde) return;
    const foraDele = problemas.map((p) => (p.obra ? comAno(chamar({ codigo: p.obra, nome: { autores: "", ano: "", titulo: p.arquivo } })) : p.arquivo));
    const faltou = [
      ...(foraDele.length ? [` ${foraDele.length === 1 ? "Ficou" : "Ficaram"} de fora, porque não ${foraDele.length === 1 ? "abriu" : "abriram"}: ${quais(foraDele)}.`] : []),
      ...(etiquetas?.tipo === "pronta" ? [] : [" As etiquetas não abriram e ficaram de fora."]),
    ];
    avisarDoExportado(`Anotações salvas: ${nomeDoCaminho(onde)}${faltou.length ? `.${faltou.join("")}` : ""}`, onde, guarda);
  } catch (e) {
    avisar({ texto: `Não consegui exportar as anotações: ${mensagem(e)}.`, erro: true });
  }
}

/** Um título que é a referência inteira não cabe num nome de arquivo do Windows. */
const cortado = (t: string) => (t.length > 100 ? t.slice(0, 100).replace(/\s+\S*$/, "") : t);

export async function exportarPagina(formato: FormatoDaPagina, pagina: PaginaDeAnotacoes, dados: DadosDasAnotacoes, estilo: () => Promise<Pick<EstiloDoFormulario, "montar">>, guarda: GuardaDeFora = GUARDA_DE_FORA): Promise<void> {
  try {
    const nomes = await nomesParaExportar(pagina, dados, await estilo());
    const bytes = await bytesDaPagina(formato, pagina, nomes);
    const nome = `Anotações - ${cortado(nomes.titulo) || TITULO_PROVISORIO}`;
    const onde = formato === "word" ? await guarda.exportarDocx(nomeDoDocx(nome), bytes) : await guarda.exportarMarkdown(nomeDoMarkdown(nome), { tipo: "md", bytes });
    if (onde) avisarDoExportado(`${formato === "word" ? "Documento do Word salvo" : "Markdown salvo"}: ${nomeDoCaminho(onde)}`, onde, guarda);
  } catch (e) {
    avisar({ texto: `Não consegui exportar a página: ${mensagem(e)}.`, erro: true });
  }
}
