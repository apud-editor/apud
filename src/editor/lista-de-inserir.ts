// A lista de inserir, uma só (R6b; M-20 e M-69; pendência 24, a parte do Inserir).
//
// O "Inserir ▾" da barra, o menu Inserir do cabeçalho e a "/" mostram a mesma lista, com os mesmos grupos, os mesmos
// ícones e o "ir até" no que já existe e é único. Antes eram três listas diferentes. Aqui mora o que é comum: o que cada
// item é, em que grupo fica e como se acha na busca. Quem desenha é a peça `Menu`; quem faz é o editor (`inserir` do
// controle remoto, em Editor.tsx), que é o mesmo para os três.
//
// O Sumário, da ficha (seção 6 de sistema-de-design.md), ainda não tem o que inserir no motor: o sumário sai do modelo e
// não é um bloco do texto. Quando houver, entra aqui com um item só.

import type { EditorState } from "@tiptap/pm/state";
import type { ItemDoMenu } from "../pecas/Menu";
import type { NomeDeIcone } from "../pecas/funcoes";
import { NO_DA_LISTA_DE_REFERENCIAS, NO_DO_GLOSSARIO } from "../documento/tiptap";
import { ATALHO_DO_IDIOMA, ATALHO_DO_TERMO } from "../telas/atalhos";

/** O que o editor sabe inserir: o que o controle remoto (`comandos.inserir`) entende. */
export type OpcaoDeInserir =
  | "imagem"
  | "tabela"
  | "quadro"
  | "cronograma"
  | "nota"
  | "quebra"
  | "espaco"
  | "citacao"
  | "referencia"
  | "apendice"
  | "anexo"
  | "glossario"
  | "lista-de-referencias"
  | "referencia-da-obra"
  | "epigrafe"
  | "pagina-em-branco"
  | "indice-remissivo"
  | "marcar-no-indice"
  | "marcar-idioma"
  /** Os dois que mudam o tipo do bloco onde está o cursor (e não põem um bloco novo). */
  | "lista"
  | "lista-em-sequencia"
  | "citacao-longa";

export type GrupoDeInserir = "no-texto" | "pagina" | "partes";

export const GRUPOS_DE_INSERIR: { id: GrupoDeInserir; rotulo: string }[] = [
  { id: "no-texto", rotulo: "No texto" },
  { id: "pagina", rotulo: "Página" },
  { id: "partes", rotulo: "Partes do trabalho" },
];

export interface ItemDeInserir {
  /** O mesmo id do tipo de bloco da "/" (`TIPOS_DE_BLOCO`). */
  id: string;
  rotulo: string;
  grupo: GrupoDeInserir;
  icone?: NomeDeIcone;
  atalho?: string;
  /** O que o editor faz. */
  opcao: OpcaoDeInserir;
  /** Outras palavras que acham o item na busca. */
  buscas: string[];
  /** Um item só no trabalho: se já existe, a linha mostra "ir até" e o clique leva até ele. */
  unico?: "lista-de-referencias" | "glossario";
}

/** A lista, na ordem em que aparece (o "…" é de quem abre uma janela antes de agir, como pede a voz da ficha) (a ordem do grupo e, dentro dele, a de quem escreve). */
export const ITENS_DE_INSERIR: ItemDeInserir[] = [
  // No texto
  { id: "lista", rotulo: "Lista", grupo: "no-texto", icone: "lista", opcao: "lista", buscas: ["alinea", "alínea", "itens", "topicos"] },
  { id: "lista-sequencia", rotulo: "Lista em sequência", grupo: "no-texto", icone: "lista-em-sequencia", opcao: "lista-em-sequencia", buscas: ["lista", "numerada", "passos", "sequencia", "ordem"] },
  { id: "citacao-longa", rotulo: "Citação longa", grupo: "no-texto", icone: "citacao-longa", opcao: "citacao-longa", buscas: ["citacao", "recuada", "bloco", "transcricao", "mais de 3 linhas", "40 palavras"] },
  { id: "citacao-no-texto", rotulo: "Citação (@)", grupo: "no-texto", icone: "citar", opcao: "citacao", buscas: ["citar", "citacao", "obra", "autor", "arroba"] },
  { id: "tabela", rotulo: "Tabela", grupo: "no-texto", icone: "tabela", opcao: "tabela", buscas: ["grade", "planilha", "excel", "dados"] },
  { id: "quadro", rotulo: "Quadro", grupo: "no-texto", icone: "quadro", opcao: "quadro", buscas: ["quadro de texto", "tabela de texto", "categorias", "sintese", "síntese"] },
  { id: "figura", rotulo: "Figura", grupo: "no-texto", icone: "figura", opcao: "imagem", buscas: ["imagem", "foto", "grafico", "gráfico", "ilustracao", "ilustração", "desenho"] },
  { id: "nota", rotulo: "Nota de rodapé", grupo: "no-texto", icone: "nota-de-rodape", opcao: "nota", buscas: ["rodape", "rodapé", "explicacao", "explicação", "comentario", "comentário"] },
  { id: "cronograma", rotulo: "Cronograma…", grupo: "no-texto", icone: "cronograma", opcao: "cronograma", buscas: ["etapas", "meses", "atividades", "calendario", "calendário", "plano de trabalho"] },
  { id: "epigrafe", rotulo: "Epígrafe", grupo: "no-texto", icone: "epigrafe", opcao: "epigrafe", buscas: ["epígrafe", "frase de abertura"] },
  { id: "referencia-cruzada", rotulo: "Referência cruzada…", grupo: "no-texto", icone: "referencia-cruzada", opcao: "referencia", buscas: ["referencia", "referência", "cruzada", "apontar", "remissao", "remissão"] },
  { id: "referencia-da-obra", rotulo: "Referência da obra…", grupo: "no-texto", icone: "referencia-da-obra", opcao: "referencia-da-obra", buscas: ["referencia", "referência", "obra", "resenha", "fichamento", "ficha de leitura", "livro", "artigo"] },
  { id: "marcar-no-indice", rotulo: "Marcar no índice…", grupo: "no-texto", icone: "marcar-no-indice", atalho: ATALHO_DO_TERMO.texto, opcao: "marcar-no-indice", buscas: ["indice", "índice", "termo", "assunto", "remissivo"] },
  { id: "marcar-idioma", rotulo: "Idioma do trecho…", grupo: "no-texto", icone: "idioma-do-trecho", atalho: ATALHO_DO_IDIOMA.texto, opcao: "marcar-idioma", buscas: ["idioma", "lingua", "língua", "estrangeiro", "outro idioma"] },
  // Página
  { id: "quebra", rotulo: "Quebra de página", grupo: "pagina", icone: "quebra-de-pagina", atalho: "Ctrl+Enter", opcao: "quebra", buscas: ["quebra", "pagina", "página", "nova pagina", "salto"] },
  { id: "pagina-em-branco", rotulo: "Página em branco", grupo: "pagina", icone: "pagina-em-branco", opcao: "pagina-em-branco", buscas: ["folha em branco", "vazia"] },
  { id: "espaco", rotulo: "Espaço", grupo: "pagina", icone: "espaco", atalho: "Ctrl+Shift+Enter", opcao: "espaco", buscas: ["espaço", "linha em branco", "linhas em branco", "pular linha", "distancia", "distância"] },
  // Partes do trabalho
  { id: "referencias", rotulo: "Lista de referências", grupo: "partes", icone: "lista-de-referencias", opcao: "lista-de-referencias", unico: "lista-de-referencias", buscas: ["referencias", "referências", "bibliografia", "lista final"] },
  { id: "glossario", rotulo: "Glossário", grupo: "partes", icone: "glossario", opcao: "glossario", unico: "glossario", buscas: ["glossário", "termos", "definicoes", "definições", "vocabulario"] },
  { id: "apendice", rotulo: "Apêndice", grupo: "partes", icone: "apendice", opcao: "apendice", buscas: ["apêndice", "depois do texto", "questionario", "roteiro"] },
  { id: "anexo", rotulo: "Anexo", grupo: "partes", icone: "anexo", opcao: "anexo", buscas: ["depois do texto", "documento"] },
  { id: "indice-remissivo", rotulo: "Índice remissivo", grupo: "partes", icone: "indice-remissivo", opcao: "indice-remissivo", buscas: ["indice", "índice", "remissivo", "onomastico", "onomástico", "assuntos", "nomes", "remissiva"] },
];

/** O que, entre os itens de um só, já existe no trabalho. */
export function jaExistem(estado: Pick<EditorState, "doc">): Set<NonNullable<ItemDeInserir["unico"]>> {
  const achados = new Set<NonNullable<ItemDeInserir["unico"]>>();
  estado.doc.forEach((no) => {
    if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) achados.add("lista-de-referencias");
    else if (no.type.name === NO_DO_GLOSSARIO) achados.add("glossario");
  });
  return achados;
}

export interface ComoMontar {
  /** O que já existe e é único (de `jaExistem`). */
  existentes?: ReadonlySet<NonNullable<ItemDeInserir["unico"]>>;
  /** Sem isto, a linha da citação sai da lista (um trabalho sem obras e sem biblioteca não cita). */
  podeCitar?: boolean;
  /** Só estes ids (a "/" mostra o que a busca deixou). Sem isto, todos. */
  somente?: readonly string[];
  /** O item marcado (a linha do teclado, na "/"). */
  marcado?: string | null;
  aoEscolher: (item: ItemDeInserir) => void;
}

/** A lista na peça `Menu`: os três grupos, o ícone, o atalho (ou o "ir até") e a linha marcada. */
export function itensDoMenuDeInserir({ existentes, podeCitar = true, somente, marcado, aoEscolher }: ComoMontar): ItemDoMenu[] {
  const saida: ItemDoMenu[] = [];
  for (const grupo of GRUPOS_DE_INSERIR) {
    const doGrupo = ITENS_DE_INSERIR.filter((i) => i.grupo === grupo.id && (podeCitar || i.opcao !== "citacao") && (!somente || somente.includes(i.id)));
    if (!doGrupo.length) continue;
    saida.push({ tipo: "grupo", id: `grupo-${grupo.id}`, rotulo: grupo.rotulo });
    for (const i of doGrupo) {
      const jaTem = !!i.unico && !!existentes?.has(i.unico);
      saida.push({
        tipo: "item",
        id: i.id,
        rotulo: i.rotulo,
        ...(i.icone ? { icone: i.icone } : {}),
        ...(jaTem ? { irAte: true } : i.atalho ? { atalho: i.atalho } : {}),
        ...(marcado === i.id ? { marcado: true } : {}),
        aoEscolher: () => aoEscolher(i),
      });
    }
  }
  return saida;
}
