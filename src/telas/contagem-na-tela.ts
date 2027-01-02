// A contagem de palavras na tela do trabalho (17c): junta o que só a tela sabe (o texto que cada citação mostra na
// norma, a lista de referências pronta, o rótulo dos resumos) e entrega à conta pura (documento/contagem.ts).
// Mais o texto da barra de status ("8.430 palavras", "120 de 8.430 palavras").

import type { CitacaoMontada } from "../citacoes/motor";
import { pedacosDaNota, type ReferenciasDasNotas } from "../citacoes/notas";
import { textoDaCitacao } from "../citacoes/todas";
import { textoDaReferencia } from "../citacoes/lista";
import type { ListasDoEditor } from "../citacoes/lista-no-editor";
import { citacoesNaOrdem, contarTrabalho, type Contagem, type TextoDaCitacao } from "../documento/contagem";
import { textoSimples, type Abertura, type Bloco, type Citacao, type DadosDoTrabalho, type ReferenciaCruzada, type Resumo } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { faixasDaFolha } from "./abertura";

/**
 * O que uma citação montada mostra. Com o sistema de notas, a nota numerada vai para a conta das Notas; a que o
 * Apud põe no lugar da citação (sem número) é texto do parágrafo.
 */
export function textoDaMontada(m: CitacaoMontada, referencias?: ReferenciasDasNotas): TextoDaCitacao {
  const corpo = textoDaCitacao(m);
  if (!m.nota) return { corpo };
  const nota = pedacosDaNota(m.nota, referencias)
    .map((p) => p.texto)
    .join("");
  return m.nota.numero !== undefined ? { corpo, nota } : { corpo: corpo + nota };
}

/** O texto de cada referência pronta da lista (as consultadas também), ou null se o texto não tem bloco de lista. */
export function textosDasReferencias(listas: ListasDoEditor | null | undefined): string[] | null {
  if (!listas || listas.blocos.length === 0) return null;
  return listas.blocos.flatMap((b) => [...b.estilo, ...(b.consultadas ?? [])].map(textoDaReferencia));
}

/**
 * O que se lê nas páginas da Abertura: as peças das folhas (o que sai no PDF) e os textos da pessoa. Os resumos têm a
 * linha deles; o sumário, as listas de ilustrações e a ficha, montados sozinhos ou prontos, ficam de fora.
 */
export function textosDaAbertura(abertura: Abertura, dados: DadosDoTrabalho, modelo: ModeloResolvido): string[] {
  return abertura.blocos.flatMap((b): string[] => {
    switch (b.tipo) {
      case "capa":
      case "folhaDeRosto":
      case "paginaDeTitulo":
      case "folhaDeAprovacao":
        // Com um PDF pronto no lugar da folha, ela não se monta.
        if (b.pdf) return [];
        return faixasDaFolha(b.tipo, dados, modelo, abertura.semIdentificacao, b.faixas, abertura).flatMap((f) => f.pecas.filter((p) => !p.escondido && p.tipo !== "logo").map((p) => p.valor));
      case "dedicatoria":
      case "agradecimentos":
        return b.paragrafos.map(textoSimples);
      case "epigrafe":
        return [...b.paragrafos.map(textoSimples), b.autoria];
      case "errata":
        return [textoSimples(b.referencia), ...b.linhas.flatMap((l) => [l.folha, l.linha, textoSimples(l.ondeSeLe), textoSimples(l.leiaSe)])];
      case "listaDeSiglas":
      case "listaDeSimbolos":
        return b.itens.flatMap((i) => [textoSimples(i.termo), textoSimples(i.significado)]);
      default:
        return [];
    }
  });
}

export interface EntradaDaTela {
  abertura: Abertura;
  blocos: Bloco[];
  /** O título do trabalho, por extenso. */
  titulo: string;
  /** O que o motor montou para cada citação, na ordem do texto (CitacoesNoTexto.montadasNaOrdem). */
  montadas: Array<CitacaoMontada | undefined> | null;
  referenciasDasNotas?: ReferenciasDasNotas;
  listas: ListasDoEditor | null | undefined;
  referenciaCruzada: (r: ReferenciaCruzada) => string;
  rotuloDoResumo: (r: Resumo) => string;
  /** Os dados do trabalho e o modelo, para a linha da Abertura. */
  dados?: DadosDoTrabalho;
  modelo?: ModeloResolvido;
}

export function contagemDaTela(e: EntradaDaTela): Contagem {
  const ordem = citacoesNaOrdem(e.blocos);
  const textos = new Map<Citacao, TextoDaCitacao>();
  // As duas listas seguem a ordem do texto; se não baterem (não deveria acontecer), as citações contam zero.
  if (e.montadas && e.montadas.length === ordem.length) ordem.forEach((c, i) => e.montadas?.[i] && textos.set(c, textoDaMontada(e.montadas[i]!, e.referenciasDasNotas)));
  return contarTrabalho({
    abertura: e.abertura,
    blocos: e.blocos,
    titulo: e.titulo,
    citacao: (c) => textos.get(c) ?? { corpo: "" },
    referenciaCruzada: e.referenciaCruzada,
    rotuloDoResumo: e.rotuloDoResumo,
    referencias: textosDasReferencias(e.listas),
    ...(e.dados && e.modelo ? { daAbertura: textosDaAbertura(e.abertura, e.dados, e.modelo) } : {}),
  });
}

const numero = (n: number) => n.toLocaleString("pt-BR");

/**
 * "8.430 palavras", "1 palavra" ou, com um trecho selecionado, "120 de 8.430 palavras". Um trecho só fora do Texto (num
 * apêndice, por exemplo) não é parte do total: "40 palavras escolhidas".
 */
export function textoDaBarra(palavras: number, escolhidas: { noTexto: number; fora: number } | null): string {
  const rotulo = (n: number) => (n === 1 ? "palavra" : "palavras");
  if (escolhidas?.noTexto) return `${numero(escolhidas.noTexto)} de ${numero(palavras)} ${rotulo(palavras)}`;
  if (escolhidas?.fora) return `${numero(escolhidas.fora)} ${rotulo(escolhidas.fora)} ${escolhidas.fora === 1 ? "escolhida" : "escolhidas"}`;
  return `${numero(palavras)} ${rotulo(palavras)}`;
}
