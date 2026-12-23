// O que o pop-up "Anotar lendo" sabe e faz (R15e), sem o desenho: de onde se anota, o que está escrito, o "Também em", salvar,
// desfazer e descartar. Ele não grava anotações: manda à janela principal e espera a resposta (conversa.ts).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { lerLocalizador, textoDoLocalizador } from "../../citacoes/localizador";
import type { Localizador } from "../../documento/referencias";
import { novoCodigo, type TextoDaAnotacao } from "../modelo";
import { abrirOCorreio, chaveDoAlvo, type Abertura, type AlvoDoPopUp, type AnotacaoMandada, type Canal, type Correio, type Ficha, type ListaDaTroca, type TrabalhoDoPopUp } from "./conversa";
import { guardarRascunho, guardarUltimoAlvo, lembrarTambemEm, lerRascunhos, lerUltimoAlvo, rascunhoDe, tambemEmDaObra, temAlgo, tirarRascunho, type Rascunho, type TambemEm } from "./rascunhos";

export type Aviso = { tipo: "salva" | "descartada"; texto: string; rascunho: Rascunho; tambem: TambemEm | null };
/** O que o cartão mostra embaixo do nome. */
export type Vendo = "anotacao" | "obras" | "trabalhos";
/** Onde o cursor deve ficar depois da próxima troca de tela. */
export type Foco = "campo" | "pagina" | "comentario" | "busca" | "pastilha";

export interface EstadoDoPopUp {
  /** Já se sabe o que mostrar. */
  pronto: boolean;
  alvo: AlvoDoPopUp | null;
  ficha: Ficha | null;
  r: Rascunho;
  tambem: TambemEm | null;
  aberto: boolean;
  /** Aberto sem o mouse em cima: fica assim até ele entrar uma vez. */
  seguro: boolean;
  vendo: Vendo;
  lista: ListaDaTroca | null;
  aviso: Aviso | null;
  salvando: boolean;
  erro: string | null;
  erroDaPagina: string | null;
}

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
const comP = (l: Localizador | undefined) => (l ? (l.tipo === "pagina" ? `p. ${l.valor}` : textoDoLocalizador(l)) : "");
const motivo = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function useOPopUp(canal: Canal, prazo?: number) {
  const [estado, setEstado] = useState<EstadoDoPopUp>(() => ({
    pronto: false,
    alvo: null,
    ficha: null,
    r: novo(null),
    tambem: null,
    aberto: true,
    seguro: true,
    vendo: "anotacao",
    lista: null,
    aviso: null,
    salvando: false,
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
  const correio = useRef<Correio | null>(null);

  const acoes = useMemo(() => {
    const perguntar: Correio["perguntar"] = (nome, dados) => (correio.current ? correio.current.perguntar(nome, dados) : Promise.reject(new Error("o pop-up fechou")));

    const tambemDe = (f: Ficha): TambemEm | null =>
      f.alvo.tipo === "obra" ? tambemEmDaObra(f.alvo.obra.codigo, f.trabalhos, escolhidas.current.has(f.alvo.obra.codigo) ? null : deOnde.current) : null;

    /** Os nomes de hoje, a última página e os trabalhos. `false`: a página não existe mais. */
    const buscarAFicha = async (): Promise<boolean> => {
      const alvo = agora.current.alvo;
      if (!alvo) return true;
      const ficha = await perguntar("ficha", { alvo }).catch(() => undefined);
      if (ficha === undefined || !agora.current.alvo || chaveDoAlvo(agora.current.alvo) !== chaveDoAlvo(alvo)) return true;
      if (!ficha) {
        mudar({ alvo: null, ficha: null, tambem: null });
        if (agora.current.aberto) verAsObras();
        return false;
      }
      const { r } = agora.current;
      // A obra pode ter sido juntada a outra, ou a página, ligada a uma.
      const deLa = { ...r, alvo: ficha.alvo };
      if (chaveDoAlvo(ficha.alvo) !== chaveDoAlvo(alvo) && temAlgo(r)) guardarRascunho(deLa);
      mudar({ alvo: ficha.alvo, ficha, r: deLa, tambem: tambemDe(ficha) });
      return true;
    };

    /** Passa a anotar noutro lugar. `levar`: o que está escrito vai junto; o que já havia escrito lá fica, e o de cá também. */
    const irPara = async (alvo: AlvoDoPopUp, levar: boolean) => {
      const { r, ficha } = agora.current;
      const deLa = rascunhoDe(alvo);
      const rascunho = deLa ?? (levar && temAlgo(r) ? { ...r, alvo, ...(r.mandado ? { mexido: true } : {}) } : novo(alvo));
      if (rascunho !== deLa && temAlgo(rascunho)) guardarRascunho(rascunho);
      guardarUltimoAlvo(alvo);
      const mesma = ficha && chaveDoAlvo(ficha.alvo) === chaveDoAlvo(alvo);
      mudar({ alvo, r: rascunho, ...(mesma ? {} : { ficha: null, tambem: null }), erro: null, erroDaPagina: null });
      return buscarAFicha();
    };

    const mexer = (p: Partial<Rascunho>) => {
      const { alvo, r: antes } = agora.current;
      let r = { ...antes, ...p, ...(antes.mandado ? { mexido: true } : {}) };
      if (!temAlgo(r)) {
        // Apagou tudo à mão: como descartar, sem aviso.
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

    const guardada = (r: Rascunho, a: AnotacaoMandada, alvo: AlvoDoPopUp) => {
      tirarRascunho(r.codigo);
      guardarUltimoAlvo(alvo);
      abrirAoSalvar.current = false;
      const { ficha, tambem } = agora.current;
      foco.current = "pastilha";
      mudar({
        alvo,
        r: novo(alvo),
        ficha: ficha && { ...ficha, alvo, ultimaPagina: a.localizador ?? ficha.ultimaPagina },
        aviso: { tipo: "salva", texto: ["Salvo", comP(a.localizador)].filter(Boolean).join(", "), rascunho: r, tambem },
        aberto: false,
        salvando: false,
        erro: null,
      });
      if (chaveDoAlvo(alvo) !== chaveDoAlvo(a.alvo)) void buscarAFicha();
    };

    const verAsObras = () => {
      foco.current = "busca";
      mudar({ aberto: true, vendo: "obras", aviso: null });
      perguntar("lista", {}).then(
        (lista) => mudar({ lista }),
        (e) => mudar({ erro: `Não consegui ver as obras: ${motivo(e)}.` }),
      );
    };

    const abrir = (onde: Foco | null = null) => {
      const { alvo, aviso } = agora.current;
      if (!alvo) {
        verAsObras();
        if (!onde) foco.current = null;
        return;
      }
      foco.current = onde;
      mudar({ aberto: true, vendo: "anotacao", ...(aviso ? { aviso: null } : {}) });
      void buscarAFicha();
    };

    return {
      /** A janela principal abriu o pop-up, ou o chamou de novo. */
      async chegar(primeira: boolean) {
        let abertura: Abertura | null = null;
        let erro: string | null = null;
        try {
          const rascunhos = lerRascunhos().flatMap((r) => (r.mandado && !r.mexido ? [r.mandado] : []));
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
        mudar({ aberto: true, seguro: true, vendo: "anotacao", aviso: null, salvando: false });
        if (alvo) {
          const existe = await irPara(alvo, false);
          foco.current = "campo";
          if (existe) mudar({ pronto: true, erro });
        } else mudar({ alvo: null, ficha: null, tambem: null, r: novo(null) });
        if (!agora.current.alvo) {
          verAsObras();
          mudar({ pronto: true, erro });
        }
      },

      aoAtrasar(nome: string, dados: unknown, valor: unknown) {
        const { r, salvando } = agora.current;
        const [d, v] = [dados as { anotacao?: AnotacaoMandada }, valor as { ok?: boolean; alvo?: AlvoDoPopUp } | null];
        if (nome === "salvar" && v?.ok && v.alvo && d.anotacao?.codigo === r.codigo && r.mandado && !r.mexido && !salvando) guardada(r, d.anotacao, v.alvo);
      },

      abrir,
      recolher(comOFoco: boolean) {
        foco.current = comOFoco ? "pastilha" : null;
        // Um aviso de erro sem nada escrito já foi lido.
        mudar({ aberto: false, seguro: false, vendo: "anotacao", ...(temAlgo(agora.current.r) ? {} : { erro: null }) });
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
      async escolher(alvo: AlvoDoPopUp) {
        foco.current = "campo";
        // Ao trocar a lista pela linha de escrever, ele pode sair de baixo do mouse.
        mudar({ aberto: true, vendo: "anotacao", seguro: true });
        const existe = await irPara(alvo, true);
        if (existe && agora.current.r.tipo === "citacao") foco.current = "pagina";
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
      trocarOTipo: () => mexer({ tipo: agora.current.r.tipo === "citacao" ? "texto" : "citacao" }),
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

      async salvar() {
        const { alvo, r, tambem, salvando } = agora.current;
        if (salvando || !alvo || !temAlgo(r)) return;
        const l = r.tipo === "citacao" ? lerPagina(paginaDe(agora.current)) : { ok: true as const };
        if (!l.ok) {
          foco.current = "pagina";
          return mudar({ erroDaPagina: l.mensagem });
        }
        const comentario = aparar(r.comentario);
        const a: AnotacaoMandada = {
          codigo: r.codigo,
          alvo,
          tipo: r.tipo,
          texto: aparar(r.texto),
          ...("localizador" in l && l.localizador ? { localizador: l.localizador } : {}),
          ...(comentario.length ? { comentario } : {}),
          tambemEm: alvo.tipo === "obra" && tambem?.marcada ? tambem.trabalho : null,
        };
        const mandado: Rascunho = { ...r, pagina: r.tipo === "citacao" ? paginaDe(agora.current) : r.pagina, mandado: a, mexido: false };
        guardarRascunho(mandado);
        mudar({ r: mandado, salvando: true, erro: null });
        const resposta = await perguntar("salvar", { anotacao: a, abrir: abrirAoSalvar.current }).catch((e) => ({ ok: false as const, motivo: motivo(e) }));
        const depois = agora.current.r;
        // Enquanto se salvava, o pop-up foi para outra obra.
        if (depois.codigo !== r.codigo) {
          if (resposta.ok) tirarRascunho(r.codigo);
          return mudar({ salvando: false });
        }
        if (!resposta.ok) return mudar({ salvando: false, erro: `Não foi salva: ${resposta.motivo.replace(/\.$/, "")}.` });
        // O que se escreveu enquanto se salvava continua aqui, e "Salvar" o põe no lugar do que foi.
        if (depois.mexido) return mudar({ salvando: false });
        guardada(depois, a, resposta.alvo);
      },

      descartar() {
        const { alvo, r, tambem } = agora.current;
        if (!temAlgo(r)) return;
        tirarRascunho(r.codigo);
        if (r.mandado) void perguntar("desfazer", { codigo: r.codigo }).catch(() => {});
        foco.current = "pastilha";
        mudar({ r: novo(alvo), aviso: { tipo: "descartada", texto: "Descartada", rascunho: r, tambem }, aberto: false, erro: null, erroDaPagina: null });
      },

      async desfazer() {
        const { aviso, alvo } = agora.current;
        if (!aviso || !alvo) return;
        const voltar = () => {
          const { mandado: _m, mexido: _x, ...resto } = aviso.rascunho;
          const r: Rascunho = { ...resto, alvo, codigo: novoCodigo("a") };
          guardarRascunho(r);
          foco.current = "campo";
          mudar({ r, tambem: aviso.tambem, aviso: null, aberto: true, vendo: "anotacao", erro: null });
          void buscarAFicha();
        };
        if (aviso.tipo === "descartada") return voltar();
        const resposta = await perguntar("desfazer", { codigo: aviso.rascunho.codigo }).catch((e) => ({ ok: false, motivo: motivo(e) }));
        if (agora.current.aviso !== aviso && agora.current.aviso) return;
        if (resposta.ok && !temAlgo(agora.current.r)) voltar();
        else if (!resposta.ok) mudar({ aberto: true, aviso: null, erro: "Não consegui desfazer: a anotação continua na página." });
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

  return { ...estado, acoes, foco };
}
