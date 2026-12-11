// O campo único "Buscar por DOI, ISBN, endereço ou título" (5f-4c; a varinha do Zotero), da gaveta e da aba
// "Biblioteca" do Painel. O Apud vê o que foi colado: um DOI vai ao Crossref, um ISBN à BrasilAPI (com a
// Open Library de reserva) e um título mostra as obras mais parecidas do Crossref, para a pessoa
// escolher (nunca a primeira sozinha). A busca não salva nada: achando, quem usa abre o formulário já
// preenchido, e a pessoa confere e salva.

import { useEffect, useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { igualEntre, jaNaBiblioteca } from "../biblioteca/mesma-obra";
import type { Biblioteca, ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { gravarEmailDeContato, lerEmailDeContato } from "../referencias/contato";
import type { Consultador, OrigemDaBusca, ViaDoEndereco } from "../referencias/buscaDoi";
import { buscarObra } from "../referencias/buscaDeObra";
import { avisoDaConferenciaDoDoi } from "../pdf/achados";
import { oQueFoiColado, type ObraEncontrada } from "../referencias/buscaIsbn";
import type { PedidoDeEndereco } from "../referencias/rede";
import { resumoDaReferencia } from "../referencias/lista";
import { Ajuda } from "../editor/Ajuda";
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

export default function BuscaDeObra({ referencias, consultar, pedir, lugar = "trabalho", biblioteca, aoAchar, aoEditarRepetida, aoMostrarLista, inicial, aoUsarInicial }: Props) {
  const [texto, setTexto] = useState("");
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
        <div className="rotulo-com-ajuda">
          <label className="gaveta-rotulo" htmlFor="busca-de-obra">
            Buscar por DOI, ISBN, endereço ou título
          </label>
          <Ajuda texto="Um DOI, um ISBN ou o endereço de uma página abre a obra para você conferir antes de salvar. Um título mostra as obras parecidas, e você escolhe a certa." />
        </div>
        <div className="doi-linha">
          <input
            id="busca-de-obra"
            value={texto}
            placeholder="Cole o DOI, o ISBN ou o endereço, ou escreva o título"
            autoComplete="off"
            spellCheck={false}
            readOnly={buscando}
            aria-invalid={estado.tipo === "erro" ? true : undefined}
            aria-describedby={estado.tipo === "erro" ? "busca-de-obra-erro" : undefined}
            onChange={(ev) => {
              setTexto(ev.target.value);
              // Mudou o texto que o PDF deixou: a busca já não é a do PDF.
              setDoPdf(undefined);
              setAvisoDoPdf(null);
              if (estado.tipo === "erro" || estado.tipo === "repetida" || estado.tipo === "na-biblioteca" || estado.tipo === "usada") setEstado({ tipo: "parado" });
            }}
          />
          {buscando ? (
            <button key="cancelar" type="button" className="btn" onClick={cancelarBusca}>
              Cancelar
            </button>
          ) : (
            <button key="buscar" type="submit" className="btn primario">
              Buscar
            </button>
          )}
        </div>
        {estado.tipo === "parado" && !listaAberta && avisoDoPdf && (
          <p className="aviso-doi" role="status">
            {avisoDoPdf}
          </p>
        )}
        {(buscando || espera.visivel) && (
          <p className="dica-form" role="status">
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
          <p className="dica-form" role="status">
            A obra entrou neste trabalho.
          </p>
        )}
        {estado.tipo === "repetida" && (
          <div className="doi-repetida" role="status">
            <p>Esta obra já está {lugar === "trabalho" ? "nas suas obras" : "na sua biblioteca"}. Não criei outra igual:</p>
            <p className="fonte-texto">
              <b>{resumo(estado.existente).autores}</b> ({resumo(estado.existente).ano})
              <br />
              {resumo(estado.existente).titulo}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                aoEditarRepetida(estado.existente);
                setEstado({ tipo: "parado" });
                setTexto("");
              }}
            >
              {lugar === "trabalho" ? "Editar essa obra" : "Editar essa obra"}
            </button>
          </div>
        )}
        {estado.tipo === "na-biblioteca" && (
          <div className="doi-repetida" role="status">
            <p>Esta obra já está na sua biblioteca, e ainda não neste trabalho. Não criei outra igual:</p>
            <p className="fonte-texto">
              <b>{resumo(estado.obra.obra).autores}</b> ({resumo(estado.obra.obra).ano})
              <br />
              {resumo(estado.obra.obra).titulo}
            </p>
            <div className="acoes-form">
              <button type="button" className="btn primario" onClick={() => usarNoTrabalho(estado.obra)}>
                Usar neste trabalho
              </button>
              <button
                type="button"
                className="btn"
                title="Cadastra os dados que acabei de buscar como outra obra"
                onClick={() => {
                  aoAchar(estado.referencia, { servico: estado.servico, busca: estado.busca, avisos: estado.avisos, ...(estado.doPdf ? { doPdf: estado.doPdf } : {}), ...(estado.doEndereco ? { doEndereco: estado.doEndereco } : {}) });
                  setEstado({ tipo: "parado" });
                  setTexto("");
                }}
              >
                Cadastrar assim mesmo
              </button>
            </div>
          </div>
        )}
      </form>

      {estado.tipo === "lista" && (
        <section className="resultados-da-busca" aria-label="Obras encontradas">
          <div className="resultados-topo">
            <button type="button" className="mini" onClick={() => setEstado({ tipo: "parado" })}>
              ← Voltar
            </button>
            <span className="dica-form">{estado.obras.length === 1 ? "1 obra do Crossref" : `${estado.obras.length} obras do Crossref`}. Clique na certa.</span>
          </div>
          <ul className="fontes">
            {estado.obras.map((o, i) => {
              const r = resumo(o.referencia);
              // Lido de novo a cada desenho: "Usar neste trabalho" muda as fontes de agora, e a linha acompanha.
              const jaNoTrabalho = igualEntre(referencias, o.referencia);
              const naBiblioteca = jaNoTrabalho ? undefined : daBiblioteca(o.referencia);
              return (
                <li key={`${o.referencia.id}-${i}`} className="fonte obra-achada">
                  <div className="fonte-linha">
                    <span className="fonte-texto">
                      <b>{r.titulo}</b>
                      <br />
                      {r.autores} · {r.ano} · {r.tipo}
                      {jaNoTrabalho && (
                        <>
                          <br />
                          <span className="marca-da-busca">já está {onde}</span>
                        </>
                      )}
                      {naBiblioteca && (
                        <>
                          <br />
                          <span className="marca-da-busca">já está na biblioteca</span>
                        </>
                      )}
                    </span>
                    {jaNoTrabalho ? (
                      <button type="button" className="mini" onClick={() => aoEditarRepetida(jaNoTrabalho)}>
                        {lugar === "trabalho" ? "Editar essa obra" : "Editar essa obra"}
                      </button>
                    ) : (
                      <>
                        {naBiblioteca && (
                          <button type="button" className="mini" onClick={() => usarNoTrabalho(naBiblioteca)}>
                            Usar neste trabalho
                          </button>
                        )}
                        <button
                          type="button"
                          className="mini"
                          aria-label={`Conferir ${r.titulo}`}
                          onClick={() => {
                            aoAchar(o.referencia, { servico: "Crossref", busca: "titulo", avisos: o.avisos });
                            setEstado({ tipo: "parado" });
                            setTexto("");
                          }}
                        >
                          Conferir
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!listaAberta && <EmailDoCrossref />}
    </>
  );
}

/**
 * O e-mail da pessoa para o Crossref (opcional). Fica só neste computador e só
 * vai junto com a busca pelo DOI: o Crossref responde melhor a quem se identifica.
 */
function EmailDoCrossref() {
  const [guardado, setGuardado] = useState(() => lerEmailDeContato());
  const [texto, setTexto] = useState(guardado);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const mudou = texto.trim() !== guardado;

  const guardar = () => {
    const r = gravarEmailDeContato(texto);
    if (!r.ok) {
      setAviso({ tipo: "erro", texto: r.erro });
      return;
    }
    setGuardado(r.email);
    setTexto(r.email);
    setAviso({ tipo: "ok", texto: r.email ? "E-mail guardado. As próximas buscas vão com ele." : "E-mail apagado. As buscas continuam funcionando, sem ele." });
  };

  return (
    <details className="email-crossref">
      <summary className="dica-form">{guardado ? `E-mail para o Crossref: ${guardado}` : "E-mail para o Crossref (opcional)"}</summary>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          guardar();
        }}
      >
        <p className="dica-form">
          O Crossref responde mais rápido e com mais estabilidade a quem se identifica. O e-mail fica só neste computador e só vai junto com a
          busca pelo DOI, para o Crossref. Sem ele, a busca funciona do mesmo jeito.
        </p>
        <div className="doi-linha">
          <input
            id="email-do-crossref"
            type="email"
            aria-label="Seu e-mail para o Crossref"
            placeholder="nome@exemplo.com"
            autoComplete="email"
            spellCheck={false}
            value={texto}
            aria-invalid={aviso?.tipo === "erro" ? true : undefined}
            onChange={(ev) => {
              setTexto(ev.target.value);
              setAviso(null);
            }}
          />
          <button type="submit" className="btn" disabled={!mudou}>
            {texto.trim() || !guardado ? "Guardar" : "Apagar"}
          </button>
        </div>
        {aviso && (
          <p className={aviso.tipo === "erro" ? "erro-doi" : "dica-form"} role={aviso.tipo === "erro" ? "alert" : "status"}>
            {aviso.texto}
          </p>
        )}
      </form>
    </details>
  );
}
