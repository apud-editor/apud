// As peças da Abertura na lista de inserir (R8c, linha 58 da lista final): a "/" e o menu Inserir ganham o grupo
// "Abertura" (capa, folha de rosto, resumo, sumário e as outras peças do "+ Adicionar"). A fonte é uma só: as opções do
// "+ Adicionar" (`opcoesDeAdicionar`), também para os idiomas do resumo e as listas de ilustrações. O que já está na
// abertura e é único mostra "ir até". Quem põe a peça (no lugar da norma, com o foco nela) é a própria Abertura.

import { ORDEM_DA_ABERTURA, TIPOS_SOLTOS_DA_ABERTURA, type Abertura, type RotulosDoResumo, type TipoDaAbertura, type TipoDeTrabalho } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { NOMES_DA_ABERTURA, opcoesDeAdicionar } from "./abertura";

/** O que a pessoa pediu à Abertura. */
export type PedidoDaAbertura =
  /** Põe a peça (o que `adicionarAAbertura` faz): o foco vai para ela. */
  | { acao: "adicionar"; tipo: TipoDaAbertura; idioma?: string; rotulos?: RotulosDoResumo; especie?: string }
  /** A peça já está na abertura: o cursor vai até ela (`indice` é o lugar dela em `abertura.blocos`). */
  | { acao: "ir"; indice: number }
  /** O "+ Adicionar" abre já na segunda lista (os idiomas do resumo ou as listas de ilustrações). */
  | { acao: "escolher"; segunda: "idiomas" | "listas" }
  /** A janelinha do resumo em outro idioma (título e palavras-chave escritos pela pessoa). */
  | { acao: "outro-idioma" };

export interface PecaDaAbertura {
  /** Único na lista; começa com "abertura:" (o id da linha na "/" e no menu). */
  id: string;
  rotulo: string;
  /** Outras palavras que acham a peça na "/". */
  buscas: string[];
  pedido: PedidoDaAbertura;
  /** A peça já está na abertura e é única: a linha mostra "ir até". */
  irAte?: boolean;
  /**
   * Onde a linha aparece: o menu Inserir (e o "Inserir ▾") traz "Resumo…" e "Lista de ilustrações…" numa linha só, que abre as
   * escolhas do "+ Adicionar"; a "/" (só para quem escreve o nome) traz uma linha para cada idioma e cada lista.
   */
  onde: "menu" | "barra" | "ambos";
}

const PALAVRAS: Partial<Record<TipoDaAbertura, string[]>> = {
  capa: ["capa", "rosto"],
  folhaDeRosto: ["folha de rosto", "rosto"],
  fichaCatalografica: ["ficha", "catalografica", "catalográfica", "biblioteca"],
  paginaDeTitulo: ["pagina de titulo", "página de título", "titulo"],
  errata: ["errata", "erros"],
  folhaDeAprovacao: ["aprovacao", "aprovação", "banca"],
  dedicatoria: ["dedicatoria", "dedicatória"],
  agradecimentos: ["agradecimentos", "agradecer"],
  epigrafe: ["epigrafe", "epígrafe"],
  resumo: ["resumo", "abstract", "palavras-chave", "idioma"],
  listaDeIlustracoes: ["ilustracoes", "ilustrações", "figuras", "graficos", "gráficos"],
  listaDeTabelas: ["tabelas"],
  listaDeSiglas: ["siglas", "abreviaturas"],
  listaDeSimbolos: ["simbolos", "símbolos"],
  sumario: ["sumario", "sumário", "indice", "índice", "conteudo"],
  paginaEmBranco: ["pagina em branco", "folha em branco", "vazia"],
};

/**
 * As peças da Abertura para a lista de inserir, na ordem da norma: o que dá para pôr (`opcoesDeAdicionar`) e, com "ir até", o
 * que já está na abertura e é único. Uma peça só da lista de cima (uma capa que já existe) não se repete.
 */
export function pecasDaAbertura(abertura: Abertura, modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): PecaDaAbertura[] {
  const opcoes = opcoesDeAdicionar(abertura, modelo, tipoDoTrabalho);
  const saida: PecaDaAbertura[] = [];
  const buscas = (tipo: TipoDaAbertura, ...mais: string[]) => [...(PALAVRAS[tipo] ?? []), ...mais];
  for (const tipo of [...ORDEM_DA_ABERTURA, ...TIPOS_SOLTOS_DA_ABERTURA]) {
    const opcao = opcoes.find((o) => o.tipo === tipo);
    if (!opcao) {
      // Já está na abertura e só pode haver uma: "ir até".
      const indice = abertura.blocos.findIndex((b) => b.tipo === tipo);
      if (indice >= 0) saida.push({ id: `abertura:${tipo}`, rotulo: NOMES_DA_ABERTURA[tipo], buscas: buscas(tipo), pedido: { acao: "ir", indice }, irAte: true, onde: "ambos" });
      continue;
    }
    if (opcao.idiomas) {
      saida.push({ id: "abertura:resumo", rotulo: "Resumo…", buscas: buscas(tipo), pedido: { acao: "escolher", segunda: "idiomas" }, onde: "menu" });
      for (const i of opcao.idiomas) {
        const id = `abertura:resumo:${i.idioma}:${i.rotulo}`;
        if (i.pedeRotulos) saida.push({ id, rotulo: "Resumo em outro idioma…", buscas: buscas(tipo, "outro idioma"), pedido: { acao: "outro-idioma" }, onde: "barra" });
        else if (i.naAbertura && i.indice !== undefined) saida.push({ id, rotulo: i.rotulo, buscas: buscas(tipo), pedido: { acao: "ir", indice: i.indice }, irAte: true, onde: "barra" });
        else saida.push({ id, rotulo: i.rotulo, buscas: buscas(tipo), pedido: { acao: "adicionar", tipo, idioma: i.idioma, ...(i.rotulos ? { rotulos: i.rotulos } : {}) }, onde: "barra" });
      }
      continue;
    }
    if (opcao.listas) {
      saida.push({ id: "abertura:listaDeIlustracoes", rotulo: "Lista de ilustrações…", buscas: buscas(tipo), pedido: { acao: "escolher", segunda: "listas" }, onde: "menu" });
      for (const l of opcao.listas) {
        const id = `abertura:listaDeIlustracoes:${l.especie ?? "todas"}`;
        const rotulo = l.especie ? l.rotulo : "Lista de ilustrações";
        if (l.naAbertura && l.indice !== undefined) saida.push({ id, rotulo, buscas: buscas(tipo), pedido: { acao: "ir", indice: l.indice }, irAte: true, onde: "barra" });
        else saida.push({ id, rotulo, buscas: buscas(tipo), pedido: { acao: "adicionar", tipo, ...(l.especie ? { especie: l.especie } : {}) }, onde: "barra" });
      }
      continue;
    }
    saida.push({ id: `abertura:${tipo}`, rotulo: opcao.rotulo, buscas: buscas(tipo), pedido: { acao: "adicionar", tipo }, onde: "ambos" });
  }
  return saida;
}
