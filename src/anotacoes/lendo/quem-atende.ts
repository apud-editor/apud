// O lado da janela principal (R15e): responde ao pop-up "Anotar lendo" e guarda o que ele manda, pela mesma loja que as páginas
// abertas usam. Uma anotação é uma mudança só, na obra e no trabalho, e "salva" quer dizer que já está no disco.

import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { obraDaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../../biblioteca/guardada";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { codigoDeHoje, paginaDoTrabalho, trabalhoDaPagina, trabalhosDaObra } from "../contas";
import type { LojaDasAnotacoes } from "../guardada";
import type { Anotacoes, BlocoProprio, DonoDaPagina, PaginaDeAnotacoes, TextoDaAnotacao } from "../modelo";
import { comAnotacaoNoTrabalho, comBlocos, comPaginaNova, conteudoDo, paginaDaObra, porNoFim, type AoMudar } from "../mudancas";
import { nomeDaPagina, nomesDasObras, obraDaAnotacao, TITULO_PROVISORIO, type ObraNaTela } from "../tela/lista";
import type { Abertura, AlvoDoPopUp, AnotacaoMandada, Ficha, Gravou, LinhaDaTroca, ListaDaTroca, Quem, TrabalhoDoPopUp } from "./conversa";

export interface FontesDoPopUp {
  loja: LojaDasAnotacoes;
  biblioteca: Pick<LojaDaBiblioteca, "carregar" | "atual">;
  lerTrabalhos: () => Promise<LinhaDoPainel[]>;
  /** O que se pediu ao abrir o pop-up; entregue uma vez. */
  pegarAAbertura: () => Abertura | null;
  aoAbrirAPagina: (alvo: AlvoDoPopUp) => void;
  /** A anotação acabou de entrar: as páginas abertas a mostram. */
  aoChegar: (codigo: string) => void;
}

/** As poucas obras e os poucos trabalhos que a troca mostra sem busca. */
const RECENTES = 5;
const TRABALHOS_RECENTES = 4;

const semLetra = (t: TextoDaAnotacao | undefined) => !t?.some((x) => x.texto.trim());
const semNada = (p: PaginaDeAnotacoes) => p.blocos.every((b) => b.tipo !== "divisoria" && b.tipo !== "aparece" && (b.tipo === "citacao" ? semLetra(b.trecho) && semLetra(b.comentario) : semLetra(b.texto)));

/** Tudo o que decide o que se guarda e onde: igual a isto, a anotação é a mesma. */
export const retrato = (a: AnotacaoMandada) => JSON.stringify([a.tipo, a.texto, a.localizador ?? null, a.comentario ?? null, a.tambemEm && [a.tambemEm.arquivo, a.tambemEm.criadoEm], a.alvo]);

/** O bloco que a anotação vira. O comentário de um texto vai com ele, na linha de baixo. */
export function blocoDaAnotacao({ codigo, tipo, texto, localizador, comentario }: AnotacaoMandada): BlocoProprio {
  const temComentario = !semLetra(comentario);
  if (tipo === "citacao") return { codigo, tipo, trecho: texto, ...(localizador ? { localizador } : {}), ...(temComentario ? { comentario } : {}) };
  return { codigo, tipo: "texto", texto: temComentario ? (semLetra(texto) ? comentario! : [...texto, { texto: "\n" }, ...comentario!]) : texto };
}

const ondeEsta = (a: Anotacoes, codigo: string) => {
  for (const pagina of a.values()) {
    const bloco = pagina.blocos.find((b): b is BlocoProprio => b.codigo === codigo && b.tipo !== "aparece" && b.tipo !== "divisoria");
    if (bloco) return { pagina, bloco };
  }
  return undefined;
};

/** Tira a anotação de todas as páginas. `antes`: como elas eram; a que nasceu com ela, e ficou sem nada, sai também. */
export function semAAnotacao(a: Anotacoes, codigo: string, antes: ReadonlyMap<string, PaginaDeAnotacoes | undefined>, ao: AoMudar): Anotacoes {
  const casa = ondeEsta(a, codigo)?.pagina.codigo;
  const deFora = [...a.values()].filter((p) => p.codigo !== casa && p.blocos.some((b) => b.tipo === "aparece" && b.anotacao === codigo)).map((p) => p.codigo);
  let saida = a;
  // As dos trabalhos primeiro: apagada só na obra, ela ficaria nelas, solta.
  for (const c of [...deFora, ...(casa ? [casa] : [])]) {
    saida = comBlocos(saida, c, saida.get(c)!.blocos.filter((b) => b.codigo !== codigo && !(b.tipo === "aparece" && b.anotacao === codigo)), ao);
    const p = saida.get(c);
    if (!p || !antes.has(c)) continue;
    const era = antes.get(c);
    const nova = new Map(saida);
    if (!era && semNada(p) && !(p.dono.tipo === "ninguem" && p.dono.titulo.trim())) nova.delete(c);
    else if (era && JSON.stringify(era.blocos) === JSON.stringify(p.blocos)) nova.set(c, { ...p, mudadaEm: era.mudadaEm });
    else continue;
    saida = nova;
  }
  return saida;
}

export function criarQuemAtende({ loja, biblioteca, lerTrabalhos, pegarAAbertura, aoAbrirAPagina, aoChegar }: FontesDoPopUp): Quem {
  /** O que cada anotação mandada nesta sessão mudou: como as páginas eram, e o que ela dizia. */
  const feitas = new Map<string, { retrato: string; antes: Map<string, PaginaDeAnotacoes | undefined>; alvo: AlvoDoPopUp }>();

  const ler = async () => {
    const [estado, , linhas] = await Promise.all([loja.carregar(), biblioteca.carregar(), lerTrabalhos().catch(() => null)]);
    return { estado, b: biblioteca.atual(), linhas, a: loja.atual() ?? new Map<string, PaginaDeAnotacoes>() };
  };

  const recentes = (linhas: readonly LinhaDoPainel[] | null) => (linhas ?? []).filter((l) => l.trabalho).sort((x, y) => y.modificado - x.modificado);
  const doPopUp = (l: LinhaDoPainel): TrabalhoDoPopUp => ({ arquivo: l.arquivo, criadoEm: l.trabalho!.criadoEm, nome: l.trabalho!.nome });
  const daPasta = (linhas: readonly LinhaDoPainel[]) => linhas.flatMap((t): TrabalhoDaPasta[] => (t.trabalho ? [{ arquivo: t.arquivo, nome: t.trabalho.nome, criadoEm: t.trabalho.criadoEm, referencias: t.trabalho.referencias }] : []));

  /** De quem é a página do trabalho, na pasta como ela está agora; nulo se ele não está mais nela. */
  const donoNaPasta = (t: TrabalhoDoPopUp, linhas: readonly LinhaDoPainel[] | null): Extract<DonoDaPagina, { tipo: "trabalho" }> | null => {
    const guardado = { tipo: "trabalho" as const, ...t };
    if (!linhas) return guardado;
    const l = trabalhoDaPagina(guardado, linhas);
    if (l) return { tipo: "trabalho", ...doPopUp(l) };
    // O arquivo está lá, e não abriu agora: pode ser ele.
    return linhas.some((x) => x.arquivo === t.arquivo && !x.trabalho) ? guardado : null;
  };
  const paginaDele = (a: Anotacoes, dono: Extract<DonoDaPagina, { tipo: "trabalho" }>, linhas: readonly LinhaDoPainel[] | null) =>
    paginaDoTrabalho(a, dono.arquivo, linhas ?? [{ arquivo: dono.arquivo, trabalho: { criadoEm: dono.criadoEm, nome: dono.nome } }]);

  const ultimaPagina = (p: PaginaDeAnotacoes | undefined): Ficha["ultimaPagina"] => {
    for (const b of [...(p?.blocos ?? [])].reverse()) {
      const c = b.tipo === "aparece" ? b.copia : b;
      if (c.tipo === "citacao" && c.localizador) return c.localizador;
    }
    return null;
  };

  const fichaDaObra = (alvo: Extract<AlvoDoPopUp, { tipo: "obra" }>, a: Anotacoes, b: Biblioteca | null, linhas: readonly LinhaDoPainel[] | null): Ficha => {
    const deHoje = codigoDeHoje(b);
    const guardada = b && obraDaBiblioteca(b, deHoje(alvo.obra.codigo));
    const o = nomesDasObras(b)(alvo.obra);
    const usam = new Set(b && linhas ? trabalhosDaObra(b, alvo.obra.codigo, daPasta(linhas)).map((u) => u.arquivo) : []);
    const trabalhos = recentes(linhas).map((l) => ({ ...doPopUp(l), temAObra: usam.has(l.arquivo) }));
    return {
      alvo: { tipo: "obra", obra: guardada ? obraDaAnotacao(guardada) : alvo.obra },
      nome: o.nome,
      ano: o.ano,
      ultimaPagina: ultimaPagina(paginaDaObra(a, alvo.obra.codigo, deHoje)),
      trabalhos: [...trabalhos.filter((t) => t.temAObra), ...trabalhos.filter((t) => !t.temAObra)],
    };
  };

  /** O que impede de escrever aqui, ou nulo. */
  const porQueNao = (motivo: string): Gravou => ({ ok: false, motivo });

  return {
    async ola({ rascunhos }) {
      const { a } = await ler();
      const guardadas = rascunhos.filter((r) => {
        const la = ondeEsta(a, r.codigo);
        return la && JSON.stringify(conteudoDo(la.bloco)) === JSON.stringify(conteudoDo(blocoDaAnotacao(r)));
      });
      return { abertura: pegarAAbertura(), guardadas: guardadas.map((r) => r.codigo) };
    },

    async ficha({ alvo }) {
      const { a, b, linhas } = await ler();
      if (alvo.tipo === "obra") return fichaDaObra(alvo, a, b, linhas);
      if (alvo.tipo === "nova") return { alvo, nome: TITULO_PROVISORIO, ano: "", ultimaPagina: null, trabalhos: [] };
      if (alvo.tipo === "trabalho") {
        const dono = donoNaPasta(alvo.trabalho, linhas);
        const { tipo: _, ...trabalho } = dono ?? { tipo: "", ...alvo.trabalho };
        return { alvo: { tipo: "trabalho", trabalho }, nome: trabalho.nome, ano: "", ultimaPagina: dono ? ultimaPagina(paginaDele(a, dono, linhas)) : null, trabalhos: [] };
      }
      const p = a.get(alvo.codigo);
      if (!p) return null;
      // Ligada a uma obra (ou de um trabalho): vale o que ela é agora.
      if (p.dono.tipo === "obra") return fichaDaObra({ tipo: "obra", obra: p.dono.obra }, a, b, linhas);
      return { alvo, nome: nomeDaPagina(p.dono, { trabalhos: linhas, chamar: nomesDasObras(b) }), ano: "", ultimaPagina: ultimaPagina(p), trabalhos: [] };
    },

    async lista(): Promise<ListaDaTroca> {
      const { a, b, linhas } = await ler();
      const chamar = nomesDasObras(b);
      const deHoje = codigoDeHoje(b);
      const linha = (o: ObraNaTela, alvo: AlvoDoPopUp, recente: boolean): LinhaDaTroca => ({ alvo, nome: o.nome, ano: o.ano, embaixo: o.embaixo, recente });
      const anotadas = [...a.values()]
        .flatMap((p) => (p.dono.tipo === "obra" ? [{ codigo: deHoje(p.dono.obra.codigo), quando: p.mudadaEm }] : []))
        .sort((x, y) => (x.quando < y.quando ? 1 : -1))
        .map((x) => x.codigo);
      // Sem anotações que bastem: as obras dos trabalhos mexidos por último, e depois as outras.
      const dosTrabalhos = b && linhas ? recentes(linhas).flatMap((l) => l.trabalho!.referencias.flatMap((r) => (r.biblioteca && !r.biblioteca.soNesteTrabalho ? [deHoje(r.biblioteca.codigo)] : []))) : [];
      const ordem = [...new Set([...anotadas, ...dosTrabalhos])];
      const obras = (b?.obras ?? []).map((o) => ({ o, n: chamar(obraDaAnotacao(o)) }));
      const vez = (codigo: string) => (ordem.includes(codigo) ? ordem.indexOf(codigo) : ordem.length);
      obras.sort((x, y) => vez(x.o.codigo) - vez(y.o.codigo) || x.n.nome.localeCompare(y.n.nome, "pt-BR") || x.n.ano.localeCompare(y.n.ano));
      return {
        obras: obras.map(({ o, n }, i) => linha(n, { tipo: "obra", obra: obraDaAnotacao(o) }, i < RECENTES)),
        trabalhos: recentes(linhas).map((l, i) => ({ alvo: { tipo: "trabalho", trabalho: doPopUp(l) }, nome: l.trabalho!.nome, ano: "", embaixo: "", recente: i < TRABALHOS_RECENTES })),
        semObra: [...a.values()]
          .filter((p) => p.dono.tipo === "ninguem")
          .sort((x, y) => (x.mudadaEm < y.mudadaEm ? 1 : -1))
          .map((p) => ({ alvo: { tipo: "pagina", codigo: p.codigo }, nome: nomeDaPagina(p.dono, { trabalhos: linhas, chamar }), ano: "", embaixo: "", recente: false })),
      };
    },

    async salvar({ anotacao: x, abrir }): Promise<Gravou> {
      const { estado, b, linhas } = await ler();
      if (estado.tipo !== "pronta") return porQueNao(estado.erro);
      const doTrabalho = x.alvo.tipo === "trabalho" ? x.alvo.trabalho : x.alvo.tipo === "obra" ? x.tambemEm : null;
      const donoDele = doTrabalho && donoNaPasta(doTrabalho, linhas);
      if (doTrabalho && !donoDele) return porQueNao(`“${doTrabalho.nome}” não está mais na pasta dos trabalhos`);

      const oRetrato = retrato(x);
      const feito = loja.mudar((a, ao): { anotacoes: Anotacoes; valor: Gravou } => {
        const nada = (valor: Gravou) => ({ anotacoes: a, valor });
        const antes = feitas.get(x.codigo);
        const la = ondeEsta(a, x.codigo);
        if (la && (antes ? antes.retrato === oRetrato : JSON.stringify(conteudoDo(la.bloco)) === JSON.stringify(conteudoDo(blocoDaAnotacao(x))))) {
          const alvo: AlvoDoPopUp = antes?.alvo ?? (x.alvo.tipo === "nova" ? { tipo: "pagina", codigo: la.pagina.codigo } : x.alvo);
          // Já está aqui: a gravação de antes falhou, ou a resposta se perdeu. Tenta de novo, sem criar outra.
          if (loja.erroAoGravar() === null) return nada({ ok: true, alvo });
          return { anotacoes: new Map(a).set(la.pagina.codigo, { ...la.pagina, mudadaEm: ao.agora }), valor: { ok: true, alvo } };
        }
        // Mandada antes, e mudada no pop-up desde então: a de agora fica no lugar dela.
        const era = antes?.antes ?? new Map<string, PaginaDeAnotacoes | undefined>();
        let saida = la ? semAAnotacao(a, x.codigo, era, ao) : a;
        const limpas = saida;

        const bloco = blocoDaAnotacao(x);
        let alvo = x.alvo;
        let dono: DonoDaPagina;
        let pagina: PaginaDeAnotacoes | undefined;
        if (x.alvo.tipo === "obra") {
          const codigo = ao.deHoje(x.alvo.obra.codigo);
          if (ao.semAbrir(codigo)) return nada(porQueNao("a página de anotações desta obra não abriu"));
          const daBiblioteca = b && obraDaBiblioteca(b, codigo);
          dono = { tipo: "obra", obra: daBiblioteca ? obraDaAnotacao(daBiblioteca) : x.alvo.obra };
          pagina = paginaDaObra(saida, codigo, ao.deHoje);
        } else if (x.alvo.tipo === "trabalho") {
          dono = donoDele!;
          pagina = paginaDele(saida, donoDele!, linhas);
        } else {
          dono = { tipo: "ninguem", titulo: "" };
          pagina = x.alvo.tipo === "pagina" ? saida.get(x.alvo.codigo) : undefined;
          if (x.alvo.tipo === "pagina" && !pagina) return nada(porQueNao("esta página não existe mais"));
        }
        if (pagina) saida = comBlocos(saida, pagina.codigo, porNoFim(pagina.blocos, bloco), ao);
        else {
          const nova = comPaginaNova(saida, dono, [bloco], ao);
          saida = nova.anotacoes;
          if (x.alvo.tipo === "nova") alvo = { tipo: "pagina", codigo: nova.pagina.codigo };
        }
        if (x.alvo.tipo === "obra" && donoDele) {
          const dele = paginaDele(saida, donoDele, linhas);
          saida = comAnotacaoNoTrabalho(saida, x.codigo, { ...(dele ? { pagina: dele.codigo } : {}), dono: donoDele }, ao);
        }
        const mexidas = new Map([...saida].filter(([c, p]) => limpas.get(c) !== p).map(([c]) => [c, limpas.get(c)] as const));
        feitas.set(x.codigo, { retrato: oRetrato, antes: mexidas, alvo });
        return { anotacoes: saida, valor: { ok: true, alvo } };
      });
      if (!feito) return porQueNao("as anotações não abriram");
      if (!feito.valor.ok) return feito.valor;
      aoChegar(x.codigo);
      // Sem esperar por nenhum relógio: a janela principal pode estar minimizada, e o navegador atrasa os dela.
      await loja.gravando();
      const erro = loja.erroAoGravar();
      if (erro !== null) return porQueNao(erro);
      if (abrir) aoAbrirAPagina(feito.valor.alvo);
      return feito.valor;
    },

    async desfazer({ codigo }) {
      if ((await loja.carregar()).tipo !== "pronta") return { ok: false };
      loja.mudar((a, ao) => ({ anotacoes: semAAnotacao(a, codigo, feitas.get(codigo)?.antes ?? new Map(), ao), valor: null }));
      feitas.delete(codigo);
      await loja.gravando();
      return { ok: true };
    },

    "abrir-a-pagina": ({ alvo }) => {
      aoAbrirAPagina(alvo);
      return null;
    },
  };
}
