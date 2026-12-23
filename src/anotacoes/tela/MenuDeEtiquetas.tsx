// O menu "Etiquetas" (R15g), o mesmo na Biblioteca, na página da obra e no cartão de "Selecionar": em cima "Buscar ou
// criar", embaixo as etiquetas com o ✓ nas das obras. Um clique põe ou tira e o menu continua aberto. Renomear e apagar
// ficam no fim da linha (F2 e Delete). Sem nenhuma etiqueta, sugere três, que só nascem depois de usadas.

import { useEffect, useReducer } from "react";
import { armazenamento, caminhoNaPasta, rodandoNoPrograma } from "../../arquivos/armazenamento";
import { avisar } from "../../pecas/Aviso";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { Ancora } from "../../pecas/useFlutuar";
import { ARQUIVO_DAS_ETIQUETAS } from "../arquivo";
import { apagarEtiqueta, desfazerEtiquetar, etiquetaComONome, etiquetar, nomeDeEtiqueta, obrasComEtiqueta, renomearEtiqueta, restaurarEtiqueta, tirarEtiqueta } from "../etiquetas";
import type { EstadoDasEtiquetas, LojaDasAnotacoes } from "../guardada";
import { anotacoesDaPessoa } from "../guardada";
import type { Etiqueta, Etiquetas } from "../modelo";

/** As três que o menu sugere antes da primeira etiqueta. */
export const SUGESTOES = ["para ler", "lendo", "lida"];

/** As etiquetas da loja, acompanhando as mudanças. Nulo antes de carregar. */
export function useEtiquetas(loja: LojaDasAnotacoes = anotacoesDaPessoa): EstadoDasEtiquetas | null {
  const [, mudou] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let vivo = true;
    void loja.carregar().then(() => vivo && mudou());
    const parar = loja.ouvir(mudou);
    return () => {
      vivo = false;
      parar();
    };
  }, [loja]);
  return loja.etiquetas();
}

/** As etiquetas que abriram, em ordem de nome; sem elas, vazio. */
export const listaDeEtiquetas = (e: EstadoDasEtiquetas | null): Etiqueta[] => (e?.tipo === "pronta" ? [...e.etiquetas.lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")) : []);

const chaveDoNome = (nome: string) => `e-${nome.trim().toLocaleLowerCase("pt-BR")}`;
const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

interface Props {
  ancora: Ancora;
  /** As obras que o menu etiqueta: uma, ou as escolhidas. */
  obras: readonly string[];
  /** Quais obras existem na Biblioteca (para a frase "saiu de N obras"). */
  existe?: (obra: string) => boolean;
  /** No "Selecionar": cada ação tem o seu "Desfazer". */
  comDesfazer?: boolean;
  aoFechar: () => void;
  loja?: LojaDasAnotacoes;
}

export function MenuDeEtiquetas({ ancora, obras, existe = () => true, comDesfazer, aoFechar, loja = anotacoesDaPessoa }: Props) {
  const estado = useEtiquetas(loja);

  if (estado?.tipo !== "pronta") {
    const itens: ItemDoMenu[] = [
      { tipo: "item", id: "motivo", rotulo: "As etiquetas não abriram", detalhe: estado?.erro ?? "Carregando…", detalheEmLinhas: true, manterAberto: true, aoEscolher: () => {} },
      ...(estado && rodandoNoPrograma ? [{ tipo: "item" as const, id: "pasta", rotulo: "Mostrar na pasta", icone: "mostrar-na-pasta" as const, aoEscolher: () => void mostrarNaPasta() }] : []),
    ];
    return <Menu rotulo="Etiquetas" itens={itens} ancora={ancora} largura={280} aoFechar={aoFechar} />;
  }

  const e = estado.etiquetas;
  const mudar = (f: (x: Etiquetas) => Etiquetas) => loja.mudarEtiquetas(f);
  const tem = (etiqueta: string, obra: string) => !!e.obras[obra]?.includes(etiqueta);

  const desfazer = (texto: string, volta: (x: Etiquetas) => Etiquetas) => avisar({ texto, acoes: [{ rotulo: "Desfazer", aoClicar: () => void mudar(volta) }] });

  const por = (nome: string) => {
    const antiga = etiquetaComONome(e, nome);
    const faltam = obras.filter((o) => !antiga || !tem(antiga.codigo, o));
    let codigo = antiga?.codigo;
    mudar((x) => {
      const depois = etiquetar(x, obras, nome);
      codigo = etiquetaComONome(depois, nome)?.codigo;
      return depois;
    });
    if (comDesfazer && codigo && faltam.length) {
      const feita = codigo;
      desfazer(`“${etiquetaComONome(e, nome)?.nome ?? nome.trim()}” entrou em ${plural(faltam.length)}.`, (x) => desfazerEtiquetar(x, feita, faltam, !antiga));
    }
  };

  const tirar = (etiqueta: Etiqueta) => {
    const tinham = obras.filter((o) => tem(etiqueta.codigo, o));
    mudar((x) => tirarEtiqueta(x, obras, etiqueta.codigo));
    if (comDesfazer) desfazer(`“${etiqueta.nome}” saiu de ${plural(tinham.length)}.`, (x) => restaurarEtiqueta(x, etiqueta, tinham));
  };

  const apagar = (etiqueta: Etiqueta) => {
    const tinham = obrasComEtiqueta(e, etiqueta.codigo);
    const vivas = tinham.filter(existe).length;
    mudar((x) => apagarEtiqueta(x, etiqueta.codigo));
    desfazer(vivas ? `“${etiqueta.nome}” saiu de ${plural(vivas)}.` : `“${etiqueta.nome}” foi apagada.`, (x) => restaurarEtiqueta(x, etiqueta, tinham));
  };

  const linha = (nome: string, etiqueta: Etiqueta | undefined): ItemDoMenu => {
    const quantas = etiqueta ? obras.filter((o) => tem(etiqueta.codigo, o)).length : 0;
    const todas = obras.length > 0 && quantas === obras.length;
    return {
      tipo: "item",
      id: chaveDoNome(nome),
      rotulo: nome,
      chave: true,
      manterAberto: true,
      marcado: todas ? true : quantas ? "mixed" : false,
      aoEscolher: () => (todas && etiqueta ? tirar(etiqueta) : por(nome)),
      ...(etiqueta ? { renomear: (novo: string) => void mudar((x) => renomearEtiqueta(x, etiqueta.codigo, novo)), apagar: () => apagar(etiqueta) } : {}),
    };
  };

  const daLista = listaDeEtiquetas(estado);
  const itens = daLista.length ? daLista.map((x) => linha(x.nome, x)) : SUGESTOES.map((n) => linha(n, undefined));
  return (
    <Menu
      rotulo="Etiquetas"
      itens={itens}
      ancora={ancora}
      largura={240}
      alturaMaxima={360}
      busca={{
        rotulo: "Buscar ou criar",
        criar: (texto) => {
          const nome = nomeDeEtiqueta(texto);
          if (!nome || etiquetaComONome(e, nome) || (!daLista.length && SUGESTOES.some((s) => chaveDoNome(s) === chaveDoNome(nome)))) return null;
          return { tipo: "item", id: "criar", rotulo: `Criar “${nome}”`, icone: "novo", manterAberto: true, aoEscolher: () => por(nome) };
        },
      }}
      aoFechar={aoFechar}
    />
  );
}

async function mostrarNaPasta() {
  try {
    await armazenamento.mostrarArquivo(caminhoNaPasta(await armazenamento.pasta(), `Arquivos do Apud/Anotações/${ARQUIVO_DAS_ETIQUETAS}`));
  } catch (e) {
    avisar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.`, erro: true });
  }
}
