// Os tipos de bloco que a pessoa pode escolher, usados pelo seletor da barra
// de ferramentas e pela barra "/". Um lugar só, para os dois mostrarem o mesmo.

import type { ChainedCommands, Editor } from "@tiptap/core";
import { NO_DA_CITACAO_LONGA, NO_DA_DEFINICAO, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PALAVRA_DO_TERMO, NO_DA_PARTE, NO_DO_GLOSSARIO, NO_DO_TERMO } from "../documento/tiptap";

export interface TipoDeBloco {
  id: string;
  rotulo: string;
  /** Outras palavras que encontram este bloco na barra "/". */
  buscas: string[];
  /** Muda o bloco onde está o cursor para este tipo. */
  aplicar: (c: ChainedCommands) => ChainedCommands;
  ativo: (e: Editor) => boolean;
  /** Só aparece na barra "/", não no seletor de tipo do bloco (porque insere, em vez de mudar o bloco). */
  soNaBarra?: boolean;
  /**
   * O bloco não é só "mudar o tipo do bloco": precisa do estado do editor, de
   * uma pergunta (qual imagem, qual o texto da nota) ou das duas. A barra só
   * apaga o "/..." e pede à tela (Editor.tsx); `aplicar` não faz nada.
   */
  pedir?: "imagem" | "tabela" | "quadro" | "nota" | "referencia";
}

const titulo = (nivel: 1 | 2 | 3 | 4 | 5): TipoDeBloco => ({
  id: `titulo${nivel}`,
  rotulo: `Título ${nivel}`,
  buscas: ["titulo", "seção", "secao", `t${nivel}`, `nivel ${nivel}`],
  aplicar: (c) => c.transformarBloco(`titulo${nivel}`),
  ativo: (e) => e.isActive("heading", { level: nivel }),
});

export const TIPOS_DE_BLOCO: TipoDeBloco[] = [
  {
    id: "paragrafo",
    rotulo: "Parágrafo",
    buscas: ["paragrafo", "texto"],
    aplicar: (c) => c.transformarBloco("texto"),
    ativo: (e) => e.isActive("paragraph") && !e.isActive("listItem"),
  },
  titulo(1),
  titulo(2),
  titulo(3),
  titulo(4),
  titulo(5),
  {
    id: "lista",
    rotulo: "Lista",
    buscas: ["lista", "alinea", "alínea", "itens", "topicos"],
    aplicar: (c) => (c.toggleBulletList as () => ChainedCommands)(),
    ativo: (e) => e.isActive("bulletList"),
  },
  {
    id: "lista-sequencia",
    rotulo: "Lista em sequência",
    buscas: ["lista", "numerada", "passos", "sequencia", "ordem"],
    aplicar: (c) => (c.toggleOrderedList as () => ChainedCommands)(),
    ativo: (e) => e.isActive("orderedList"),
  },
  {
    id: "quebra",
    rotulo: "Quebra de página",
    buscas: ["quebra", "pagina", "página", "nova pagina", "salto"],
    aplicar: (c) => (c.setHorizontalRule as () => ChainedCommands)(),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    // Etapa 3m-1 (decisão 20): o espaço entre blocos; o parágrafo vazio continua não saindo no PDF.
    id: "espaco",
    rotulo: "Espaço",
    buscas: ["espaco", "espaço", "linha em branco", "linhas em branco", "pular linha", "distancia", "distância"],
    aplicar: (c) => c.inserirEspaco(),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    id: "citacao-longa",
    rotulo: "Citação longa",
    buscas: ["citacao", "citação", "recuada", "bloco", "transcricao", "transcrição", "mais de 3 linhas", "40 palavras"],
    aplicar: (c) => c.transformarBloco("citacao"),
    ativo: (e) => e.isActive(NO_DA_CITACAO_LONGA),
  },
  {
    id: "figura",
    rotulo: "Figura",
    buscas: ["figura", "imagem", "foto", "grafico", "gráfico", "ilustracao", "ilustração", "desenho"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "imagem",
  },
  {
    id: "tabela",
    rotulo: "Tabela",
    buscas: ["tabela", "grade", "planilha", "excel", "dados"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "tabela",
  },
  {
    // Etapa 3l-2: o Quadro feito como tabela. O Quadro-imagem continua pela Figura (“Chamar de”).
    id: "quadro",
    rotulo: "Quadro",
    buscas: ["quadro", "quadro de texto", "tabela de texto", "categorias", "sintese", "síntese"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "quadro",
  },
  {
    id: "nota",
    rotulo: "Nota de rodapé",
    buscas: ["nota", "rodape", "rodapé", "explicacao", "explicação", "comentario", "comentário"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "nota",
  },
  {
    id: "referencias",
    rotulo: "Lista de referências",
    buscas: ["referencias", "referências", "bibliografia", "lista final"],
    aplicar: (c) => c.insertContent({ type: NO_DA_LISTA_DE_REFERENCIAS }),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    id: "referencia-cruzada",
    rotulo: "Referência cruzada",
    buscas: ["referencia", "referência", "cruzada", "apontar", "remissao", "remissão"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "referencia",
  },
  // Etapa 3g: as partes depois do texto (o menu Inserir e o desenho delas, na 3g-2).
  {
    id: "apendice",
    rotulo: "Apêndice",
    buscas: ["apendice", "apêndice", "depois do texto", "questionario", "roteiro"],
    aplicar: (c) => c.setNode(NO_DA_PARTE, { tipo: "apendice" }),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    id: "anexo",
    rotulo: "Anexo",
    buscas: ["anexo", "depois do texto", "documento"],
    aplicar: (c) => c.setNode(NO_DA_PARTE, { tipo: "anexo" }),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    id: "glossario",
    rotulo: "Glossário",
    buscas: ["glossario", "glossário", "termos", "definicoes", "definições", "vocabulario"],
    aplicar: (c) => c.insertContent({ type: NO_DO_GLOSSARIO, content: [{ type: NO_DO_TERMO, content: [{ type: NO_DA_PALAVRA_DO_TERMO }, { type: NO_DA_DEFINICAO }] }] }),
    ativo: () => false,
    soNaBarra: true,
  },
];

/** Tira acentos e maiúsculas, para "titulo" achar "Título". */
export function simplificar(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function buscarBlocos(consulta: string): TipoDeBloco[] {
  const q = simplificar(consulta.trim());
  if (!q) return TIPOS_DE_BLOCO;
  return TIPOS_DE_BLOCO.filter((t) => [t.rotulo, ...t.buscas].some((p) => simplificar(p).includes(q)));
}

export function blocoAtual(e: Editor): TipoDeBloco {
  // Listas primeiro: o parágrafo dentro de um item também é "paragraph".
  const ordem = [...TIPOS_DE_BLOCO.slice(6), ...TIPOS_DE_BLOCO.slice(0, 6)].filter((t) => !t.soNaBarra);
  return ordem.find((t) => t.ativo(e)) ?? TIPOS_DE_BLOCO[0];
}
