// A lista de obras da gaveta Referências (R6i, M-27, M-47), refeita nas peças. É o "jeito B" da R3c: a obra é uma linha;
// clicar nela abre a obra no lugar, com a referência como sai na norma e as ações (Citar, Editar, ⋯); clicar de novo
// fecha; uma só aberta por vez. "Selecionar" põe um círculo em cada obra e, embaixo, o cartão das ações (Citar com várias
// obras faz uma citação só). Com Ctrl ou Shift, o clique na obra a escolhe sem abrir. O cadeado cinza, "faltam dados"
// e "só neste trabalho" são só marcas: o que travar faz é da R6j.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Referencia } from "../documento/modelo";
import type { MarcasDasObras } from "../referencias/marcas";
import { NOME_DA_MARCA, situacaoDaObra } from "../referencias/marcas";
import { avisoDeApagar, resumoDaReferencia } from "../referencias/lista";
import { oQueFaltaNaObra, obraSai, type DadoQueFalta } from "../referencias/faltam";
import type { ObraSemCitacao } from "../documento/modelo";
import type { PedacoDaLista } from "../citacoes/lista";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { ConfirmacaoDePerda } from "../pecas/Janela";
import { BotaoDeMenu, type ItemDoMenu } from "../pecas/Menu";
import { Etiqueta } from "../pecas/Etiqueta";
import Icone from "../pecas/Icone";
import { Selecionar } from "../pecas/Selecionar";
import { itensDoMenuDaObra } from "./menu-da-obra";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import { PedacosDaLista } from "./ListaDeReferenciasNoTexto";

interface Props {
  obras: Referencia[];
  /** Se está em "Selecionar" (o botão fica ao lado da busca, na Gaveta; R19c). */
  selecionando: boolean;
  aoMudarSelecao: (selecionando: boolean) => void;
  /** Se, com os filtros da lista, sobra alguma obra (sem nenhuma, não há o que selecionar). */
  aoSaberSeHaObras?: (ha: boolean) => void;
  /** O que vem depois da lista, rolando com ela (as escolhas do autor e a Biblioteca; R14c: só a lista rola). */
  depois?: ReactNode;
  /** O ano com a letra, das obras que a têm ("2025a"). */
  anos: Record<string, string>;
  citacoes: ReadonlyMap<string, number>;
  nosBlocos: ReadonlyMap<string, number>;
  marcas: MarcasDasObras;
  foraDaLista: string[];
  estilo?: EstiloDoFormulario;
  /** "Citar": a citação entra no texto, onde está o cursor; com várias obras, uma citação só. Sem isto, não há "Citar". */
  aoCitar?: (obras: Referencia[]) => void;
  aoEditar: (obra: Referencia) => void;
  /** A obra que começa aberta: a que acabou de fechar o formulário de edição (o foco volta ao "Editar" dela; R8a). */
  abertaInicial?: string | null;
  /**
   * Só as obras com a etiqueta "faltam dados" (R8f, linha 55: o "Ver" da janela Exportar). Uma linha no alto diz o
   * filtro, com "Mostrar todas", que o desfaz.
   */
  soAsQueFaltam?: { aoMostrarTodas: () => void };
  aoNovoCapitulo: (obra: Referencia) => void;
  aoMarcar?: (id: string, marca: ObraSemCitacao | null) => void;
  aoForaDaLista?: (id: string, fora: boolean) => void;
  aoApagar: (id: string) => void;
  /**
   * O cadeado (R6j, R3c): aberto na obra ligada, fecha com um clique (travar não pergunta); fechado, pede para destravar
   * (a tela mostra o que mudou na Biblioteca). Sem isto, a obra só mostra o cadeado da que já está travada.
   */
  aoTravar?: (id: string, travar: boolean) => void;
  /** O trabalho inteiro está travado: o cadeado de cada obra fica fechado, e destravar é o do alto da coluna. */
  trabalhoTravado?: boolean;
  /** "Pôr na biblioteca" (R6j): a obra "só neste trabalho" volta a ela. */
  aoPorNaBiblioteca?: (id: string) => void;
  /** "Ignorar os dados que faltam" (R11b), no ⋯ da obra com a etiqueta: o que falta agora, para marcar e dizer no aviso. */
  aoIgnorarOQueFalta?: (obra: Referencia, faltam: DadoQueFalta[]) => void;
  /** "Anotações", no ⋯ da obra (R15d): abre a página dela na coluna Anotações. */
  aoAbrirAnotacoes?: (id: string) => void;
}

/** A referência da obra como sai na lista do modelo (nula enquanto não chega, ou sem estilo). */
function useReferenciaPronta(obra: Referencia, estilo?: EstiloDoFormulario): PedacoDaLista[] | null {
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  useEffect(() => {
    if (!estilo) return;
    let viva = true;
    estilo.montar([obra]).then(
      ([pedacos]) => viva && setPronta(pedacos?.length ? pedacos : null),
      () => viva && setPronta(null),
    );
    return () => {
      viva = false;
    };
  }, [obra, estilo]);
  return pronta;
}

/**
 * As obras com a etiqueta "faltam dados", com o que falta em cada uma (a conta é assíncrona: o estilo do trabalho é quem diz
 * o que o modelo usa). A conta é a de src/referencias/faltam.ts (R11b): o que a pessoa mandou ignorar não conta.
 */
export function useFaltam(obras: Referencia[], estilo?: EstiloDoFormulario): ReadonlyMap<string, DadoQueFalta[]> {
  return useContaDasFaltas(obras, estilo).faltam;
}

/** A mesma conta, dizendo se já terminou para estas obras e este estilo (R19c: a Biblioteca só mostra o número depois). */
export function useContaDasFaltas(obras: Referencia[], estilo?: EstiloDoFormulario): { faltam: ReadonlyMap<string, DadoQueFalta[]>; contou: boolean } {
  const [faltam, setFaltam] = useState<ReadonlyMap<string, DadoQueFalta[]>>(new Map());
  const [contada, setContada] = useState<{ obras: Referencia[]; estilo: EstiloDoFormulario } | null>(null);
  useEffect(() => {
    if (!estilo) return setFaltam(new Map());
    let viva = true;
    Promise.all(obras.map((o) => oQueFaltaNaObra(o, estilo).then((c) => (c.faltam.some((d) => d.etiqueta) ? ([o.id, c.faltam] as const) : null)))).then(
      (pares) => {
        if (!viva) return;
        setFaltam(new Map(pares.filter((p): p is readonly [string, DadoQueFalta[]] => p !== null)));
        setContada({ obras, estilo });
      },
      () => viva && setFaltam(new Map()),
    );
    return () => {
      viva = false;
    };
  }, [obras, estilo]);
  return { faltam, contou: contada?.obras === obras && contada.estilo === estilo };
}

/** O cadeado da obra aberta (R6j): o que ele faz e como se chama. Nulo: a obra não se trava (sem ligação, ou só neste trabalho). */
function cadeadoDa(obra: Referencia, trabalhoTravado: boolean | undefined): { travada: boolean; nome: string } | null {
  if (!obra.biblioteca || obra.biblioteca.soNesteTrabalho) return null;
  if (trabalhoTravado) return null;
  return obra.biblioteca.travada ? { travada: true, nome: "Destravar a obra…" } : { travada: false, nome: "Travar a obra" };
}

/**
 * A coluna rola até a obra aberta caber inteira (R9b, W23): aberta no fim da lista, os botões (Citar, Editar, ⋯) ficavam
 * abaixo da borda. Rola só a área de conteúdo mais perto (a moldura nunca rola, R0a), e só o que falta: se a obra é mais
 * alta que a área, o alto dela fica à vista.
 */
export function rolarAteCaber(el: HTMLElement | null) {
  if (!el) return;
  let area = el.parentElement;
  while (area && !/(auto|scroll)/.test(getComputedStyle(area).overflowY)) area = area.parentElement;
  if (!area) return;
  const caixa = area.getBoundingClientRect();
  const obra = el.getBoundingClientRect();
  const falta = obra.bottom - caixa.bottom;
  const sobra = obra.top - caixa.top;
  if (falta > 0) area.scrollTop += Math.min(falta, sobra);
  else if (sobra < 0) area.scrollTop += sobra;
}

function ObraAberta({ obra, estilo, aoCitar, aoEditar, itensDoMais, cadeado, aoCadeado }: { obra: Referencia; estilo?: EstiloDoFormulario; aoCitar?: () => void; aoEditar: () => void; itensDoMais: ItemDoMenu[]; cadeado: { travada: boolean; nome: string } | null; aoCadeado?: () => void }) {
  const pronta = useReferenciaPronta(obra, estilo);
  const caixa = useRef<HTMLDivElement>(null);
  // Ao abrir, e de novo quando a referência chega (ela aumenta a altura do cartão).
  useLayoutEffect(() => rolarAteCaber(caixa.current?.closest("li") ?? caixa.current), [pronta]);
  return (
    <div className="obra-da-gaveta__aberta" ref={caixa}>
      {pronta ? (
        <p className="obra-da-gaveta__referencia">
          <PedacosDaLista pedacos={pronta} />
        </p>
      ) : null}
      <div className="obra-da-gaveta__acoes">
        {aoCitar && (
          <Botao variante="principal" altura={28} icone="citar" onClick={aoCitar}>
            Citar
          </Botao>
        )}
        <Botao altura={28} icone="renomear" data-editar-da-obra="" onClick={aoEditar}>
          Editar
        </Botao>
        {cadeado && aoCadeado ? <BotaoDeIcone nome={cadeado.nome} icone={cadeado.travada ? "travado" : "destravado"} altura={28} ligado={cadeado.travada} onClick={aoCadeado} /> : null}
        <BotaoDeMenu nome={`Mais ações de ${resumoDaReferencia(obra).titulo}`} itens={itensDoMais} />
      </div>
    </div>
  );
}

export default function ObrasDaGaveta({ obras: todas, selecionando, aoMudarSelecao, aoSaberSeHaObras, depois, anos, citacoes, nosBlocos, marcas, foraDaLista, estilo, aoCitar, aoEditar, aoNovoCapitulo, aoMarcar, aoForaDaLista, aoApagar, aoTravar, trabalhoTravado, aoPorNaBiblioteca, aoIgnorarOQueFalta, aoAbrirAnotacoes, abertaInicial, soAsQueFaltam }: Props) {
  const [aberta, setAberta] = useState<string | null>(abertaInicial ?? null);
  const [escolhidas, setEscolhidas] = useState<ReadonlySet<string>>(new Set());
  const [apagando, setApagando] = useState<string | null>(null);
  const faltam = useFaltam(todas, estilo);
  // O "Ver" do Exportar mostra só as que faltam dados e saem no que se exporta (R9b, W19: a "ainda não citada" não sai).
  const obras = useMemo(() => (soAsQueFaltam ? todas.filter((o) => faltam.has(o.id) && obraSai(o.id, citacoes, nosBlocos, marcas)) : todas), [todas, faltam, soAsQueFaltam, citacoes, nosBlocos, marcas]);
  const porId = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras]);

  const ha = obras.length > 0;
  useEffect(() => aoSaberSeHaObras?.(ha), [ha, aoSaberSeHaObras]);

  // Saiu do "Selecionar" (pelo botão ou pelo "Cancelar"): a escolha se esvazia; entrou: a obra aberta fecha.
  useEffect(() => {
    if (selecionando) setAberta(null);
    else setEscolhidas(new Set());
  }, [selecionando]);

  // Uma obra apagada ou que a busca escondeu sai da escolha.
  useEffect(() => {
    setEscolhidas((antes) => {
      const resto = new Set([...antes].filter((id) => porId.has(id)));
      return resto.size === antes.size ? antes : resto;
    });
  }, [porId]);

  const alternar = (id: string, marcada: boolean) =>
    setEscolhidas((antes) => {
      const novo = new Set(antes);
      if (marcada) novo.add(id);
      else novo.delete(id);
      return novo;
    });

  const sairDaEscolha = () => aoMudarSelecao(false);

  const citarEscolhidas = () => {
    const lista = obras.filter((o) => escolhidas.has(o.id));
    if (lista.length) aoCitar?.(lista);
    sairDaEscolha();
  };

  return (
    <div className="obras-da-gaveta">
      {soAsQueFaltam && (
        <p className="obras-da-gaveta__filtro" role="status">
          {obras.length === 0 ? "Nenhuma obra com dados faltando" : "Só as obras com dados faltando"}
          <Botao variante="quieto" altura={24} onClick={soAsQueFaltam.aoMostrarTodas}>
            Mostrar todas
          </Botao>
        </p>
      )}
      <div className="obras-da-gaveta__rolagem">
      <ul className="obras-da-gaveta__lista">
        {obras.map((r) => {
          const resumo = resumoDaReferencia(r);
          const vezes = citacoes.get(r.id) ?? 0;
          const estaAberta = aberta === r.id;
          const marca = vezes === 0 ? marcas[r.id] : null;
          const fora = vezes > 0 && foraDaLista.includes(r.id);
          const itensDoMais = itensDoMenuDaObra({
            ...(r.tipo === "livro" ? { aoNovoCapitulo: () => aoNovoCapitulo(r) } : {}),
            ...(aoMarcar && vezes === 0 ? { marca: { atual: marcas[r.id], aoMarcar: (m: ObraSemCitacao | null) => aoMarcar(r.id, m) } } : {}),
            ...(aoForaDaLista && vezes > 0 ? { foraDaLista: { fora: foraDaLista.includes(r.id), aoMudar: (f: boolean) => aoForaDaLista(r.id, f) } } : {}),
            ...(aoPorNaBiblioteca && r.biblioteca?.soNesteTrabalho ? { aoPorNaBiblioteca: () => aoPorNaBiblioteca(r.id) } : {}),
            ...(aoIgnorarOQueFalta && faltam.has(r.id) ? { aoIgnorarOQueFalta: () => aoIgnorarOQueFalta(r, faltam.get(r.id)!) } : {}),
            ...(aoAbrirAnotacoes ? { aoAbrirAnotacoes: () => aoAbrirAnotacoes(r.id) } : {}),
            aoApagar: () => setApagando(r.id),
            rotuloDeApagar: "Tirar deste trabalho…",
          }).flatMap((i): ItemDoMenu[] => {
            if (i.tipo === "separador") return [{ tipo: "separador", id: i.id }];
            if (i.tipo !== "acao") return [];
            return [{ tipo: "item", id: i.id, rotulo: i.rotulo, ...(i.perigo ? { perigoso: true } : {}), ...(i.desativado ? { desativado: true } : {}), ...(i.dica ? { dica: i.dica } : {}), aoEscolher: i.aoEscolher }];
          });
          return (
            <li key={r.id} className="obra-da-gaveta" data-aberta={estaAberta ? "" : undefined} data-escolhida={escolhidas.has(r.id) ? "" : undefined}>
              <div className="obra-da-gaveta__linha">
                {selecionando && <Selecionar nome={`Escolher ${resumo.autores} (${anos[r.id] ?? resumo.ano})`} marcado={escolhidas.has(r.id)} aoMudar={(m) => alternar(r.id, m)} />}
                <button
                  type="button"
                  className="obra-da-gaveta__resumo"
                  aria-expanded={estaAberta}
                  onClick={(ev) => {
                    // Ctrl ou Shift: escolhe a obra sem abri-la (e liga a escolha).
                    if ((ev.ctrlKey || ev.metaKey || ev.shiftKey) && aoCitar) {
                      aoMudarSelecao(true);
                      alternar(r.id, !escolhidas.has(r.id));
                      return;
                    }
                    if (selecionando) return alternar(r.id, !escolhidas.has(r.id));
                    setAberta(estaAberta ? null : r.id);
                  }}
                >
                  {r.autores.length === 0 ? (
                    // Sem autor (polimento da R6m-2): o título vai na frente, e "sem autor" fica como apoio, sem cara de erro.
                    <>
                      <span className="obra-da-gaveta__nome">
                        <b>{resumo.titulo}</b> ({anos[r.id] ?? resumo.ano})
                      </span>
                      <span className="obra-da-gaveta__apoio">sem autor</span>
                    </>
                  ) : (
                    <>
                      <span className="obra-da-gaveta__nome">
                        <b>{resumo.autores}</b> ({anos[r.id] ?? resumo.ano})
                      </span>
                      <span className="obra-da-gaveta__titulo">{resumo.titulo}</span>
                    </>
                  )}
                  <span className="obra-da-gaveta__apoio">
                    {resumo.tipo}
                    {situacaoDaObra(vezes, marcas[r.id], nosBlocos.get(r.id) ?? 0) ? ` · ${situacaoDaObra(vezes, marcas[r.id], nosBlocos.get(r.id) ?? 0)}` : ""}
                  </span>
                  {/* As etiquetas ficam dentro da caixa da obra (aberta ou escolhida), e não soltas embaixo dela (R8g, linha 44). */}
                  {(faltam.has(r.id) || r.biblioteca?.soNesteTrabalho || marca || fora) && (
                    <span className="obra-da-gaveta__marcas">
                      {faltam.has(r.id) && <Etiqueta tom="falta">faltam dados</Etiqueta>}
                      {r.biblioteca?.soNesteTrabalho && <Etiqueta>só neste trabalho</Etiqueta>}
                      {marca && <Etiqueta>{NOME_DA_MARCA[marca]}</Etiqueta>}
                      {fora && <Etiqueta>fora da lista</Etiqueta>}
                    </span>
                  )}
                </button>
                {(r.biblioteca?.travada || (trabalhoTravado && r.biblioteca && !r.biblioteca.soNesteTrabalho)) && (
                  <span className="obra-da-gaveta__cadeado" data-dica="Travada: este trabalho guarda a cópia da obra, e a biblioteca não a muda">
                    <Icone nome="obra-travada" tamanho={15} />
                  </span>
                )}
              </div>
              {estaAberta && !selecionando && (
                <ObraAberta
                  obra={r}
                  estilo={estilo}
                  {...(aoCitar ? { aoCitar: () => aoCitar([r]) } : {})}
                  aoEditar={() => aoEditar(r)}
                  itensDoMais={itensDoMais}
                  cadeado={cadeadoDa(r, trabalhoTravado)}
                  {...(aoTravar ? { aoCadeado: () => aoTravar(r.id, !r.biblioteca?.travada) } : {})}
                />
              )}
            </li>
          );
        })}
      </ul>
      {depois}
      {apagando && porId.get(apagando)
        ? (() => {
            const r = porId.get(apagando)!;
            const resumo = resumoDaReferencia(r);
            const vezes = citacoes.get(r.id) ?? 0;
            const blocos = nosBlocos.get(r.id) ?? 0;
            return (
              <ConfirmacaoDePerda
                titulo={`Tirar ${resumo.autores} (${anos[r.id] ?? resumo.ano}) deste trabalho?`}
                frase="A obra continua na Biblioteca."
                rotuloDoPerigo="Tirar do trabalho"
                aoCancelar={() => setApagando(null)}
                aoConfirmar={() => {
                  setApagando(null);
                  aoApagar(r.id);
                }}
              >
                <p className="obra-da-gaveta__perda">{avisoDeApagar(vezes, blocos) ?? (marcas[r.id] ? `Ela está marcada como ${NOME_DA_MARCA[marcas[r.id]!]} e sai da lista de referências.` : "Nenhuma citação usa esta obra.")}</p>
              </ConfirmacaoDePerda>
            );
          })()
        : null}
      {selecionando && (
        <div className="obras-da-gaveta__cartao" role="group" aria-label="O que fazer com as obras escolhidas">
          <span className="obras-da-gaveta__quantas">{escolhidas.size === 0 ? "Escolha as obras" : escolhidas.size === 1 ? "1 obra escolhida" : `${escolhidas.size} obras escolhidas`}</span>
          <Botao variante="quieto" altura={28} onClick={sairDaEscolha}>
            Cancelar
          </Botao>
          <Botao variante="principal" altura={28} icone="citar" disabled={escolhidas.size === 0} onClick={citarEscolhidas}>
            Citar
          </Botao>
        </div>
      )}
      </div>
    </div>
  );
}
