// A lista de inserir, uma só (R6b; M-20 e M-69; pendência 24, a parte do Inserir).
//
// O "Inserir ▾" da barra, o menu Inserir do cabeçalho e a "/" mostram a mesma lista, com os mesmos grupos, os mesmos
// ícones e o "ir até" no que já existe e é único. Antes eram três listas diferentes. Aqui mora o que é comum: o que cada
// item é, em que grupo fica e como se acha na busca. Quem desenha é a peça `Menu`; quem faz é o editor (`inserir` do
// controle remoto, em Editor.tsx), que é o mesmo para os três.
//
// O Sumário e as outras peças da Abertura não são blocos do texto: entram na Abertura, no alto, no lugar da norma. Desde a
// R8c (linha 58) a lista tem o grupo "Abertura" (src/telas/pecas-da-abertura.ts), que vem das mesmas opções do "+ Adicionar".

import type { EditorState } from "@tiptap/pm/state";
import type { ItemDoMenu } from "../pecas/Menu";
import type { NomeDeIcone } from "../pecas/funcoes";
import type { PecaDaAbertura } from "../telas/pecas-da-abertura";
import { NOME_DE_POR_EM_PE, selecaoDeitada } from "./pagina-deitada";
import { NO_DA_LISTA_DE_REFERENCIAS, NO_DO_GLOSSARIO } from "../documento/tiptap";
import { ATALHO_DA_EQUACAO, ATALHO_DA_NOTA, ATALHO_DA_TABELA, ATALHO_DO_IDIOMA, ATALHO_DO_TERMO } from "../telas/atalhos";

/** O que o editor sabe inserir: o que o controle remoto (`comandos.inserir`) entende. */
export type OpcaoDeInserir =
  | "imagem"
  | "tabela"
  | "quadro"
  | "cronograma"
  | "nota"
  | "equacao"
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
  | "pagina-deitada"
  | "indice-remissivo"
  | "marcar-no-indice"
  | "marcar-idioma"
  /** Os dois que mudam o tipo do bloco onde está o cursor (e não põem um bloco novo). */
  | "lista"
  | "lista-em-sequencia"
  | "citacao-longa";

export type GrupoDeInserir = "texto" | "figuras" | "remissoes" | "pagina" | "partes";

/** Grupos pequenos (R8c, linha 3): o "No texto" tinha 14 linhas, e a lista toda passava de 40 com a Abertura. */
export const GRUPOS_DE_INSERIR: { id: GrupoDeInserir; rotulo: string }[] = [
  { id: "texto", rotulo: "Texto" },
  { id: "figuras", rotulo: "Tabelas e figuras" },
  { id: "remissoes", rotulo: "Notas e remissões" },
  { id: "pagina", rotulo: "Página" },
  { id: "partes", rotulo: "Partes do trabalho" },
];

/** A altura máxima do menu Inserir, do "Inserir ▾" e da "/", em px: passou disso, a lista rola por dentro (R8c, linha 3). */
export const ALTURA_DA_LISTA_DE_INSERIR = 420;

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
  /** O nome que o item ganha com o cursor já numa página deitada (R26a): ali, ele a desfaz. */
  naPaginaDeitada?: string;
}

/** O nome do item agora, conforme o que há no trabalho e onde está o cursor (`jaExistem`). */
export const rotuloDoItem = (i: ItemDeInserir, situacao: SituacaoDaLista | undefined): string => (i.naPaginaDeitada && situacao?.has("na-pagina-deitada") ? i.naPaginaDeitada : i.rotulo);

/** A lista, na ordem em que aparece (o "…" é de quem abre uma janela antes de agir, como pede a voz da ficha) (a ordem do grupo e, dentro dele, a de quem escreve). */
export const ITENS_DE_INSERIR: ItemDeInserir[] = [
  // Texto, Tabelas e figuras, Notas e remissões (a ordem dos itens é a de quem escreve; o grupo vem de `grupo`)
  { id: "lista", rotulo: "Lista", grupo: "texto", icone: "lista", opcao: "lista", buscas: ["alinea", "alínea", "itens", "topicos"] },
  { id: "lista-sequencia", rotulo: "Lista em sequência", grupo: "texto", icone: "lista-em-sequencia", opcao: "lista-em-sequencia", buscas: ["lista", "numerada", "passos", "sequencia", "ordem"] },
  { id: "citacao-longa", rotulo: "Citação longa", grupo: "texto", icone: "citacao-longa", opcao: "citacao-longa", buscas: ["citacao", "recuada", "bloco", "transcricao", "mais de 3 linhas", "40 palavras"] },
  { id: "citacao-no-texto", rotulo: "Citação (@)", grupo: "texto", icone: "citar", opcao: "citacao", buscas: ["citar", "citacao", "obra", "autor", "arroba"] },
  { id: "equacao", rotulo: "Equação", grupo: "texto", icone: "equacao", atalho: ATALHO_DA_EQUACAO.texto, opcao: "equacao", buscas: ["fórmula", "matemática", "conta", "latex", "símbolo", "fração", "integral"] },
  { id: "tabela", rotulo: "Tabela", grupo: "figuras", icone: "tabela", atalho: ATALHO_DA_TABELA.texto, opcao: "tabela", buscas: ["grade", "planilha", "excel", "dados"] },
  { id: "quadro", rotulo: "Quadro", grupo: "figuras", icone: "quadro", opcao: "quadro", buscas: ["quadro de texto", "tabela de texto", "categorias", "sintese", "síntese"] },
  { id: "figura", rotulo: "Figura", grupo: "figuras", icone: "figura", opcao: "imagem", buscas: ["imagem", "foto", "grafico", "gráfico", "ilustracao", "ilustração", "desenho"] },
  { id: "nota", rotulo: "Nota de rodapé", grupo: "remissoes", icone: "nota-de-rodape", atalho: ATALHO_DA_NOTA.texto, opcao: "nota", buscas: ["rodape", "rodapé", "explicacao", "explicação", "comentario", "comentário"] },
  { id: "cronograma", rotulo: "Cronograma…", grupo: "figuras", icone: "cronograma", opcao: "cronograma", buscas: ["etapas", "meses", "atividades", "calendario", "calendário", "plano de trabalho"] },
  { id: "epigrafe", rotulo: "Epígrafe", grupo: "texto", icone: "epigrafe", opcao: "epigrafe", buscas: ["epígrafe", "frase de abertura"] },
  { id: "referencia-cruzada", rotulo: "Referência cruzada…", grupo: "remissoes", icone: "referencia-cruzada", opcao: "referencia", buscas: ["referencia", "referência", "cruzada", "apontar", "remissao", "remissão"] },
  { id: "referencia-da-obra", rotulo: "Referência da obra…", grupo: "remissoes", icone: "referencia-da-obra", opcao: "referencia-da-obra", buscas: ["referencia", "referência", "obra", "resenha", "fichamento", "ficha de leitura", "livro", "artigo"] },
  { id: "marcar-no-indice", rotulo: "Marcar no índice…", grupo: "remissoes", icone: "marcar-no-indice", atalho: ATALHO_DO_TERMO.texto, opcao: "marcar-no-indice", buscas: ["indice", "índice", "termo", "assunto", "remissivo"] },
  { id: "marcar-idioma", rotulo: "Idioma do trecho…", grupo: "remissoes", icone: "idioma-do-trecho", atalho: ATALHO_DO_IDIOMA.texto, opcao: "marcar-idioma", buscas: ["idioma", "lingua", "língua", "estrangeiro", "outro idioma"] },
  // Página
  { id: "quebra", rotulo: "Quebra de página", grupo: "pagina", icone: "quebra-de-pagina", atalho: "Ctrl+Enter", opcao: "quebra", buscas: ["quebra", "pagina", "página", "nova pagina", "salto"] },
  { id: "pagina-em-branco", rotulo: "Página em branco", grupo: "pagina", icone: "pagina-em-branco", opcao: "pagina-em-branco", buscas: ["folha em branco", "vazia"] },
  { id: "pagina-deitada", rotulo: "Página deitada", naPaginaDeitada: NOME_DE_POR_EM_PE, grupo: "pagina", icone: "pagina-deitada", opcao: "pagina-deitada", buscas: ["paisagem", "horizontal", "virar", "larga", "landscape", "por em pe", "retrato"] },
  { id: "espaco", rotulo: "Espaço", grupo: "pagina", icone: "espaco", atalho: "Ctrl+Shift+Enter", opcao: "espaco", buscas: ["espaço", "linha em branco", "linhas em branco", "pular linha", "distancia", "distância"] },
  // Partes do trabalho
  { id: "referencias", rotulo: "Lista de referências", grupo: "partes", icone: "lista-de-referencias", opcao: "lista-de-referencias", unico: "lista-de-referencias", buscas: ["referencias", "referências", "bibliografia", "lista final"] },
  { id: "glossario", rotulo: "Glossário", grupo: "partes", icone: "glossario", opcao: "glossario", unico: "glossario", buscas: ["glossário", "termos", "definicoes", "definições", "vocabulario"] },
  { id: "apendice", rotulo: "Apêndice", grupo: "partes", icone: "apendice", opcao: "apendice", buscas: ["apêndice", "depois do texto", "questionario", "roteiro"] },
  { id: "anexo", rotulo: "Anexo", grupo: "partes", icone: "anexo", opcao: "anexo", buscas: ["depois do texto", "documento"] },
  { id: "indice-remissivo", rotulo: "Índice remissivo", grupo: "partes", icone: "indice-remissivo", opcao: "indice-remissivo", buscas: ["indice", "índice", "remissivo", "onomastico", "onomástico", "assuntos", "nomes", "remissiva"] },
];

/** O que a lista precisa saber do trabalho: os itens de um só que já existem e se o cursor está numa página deitada. */
export type SituacaoDaLista = ReadonlySet<NonNullable<ItemDeInserir["unico"]> | "na-pagina-deitada">;

/** O que, entre os itens de um só, já existe no trabalho; e "na-pagina-deitada", quando o cursor está numa (R26a). */
export function jaExistem(estado: EditorState): SituacaoDaLista {
  const achados = new Set<NonNullable<ItemDeInserir["unico"]> | "na-pagina-deitada">();
  if (selecaoDeitada(estado)) achados.add("na-pagina-deitada");
  estado.doc.forEach((no) => {
    if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) achados.add("lista-de-referencias");
    else if (no.type.name === NO_DO_GLOSSARIO) achados.add("glossario");
  });
  return achados;
}

/** O grupo "Abertura" (R8c), que não é uma lista fixa: vem da abertura do trabalho (`pecasDaAbertura`). */
export const ROTULO_DO_GRUPO_DA_ABERTURA = "Abertura";

/** As peças da Abertura que a lista mostra: no menu, uma linha por peça; na "/", uma por idioma e por lista (só o que a busca deixou). */
export interface PecasNaLista {
  pecas: readonly PecaDaAbertura[];
  lugar: "menu" | "barra";
  aoEscolher: (p: PecaDaAbertura) => void;
}

export interface ComoMontar {
  /** A Abertura: sem isto (um editor sem trabalho em volta), o grupo não aparece. */
  abertura?: PecasNaLista;
  /** O que já existe e é único (de `jaExistem`). */
  existentes?: SituacaoDaLista;
  /** Sem isto, a linha da citação sai da lista (um trabalho sem obras e sem biblioteca não cita). */
  podeCitar?: boolean;
  /** Só estes ids (a "/" mostra o que a busca deixou). Sem isto, todos. */
  somente?: readonly string[];
  /** Na "/": a linha onde a seta está (só pintada). */
  naSeta?: string | null;
  /** O item marcado com o ✓: o tipo que o bloco já tem. */
  marcado?: string | null;
  aoEscolher: (item: ItemDeInserir) => void;
}

/** A lista na peça `Menu`: os três grupos, o ícone, o atalho (ou o "ir até") e a linha marcada. */
export function itensDoMenuDeInserir({ existentes, podeCitar = true, somente, naSeta, marcado, aoEscolher, abertura }: ComoMontar): ItemDoMenu[] {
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
        rotulo: rotuloDoItem(i, existentes),
        ...(i.icone ? { icone: i.icone } : {}),
        ...(jaTem ? { irAte: true } : i.atalho ? { atalho: i.atalho } : {}),
        ...(naSeta !== undefined ? { naSeta: naSeta === i.id } : {}),
        ...(marcado === i.id ? { marcado: true } : {}),
        aoEscolher: () => aoEscolher(i),
      });
    }
  }
  const pecas = abertura ? pecasDaListaDeInserir(abertura.pecas, abertura.lugar).filter((p) => !somente || somente.includes(p.id)) : [];
  if (abertura && pecas.length) {
    saida.push({ tipo: "grupo", id: "grupo-abertura", rotulo: ROTULO_DO_GRUPO_DA_ABERTURA });
    for (const p of pecas) {
      saida.push({
        tipo: "item",
        id: p.id,
        rotulo: p.rotulo,
        ...(p.irAte ? { irAte: true } : {}),
        ...(naSeta !== undefined ? { naSeta: naSeta === p.id } : {}),
        ...(marcado === p.id ? { marcado: true } : {}),
        textoDeBusca: [p.rotulo, ...p.buscas].join(" "),
        aoEscolher: () => abertura.aoEscolher(p),
      });
    }
  }
  return saida;
}

/** As peças da Abertura que aparecem num lugar da lista: o menu ou a "/". */
export const pecasDaListaDeInserir = (pecas: readonly PecaDaAbertura[], lugar: "menu" | "barra"): PecaDaAbertura[] => pecas.filter((p) => p.onde === "ambos" || p.onde === lugar);

/** Tira acentos e maiúsculas. */
const simples = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * As peças que a "/" mostra para o que a pessoa escreveu: só quem escreve o nome (duas letras ou mais, no começo de uma
 * palavra do nome ou das palavras que o acham). "/res" acha o Resumo; "/t" não traz a Abertura inteira.
 */
export function pecasDaBarra(pecas: readonly PecaDaAbertura[], consulta: string): PecaDaAbertura[] {
  const q = simples(consulta.trim());
  if (q.length < 2) return [];
  const comecaPor = (texto: string) => simples(texto).split(/[\s()…-]+/).some((p) => p.startsWith(q)) || simples(texto).startsWith(q);
  return pecas.filter((p) => p.onde !== "menu" && [p.rotulo, ...p.buscas].some(comecaPor));
}
