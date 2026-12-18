// Os campos de valor da barra de ferramentas (R6k): a letra, o tamanho, a entrelinha e o alinhamento do bloco do cursor.
// Esta é a conta de tudo o que a barra faz com eles, em funções puras e testadas sem navegador: qual valor vale, até onde
// cada campo alcança (todos os iguais, só este, o trabalho todo, ou nada), o que ele lista, o que escreve e a frase do aviso.
// A tela (src/telas/moldura/CamposDaBarra.tsx) só desenha.
//
// **Onde a mudança chega ao PDF.** A mesma propriedade pode existir no modelo e o PDF não a usar naquele bloco (o tamanho
// do Parágrafo, a entrelinha do Título): `mudarTodos` aceita e guarda a escolha, e o PDF não muda. A barra nunca escreve
// ali. A tabela `DESTINOS` diz, bloco por bloco, onde cada campo escreve; o teste `campos-da-barra-pdf.test.ts` confere
// com o PDF de verdade (nos três modelos, em "todos" e em "só este") e falha se um campo aceso não mudar o PDF.
//
//   Bloco                Tamanho            Entrelinha         Alinhamento
//   Parágrafo            o trabalho todo    todos e só este    todos e só este
//   Título               todos e só este    —                  a posição: todos e só este
//   Citação longa        todos e só este    todos e só este    todos e só este
//   Lista                o trabalho todo    todos e só este    todos e só este
//   Nota de rodapé       todos e só este    todos e só este    —
//   Lista de referências só todos           só todos           só todos
//   Tabela               todos e só este    todos e só este    o das células (R6c)
//   Figura               —                  —                  a posição: todos e só este
//
// **O "só este" sai do motor**, e não desta tabela: ele aparece quando `propriedadesComExcecao` (modelos/excecoes.ts) aceita
// a propriedade no bloco. Desde a R6k-3, o motor aceita o tamanho de um parágrafo e de uma lista só, e o menu deles passou a
// dizer "Todos os parágrafos · Só este" sem mexer aqui (a R6k-4 refaz o menu). (O tamanho diz "Todos os parágrafos", e não "o trabalho todo", para
// ninguém achar que mexe em títulos e tabelas; a letra continua "O trabalho todo".)

import type { Excecoes } from "../documento/modelo";
import { normalizar } from "../perfis/texto";
import { propriedadesComExcecao, valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import type { NomeDeIcone } from "../pecas/funcoes";
import {
  escritaDaFonteDoTrabalho,
  escritaDoTamanhoDoTrabalho,
  FONTES_DO_TRABALHO,
  nomeDoBloco,
  propriedadesDaFonteDoTrabalho,
  type BlocoAjustavel,
  type Escrita,
} from "./janelinha";
import {
  ALINHAMENTOS_DO_TEXTO,
  ENTRELINHAS_COMUNS,
  entrelinhaParaATela,
  mesmoNumero,
  POSICOES_DA_FIGURA,
  POSICOES_DO_TITULO,
  TAMANHOS_COMUNS,
  tamanhoParaATela,
  type OpcaoComIcone,
} from "./valores-comuns";

export type CampoDaBarra = "letra" | "tamanho" | "entrelinha" | "alinhamento";

/** Quem leva o "Todos os iguais" do alto do menu: os blocos do mesmo tipo, ou o trabalho todo (a letra, o tamanho do texto). */
export type QuemRecebe = "iguais" | "trabalho";

export interface AlcanceDoCampo {
  /** O que o primeiro botão do alto do menu diz e onde escreve; `null`: o campo não escreve em "todos". */
  todos: QuemRecebe | null;
  /** O motor aceita a propriedade como exceção neste bloco (o "Só este"). */
  soEste: boolean;
}

export interface OpcaoDoCampo {
  rotulo: string;
  /** O que o modelo lê ("12 pt", "1,5", "à esquerda"). */
  escrito: string;
  /** Este é o valor que vale agora. */
  ativa: boolean;
  /** O nome da norma, quando este é o valor que ela pede ("ABNT" ao lado do "1,5"). */
  norma?: string;
  icone?: NomeDeIcone;
}

/** O valor que a pessoa mudou: o que a norma (o modelo do trabalho, sem as escolhas dele) diz, e se é só neste bloco. */
export interface Diferenca {
  /** O nome do modelo ("ABNT", "APA"). */
  norma: string;
  /** O valor do modelo, como a tela o lê ("1,5"). */
  daNorma: string;
  /** Veio de uma exceção deste bloco ("só este"), e não de uma escolha de todos os iguais. */
  soEste: boolean;
}

export interface CampoDoBloco {
  id: CampoDaBarra;
  /** "Letra", "Tamanho", "Entrelinha", "Alinhamento" (no título e na figura, "Posição"). */
  rotulo: string;
  /** O valor que vale para o bloco, como a tela o mostra. Vazio: o bloco não tem este valor. */
  valor: string;
  /** O mesmo valor como o modelo o escreve ("12 pt", "à esquerda"): o que o "Desfazer" do aviso escreve de volta. */
  valorEscrito: string;
  /** O campo está apagado: o bloco não tem este campo, ou ele não muda o PDF ali. */
  apagado: boolean;
  /** Por que está apagado (a dica do mouse), com de onde o valor vem. */
  porque?: string;
  alcance: AlcanceDoCampo;
  /** O elemento e a propriedade onde "todos os iguais" escreve (o Texto, no tamanho do parágrafo). */
  elementoDeTodos: string;
  /** O elemento e a propriedade onde "só este" escreve: o do bloco. */
  elementoDoBloco: string;
  propriedade: string;
  opcoes: OpcaoDoCampo[];
  /** O valor se escreve à mão (o tamanho e a entrelinha). */
  aceitaEscrever: boolean;
  diferenca: Diferenca | null;
  /** A tabela: o alinhamento do campo é o das células, que a barra já trata à parte (R6c). */
  dasCelulas?: true;
}

// ---------------------------------------------------------------------------
// Onde cada campo escreve, bloco por bloco (a tabela do alto)

interface Destino {
  /** `bloco`: o elemento do bloco; `texto`: o Texto, que vale para o trabalho todo. */
  elemento: "bloco" | "texto";
  propriedade: string;
  opcoes?: readonly OpcaoComIcone[];
  /** O nome do campo na barra, quando não é o de sempre. */
  rotulo?: string;
}

type Tabela = Partial<Record<CampoDaBarra, Destino | { semEfeito: string } | "celulas">>;

const alinhamento: Destino = { elemento: "bloco", propriedade: "alinhamento", opcoes: ALINHAMENTOS_DO_TEXTO };
const tamanho: Destino = { elemento: "bloco", propriedade: "tamanho" };
const entrelinha: Destino = { elemento: "bloco", propriedade: "entrelinha" };
const tamanhoDoTrabalho: Destino = { elemento: "texto", propriedade: "tamanho" };

const SEM_EFEITO_DAS_PARTES = { semEfeito: "Esta parte segue o texto do trabalho." };

/** O destino dos campos, por tipo de bloco. A letra é sempre a do trabalho todo (o Texto). */
export const DESTINOS: Record<BlocoAjustavel["tipo"], Tabela> = {
  parágrafo: { tamanho: tamanhoDoTrabalho, entrelinha, alinhamento },
  título: { tamanho, entrelinha: { semEfeito: "O título não tem entrelinha própria: segue o espaço entre as linhas do modelo." }, alinhamento: { elemento: "bloco", propriedade: "posição", opcoes: POSICOES_DO_TITULO, rotulo: "Posição" } },
  "citação longa": { tamanho, entrelinha, alinhamento },
  lista: { tamanho: tamanhoDoTrabalho, entrelinha, alinhamento },
  nota: { tamanho, entrelinha, alinhamento: { semEfeito: "A nota de rodapé segue o alinhamento do texto." } },
  "lista de referências": { tamanho, entrelinha, alinhamento },
  tabela: { tamanho, entrelinha, alinhamento: "celulas" },
  figura: {
    tamanho: { semEfeito: "A figura não tem texto: o tamanho da legenda vem do modelo." },
    entrelinha: { semEfeito: "A figura não tem entrelinha própria." },
    alinhamento: { elemento: "bloco", propriedade: "posição", opcoes: POSICOES_DA_FIGURA, rotulo: "Posição" },
  },
  glossário: { tamanho: SEM_EFEITO_DAS_PARTES, entrelinha: SEM_EFEITO_DAS_PARTES, alinhamento: SEM_EFEITO_DAS_PARTES },
  índice: { tamanho: SEM_EFEITO_DAS_PARTES, entrelinha: SEM_EFEITO_DAS_PARTES, alinhamento: SEM_EFEITO_DAS_PARTES },
  apêndice: { tamanho: SEM_EFEITO_DAS_PARTES, entrelinha: SEM_EFEITO_DAS_PARTES, alinhamento: SEM_EFEITO_DAS_PARTES },
  anexo: { tamanho: SEM_EFEITO_DAS_PARTES, entrelinha: SEM_EFEITO_DAS_PARTES, alinhamento: SEM_EFEITO_DAS_PARTES },
};

const ROTULOS: Record<CampoDaBarra, string> = { letra: "Letra", tamanho: "Tamanho", entrelinha: "Entrelinha", alinhamento: "Alinhamento" };

const temExcecao = (excecoes: Excecoes | undefined, propriedade: string) => !!excecoes && Object.keys(excecoes).some((k) => normalizar(k) === normalizar(propriedade));

/** A leitura do valor, como a tela o mostra, para a conta de "diferente da norma". */
function comoATela(campo: CampoDaBarra, texto: string): string {
  if (campo === "tamanho") return tamanhoParaATela(texto);
  if (campo === "entrelinha") return entrelinhaParaATela(texto);
  return texto;
}

const mesmoValor = (campo: CampoDaBarra, a: string, b: string) =>
  campo === "tamanho" || campo === "entrelinha" ? mesmoNumero(comoATela(campo, a), comoATela(campo, b)) || normalizar(comoATela(campo, a)) === normalizar(comoATela(campo, b)) : normalizar(a) === normalizar(b);

/**
 * Os quatro campos da barra para o bloco do cursor. `modelo` é o do trabalho com as escolhas dele (o do PDF); `base`, o
 * modelo sem elas (a norma, para dizer o que mudou). Sem bloco ajustável (a Abertura), todos ficam apagados.
 */
export function camposDoBloco(modelo: ModeloResolvido | null, base: ModeloResolvido | null, bloco: BlocoAjustavel | null): Record<CampoDaBarra, CampoDoBloco> {
  const norma = base?.identificacao.nome ?? modelo?.identificacao.nome ?? "";
  const vazio = (id: CampoDaBarra, porque: string): CampoDoBloco => ({
    id,
    rotulo: ROTULOS[id],
    valor: "",
    valorEscrito: "",
    apagado: true,
    porque,
    alcance: { todos: null, soEste: false },
    elementoDeTodos: "texto",
    elementoDoBloco: bloco?.elemento ?? "texto",
    propriedade: "",
    opcoes: [],
    aceitaEscrever: false,
    diferenca: null,
  });
  if (!bloco || !modelo) return { letra: vazio("letra", "Letra"), tamanho: vazio("tamanho", "Tamanho"), entrelinha: vazio("entrelinha", "Entrelinha"), alinhamento: vazio("alinhamento", "Alinhamento") };

  const letra = montarLetra(modelo, base, bloco, norma);
  const tabela = DESTINOS[bloco.tipo];
  const dos = (id: Exclude<CampoDaBarra, "letra">): CampoDoBloco => {
    const d = tabela[id];
    if (!d) return vazio(id, `${ROTULOS[id]}: este bloco não tem.`);
    if (d === "celulas") return { ...vazio(id, "O alinhamento do texto das células."), dasCelulas: true, apagado: false };
    if ("semEfeito" in d) return vazio(id, d.semEfeito);
    return montar(id, d, modelo, base, bloco, norma);
  };
  return { letra, tamanho: dos("tamanho"), entrelinha: dos("entrelinha"), alinhamento: dos("alinhamento") };
}

/** A letra: sempre a do trabalho todo, escrita no Texto (na APA, com o par "fonte e tamanho"). */
function montarLetra(modelo: ModeloResolvido, base: ModeloResolvido | null, bloco: BlocoAjustavel, norma: string): CampoDoBloco {
  const valor = valorEfetivo(modelo, bloco.elemento, "fonte")?.texto ?? "";
  const daNorma = base ? valorEfetivo(base, "texto", "fonte")?.texto : undefined;
  return {
    id: "letra",
    rotulo: ROTULOS.letra,
    valor,
    valorEscrito: valor,
    apagado: !valor,
    alcance: { todos: "trabalho", soEste: false },
    elementoDeTodos: "texto",
    elementoDoBloco: bloco.elemento,
    propriedade: propriedadesDaFonteDoTrabalho(modelo)[0],
    opcoes: FONTES_DO_TRABALHO.map((f) => ({ rotulo: f, escrito: f, ativa: normalizar(f) === normalizar(valor), ...(daNorma && normalizar(f) === normalizar(daNorma) ? { norma } : {}) })),
    aceitaEscrever: false,
    diferenca: daNorma !== undefined && valor && normalizar(daNorma) !== normalizar(valor) ? { norma, daNorma, soEste: false } : null,
  };
}

function montar(id: Exclude<CampoDaBarra, "letra">, d: Destino, modelo: ModeloResolvido, base: ModeloResolvido | null, bloco: BlocoAjustavel, norma: string): CampoDoBloco {
  const doTrabalho = d.elemento === "texto";
  const elementoDeLeitura = doTrabalho ? "texto" : bloco.elemento;
  // O que vale para o bloco: com a exceção dele, só se o campo lê o bloco (o trabalho todo não tem exceção de bloco).
  const v = doTrabalho ? valorEfetivo(modelo, "texto", d.propriedade) : valorNoBloco(modelo, bloco.elemento, d.propriedade, bloco.excecoes);
  const valor = v ? comoATela(id, v.texto) : "";
  const aceitaSoEste = propriedadesComExcecao(bloco.elemento).some((p) => normalizar(p) === normalizar(d.propriedade));
  const daNorma = base ? (doTrabalho ? valorEfetivo(base, "texto", d.propriedade) : valorEfetivo(base, elementoDeLeitura, d.propriedade)) : undefined;
  const textoDaNorma = daNorma ? comoATela(id, daNorma.texto) : undefined;
  const doBloco = temExcecao(bloco.excecoes, d.propriedade);
  const diferenca: Diferenca | null = v && textoDaNorma !== undefined && !mesmoValor(id, v.texto, daNorma!.texto) ? { norma, daNorma: textoDaNorma, soEste: doBloco } : null;

  const opcoes: OpcaoDoCampo[] = d.opcoes
    ? d.opcoes.map((o) => ({
        rotulo: o.rotulo,
        escrito: o.escrito,
        ativa: !!v && normalizar(v.texto) === normalizar(o.escrito),
        ...(daNorma && normalizar(daNorma.texto) === normalizar(o.escrito) ? { norma } : {}),
        ...(o.icone ? { icone: o.icone } : {}),
      }))
    : (id === "tamanho" ? TAMANHOS_COMUNS : ENTRELINHAS_COMUNS).map((t) => ({
        rotulo: t,
        escrito: id === "tamanho" ? `${t} pt` : t,
        ativa: !!valor && mesmoNumero(valor, t),
        ...(textoDaNorma !== undefined && mesmoNumero(textoDaNorma, t) ? { norma } : {}),
      }));

  return {
    id,
    rotulo: d.rotulo ?? ROTULOS[id],
    valor,
    valorEscrito: v?.texto ?? "",
    apagado: !v,
    ...(v ? {} : { porque: `${d.rotulo ?? ROTULOS[id]}: este bloco não tem.` }),
    alcance: { todos: doTrabalho ? "trabalho" : "iguais", soEste: aceitaSoEste },
    elementoDeTodos: doTrabalho ? "texto" : bloco.elemento,
    elementoDoBloco: bloco.elemento,
    propriedade: d.propriedade,
    opcoes,
    aceitaEscrever: id === "tamanho" || id === "entrelinha",
    diferenca,
  };
}

// ---------------------------------------------------------------------------
// Escrever

export type Escopo = "todos" | "este";

/** O que escrever, e em que elemento, quando a pessoa escolhe `escrito` num campo: "todos" ou "só este". */
export function escritaDoCampo(modelo: ModeloResolvido, campo: CampoDoBloco, escopo: Escopo, escrito: string): { elemento: string; escrita: Escrita } {
  if (escopo === "este") return { elemento: campo.elementoDoBloco, escrita: [[campo.propriedade, escrito]] };
  if (campo.id === "letra") return { elemento: "texto", escrita: escritaDaFonteDoTrabalho(modelo, escrito) };
  if (campo.id === "tamanho" && campo.elementoDeTodos === "texto") return { elemento: "texto", escrita: escritaDoTamanhoDoTrabalho(modelo, escrito) };
  return { elemento: campo.elementoDeTodos, escrita: [[campo.propriedade, escrito]] };
}

/** O escopo em que o menu abre: "Todos os iguais", ou "Só este" quando o bloco já está diferente do modelo (a barra de baixo diz). */
export function escopoInicial(campo: CampoDoBloco): Escopo {
  return campo.alcance.soEste && campo.diferenca?.soEste ? "este" : "todos";
}

// ---------------------------------------------------------------------------
// As frases do aviso

/** "todos os parágrafos", "todas as citações longas": o plural do bloco, para o aviso dizer o que foi feito. */
export function todosDoBloco(b: BlocoAjustavel): string {
  switch (b.tipo) {
    case "parágrafo":
      return "todos os parágrafos";
    case "título":
      return `todos os títulos ${b.nivel}`;
    case "citação longa":
      return "todas as citações longas";
    case "lista":
      return "todas as listas";
    case "nota":
      return "todas as notas de rodapé";
    case "lista de referências":
      return "a lista de referências";
    case "tabela":
      return b.elemento.endsWith("quadro") ? "todos os quadros" : "todas as tabelas";
    case "figura":
      return "todas as figuras";
    case "glossário":
      return "o glossário";
    case "índice":
      return "o índice remissivo";
    case "apêndice":
      return "todos os apêndices";
    case "anexo":
      return "todos os anexos";
  }
}

/** "só neste parágrafo", "só nesta citação longa". */
export function soNesteBloco(b: BlocoAjustavel): string {
  const nome = nomeDoBloco(b).toLocaleLowerCase("pt-BR");
  return `só ${["citação longa", "lista", "figura", "tabela", "nota", "lista de referências"].includes(b.tipo) && !b.elemento.endsWith("quadro") ? "nesta" : "neste"} ${nome}`;
}

function achado(campo: CampoDoBloco, escrito: string): OpcaoDoCampo | undefined {
  const o = campo.opcoes.find((x) => normalizar(x.escrito) === normalizar(escrito));
  // A letra tem nome próprio ("Arial"); o alinhamento vai em minúsculas na frase ("ao centro").
  return o && campo.id === "alinhamento" ? { ...o, rotulo: o.rotulo.toLocaleLowerCase("pt-BR") } : o;
}

/**
 * A frase do aviso, por extenso e sem falar em norma: "Entrelinha 2 em todos os parágrafos", "Tamanho 14 só neste título 2",
 * "Letra Arial em todo o trabalho".
 */
export function fraseDoAviso(campo: CampoDoBloco, bloco: BlocoAjustavel, escopo: Escopo, escrito: string): string {
  const valor = campo.id === "tamanho" ? `${tamanhoParaATela(escrito)} pt` : campo.id === "entrelinha" ? entrelinhaParaATela(escrito) : (achado(campo, escrito)?.rotulo ?? escrito);
  const rotulo = campo.rotulo;
  if (escopo === "este") return `${rotulo} ${valor} ${soNesteBloco(bloco)}`;
  return `${rotulo} ${valor} em ${campo.alcance.todos === "trabalho" ? (campo.id === "tamanho" ? "todos os parágrafos" : "todo o trabalho") : todosDoBloco(bloco)}`;
}
