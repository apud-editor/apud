// As peças da capa, da folha de rosto e da página de título da APA na tela
// (etapas 3c-2 e 3h-2), em funções puras: mover uma peça entre as faixas Topo, Meio e Pé, pôr e apagar
// peças, "escrever diferente só aqui", o ⚙ da peça ("todos os iguais" ou "só
// esta") e o desfazer da arrumação. A tela (AberturaEmBlocos.tsx) só desenha.
//
// Arrumar uma folha grava as faixas no bloco dela (FolhaMontada.faixas, .apud 9):
// a primeira mudança copia as faixas do modelo e muda a cópia. Se a folha
// volta a ficar igual à do modelo, o campo sai (e a folha volta a seguir o
// modelo, se ele mudar).
//
// O texto das peças `dado` continua vindo dos dados do trabalho (decisão 20):
// mudar o autor na capa muda na folha de rosto. Só "escrever diferente só aqui"
// guarda um texto na própria peça.

import {
  FAIXAS,
  FOLHAS_EM_FAIXAS,
  ehFolhaMontada,
  type Abertura,
  type CampoDaPeca,
  type DadosDoTrabalho,
  type Excecoes,
  type FaixasDaFolha,
  type FolhaEmFaixas,
  type FolhaMontada,
  type NomeDaFaixa,
  type PecaDaFolha,
} from "../documento/modelo";
import { camposDaFolha, ELEMENTO_DA_FOLHA, elementoDaPeca, faixasDaFolha as faixasDasPecas, faixasDoModelo, valorDaPeca } from "../conversor/pecas";
import { valorEfetivo } from "../modelos/herdar";
import { alternarDestaque, comPersonalizar, ehEsteTamanho, type AplicarA, type Escrita, type LinhaDaJanelinha } from "../editor/janelinha";
import { lacunaDaSoltura, type Faixa as FaixaNaTela } from "../editor/mover";
import { elemento as definicaoDoElemento, PECA_DA_LOGO, PECAS_DA_FOLHA } from "../modelos/elementos";
import { deOndeVemNoBloco, mudarSoEste, propriedadesComExcecao, tirarExcecao } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { normalizar } from "../perfis/texto";

/** Onde uma peça está: a faixa e a posição dentro dela (0 = a primeira). */
export interface LugarDaPeca {
  faixa: NomeDaFaixa;
  indice: number;
}

/** Um lugar entre as peças de uma faixa: `antes` = 0 é antes da primeira, o tamanho da faixa é depois da última. */
export interface LacunaDaPeca {
  faixa: NomeDaFaixa;
  antes: number;
}

export const NOMES_DAS_FAIXAS: Record<NomeDaFaixa, "Topo" | "Meio" | "Pé"> = { topo: "Topo", meio: "Meio", pe: "Pé" };

/** As folhas que a pessoa arruma na tela: a capa, a folha de rosto e a página de título da APA (etapa 3h-2). */
export const ehFolhaEmFaixas = (tipo: string): tipo is FolhaEmFaixas => (FOLHAS_EM_FAIXAS as readonly string[]).includes(tipo);

// ---------------------------------------------------------------------------
// As faixas da folha e o campo `faixas` do bloco

/**
 * Uma cópia das faixas que valem para a folha (as arrumadas ou as do modelo),
 * para mudar sem mexer no original. A página de título precisa dos dados: o
 * tipo do trabalho decide se ela sai no modo estudante ou no profissional.
 */
export function copiaDasFaixas(modelo: ModeloResolvido, folha: FolhaEmFaixas, arrumadas: FaixasDaFolha | undefined, dados?: DadosDoTrabalho): FaixasDaFolha {
  return structuredClone(faixasDasPecas(modelo, folha, arrumadas, dados));
}

/** A peça com as chaves sempre na mesma ordem, para comparar duas faixas. */
function formaDaPeca(p: PecaDaFolha): unknown {
  const ex = p.excecoes ? Object.fromEntries(Object.entries(p.excecoes).sort(([a], [b]) => a.localeCompare(b))) : undefined;
  if (p.tipo === "dado") return ["dado", p.campo, p.texto ?? null, ex ?? null];
  if (p.tipo === "texto") return ["texto", p.texto, ex ?? null];
  return ["logo", p.imagem, ex ?? null];
}

export const faixasIguais = (a: FaixasDaFolha, b: FaixasDaFolha) => JSON.stringify(FAIXAS.map((f) => a[f].map(formaDaPeca))) === JSON.stringify(FAIXAS.map((f) => b[f].map(formaDaPeca)));

/**
 * A folha com as faixas arrumadas. Igual à do modelo, o campo sai: a folha
 * volta a seguir o modelo (e o arquivo fica como se nada tivesse mudado).
 */
export function comFaixas(bloco: FolhaMontada, faixas: FaixasDaFolha | undefined, modelo: ModeloResolvido, dados?: DadosDoTrabalho): FolhaMontada {
  const novo: FolhaMontada = { ...bloco };
  if (!faixas || !ehFolhaEmFaixas(bloco.tipo) || faixasIguais(faixas, faixasDoModelo(modelo, bloco.tipo, dados))) delete novo.faixas;
  else novo.faixas = faixas;
  return novo;
}

/** A folha está arrumada pela pessoa (tem as faixas dela). */
export const folhaArrumada = (bloco: FolhaMontada) => bloco.faixas !== undefined;

// ---------------------------------------------------------------------------
// Mover

const PROXIMA: Record<NomeDaFaixa, NomeDaFaixa | null> = { topo: "meio", meio: "pe", pe: null };
const ANTERIOR: Record<NomeDaFaixa, NomeDaFaixa | null> = { topo: null, meio: "topo", pe: "meio" };

/** Soltar a peça nessa lacuna não muda nada (é a de cima ou a de baixo dela, na mesma faixa). */
export const pecaFicaNoMesmoLugar = (de: LugarDaPeca, para: LacunaDaPeca) => para.faixa === de.faixa && (para.antes === de.indice || para.antes === de.indice + 1);

/** Onde a peça fica depois de solta na lacuna. */
export function lugarDepoisDeMover(de: LugarDaPeca, para: LacunaDaPeca): LugarDaPeca {
  return { faixa: para.faixa, indice: para.faixa === de.faixa && para.antes > de.indice ? para.antes - 1 : para.antes };
}

/** As faixas com a peça `de` levada para a lacuna. Nulo quando nada muda ou o lugar não existe. */
export function moverPeca(faixas: FaixasDaFolha, de: LugarDaPeca, para: LacunaDaPeca): FaixasDaFolha | null {
  const peca = faixas[de.faixa][de.indice];
  if (!peca || para.antes < 0 || para.antes > faixas[para.faixa].length || pecaFicaNoMesmoLugar(de, para)) return null;
  const novas: FaixasDaFolha = { topo: [...faixas.topo], meio: [...faixas.meio], pe: [...faixas.pe] };
  novas[de.faixa].splice(de.indice, 1);
  const destino = lugarDepoisDeMover(de, para);
  novas[destino.faixa].splice(destino.indice, 0, peca);
  return novas;
}

/**
 * Para onde a peça vai ao subir ou descer um lugar (setas na alça, botões do
 * ⚙). Da primeira peça de uma faixa, subir leva ao fim da faixa de cima; da
 * última, descer leva ao começo da de baixo. Nulo no começo do Topo e no fim do Pé.
 */
export function lacunaAoMoverPeca(faixas: FaixasDaFolha, de: LugarDaPeca, sentido: "cima" | "baixo"): LacunaDaPeca | null {
  if (sentido === "cima") {
    if (de.indice > 0) return { faixa: de.faixa, antes: de.indice - 1 };
    const acima = ANTERIOR[de.faixa];
    return acima ? { faixa: acima, antes: faixas[acima].length } : null;
  }
  if (de.indice < faixas[de.faixa].length - 1) return { faixa: de.faixa, antes: de.indice + 2 };
  const abaixo = PROXIMA[de.faixa];
  return abaixo ? { faixa: abaixo, antes: 0 } : null;
}

/** "Mover para o Topo / Meio / Pé": a peça vai para o fim da outra faixa. Nulo se ela já está nessa faixa. */
export function lacunaNaFaixa(faixas: FaixasDaFolha, de: LugarDaPeca, faixa: NomeDaFaixa): LacunaDaPeca | null {
  return faixa === de.faixa ? null : { faixa, antes: faixas[faixa].length };
}

// ---------------------------------------------------------------------------
// Arrastar: a conta de onde a peça cai (a tela mede, aqui se decide)

/** Uma faixa como está na tela: o espaço dela e o de cada peça, na medida do mouse. */
export interface FaixaMedida {
  faixa: NomeDaFaixa;
  topo: number;
  base: number;
  pecas: FaixaNaTela[];
}

/**
 * A lacuna para o mouse na altura `y`: a faixa sob o mouse (ou a mais perto,
 * acima da primeira ou abaixo da última) e, dentro dela, a lacuna mais perto
 * (como no texto: na metade de cima de uma peça, cai antes dela).
 */
export function lacunaDaSolturaNaFolha(medidas: FaixaMedida[], y: number): LacunaDaPeca | null {
  if (!medidas.length) return null;
  let escolhida = medidas[0];
  let distancia = Infinity;
  for (const m of medidas) {
    const d = y < m.topo ? m.topo - y : y > m.base ? y - m.base : 0;
    if (d < distancia) {
      distancia = d;
      escolhida = m;
    }
  }
  return { faixa: escolhida.faixa, antes: lacunaDaSoltura(escolhida.pecas, y) };
}

/** A altura da linha cobalto da lacuna: entre duas peças, logo acima da primeira, logo abaixo da última ou no meio de uma faixa vazia. */
export function alturaDaLinhaNaFolha(medidas: FaixaMedida[], lacuna: LacunaDaPeca): number | null {
  const m = medidas.find((x) => x.faixa === lacuna.faixa);
  if (!m) return null;
  const ps = m.pecas;
  if (!ps.length) return (m.topo + m.base) / 2;
  if (lacuna.antes <= 0) return ps[0].topo - 3;
  if (lacuna.antes >= ps.length) return ps[ps.length - 1].base + 3;
  return (ps[lacuna.antes - 1].base + ps[lacuna.antes].topo) / 2;
}

// ---------------------------------------------------------------------------
// Pôr, apagar e trocar peças

/** Os dados do trabalho que ainda não estão na folha, na ordem da lista "+ Peça". */
export function camposQueFaltam(faixas: FaixasDaFolha, folha: FolhaEmFaixas = "capa"): CampoDaPeca[] {
  const usados = new Set(FAIXAS.flatMap((f) => faixas[f].flatMap((p) => (p.tipo === "dado" ? [p.campo] : []))));
  return camposDaFolha(folha).filter((c) => !usados.has(c));
}

/** O nome de cada dado na lista "+ Peça" (o nome do elemento da peça: Instituição, Autor, Título...). */
export function nomeDoCampo(campo: CampoDaPeca, folha: FolhaEmFaixas = "capa"): string {
  return nomeDaPeca({ tipo: "dado", campo }, folha);
}

/** A peça nova vai para o fim da faixa (ou para o lugar `indice`). Devolve as faixas e o lugar dela. */
export function porPeca(faixas: FaixasDaFolha, faixa: NomeDaFaixa, peca: PecaDaFolha, indice = faixas[faixa].length): { faixas: FaixasDaFolha; lugar: LugarDaPeca } {
  const lista = [...faixas[faixa]];
  const lugar = Math.max(0, Math.min(indice, lista.length));
  lista.splice(lugar, 0, peca);
  return { faixas: { ...faixas, [faixa]: lista }, lugar: { faixa, indice: lugar } };
}

export function apagarPeca(faixas: FaixasDaFolha, lugar: LugarDaPeca): FaixasDaFolha {
  return { ...faixas, [lugar.faixa]: faixas[lugar.faixa].filter((_, i) => i !== lugar.indice) };
}

export function trocarPeca(faixas: FaixasDaFolha, lugar: LugarDaPeca, peca: PecaDaFolha): FaixasDaFolha {
  return { ...faixas, [lugar.faixa]: faixas[lugar.faixa].map((p, i) => (i === lugar.indice ? peca : p)) };
}

/**
 * O texto de uma peça de texto, ou o "escrito diferente só aqui" de um dado.
 * Num dado, texto em branco volta ao dado do trabalho. Numa peça de texto,
 * texto em branco devolve null: a peça sai da folha.
 */
export function escreverNaPeca(p: PecaDaFolha, escrito: string): PecaDaFolha | null {
  const limpo = escrito
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/^\n+|\n+$/g, "");
  if (p.tipo === "texto") return limpo ? { ...p, texto: limpo } : null;
  if (p.tipo === "dado") return limpo ? { ...p, texto: limpo } : voltarAoDado(p);
  return p;
}

/** A peça volta a mostrar o dado do trabalho (sai o "escrito diferente só aqui"). */
export function voltarAoDado(p: PecaDaFolha): PecaDaFolha {
  if (p.tipo !== "dado" || p.texto === undefined) return p;
  const { texto: _texto, ...resto } = p;
  return resto;
}

// ---------------------------------------------------------------------------
// O ⚙ da peça

/** "Título", "Autor", "Texto a mais", "Logo": o nome do elemento da peça. */
export function nomeDaPeca(p: PecaDaFolha, folha: FolhaEmFaixas = "capa"): string {
  return definicaoDoElemento(elementoDaPeca(p, folha)).nome;
}

/** As propriedades da peça que aceitam "só esta" e em que ela tem exceção. */
export function excecoesDaPeca(p: PecaDaFolha, folha: FolhaEmFaixas = "capa"): string[] {
  const ex = p.excecoes;
  if (!ex) return [];
  return propriedadesComExcecao(elementoDaPeca(p, folha)).filter((nome) => Object.keys(ex).some((k) => normalizar(k) === normalizar(nome)));
}

const POSICOES = [
  { rotulo: "Esquerda", escrito: "à esquerda" },
  { rotulo: "Centro", escrito: "centralizada" },
  { rotulo: "Direita", escrito: "à direita" },
  { rotulo: "Do meio para a direita", escrito: "do meio para a direita" },
];
const TAMANHOS = [10, 11, 12, 14, 16, 18];
const LARGURAS_DA_LOGO = [2, 3, 4, 5, 6, 8];
// Os botões do espaço antes da peça; o resto (1,5 linha, 6 pt…) é do "Personalizar…" (4b-5).
const ESPACOS = [
  { rotulo: "Nenhum", escrito: "nenhuma", tamanho: { linhas: 0 } },
  { rotulo: "½ linha", escrito: "meia linha", tamanho: { linhas: 0.5 } },
  { rotulo: "1 linha", escrito: "1 linha", tamanho: { linhas: 1 } },
  { rotulo: "2 linhas", escrito: "2 linhas", tamanho: { linhas: 2 } },
  { rotulo: "3 linhas", escrito: "3 linhas", tamanho: { linhas: 3 } },
];

/**
 * As linhas do ⚙ da peça. Em "esta", mostra o valor que vale para a peça (com
 * a exceção dela); em "todos", o do elemento (todas as peças iguais, nas duas
 * folhas). A posição é o alinhamento da peça na página.
 */
export function linhasDaPeca(modelo: ModeloResolvido, peca: PecaDaFolha, aplicarA: AplicarA, folha: FolhaEmFaixas = "capa"): LinhaDaJanelinha[] {
  const ex = aplicarA === "este" ? peca.excecoes : undefined;
  const v = (propriedade: string) => valorDaPeca(modelo, { ...peca, excecoes: ex } as PecaDaFolha, propriedade, folha);
  const opcao = (propriedade: string) => {
    const x = v(propriedade)?.valor;
    return x?.tipo === "opcao" ? x.valor : undefined;
  };
  const numero = (propriedade: string) => {
    const x = v(propriedade)?.valor;
    return x?.tipo === "medida" || x?.tipo === "quantidade" ? x.numero : undefined;
  };
  const linha = (rotulo: string, propriedade: string, escolhas: Array<{ rotulo: string; escrito: string; ativa: boolean }>): Omit<LinhaDaJanelinha, "deExcecao"> => ({
    rotulo,
    forma: "opcoes",
    propriedades: [propriedade],
    opcoes: escolhas.map((e) => ({ rotulo: e.rotulo, ativa: e.ativa, escrita: [[propriedade, e.escrito]] as Escrita })),
  });
  const chave = (rotulo: string, propriedade: string, ligada: boolean, escrita: Escrita): Omit<LinhaDaJanelinha, "deExcecao"> => ({
    rotulo,
    forma: "chave",
    propriedades: [propriedade],
    opcoes: [{ rotulo, ativa: ligada, escrita }],
  });

  const linhas: Array<Omit<LinhaDaJanelinha, "deExcecao">> = [];
  const posicao = opcao("posição");
  const posicoes = peca.tipo === "logo" ? POSICOES.slice(0, 3) : POSICOES;
  linhas.push(linha("Posição na página", "posição", posicoes.map((p) => ({ ...p, ativa: posicao === p.escrito }))));
  if (peca.tipo === "logo") {
    const largura = numero("largura");
    linhas.push(
      comPersonalizar(
        linha("Largura da logo", "largura", LARGURAS_DA_LOGO.map((n) => ({ rotulo: `${n} cm`, escrito: `${n} cm`, ativa: largura === n }))),
        [{ rotulo: "Largura da logo", propriedade: "largura", valor: v("largura")?.texto ?? "", unidade: "cm" }],
        "3,5 cm, 7 cm",
      ),
    );
  } else {
    const d = v("destaque");
    const dv = d?.valor.tipo === "destaque" ? d.valor : undefined;
    const texto = d?.texto ?? "normal";
    for (const [rotulo, parte, ligada] of [
      ["Negrito", "negrito", !!dv?.negrito],
      ["Itálico", "itálico", !!dv?.italico],
      ["Sublinhado", "sublinhado", !!dv?.sublinhado],
      ["Maiúsculas", "maiúsculas", !!dv?.maiusculas],
    ] as const) {
      linhas.push(chave(rotulo, "destaque", ligada, [["destaque", alternarDestaque(texto, parte, !ligada)]]));
    }
    const tamanho = numero("tamanho");
    linhas.push(
      comPersonalizar(
        linha("Tamanho da letra", "tamanho", TAMANHOS.map((n) => ({ rotulo: String(n), escrito: `${n} pt`, ativa: tamanho === n }))),
        [{ rotulo: "Tamanho da letra", propriedade: "tamanho", valor: v("tamanho")?.texto ?? "", unidade: "pt" }],
        "13 pt, 20 pt",
      ),
    );
  }
  // Um botão só acende se o espaço é exatamente aquele (um espaço em pontos não é "1 linha"); qualquer outro vale pelo "Personalizar…".
  const espacoAntes = v("espaço antes");
  linhas.push(
    comPersonalizar(
      linha("Espaço antes", "espaço antes", ESPACOS.map((e) => ({ rotulo: e.rotulo, escrito: e.escrito, ativa: ehEsteTamanho(espacoAntes?.valor, e.tamanho) }))),
      [{ rotulo: "Espaço antes", propriedade: "espaço antes", valor: espacoAntes?.texto ?? "nenhuma" }],
      "1,5 linha, 6 pt, meia linha",
    ),
  );
  const af = v("afastar")?.valor;
  const afastar = af?.tipo === "simnao" && af.valor;
  linhas.push(chave("Afastar da peça de cima", "afastar", afastar, [["afastar", afastar ? "não" : "sim"]]));

  const comExcecao = excecoesDaPeca(peca, folha).map(normalizar);
  return linhas.map((l) => ({ ...l, deExcecao: l.propriedades.some((p) => comExcecao.includes(normalizar(p))) }));
}

/** O alto do ⚙ da peça: de onde vem a forma dela. */
export function origemDaPeca(modelo: ModeloResolvido, peca: PecaDaFolha, aplicarA: AplicarA, nomeDoModelo: string, folha: FolhaEmFaixas = "capa"): string {
  const propria = excecoesDaPeca(peca, folha);
  if (aplicarA === "este" && propria.length) return `Só nesta peça: ${propria.join(", ")}. O resto vem do modelo.`;
  const el = elementoDaPeca(peca, folha);
  const doTrabalho = propriedadesComExcecao(el)
    .map((nome) => deOndeVemNoBloco(modelo, el, nome, undefined))
    .find((p) => p?.tipo === "elemento" && p.de === "este trabalho");
  if (doTrabalho?.tipo === "elemento") return `A forma vem deste trabalho (${definicaoDoElemento(doTrabalho.elemento).nome}) e do modelo ${nomeDoModelo}.`;
  return folha === "paginaDeTitulo"
    ? `A forma vem do modelo ${nomeDoModelo}. “Todos os iguais” muda esta peça em todo o trabalho.`
    : `A forma vem do modelo ${nomeDoModelo}. “Todos os iguais” muda esta peça nas duas folhas.`;
}

export type ResultadoDaPeca = { ok: true; peca: PecaDaFolha; avisos: string[] } | { ok: false; erro: string };

/** "Só esta": escreve as exceções da peça. Um valor igual ao do elemento não vira exceção. */
export function escreverSoEstaPeca(modelo: ModeloResolvido, peca: PecaDaFolha, escrita: Escrita, folha: FolhaEmFaixas = "capa"): ResultadoDaPeca {
  const el = elementoDaPeca(peca, folha);
  let excecoes: Excecoes | undefined = peca.excecoes;
  const avisos: string[] = [];
  for (const [propriedade, escrito] of escrita) {
    const r = mudarSoEste(modelo, el, excecoes, propriedade, escrito);
    if (!r.ok) return r;
    excecoes = r.resultado;
    if (r.aviso) avisos.push(r.aviso);
  }
  return { ok: true, peca: comExcecoes(peca, excecoes), avisos };
}

/** "Voltar ao do modelo": a peça perde todas as exceções (o texto escrito só aqui fica). */
export function pecaSemExcecoes(peca: PecaDaFolha, folha: FolhaEmFaixas = "capa"): PecaDaFolha {
  let ex = peca.excecoes;
  for (const nome of excecoesDaPeca(peca, folha)) ex = tirarExcecao(ex, nome);
  return comExcecoes(peca, ex);
}

function comExcecoes(peca: PecaDaFolha, excecoes: Excecoes | undefined): PecaDaFolha {
  const nova = { ...peca };
  if (excecoes && Object.keys(excecoes).length) nova.excecoes = excecoes;
  else delete nova.excecoes;
  return nova;
}

// ---------------------------------------------------------------------------
// Desfazer a arrumação das folhas (Ctrl+Z com o foco na folha)

/** O campo `faixas` de cada folha mexida, como estava (undefined: a folha seguia o modelo). */
export type PassoDaArrumacao = Array<{ folha: FolhaEmFaixas; faixas: FaixasDaFolha | undefined }>;

/** As faixas que a folha guarda, ou null se ela não está na abertura. */
function faixasGuardadas(abertura: Abertura, folha: FolhaEmFaixas): FaixasDaFolha | undefined | null {
  const b = abertura.blocos.find((x) => x.tipo === folha);
  return b && ehFolhaMontada(b) ? b.faixas : null;
}

function comFaixasGuardadas(abertura: Abertura, passo: PassoDaArrumacao): Abertura {
  return {
    ...abertura,
    blocos: abertura.blocos.map((b) => {
      const p = passo.find((x) => x.folha === b.tipo);
      if (!p || !ehFolhaMontada(b)) return b;
      const novo: FolhaMontada = { ...b };
      if (p.faixas) novo.faixas = structuredClone(p.faixas);
      else delete novo.faixas;
      return novo;
    }),
  };
}

/**
 * O histórico da arrumação: só as faixas da capa, da folha de rosto e da página de título, para o
 * Ctrl+Z não desfazer o que a pessoa escreveu nos outros blocos. O desfazer do
 * texto continua separado (cada campo tem o seu).
 */
export class HistoricoDaArrumacao {
  private feitos: PassoDaArrumacao[] = [];
  private desfeitos: PassoDaArrumacao[] = [];
  constructor(private readonly limite = 100) {}

  /** Guarda como as folhas estavam antes de uma mudança. */
  guardar(antes: Abertura, folhas: FolhaEmFaixas[]): void {
    const passo = folhas.flatMap((folha) => {
      const f = faixasGuardadas(antes, folha);
      return f === null ? [] : [{ folha, faixas: f && structuredClone(f) }];
    });
    if (!passo.length) return;
    this.feitos.push(passo);
    if (this.feitos.length > this.limite) this.feitos.shift();
    this.desfeitos = [];
  }

  get podeDesfazer() {
    return this.feitos.length > 0;
  }
  get podeRefazer() {
    return this.desfeitos.length > 0;
  }

  /** A abertura com a última mudança desfeita, ou null se não há o que desfazer. */
  desfazer(atual: Abertura): Abertura | null {
    return this.andar(atual, this.feitos, this.desfeitos);
  }

  refazer(atual: Abertura): Abertura | null {
    return this.andar(atual, this.desfeitos, this.feitos);
  }

  private andar(atual: Abertura, de: PassoDaArrumacao[], para: PassoDaArrumacao[]): Abertura | null {
    const passo = de.pop();
    if (!passo) return null;
    para.push(passo.flatMap(({ folha }) => {
      const f = faixasGuardadas(atual, folha);
      return f === null ? [] : [{ folha, faixas: f && structuredClone(f) }];
    }));
    return comFaixasGuardadas(atual, passo);
  }
}


// ---------------------------------------------------------------------------
// A logo (parte 3c-2b): uma imagem só por trabalho, usada em todas as folhas

/** As faixas da folha têm uma logo. */
export const temLogo = (faixas: FaixasDaFolha) => FAIXAS.some((f) => faixas[f].some((p) => p.tipo === "logo"));

/**
 * A imagem da logo do trabalho: a da primeira logo da capa, da folha de rosto
 * ou da página de título. Undefined quando nenhuma tem logo.
 */
export function logoDoTrabalho(abertura: Abertura): string | undefined {
  for (const b of abertura.blocos) {
    if (!ehFolhaMontada(b) || !b.faixas) continue;
    for (const f of FAIXAS) {
      const logo = b.faixas[f].find((p) => p.tipo === "logo");
      if (logo?.tipo === "logo") return logo.imagem;
    }
  }
  return undefined;
}

/** As folhas que usam a logo (para o desfazer guardar as duas ao trocar a imagem). */
export function folhasComLogo(abertura: Abertura): FolhaEmFaixas[] {
  return abertura.blocos.flatMap((b) => (ehFolhaMontada(b) && ehFolhaEmFaixas(b.tipo) && b.faixas && temLogo(b.faixas) ? [b.tipo] : []));
}

/**
 * "Trocar a imagem": a imagem nova vale para toda logo de todas as folhas (a
 * forma de cada uma fica). A imagem antiga deixa de ser usada e sai do arquivo
 * ao salvar; até fechar o trabalho, o desfazer a traz de volta.
 */
export function trocarImagemDaLogo(abertura: Abertura, imagem: string): Abertura {
  return {
    ...abertura,
    blocos: abertura.blocos.map((b) => {
      if (!ehFolhaMontada(b) || !b.faixas || !temLogo(b.faixas)) return b;
      const faixas = Object.fromEntries(FAIXAS.map((f) => [f, b.faixas![f].map((p) => (p.tipo === "logo" ? { ...p, imagem } : p))])) as FaixasDaFolha;
      return { ...b, faixas };
    }),
  };
}

// ---------------------------------------------------------------------------
// A capa do modelo (4b-6c): as faixas arrumadas no Editor de modelo viram as
// peças do topo, do meio e do pé do próprio modelo

const NOME_DO_CAMPO = new Map(Object.entries(PECAS_DA_FOLHA).map(([nome, campo]) => [campo as string, nome]));

/**
 * O que o Editor de modelo escreve quando a pessoa arruma a capa (ou a folha
 * de rosto, ou a de aprovação) do documento de exemplo: as listas "peças do
 * topo", "peças do meio" e "peças do pé" da folha, com os nomes como o modelo
 * os escreve ("instituição, curso, autor"). Um texto escrito só numa folha não
 * cabe num modelo (é do trabalho). A logo que o modelo pede, mas ainda não tem
 * (a peça não aparece), continua onde estava.
 */
export function escritaDasFaixasNoModelo(faixas: FaixasDaFolha, modelo: ModeloResolvido, folha: Exclude<FolhaEmFaixas, "paginaDeTitulo">): { ok: true; escrita: Escrita } | { ok: false; erro: string } {
  const escrita: Escrita = [];
  const semLogo = !modelo.dadosDaInstituicao?.logo;
  const temLogo = FAIXAS.some((f) => faixas[f].some((p) => p.tipo === "logo"));
  for (const f of FAIXAS) {
    const nomes: string[] = [];
    for (const p of faixas[f]) {
      if (p.tipo === "texto") return { ok: false, erro: "Um texto escrito só numa folha é do trabalho, e não do modelo." };
      if (p.tipo === "logo") nomes.push(PECA_DA_LOGO);
      else {
        const nome = NOME_DO_CAMPO.get(p.campo);
        if (!nome) return { ok: false, erro: `A peça “${p.campo}” não pode ir para o modelo.` };
        nomes.push(nome);
      }
    }
    const propriedade = `peças do ${f === "pe" ? "pé" : f}`;
    if (semLogo && !temLogo) {
      const antes = valorEfetivo(modelo, ELEMENTO_DA_FOLHA[folha], propriedade)?.valor;
      if (antes?.tipo === "lista" && antes.itens[0] === PECA_DA_LOGO) nomes.unshift(PECA_DA_LOGO);
    }
    escrita.push([propriedade, nomes.length ? nomes.join(", ") : "nenhuma"]);
  }
  return { ok: true, escrita };
}
