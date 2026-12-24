// O que o pop-up "Anotar lendo" sabe e faz (R15e), sem o desenho: de onde se anota, o que está escrito, o "Também em", salvar,
// desfazer e descartar. Ele não grava anotações: manda à janela principal e espera a resposta (conversa.ts).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lerLocalizador, textoDoLocalizador } from "../../citacoes/localizador";
import type { Localizador } from "../../documento/referencias";
import { novoCodigo, type TextoDaAnotacao } from "../modelo";
import { abrirOCorreio, chaveDoAlvo, type Abertura, type AlvoDoPopUp, type AnotacaoMandada, type Canal, type Correio, type Ficha, type ListaDaTroca, type TrabalhoDoPopUp } from "./conversa";
import { guardarRascunho, guardarUltimoAlvo, lembrarTambemEm, lerRascunhos, lerUltimoAlvo, rascunhoDe, tambemEmDaObra, temAlgo, tirarRascunho, type Rascunho, type TambemEm } from "./rascunhos";

/** "salvando": já saiu daqui, e a janela principal ainda não disse que está no disco. O texto é o que ele vai dizer quando disser. */
export type Aviso = { tipo: "salvando" | "salva" | "descartada"; texto: string; rascunho: Rascunho; tambem: TambemEm | null };
/** O que o cartão mostra embaixo do nome. */
export type Vendo = "anotacao" | "obras" | "trabalhos";
/** Onde o cursor deve ficar depois da próxima troca de tela. */
export type Foco = "campo" | "pagina" | "comentario" | "busca" | "pastilha";

export interface EstadoDoPopUp {
  /** Já se sabe o que mostrar. */
  pronto: boolean;
  alvo: AlvoDoPopUp | null;
  ficha: Ficha | null;
  /** Acabou de trocar de lugar: já se sabe o nome, e o resto da ficha está para chegar. */
  esperandoAFicha: boolean;
  r: Rascunho;
  tambem: TambemEm | null;
  aberto: boolean;
  /** Aberto sem o mouse em cima: fica assim até ele entrar uma vez. */
  seguro: boolean;
  vendo: Vendo;
  lista: ListaDaTroca | null;
  aviso: Aviso | null;
  erro: string | null;
  erroDaPagina: string | null;
}

const comP = (l: Localizador | undefined) => (l ? (l.tipo === "pagina" ? `p. ${l.valor}` : textoDoLocalizador(l)) : "");
const avisoDe = (tipo: "salvando" | "salva", rascunho: Rascunho, a: AnotacaoMandada, tambem: TambemEm | null): Aviso => ({ tipo, texto: ["Salvo", comP(a.localizador)].filter(Boolean).join(", "), rascunho, tambem });
const novo = (alvo: AlvoDoPopUp | null): Rascunho => ({ codigo: novoCodigo("a"), alvo: alvo ?? { tipo: "nova" }, tipo: "texto", texto: [], comentario: [], pagina: null });

/** Sem os espaços e as linhas vazias das pontas. */
function aparar(t: TextoDaAnotacao): TextoDaAnotacao {
  const saida = t.map((x) => ({ ...x }));
  while (saida.length && !(saida[0].texto = saida[0].texto.trimStart())) saida.shift();
  while (saida.length && !(saida.at(-1)!.texto = saida.at(-1)!.texto.trimEnd())) saida.pop();
  return saida;
}

/** O que o campo da página mostra: o que a pessoa escreveu, ou a página da última anotação daqui. */
export const paginaDe = (e: Pick<EstadoDoPopUp, "r" | "ficha">) => e.r.pagina ?? textoDoLocalizador(e.ficha?.ultimaPagina ?? undefined);
export const lerPagina = (valor: string) => lerLocalizador(valor.replace(/^\s*pp?\.\s*/i, ""));
const naoFoiSalva = (porque: string) => `Não foi salva: ${porque.replace(/\.$/, "")}.`;
/** O que se vê ao abrir o que não foi salvo. */
const erroDo = (r: Rascunho) => (r.falhou ? naoFoiSalva(r.falhou) : null);
const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Uma anotação que se mandou desfazer: o que volta, o aviso em que estava o botão e quantas `idas` havia então. */
interface Desfeita {
  r: Rascunho;
  aviso: Aviso;
  ida: number;
}

export function useOPopUp(canal: Canal, prazo?: number) {
  const [estado, setEstado] = useState<EstadoDoPopUp>(() => ({
    pronto: false,
    alvo: null,
    ficha: null,
    esperandoAFicha: false,
    r: novo(null),
    tambem: null,
    aberto: true,
    seguro: true,
    vendo: "anotacao",
    lista: null,
    aviso: null,
    erro: null,
    erroDaPagina: null,
  }));
  const agora = useRef(estado);
  const mudar = useCallback((p: Partial<EstadoDoPopUp>) => {
    agora.current = { ...agora.current, ...p };
    setEstado(agora.current);
  }, []);
  const foco = useRef<Foco | null>(null);

  /** O trabalho de onde se abriu, e as obras em que a pessoa já escolheu outra coisa desde então. */
  const deOnde = useRef<TrabalhoDoPopUp | null>(null);
  const escolhidas = useRef(new Set<string>());
  const abrirAoSalvar = useRef(false);
  /** O que foi mandado salvar e ainda não teve resposta. */
  const aCaminho = useRef(new Set<string>());
  /** A página que está para nascer, e a que nasceu dela: duas anotações seguidas numa página nova vão para a mesma. */
  const daNova = useRef<{ nasce: Promise<AlvoDoPopUp | null> | null }>({ nasce: null });
  /** As que se mandou desfazer e ainda não têm resposta, pelo código com que foram salvas. */
  const desfazendo = useRef(new Map<string, Desfeita>());
  /** As páginas novas que saíram com o "Desfazer": o que ia para uma delas vai para uma página nova. */
  const sairam = useRef(new Set<string>());
  /** Quantas vezes a pessoa foi anotar noutro lugar. O lugar também muda sem ela: uma obra que foi juntada a outra. */
  const idas = useRef(0);
  const correio = useRef<Correio | null>(null);

  const acoes = useMemo(() => {
    const perguntar: Correio["perguntar"] = (nome, dados) => (correio.current ? correio.current.perguntar(nome, dados) : Promise.reject(new Error("o pop-up fechou")));

    const tambemDe = (f: Ficha): TambemEm | null =>
      f.alvo.tipo === "obra" ? tambemEmDaObra(f.alvo.obra.codigo, f.trabalhos, escolhidas.current.has(f.alvo.obra.codigo) ? null : deOnde.current) : null;

    /** O que há para escrever ali: o que ficou por salvar, ou nada ainda. */
    const oQueHa = (alvo: AlvoDoPopUp) => rascunhoDe(alvo, aCaminho.current) ?? novo(alvo);

    /** Os nomes de hoje, a última página e os trabalhos. `false`: a página não existe mais. */
    const buscarAFicha = async (): Promise<boolean> => {
      const alvo = agora.current.alvo;
      if (!alvo) return true;
      const ficha = await perguntar("ficha", { alvo }).catch(() => undefined);
      if (ficha === undefined || !agora.current.alvo || chaveDoAlvo(agora.current.alvo) !== chaveDoAlvo(alvo)) return true;
      if (!ficha) {
        mudar({ alvo: null, ficha: null, esperandoAFicha: false, tambem: null });
        if (agora.current.aberto) verAsObras();
        return false;
      }
      const { r } = agora.current;
      // A obra pode ter sido juntada a outra, ou a página, ligada a uma.
      const deLa = { ...r, alvo: ficha.alvo };
      if (chaveDoAlvo(ficha.alvo) !== chaveDoAlvo(alvo) && temAlgo(r)) guardarRascunho(deLa);
      mudar({ alvo: ficha.alvo, ficha, esperandoAFicha: false, r: deLa, tambem: tambemDe(ficha) });
      return true;
    };

    /** Passa a anotar noutro lugar. `levar`: o que está escrito vai junto; o que já havia escrito lá fica, e o de cá também.
     * O nome dele aparece já, e o resto da ficha chega depois; `pronta`: já chegou. */
    const irPara = async (alvo: AlvoDoPopUp, levar: boolean, { nome, ano }: Pick<Ficha, "nome" | "ano">, pronta?: Ficha) => {
      const { r, ficha } = agora.current;
      const mesmo = chaveDoAlvo(r.alvo) === chaveDoAlvo(alvo);
      const deLa = mesmo && temAlgo(r) ? r : rascunhoDe(alvo, aCaminho.current);
      const rascunho = deLa ?? (levar && temAlgo(r) ? { ...r, alvo, falhou: undefined, ...(r.mandado ? { mexido: true } : {}) } : novo(alvo));
      if (rascunho !== deLa && temAlgo(rascunho)) guardarRascunho(rascunho);
      guardarUltimoAlvo(alvo);
      if (!agora.current.alvo || chaveDoAlvo(agora.current.alvo) !== chaveDoAlvo(alvo)) idas.current++;
      if (alvo.tipo === "nova") daNova.current = { nasce: null };
      const mesma = ficha && chaveDoAlvo(ficha.alvo) === chaveDoAlvo(alvo);
      mudar({
        alvo,
        r: rascunho,
        ...(pronta ? { ficha: pronta, esperandoAFicha: false, tambem: tambemDe(pronta) } : mesma ? {} : { ficha: { alvo, nome, ano, ultimaPagina: null, trabalhos: [] }, esperandoAFicha: true, tambem: null }),
        erro: erroDo(rascunho),
        erroDaPagina: null,
      });
      return pronta ? true : buscarAFicha();
    };

    const mexer = (p: Partial<Rascunho>) => {
      const { alvo, r: antes } = agora.current;
      let r: Rascunho = { ...antes, ...p, falhou: undefined, ...(antes.mandado ? { mexido: true } : {}) };
      if (!temAlgo(r)) {
        // Apagou tudo à mão: como descartar, sem aviso.
        tirarRascunho(r.codigo);
        if (r.mandado) void perguntar("desfazer", { codigo: r.codigo }).catch(() => {});
        r = { ...novo(alvo), pagina: r.pagina };
      }
      if (alvo) guardarRascunho(r);
      mudar({ r, erro: null, ...("pagina" in p ? { erroDaPagina: null } : {}) });
    };

    const lembrar = (tambem: TambemEm) => {
      const { alvo, r } = agora.current;
      if (alvo?.tipo === "obra") {
        lembrarTambemEm(alvo.obra.codigo, tambem);
        escolhidas.current.add(alvo.obra.codigo);
      }
      mudar({ tambem });
      if (r.mandado) mexer({});
    };

    /** A janela principal disse que está no disco. */
    const foiSalva = (codigo: string, a: AnotacaoMandada, alvo: AlvoDoPopUp, nova = daNova.current) => {
      tirarRascunho(codigo);
      const era = agora.current;
      // A página nova já tem código: o que se escrever aqui vai para ela.
      const nasceu = a.alvo.tipo === "nova" && era.alvo?.tipo === "nova" && nova === daNova.current;
      if (nasceu) guardarUltimoAlvo(alvo);
      if (nasceu && temAlgo(era.r)) guardarRascunho({ ...era.r, alvo });
      mudar({
        ...(nasceu ? { alvo, r: { ...era.r, alvo }, ficha: era.ficha && { ...era.ficha, alvo } } : {}),
        ...(era.aviso?.tipo === "salvando" && era.aviso.rascunho.codigo === codigo ? { aviso: { ...era.aviso, tipo: "salva" } } : {}),
      });
      if (nasceu) void buscarAFicha();
    };

    const saiuDaqui = (alvo: AlvoDoPopUp) => sairam.current.has(chaveDoAlvo(alvo));

    /** Não foi: ela volta para a frente, se ninguém começou outra; senão, espera a vez dela como "não salva". */
    const naoFoi = (mandado: Rascunho, porque: string, abrirDepois: boolean) => {
      const r: Rascunho = { ...mandado, falhou: porque, ...(mandado.alvo && saiuDaqui(mandado.alvo) ? { alvo: { tipo: "nova" } } : {}) };
      guardarRascunho(r);
      if (abrirDepois) abrirAoSalvar.current = true;
      const era = agora.current;
      if (era.r.codigo !== r.codigo && temAlgo(era.r)) guardarRascunho(era.r);
      if (era.aviso?.rascunho.codigo === r.codigo) {
        foco.current = "campo";
        return mudar({ r, tambem: era.aviso.tambem, aviso: null, aberto: true, seguro: true, vendo: "anotacao", erro: erroDo(r) });
      }
      if (era.aberto) return mudar({ erro: `A anterior não foi salva: ${porque.replace(/\.$/, "")}.` });
      if (!temAlgo(era.r) && era.alvo && chaveDoAlvo(era.alvo) === chaveDoAlvo(r.alvo)) mudar({ r });
    };

    /** Desfeita ou descartada, a anotação volta ao que era antes de salvar, neste lugar. */
    const voltar = ({ r: era, aviso }: Desfeita, alvo: AlvoDoPopUp, aqui = true) => {
      const r: Rascunho = { ...era, alvo };
      guardarRascunho(r);
      const { aviso: outro, aberto, r: agoraR, alvo: la } = agora.current;
      // Já se foi anotar noutro lugar: ela espera no dela, "não salva".
      if (!aqui) return;
      // Já se escreve outra: a que voltou espera a vez dela.
      if (aberto && temAlgo(agoraR)) return guardarRascunho(agoraR);
      // Já se salvou ou descartou outra: o aviso dela fica, e esta aparece depois.
      if (outro && outro !== aviso) return temAlgo(agoraR) ? guardarRascunho(agoraR) : mudar({ r });
      foco.current = "campo";
      mudar({ r, ...(la ? {} : { alvo }), tambem: aviso.tambem, aviso: null, aberto: true, vendo: "anotacao", erro: null });
      void buscarAFicha();
    };

    const naoDesfez = (aviso: Aviso) => {
      if (agora.current.aviso && agora.current.aviso !== aviso) return;
      mudar({ aberto: true, aviso: null, erro: "Não consegui desfazer: a anotação continua na página." });
    };

    /** A janela principal respondeu ao "Desfazer". */
    const foiDesfeita = async (codigo: string, ok: boolean) => {
      const d = desfazendo.current.get(codigo);
      if (!d) return;
      desfazendo.current.delete(codigo);
      const alvo = d.r.alvo!;
      if (!ok) {
        tirarRascunho(codigo);
        aCaminho.current.delete(codigo);
        return naoDesfez(d.aviso);
      }
      // A página que nasceu com ela saiu junto: volta-se a escrever numa página nova, com o que mais houver por salvar ali.
      const saiu = alvo.tipo === "pagina" && (await perguntar("ficha", { alvo }).catch(() => undefined)) === null;
      tirarRascunho(codigo);
      aCaminho.current.delete(codigo);
      const { alvo: la, r } = agora.current;
      const noMesmo = !la || chaveDoAlvo(la) === chaveDoAlvo(alvo);
      if (!saiu) {
        const aqui = noMesmo || d.ida === idas.current;
        return voltar(d, aqui ? (la ?? alvo) : alvo, aqui);
      }
      const nova = { tipo: "nova" } as const;
      sairam.current.add(chaveDoAlvo(alvo));
      for (const x of lerRascunhos().reverse()) if (x.alvo && saiuDaqui(x.alvo)) guardarRascunho({ ...x, alvo: nova });
      if (noMesmo) {
        daNova.current = { nasce: null };
        guardarUltimoAlvo(nova);
        mudar({ alvo: nova, r: { ...r, alvo: nova } });
      }
      voltar(d, nova, noMesmo);
    };

    const verAsObras = () => {
      foco.current = "busca";
      mudar({ aberto: true, vendo: "obras", aviso: null });
      return perguntar("lista", {}).then(
        (lista) => mudar({ lista }),
        (e) => mudar({ erro: `Não consegui ver as obras: ${motivo(e)}.` }),
      );
    };

    const adiantarALista = () => void perguntar("lista", {}).then((l) => mudar({ lista: agora.current.lista ?? l }), () => {});

    const abrir = (onde: Foco | null = null) => {
      const { alvo, aviso, r, lista, erro } = agora.current;
      if (!alvo) {
        verAsObras();
        if (!onde) foco.current = null;
        return;
      }
      foco.current = onde;
      mudar({ aberto: true, vendo: "anotacao", erro: erroDo(r) ?? erro, ...(aviso ? { aviso: null } : {}) });
      void buscarAFicha();
      // Trocar de obra não espera: a lista já está aqui no primeiro clique.
      if (!lista) adiantarALista();
    };

    return {
      /** A janela principal abriu o pop-up, ou o chamou de novo. */
      async chegar(primeira: boolean) {
        let abertura: Abertura | null = null;
        let erro: string | null = null;
        try {
          const rascunhos = lerRascunhos().flatMap((r) => (r.mandado && !r.mexido && !aCaminho.current.has(r.codigo) ? [r.mandado] : []));
          const la = await perguntar("ola", { rascunhos });
          abertura = la.abertura;
          for (const codigo of la.guardadas) {
            tirarRascunho(codigo);
            if (agora.current.r.codigo === codigo) mudar({ r: novo(agora.current.alvo) });
          }
        } catch (e) {
          erro = `Não consegui falar com o programa: ${motivo(e)}.`;
        }
        if (!abertura && !primeira) return;
        deOnde.current = abertura?.trabalho ?? null;
        escolhidas.current.clear();
        abrirAoSalvar.current = !!abertura?.abrirAoSalvar;
        const alvo = abertura ? abertura.alvo : lerUltimoAlvo();
        // Primeiro os dados, depois a troca: enquanto eles não chegam, fica o que estava.
        const ficha = alvo && (await perguntar("ficha", { alvo }).catch(() => undefined));
        mudar({ aberto: true, seguro: true, vendo: "anotacao", aviso: null });
        if (alvo && ficha !== null) {
          // A obra que foi juntada a outra passa a ser a outra: `irPara` pergunta de novo e leva junto o que não foi salvo.
          const existe = await irPara(alvo, false, ficha ?? { nome: alvo.tipo === "trabalho" ? alvo.trabalho.nome : "", ano: "" }, ficha && chaveDoAlvo(ficha.alvo) === chaveDoAlvo(alvo) ? ficha : undefined);
          foco.current = "campo";
          if (existe) mudar({ pronto: true, erro: erro ?? agora.current.erro });
          if (existe && !agora.current.lista) adiantarALista();
        } else mudar({ alvo: null, ficha: null, esperandoAFicha: false, tambem: null, r: novo(null) });
        if (!agora.current.alvo) {
          await verAsObras();
          mudar({ pronto: true, ...(erro ? { erro } : {}) });
        }
      },

      aoAtrasar(nome: string, dados: unknown, valor: unknown) {
        if (nome === "desfazer") return void foiDesfeita((dados as { codigo: string }).codigo, !!(valor as { ok?: boolean } | null)?.ok);
        const [d, v] = [dados as { anotacao?: AnotacaoMandada }, valor as { ok?: boolean; alvo?: AlvoDoPopUp } | null];
        if (nome !== "salvar" || !v?.ok || !v.alvo || !d.anotacao || aCaminho.current.has(d.anotacao.codigo)) return;
        const guardado = lerRascunhos().find((x) => x.codigo === d.anotacao!.codigo);
        if (!guardado || guardado.mexido) return;
        const { r, tambem } = agora.current;
        if (r.codigo === guardado.codigo) {
          foco.current = "pastilha";
          mudar({ r: novo(r.alvo), aviso: avisoDe("salva", guardado, d.anotacao, tambem), aberto: false, erro: null });
        }
        foiSalva(guardado.codigo, d.anotacao, v.alvo);
      },

      abrir,
      recolher(comOFoco: boolean) {
        foco.current = comOFoco ? "pastilha" : null;
        // Um aviso de erro sem nada escrito já foi lido.
        const { alvo, r } = agora.current;
        mudar({ aberto: false, seguro: false, vendo: "anotacao", ...(temAlgo(r) ? {} : { erro: null, ...(alvo ? { r: oQueHa(alvo) } : {}) }) });
      },
      /** O mouse entrou: dali em diante, ele encolhe quando o mouse sai. */
      entrou: () => agora.current.seguro && mudar({ seguro: false }),
      verAsObras,
      verOsTrabalhos: () => {
        foco.current = "busca";
        mudar({ vendo: "trabalhos" });
      },
      voltarAAnotacao() {
        foco.current = "campo";
        mudar({ vendo: "anotacao" });
      },
      async escolher(alvo: AlvoDoPopUp, chama: Pick<Ficha, "nome" | "ano">) {
        // Ao trocar a lista pela linha de escrever, ele pode sair de baixo do mouse.
        mudar({ aberto: true, vendo: "anotacao", seguro: true });
        const chegou = irPara(alvo, true, chama);
        const pagina = () => agora.current.r.tipo === "citacao" && agora.current.r.pagina === null;
        foco.current = pagina() ? "pagina" : "campo";
        // A página da última anotação chegou: ela vem selecionada, para se escrever por cima.
        if ((await chegou) && pagina()) foco.current = "pagina";
      },
      escolherOTrabalho(trabalho: TrabalhoDoPopUp) {
        lembrar({ trabalho, marcada: true });
        foco.current = "campo";
        mudar({ vendo: "anotacao" });
      },
      marcar(marcada: boolean) {
        const { tambem } = agora.current;
        if (tambem) lembrar({ ...tambem, marcada });
        else {
          foco.current = "busca";
          mudar({ vendo: "trabalhos" });
        }
      },

      escrever: (texto: TextoDaAnotacao) => mexer({ texto }),
      comentar: (comentario: TextoDaAnotacao) => mexer({ comentario }),
      paginar: (pagina: string) => mexer({ pagina }),
      mudarOTipo: (tipo: Rascunho["tipo"]) => tipo !== agora.current.r.tipo && mexer({ tipo }),
      /** Colaram, sem nada escrito: é uma citação, e a página é a primeira coisa a conferir. */
      colar(texto: string) {
        if (!agora.current.alvo) return;
        foco.current = "pagina";
        mudar({ aberto: true, vendo: "anotacao", aviso: null });
        mexer({ tipo: "citacao", texto: [{ texto }] });
      },
      nadaCopiado: (erro: string) => mudar({ erro }),
      /** Aceita a página: dali em diante é a que a pessoa disse. */
      aceitarAPagina(): boolean {
        const pagina = paginaDe(agora.current);
        const l = lerPagina(pagina);
        if (!l.ok) mudar({ erroDaPagina: l.mensagem });
        else if (agora.current.r.pagina !== pagina) mexer({ pagina });
        return l.ok;
      },

      /** Responde no clique: o pop-up se recolhe, e a gravação continua atrás. "Salvo" só quando ela estiver no disco. */
      async salvar() {
        const { alvo, r, tambem, ficha } = agora.current;
        if (!alvo || !temAlgo(r)) return;
        const l = r.tipo === "citacao" ? lerPagina(paginaDe(agora.current)) : { ok: true as const };
        if (!l.ok) {
          foco.current = "pagina";
          return mudar({ erroDaPagina: l.mensagem });
        }
        const comentario = aparar(r.comentario);
        let a: AnotacaoMandada = {
          codigo: r.codigo,
          alvo,
          tipo: r.tipo,
          texto: aparar(r.texto),
          ...("localizador" in l && l.localizador ? { localizador: l.localizador } : {}),
          ...(comentario.length ? { comentario } : {}),
          tambemEm: alvo.tipo === "obra" && tambem?.marcada ? tambem.trabalho : null,
        };
        const mandado: Rascunho = { ...r, pagina: r.tipo === "citacao" ? paginaDe(agora.current) : r.pagina, mandado: a, mexido: false, falhou: undefined };
        guardarRascunho(mandado);
        aCaminho.current.add(r.codigo);
        const abrirDepois = abrirAoSalvar.current;
        abrirAoSalvar.current = false;
        foco.current = "pastilha";
        mudar({ r: oQueHa(alvo), ficha: ficha && { ...ficha, ultimaPagina: a.localizador ?? ficha.ultimaPagina }, aviso: avisoDe("salvando", mandado, a, tambem), aberto: false, erro: null, erroDaPagina: null });

        // Numa página nova, a segunda anotação espera a primeira dizer que página nasceu.
        const { current: nova } = daNova;
        const nascida = alvo.tipo === "nova" ? await nova.nasce : null;
        if (nascida) a = { ...a, alvo: nascida };
        const indo = perguntar("salvar", { anotacao: a, abrir: abrirDepois }).catch((e) => ({ ok: false as const, motivo: motivo(e) }));
        if (alvo.tipo === "nova") nova.nasce = indo.then((x) => (x.ok ? x.alvo : nascida));
        const resposta = await indo;
        aCaminho.current.delete(r.codigo);
        if (resposta.ok) foiSalva(r.codigo, a, resposta.alvo, nova);
        else naoFoi({ ...mandado, alvo: a.alvo, mandado: a }, resposta.motivo, abrirDepois);
      },

      descartar() {
        const { alvo, r, tambem } = agora.current;
        if (!temAlgo(r)) return;
        tirarRascunho(r.codigo);
        if (r.mandado) void perguntar("desfazer", { codigo: r.codigo }).catch(() => {});
        foco.current = "pastilha";
        mudar({ r: alvo ? oQueHa(alvo) : novo(alvo), aviso: { tipo: "descartada", texto: "Descartada", rascunho: r, tambem }, aberto: false, erro: null, erroDaPagina: null });
      },

      async desfazer() {
        const { aviso, alvo } = agora.current;
        if (!aviso || !alvo || aviso.tipo === "salvando" || desfazendo.current.has(aviso.rascunho.codigo)) return;
        const { mandado: _m, mexido: _x, falhou: _f, ...resto } = aviso.rascunho;
        const d: Desfeita = { r: { ...resto, alvo, codigo: novoCodigo("a") }, aviso, ida: idas.current };
        if (aviso.tipo === "descartada") return voltar(d, alvo);
        // O texto já fica guardado, como estava ao ser salvo: fechado agora, ele não se perde, e ao abrir a janela principal diz se ela
        // ainda está na página (`chegar`). Até a resposta, não é "não salva".
        guardarRascunho(aviso.rascunho);
        aCaminho.current.add(aviso.rascunho.codigo);
        desfazendo.current.set(aviso.rascunho.codigo, d);
        const resposta = await perguntar("desfazer", { codigo: aviso.rascunho.codigo }).catch(() => null);
        if (resposta) return foiDesfeita(aviso.rascunho.codigo, resposta.ok);
        // Pode chegar depois: `aoAtrasar`.
        naoDesfez(aviso);
      },
      fimDoAviso: () => mudar({ aviso: null }),
      /** Abre a página daqui na janela principal. */
      abrirAPagina() {
        const { alvo } = agora.current;
        if (alvo) void perguntar("abrir-a-pagina", { alvo }).catch(() => {});
      },
    };
  }, [mudar]);

  useEffect(() => {
    const c = abrirOCorreio(canal, { aoSerChamado: () => void acoes.chegar(false), aoAtrasar: acoes.aoAtrasar, ...(prazo ? { prazo } : {}) });
    correio.current = c;
    void acoes.chegar(true);
    return () => {
      c.desligar();
      if (correio.current === c) correio.current = null;
    };
  }, [canal, acoes, prazo]);

  /** Está sendo salvo agora: ainda não é "não salva". */
  const indoAgora = useCallback((codigo: string) => aCaminho.current.has(codigo), []);
  return { ...estado, acoes, foco, indoAgora };
}
