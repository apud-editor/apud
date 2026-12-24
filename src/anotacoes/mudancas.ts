// O que muda nas anotações (R15b): contas puras, sem disco. Recebem as páginas e devolvem as páginas; a loja (guardada.ts) vê
// quais mudaram e as grava juntas, tudo ou nada.
//
// Uma anotação só, que aparece em dois lugares: ela mora na página da obra, e a página de um trabalho tem um bloco que aponta
// para ela, com uma cópia. `comBlocos` é o caminho de toda mudança de texto, e é ele que mantém os lugares dizendo o mesmo.

import { obraDaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { Referencia } from "../documento/referencias";
import { autoresDoResumo, resumoDaReferencia } from "../referencias/lista";
import {
  novoCodigo,
  type Anotacoes,
  type AnotacaoQueAparece,
  type BlocoDaAnotacao,
  type BlocoProprio,
  type ConteudoDoBloco,
  type DonoDaPagina,
  type NomeDaObra,
  type ObraDaAnotacao,
  type PaginaDeAnotacoes,
  type TextoDaAnotacao,
} from "./modelo";

/** O que uma mudança precisa saber de fora das páginas. */
export interface AoMudar {
  agora: string;
  /** O código de hoje de uma obra: o mesmo, ou o da que ficou quando ela foi juntada a outra. */
  deHoje?: (obra: string) => string;
  /** A obra tem uma página que não abriu: nada pode ser escrito nela, nem outra página criada no lugar. */
  semAbrir?: (obra: string) => boolean;
  /**
   * Esta anotação saiu da página da obra há pouco (foi recortada, ou saiu de lá por estar vazia): se aparecer de novo num
   * trabalho, volta para a obra com o mesmo código (R15c).
   */
  voltam?: (anotacao: string) => boolean;
  /** Um Ctrl+Z tirou daqui a citação que tinha levado esta anotação para a obra: ela sai de lá também (R15c). */
  desfeita?: (bloco: AnotacaoQueAparece) => boolean;
}

const oMesmo = (c: string) => c;
const naoTem = () => false;

// ---- o que um bloco diz ----------------------------------------------------------------------------------------------

const textoEmOrdem = (t: TextoDaAnotacao): TextoDaAnotacao =>
  t.map(({ texto, marcas, marcaTexto }) => ({ texto, ...(marcas?.length ? { marcas } : {}), ...(marcaTexto ? { marcaTexto } : {}) }));

/** Só o que o bloco diz, sem o código nem a ligação, sempre com os campos na mesma ordem (para comparar). */
export function conteudoDo(b: ConteudoDoBloco): ConteudoDoBloco {
  if (b.tipo === "tarefa") return { tipo: b.tipo, feita: b.feita, texto: textoEmOrdem(b.texto) };
  if (b.tipo !== "citacao") return { tipo: b.tipo, texto: textoEmOrdem(b.texto) };
  return {
    tipo: b.tipo,
    trecho: textoEmOrdem(b.trecho),
    ...(b.localizador ? { localizador: b.localizador } : {}),
    ...(b.comentario ? { comentario: textoEmOrdem(b.comentario) } : {}),
    ...(b.original !== undefined ? { original: b.original } : {}),
    ...(b.referenciaOriginal ? { referenciaOriginal: b.referenciaOriginal } : {}),
  };
}
const dizemOMesmo = (a: ConteudoDoBloco, b: ConteudoDoBloco) => JSON.stringify(conteudoDo(a)) === JSON.stringify(conteudoDo(b));

export const semLetra = (t: TextoDaAnotacao | undefined) => !t?.some((x) => x.texto.trim());
/** A citação não diz nada: nem o trecho, nem o comentário. */
const citacaoVazia = (c: ConteudoDoBloco) => c.tipo === "citacao" && semLetra(c.trecho) && semLetra(c.comentario);

export const proprio = (b: BlocoDaAnotacao | undefined): b is BlocoProprio => !!b && b.tipo !== "divisoria" && b.tipo !== "aparece";

/** O bloco com outro conteúdo, no mesmo lugar e com as mesmas ligações. */
const comConteudo = (b: BlocoProprio, c: ConteudoDoBloco): BlocoProprio => ({
  codigo: b.codigo,
  ...conteudoDo(c),
  ...(b.obra ? { obra: b.obra } : {}),
  ...(b.soltaDe ? { soltaDe: b.soltaDe } : {}),
});

/** A anotação da obra deixou de existir lá: o bloco passa a ser só desta página, com o que a cópia dizia. */
export const soltar = (b: AnotacaoQueAparece, conteudo: ConteudoDoBloco = b.copia): BlocoProprio => ({ codigo: b.codigo, ...conteudoDo(conteudo), obra: b.obra, soltaDe: b.anotacao });

// ---- achar -----------------------------------------------------------------------------------------------------------

/** A página de uma obra. Se houver duas (um arquivo posto à mão), vale a mais antiga. */
export function paginaDaObra(a: Anotacoes, obra: string, deHoje: (obra: string) => string = oMesmo): PaginaDeAnotacoes | undefined {
  const codigo = deHoje(obra);
  let achada: PaginaDeAnotacoes | undefined;
  for (const p of a.values()) {
    if (p.dono.tipo === "obra" && deHoje(p.dono.obra.codigo) === codigo && (!achada || p.criadaEm < achada.criadaEm)) achada = p;
  }
  return achada;
}

/** Onde mora uma anotação: a página e o bloco. */
export function ondeMora(a: Anotacoes, anotacao: string): { pagina: PaginaDeAnotacoes; bloco: BlocoProprio } | undefined {
  for (const pagina of a.values()) {
    if (pagina.dono.tipo === "trabalho") continue;
    const bloco = pagina.blocos.find((b) => b.codigo === anotacao);
    if (proprio(bloco)) return { pagina, bloco };
  }
  return undefined;
}

// ---- criar e mudar ---------------------------------------------------------------------------------------------------

export function nomeDaObra(r: Referencia): NomeDaObra {
  const { ano, titulo } = resumoDaReferencia(r);
  return { autores: r.autores.length ? autoresDoResumo(r.autores) : "", ano, titulo };
}

export function criarPagina(a: Anotacoes, dono: DonoDaPagina, agora: string): { anotacoes: Anotacoes; pagina: PaginaDeAnotacoes } {
  const pagina: PaginaDeAnotacoes = { codigo: novoCodigo("p"), dono, criadaEm: agora, mudadaEm: agora, blocos: [] };
  return { anotacoes: new Map(a).set(pagina.codigo, pagina), pagina };
}

/** O bloco que faz uma anotação de obra aparecer na página de um trabalho. */
export function blocoQueAparece(a: Anotacoes, anotacao: string): AnotacaoQueAparece | undefined {
  const mora = ondeMora(a, anotacao);
  if (mora?.pagina.dono.tipo !== "obra") return undefined;
  return { codigo: novoCodigo("a"), tipo: "aparece", anotacao, obra: mora.pagina.dono.obra, copia: conteudoDo(mora.bloco) };
}

/**
 * A página passa a ter estes blocos, nesta ordem. As outras páginas acompanham:
 *
 * - mudar uma anotação que aparece em mais de um lugar muda nos outros;
 * - uma citação nova, na página de um trabalho, que diz de que obra é entra também na página da obra (criada, se não existir),
 *   assim que o trecho tem texto; se ele for apagado e o bloco sair daqui, a vazia sai da obra também (R15c);
 * - tirar da página do trabalho não mexe na da obra; apagar na da obra deixa a cópia nos trabalhos, só deles;
 * - a anotação de outra página, posta na página de uma obra, vira uma anotação própria daquela obra (R15c);
 * - um bloco que chega aqui com o código de um que está em outra página (um Ctrl+Z traz de volta o que foi recortado e já se
 *   colou lá) ganha outro código: a anotação é a que está lá (R15c).
 */
export function comBlocos(a: Anotacoes, codigo: string, entregues: readonly BlocoDaAnotacao[], { agora, deHoje = oMesmo, semAbrir = naoTem, voltam = naoTem, desfeita = naoTem }: AoMudar): Anotacoes {
  const pagina = a.get(codigo);
  if (!pagina || JSON.stringify(entregues) === JSON.stringify(pagina.blocos)) return a;
  const daqui = new Set(pagina.blocos.map((b) => b.codigo));
  const chegaram = new Set(entregues.filter((b) => !daqui.has(b.codigo)).map((b) => b.codigo));
  const jaEstao = new Set<string>();
  if (chegaram.size) for (const p of a.values()) if (p !== pagina) for (const b of p.blocos) if (chegaram.has(b.codigo)) jaEstao.add(b.codigo);
  const blocos = jaEstao.size ? entregues.map((b) => (jaEstao.has(b.codigo) ? { ...b, codigo: novoCodigo("a") } : b)) : entregues;
  const saida = new Map(a);
  const por = (p: PaginaDeAnotacoes, novos: BlocoDaAnotacao[]) => void saida.set(p.codigo, { ...p, blocos: novos, mudadaEm: agora });
  /** Troca, nas outras páginas, os blocos que `f` devolver diferentes. */
  const nasOutras = (f: (b: BlocoDaAnotacao) => BlocoDaAnotacao) => {
    for (const p of [...saida.values()]) {
      if (p.codigo === codigo) continue;
      const novos = p.blocos.map(f);
      if (novos.some((b, i) => b !== p.blocos[i])) por(p, novos);
    }
  };
  /** Todos os que mostram a anotação passam a dizer isto. */
  const espalhar = (anotacao: string, conteudo: ConteudoDoBloco) =>
    nasOutras((b) => {
      if (b.tipo === "aparece" && b.anotacao === anotacao && !dizemOMesmo(b.copia, conteudo)) return { ...b, copia: conteudoDo(conteudo) };
      return proprio(b) && b.codigo === anotacao && !dizemOMesmo(b, conteudo) ? comConteudo(b, conteudo) : b;
    });

  const antes = new Map(pagina.blocos.map((b) => [b.codigo, b]));
  const daObra = pagina.dono.tipo === "obra" ? pagina.dono.obra : undefined;
  const mudouAqui = (b: AnotacaoQueAparece) => {
    const era = antes.get(b.codigo);
    return era?.tipo === "aparece" && era.anotacao === b.anotacao && !dizemOMesmo(era.copia, b.copia);
  };
  /** Põe a citação no fim da página da obra (criada, se não existir), com este código, e a mostra aqui. */
  const levarParaAObra = (b: { codigo: string; obra: ObraDaAnotacao }, conteudo: ConteudoDoBloco, naObraCom: string): AnotacaoQueAparece => {
    const obra: ObraDaAnotacao = { codigo: deHoje(b.obra.codigo), nome: b.obra.nome };
    let dela = paginaDaObra(saida, obra.codigo, deHoje);
    dela ??= criarPagina(saida, { tipo: "obra", obra }, agora).pagina;
    const naObra: BlocoProprio = { codigo: naObraCom, ...conteudoDo(conteudo) };
    por(dela, porNoFim(dela.blocos, naObra));
    return { codigo: b.codigo, tipo: "aparece", anotacao: naObraCom, obra, copia: conteudoDo(conteudo) };
  };

  /** A pessoa trocou, aqui, a obra de onde a citação veio. */
  const trocouDeObra = (b: AnotacaoQueAparece, onde: PaginaDeAnotacoes) => {
    const era = antes.get(b.codigo);
    if (era?.tipo !== "aparece" || era.anotacao !== b.anotacao || deHoje(era.obra.codigo) === deHoje(b.obra.codigo)) return false;
    return onde.dono.tipo === "obra" && deHoje(onde.dono.obra.codigo) !== deHoje(b.obra.codigo) && !semAbrir(b.obra.codigo);
  };
  /** A anotação sai da página de uma obra e vai para o fim da página da outra, com o mesmo código. */
  const mudarDeObra = ({ pagina: de, bloco }: { pagina: PaginaDeAnotacoes; bloco: BlocoProprio }, para: ObraDaAnotacao) => {
    const obra: ObraDaAnotacao = { codigo: deHoje(para.codigo), nome: para.nome };
    const ficam = de.blocos.filter((b) => b.codigo !== bloco.codigo);
    if (ficam.length) por(de, ficam);
    else saida.delete(de.codigo);
    const dela = paginaDaObra(saida, obra.codigo, deHoje) ?? criarPagina(saida, { tipo: "obra", obra }, agora).pagina;
    por(dela, porNoFim(dela.blocos, bloco));
    nasOutras((b) => (b.tipo === "aparece" && b.anotacao === bloco.codigo ? { ...b, obra } : b));
  };

  const deTrabalho = pagina.dono.tipo === "trabalho";
  // Primeiro o que mudou: a mesma anotação pode estar duas vezes nesta página, e as duas dizem o mesmo.
  if (deTrabalho) for (const b of blocos) if (b.tipo === "aparece" && mudouAqui(b) && ondeMora(saida, b.anotacao)) espalhar(b.anotacao, b.copia);
  const novos = blocos.map((b): BlocoDaAnotacao => {
    if (b.tipo === "divisoria") return b;
    if (!deTrabalho) {
      // Na página de uma obra tudo é dela. Uma citação que veio de outra obra continua dizendo de qual.
      const conteudo = b.tipo === "aparece" ? b.copia : b;
      const deOutra = b.obra && conteudo.tipo === "citacao" && (!daObra || deHoje(b.obra.codigo) !== deHoje(daObra.codigo)) ? b.obra : undefined;
      if (b.tipo !== "aparece" && b.obra === deOutra) return b;
      const { codigo: c } = b;
      return { codigo: c, ...conteudoDo(conteudo), ...(deOutra ? { obra: deOutra } : {}) };
    }

    if (b.tipo === "aparece") {
      let mora = ondeMora(saida, b.anotacao);
      if (mora && trocouDeObra(b, mora.pagina)) {
        mudarDeObra(mora, b.obra);
        mora = ondeMora(saida, b.anotacao)!;
      }
      // Voltou para a obra nesta mesma mudança, dizendo outra coisa: a daqui fica só daqui.
      if (mora && !dizemOMesmo(mora.bloco, b.copia) && !ondeMora(a, b.anotacao)) return soltar(b);
      if (mora) return { ...b, obra: mora.pagina.dono.tipo === "obra" ? mora.pagina.dono.obra : b.obra, copia: conteudoDo(mora.bloco) };
      if (voltam(b.anotacao) && !semAbrir(b.obra.codigo)) {
        if (!citacaoVazia(b.copia)) return levarParaAObra(b, b.copia, b.anotacao);
        return { codigo: b.codigo, ...conteudoDo(b.copia), obra: b.obra };
      }
      // A anotação não está mais lá: o que se escreve aqui fica só aqui, e a página da obra, se voltar, não passa por cima.
      // O mesmo com a que volta para cá (um Ctrl+Z) depois de apagada na obra: se um dia ela voltar lá, liga-se de novo.
      const era = antes.get(b.codigo);
      const jaEstava = era?.tipo === "aparece" && era.anotacao === b.anotacao;
      return mudouAqui(b) || (!jaEstava && !semAbrir(b.obra.codigo)) ? soltar(b) : b;
    }

    // Só as que ainda não moram na obra: novas, as que ganharam a obra agora, e as que esperavam a página dela abrir. Sem
    // trecho ainda, ela espera aqui: quem escolheu a obra e desistiu não deixa uma citação vazia lá.
    if (b.tipo !== "citacao" || !b.obra || b.soltaDe || semLetra(b.trecho) || semAbrir(b.obra.codigo)) return b;
    return levarParaAObra({ codigo: b.codigo, obra: b.obra }, b, novoCodigo("a"));
  });

  // Uma citação vazia que saiu daqui, e que só daqui se via, sai da obra também; e a página, se só tinha ela. O mesmo com a
  // que um Ctrl+Z desfez: a obra volta a ser como era.
  if (deTrabalho) {
    for (const era of pagina.blocos) {
      if (era.tipo !== "aparece" || (!citacaoVazia(era.copia) && !desfeita(era))) continue;
      const mora = ondeMora(saida, era.anotacao);
      const aMostra = (b: BlocoDaAnotacao) => b.tipo === "aparece" && b.anotacao === era.anotacao;
      if (!mora || !dizemOMesmo(mora.bloco, era.copia) || novos.some(aMostra) || [...saida.values()].some((p) => p.codigo !== codigo && p.blocos.some(aMostra))) continue;
      const semEla = mora.pagina.blocos.filter((b) => b.codigo !== era.anotacao);
      if (semEla.length) por(mora.pagina, semEla);
      else saida.delete(mora.pagina.codigo);
    }
  }

  // O que esta página tem e aparece nas outras.
  if (pagina.dono.tipo !== "trabalho") {
    const agoraTem = new Map(novos.map((b) => [b.codigo, b]));
    for (const era of pagina.blocos) {
      const b = agoraTem.get(era.codigo);
      if (!proprio(b)) nasOutras((o) => (o.tipo === "aparece" && o.anotacao === era.codigo ? soltar(o) : o));
      else if (!proprio(era) || !dizemOMesmo(era, b)) espalhar(b.codigo, b);
    }
  }
  por(pagina, novos);
  return comAsQueVoltaram(a, saida);
}

/**
 * Anotações que não estavam em nenhuma obra e agora estão: recortar e colar, um Ctrl+Z, o "Desfazer" de apagar a página. Os
 * trabalhos que dizem o mesmo se ligam a elas de novo. O que diz outra coisa fica com o texto dele, só dele: nenhum dos dois
 * pode sumir. Uma citação que diz ser de outra obra não liga ninguém: nos trabalhos, ela continua dizendo de qual.
 */
export function comAsQueVoltaram(antes: Anotacoes, depois: Anotacoes): Anotacoes {
  const voltaram = new Map<string, { bloco: BlocoProprio; dono: DonoDaPagina }>();
  for (const p of depois.values()) {
    const era = antes.get(p.codigo);
    if (p === era || p.dono.tipo === "trabalho") continue;
    const tinha = new Set(era?.blocos.map((b) => b.codigo));
    for (const b of p.blocos) if (proprio(b) && !tinha.has(b.codigo) && !ondeMora(antes, b.codigo)) voltaram.set(b.codigo, { bloco: b, dono: p.dono });
  }
  if (!voltaram.size) return depois;
  return trocarBlocos(depois, (b, p) => {
    if (p.dono.tipo !== "trabalho" || b.tipo === "divisoria") return b;
    const la = voltaram.get((b.tipo === "aparece" ? b.anotacao : b.soltaDe) ?? "");
    if (!la) return b;
    if (b.tipo === "aparece") return dizemOMesmo(b.copia, la.bloco) ? b : soltar(b);
    if (la.dono.tipo !== "obra" || la.bloco.obra || !dizemOMesmo(b, la.bloco)) return b;
    return { codigo: b.codigo, tipo: "aparece", anotacao: la.bloco.codigo, obra: la.dono.obra, copia: conteudoDo(la.bloco) };
  });
}

/** O bloco entra no fim, antes das linhas vazias em que a pessoa escreve. */
export function porNoFim(blocos: readonly BlocoDaAnotacao[], novo: BlocoDaAnotacao): BlocoDaAnotacao[] {
  let fim = blocos.length;
  for (let b = blocos[fim - 1]; b?.tipo === "texto" && semLetra(b.texto); b = blocos[fim - 1]) fim--;
  return [...blocos.slice(0, fim), novo, ...blocos.slice(fim)];
}

/** A página nasce já com o que se escreveu nela: criar e escrever são uma mudança só (R15c). */
export function comPaginaNova(a: Anotacoes, dono: DonoDaPagina, blocos: readonly BlocoDaAnotacao[], ao: AoMudar): { anotacoes: Anotacoes; pagina: PaginaDeAnotacoes } {
  const { anotacoes, pagina } = criarPagina(a, dono, ao.agora);
  const com = comBlocos(anotacoes, pagina.codigo, blocos, ao);
  return { anotacoes: com, pagina: com.get(pagina.codigo)! };
}

/** "Também em": a anotação passa a aparecer no fim da página deste trabalho, criada se ele ainda não tem (R15c). */
export function comAnotacaoNoTrabalho(a: Anotacoes, anotacao: string, trabalho: { pagina?: string; dono: DonoDaPagina }, ao: AoMudar): Anotacoes {
  const bloco = blocoQueAparece(a, anotacao);
  if (!bloco) return a;
  const pagina = trabalho.pagina && a.get(trabalho.pagina);
  if (!pagina) return comPaginaNova(a, trabalho.dono, [bloco], ao).anotacoes;
  return pagina.blocos.some((b) => b.tipo === "aparece" && b.anotacao === anotacao) ? a : comBlocos(a, pagina.codigo, porNoFim(pagina.blocos, bloco), ao);
}

/** Tira a anotação da página de um trabalho. Na da obra, nada muda. */
export function semAnotacaoNoTrabalho(a: Anotacoes, anotacao: string, pagina: string, ao: AoMudar): Anotacoes {
  const p = a.get(pagina);
  return p ? comBlocos(a, pagina, p.blocos.filter((b) => !(b.tipo === "aparece" && b.anotacao === anotacao)), ao) : a;
}

/** A página da obra manda: as cópias que dizem outra coisa (um arquivo trazido de outro computador) passam a dizer o que ela diz. */
export function comAsCopiasCertas(a: Anotacoes): Anotacoes {
  const moram = new Map<string, BlocoProprio>();
  for (const p of a.values()) if (p.dono.tipo !== "trabalho") for (const b of p.blocos) if (proprio(b)) moram.set(b.codigo, b);
  return trocarBlocos(a, (b) => {
    const la = b.tipo === "aparece" ? moram.get(b.anotacao) : undefined;
    return la && b.tipo === "aparece" && !dizemOMesmo(b.copia, la) ? { ...b, copia: conteudoDo(la) } : b;
  });
}

/** Troca blocos sem que isso conte como uma mudança da pessoa (`mudadaEm` fica). Só as páginas que mudaram são outras. */
function trocarBlocos(a: Anotacoes, f: (b: BlocoDaAnotacao, p: PaginaDeAnotacoes) => BlocoDaAnotacao): Anotacoes {
  let saida: Map<string, PaginaDeAnotacoes> | null = null;
  for (const p of a.values()) {
    const blocos = p.blocos.map((b) => f(b, p));
    if (blocos.some((b, i) => b !== p.blocos[i])) (saida ??= new Map(a)).set(p.codigo, { ...p, blocos });
  }
  return saida ?? a;
}

// ---- quando a obra muda ----------------------------------------------------------------------------------------------

/** Desfaz uma mudança sobre as páginas de agora: o que se escreveu depois dela fica. */
export type Volta = (a: Anotacoes, agora: string) => Anotacoes;

/** As anotações de `sai` vão para o fim de `fica`, depois de uma divisória, com os mesmos códigos; a página `sai` deixa de existir. */
export function juntarPaginas(a: Anotacoes, sai: string, fica: string, agora: string): { anotacoes: Anotacoes; volta: Volta } {
  const daQueSai = a.get(sai);
  const daQueFica = a.get(fica);
  if (!daQueSai || !daQueFica || sai === fica) return { anotacoes: a, volta: (x) => x };
  const divisoria: BlocoDaAnotacao[] = daQueSai.blocos.length && daQueFica.blocos.length ? [{ codigo: novoCodigo("a"), tipo: "divisoria" }] : [];
  const anotacoes = new Map(a);
  anotacoes.delete(sai);
  if (daQueSai.blocos.length) anotacoes.set(fica, { ...daQueFica, blocos: [...daQueFica.blocos, ...divisoria, ...daQueSai.blocos], mudadaEm: agora });
  const dela = new Set(daQueSai.blocos.map((b) => b.codigo));
  return {
    anotacoes,
    volta: (x, quando) => {
      const atual = x.get(fica);
      const saida = new Map(x);
      // A página que ficou não está mais lá: a outra volta como era.
      if (!atual) return saida.set(sai, daQueSai);
      saida.set(sai, { ...daQueSai, blocos: atual.blocos.filter((b) => dela.has(b.codigo)), mudadaEm: quando });
      if (daQueSai.blocos.length) saida.set(fica, { ...atual, blocos: atual.blocos.filter((b) => !dela.has(b.codigo) && b.codigo !== divisoria[0]?.codigo), mudadaEm: quando });
      return saida;
    },
  };
}

/** Troca o código de uma obra em todas as ligações dos blocos (de onde a citação veio, e a obra original dela). */
function trocarAObra(a: Anotacoes, de: string, para: ObraDaAnotacao, so?: ReadonlySet<string>): { anotacoes: Anotacoes; blocos: Set<string> } {
  const blocos = new Set<string>();
  const anotar = (b: BlocoDaAnotacao, onde: string) => {
    const marca = `${onde} ${b.codigo}`;
    if (so && !so.has(marca)) return false;
    blocos.add(marca);
    return true;
  };
  const doConteudo = <T extends ConteudoDoBloco>(c: T, b: BlocoDaAnotacao): T =>
    c.tipo === "citacao" && c.referenciaOriginal === de && anotar(b, "original") ? { ...c, referenciaOriginal: para.codigo } : c;
  const anotacoes = trocarBlocos(a, (b) => {
    if (b.tipo === "divisoria") return b;
    let novo: BlocoDaAnotacao = b;
    if (novo.tipo === "aparece") {
      const copia = doConteudo(novo.copia, b);
      if (copia !== novo.copia) novo = { ...novo, copia };
    } else novo = doConteudo(novo, b);
    if (novo.obra?.codigo === de && anotar(b, "obra")) novo = { ...novo, obra: para };
    return novo;
  });
  return { anotacoes, blocos };
}

/**
 * Duas obras viraram uma na Biblioteca: a página da que saiu vai para o fim da página da que ficou (ou passa a ser a dela, se
 * ela não tinha). Com `semAPagina`, só as ligações mudam: a página da que ficou não abriu, e não dá para escrever nela.
 */
export function comObrasJuntadas(a: Anotacoes, sai: string, fica: ObraDaAnotacao, agora: string, semAPagina = false): { anotacoes: Anotacoes; volta: Volta } {
  const antes = [...a.values()].find((p) => p.dono.tipo === "obra" && p.dono.obra.codigo === sai);
  const daQueSai: ObraDaAnotacao = antes?.dono.tipo === "obra" ? antes.dono.obra : { codigo: sai, nome: nomeGuardado(a, sai) ?? fica.nome };
  const trocadas = trocarAObra(a, sai, fica);
  let anotacoes = trocadas.anotacoes;
  let voltaDaPagina: Volta = (x) => x;
  const pagina = antes && anotacoes.get(antes.codigo);
  if (pagina && !semAPagina) {
    const daOutra = [...anotacoes.values()].filter((p) => p.codigo !== pagina.codigo && p.dono.tipo === "obra" && p.dono.obra.codigo === fica.codigo).sort((x, y) => (x.criadaEm < y.criadaEm ? -1 : 1))[0];
    if (daOutra) ({ anotacoes, volta: voltaDaPagina } = juntarPaginas(anotacoes, pagina.codigo, daOutra.codigo, agora));
    else {
      anotacoes = new Map(anotacoes).set(pagina.codigo, { ...pagina, dono: { tipo: "obra", obra: fica } });
      voltaDaPagina = (x) => {
        const p = x.get(pagina.codigo);
        return p?.dono.tipo === "obra" && p.dono.obra.codigo === fica.codigo ? new Map(x).set(p.codigo, { ...p, dono: { tipo: "obra", obra: daQueSai } }) : x;
      };
    }
  }
  return { anotacoes, volta: (x, quando) => trocarAObra(voltaDaPagina(x, quando), fica.codigo, daQueSai, trocadas.blocos).anotacoes };
}

/**
 * "Ligar a uma obra…" (R15c): a página que não tem obra passa a ser a desta; se a obra já tem uma, as anotações vão para o fim
 * dela. As que apareciam em trabalhos continuam ligadas e passam a dizer a obra nova. Nulo se não dá: a página não existe, é de
 * um trabalho, ou a da obra não abriu.
 */
export function ligarAUmaObra(a: Anotacoes, pagina: string, obra: ObraDaAnotacao, { agora, deHoje = oMesmo, semAbrir = naoTem }: AoMudar): { anotacoes: Anotacoes; volta: Volta; fica: string; juntou: boolean } | null {
  const p = a.get(pagina);
  if (!p || p.dono.tipo === "trabalho" || semAbrir(obra.codigo)) return null;
  const fica: ObraDaAnotacao = { codigo: deHoje(obra.codigo), nome: obra.nome };
  if (p.dono.tipo === "obra" && deHoje(p.dono.obra.codigo) === fica.codigo) return null;
  const daObra = paginaDaObra(a, fica.codigo, deHoje);
  // A obra de antes saiu da Biblioteca: é a mesma conta de duas obras juntadas.
  if (p.dono.tipo === "obra") return { ...comObrasJuntadas(a, p.dono.obra.codigo, fica, agora), fica: daObra?.codigo ?? pagina, juntou: !!daObra };

  const antes = p.dono;
  let anotacoes: Anotacoes;
  let voltaDaPagina: Volta;
  if (daObra) ({ anotacoes, volta: voltaDaPagina } = juntarPaginas(a, pagina, daObra.codigo, agora));
  else {
    anotacoes = new Map(a).set(pagina, { ...p, dono: { tipo: "obra", obra: fica } });
    voltaDaPagina = (x) => {
      const atual = x.get(pagina);
      return atual?.dono.tipo === "obra" && atual.dono.obra.codigo === fica.codigo ? new Map(x).set(pagina, { ...atual, dono: antes }) : x;
    };
  }
  const dela = new Set(p.blocos.map((b) => b.codigo));
  anotacoes = trocarBlocos(anotacoes, (b) => (b.tipo === "aparece" && dela.has(b.anotacao) && b.obra.codigo !== fica.codigo ? { ...b, obra: fica } : b));
  return { anotacoes, volta: voltaDaPagina, fica: daObra?.codigo ?? pagina, juntou: !!daObra };
}

/** O nome que algum bloco guardou de uma obra. */
function nomeGuardado(a: Anotacoes, obra: string): NomeDaObra | undefined {
  for (const p of a.values()) for (const b of p.blocos) if (b.tipo !== "divisoria" && b.obra?.codigo === obra) return b.obra.nome;
  return undefined;
}

/** Todos os códigos de obra que as páginas guardam. */
export function obrasDasAnotacoes(a: Anotacoes): Set<string> {
  const codigos = new Set<string>();
  for (const p of a.values()) {
    if (p.dono.tipo === "obra") codigos.add(p.dono.obra.codigo);
    for (const b of p.blocos) {
      if (b.tipo === "divisoria") continue;
      if (b.obra) codigos.add(b.obra.codigo);
      const c = b.tipo === "aparece" ? b.copia : b;
      if (c.tipo === "citacao" && c.referenciaOriginal) codigos.add(c.referenciaOriginal);
    }
  }
  return codigos;
}

/** Os nomes guardados acompanham as correções da Biblioteca. O de uma obra que não está mais lá fica como estava. */
export function comOsNomesDaBiblioteca(a: Anotacoes, b: Biblioteca): Anotacoes {
  const nomes = new Map<string, NomeDaObra | undefined>();
  const comNome = (o: ObraDaAnotacao): ObraDaAnotacao => {
    if (!nomes.has(o.codigo)) {
      const obra = obraDaBiblioteca(b, o.codigo);
      nomes.set(o.codigo, obra && nomeDaObra(obra.obra));
    }
    const nome = nomes.get(o.codigo);
    return !nome || (nome.autores === o.nome.autores && nome.ano === o.nome.ano && nome.titulo === o.nome.titulo) ? o : { ...o, nome };
  };
  const nosBlocos = trocarBlocos(a, (bloco) => {
    if (bloco.tipo === "divisoria" || !bloco.obra) return bloco;
    const obra = comNome(bloco.obra);
    return obra === bloco.obra ? bloco : { ...bloco, obra };
  });
  return comDonos(nosBlocos, (dono) => {
    if (dono.tipo !== "obra") return dono;
    const obra = comNome(dono.obra);
    return obra === dono.obra ? dono : { tipo: "obra", obra };
  });
}

// ---- quando o trabalho muda ------------------------------------------------------------------------------------------

function comDonos(a: Anotacoes, f: (d: DonoDaPagina) => DonoDaPagina): Anotacoes {
  let saida: Map<string, PaginaDeAnotacoes> | null = null;
  for (const p of a.values()) {
    const dono = f(p.dono);
    if (dono !== p.dono) (saida ??= new Map(a)).set(p.codigo, { ...p, dono });
  }
  return saida ?? a;
}

/** Um trabalho que mudou de arquivo no programa. Sem `criadoEm`, é um que o programa não abre. */
export interface TrabalhoMovido {
  de: string;
  para: string;
  criadoEm?: string | undefined;
}

/**
 * O trabalho mudou de nome ou de pasta no programa: a página dele vai junto. O `criadoEm` confere sempre: numa troca
 * ("Substituir"), o arquivo de antes de um trabalho passa a ser o do outro. De um que o programa não abre só se sabe o arquivo,
 * e naquele momento ele era o único ali.
 */
export const comOTrabalhoMovido = (a: Anotacoes, { de, para, criadoEm }: TrabalhoMovido): Anotacoes =>
  de === para ? a : comDonos(a, (d) => (d.tipo === "trabalho" && d.arquivo === de && (criadoEm === undefined || d.criadoEm === criadoEm) ? { ...d, arquivo: para } : d));

/** A pasta mudou de nome no programa: vai junto a página de tudo o que era dela. */
export const comAPastaRenomeada = (a: Anotacoes, de: string, para: string): Anotacoes =>
  de === para ? a : comDonos(a, (d) => (d.tipo === "trabalho" && d.arquivo.startsWith(`${de}/`) ? { ...d, arquivo: para + d.arquivo.slice(de.length) } : d));

/** O nome guardado acompanha o do trabalho, só quando não há dúvida de que é ele (a mesma data e o mesmo arquivo). */
export function comOsNomesDosTrabalhos(a: Anotacoes, trabalhos: readonly { arquivo: string; criadoEm: string; nome: string }[]): Anotacoes {
  const porArquivo = new Map(trabalhos.map((t) => [t.arquivo, t]));
  return comDonos(a, (d) => {
    const t = d.tipo === "trabalho" ? porArquivo.get(d.arquivo) : undefined;
    return d.tipo === "trabalho" && t && t.criadoEm === d.criadoEm && t.nome !== d.nome ? { ...d, nome: t.nome } : d;
  });
}
