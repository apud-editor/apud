// O que a aba Anotações lê (R15c): as páginas, a Biblioteca e os trabalhos da pasta, juntos. A tela acompanha as três lojas.

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { listaDosTrabalhos, type LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { bibliotecaDaPessoa, type LojaDaBiblioteca } from "../../biblioteca/guardada";
import { usoDasObras, type UsoDaObra } from "../../telas/obras/lista-da-biblioteca";
import { ouvirOsNomes } from "../../telas/trabalhos/renomear";
import { useBibliotecaDaPessoa } from "../../telas/use-biblioteca-da-pessoa";
import { avisar } from "../../pecas/Aviso";
import { codigoDeHoje, paginaDoTrabalho } from "../contas";
import { anotacoesDaPessoa, type EstadoDasAnotacoes, type LojaDasAnotacoes } from "../guardada";
import type { DonoDaPagina } from "../modelo";
import { paginaDaObra } from "../mudancas";
import type { TrabalhoAberto } from "../usar";
import { nomesDasObras, type Alvo, type DadosDaLista } from "./lista";

export interface Fontes {
  loja: LojaDasAnotacoes;
  biblioteca: LojaDaBiblioteca;
  lerTrabalhos: () => Promise<LinhaDoPainel[]>;
}
export const FONTES: Fontes = { loja: anotacoesDaPessoa, biblioteca: bibliotecaDaPessoa, lerTrabalhos: () => listaDosTrabalhos.linhas() };

export interface DadosDasAnotacoes extends DadosDaLista {
  loja: LojaDasAnotacoes;
  estado: EstadoDasAnotacoes | null;
  /** Os trabalhos que usam cada obra, pelo código dela. Nulo enquanto não se sabe. */
  uso: ReadonlyMap<string, readonly UsoDaObra[]> | null;
  deHoje: (obra: string) => string;
  /** A pasta já foi lida, ou não abriu: não há mais o que esperar dela. */
  pastaLida: boolean;
  relerOsTrabalhos: () => void;
  /** Tenta de novo a pasta das anotações que não abriu. */
  tentarDeNovo: () => void;
}

const NENHUMA: DadosDaLista["anotacoes"] = new Map();

export const donoDoTrabalho = (t: LinhaDoPainel): DonoDaPagina | null => (t.trabalho ? { tipo: "trabalho", criadoEm: t.trabalho.criadoEm, arquivo: t.arquivo, nome: t.trabalho.nome } : null);

/** A lista da pasta com o trabalho aberto como ele está na tela. `lidoComo`: o arquivo dele quando a pasta foi lida. */
function comOAberto(linhas: readonly LinhaDoPainel[], { arquivo, nome, criadoEm, referencias, modelo, ajustes }: TrabalhoAberto, lidoComo: string | null): LinhaDoPainel[] {
  const dele = linhas.find((l) => l.arquivo === arquivo) ?? linhas.find((l) => l.arquivo === lidoComo && l.trabalho?.criadoEm === criadoEm);
  const resumo = dele?.trabalho ?? { modificadoEm: criadoEm, tipo: "artigo" as const, obrasTravadas: false, capa: false };
  // Nenhum foi usado depois dele.
  const linha: LinhaDoPainel = { modificado: Infinity, arquivo, trabalho: { ...resumo, nome, criadoEm, referencias: [...referencias], modelo, ajustes } };
  return dele ? linhas.map((l) => (l === dele ? linha : l)) : [linha, ...linhas];
}

/** `aberto`: no editor de trabalhos, o trabalho como está na tela, e não como está no arquivo. */
export function useDadosDasAnotacoes({ loja, biblioteca: lojaDaBiblioteca, lerTrabalhos }: Fontes, aberto?: TrabalhoAberto): DadosDasAnotacoes {
  const [, atualizar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let vivo = true;
    void loja.carregar().then(() => vivo && atualizar());
    const parar = loja.ouvir(atualizar);
    return () => {
      vivo = false;
      parar();
    };
  }, [loja]);
  const { biblioteca } = useBibliotecaDaPessoa(lojaDaBiblioteca);

  const [daPasta, setDaPasta] = useState<{ linhas: LinhaDoPainel[]; lidoComo: string | null } | null>(null);
  const abertoAgora = useRef(aberto);
  abertoAgora.current = aberto;
  const [pastaLida, setPastaLida] = useState(false);
  const [releitura, relerOsTrabalhos] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (linhas) => {
        if (!vivo) return;
        setDaPasta({ linhas, lidoComo: abertoAgora.current?.arquivo ?? null });
        setPastaLida(true);
        void loja.carregar().then(() => loja.acertarComOsTrabalhos(linhas.flatMap((l) => (l.trabalho ? [{ arquivo: l.arquivo, criadoEm: l.trabalho.criadoEm, nome: l.trabalho.nome }] : []))));
      },
      // A pasta não abriu: os nomes são os guardados, e não se diz que um trabalho não está nela.
      () => vivo && setPastaLida(true),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releitura]);
  useEffect(() => ouvirOsNomes(() => relerOsTrabalhos()), []);

  const trabalhos = useMemo(
    () => (aberto ? comOAberto(daPasta?.linhas ?? [], aberto, daPasta?.lidoComo ?? null) : (daPasta?.linhas ?? null)),
    // o que o trabalho aberto diz, e não o objeto que o traz
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [daPasta, aberto?.arquivo, aberto?.nome, aberto?.criadoEm, aberto?.referencias, aberto?.modelo, aberto?.ajustes],
  );

  const deHoje = useMemo(() => codigoDeHoje(biblioteca), [biblioteca]);
  const chamar = useMemo(() => nomesDasObras(biblioteca), [biblioteca]);
  const uso = useMemo(() => {
    if (!biblioteca || !trabalhos) return null;
    const comNome = trabalhos.flatMap((t): TrabalhoDaPasta[] => (t.trabalho ? [{ arquivo: t.arquivo, nome: t.trabalho.nome, criadoEm: t.trabalho.criadoEm, referencias: t.trabalho.referencias }] : []));
    return usoDasObras(biblioteca, comNome);
  }, [biblioteca, trabalhos]);
  const [tentarDeNovo] = useState(() => () => void loja.carregar().then(atualizar));
  const anotacoes = loja.atual() ?? NENHUMA;
  const problemas = loja.problemas();
  const estado = loja.estado();
  return useMemo(
    () => ({ loja, estado, anotacoes, problemas, biblioteca, trabalhos, chamar, uso, deHoje, pastaLida, relerOsTrabalhos, tentarDeNovo }),
    [loja, estado, anotacoes, problemas, biblioteca, trabalhos, chamar, uso, deHoje, pastaLida, tentarDeNovo],
  );
}

/** A página que já existe de um dono, ou uma que ainda vai nascer. */
export function alvoDoDono(d: DadosDasAnotacoes, dono: DonoDaPagina): Alvo {
  if (dono.tipo === "obra") {
    const p = paginaDaObra(d.anotacoes, dono.obra.codigo, d.deHoje);
    if (p) return { tipo: "pagina", codigo: p.codigo };
    const problema = d.problemas.find((x) => x.obra !== undefined && d.deHoje(x.obra) === d.deHoje(dono.obra.codigo));
    if (problema) return { tipo: "problema", arquivo: problema.arquivo };
  }
  if (dono.tipo === "trabalho") {
    const p = paginaDoTrabalho(d.anotacoes, dono.arquivo, d.trabalhos ?? []);
    if (p) return { tipo: "pagina", codigo: p.codigo };
  }
  return { tipo: "nova", dono };
}

/** O erro de gravação de que já se avisou. */
let avisado: string | null = null;
export const esquecerOErroAvisado = () => void (avisado = null);

/** Avisa, uma vez, que as anotações não foram para o disco. */
export function useAvisoDeNaoGravar(loja: LojaDasAnotacoes) {
  const erro = loja.erroAoGravar();
  useEffect(() => {
    if (erro && !avisado) avisar({ texto: `Não consegui salvar as anotações: ${erro}. O programa tenta de novo na próxima mudança.`, erro: true });
    avisado = erro;
  }, [erro]);
}
