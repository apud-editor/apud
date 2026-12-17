// Os menus do cabeçalho do editor (Arquivo, Editar, Exibir, Inserir, Modelo, Referências).
// Aqui fica só a lógica, sem tela: o que cada menu tem e como o teclado anda
// entre os itens. A tela (BarraDeMenus.tsx) apenas desenha isto.

import { ESCOLHAS_DE_TEMA, type EscolhaDeTema } from "../tema/tema";
import { ATALHO_DA_ESTRUTURA } from "../editor/estrutura-recolhida";
import { ATALHOS_DOS_PAINEIS, ATALHOS_DO_COLAR, ATALHO_DAS_CONFIGURACOES, ATALHO_DE_EXPORTAR, ATALHO_DE_VER_ELEMENTOS, ATALHO_DO_FOCO, ATALHO_DO_IDIOMA, ATALHO_DO_TERMO, type Painel } from "./atalhos";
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
  temaEscolhido: EscolhaDeTema;
  /** O painel que está aberto, para o texto do item (abrir ou fechar). */
  painelAberto: Painel | null;
  /** O que o menu Exibir mostra marcado (17c): a Estrutura escondida, o "Ver elementos" e o modo foco. */
  estruturaRecolhida: boolean;
  verElementos: boolean;
  modoFoco: boolean;
  aoAlternarEstrutura: () => void;
  aoAlternarVerElementos: () => void;
  aoAlternarModoFoco: () => void;
  podeCitar: boolean;
  exportando: boolean;
  temEscolhasDoAutor: boolean;
  aoVoltar: () => void;
  /** Arquivo › Importar…: a mesma janela de importar da tela Trabalhos (R6a). Sem isto, o item não aparece. */
  aoImportar?: () => void;
  /** O modelo mudou desde que o trabalho foi feito (R6a): Modelo › Ver o que mudou…, enquanto a marca de estado não chega (R6j). */
  aoVerOQueMudou?: () => void;
  /** Depois de um colar com o que não veio (R6a): Editar › Ver o que não veio do colar…, porque o aviso some em 8 s. */
  aoVerOQueNaoVeio?: () => void;
  aoExportar: () => void;
  /** Abre a janela de configurações num assunto; `buscar` põe o cursor na busca (o caminho do Arquivo e o Ctrl+,). */
  aoAbrirConfiguracoes: (assunto: AssuntoDasConfiguracoes, buscar?: boolean) => void;
  /** Abre a lista "Adicionar à abertura", no alto do texto. */
  aoAdicionarAAbertura: () => void;
  /** Abre o painel da página: papel, frente e verso, margens e numeração (etapa 3k-2). */
  aoEscolherTema: (e: EscolhaDeTema) => void;
  /** O corretor ortográfico (Preferências, 02/12/2026): ligado ou não, e como trocar. */
  corretorLigado?: boolean;
  aoAlternarCorretor?: () => void;
  /** Troca o modelo do trabalho (pelo código). */
  aoTrocarNorma: (id: string) => void;
  /** "Salvar como modelo…" (4b-1). */
  aoSalvarComoModelo?: () => void;
  aoAlternarPainel: (p: Painel) => void;
  desfazer: () => void;
  refazer: () => void;
  /** Colar com a estrutura (Ctrl+V) ou só o texto (Ctrl+Shift+V), 16a. */
  colar: (soTexto: boolean) => void;
  inserir: (o: "imagem" | "tabela" | "quadro" | "cronograma" | "nota" | "quebra" | "espaco" | "citacao" | "referencia" | "apendice" | "anexo" | "glossario" | "lista-de-referencias" | "referencia-da-obra" | "epigrafe" | "pagina-em-branco" | "indice-remissivo" | "marcar-no-indice" | "marcar-idioma") => void;
}

/** Só o que o programa faz hoje: cada item já existia, em botão, atalho ou tela. */
export function montarMenus(c: ContextoDosMenus): Menu[] {
  const temas = ESCOLHAS_DE_TEMA.map<ItemDeMenu>((e) => ({
    tipo: "opcao",
    id: `tema-${e.valor}`,
    rotulo: e.rotulo,
    marcado: e.valor === c.temaEscolhido,
    aoEscolher: () => c.aoEscolherTema(e.valor),
  }));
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
        { tipo: "separador", id: "sep-config" },
        {
          tipo: "acao",
          id: "configuracoes",
          rotulo: "Configurações do trabalho…",
          atalho: ATALHO_DAS_CONFIGURACOES.texto,
          aoEscolher: () => c.aoAbrirConfiguracoes("mais-usadas", true),
        },
        { tipo: "separador", id: "sep-pref" },
        {
          tipo: "titulo",
          id: "pref-tema",
          rotulo: "Preferências · Tema do programa",
        },
        ...temas,
        ...(c.aoAlternarCorretor
          ? ([
              { tipo: "titulo", id: "pref-texto", rotulo: "Preferências · Texto" },
              { tipo: "opcao", id: "corretor", rotulo: "Corretor ortográfico", marcado: !!c.corretorLigado, aoEscolher: c.aoAlternarCorretor },
            ] as ItemDeMenu[])
          : []),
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
        { tipo: "opcao", chave: true, id: "opcoes-do-bloco", rotulo: "Opções do bloco", marcado: c.painelAberto === "ajustes" && !c.modoFoco, atalho: ATALHOS_DOS_PAINEIS.ajustes.texto, aoEscolher: () => c.aoAlternarPainel("ajustes") },
        { tipo: "separador", id: "sep-ver" },
        { tipo: "opcao", chave: true, id: "ver-elementos", rotulo: "Ver elementos", marcado: c.verElementos, atalho: ATALHO_DE_VER_ELEMENTOS.texto, aoEscolher: c.aoAlternarVerElementos },
        { tipo: "opcao", chave: true, id: "modo-foco", rotulo: "Modo foco", marcado: c.modoFoco, atalho: ATALHO_DO_FOCO.texto, aoEscolher: c.aoAlternarModoFoco },
      ],
    },
    {
      id: "inserir",
      rotulo: "Inserir",
      itens: [
        // 17e-C (item 9 da revisão): os itens em grupos, na ordem de quem escreve. Cada título de grupo é só um rótulo (não se escolhe).
        { tipo: "titulo", id: "grupo-no-texto", rotulo: "No texto" },
        {
          tipo: "acao",
          id: "figura",
          rotulo: "Figura…",
          aoEscolher: () => c.inserir("imagem"),
        },
        {
          tipo: "acao",
          id: "tabela",
          rotulo: "Tabela",
          aoEscolher: () => c.inserir("tabela"),
        },
        {
          // Etapa 3l-2: o Quadro feito como tabela (texto em linhas e colunas, com todos os fios).
          tipo: "acao",
          id: "quadro",
          rotulo: "Quadro",
          aoEscolher: () => c.inserir("quadro"),
        },
        {
          // Etapa 3n-4a: pergunta as etapas e os meses e monta um Quadro pronto.
          tipo: "acao",
          id: "cronograma",
          rotulo: "Cronograma…",
          aoEscolher: () => c.inserir("cronograma"),
        },
        {
          tipo: "acao",
          id: "nota",
          rotulo: "Nota de rodapé",
          aoEscolher: () => c.inserir("nota"),
        },
        {
          // Etapa 3n-4b: a epígrafe no começo de um capítulo, escrita no próprio lugar.
          tipo: "acao",
          id: "epigrafe",
          rotulo: "Epígrafe",
          aoEscolher: () => c.inserir("epigrafe"),
        },
        { tipo: "titulo", id: "grupo-citacoes", rotulo: "Citações" },
        ...(c.podeCitar
          ? [
              {
                tipo: "acao",
                id: "citar",
                rotulo: "Citação (@)",
                aoEscolher: () => c.inserir("citacao"),
              } as ItemDeMenu,
            ]
          : []),
        {
          tipo: "acao",
          id: "referencia-cruzada",
          rotulo: "Referência cruzada…",
          aoEscolher: () => c.inserir("referencia"),
        },
        {
          tipo: "acao",
          id: "referencia-da-obra",
          rotulo: "Referência da obra…",
          aoEscolher: () => c.inserir("referencia-da-obra"),
        },
        {
          tipo: "acao",
          id: "lista-de-referencias",
          rotulo: "Lista de referências",
          aoEscolher: () => c.inserir("lista-de-referencias"),
        },
        { tipo: "titulo", id: "grupo-indice-e-idioma", rotulo: "Índice e idioma" },
        {
          // Etapa 3n-4c-2: o termo do texto que entra no índice (a palavra do cursor ou o trecho selecionado).
          tipo: "acao",
          id: "marcar-no-indice",
          rotulo: "Marcar no índice…",
          atalho: ATALHO_DO_TERMO.texto,
          aoEscolher: () => c.inserir("marcar-no-indice"),
        },
        {
          // Etapa 3n-4d: o idioma do trecho (uma palavra ou um trecho em outro idioma, com as aspas e a hifenização dele).
          tipo: "acao",
          id: "marcar-idioma",
          rotulo: "Idioma do trecho…",
          atalho: ATALHO_DO_IDIOMA.texto,
          aoEscolher: () => c.inserir("marcar-idioma"),
        },
        {
          // Etapa 3n-4c-2: o bloco do índice remissivo, depois do texto (a lista e as remissivas se escolhem na barra dele).
          tipo: "acao",
          id: "indice-remissivo",
          rotulo: "Índice remissivo",
          aoEscolher: () => c.inserir("indice-remissivo"),
        },
        { tipo: "titulo", id: "grupo-pagina", rotulo: "Página" },
        {
          tipo: "acao",
          id: "quebra",
          rotulo: "Quebra de página",
          atalho: "Ctrl+Enter",
          aoEscolher: () => c.inserir("quebra"),
        },
        {
          // Etapa 3n-4b: uma página vazia de verdade (a quebra só muda de página).
          tipo: "acao",
          id: "pagina-em-branco",
          rotulo: "Página em branco",
          aoEscolher: () => c.inserir("pagina-em-branco"),
        },
        // Etapa 3m-1 (decisão 20): o espaço entre blocos, visível e apagável.
        {
          tipo: "acao",
          id: "espaco",
          rotulo: "Espaço",
          atalho: "Ctrl+Shift+Enter",
          aoEscolher: () => c.inserir("espaco"),
        },
        { tipo: "titulo", id: "grupo-depois-do-texto", rotulo: "Depois do texto" },
        {
          tipo: "acao",
          id: "apendice",
          rotulo: "Apêndice",
          aoEscolher: () => c.inserir("apendice"),
        },
        {
          tipo: "acao",
          id: "anexo",
          rotulo: "Anexo",
          aoEscolher: () => c.inserir("anexo"),
        },
        {
          tipo: "acao",
          id: "glossario",
          rotulo: "Glossário",
          aoEscolher: () => c.inserir("glossario"),
        },
      ],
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
          rotulo: "O que está fora da norma…",
          aoEscolher: () => c.aoAbrirConfiguracoes("fora-da-norma"),
        },
        { tipo: "separador", id: "sep-abertura" },
        {
          tipo: "acao",
          id: "abertura",
          rotulo: "Adicionar à abertura…",
          aoEscolher: c.aoAdicionarAAbertura,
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
            c.painelAberto === "referencias"
              ? "Fechar a lista de referências"
              : "Abrir a lista de referências",
          atalho: ATALHOS_DOS_PAINEIS.referencias.texto,
          aoEscolher: () => c.aoAlternarPainel("referencias"),
        },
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
  ];
}

/**
 * O menu que abre de um botão cabe embaixo dele? Se não cabe, abre para cima, desde que haja mais espaço em cima
 * (R0d-4). `alturaDaLista` é a altura que a lista tem aberta; `limite` é a área visível em volta (a que rola, ou a janela).
 */
export function abreParaCima(botao: { top: number; bottom: number }, alturaDaLista: number, limite: { topo: number; pe: number }): boolean {
  const embaixo = limite.pe - botao.bottom - 4;
  if (alturaDaLista <= embaixo) return false;
  const emCima = botao.top - limite.topo - 4;
  return emCima > embaixo;
}

/**
 * Para o menu que pode ser mais alto que o espaço (o "Adicionar à abertura", R2d-2, M-31): para que lado abre e a altura máxima
 * que cabe desse lado. Se a lista cabe embaixo ou em cima, não precisa de máximo (`null`); se não cabe em nenhum, abre do lado
 * que tem mais espaço e rola por dentro (só na vertical).
 */
export function lugarDoMenuAltoDemais(
  botao: { top: number; bottom: number },
  alturaDaLista: number,
  limite: { topo: number; pe: number },
  folga = 8,
): { cima: boolean; alturaMaxima: number | null } {
  const embaixo = limite.pe - botao.bottom - folga;
  const emCima = botao.top - limite.topo - folga;
  if (alturaDaLista <= embaixo) return { cima: false, alturaMaxima: null };
  if (alturaDaLista <= emCima) return { cima: true, alturaMaxima: null };
  const cima = emCima > embaixo;
  return { cima, alturaMaxima: Math.max(0, Math.floor(cima ? emCima : embaixo)) };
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
      aoEscolher: it.aoEscolher,
    };
  });
}
