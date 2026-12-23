// A lista do "@" e a do ";" (R6i): as obras que combinam com o que foi digitado, embaixo do cursor, na peça `Menu`
// (a mesma lista do campo com lista, como a "/"). Primeiro as obras do trabalho, depois as da biblioteca (com a marca
// da estante); "Nova obra" é sempre a última linha; no pé, como a citação sai na norma e as teclas.
// O estado e as teclas continuam em arroba.ts (ControleDoArroba); aqui só se desenha.

import { useMemo, useSyncExternalStore } from "react";
import type { Citacao } from "../documento/modelo";
import { acrescentarObra } from "../citacoes/leve";
import { citacaoDoTrecho } from "../citacoes/trecho";
import { citacaoRapida } from "../citacoes/rapida";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";
import { nomeNaLista, resumoDaReferencia } from "../referencias/lista";
import { resumosComDistintivo } from "../referencias/distintivo";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { Teclas, type DicaDeTecla } from "../pecas/Teclas";
import { naLinha } from "../pecas/posicao";
import { ControleDoArroba, formaDoNomeDigitado, MAXIMO_DA_BIBLIOTECA, type EstadoDoArroba, type ItemDoArroba } from "./arroba";
import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
import { useListaLigadaAoCampo } from "./lista-ligada-ao-campo";
import type { TrechoAnotado } from "./usar-trecho";

/** O endereço sem o "https://", cortado para caber na linha da lista. */
const enderecoCurto = (e: string) => {
  const limpo = e.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return limpo.length > 48 ? `${limpo.slice(0, 47)}…` : limpo;
};

const rotuloDoIdentificador = (i: Extract<ItemDoArroba, { tipo: "identificador" }>) => {
  if (i.existente) {
    const r = resumoDaReferencia(i.existente);
    return `Citar ${r.autores} (${r.ano}), já no trabalho`;
  }
  return i.colado.tipo === "doi" ? `Cadastrar e citar o DOI ${i.colado.doi}` : i.colado.tipo === "isbn" ? `Cadastrar e citar o ISBN ${i.colado.isbn}` : `Cadastrar e citar a página ${enderecoCurto(i.colado.endereco)}`;
};

/** O id que a linha tem no menu (a lista aponta para ele enquanto a linha está marcada). */
export const idDaLinhaDoArroba = (item: ItemDoArroba | undefined, i: number): string => (item?.tipo === "obra" ? `obra-${item.daBiblioteca ? "b-" : ""}${item.referencia.id}` : item?.tipo === "trecho" ? `trecho-${item.anotado.codigo}` : `${item?.tipo ?? "x"}-${i}`);

/** O começo do trecho, numa linha. */
const comecoDoTrecho = (t: TrechoAnotado) => {
  const letras = t.texto.map((x) => x.texto).join("").replace(/\s+/g, " ").trim();
  return letras.length > 120 ? `${letras.slice(0, 120)}…` : letras;
};

/** A busca do "@" é o nome completo de quem escreveu a obra escolhida (5g-2): o Shift+Enter põe o nome como foi digitado. */
function nomeCompletoDigitado(estado: EstadoDoArroba): boolean {
  const item = estado.itens[estado.selecionado];
  return item?.tipo === "obra" && !!formaDoNomeDigitado(item.referencia, estado.consulta.busca);
}

function previaDoMarcado(
  item: Extract<ItemDoArroba, { tipo: "obra" }>,
  localizador: Parameters<typeof citacaoRapida>[1],
  depois: string | undefined,
  previa?: PreviaDaCitacao,
  base?: Citacao | null,
  soOAno = false,
) {
  // No ";": como a citação fica com a obra acrescentada.
  if (base) {
    const nova = acrescentarObra(base, item.referencia.id, localizador, depois);
    return nova.ok ? (previa?.(nova.citacao) ?? null) : null;
  }
  return previa?.(citacaoRapida(item.referencia.id, localizador, soOAno, soOAno ? "só o ano" : undefined, depois)) ?? null;
}

/** "NA NORMA · ABNT" e a citação como vai sair, já com a página: só da obra marcada. */
function NaNorma({ estado, nomeDaNorma, previa, referenciaDaNota }: { estado: EstadoDoArroba; nomeDaNorma?: string; previa?: PreviaDaCitacao; referenciaDaNota?: ReferenciasDasNotas }) {
  const item = estado.itens[estado.selecionado];
  const obra = item?.tipo === "obra" ? item : null;
  // Uma obra só da biblioteca ainda não está no trabalho: o motor não a conhece, e a citação não se mostra até ela entrar.
  const montada = usePrevia(
    () => (obra && !obra.daBiblioteca ? previaDoMarcado(obra, estado.consulta.localizador, estado.consulta.depois, previa, estado.base, estado.soOAno) : null),
    obra ? JSON.stringify([obra.referencia.id, estado.consulta.localizador, estado.consulta.depois, estado.base, estado.soOAno]) : "",
  );
  if (!obra) return null;
  if (obra.daBiblioteca) return <p className="arroba-aviso">Está na sua biblioteca. Ao citar, a obra entra neste trabalho.</p>;
  return (
    <div className="arroba-na-norma">
      <span className="arroba-na-norma__rotulo">Na norma{nomeDaNorma ? ` · ${nomeDaNorma}` : ""}</span>
      {montada ? <PedacosDaCitacao pedacos={chamadaComANota(montada, referenciaDaNota)} /> : null}
    </div>
  );
}

/** Uma citação da pilha: todas ocupam o mesmo lugar, e só a da linha escolhida se vê. */
function NaPilha({ citacao, aVista, previa, referenciaDaNota }: { citacao: Citacao; aVista: boolean; previa?: PreviaDaCitacao; referenciaDaNota?: ReferenciasDasNotas }) {
  const montada = usePrevia(() => previa?.(citacao) ?? null, JSON.stringify(citacao));
  return (
    <span data-escondida={aVista ? undefined : ""} aria-hidden={aVista ? undefined : true}>
      {montada ? <PedacosDaCitacao pedacos={chamadaComANota(montada, referenciaDaNota)} /> : null}
    </span>
  );
}

/**
 * O pé quando a obra escolhida tem trechos anotados (R15d): a citação e, na linha do rótulo, como o trecho entra. A lista não muda de
 * altura ao passar de uma linha a outra: as citações da obra e dos trechos dela dividem o mesmo lugar, do tamanho da mais comprida.
 */
function NaNormaComTrechos({ estado, controle, nomeDaNorma, previa, referenciaDaNota }: { estado: EstadoDoArroba; controle: ControleDoArroba; nomeDaNorma?: string; previa?: PreviaDaCitacao; referenciaDaNota?: ReferenciasDasNotas }) {
  const primeiro = estado.itens.findIndex((i) => i.tipo === "trecho");
  const dona = estado.itens[primeiro - 1];
  const escolhido = estado.itens[estado.selecionado];
  const citacoes = new Map<string, Citacao>();
  const chaveDe = (item: ItemDoArroba | undefined): string | null => {
    if (item?.tipo !== "obra" && item?.tipo !== "trecho") return null;
    const { localizador, depois } = estado.consulta;
    const c = item.tipo === "trecho" ? citacaoDoTrecho(item.anotado.trecho, item.anotado.trecho.texto) : citacaoRapida(item.referencia.id, localizador, false, undefined, depois);
    const chave = JSON.stringify(c);
    citacoes.set(chave, c);
    return chave;
  };
  const chaves = [dona, ...estado.itens.filter((i) => i.tipo === "trecho")].map(chaveDe);
  const agora = chaveDe(escolhido);
  const daBiblioteca = dona?.tipo === "obra" && !!dona.daBiblioteca;
  return (
    <div className="arroba-na-norma">
      <span className="arroba-na-norma__linha">
        <span className="arroba-na-norma__rotulo">Na norma{nomeDaNorma ? ` · ${nomeDaNorma}` : ""}</span>
        {escolhido?.tipo === "trecho" ? <span className="arroba-na-norma__como">{controle.entraComoLonga(escolhido.anotado.trecho) ? "Entra como citação longa" : "Entra na frase, entre aspas"}</span> : null}
      </span>
      {daBiblioteca ? (
        <span className="arroba-na-norma__como">Está na sua biblioteca. Ao citar, a obra entra neste trabalho.</span>
      ) : (
        <span className="arroba-na-norma__pilha">
          {[...new Set([...chaves, agora])].map((k) => (k ? <NaPilha key={k} citacao={citacoes.get(k)!} aVista={k === agora} {...(previa ? { previa } : {})} {...(referenciaDaNota ? { referenciaDaNota } : {})} /> : null))}
        </span>
      )}
    </div>
  );
}

/** As linhas do menu: o que o controle tem, na ordem dele. Só as do tipo "obra" têm grupo. */
function itensDoMenu(estado: EstadoDoArroba, controle: ControleDoArroba, todasAsObras: ReturnType<typeof resumosComDistintivo>): ItemDoMenu[] {
  const saida: ItemDoMenu[] = [];
  let grupo: "trabalho" | "biblioteca" | null = null;
  let nosTrechos = false;
  estado.itens.forEach((item, i) => {
    if (item.tipo === "restantes" || item.tipo === "janela") return;
    const id = idDaLinhaDoArroba(item, i);
    const naSeta = { naSeta: i === estado.selecionado };
    if (item.tipo === "trecho") {
      if (!nosTrechos) saida.push({ tipo: "grupo", id: "grupo-trechos", rotulo: "Trechos anotados" });
      nosTrechos = true;
      saida.push({ tipo: "item", id, rotulo: comecoDoTrecho(item.anotado.trecho), detalhe: item.anotado.onde, ...naSeta, aoEscolher: () => controle.confirmar(i) });
      return;
    }
    if (item.tipo === "obra") {
      const quando: "trabalho" | "biblioteca" = item.daBiblioteca ? "biblioteca" : "trabalho";
      if (quando !== grupo) {
        saida.push({ tipo: "grupo", id: `grupo-${quando}`, rotulo: quando === "trabalho" ? "Neste trabalho" : "Na biblioteca" });
        grupo = quando;
      } else if (nosTrechos) {
        // As outras obras do grupo, depois dos trechos da escolhida.
        saida.push({ tipo: "separador", id: "separador-dos-trechos" });
      }
      nosTrechos = false;
      const r = todasAsObras.get(item.referencia.id) ?? { autores: item.resumo.autores, ano: item.resumo.ano, titulo: item.resumo.titulo, pista: "" };
      // A obra sem autor aparece pelo título, com "sem autor" embaixo, como na coluna Referências (R8e; R9b, W15).
      const nome = nomeNaLista(item.referencia, r);
      saida.push({
        tipo: "item",
        id,
        forte: nome.nome,
        rotulo: `(${r.ano})${r.pista ? ` · ${r.pista}` : ""}`,
        detalhe: nome.embaixo,
        ...(item.daBiblioteca ? { marca: "biblioteca" as const, marcaDica: "Está na sua biblioteca; ao citar, entra neste trabalho" } : {}),
        ...naSeta,
        aoEscolher: () => controle.confirmar(i),
      });
      return;
    }
    if (item.tipo === "identificador") {
      saida.push({ tipo: "item", id, rotulo: rotuloDoIdentificador(item), icone: "novo", ...naSeta, aoEscolher: () => controle.confirmar(i) });
      return;
    }
    // "cadastrar": a última linha, depois de um traço.
    if (saida.length) saida.push({ tipo: "separador", id: "separador-nova" });
    saida.push({ tipo: "item", id, rotulo: "Nova obra", icone: "novo", ...naSeta, aoEscolher: () => controle.confirmar(i) });
  });
  return saida;
}

export function ListaDoArroba({ controle, previa, referenciaDaNota, nomeDaNorma }: { controle: ControleDoArroba; previa?: PreviaDaCitacao; referenciaDaNota?: ReferenciasDasNotas; nomeDaNorma?: string }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const aberta = estado.aberta && !!estado.posicao;
  const { idDaLista } = useListaLigadaAoCampo(aberta, estado.itens.length ? estado.selecionado : -1, (lista, i) => `${lista}-${idDaLinhaDoArroba(estado.itens[i], i)}`);
  const ancora = useMemo(() => (estado.posicao ? naLinha(estado.posicao) : null), [estado.posicao]);
  const distintivos = useMemo(() => {
    const obras = estado.itens.flatMap((i) => (i.tipo === "obra" ? [i.referencia] : []));
    // O universo é o que aparece na lista mais as obras do trabalho e da biblioteca: o mesmo sobrenome em qualquer uma pede a inicial.
    const universo = [...controle.lerReferencias(), ...controle.lerBiblioteca().map((o) => o.obra)];
    return resumosComDistintivo(obras, universo, controle.lerAnosComLetra());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.itens]);
  if (!aberta || !ancora) return null;

  const haObras = estado.itens.some((i) => i.tipo === "obra" || i.tipo === "identificador");
  const restantes = estado.itens.find((i): i is Extract<ItemDoArroba, { tipo: "restantes" }> => i.tipo === "restantes");
  const itens = itensDoMenu(estado, controle, distintivos);
  // Só o que a pessoa não adivinha (R11d): as setas, o Enter que só escolhe e o Esc ficam sem dica.
  const dicas: DicaDeTecla[] =
    // Sem nenhuma obra na lista não há o que inserir: as teclas somem (R14c).
    controle.modo === "outra-obra" || !estado.itens.some((i) => i.tipo === "obra")
      ? []
      : estado.itens[estado.selecionado]?.tipo === "trecho"
        ? [["Enter", "usar no texto"]]
        : estado.soOAno
          ? [["Enter", "inserir só o ano"]]
          : [["Enter", "inserir"], [["Shift", "Enter"], nomeCompletoDigitado(estado) ? "nome completo no texto" : "autor na frase"], ["-@", "só o ano"]];
  // O pé (e o traço dele) só existe quando tem o que mostrar.
  const temTrechos = estado.itens.some((i) => i.tipo === "trecho");
  const temNaNorma = temTrechos || estado.itens[estado.selecionado]?.tipo === "obra";
  const rodape =
    !haObras || restantes || temNaNorma || dicas.length ? (
      <>
        {!haObras ? (
          <p className="arroba-aviso">{estado.totalDeObras === 0 && controle.lerBiblioteca().length === 0 ? "Você ainda não cadastrou nenhuma obra." : "Nenhuma obra com esse nome. Continue escrevendo para seguir como texto."}</p>
        ) : null}
        {restantes ? <p className="arroba-aviso">e mais {restantes.quantas}: continue digitando para achar a obra</p> : null}
        {temTrechos ? (
          <NaNormaComTrechos estado={estado} controle={controle} nomeDaNorma={nomeDaNorma} previa={previa} referenciaDaNota={referenciaDaNota} />
        ) : (
          <NaNorma estado={estado} nomeDaNorma={nomeDaNorma} previa={previa} referenciaDaNota={referenciaDaNota} />
        )}
        <Teclas dicas={dicas} />
      </>
    ) : undefined;
  return (
    <Menu
      papel="lista"
      id={idDaLista}
      rotulo={controle.modo === "outra-obra" ? "Acrescentar outra obra à citação" : "Citar uma obra"}
      itens={itens}
      ancora={ancora}
      aoFechar={() => controle.fechar()}
      largura={452}
      escolhaNoTexto
      rodape={rodape}
    />
  );
}

export { MAXIMO_DA_BIBLIOTECA };
