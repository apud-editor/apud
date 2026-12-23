// O que a aba Anotações lê (R15c): as páginas, a Biblioteca e os trabalhos da pasta, juntos. A tela acompanha as três lojas.

import { useEffect, useMemo, useReducer, useState } from "react";
import { listaDosTrabalhos, type LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import { bibliotecaDaPessoa, type LojaDaBiblioteca } from "../../biblioteca/guardada";
import { usoDasObras, type UsoDaObra } from "../../telas/obras/lista-da-biblioteca";
import { ouvirOsNomes } from "../../telas/trabalhos/renomear";
import { useBibliotecaDaPessoa } from "../../telas/use-biblioteca-da-pessoa";
import { codigoDeHoje } from "../contas";
import { anotacoesDaPessoa, type EstadoDasAnotacoes, type LojaDasAnotacoes } from "../guardada";
import type { DonoDaPagina } from "../modelo";
import { nomesDasObras, type DadosDaLista } from "./lista";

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

export function useDadosDasAnotacoes({ loja, biblioteca: lojaDaBiblioteca, lerTrabalhos }: Fontes): DadosDasAnotacoes {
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

  const [trabalhos, setTrabalhos] = useState<LinhaDoPainel[] | null>(null);
  const [pastaLida, setPastaLida] = useState(false);
  const [releitura, relerOsTrabalhos] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (linhas) => {
        if (!vivo) return;
        setTrabalhos(linhas);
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
