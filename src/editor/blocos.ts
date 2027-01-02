// Os tipos de bloco que a pessoa pode escolher, usados pelo seletor da barra
// de ferramentas e pela barra "/". Um lugar só, para os dois mostrarem o mesmo.

import type { ChainedCommands, Editor } from "@tiptap/core";
import { inserirEpigrafe } from "./epigrafe";
import { NO_DA_CITACAO_LONGA, NO_DA_DEFINICAO, NO_DO_INDICE, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PAGINA_EM_BRANCO, NO_DA_PALAVRA_DO_TERMO, NO_DA_PARTE, NO_DO_GLOSSARIO, NO_DO_TERMO } from "../documento/tiptap";
import { ATALHO_DO_TIPO, TIPOS_POR_NUMERO } from "./atalhos-do-tipo";
import type { TipoDoTransformar } from "./transformar";
import { especieDaOpcao, ITENS_DE_INSERIR, pecasDaBarra, type OpcaoDeInserir } from "./lista-de-inserir";
import type { PecaDaAbertura } from "../telas/pecas-da-abertura";

export interface TipoDeBloco {
  id: string;
  rotulo: string;
  /** Outras palavras que encontram este bloco na barra "/". */
  buscas: string[];
  /** Muda o bloco onde está o cursor para este tipo. */
  aplicar: (c: ChainedCommands) => ChainedCommands;
  ativo: (e: Editor) => boolean;
  /** Só aparece na barra "/", não no menu de estilo (porque insere, em vez de mudar o bloco). */
  soNaBarra?: boolean;
  /** Os tipos que o menu de estilo e o "Transformar em…" mudam: a qual tipo do `transformarBloco` este corresponde. */
  para?: TipoDoTransformar;
  /** O atalho escrito ("Ctrl+Shift+2"), mostrado ao lado do nome. */
  atalho?: string;
  /**
   * O bloco não é só "mudar o tipo do bloco": precisa do estado do editor, de
   * uma pergunta (qual imagem, qual o texto da nota) ou das duas. A barra só
   * apaga o "/..." e pede à tela (Editor.tsx); `aplicar` não faz nada.
   */
  pedir?: "imagem" | "tabela" | "quadro" | "codigo" | "algoritmo" | "cronograma" | "nota" | "equacao" | "referencia" | "referencia-da-obra";
  /**
   * R6b: o que o editor faz quando a pessoa escolhe este item na "/" (o mesmo que no menu Inserir do cabeçalho e no
   * "Inserir ▾": `comandos.inserir`, em Editor.tsx). Só os itens da lista de inserir (`lista-de-inserir.ts`) têm.
   */
  inserir?: OpcaoDeInserir;
  /** R8c: uma peça da Abertura (só na "/", e só para quem escreve o nome): quem a põe é a Abertura, no lugar da norma. */
  peca?: PecaDaAbertura;
}

const titulo = (nivel: 1 | 2 | 3 | 4 | 5): TipoDeBloco => ({
  id: `titulo${nivel}`,
  rotulo: `Título ${nivel}`,
  buscas: ["titulo", "seção", "secao", `t${nivel}`, `nivel ${nivel}`],
  aplicar: (c) => c.transformarBloco(`titulo${nivel}`),
  ativo: (e) => e.isActive("heading", { level: nivel }),
  para: `titulo${nivel}`,
  atalho: ATALHO_DO_TIPO[`titulo${nivel}`],
});

const TIPOS_SEM_ORDEM: TipoDeBloco[] = [
  {
    id: "paragrafo",
    rotulo: "Parágrafo",
    buscas: ["paragrafo", "texto"],
    aplicar: (c) => c.transformarBloco("texto"),
    ativo: (e) => e.isActive("paragraph") && !e.isActive("listItem"),
    para: "texto",
    atalho: ATALHO_DO_TIPO.texto,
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
    para: "lista",
    atalho: ATALHO_DO_TIPO.lista,
  },
  {
    id: "lista-sequencia",
    rotulo: "Lista em sequência",
    buscas: ["lista", "numerada", "passos", "sequencia", "ordem"],
    aplicar: (c) => (c.toggleOrderedList as () => ChainedCommands)(),
    ativo: (e) => e.isActive("orderedList"),
    para: "listaNumerada",
    atalho: ATALHO_DO_TIPO.listaNumerada,
  },
  {
    id: "quebra",
    rotulo: "Quebra de página",
    buscas: ["quebra", "pagina", "página", "nova pagina", "salto"],
    aplicar: (c) => (c.setHorizontalRule as () => ChainedCommands)(),
    ativo: () => false,
    soNaBarra: true,
    atalho: "Ctrl+Enter",
  },
  {
    // Etapa 3n-4b: uma página vazia de verdade (a quebra de página só muda de página).
    id: "pagina-em-branco",
    rotulo: "Página em branco",
    buscas: ["pagina em branco", "página em branco", "folha em branco", "vazia"],
    aplicar: (c) => c.insertContent({ type: NO_DA_PAGINA_EM_BRANCO }),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    // R26a: a página virada, com o que está selecionado, a tabela do cursor ou nada ainda.
    id: "pagina-deitada",
    rotulo: "Página deitada",
    buscas: ["paisagem", "horizontal", "virar", "larga", "landscape", "por em pe", "retrato"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
  },
  {
    // Etapa 3n-4b: a epígrafe no começo de um capítulo (frase e autoria, escritas no próprio lugar).
    id: "epigrafe",
    rotulo: "Epígrafe",
    buscas: ["epigrafe", "epígrafe", "frase de abertura"],
    aplicar: (c) => inserirEpigrafe(c),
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
    atalho: "Ctrl+Shift+Enter",
  },
  {
    id: "citacao-longa",
    rotulo: "Citação longa",
    buscas: ["citacao", "citação", "recuada", "bloco", "transcricao", "transcrição", "mais de 3 linhas", "40 palavras"],
    aplicar: (c) => c.transformarBloco("citacao"),
    ativo: (e) => e.isActive(NO_DA_CITACAO_LONGA),
    para: "citacao",
    atalho: ATALHO_DO_TIPO.citacao,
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
    // R27d-1: o código de programação. Também com três crases num parágrafo vazio.
    id: "codigo",
    rotulo: "Código",
    buscas: ["codigo", "programa", "programação", "script", "python", "sql", "matlab", "portugol", "listagem"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "codigo",
  },
  {
    // R27d-2: o algoritmo em pseudocódigo, uma linha por passo.
    id: "algoritmo",
    rotulo: "Algoritmo",
    buscas: ["algoritmo", "pseudocodigo", "pseudocódigo", "passos", "portugol", "procedimento", "se", "enquanto"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "algoritmo",
  },
  {
    // Etapa 3n-4a (ideia 26): o cronograma como Quadro pronto; a janela pergunta as etapas e os meses.
    id: "cronograma",
    rotulo: "Cronograma",
    buscas: ["cronograma", "etapas", "meses", "atividades", "calendario", "calendário", "plano de trabalho"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "cronograma",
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
    // R27a-2: a equação em linha própria, ou na frase.
    id: "equacao",
    rotulo: "Equação",
    buscas: ["equacao", "equação", "formula", "fórmula", "matematica", "matemática", "conta", "latex"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "equacao",
  },
  // R27c: o teorema e os outros tipos (quem os põe é o editor, como nos outros itens da lista de inserir).
  ...ITENS_DE_INSERIR.filter((i) => especieDaOpcao(i.opcao)).map((i): TipoDeBloco => ({ id: i.id, rotulo: i.rotulo, buscas: i.buscas, aplicar: (c) => c, ativo: () => false, soNaBarra: true })),
  {
    id: "referencias",
    rotulo: "Lista de referências",
    buscas: ["referencias", "referências", "bibliografia", "lista final"],
    aplicar: (c) => c.insertContent({ type: NO_DA_LISTA_DE_REFERENCIAS }),
    ativo: () => false,
    soNaBarra: true,
  },
  // Desde a 5f-3b: a referência de uma obra no meio do texto (a resenha, a ficha de leitura).
  {
    id: "referencia-da-obra",
    rotulo: "Referência da obra",
    buscas: ["referencia", "referência", "obra", "resenha", "fichamento", "ficha de leitura", "livro", "artigo"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
    pedir: "referencia-da-obra",
  },
  {
    // Etapa 3n-4c-2: o índice remissivo depois do texto. Pode haver dois (o de assuntos e o de nomes).
    id: "indice-remissivo",
    rotulo: "Índice remissivo",
    buscas: ["indice", "índice", "remissivo", "onomastico", "onomástico", "assuntos", "nomes", "remissiva"],
    aplicar: (c) => c.insertContent({ type: NO_DO_INDICE, attrs: { lista: "todos", remissivas: [] } }),
    ativo: () => false,
    soNaBarra: true,
  },
  {
    id: "referencia-cruzada",
    rotulo: "Referência cruzada",
    buscas: ["referencia", "referência", "cruzada", "apontar", "remissao", "remissão", "seção", "secao"],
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
  {
    // R6b: a citação de uma obra (a mesma do "@" e do botão da barra).
    id: "citacao-no-texto",
    rotulo: "Citação (@)",
    buscas: ["citar", "citacao", "citação", "obra", "autor", "arroba"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
  },
  {
    // R6b: o termo do texto que entra no índice remissivo (a palavra do cursor ou o trecho selecionado).
    id: "marcar-no-indice",
    rotulo: "Marcar no índice",
    buscas: ["indice", "índice", "termo", "assunto", "remissivo"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
  },
  {
    // R6b: o idioma de um trecho (as aspas e a hifenização dele).
    id: "marcar-idioma",
    rotulo: "Idioma do trecho",
    buscas: ["idioma", "lingua", "língua", "estrangeiro", "outro idioma"],
    aplicar: (c) => c,
    ativo: () => false,
    soNaBarra: true,
  },
];

/**
 * Os tipos da "/", na ordem da lista de inserir (R6b): primeiro os que só mudam o tipo do bloco (Parágrafo e os cinco
 * Títulos, que também estão no campo do tipo na barra), depois os três grupos da lista de inserir, que são os mesmos do
 * "Inserir ▾" e do menu Inserir do cabeçalho.
 */
export const TIPOS_DE_BLOCO: TipoDeBloco[] = [
  ...TIPOS_SEM_ORDEM.filter((t) => !ITENS_DE_INSERIR.some((i) => i.id === t.id)),
  ...ITENS_DE_INSERIR.map((i) => {
    const t = TIPOS_SEM_ORDEM.find((x) => x.id === i.id);
    if (!t) throw new Error(`A lista de inserir tem "${i.id}", que a "/" não conhece.`);
    return { ...t, rotulo: i.rotulo, inserir: i.opcao, ...(i.atalho ? { atalho: i.atalho } : {}) } satisfies TipoDeBloco;
  }),
];

/**
 * Os tipos do menu de estilo e do "Transformar em…", na ordem do número do
 * atalho (0 Parágrafo, 1 a 5 Títulos, 6 Citação longa, 7 Lista, 8 Lista em sequência).
 * O nome vem do mesmo lugar da barra "/": "Parágrafo" (e não "Texto") porque é o
 * nome do elemento no modelo e no painel (escolha do Francisco, 30/11/2026).
 */
export interface TipoDoMenu {
  id: string;
  para: TipoDoTransformar;
  rotulo: string;
  atalho: string;
}

export const TIPOS_DO_MENU: TipoDoMenu[] = TIPOS_POR_NUMERO.map((para) => {
  const t = TIPOS_DE_BLOCO.find((x) => x.para === para)!;
  return { id: t.id, para, rotulo: t.rotulo, atalho: ATALHO_DO_TIPO[para] };
});

/** Tira acentos e maiúsculas, para "titulo" achar "Título". */
export function simplificar(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Uma peça da Abertura como linha da "/" (R8c). */
export const blocoDaPeca = (p: PecaDaAbertura): TipoDeBloco => ({ id: p.id, rotulo: p.rotulo, buscas: p.buscas, aplicar: (c) => c, ativo: () => false, soNaBarra: true, peca: p });

const SO_PELO_NOME = new Set(ITENS_DE_INSERIR.filter((i) => i.soPeloNome).map((i) => i.id));

/** Os blocos que a busca da "/" deixa. As peças da Abertura só entram para quem escreve o nome delas (`pecasDaBarra`). */
export function buscarBlocos(consulta: string, pecas: readonly PecaDaAbertura[] = []): TipoDeBloco[] {
  const q = simplificar(consulta.trim());
  if (!q) return TIPOS_DE_BLOCO.filter((t) => !SO_PELO_NOME.has(t.id));
  const achados = TIPOS_DE_BLOCO.filter((t) => [t.rotulo, ...t.buscas].some((p) => simplificar(p).includes(q)));
  // R27c: achado o tipo pelo nome ("/lema"), a linha geral ("Teorema, definição…") sobra.
  const dosBlocos = achados.some((t) => SO_PELO_NOME.has(t.id)) ? achados.filter((t) => t.id !== "enunciado") : achados;
  const dasPecas = pecasDaBarra(pecas, consulta).map(blocoDaPeca);
  if (!dasPecas.length) return dosBlocos;
  // R8h: uma peça da Abertura que tem o nome pedido vem antes do bloco que só o acha por outra palavra ("/folha" traz a Folha de
  // rosto antes da Página em branco, que só a acha por "folha em branco"). Fora isso, a ordem é a de sempre.
  const soPorOutraPalavra = (t: TipoDeBloco) => !simplificar(t.rotulo).includes(q);
  // A linha que só abre as listas de ilustrações fica no fim: "/gráfico" traz antes a Figura (R27o-6).
  const abreAsListas = (t: TipoDeBloco) => t.peca?.pedido.acao === "escolher";
  return [...dosBlocos.filter((t) => !soPorOutraPalavra(t)), ...dasPecas.filter((t) => !abreAsListas(t)), ...dosBlocos.filter(soPorOutraPalavra), ...dasPecas.filter(abreAsListas)];
}

/**
 * O que se escreveu depois da "/" ainda pode ser o nome de um bloco? Sem espaço, sempre (a busca diz o que acha). Com espaço, só se
 * algum nome (ou outra palavra que acha o bloco) começa assim: "/lista de " segue procurando, e "/de " já é texto.
 */
export function nomeComEspaco(consulta: string, pecas: readonly PecaDaAbertura[] = []): boolean {
  if (!/\s/.test(consulta)) return true;
  const q = simplificar(consulta).replace(/\s/g, " ");
  if (q.startsWith(" ")) return false;
  return [...TIPOS_DE_BLOCO, ...pecas].some((t) => [t.rotulo, ...t.buscas].some((p) => simplificar(p).startsWith(q))) && buscarBlocos(consulta, pecas).length > 0;
}

export function blocoAtual(e: Editor): TipoDeBloco {
  // Listas primeiro: o parágrafo dentro de um item também é "paragraph".
  const ordem = [...TIPOS_DE_BLOCO.slice(6), ...TIPOS_DE_BLOCO.slice(0, 6)].filter((t) => !t.soNaBarra);
  return ordem.find((t) => t.ativo(e)) ?? TIPOS_DE_BLOCO[0];
}
