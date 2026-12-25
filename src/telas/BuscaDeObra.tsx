// O campo único "Buscar por DOI, ISBN, endereço ou título" (5f-4c; a varinha do Zotero), da gaveta e da aba
// "Biblioteca" do Painel. O Apud vê o que foi colado: um DOI vai ao Crossref, um ISBN à BrasilAPI (com a
// Open Library de reserva) e um título mostra as obras mais parecidas do Crossref, para a pessoa
// escolher (nunca a primeira sozinha). A busca não salva nada: achando, quem usa abre o formulário já
// preenchido, e a pessoa confere e salva.

import { CampoDeBusca } from "../pecas/CampoDeBusca";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Referencia } from "../documento/modelo";
import { igualEntre, jaNaBiblioteca } from "../biblioteca/mesma-obra";
import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { Consultador, OrigemDaBusca, ViaDoEndereco } from "../referencias/buscaDoi";
import { buscarObra } from "../referencias/buscaDeObra";
import { avisoDaConferenciaDoDoi } from "../pdf/achados";
import { oQueFoiColado, type ObraEncontrada } from "../referencias/buscaIsbn";
import type { PedidoDeEndereco } from "../referencias/rede";
import { resumoDaReferencia } from "../referencias/lista";
import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import Icone from "../pecas/Icone";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";

/** De onde vieram os dados que o formulário mostra para conferir (o texto e o título dele dizem a origem certa). */
export interface OrigemDaBuscaNaTela {
  servico: OrigemDaBusca;
  /** O que a pessoa colou: um DOI, um ISBN, ou o título (uma obra da lista); "pagina" é a obra lida da própria página de um endereço. */
  busca: "doi" | "isbn" | "titulo" | "pagina";
  avisos: string[];
  /** Foi um endereço colado (5f-5b): o DOI ou o ISBN veio da página, ou os dados vieram só dela. */
  doEndereco?: ViaDoEndereco;
  /** O nome do PDF de onde veio o DOI ou o ISBN (5f-5a): o formulário diz "pelo DOI achado no PDF …". */
  doPdf?: string;
}

/**
 * Uma busca que um PDF deixa pronta (5f-5a): o DOI ou ISBN achado nele (e a busca roda sozinha) ou o título que se
 * leu (o campo abre preenchido, e quem busca é a pessoa, depois de conferir). `chave` muda a cada PDF.
 */
export interface BuscaInicial {
  chave: number;
  texto: string;
  /** Busca já, sem esperar o clique (o DOI e o ISBN achados). */
  buscarJa: boolean;
  /** A frase sob o campo ("Não achei o DOI em x.pdf. Escrevi o título que li no PDF; confira e busque."). */
  aviso?: string;
  /** O PDF de onde veio: o nome e o texto da primeira página, para conferir o título da obra que o DOI trouxer. */
  doPdf?: { nome: string; primeiraPagina: string };
}

interface Props {
  /** Uma busca que um PDF deixou pronta. */
  inicial?: BuscaInicial | null;
  /**
   * Avisa que a busca inicial já foi usada: quem a guarda deve esquecê-la. Sem isto, ao fechar o formulário
   * (Cancelar ou Salvar) esta tela monta de novo, lê a mesma busca e abre o formulário outra vez.
   */
  aoUsarInicial?: () => void;
  /** As fontes de agora: uma obra que já está entre elas não vira outra igual. */
  referencias: readonly Referencia[];
  /** Quem consulta o Crossref pelo DOI. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** Quem pede o ISBN e o título. Só os testes trocam. */
  pedir?: PedidoDeEndereco;
  /** Onde as `referencias` estão: o trabalho (a gaveta) ou a biblioteca (o Painel). Só muda o que a tela diz. */
  lugar?: "trabalho" | "biblioteca";
  /**
   * A biblioteca da pessoa, na gaveta: a obra que está nela e ainda não está no trabalho oferece
   * "Usar neste trabalho", em vez de cadastrar outra igual.
   */
  biblioteca?: { biblioteca: Biblioteca | null; aoUsar: (obra: ObraDaBiblioteca) => void };
  /** A busca achou: a fonte a conferir e de onde vieram os dados. */
  aoAchar: (referencia: Referencia, origem: OrigemDaBuscaNaTela) => void;
  /** A obra já existe: a pessoa quer editar a fonte que está lá. */
  aoEditarRepetida: (existente: Referencia) => void;
  /** A lista de obras abriu ou fechou: quem usa esconde o resto da tela enquanto ela está aberta. */
  aoMostrarLista?: (aberta: boolean) => void;
  /**
   * O campo único da gaveta (polimento da R6m-2): o mesmo campo filtra as obras de quem usa (a cada letra) e busca a obra na
   * internet. Com isto, o campo tem a lupa e nenhum botão ao lado; com texto escrito, aparece embaixo a linha "Buscar … na
   * internet", com o botão. Sem isto, o campo de sempre, com "Buscar" ao lado (a janela Nova obra da Biblioteca e o "@").
   */
  /** O que o campo já traz ao aparecer (o filtro que ficou quando o formulário fechou). */
  textoInicial?: string;
  aoFiltrar?: (texto: string) => void;
  /** No campo único: o que fica à direita dele, na mesma linha (o "Selecionar" da coluna; R19c). */
  aoLado?: ReactNode;
}

/** O que a linha da busca na internet diz, conforme o que foi escrito ou colado. */
export function fraseDaBuscaNaInternet(texto: string): string {
  const t = texto.trim();
  switch (oQueFoiColado(t).tipo) {
    case "doi":
      return "Buscar este DOI na internet";
    case "isbn":
      return "Buscar este ISBN na internet";
    case "endereco":
      return "Buscar a obra deste endereço";
    default:
      return `Buscar “${t}” na internet`;
  }
}

/** O que a busca mostra abaixo do campo. */
type EstadoDaBusca =
  | { tipo: "parado" }
  | { tipo: "buscando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "repetida"; existente: Referencia }
  /** Está na biblioteca e não no trabalho. */
  | { tipo: "na-biblioteca"; obra: ObraDaBiblioteca; referencia: Referencia; avisos: string[]; servico: OrigemDaBusca; busca: "doi" | "isbn" | "pagina"; doPdf?: string; doEndereco?: ViaDoEndereco }
  | { tipo: "lista"; obras: ObraEncontrada[] }
  | { tipo: "usada" };

export default function BuscaDeObra({ textoInicial, referencias, consultar, pedir, lugar = "trabalho", biblioteca, aoAchar, aoEditarRepetida, aoMostrarLista, inicial, aoUsarInicial, aoFiltrar, aoLado }: Props) {
  const [texto, setTextoDaBusca] = useState(textoInicial ?? "");
  const junto = !!aoFiltrar;
  /** O texto do campo; no campo único, o filtro de quem usa acompanha. */
  const setTexto = (t: string) => {
    setTextoDaBusca(t);
    aoFiltrar?.(t);
  };
  /** O PDF de onde veio o texto do campo; some quando a pessoa o muda (aí a busca já não é a do PDF). */
  const [doPdf, setDoPdf] = useState<BuscaInicial["doPdf"]>(undefined);
  const [avisoDoPdf, setAvisoDoPdf] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoDaBusca>({ tipo: "parado" });
  // A busca em andamento. Fechar a tela (ou cancelar) a interrompe.
  const buscaEmCurso = useRef<AbortController | null>(null);
  useEffect(() => () => buscaEmCurso.current?.abort(), []);
  const listaAberta = estado.tipo === "lista";
  useEffect(() => {
    aoMostrarLista?.(listaAberta);
  }, [listaAberta]); // eslint-disable-line react-hooks/exhaustive-deps

  const onde = lugar === "trabalho" ? "no trabalho" : "na biblioteca";

  /** A obra está na biblioteca da pessoa (e, na gaveta, ainda não no trabalho)? */
  const daBiblioteca = (r: Referencia) => (biblioteca?.biblioteca ? jaNaBiblioteca(biblioteca.biblioteca, r) : undefined);

  const buscar = async (pesquisa = texto, deUmPdf = doPdf) => {
    buscaEmCurso.current?.abort();
    const controle = new AbortController();
    buscaEmCurso.current = controle;
    setAvisoDoPdf(null);
    setEstado({ tipo: "buscando" });
    const desfecho = await buscarObra(pesquisa, referencias, controle.signal, { consultar, pedir });
    // Cancelada, ou já começou outra busca: esta resposta não vale mais.
    if (buscaEmCurso.current !== controle) return;
    buscaEmCurso.current = null;
    switch (desfecho.tipo) {
      case "achou": {
        const doEndereco = desfecho.via;
        const busca = doEndereco === "pagina" ? "pagina" : oQueFoiColado(pesquisa).tipo === "isbn" || doEndereco === "isbn" ? "isbn" : "doi";
        // Achado pelo DOI de um PDF: o título da obra tem de aparecer na primeira página dele (5f-5a).
        const conferencia = deUmPdf && busca === "doi" && !doEndereco ? avisoDaConferenciaDoDoi(desfecho.referencia, deUmPdf.primeiraPagina) : null;
        const avisos = conferencia ? [...desfecho.avisos, conferencia] : desfecho.avisos;
        const igual = daBiblioteca(desfecho.referencia);
        if (igual) {
          setEstado({ tipo: "na-biblioteca", obra: igual, referencia: desfecho.referencia, avisos, servico: desfecho.origem, busca, doPdf: deUmPdf?.nome, ...(doEndereco ? { doEndereco } : {}) });
          break;
        }
        // Abre o formulário já preenchido. Nada é salvo: a pessoa confere e salva.
        setEstado({ tipo: "parado" });
        setTexto("");
        setDoPdf(undefined);
        aoAchar(desfecho.referencia, { servico: desfecho.origem, busca, avisos, ...(deUmPdf ? { doPdf: deUmPdf.nome } : {}), ...(doEndereco ? { doEndereco } : {}) });
        break;
      }
      case "lista":
        setEstado({ tipo: "lista", obras: desfecho.obras });
        break;
      case "repetida":
        setEstado({ tipo: "repetida", existente: desfecho.existente });
        break;
      case "erro":
        setEstado({ tipo: "erro", mensagem: desfecho.mensagem });
        break;
      case "cancelada":
        setEstado({ tipo: "parado" });
        break;
    }
  };

  // Um PDF deixou a busca pronta (5f-5a): o campo se preenche e, com um DOI ou ISBN achado, a busca já roda.
  useEffect(() => {
    if (!inicial) return;
    aoUsarInicial?.();
    setTexto(inicial.texto);
    setDoPdf(inicial.doPdf);
    setAvisoDoPdf(inicial.aviso ?? null);
    setEstado({ tipo: "parado" });
    if (inicial.buscarJa) void buscar(inicial.texto, inicial.doPdf);
    // Só quando chega um PDF novo (a chave muda); `buscar` lê o que está na tela naquele momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicial?.chave]);

  const cancelarBusca = () => {
    buscaEmCurso.current?.abort();
    buscaEmCurso.current = null;
    setEstado({ tipo: "parado" });
  };

  const usarNoTrabalho = (obra: ObraDaBiblioteca) => {
    biblioteca?.aoUsar(obra);
    // Na lista, a obra passa a aparecer como "já está no trabalho"; na resposta única, a tela se limpa.
    if (estado.tipo !== "lista") {
      setTexto("");
      setEstado({ tipo: "usada" });
    }
  };

  const buscando = estado.tipo === "buscando";
  const espera = useEspera(buscando);
  const resumo = (r: Referencia) => resumoDaReferencia(r);

  return (
    <>
      <form
        className="doi-busca"
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          if (!buscando) void buscar(texto, doPdf);
        }}
      >
        {/* Sem o "?" (R6j, M-53: o formulário não ensina); o nome do campo já diz o que ele aceita. No campo único, a lupa e o
            texto de dentro bastam (o nome continua para o leitor de tela). */}
        {junto ? null : (
          <label className="doi-busca__rotulo" htmlFor="busca-de-obra">
            Buscar por DOI, ISBN, endereço ou título
          </label>
        )}
        <div className={junto ? "doi-linha doi-linha--junto" : "doi-linha"}>
          <CampoDeBusca
            type="text"
            id="busca-de-obra"
            // Alt+R leva o foco para cá, e não para o cadeado "Travar as obras" que vem antes (R8a, linha 14).
            data-foco-da-peca=""
            rotulo={junto ? "Buscar obra ou DOI" : "Buscar por DOI, ISBN, endereço ou título"}
            value={texto}
            placeholder={junto ? "Buscar obra ou DOI" : "Cole o DOI, o ISBN ou o endereço, ou escreva o título"}
            autoComplete="off"
            spellCheck={false}
            readOnly={buscando}
            aria-invalid={estado.tipo === "erro" ? true : undefined}
            aria-describedby={estado.tipo === "erro" ? "busca-de-obra-erro" : undefined}
            onChange={(valor) => {
              setTexto(valor);
              // Mudou o texto que o PDF deixou: a busca já não é a do PDF.
              setDoPdf(undefined);
              setAvisoDoPdf(null);
              if (estado.tipo === "erro" || estado.tipo === "repetida" || estado.tipo === "na-biblioteca" || estado.tipo === "usada") setEstado({ tipo: "parado" });
              // No campo único, escrever outra coisa com a lista aberta é outra busca: a lista fecha e a linha de buscar volta.
              if (junto && estado.tipo === "lista") setEstado({ tipo: "parado" });
            }}
          />
          {junto ? (aoLado ?? null) : buscando ? (
            <Botao key="cancelar" onClick={cancelarBusca}>
              Cancelar
            </Botao>
          ) : (
            <Botao key="buscar" type="submit">
              Buscar
            </Botao>
          )}
        </div>
        {/* O campo único: com texto, a linha da busca na internet (o Enter faz o mesmo). Buscando, a abelha e o Cancelar. */}
        {junto && (buscando || espera.visivel || (texto.trim() && !listaAberta)) ? (
          <div className="doi-internet" data-buscando={buscando || espera.visivel ? "" : undefined}>
            {buscando || espera.visivel ? (
              <>
                <span className="doi-internet__frase" role="status">
                  {espera.visivel ? <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} /> : null}
                  Buscando a obra{espera.visivel ? "" : "…"}
                </span>
                {buscando ? (
                  <Botao key="cancelar" altura={28} onClick={cancelarBusca}>
                    Cancelar
                  </Botao>
                ) : null}
              </>
            ) : (
              <>
                <Icone nome="buscar" tamanho={18} />
                <span className="doi-internet__frase">{fraseDaBuscaNaInternet(texto)}</span>
                <Botao key="buscar" altura={28} variante="principal" type="submit">
                  Buscar
                </Botao>
              </>
            )}
          </div>
        ) : null}
        {estado.tipo === "parado" && !listaAberta && avisoDoPdf && (
          <p className="doi-busca__aviso" role="status">
            {avisoDoPdf}
          </p>
        )}
        {!junto && (buscando || espera.visivel) && (
          <p className="doi-busca__apoio" role="status">
            {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
            Buscando a obra{espera.visivel ? "" : "…"}
          </p>
        )}
        {estado.tipo === "erro" && (
          <p className="erro-doi" id="busca-de-obra-erro" role="alert">
            {estado.mensagem}
          </p>
        )}
        {estado.tipo === "usada" && (
          <p className="doi-busca__apoio" role="status">
            A obra entrou neste trabalho.
          </p>
        )}
        {estado.tipo === "repetida" && (
          <div className="doi-repetida" role="status">
            <p>Esta obra já está {lugar === "trabalho" ? "nas suas obras" : "na sua biblioteca"}. Não criei outra igual:</p>
            <p className="doi-repetida__obra">
              <b>{resumo(estado.existente).autores}</b> ({resumo(estado.existente).ano})
              <br />
              {resumo(estado.existente).titulo}
            </p>
            <Botao
              altura={28}
              onClick={() => {
                aoEditarRepetida(estado.existente);
                setEstado({ tipo: "parado" });
                setTexto("");
              }}
            >
              Editar essa obra
            </Botao>
          </div>
        )}
        {estado.tipo === "na-biblioteca" && (
          <div className="doi-repetida" role="status">
            <p>Esta obra já está na sua biblioteca, e ainda não neste trabalho. Não criei outra igual:</p>
            <p className="doi-repetida__obra">
              <b>{resumo(estado.obra.obra).autores}</b> ({resumo(estado.obra.obra).ano})
              <br />
              {resumo(estado.obra.obra).titulo}
            </p>
            <div className="doi-repetida__acoes">
              <Botao altura={28} variante="principal" onClick={() => usarNoTrabalho(estado.obra)}>
                Usar neste trabalho
              </Botao>
              <Botao
                altura={28}
                data-dica="Cadastra os dados que acabei de buscar como outra obra"
                onClick={() => {
                  aoAchar(estado.referencia, { servico: estado.servico, busca: estado.busca, avisos: estado.avisos, ...(estado.doPdf ? { doPdf: estado.doPdf } : {}), ...(estado.doEndereco ? { doEndereco: estado.doEndereco } : {}) });
                  setEstado({ tipo: "parado" });
                  setTexto("");
                }}
              >
                Cadastrar assim mesmo
              </Botao>
            </div>
          </div>
        )}
      </form>

      {estado.tipo === "lista" && (
        <section className="ob-res" aria-label="Obras encontradas">
          <div className="ob-res__topo">
            <Botao variante="quieto" altura={28} icone="seta-esquerda" onClick={() => setEstado({ tipo: "parado" })}>
              Voltar
            </Botao>
            <span className="ob-res__apoio">{estado.obras.length === 1 ? "1 obra do Crossref" : `${estado.obras.length} obras do Crossref`}. Clique na certa.</span>
          </div>
          <ul className="ob-res__lista">
            {estado.obras.map((o, i) => {
              const r = resumo(o.referencia);
              // Lido de novo a cada desenho: "Usar neste trabalho" muda as fontes de agora, e a linha acompanha.
              const jaNoTrabalho = igualEntre(referencias, o.referencia);
              const naBiblioteca = jaNoTrabalho ? undefined : daBiblioteca(o.referencia);
              return (
                <li key={`${o.referencia.id}-${i}`} className="ob-res__linha">
                  <span className="ob-res__textos">
                    <b className="ob-res__titulo">{r.titulo}</b>
                    <span className="ob-res__apoio">
                      {r.autores} · {r.ano} · {r.tipo}
                    </span>
                    {jaNoTrabalho ? <Etiqueta>{`já está ${onde}`}</Etiqueta> : null}
                    {naBiblioteca ? <Etiqueta>já está na biblioteca</Etiqueta> : null}
                  </span>
                  <span className="ob-res__acoes">
                    {jaNoTrabalho ? (
                      <Botao altura={28} onClick={() => aoEditarRepetida(jaNoTrabalho)}>
                        Editar essa obra
                      </Botao>
                    ) : (
                      <>
                        {naBiblioteca ? (
                          <Botao altura={28} onClick={() => usarNoTrabalho(naBiblioteca)}>
                            Usar neste trabalho
                          </Botao>
                        ) : null}
                        <Botao
                          altura={28}
                          aria-label={`Conferir ${r.titulo}`}
                          onClick={() => {
                            aoAchar(o.referencia, { servico: "Crossref", busca: "titulo", avisos: o.avisos });
                            setEstado({ tipo: "parado" });
                            setTexto("");
                          }}
                        >
                          Conferir
                        </Botao>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
