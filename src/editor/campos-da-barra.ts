// Os campos de valor da barra de ferramentas (R6k, R6k-4): a letra, o tamanho, a entrelinha e o alinhamento dos blocos
// selecionados. Aqui fica a conta do que cada campo MOSTRA, em funções puras e testadas sem navegador: qual valor vale
// para o bloco (com o "só este" dele: `valorNoBloco`), se o campo existe naquele bloco, o que a letra lista e escreve.
// O menu de cada campo (o alcance, a frase, os valores, o que escolher grava) é de `menu-do-campo.ts`, desde a R6k-4.
// A tela (src/telas/moldura/CamposDaBarra.tsx) só desenha.
//
// **Onde a mudança chega ao PDF.** A mesma propriedade pode existir no modelo e o PDF não a usar naquele bloco (a
// entrelinha do Título, o tamanho da figura): ali o campo fica apagado. A tabela `DESTINOS` diz, bloco por bloco, o
// que cada campo lê e muda; o teste `campos-da-barra-pdf.test.ts` confere com o PDF de verdade (nos três modelos, em
// "Só este", "Iguais" e "Trabalho todo") e falha se um campo aceso não mudar o PDF.
//
//   Bloco                Tamanho            Entrelinha         Alinhamento
//   Parágrafo            o bloco            o bloco            o bloco
//   Título               o bloco            —                  a posição
//   Citação longa        o bloco            o bloco            o bloco
//   Lista                o bloco            o bloco            o bloco
//   Nota de rodapé       o bloco            o bloco            —
//   Lista de referências o bloco            o bloco            o bloco
//   Tabela               o bloco            o bloco            o das células (R6c)
//   Figura               —                  —                  a posição
//
// O "Só este" aparece quando `propriedadesComExcecao` (modelos/excecoes.ts) aceita a propriedade no bloco (a lista de
// referências não tem). Desde a R6k-4, o tamanho do parágrafo e da lista é deles ("Parágrafo › tamanho"), com "Só
// este", "Iguais" e "Trabalho todo"; o trabalho todo escreve no Texto (`mudarOTrabalhoTodo`).

import type { Excecoes } from "../documento/modelo";
import { nomeNaTela } from "../forma/letras";
import { normalizar } from "../perfis/texto";
import { propriedadesComExcecao, valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import type { NomeDeIcone } from "../pecas/funcoes";
import {
  FONTES_DO_TRABALHO,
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

const SEM_EFEITO_NO_CODIGO = { semEfeito: "O código tem letra e espaço próprios, os mesmos em todos os códigos do trabalho." };
const SEM_EFEITO_NO_ALGORITMO = { semEfeito: "O algoritmo tem letra e espaço próprios, os mesmos em todos os algoritmos do trabalho." };
const SEM_EFEITO_DAS_PARTES = { semEfeito: "Esta parte segue o texto do trabalho." };

/** O destino dos campos, por tipo de bloco. A letra é sempre a do trabalho todo (o Texto). */
export const DESTINOS: Record<BlocoAjustavel["tipo"], Tabela> = {
  parágrafo: { tamanho, entrelinha, alinhamento },
  título: { tamanho, entrelinha: { semEfeito: "O título não tem entrelinha própria: segue o espaço entre as linhas do modelo." }, alinhamento: { elemento: "bloco", propriedade: "posição", opcoes: POSICOES_DO_TITULO, rotulo: "Posição" } },
  "citação longa": { tamanho, entrelinha, alinhamento },
  lista: { tamanho, entrelinha, alinhamento },
  nota: { tamanho, entrelinha, alinhamento: { semEfeito: "A nota de rodapé segue o alinhamento do texto." } },
  "lista de referências": { tamanho, entrelinha, alinhamento },
  tabela: { tamanho, entrelinha, alinhamento: "celulas" },
  figura: {
    tamanho: { semEfeito: "A figura não tem texto: o tamanho da legenda vem do modelo." },
    entrelinha: { semEfeito: "A figura não tem entrelinha própria." },
    alinhamento: { elemento: "bloco", propriedade: "posição", opcoes: POSICOES_DA_FIGURA, rotulo: "Posição" },
  },
  // O código (R27d-1) sai sempre um pouco menor que o texto, e cada linha dele é uma linha: nada aqui se escolhe bloco a bloco.
  código: { tamanho: SEM_EFEITO_NO_CODIGO, entrelinha: SEM_EFEITO_NO_CODIGO, alinhamento: SEM_EFEITO_NO_CODIGO },
  algoritmo: { tamanho: SEM_EFEITO_NO_ALGORITMO, entrelinha: SEM_EFEITO_NO_ALGORITMO, alinhamento: SEM_EFEITO_NO_ALGORITMO },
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

/**
 * A letra: a do trabalho todo, escrita no Texto. Num título de letra própria (R27o-3), é a dos títulos daquele nível: escrita no
 * Texto, a escolha não mudaria o título em que o cursor está.
 */
function montarLetra(modelo: ModeloResolvido, base: ModeloResolvido | null, bloco: BlocoAjustavel, norma: string): CampoDoBloco {
  const valor = nomeNaTela(valorEfetivo(modelo, bloco.elemento, "fonte")?.texto ?? "");
  const doTitulo = bloco.tipo === "título" && valor !== nomeNaTela(valorEfetivo(modelo, "texto", "fonte")?.texto ?? "");
  const elemento = doTitulo ? bloco.elemento : "texto";
  const fonteDaNorma = base ? valorEfetivo(base, elemento, "fonte")?.texto : undefined;
  const daNorma = fonteDaNorma === undefined ? undefined : nomeNaTela(fonteDaNorma);
  return {
    id: "letra",
    rotulo: ROTULOS.letra,
    valor,
    valorEscrito: valor,
    apagado: !valor,
    alcance: { todos: doTitulo ? "iguais" : "trabalho", soEste: false },
    elementoDeTodos: elemento,
    elementoDoBloco: bloco.elemento,
    propriedade: "fonte",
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

/**
 * O campo para vários blocos selecionados (R6k-4): os blocos sem o campo ficam de fora; com valores diferentes, o campo
 * mostra "—". Sem nenhum bloco com o campo, fica o do primeiro (apagado).
 */
export function combinarCampos(campos: readonly CampoDoBloco[]): CampoDoBloco {
  const comOCampo = campos.filter((c) => !c.apagado || c.dasCelulas);
  if (comOCampo.length <= 1) return comOCampo[0] ?? campos[0];
  const primeiro = comOCampo[0];
  const iguais = comOCampo.every((c) => mesmoValor(c.id, c.valorEscrito, primeiro.valorEscrito));
  if (iguais) return { ...primeiro, diferenca: comOCampo.every((c) => c.diferenca) ? primeiro.diferenca : null };
  return { ...primeiro, valor: "—", valorEscrito: "", diferenca: null, opcoes: primeiro.opcoes.map((o) => ({ ...o, ativa: false })) };
}

// ---------------------------------------------------------------------------
// Escrever

/** O que escrever quando a pessoa escolhe uma letra na barra: a fonte do trabalho todo (o elemento "texto"; R6k-4) ou, num título
 * de letra própria, a dos títulos daquele nível (R27o-3). O tamanho e a entrelinha escrevem por `src/modelos/alcance.ts`. */
export function escritaDaLetra(escrito: string, elemento = "texto"): { elemento: string; escrita: Escrita } {
  return { elemento, escrita: [["fonte", escrito]] };
}
