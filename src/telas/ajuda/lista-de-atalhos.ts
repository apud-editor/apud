// A lista da janela "Atalhos do teclado" (R8f, linha 71 da lista final; pergunta 13): o menu Ajuda e o F1.
//
// A lista vem do código: cada tecla é a constante que o atalho usa (src/telas/atalhos.ts, src/editor/atalhos-do-tipo.ts,
// a lista de inserir), e não um texto escrito de novo aqui. O teste ao lado (lista-de-atalhos.test.ts) procura no código
// os atalhos que existem (as constantes e as teclas dos editores) e avisa quando um deles não está nesta lista.
//
// Cinco grupos curtos, na ordem do trabalho: escrever, inserir, citar, ver e o programa. Aqui fica só a lista, sem tela.

import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { ATALHO_DO_CODIGO } from "../../editor/marca-de-codigo";
import { ATALHO_DO_SUBSCRITO } from "../../editor/marcas-da-altura";
import { ATALHO_DO_PARAGRAFO_NO_WORD, ATALHO_DO_TIPO } from "../../editor/atalhos-do-tipo";
import {
  ATALHO_DA_NOTA,
  ATALHO_DA_EQUACAO,
  ATALHO_DA_TABELA,
  ATALHO_DAS_CONFIGURACOES,
  ATALHO_DAS_PREFERENCIAS,
  ATALHO_DE_EXPORTAR,
  ATALHO_DE_IMPRIMIR,
  ATALHO_DE_SALVAR,
  ATALHO_DE_VER_ELEMENTOS,
  ATALHO_DO_FOCO,
  ATALHO_DO_IDIOMA,
  ATALHO_DO_TERMO,
  ATALHO_DOS_AJUSTES,
  ATALHOS_DO_COLAR, ATALHOS_DE_COPIAR,
  ATALHOS_DOS_PAINEIS,
  ATALHOS_DO_ZOOM,
  ATALHOS_DO_ACHADO,
  ATALHOS_DO_LOCALIZAR,
  ATALHO_DE_NOVO_TRABALHO,
  ATALHO_DOS_ATALHOS,
} from "../atalhos";
import { SINAL_DA_REFERENCIA } from "../../editor/referencia-cruzada";
import { ITENS_DE_INSERIR } from "../../editor/lista-de-inserir";

export interface AtalhoNaLista {
  /** O que o atalho faz, como a pessoa diria ("Nota de rodapé"). */
  acao: string;
  /** As teclas de cada atalho, como o menu as escreve ("Ctrl+Shift+1"): o teste confere a lista contra o código. */
  teclas: readonly string[];
  /** Como as teclas se mostram, quando não é só uma ("Ctrl+Shift+1 a 5"). Sem isto, elas juntas com " e ". */
  comoSeMostra?: string;
  /** Palavras a mais para a busca ("negrito" acha "Ctrl+B" também por "destaque"). */
  buscas?: string[];
}

export interface GrupoDeAtalhos {
  id: "escrever" | "inserir" | "citar" | "ver" | "programa";
  nome: string;
  atalhos: AtalhoNaLista[];
}

/** O atalho de um item da lista de inserir (a quebra de página e o espaço moram lá). */
const doInserir = (id: string) => ITENS_DE_INSERIR.find((i) => i.id === id)?.atalho ?? "";

const T = ATALHO_DO_TIPO;

export const GRUPOS_DE_ATALHOS: readonly GrupoDeAtalhos[] = [
  {
    id: "escrever",
    nome: "Escrever",
    atalhos: [
      { acao: "Desfazer e refazer", teclas: ["Ctrl+Z", "Ctrl+Y", "Ctrl+Shift+Z"], comoSeMostra: "Ctrl+Z e Ctrl+Y" },
      { acao: "Recortar", teclas: [ATALHOS_DE_COPIAR.recortar] },
      { acao: "Copiar", teclas: [ATALHOS_DE_COPIAR.copiar] },
      { acao: "Colar", teclas: [ATALHOS_DO_COLAR.colar] },
      { acao: "Colar só o texto", teclas: [ATALHOS_DO_COLAR.soOTexto], buscas: ["sem formatação"] },
      { acao: "Negrito, itálico e sublinhado", teclas: ["Ctrl+N", "Ctrl+B", "Ctrl+I", "Ctrl+U"], comoSeMostra: "Ctrl+N ou Ctrl+B, Ctrl+I e Ctrl+U", buscas: ["destaque"] },
      { acao: "Sobrescrito", teclas: ["Ctrl+."], buscas: ["expoente"] },
      { acao: "Subscrito", teclas: [ATALHO_DO_SUBSCRITO.texto], buscas: ["índice", "fórmula", "H2O"] },
      { acao: "Código na frase", teclas: [ATALHO_DO_CODIGO.texto], buscas: ["programa", "comando", "função", "crase"] },
      { acao: "Parágrafo", teclas: [T.texto, ATALHO_DO_PARAGRAFO_NO_WORD.texto], comoSeMostra: `${T.texto} ou N`, buscas: ["tipo do bloco", "texto"] },
      { acao: "Título 1 a 5", teclas: [T.titulo1, T.titulo2, T.titulo3, T.titulo4, T.titulo5], comoSeMostra: `${T.titulo1} a 5`, buscas: ["tipo do bloco", "seção", "capítulo"] },
      { acao: "Citação longa", teclas: [T.citacao], buscas: ["tipo do bloco", "recuo"] },
      { acao: "Lista e lista em sequência", teclas: [T.lista, T.listaNumerada], comoSeMostra: `${T.lista} e 8`, buscas: ["tipo do bloco", "marcadores", "numerada"] },
      { acao: "Outro parágrafo na citação ou no item da lista", teclas: ["Shift+Enter"] },
      { acao: "Sair do bloco para o parágrafo de baixo", teclas: ["Alt+Enter"], buscas: ["tabela", "figura", "citação"] },
      { acao: "Levar o bloco, o passo de um algoritmo ou a linha de uma folha para cima ou para baixo", teclas: ["Alt+↑", "Alt+↓"], buscas: ["mover", "pseudocódigo", "linha"] },
      { acao: "Entrar um nível, num algoritmo (com o Shift, sai)", teclas: ["Tab"], buscas: ["pseudocódigo", "recuo", "passo"] },
      { acao: "Levar a imagem selecionada da figura para o lado", teclas: ["Alt+←", "Alt+→"], buscas: ["mover", "ordem", "letra", "partes"] },
      { acao: "Mudar a aparência do bloco do cursor (o ⚙)", teclas: [ATALHO_DOS_AJUSTES.texto], buscas: ["engrenagem", "só este", "ajustes"] },
      { acao: "Todas as opções desse tipo de bloco", teclas: [ATALHOS_DOS_PAINEIS.ajustes.texto], buscas: ["opções do bloco", "configurações"] },
      { acao: "Localizar e substituir", teclas: [ATALHOS_DO_LOCALIZAR.localizar, ATALHOS_DO_LOCALIZAR.substituir], buscas: ["procurar", "buscar", "trocar"] },
      { acao: "Ir para a próxima palavra achada", teclas: ATALHOS_DO_ACHADO.proximo, comoSeMostra: ATALHOS_DO_ACHADO.proximo.join(" ou "), buscas: ["localizar", "procurar"] },
      { acao: "Voltar à palavra achada anterior", teclas: ATALHOS_DO_ACHADO.anterior, comoSeMostra: ATALHOS_DO_ACHADO.anterior.join(" ou "), buscas: ["localizar", "procurar", "anterior"] },
      { acao: "O campo seguinte, na Abertura, na legenda e nos dados do trabalho (com o Shift, o de antes)", teclas: ["Enter"], comoSeMostra: "Tab ou Enter", buscas: ["avançar", "próximo", "capa", "folha de rosto", "resumo", "título", "fonte"] },
      { acao: "Sair do texto, ou de um campo da Abertura, para os botões", teclas: ["Shift+Tab"], comoSeMostra: "Esc e depois Tab", buscas: ["foco", "botões", "acessibilidade", "engrenagem", "mover", "apagar"] },
    ],
  },
  {
    id: "inserir",
    nome: "Inserir",
    atalhos: [
      { acao: "A lista do que inserir", teclas: ["/"], comoSeMostra: "/ no começo da linha", buscas: ["barra"] },
      { acao: "Nota de rodapé", teclas: [ATALHO_DA_NOTA.texto] },
      { acao: "Tabela", teclas: [ATALHO_DA_TABELA.texto] },
      { acao: "Equação", teclas: [ATALHO_DA_EQUACAO.texto] },
      { acao: "Quebra de página (num código ou num algoritmo, sai dele)", teclas: [doInserir("quebra")], buscas: ["página nova", "programa", "pseudocódigo"] },
      { acao: "Espaço entre blocos", teclas: [doInserir("espaco")], buscas: ["linha em branco"] },
      { acao: "Marcar no índice", teclas: [ATALHO_DO_TERMO.texto], buscas: ["índice remissivo", "termo"] },
      { acao: "Idioma do trecho", teclas: [ATALHO_DO_IDIOMA.texto], buscas: ["língua", "estrangeiro"] },
    ],
  },
  {
    id: "citar",
    nome: "Citar",
    atalhos: [
      { acao: "Citar uma obra", teclas: ["@"], buscas: ["citação", "referência", "arroba"] },
      { acao: "Mais uma obra na mesma citação", teclas: [";"], comoSeMostra: "; logo depois da citação", buscas: ["ponto e vírgula"] },
      { acao: "Remeter a uma figura, tabela ou seção", teclas: [SINAL_DA_REFERENCIA], buscas: ["remissão", "referência cruzada"] },
    ],
  },
  {
    id: "ver",
    nome: "Ver",
    atalhos: [
      { acao: "Estrutura", teclas: [ATALHO_DA_ESTRUTURA.texto], buscas: ["sumário", "títulos"] },
      { acao: "Prévia", teclas: [ATALHOS_DOS_PAINEIS.previa.texto], buscas: ["pdf"] },
      { acao: "Referências", teclas: [ATALHOS_DOS_PAINEIS.referencias.texto], buscas: ["obras", "coluna"] },
      { acao: "Anotações", teclas: [ATALHOS_DOS_PAINEIS.anotacoes.texto], buscas: ["obras", "trechos", "coluna"] },
      { acao: "Ver elementos", teclas: [ATALHO_DE_VER_ELEMENTOS.texto] },
      { acao: "Modo foco (Esc sai)", teclas: [ATALHO_DO_FOCO.texto, "Esc"], comoSeMostra: ATALHO_DO_FOCO.texto, buscas: ["tela cheia", "concentrar"] },
      { acao: "Aumentar o texto na tela", teclas: [ATALHOS_DO_ZOOM.aumentar], buscas: ["zoom", "ampliar", "maior"] },
      { acao: "Diminuir o texto na tela", teclas: [ATALHOS_DO_ZOOM.diminuir], buscas: ["zoom", "reduzir", "menor"] },
      { acao: "Tamanho normal", teclas: [ATALHOS_DO_ZOOM.normal], buscas: ["zoom", "100%", "texto na tela"] },
      { acao: "Texto na tela…", teclas: [], comoSeMostra: "menu Exibir", buscas: ["letra", "fonte", "fundo", "contraste", "justificar"] },
    ],
  },
  {
    id: "programa",
    nome: "O programa",
    atalhos: [
      { acao: "Novo trabalho (na tela Trabalhos, também Ctrl+N)", teclas: [ATALHO_DE_NOVO_TRABALHO.texto], buscas: ["criar"] },
      { acao: "Salvar agora", teclas: [ATALHO_DE_SALVAR.texto], buscas: ["gravar"] },
      { acao: "Exportar", teclas: [ATALHO_DE_EXPORTAR.texto, ATALHO_DE_IMPRIMIR.texto], comoSeMostra: `${ATALHO_DE_EXPORTAR.texto} ou ${ATALHO_DE_IMPRIMIR.texto}`, buscas: ["imprimir", "pdf", "word", "markdown"] },
      { acao: "Configurações do trabalho", teclas: [ATALHO_DAS_CONFIGURACOES.texto] },
      { acao: "Preferências", teclas: [ATALHO_DAS_PREFERENCIAS.texto], buscas: ["tema", "corretor", "contraste", "enxergar", "visão", "acessibilidade"] },
      { acao: "Ir de área em área da tela", teclas: ["F6", "Shift+F6"], comoSeMostra: "F6 e Shift+F6", buscas: ["moldura", "foco", "estrutura", "coluna"] },
      { acao: "Abrir o menu ⋯ do que está escolhido", teclas: ["Shift+F10"], buscas: ["mais opções", "botão direito"] },
      { acao: "Renomear (nas listas de trabalhos, modelos e obras)", teclas: ["F2"], buscas: ["nome"] },
      { acao: "Apagar o que está escolhido (nas listas; o trabalho vai para a Lixeira do Windows)", teclas: ["Delete"], buscas: ["excluir", "lixeira"] },
      { acao: "Atalhos do teclado", teclas: [ATALHO_DOS_ATALHOS.texto], buscas: ["ajuda"] },
    ],
  },
];

/** Como as teclas de um atalho se mostram na janela. */
export const teclasNaTela = (a: AtalhoNaLista) => a.comoSeMostra ?? a.teclas.join(" e ");

/** Sem acento e em minúsculas, para a busca. */
const simples = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Os grupos com os atalhos que a busca acha (pelo que faz, pelas teclas ou pelas palavras a mais); sem busca, todos. */
export function buscarAtalhos(consulta: string, grupos: readonly GrupoDeAtalhos[] = GRUPOS_DE_ATALHOS): GrupoDeAtalhos[] {
  const palavras = simples(consulta).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [...grupos];
  return grupos
    .map((g) => ({
      ...g,
      atalhos: g.atalhos.filter((a) => {
        const onde = simples([a.acao, teclasNaTela(a), ...a.teclas, g.nome, ...(a.buscas ?? [])].join(" "));
        return palavras.every((p) => onde.includes(p));
      }),
    }))
    .filter((g) => g.atalhos.length > 0);
}
