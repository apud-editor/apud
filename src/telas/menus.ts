// Os menus do cabeçalho do editor (Arquivo, Editar, Exibir, Inserir, Modelo, Referências).
// Aqui fica só a lógica, sem tela: o que cada menu tem e como o teclado anda
// entre os itens. A tela (BarraDeMenus.tsx) apenas desenha isto.

import { ATALHO_DA_ESTRUTURA } from "../editor/estrutura-recolhida";
import { ATALHOS_DOS_PAINEIS, ATALHOS_DO_COLAR, ATALHOS_DE_COPIAR, ATALHO_DAS_CONFIGURACOES, ATALHO_DAS_PREFERENCIAS, ATALHO_DE_EXPORTAR, ATALHO_DE_NOVO_TRABALHO, ATALHO_DE_VER_ELEMENTOS, ATALHO_DOS_ATALHOS, ATALHO_DO_FOCO, ATALHOS_DO_ZOOM, type Painel } from "./atalhos";
import type { PedidoDeInsercao } from "../editor/comandos";
import { ALTURA_DA_LISTA_DE_INSERIR, GRUPOS_DE_INSERIR, ITENS_DE_INSERIR, pecasDaListaDeInserir, rotuloDoItem, ROTULO_DO_GRUPO_DA_ABERTURA, type SituacaoDaLista } from "../editor/lista-de-inserir";
import type { PecaDaAbertura } from "./pecas-da-abertura";
import type { NomeDeIcone } from "../pecas/funcoes";
import type { AssuntoDasConfiguracoes } from "./configuracoes-assuntos";

export type ItemDeMenu =
  | {
      tipo: "acao";
      id: string;
      rotulo: string;
      atalho?: string;
      desativado?: boolean;
      /** O que se diz ao passar o mouse (por exemplo, por que o item está desativado). */
      dica?: string;
      /** Uma ação que não se desfaz (apagar): a cor de perigo. */
      perigo?: true;
      /** O ícone da função, na linha do menu (o menu Inserir, R6b). */
      icone?: NomeDeIcone;
      /** "ir até", no lugar do atalho: o que já existe e é único (o menu Inserir, R6b). */
      irAte?: true;
      aoEscolher: () => void;
    }
  /**
   * Uma escolha entre várias (a norma, o tema) ou uma chave que liga e desliga (o menu Exibir): mostra o que está
   * marcado. `atalho` é a tecla, escrita ao lado.
   */
  | {
      tipo: "opcao";
      id: string;
      rotulo: string;
      marcado: boolean;
      atalho?: string;
      /** Liga e desliga (e não uma entre várias): o leitor de tela lê como caixa de marcar. */
      chave?: true;
      /** O que se diz ao passar o mouse. */
      dica?: string;
      aoEscolher: () => void;
    }
  | { tipo: "titulo"; id: string; rotulo: string }
  | { tipo: "separador"; id: string };

export interface Menu {
  id: string;
  rotulo: string;
  itens: ItemDeMenu[];
  /** A busca no alto do menu (o menu Inserir, R6b). */
  busca?: { rotulo: string; dica: string };
  /** A altura máxima do menu, em px: passou disso, a lista rola por dentro (o menu Inserir, R8c). */
  alturaMaxima?: number;
}

/** O item pode ser escolhido (e recebe o foco do teclado)? */
export function ehEscolhivel(item: ItemDeMenu): boolean {
  return (item.tipo === "acao" && !item.desativado) || item.tipo === "opcao";
}

/** O próximo item escolhível andando `passo` (1 ou -1) a partir de `atual` (-1 = nenhum), dando a volta. -1 se não há nenhum. */
export function proximoItem(
  itens: ItemDeMenu[],
  atual: number,
  passo: 1 | -1,
): number {
  const n = itens.length;
  if (n === 0) return -1;
  let i = atual;
  for (let volta = 0; volta < n; volta++) {
    i =
      atual === -1 && passo === -1 && volta === 0 ? n - 1 : (i + passo + n) % n;
    if (ehEscolhivel(itens[i])) return i;
  }
  return -1;
}

export function primeiroItem(itens: ItemDeMenu[]): number {
  return itens.findIndex(ehEscolhivel);
}

export function ultimoItem(itens: ItemDeMenu[]): number {
  for (let i = itens.length - 1; i >= 0; i--)
    if (ehEscolhivel(itens[i])) return i;
  return -1;
}

/** O menu vizinho da barra, dando a volta (Seta direita e esquerda). */
export function menuVizinho(
  total: number,
  atual: number,
  passo: 1 | -1,
): number {
  if (total === 0) return -1;
  return (atual + passo + total) % total;
}

/**
 * A escolha do modelo do trabalho (4b-1): os do Apud, os da pessoa (com o
 * título "Seus modelos") e "Salvar como modelo…". Serve ao menu Modelo e ao
 * seletor do cabeçalho.
 */
export function itensDosModelos(c: Pick<ContextoDosMenus, "norma" | "modelos" | "aoTrocarNorma" | "aoSalvarComoModelo">): ItemDeMenu[] {
  const opcao = (m: ContextoDosMenus["modelos"][number]): ItemDeMenu => ({
    tipo: "opcao",
    id: `norma-${m.id}`,
    rotulo: m.nome,
    marcado: m.id === c.norma,
    aoEscolher: () => c.aoTrocarNorma(m.id),
  });
  const daPessoa = c.modelos.filter((m) => m.grupo === "pessoa");
  return [
    { tipo: "titulo", id: "norma", rotulo: "Modelo do trabalho" },
    ...c.modelos.filter((m) => m.grupo === "apud").map(opcao),
    ...(daPessoa.length ? [{ tipo: "titulo" as const, id: "seus-modelos", rotulo: "Seus modelos" }, ...daPessoa.map(opcao)] : []),
    ...(c.aoSalvarComoModelo ? [{ tipo: "acao" as const, id: "salvar-como-modelo", rotulo: "Salvar como modelo…", aoEscolher: c.aoSalvarComoModelo }] : []),
    { tipo: "separador", id: "sep-modelos" },
  ];
}

/** O que a tela do trabalho oferece aos menus. */
export interface ContextoDosMenus {
  /** O código do modelo do trabalho e os modelos que ele pode usar (os do Apud e os da pessoa, 4b-1). */
  norma: string;
  modelos: Array<{ id: string; nome: string; grupo: "apud" | "pessoa" }>;
  /** O painel que está aberto, para o texto do item (abrir ou fechar). */
  painelAberto: Painel | null;
  /** As opções do bloco abrem nas Configurações (o trabalho, R6k), e não numa gaveta (o Editor de modelo). */
  opcoesNaJanela?: boolean;
  /** A coluna Anotações (R15d): só no trabalho. */
  temAnotacoes?: boolean;
  /** O pop-up que fica por cima do PDF (R15e): só no trabalho. */
  aoAnotarLendo?: () => void;
  /** O que o menu Exibir mostra marcado (17c): a Estrutura escondida, o "Ver elementos" e o modo foco. */
  estruturaRecolhida: boolean;
  verElementos: boolean;
  modoFoco: boolean;
  aoAlternarEstrutura: () => void;
  aoAlternarVerElementos: () => void;
  aoAlternarModoFoco: () => void;
  /** O zoom do texto (R20b): o tamanho está no limite de baixo (-1), no de cima (1) ou entre eles (0). Sem isto (o Editor de modelo),
   *  os três itens não aparecem. */
  zoom?: { limite: -1 | 0 | 1; aumentar: () => void; diminuir: () => void; normal: () => void; /** Abre as Preferências em "Texto na tela" (R20c). */ ajustar: () => void };
  podeCitar: boolean;
  exportando: boolean;
  temEscolhasDoAutor: boolean;
  aoVoltar: () => void;
  /**
   * Arquivo › "Novo trabalho…" (Ctrl+O), "Duplicar" e "Mostrar na pasta" (R8f). Os três salvam o trabalho antes; sem
   * a função, o item não aparece ("Mostrar na pasta" só existe no programa instalado).
   */
  aoNovoTrabalho?: () => void;
  aoDuplicar?: () => void;
  aoMostrarNaPasta?: () => void;
  /** Ajuda › "Atalhos do teclado" (F1) e "Sobre o Apud" (R8f). Sem isto, o menu Ajuda não aparece. */
  aoPedirAjuda?: (o: "atalhos" | "sobre") => void;
  /** Arquivo › Importar…: a mesma janela de importar da tela Trabalhos (R6a). Sem isto, o item não aparece. */
  aoImportar?: () => void;
  /** Travar e destravar as obras do trabalho (R6j): Arquivo › "Travar as obras deste trabalho" ou "Destravar as obras…". */
  obras?: { travadas: boolean; aoTravar: () => void; aoDestravar: () => void };
  /** O modelo mudou desde que o trabalho foi feito (R6a): Modelo › Ver o que mudou…, enquanto a marca de estado não chega (R6j). */
  aoVerOQueMudou?: () => void;
  /** Depois de um colar com o que não veio (R6a): Editar › Ver o que não veio do colar…, porque o aviso some em 8 s. */
  aoVerOQueNaoVeio?: () => void;
  aoExportar: () => void;
  /** Abre a janela de configurações num assunto; `buscar` põe o cursor na busca (o caminho do Arquivo e o Ctrl+,). */
  aoAbrirConfiguracoes: (assunto: AssuntoDasConfiguracoes, buscar?: boolean) => void;
  /** As peças da Abertura no menu Inserir (R8c): as de agora, as mesmas do "+ Adicionar", e quem as põe. Sem isto, o grupo não aparece. */
  pecasDaAbertura?: () => readonly PecaDaAbertura[];
  aoEscolherPecaDaAbertura?: (p: PecaDaAbertura) => void;
  /** Abre o painel da página: papel, frente e verso, margens e numeração (etapa 3k-2). */
  /** Arquivo › "Preferências…" (R6h): a janela do programa, com o tema, o corretor e o resto (R3d). */
  aoAbrirPreferencias: () => void;
  /** Troca o modelo do trabalho (pelo código). */
  aoTrocarNorma: (id: string) => void;
  /** "Salvar como modelo…" (4b-1). */
  aoSalvarComoModelo?: () => void;
  aoAlternarPainel: (p: Painel) => void;
  desfazer: () => void;
  refazer: () => void;
  /** Colar com a estrutura (Ctrl+V) ou só o texto (Ctrl+Shift+V), 16a. */
  colar: (soTexto: boolean) => void;
  /** Recortar (Ctrl+X) ou copiar (Ctrl+C) o que está selecionado no texto (W38). */
  copiar: (recortar: boolean) => void;
  /** Editar › Localizar… (Ctrl+F: a barrinha) e Localizar e substituir… (Ctrl+H: o cartão), R6d. */
  localizar?: (modo: "barra" | "cartao") => void;
  inserir: (o: PedidoDeInsercao) => void;
  /** O que, entre os itens únicos do Inserir, já existe no trabalho (a lista de referências, o glossário): mostra "ir até". */
  jaExistem?: () => SituacaoDaLista;
}

/** A lista de inserir no menu do cabeçalho: os três grupos, o ícone, o atalho (ou o "ir até") e a citação só se puder citar. */
function itensDoInserir(c: ContextoDosMenus): ItemDeMenu[] {
  const existentes = c.jaExistem?.();
  const itens: ItemDeMenu[] = [];
  for (const grupo of GRUPOS_DE_INSERIR) {
    itens.push({ tipo: "titulo", id: `grupo-${grupo.id}`, rotulo: grupo.rotulo });
    for (const i of ITENS_DE_INSERIR.filter((x) => x.grupo === grupo.id && (c.podeCitar || x.opcao !== "citacao"))) {
      const jaTem = !!i.unico && !!existentes?.has(i.unico);
      itens.push({
        tipo: "acao",
        id: i.id,
        rotulo: rotuloDoItem(i, existentes),
        ...(i.icone ? { icone: i.icone } : {}),
        ...(jaTem ? { irAte: true as const } : i.atalho ? { atalho: i.atalho } : {}),
        aoEscolher: () => c.inserir(i.opcao),
      });
    }
  }
  // O grupo "Abertura" (R8c): as peças que dá para pôr (capa, resumo, sumário...) e, com "ir até", as que já estão.
  const pecas = c.pecasDaAbertura && c.aoEscolherPecaDaAbertura ? pecasDaListaDeInserir(c.pecasDaAbertura(), "menu") : [];
  if (pecas.length) {
    itens.push({ tipo: "titulo", id: "grupo-abertura", rotulo: ROTULO_DO_GRUPO_DA_ABERTURA });
    for (const p of pecas) itens.push({ tipo: "acao", id: p.id, rotulo: p.rotulo, ...(p.irAte ? { irAte: true as const } : {}), aoEscolher: () => c.aoEscolherPecaDaAbertura?.(p) });
  }
  return itens;
}

/** Só o que o programa faz hoje: cada item já existia, em botão, atalho ou tela. */
export function montarMenus(c: ContextoDosMenus): Menu[] {
  return [
    {
      id: "arquivo",
      rotulo: "Arquivo",
      itens: [
        {
          tipo: "acao",
          id: "voltar",
          rotulo: "Voltar para a lista de trabalhos",
          aoEscolher: c.aoVoltar,
        },
        ...(c.aoNovoTrabalho ? [{ tipo: "acao" as const, id: "novo-trabalho", rotulo: "Novo trabalho…", atalho: ATALHO_DE_NOVO_TRABALHO.texto, aoEscolher: c.aoNovoTrabalho }] : []),
        ...(c.aoDuplicar ? [{ tipo: "acao" as const, id: "duplicar", rotulo: "Duplicar", aoEscolher: c.aoDuplicar }] : []),
        ...(c.aoMostrarNaPasta ? [{ tipo: "acao" as const, id: "mostrar-na-pasta", rotulo: "Mostrar na pasta", aoEscolher: c.aoMostrarNaPasta }] : []),
        ...(c.aoImportar ? [{ tipo: "acao" as const, id: "importar", rotulo: "Importar…", aoEscolher: c.aoImportar }] : []),
        {
          tipo: "acao",
          id: "exportar",
          // 6e: a janela Exportar escolhe o formato; o item fica desativado enquanto um arquivo é montado.
          rotulo: "Exportar…",
          atalho: ATALHO_DE_EXPORTAR.texto,
          desativado: c.exportando,
          aoEscolher: c.aoExportar,
        },
        ...(c.obras
          ? [
              { tipo: "separador" as const, id: "sep-obras" },
              c.obras.travadas
                ? { tipo: "acao" as const, id: "destravar-obras", rotulo: "Destravar as obras deste trabalho…", aoEscolher: c.obras.aoDestravar }
                : { tipo: "acao" as const, id: "travar-obras", rotulo: "Travar as obras deste trabalho", aoEscolher: c.obras.aoTravar },
            ]
          : []),
        { tipo: "separador", id: "sep-config" },
        {
          tipo: "acao",
          id: "configuracoes",
          rotulo: "Configurações do trabalho…",
          atalho: ATALHO_DAS_CONFIGURACOES.texto,
          aoEscolher: () => c.aoAbrirConfiguracoes("mais-usadas", true),
        },
        {
          tipo: "acao",
          id: "preferencias",
          // R6h: o tema e o corretor saíram daqui para a janela Preferências (R3d), que vale para o Apud inteiro.
          rotulo: "Preferências…",
          atalho: ATALHO_DAS_PREFERENCIAS.texto,
          aoEscolher: c.aoAbrirPreferencias,
        },
      ],
    },
    {
      id: "editar",
      rotulo: "Editar",
      itens: [
        {
          tipo: "acao",
          id: "desfazer",
          rotulo: "Desfazer",
          atalho: "Ctrl+Z",
          aoEscolher: c.desfazer,
        },
        {
          tipo: "acao",
          id: "refazer",
          rotulo: "Refazer",
          atalho: "Ctrl+Y",
          aoEscolher: c.refazer,
        },
        { tipo: "separador", id: "sep-colar" },
        // W38: o Recortar e o Copiar, como no Word e no Google Docs, antes do Colar.
        {
          tipo: "acao",
          id: "recortar",
          rotulo: "Recortar",
          atalho: ATALHOS_DE_COPIAR.recortar,
          aoEscolher: () => c.copiar(true),
        },
        {
          tipo: "acao",
          id: "copiar",
          rotulo: "Copiar",
          atalho: ATALHOS_DE_COPIAR.copiar,
          aoEscolher: () => c.copiar(false),
        },
        {
          tipo: "acao",
          id: "colar",
          rotulo: "Colar",
          atalho: ATALHOS_DO_COLAR.colar,
          aoEscolher: () => c.colar(false),
        },
        {
          tipo: "acao",
          id: "colar-so-o-texto",
          rotulo: "Colar só o texto",
          atalho: ATALHOS_DO_COLAR.soOTexto,
          aoEscolher: () => c.colar(true),
        },
        ...(c.aoVerOQueNaoVeio ? [{ tipo: "acao" as const, id: "ver-o-que-nao-veio", rotulo: "Ver o que não veio do colar…", aoEscolher: c.aoVerOQueNaoVeio }] : []),
        ...(c.localizar
          ? ([
              { tipo: "separador", id: "sep-localizar" },
              { tipo: "acao", id: "localizar", rotulo: "Localizar…", atalho: "Ctrl+F", aoEscolher: () => c.localizar?.("barra") },
              { tipo: "acao", id: "localizar-e-substituir", rotulo: "Localizar e substituir…", atalho: "Ctrl+H", aoEscolher: () => c.localizar?.("cartao") },
            ] as ItemDeMenu[])
          : []),
      ],
    },
    {
      // 17c (item 9 da revisão de usabilidade): o que se mostra mora aqui, como no Word e no Docs. A coluna de ícones
      // da direita continua igual. No modo foco, a Estrutura e os painéis ficam escondidos, mas o menu os abre.
      id: "exibir",
      rotulo: "Exibir",
      itens: [
        { tipo: "opcao", chave: true, id: "estrutura", rotulo: "Estrutura", marcado: !c.estruturaRecolhida && !c.modoFoco, atalho: ATALHO_DA_ESTRUTURA.texto, aoEscolher: c.aoAlternarEstrutura },
        { tipo: "opcao", chave: true, id: "previa", rotulo: "Prévia", marcado: c.painelAberto === "previa" && !c.modoFoco, atalho: ATALHOS_DOS_PAINEIS.previa.texto, aoEscolher: () => c.aoAlternarPainel("previa") },
        { tipo: "opcao", chave: true, id: "referencias", rotulo: "Referências", marcado: c.painelAberto === "referencias" && !c.modoFoco, atalho: ATALHOS_DOS_PAINEIS.referencias.texto, aoEscolher: () => c.aoAlternarPainel("referencias") },
        ...(c.temAnotacoes
          ? ([{ tipo: "opcao", chave: true, id: "anotacoes", rotulo: "Anotações", marcado: c.painelAberto === "anotacoes" && !c.modoFoco, atalho: ATALHOS_DOS_PAINEIS.anotacoes.texto, aoEscolher: () => c.aoAlternarPainel("anotacoes") }] as ItemDeMenu[])
          : []),
        // No trabalho (R6k), as opções do bloco abrem nas Configurações: o item é uma ação, e não uma gaveta que se liga.
        c.opcoesNaJanela
          ? { tipo: "acao", id: "opcoes-do-bloco", rotulo: "Opções do bloco…", atalho: ATALHOS_DOS_PAINEIS.ajustes.texto, aoEscolher: () => c.aoAlternarPainel("ajustes") }
          : { tipo: "opcao", chave: true, id: "opcoes-do-bloco", rotulo: "Opções do bloco", marcado: c.painelAberto === "ajustes" && !c.modoFoco, atalho: ATALHOS_DOS_PAINEIS.ajustes.texto, aoEscolher: () => c.aoAlternarPainel("ajustes") },
        { tipo: "separador", id: "sep-ver" },
        { tipo: "opcao", chave: true, id: "ver-elementos", rotulo: "Ver elementos", marcado: c.verElementos, atalho: ATALHO_DE_VER_ELEMENTOS.texto, aoEscolher: c.aoAlternarVerElementos },
        { tipo: "opcao", chave: true, id: "modo-foco", rotulo: "Modo foco", marcado: c.modoFoco, atalho: ATALHO_DO_FOCO.texto, aoEscolher: c.aoAlternarModoFoco },
        ...(c.zoom
          ? ([
              { tipo: "separador", id: "sep-zoom" },
              { tipo: "acao", id: "aumentar-o-texto", rotulo: "Aumentar o texto na tela", atalho: ATALHOS_DO_ZOOM.aumentar, desativado: c.zoom.limite === 1, aoEscolher: c.zoom.aumentar },
              { tipo: "acao", id: "diminuir-o-texto", rotulo: "Diminuir o texto na tela", atalho: ATALHOS_DO_ZOOM.diminuir, desativado: c.zoom.limite === -1, aoEscolher: c.zoom.diminuir },
              { tipo: "acao", id: "tamanho-normal", rotulo: "Tamanho normal", atalho: ATALHOS_DO_ZOOM.normal, aoEscolher: c.zoom.normal },
              { tipo: "acao", id: "texto-na-tela", rotulo: "Texto na tela…", aoEscolher: c.zoom.ajustar },
            ] as ItemDeMenu[])
          : []),
      ],
    },
    {
      id: "inserir",
      rotulo: "Inserir",
      busca: { rotulo: "Buscar o que inserir", dica: "Buscar o que inserir" },
      alturaMaxima: ALTURA_DA_LISTA_DE_INSERIR,
      // R6b: a mesma lista do "Inserir ▾" da barra e da "/" (src/editor/lista-de-inserir.ts), com a busca no alto.
      itens: itensDoInserir(c),
    },
    {
      id: "modelo",
      rotulo: "Modelo",
      itens: [
        ...itensDosModelos(c),
        ...(c.aoVerOQueMudou ? [{ tipo: "acao" as const, id: "ver-o-que-mudou", rotulo: "Ver o que mudou…", aoEscolher: c.aoVerOQueMudou }] : []),
        {
          tipo: "acao",
          id: "pagina",
          rotulo: "Página e numeração…",
          aoEscolher: () => c.aoAbrirConfiguracoes("pagina-e-texto"),
        },
        {
          tipo: "acao",
          id: "fora-da-norma",
          rotulo: "O que mudou…",
          aoEscolher: () => c.aoAbrirConfiguracoes("fora-da-norma"),
        },
      ],
    },
    {
      id: "referencias",
      rotulo: "Referências",
      itens: [
        {
          tipo: "acao",
          id: "lista",
          rotulo:
            // R8f (linha 34): o nome da coluna, como no menu Exibir.
            c.painelAberto === "referencias" ? "Fechar Referências" : "Abrir Referências",
          atalho: ATALHOS_DOS_PAINEIS.referencias.texto,
          aoEscolher: () => c.aoAlternarPainel("referencias"),
        },
        ...(c.aoAnotarLendo ? [{ tipo: "acao" as const, id: "anotar-lendo", rotulo: "Anotar lendo", aoEscolher: c.aoAnotarLendo }] : []),
        ...(c.temEscolhasDoAutor
          ? ([
              { tipo: "separador", id: "sep-escolhas" },
              {
                tipo: "acao",
                id: "escolhas",
                rotulo: "Escolhas do autor…",
                aoEscolher: () => c.aoAbrirConfiguracoes("citacoes"),
              },
            ] as ItemDeMenu[])
          : []),
      ],
    },
    // R8f (linha 72): a Ajuda é o último menu, como no Word e no Windows.
    ...(c.aoPedirAjuda
      ? [
          {
            id: "ajuda",
            rotulo: "Ajuda",
            itens: [
              { tipo: "acao" as const, id: "atalhos", rotulo: "Atalhos do teclado", atalho: ATALHO_DOS_ATALHOS.texto, aoEscolher: () => c.aoPedirAjuda?.("atalhos") },
              { tipo: "acao" as const, id: "sobre", rotulo: "Sobre o Apud Editor", aoEscolher: () => c.aoPedirAjuda?.("sobre") },
            ],
          },
        ]
      : []),
  ];
}

/** Os itens de um menu do cabeçalho na peça `Menu` (R6a; M-18): a ação, a escolha (com o ✓), o nome do grupo e a linha. */
export function itensNaPeca(itens: ItemDeMenu[]): import("../pecas/Menu").ItemDoMenu[] {
  return itens.map((it) => {
    if (it.tipo === "separador") return { tipo: "separador", id: it.id };
    if (it.tipo === "titulo") return { tipo: "grupo", id: it.id, rotulo: it.rotulo };
    if (it.tipo === "opcao")
      return { tipo: "item", id: it.id, rotulo: it.rotulo, marcado: it.marcado, ...(it.chave ? { chave: true } : {}), ...(it.atalho ? { atalho: it.atalho } : {}), ...(it.dica ? { dica: it.dica } : {}), aoEscolher: it.aoEscolher };
    return {
      tipo: "item",
      id: it.id,
      rotulo: it.rotulo,
      ...(it.atalho ? { atalho: it.atalho } : {}),
      ...(it.desativado ? { desativado: true } : {}),
      ...(it.perigo ? { perigoso: true } : {}),
      ...(it.dica ? { dica: it.dica } : {}),
      ...(it.icone ? { icone: it.icone } : {}),
      ...(it.irAte ? { irAte: true } : {}),
      aoEscolher: it.aoEscolher,
    };
  });
}
