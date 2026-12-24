// Somar o que vem de fora às anotações daqui (R15f): o "Exportar tudo…" de outro computador e as páginas de um arquivo de
// Markdown. Contas puras, sem disco; quem as aplica, tudo ou nada, é importar.ts.
//
// As regras:
//
// - **Só soma, nunca troca.** A página que não existe aqui entra como era. Na que existe, entram no fim, depois de uma
//   divisória, os blocos que ela não tem e os que lá diziam outra coisa. O que já se disse aqui fica como está.
// - **O que já veio se reconhece pelo que diz.** O código do bloco ajuda, mas não basta: o que lá era diferente entra com outro
//   código. Por isso importar de novo o mesmo arquivo não acrescenta nada.
// - **Os códigos das obras são de cada computador.** A mesma obra se acha pelo código (a pasta copiada) ou por "é a mesma
//   obra?" (biblioteca/mesma-obra.ts); a que falta entra na Biblioteca. O código daqui vai para todo lugar em que o de lá está.
// - **Uma anotação que aparece em dois lugares continua uma só:** a página do trabalho aponta para a da obra, no código daqui.
// - **"Desfazer" compara o antes e o depois** da importação com o que há na hora: sai o que entrou e continua igual, e volta o
//   que ela mudou. O que a pessoa escreveu depois, inclusive em cima do que chegou, fica.

import { destinoDoCodigo, obraDaBiblioteca, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { jaNaBiblioteca } from "../biblioteca/mesma-obra";
import { chaveComLetra } from "../referencias/chave";
import type { TodasAsAnotacoes } from "./arquivo-de-tudo";
import { paginaDoTrabalho, trabalhoDaPagina, type TrabalhoNaLista } from "./contas";
import { apagarEtiqueta, etiquetaComONome } from "./etiquetas";
import type { OQueHa } from "./guardada";
import { novoCodigo, type Anotacoes, type BlocoDaAnotacao, type BlocoProprio, type ConteudoDoBloco, type DonoDaPagina, type Etiquetas, type ObraDaAnotacao, type PaginaDeAnotacoes, type TextoDaAnotacao } from "./modelo";
import { comAsQueVoltaram, conteudoDo, nomeDaObra, ondeMora, paginaDaObra, proprio, semLetra, soltar, type AoMudar } from "./mudancas";

// ---- o que um bloco diz ----------------------------------------------------------------------------------------------

/** O texto sem as emendas entre trechos de marcas iguais: o mesmo texto, partido de outro jeito, é o mesmo. */
export function textoSemEmendas(t: TextoDaAnotacao): TextoDaAnotacao {
  const saida: TextoDaAnotacao = [];
  for (const { texto, marcas, marcaTexto } of t) {
    if (!texto) continue;
    const novo = { texto, ...(marcas?.length ? { marcas: [...marcas].sort() } : {}), ...(marcaTexto ? { marcaTexto } : {}) };
    const antes = saida[saida.length - 1];
    if (antes && JSON.stringify({ ...antes, texto: "" }) === JSON.stringify({ ...novo, texto: "" })) antes.texto += texto;
    else saida.push(novo);
  }
  return saida;
}

const conteudoSemEmendas = (c: ConteudoDoBloco): ConteudoDoBloco => {
  if (c.tipo !== "citacao") return conteudoDo({ ...c, texto: textoSemEmendas(c.texto) });
  const { comentario, ...resto } = c;
  return conteudoDo({ ...resto, trecho: textoSemEmendas(c.trecho), ...(comentario && !semLetra(comentario) ? { comentario: textoSemEmendas(comentario) } : {}) });
};

/** O que o bloco diz e de que obra, para comparar: o que aparece de uma obra e o que é só da página dizem o mesmo. */
export function chaveDoBloco(b: BlocoDaAnotacao): string {
  if (b.tipo === "divisoria") return "—";
  return JSON.stringify([conteudoSemEmendas(b.tipo === "aparece" ? b.copia : b), b.obra?.codigo ?? ""]);
}

/** Nada a trazer: uma linha em branco, ou uma citação sem trecho, sem comentário e sem nenhum dado. */
export function blocoVazio(b: BlocoDaAnotacao): boolean {
  if (b.tipo === "divisoria") return false;
  const c = b.tipo === "aparece" ? b.copia : b;
  if (c.tipo !== "citacao") return semLetra(c.texto);
  return semLetra(c.trecho) && semLetra(c.comentario) && !c.localizador && !c.original?.trim() && !c.referenciaOriginal;
}

/** Um bloco com algo escrito, que não é a divisória. */
export const comAlgo = (b: BlocoDaAnotacao) => b.tipo !== "divisoria" && !blocoVazio(b);

// ---- as obras --------------------------------------------------------------------------------------------------------

/** As obras do arquivo na Biblioteca daqui. `daqui`: o código de cada uma aqui, pelo de lá. */
export function somarObras(b: Biblioteca, obras: readonly ObraDaBiblioteca[]): { biblioteca: Biblioteca; daqui: Map<string, string> } {
  const daqui = new Map<string, string>();
  const novas: ObraDaBiblioteca[] = [];
  const chaves = new Set(b.obras.flatMap((o) => o.obra.chave ?? []));
  for (const o of obras) {
    const destino = destinoDoCodigo(b, o.codigo);
    const mesma = destino.tipo === "obra" ? destino.obra : jaNaBiblioteca(b, o.obra);
    if (mesma) {
      daqui.set(o.codigo, mesma.codigo);
      continue;
    }
    daqui.set(o.codigo, o.codigo);
    const { chave } = o.obra;
    const obra = chave && chaves.has(chave) ? { ...o.obra, chave: chaveComLetra(chave, chaves) } : o.obra;
    if (obra.chave) chaves.add(obra.chave);
    novas.push(obra === o.obra ? o : { ...o, obra });
  }
  return { biblioteca: novas.length ? comObrasDeVolta(b, novas) : b, daqui };
}

/** As obras entram com o código delas, que deixa de ser o de uma apagada ou juntada (como "Pôr na biblioteca", trava.ts). */
function comObrasDeVolta(b: Biblioteca, novas: readonly ObraDaBiblioteca[]): Biblioteca {
  const entram = new Set(novas.map((o) => o.codigo));
  const { juntadas, apagadas, origensApagadas, ...resto } = b;
  const sem = <T,>(r: Record<string, T> | undefined) => Object.fromEntries(Object.entries(r ?? {}).filter(([c]) => !entram.has(c)));
  const [j, a, o] = [sem(juntadas), (apagadas ?? []).filter((c) => !entram.has(c)), sem(origensApagadas)];
  return { ...resto, obras: [...b.obras, ...novas], ...(Object.keys(j).length ? { juntadas: j } : {}), ...(a.length ? { apagadas: a } : {}), ...(Object.keys(o).length ? { origensApagadas: o } : {}) };
}

// ---- as páginas ------------------------------------------------------------------------------------------------------

/** O que entrou, para o aviso dizer. */
export interface OQueEntrou {
  paginas: number;
  /** Só as que entraram em páginas que já existiam. */
  anotacoes: number;
  obras: number;
  etiquetas: number;
  /** As páginas que ficaram de fora, porque a daqui não abriu. */
  deFora: string[];
}

/** Os códigos que já têm dono, aqui e no que vai entrando. */
class Codigos {
  private readonly ocupados: Set<string>;
  constructor(ocupados: ReadonlySet<string>) {
    this.ocupados = new Set(ocupados);
  }
  /** O mesmo código, se está livre; senão, um novo. */
  um(letra: "p" | "a", codigo?: string): string {
    const c = codigo && !this.ocupados.has(codigo) ? codigo : novoCodigo(letra);
    this.ocupados.add(c);
    return c;
  }
}

/** Os blocos de uma página daqui que ainda não foram achados no que chega. */
class Presentes {
  private readonly livres = new Map<string, BlocoDaAnotacao[]>();
  constructor(blocos: readonly BlocoDaAnotacao[]) {
    for (const b of blocos) if (comAlgo(b)) this.por(b);
  }
  private por(b: BlocoDaAnotacao) {
    const chave = chaveDoBloco(b);
    this.livres.set(chave, [...(this.livres.get(chave) ?? []), b]);
  }
  /** Um bloco que diz isto (o de mesmo código primeiro), que deixa de estar livre: dois iguais lá são dois aqui. */
  tirar(chave: string, serve: (b: BlocoDaAnotacao) => boolean): BlocoDaAnotacao | undefined {
    const lista = this.livres.get(chave) ?? [];
    const i = lista.findIndex(serve);
    return i < 0 ? undefined : lista.splice(i, 1)[0];
  }
}

/** Os blocos entram no fim, antes das linhas vazias em que a pessoa escreve, depois de uma divisória. */
export function entrarNoFim(blocos: readonly BlocoDaAnotacao[], novos: readonly BlocoDaAnotacao[], divisoria: () => string): BlocoDaAnotacao[] {
  if (!novos.length) return [...blocos];
  let fim = blocos.length;
  while (fim && blocos[fim - 1].tipo === "texto" && blocoVazio(blocos[fim - 1])) fim--;
  const separa: BlocoDaAnotacao[] = fim && blocos[fim - 1].tipo !== "divisoria" ? [{ codigo: divisoria(), tipo: "divisoria" }] : [];
  return [...blocos.slice(0, fim), ...separa, ...novos, ...blocos.slice(fim)];
}

/**
 * Soma as páginas e as etiquetas do arquivo às daqui. `b` é a Biblioteca já com as obras dele, e `daqui`, o código de cada uma
 * (`somarObras`). `trabalhos`: os da pasta, para achar a página de um que está aqui.
 */
export function somarTudo(ha: OQueHa, tudo: TodasAsAnotacoes, b: Biblioteca, daqui: ReadonlyMap<string, string>, trabalhos: readonly TrabalhoNaLista[], ao: Required<AoMudar>): { anotacoes: Anotacoes; etiquetas: Etiquetas; deFora: string[] } {
  const codigos = new Codigos(ha.ocupados);
  const saida = new Map(ha.anotacoes);
  const deFora: string[] = [];

  const codigoDaqui = (obra: string): string => {
    const codigo = daqui.get(obra) ?? obra;
    const destino = destinoDoCodigo(b, codigo);
    return destino.tipo === "obra" ? destino.obra.codigo : codigo;
  };
  const obraDaqui = (o: ObraDaAnotacao): ObraDaAnotacao => {
    const codigo = codigoDaqui(o.codigo);
    const nela = obraDaBiblioteca(b, codigo);
    return { codigo, nome: nela ? nomeDaObra(nela.obra) : o.nome };
  };
  const conteudoDaqui = <T extends ConteudoDoBloco>(c: T): T => (c.tipo === "citacao" && c.referenciaOriginal ? { ...c, referenciaOriginal: codigoDaqui(c.referenciaOriginal) } : c);

  /** As anotações de lá que moram numa obra, no bloco daqui em que cada uma ficou. */
  const ficouEm = new Map<string, BlocoProprio>();
  const presentes = new Map<string, Presentes>();
  const presentesEm = (p: PaginaDeAnotacoes) => presentes.get(p.codigo) ?? presentes.set(p.codigo, new Presentes(p.blocos)).get(p.codigo)!;

  /** Põe os blocos na página daqui. `novo` devolve o bloco como fica aqui; o que ele já tem não entra. */
  const somarNaPagina = (pagina: PaginaDeAnotacoes, blocos: readonly BlocoDaAnotacao[], tem: (b: BlocoDaAnotacao, chave: string) => BlocoDaAnotacao | undefined) => {
    const entram: BlocoDaAnotacao[] = [];
    let separa = false;
    for (const b of blocos) {
      if (b.tipo === "divisoria") separa = entram.length > 0;
      if (!comAlgo(b)) continue;
      const igual = tem(b, chaveDoBloco(b));
      if (igual) {
        if (proprio(igual)) ficouEm.set(b.codigo, igual);
        continue;
      }
      if (separa) entram.push({ codigo: codigos.um("a"), tipo: "divisoria" });
      separa = false;
      const novo = { ...b, codigo: codigos.um("a", b.codigo) };
      entram.push(novo);
      if (proprio(novo)) ficouEm.set(b.codigo, novo);
    }
    if (entram.length) saida.set(pagina.codigo, { ...pagina, blocos: entrarNoFim(pagina.blocos, entram, () => codigos.um("a")), mudadaEm: ao.agora });
  };
  /** Dois passos: primeiro os de mesmo código, para um igual sem código igual não tomar o lugar deles. */
  const somarNaQueExiste = (pagina: PaginaDeAnotacoes, blocos: readonly BlocoDaAnotacao[]) => {
    const dela = presentesEm(pagina);
    const achados = new Map<string, BlocoDaAnotacao>();
    for (const b of blocos) {
      const igual = comAlgo(b) && dela.tirar(chaveDoBloco(b), (x) => x.codigo === b.codigo);
      if (igual) achados.set(b.codigo, igual);
    }
    somarNaPagina(pagina, blocos, (b, chave) => achados.get(b.codigo) ?? dela.tirar(chave, () => true));
  };
  /** A página entra inteira, com as linhas em branco e as divisórias dela. */
  const porInteira = (p: PaginaDeAnotacoes, dono: DonoDaPagina, blocos: readonly BlocoDaAnotacao[]) => {
    const codigo = codigos.um("p", p.codigo);
    const novos = blocos.map((b): BlocoDaAnotacao => {
      const novo = { ...b, codigo: codigos.um("a", b.codigo) };
      if (proprio(novo) && !ficouEm.has(b.codigo)) ficouEm.set(b.codigo, novo);
      return novo;
    });
    saida.set(codigo, { codigo, dono, criadaEm: p.criadaEm, mudadaEm: p.mudadaEm, blocos: novos });
    presentes.set(codigo, new Presentes([]));
  };

  // Primeiro as páginas das obras e as que ainda não têm uma: as dos trabalhos apontam para elas.
  for (const p of tudo.paginas) {
    const { dono } = p;
    if (dono.tipo === "trabalho") continue;
    const donoDaqui: DonoDaPagina = dono.tipo === "obra" ? { tipo: "obra", obra: obraDaqui(dono.obra) } : dono;
    if (ha.semAbrir.has(p.codigo) || (donoDaqui.tipo === "obra" && ao.semAbrir(donoDaqui.obra.codigo))) {
      deFora.push(donoDaqui.tipo === "obra" ? donoDaqui.obra.nome.titulo : dono.tipo === "ninguem" ? dono.titulo : "");
      continue;
    }
    const blocos = p.blocos.map((bloco): BlocoDaAnotacao => {
      if (bloco.tipo === "divisoria") return bloco;
      // Numa página destas, tudo é dela: só uma citação de outra obra diz de qual (como em `comBlocos`).
      const { codigo } = bloco;
      const conteudo = conteudoDaqui(bloco.tipo === "aparece" ? bloco.copia : conteudoDo(bloco));
      const obra = bloco.obra && obraDaqui(bloco.obra);
      const deOutra = obra && conteudo.tipo === "citacao" && !(donoDaqui.tipo === "obra" && donoDaqui.obra.codigo === obra.codigo) ? { obra } : {};
      return { codigo, ...conteudo, ...deOutra, ...(bloco.tipo !== "aparece" && bloco.soltaDe ? { soltaDe: bloco.soltaDe } : {}) };
    });
    const existe = donoDaqui.tipo === "obra" ? daObraAqui(saida, p.codigo, donoDaqui.obra.codigo, ao) : semObraAqui(ha.anotacoes, saida, { ...p, blocos });
    if (existe) somarNaQueExiste(existe, blocos);
    else porInteira(p, donoDaqui, blocos);
  }
  // Uma anotação que tinha sido apagada aqui voltou: os trabalhos que a mostravam se ligam a ela de novo, se dizem o mesmo.
  const comAsDasObras = new Map(comAsQueVoltaram(ha.anotacoes, saida));
  for (const [codigo, p] of comAsDasObras) saida.set(codigo, p);

  for (const p of tudo.paginas) {
    const { dono } = p;
    if (dono.tipo !== "trabalho") continue;
    if (ha.semAbrir.has(p.codigo)) {
      deFora.push(dono.nome);
      continue;
    }
    const blocos = p.blocos.map((bloco): BlocoDaAnotacao => {
      if (bloco.tipo === "divisoria") return bloco;
      if (bloco.tipo !== "aparece") return { ...conteudoDaqui(bloco), ...(bloco.obra ? { obra: obraDaqui(bloco.obra) } : {}), ...(bloco.soltaDe ? { soltaDe: ficouEm.get(bloco.soltaDe)?.codigo ?? bloco.soltaDe } : {}) };
      const novo = { ...bloco, obra: obraDaqui(bloco.obra), copia: conteudoDaqui(bloco.copia) };
      const alvo = ficouEm.get(bloco.anotacao)?.codigo ?? bloco.anotacao;
      const mora = ondeMora(saida, alvo);
      if (!mora) return novo;
      // Uma anotação daqui com esse código e outro texto não é ela: o que chegou fica com o que dizia, só desta página.
      const oMesmo = JSON.stringify(conteudoSemEmendas(mora.bloco)) === JSON.stringify(conteudoSemEmendas(novo.copia));
      if (!oMesmo || mora.pagina.dono.tipo !== "obra") return soltar(novo);
      return { ...novo, anotacao: alvo, obra: mora.pagina.dono.obra, copia: conteudoDo(mora.bloco) };
    });
    const aqui = trabalhoDaPagina(dono, trabalhos);
    const existe = doTrabalhoAqui(saida, p, dono, aqui, trabalhos);
    if (existe) somarNaQueExiste(existe, blocos);
    else porInteira(p, aqui?.trabalho ? { ...dono, arquivo: aqui.arquivo, nome: aqui.trabalho.nome } : dono, blocos);
  }

  return { anotacoes: mudouAlgo(ha.anotacoes, saida) ? saida : ha.anotacoes, etiquetas: somarEtiquetas(ha.etiquetas, tudo.etiquetas, codigoDaqui), deFora };
}

const mudouAlgo = (antes: Anotacoes, depois: Anotacoes) => antes.size !== depois.size || [...depois].some(([c, p]) => antes.get(c) !== p);

/** A página da obra aqui: a de mesmo código (a pasta copiada), ou a da obra. */
function daObraAqui(a: Anotacoes, codigo: string, obra: string, ao: Required<AoMudar>): PaginaDeAnotacoes | undefined {
  const mesma = a.get(codigo);
  return mesma?.dono.tipo === "obra" && ao.deHoje(mesma.dono.obra.codigo) === obra ? mesma : paginaDaObra(a, obra, ao.deHoje);
}

/** A página sem obra que chega: a de mesmo código (que aqui pode já ter uma obra), a de mesmo título e texto, ou a que já tem tudo dela. */
function semObraAqui(antes: Anotacoes, a: Anotacoes, p: PaginaDeAnotacoes): PaginaDeAnotacoes | undefined {
  const mesma = a.get(p.codigo);
  if (mesma && mesma.dono.tipo !== "trabalho") return mesma;
  const titulo = p.dono.tipo === "ninguem" ? p.dono.titulo : "";
  const dela = p.blocos.filter(comAlgo);
  // Só entre as que já estavam: duas páginas de lá com o mesmo título continuam duas.
  return [...a.values()].find((x) => {
    if (x.dono.tipo === "trabalho" || !antes.has(x.codigo)) return false;
    const la = new Presentes(x.blocos);
    if (x.dono.tipo === "ninguem" && x.dono.titulo === titulo) return dela.every((b) => la.tirar(chaveDoBloco(b), () => true));
    return dela.length > 0 && dela.every((b) => la.tirar(chaveDoBloco(b), (y) => y.codigo === b.codigo));
  });
}

function doTrabalhoAqui(a: Anotacoes, p: PaginaDeAnotacoes, dono: DonoDaPagina & { tipo: "trabalho" }, aqui: TrabalhoNaLista | undefined, trabalhos: readonly TrabalhoNaLista[]): PaginaDeAnotacoes | undefined {
  const daPasta = aqui && paginaDoTrabalho(a, aqui.arquivo, trabalhos);
  if (daPasta) return daPasta;
  const igual = (x: PaginaDeAnotacoes) => x.dono.tipo === "trabalho" && x.dono.criadoEm === dono.criadoEm;
  const mesma = a.get(p.codigo);
  if (mesma && igual(mesma)) return mesma;
  return [...a.values()].find((x) => igual(x) && x.dono.tipo === "trabalho" && x.dono.arquivo === dono.arquivo);
}

// ---- as etiquetas ----------------------------------------------------------------------------------------------------

function somarEtiquetas(aqui: Etiquetas, la: Etiquetas, codigoDaqui: (obra: string) => string): Etiquetas {
  const lista = [...aqui.lista];
  const codigos = new Set(lista.map((e) => e.codigo));
  const daqui = new Map<string, string>();
  for (const e of la.lista) {
    let igual = etiquetaComONome({ lista, obras: {} }, e.nome);
    if (!igual) {
      igual = { codigo: codigos.has(e.codigo) ? novoCodigo("e") : e.codigo, nome: e.nome };
      lista.push(igual);
      codigos.add(igual.codigo);
    }
    daqui.set(e.codigo, igual.codigo);
  }
  const obras = { ...aqui.obras };
  let mudou = lista.length !== aqui.lista.length;
  for (const [obra, dela] of Object.entries(la.obras)) {
    const codigo = codigoDaqui(obra);
    const antes = obras[codigo] ?? [];
    const depois = [...new Set([...antes, ...dela.map((c) => daqui.get(c)!)])];
    if (depois.length === antes.length) continue;
    obras[codigo] = depois;
    mudou = true;
  }
  return mudou ? { lista, obras } : aqui;
}

// ---- o que entrou, e o "Desfazer" ------------------------------------------------------------------------------------

const codigosDosBlocos = (a: Anotacoes) => new Set([...a.values()].flatMap((p) => p.blocos.map((b) => b.codigo)));

export function oQueEntrou(antes: { anotacoes: Anotacoes; etiquetas: Etiquetas; biblioteca: Biblioteca }, depois: typeof antes): Omit<OQueEntrou, "deFora"> {
  const havia = codigosDosBlocos(antes.anotacoes);
  let paginas = 0;
  let anotacoes = 0;
  if (antes.anotacoes !== depois.anotacoes)
    for (const p of depois.anotacoes.values()) {
      if (!antes.anotacoes.has(p.codigo)) paginas++;
      // A que entrou na obra e aparece num trabalho é uma só.
      else for (const b of p.blocos) if (!havia.has(b.codigo) && comAlgo(b) && (b.tipo !== "aparece" || havia.has(b.anotacao))) anotacoes++;
    }
  // As que não existiam, e as que ganharam uma obra.
  const etiquetas = new Set(depois.etiquetas.lista.slice(antes.etiquetas.lista.length).map((e) => e.codigo));
  for (const [obra, dela] of Object.entries(depois.etiquetas.obras)) for (const c of dela) if (!antes.etiquetas.obras[obra]?.includes(c)) etiquetas.add(c);
  return { paginas, anotacoes, obras: depois.biblioteca.obras.length - antes.biblioteca.obras.length, etiquetas: etiquetas.size };
}

/** O que está gravado num bloco, sem os nomes das obras, que a Biblioteca corrige sozinha. */
const semOsNomes = (b: BlocoDaAnotacao) => JSON.stringify(b.tipo !== "divisoria" && b.obra ? { ...b, obra: b.obra.codigo } : b);
const donoSemONome = (d: DonoDaPagina) => (d.tipo === "obra" ? d.obra.codigo : JSON.stringify(d));

/** Desfaz uma importação sobre as páginas de agora: sai o que entrou nela e continua igual, e volta o que ela mudou. */
export function semOQueEntrou(antes: Anotacoes, depois: Anotacoes, atual: Anotacoes, agora: string): Anotacoes {
  if (antes === depois) return atual;
  if (atual === depois) return antes;
  const blocosDe = (a: Anotacoes) => new Map([...a.values()].flatMap((p) => p.blocos.map((b) => [b.codigo, b] as const)));
  const [havia, ficou] = [blocosDe(antes), blocosDe(depois)];
  const entrou = (b: BlocoDaAnotacao) => !havia.has(b.codigo) && ficou.has(b.codigo);
  const continuaIgual = (b: BlocoDaAnotacao) => semOsNomes(b) === semOsNomes(ficou.get(b.codigo)!);
  const saida = new Map(atual);
  for (const p of atual.values()) {
    if (p === antes.get(p.codigo)) continue;
    // O que aparece da página de uma obra sai sempre: o que se escreveu nele está na anotação de lá.
    let blocos = p.blocos.filter((b) => !entrou(b) || b.tipo === "divisoria" || (b.tipo !== "aparece" && chaveDoBloco(b) !== chaveDoBloco(ficou.get(b.codigo)!)));
    if (!blocos.some((b) => entrou(b) && b.tipo !== "divisoria")) blocos = blocos.filter((b) => !entrou(b));
    blocos = blocos.map((b) => {
      const era = havia.get(b.codigo);
      return era && ficou.has(b.codigo) && semOsNomes(era) !== semOsNomes(ficou.get(b.codigo)!) && continuaIgual(b) ? era : b;
    });
    if (blocos.length === p.blocos.length && blocos.every((b, i) => b === p.blocos[i])) continue;
    if (!antes.has(p.codigo) && depois.has(p.codigo) && !blocos.some(comAlgo)) saida.delete(p.codigo);
    else saida.set(p.codigo, { ...p, blocos, mudadaEm: agora });
  }
  // As páginas que entraram sem nada escrito, e em que ninguém escreveu.
  for (const codigo of depois.keys()) if (!antes.has(codigo) && !saida.get(codigo)?.blocos.some(comAlgo)) saida.delete(codigo);

  // Uma anotação que saiu daqui e que alguém mostrou depois num trabalho: o texto fica lá, só de lá.
  for (const p of [...saida.values()]) {
    const blocos = p.blocos.map((b) => {
      if (b.tipo !== "aparece" || !ondeMora(atual, b.anotacao) || ondeMora(saida, b.anotacao)) return b;
      const era = havia.get(b.codigo);
      return era && semOsNomes(era) === semOsNomes(b) ? b : soltar(b);
    });
    if (blocos.some((b, i) => b !== p.blocos[i])) saida.set(p.codigo, { ...p, blocos, mudadaEm: agora });
  }
  // A página que voltou a ser a de antes é a de antes, com a data dela.
  for (const [codigo, era] of antes) {
    const p = saida.get(codigo);
    if (p && p !== era && donoSemONome(p.dono) === donoSemONome(era.dono) && p.blocos.length === era.blocos.length && p.blocos.every((b, i) => semOsNomes(b) === semOsNomes(era.blocos[i]))) saida.set(codigo, era);
  }
  return saida;
}

/** As etiquetas de agora sem as que entraram: saem das obras que não as tinham, e as que nasceram ali e ficaram sem obra somem. */
export function semAsEtiquetasQueEntraram(antes: Etiquetas, depois: Etiquetas, atual: Etiquetas): Etiquetas {
  if (antes === depois) return atual;
  if (atual === depois) return antes;
  let saida: Etiquetas = { ...atual, obras: { ...atual.obras } };
  for (const [obra, dela] of Object.entries(depois.obras)) {
    const tinha = new Set(antes.obras[obra]);
    const entraram = new Set(dela.filter((c) => !tinha.has(c)));
    const ficam = (saida.obras[obra] ?? []).filter((c) => !entraram.has(c));
    if (ficam.length) saida.obras[obra] = ficam;
    else delete saida.obras[obra];
  }
  const havia = new Set(antes.lista.map((e) => e.codigo));
  const emUso = new Set(Object.values(saida.obras).flat());
  for (const e of depois.lista) if (!havia.has(e.codigo) && !emUso.has(e.codigo)) saida = apagarEtiqueta(saida, e.codigo);
  return saida;
}

/**
 * A Biblioteca de agora sem as obras que entraram e que ninguém usou nem mudou desde então. `emUso`: as obras que as anotações e
 * as etiquetas de agora ainda citam. O que ela lembrava dos códigos (apagadas, juntadas) volta com eles.
 */
export function semAsObrasQueEntraram(antes: Biblioteca, depois: Biblioteca, atual: Biblioteca, emUso: ReadonlySet<string>): Biblioteca {
  if (antes === depois) return atual;
  const havia = new Set(antes.obras.map((o) => o.codigo));
  const entraram = new Map(depois.obras.filter((o) => !havia.has(o.codigo)).map((o) => [o.codigo, o]));
  const saem = new Set(atual.obras.filter((o) => entraram.get(o.codigo) === o && !emUso.has(o.codigo)).map((o) => o.codigo));
  if (!saem.size) return atual;
  if (atual === depois && saem.size === entraram.size) return antes;
  const voltam = <T,>(era: Record<string, T> | undefined, e: Record<string, T> | undefined) => ({ ...e, ...Object.fromEntries(Object.entries(era ?? {}).filter(([c]) => saem.has(c))) });
  const juntadas = voltam(antes.juntadas, atual.juntadas);
  const origensApagadas = voltam(antes.origensApagadas, atual.origensApagadas);
  const apagadas = [...new Set([...(atual.apagadas ?? []), ...(antes.apagadas ?? []).filter((c) => saem.has(c))])];
  return {
    ...atual,
    obras: atual.obras.filter((o) => !saem.has(o.codigo)),
    ...(Object.keys(juntadas).length ? { juntadas } : {}),
    ...(apagadas.length ? { apagadas } : {}),
    ...(Object.keys(origensApagadas).length ? { origensApagadas } : {}),
  };
}
