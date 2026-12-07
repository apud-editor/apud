import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Citacao, Referencia } from "../documento/modelo";
import {
  citacaoParaFormulario,
  formularioNovo,
  formularioParaCitacao,
  obraVazia,
  type ErroDoFormulario,
  type FormularioDeCitacao,
  type ObraNoFormulario,
  type OndeNaObra,
} from "../citacoes/janela";
import { SECOES, secoesEmUso, type IdDaSecao } from "../citacoes/secoes";
import { buscarReferencias, ordenarParaGaveta, resumoDaReferencia } from "../referencias/lista";
import type { EstadoDaJanela } from "./citacoes";
import { prenderTab } from "./foco";
import { FormasDoAutor } from "./FormasDoAutor";
import { exemploDaForma, type FormaNoTexto } from "../citacoes/leve";
import { Icone } from "./icones";
import { pedacosComoTexto, textoAutomatico } from "../citacoes/motor";
import { textoDaCitacaoAMao, trechosDaCitacao } from "../citacoes/a-mao-na-tela";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";
import { arrumarExpressoes, comExpressao, expressoesDaObra, podeLigarOEtSeq, type ExpressaoDaJanela } from "../citacoes/expressoes-da-janela";

interface Props {
  estado: EstadoDaJanela;
  referencias: Referencia[];
  /** Como a citação ficaria na norma (o motor de citações). Devolve null se não der para montar. */
  previa: PreviaDaCitacao;
  /** A referência completa da obra para a nota (14e), quando o processador já a montou: a primeira vez mostra a completa. */
  referenciaDaNota?: ReferenciasDasNotas;
  aoConfirmar: (c: Citacao) => void;
  aoRemover: () => void;
  aoFechar: () => void;
  /** Quando a janela abriu pelo "@": escrever o @ no texto, sem citar. */
  aoEscreverArroba: () => void;
  /** Abre a gaveta de referências para cadastrar uma fonte. */
  aoCadastrar?: () => void;
  /** A citação vai em nota (o sistema de notas do Apud ou um estilo de notas): passim, Cf. e et seq. (14e). */
  citacaoEmNotas?: boolean;
}

const EXPRESSOES: { id: ExpressaoDaJanela; rotulo: string; italico: boolean }[] = [
  { id: "cf", rotulo: "Cf.", italico: true },
  { id: "passim", rotulo: "passim", italico: true },
  { id: "etseq", rotulo: "et seq.", italico: true },
];

/** Quantas obras a lista da janela mostra de uma vez; as outras aparecem ao digitar mais. */
const MAXIMO_NA_LISTA = 20;

/**
 * A janela completa da citação: abre pelo "Mais opções…" do "@" e da janelinha, pelo
 * botão Citar e pelo menu Inserir.
 *
 * Só a obra e a página ficam à vista. O resto (várias obras, direta, autor no texto, tempo
 * e outros localizadores, grifo, tradução, apud, fala sem referência) fica em seções
 * fechadas, que se abrem com um clique; as que a citação já usa começam abertas.
 * Nenhum campo saiu: o que a janela grava é o mesmo de antes (citacoes/janela.ts).
 *
 * Os campos são os mesmos em qualquer norma e em qualquer sistema de citação: o texto
 * da citação vem sempre do motor (o `previa`).
 */
export default function JanelaDeCitacao({ estado, referencias, previa, referenciaDaNota, aoConfirmar, aoRemover, aoFechar, aoEscreverArroba, aoCadastrar, citacaoEmNotas = false }: Props) {
  const [f, setF] = useState<FormularioDeCitacao>(() => (estado.citacao ? citacaoParaFormulario(estado.citacao) : formularioNovo()));
  const [abertas, setAbertas] = useState<Set<IdDaSecao>>(() => {
    const em = new Set(secoesEmUso(estado.citacao ? citacaoParaFormulario(estado.citacao) : formularioNovo()));
    // Aberta pelo ⋯ da janelinha ("Escrever à mão…"): a seção já vem aberta.
    if (estado.secao) em.add(estado.secao);
    return em;
  });
  // O texto escrito à mão, como a pessoa o vê (com o itálico entre asteriscos).
  const [textoMao, setTextoMao] = useState(() => (estado.citacao && estado.citacao.tipo !== "sem-referencia" && estado.citacao.aMao ? textoDaCitacaoAMao(estado.citacao.aMao.texto) : ""));
  const [ativaGuardada, setAtiva] = useState(0);
  const [busca, setBusca] = useState("");
  const [quente, setQuente] = useState(0);
  const [erros, setErros] = useState<ErroDoFormulario[]>([]);
  const campoDeBusca = useRef<HTMLInputElement>(null);
  // A obra original do apud (5d-2): a lista de obras cadastradas, quando a pessoa a abre.
  const [escolhendoOriginal, setEscolhendoOriginal] = useState(false);
  const [buscaOriginal, setBuscaOriginal] = useState("");

  const porId = useMemo(() => new Map(referencias.map((r) => [r.id, r])), [referencias]);
  const vistas = useMemo(() => ordenarParaGaveta(buscarReferencias(referencias, busca)), [referencias, busca]);
  const editando = estado.modo === "editar";
  const originalCadastrada = f.referenciaOriginal ? porId.get(f.referenciaOriginal) : undefined;
  const opcoesDaOriginal = useMemo(
    () => (escolhendoOriginal ? ordenarParaGaveta(buscarReferencias(referencias, buscaOriginal)).filter((r) => r.id !== f.obras[0]?.referencia).slice(0, 8) : []),
    [escolhendoOriginal, referencias, buscaOriginal, f.obras],
  );
  const escolherOriginal = (r: Referencia) => {
    const resumo = resumoDaReferencia(r);
    // O texto continua escrito com a chamada, para o caso de a obra ser apagada (a citação ainda sai).
    // Sem autor, a chamada é o começo do título (como nas citações sem autor).
    const quem = resumo.autores === "(sem autor)" ? resumo.titulo : resumo.autores;
    mudar({ referenciaOriginal: r.id, original: `${quem}, ${resumo.ano}` });
    setEscolhendoOriginal(false);
    setBuscaOriginal("");
  };
  const usaObras = f.oQue !== "fala";
  const linhas = f.oQue === "obra" ? f.obras : f.obras.slice(0, 1);
  // Ao trocar de forma, a linha ativa pode não existir mais (só a primeira vale no apud).
  const ativa = Math.min(ativaGuardada, linhas.length - 1);
  const usadas = new Set(linhas.map((o, i) => (i === ativa ? "" : o.referencia)).filter(Boolean));
  const quenteValida = Math.min(quente, Math.max(0, Math.min(vistas.length, MAXIMO_NA_LISTA) - 1));

  const mudar = (parcial: Partial<FormularioDeCitacao>) => {
    setF((atual) => ({ ...atual, ...parcial }));
    setErros([]);
  };
  const mudarObra = (indice: number, parcial: Partial<ObraNoFormulario>) => {
    // Sem página, o et seq. não faz sentido: sai (14e).
    setF((atual) => ({ ...atual, obras: atual.obras.map((o, i) => (i === indice ? arrumarExpressoes({ ...o, ...parcial }) : o)) }));
    setErros([]);
  };
  /** Liga ou desliga passim, Cf. ou et seq. na obra (14e): escreve em "Antes", "Depois" e na página. */
  const alternarExpressao = (indice: number, qual: ExpressaoDaJanela) =>
    setF((atual) => ({ ...atual, obras: atual.obras.map((o, i) => (i === indice ? comExpressao(o, qual, !expressoesDaObra(o)[qual]) : o)) }));
  const erroDe = (campo: string) => erros.find((e) => e.campo === campo)?.mensagem;

  const alternarSecao = (id: IdDaSecao) =>
    setAbertas((atuais) => {
      const novas = new Set(atuais);
      if (!novas.delete(id)) novas.add(id);
      return novas;
    });
  const abrirSecao = (id: IdDaSecao) => setAbertas((atuais) => new Set(atuais).add(id));

  const escolherObra = (id: string) => {
    mudarObra(ativa, { referencia: id });
    setBusca("");
    setQuente(0);
    setTimeout(() => document.getElementById(`citacao-pagina-${ativa}`)?.focus());
  };

  const maisUmaObra = () => {
    setF((atual) => ({ ...atual, obras: [...atual.obras, obraVazia()], autorNoTexto: false, autor: undefined }));
    setAtiva(f.obras.length);
    setBusca("");
    setTimeout(() => campoDeBusca.current?.focus());
  };

  const tirarObra = (indice: number) => {
    setF((atual) => ({ ...atual, obras: atual.obras.filter((_, i) => i !== indice) }));
    setAtiva(0);
    setErros([]);
  };

  const confirmar = () => {
    const r = formularioParaCitacao(f);
    if (r.ok) aoConfirmar(r.citacao);
    else {
      setErros(r.erros);
      // O erro pode estar numa seção fechada: abre a que tem o campo com problema.
      for (const e of r.erros) {
        if (e.campo === "original") abrirSecao("apud");
        else if (e.campo === "fala") abrirSecao("fala");
        else if (/^obras\.\d+\.(rotulo|valor)$/.test(e.campo)) {
          const i = Number(e.campo.split(".")[1]);
          if (f.obras[i] && f.obras[i].onde !== "pagina") abrirSecao("onde");
        }
      }
    }
  };

  // Como fica na norma, enquanto a pessoa preenche (num estilo importado, quando o worker responder).
  const citacaoDoFormulario = useMemo(() => formularioParaCitacao(f), [f]);
  const resultado = usePrevia(
    () => (citacaoDoFormulario.ok ? previa(citacaoDoFormulario.citacao) : null),
    JSON.stringify(citacaoDoFormulario.ok ? citacaoDoFormulario.citacao : null),
  );

  // O que o Apud escreveria agora, com o itálico entre asteriscos: de onde começa o texto à mão e o que "Automático" mostra.
  const automaticoAgora = resultado ? pedacosComoTexto(textoAutomatico(resultado)) : "";
  const escreverAMao = () => {
    setTextoMao(automaticoAgora);
    mudar({ aMao: { texto: trechosDaCitacao(automaticoAgora), automatica: automaticoAgora } });
  };
  const mudarTextoAMao = (valor: string) => {
    setTextoMao(valor);
    // Escrever de novo confirma o que o Apud escreveria agora (some o aviso de que mudou).
    mudar({ aMao: { texto: trechosDaCitacao(valor), automatica: automaticoAgora } });
  };
  const voltarAoAutomatico = () => {
    setTextoMao("");
    mudar({ aMao: undefined });
  };
  // Aberta pelo ⋯: já começa com o texto montado para a pessoa mexer, assim que ele chega.
  useEffect(() => {
    if (estado.secao === "amao" && !f.aMao && automaticoAgora) escreverAMao();
    // só quando o texto montado chega
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automaticoAgora]);

  // A linha "Como entra no texto" (5c-2): a forma de agora e a citação dos exemplos (só a obra escolhida, sem página).
  const formaDoFormulario: FormaNoTexto = !f.autorNoTexto ? "parenteses" : (f.autor ?? "sobrenome");
  const obraEscolhida = f.oQue === "obra" && linhas.length === 1 ? linhas[0].referencia : "";
  const citacaoDaObra = useMemo(() => (obraEscolhida ? exemploDaForma({ tipo: "parenteses", obras: [{ referencia: obraEscolhida }] }, "parenteses") : null), [obraEscolhida]);

  const janela = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        aoFechar();
      }
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [aoFechar]);

  // O Tab dá a volta dentro da janela e não sai para o texto de trás. Ouve
  // antes de todos (captura), para o editor de trás não usar a tecla.
  useEffect(() => {
    const aoApertarTab = (ev: KeyboardEvent) => {
      if (ev.key !== "Tab" || ev.altKey || ev.ctrlKey || ev.metaKey || !janela.current) return;
      if (prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertarTab, true);
    return () => document.removeEventListener("keydown", aoApertarTab, true);
  }, []);

  // Editando uma citação que já tem obra, o cursor vai para a página (trocar a página é o caso comum).
  useEffect(() => {
    if (editando && f.oQue !== "fala") document.getElementById("citacao-pagina-0")?.focus();
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const secoesDaTela = SECOES.filter((s) => (f.oQue === "fala" ? s.id === "apud" || s.id === "fala" : f.oQue === "apud" ? s.id !== "varias" : true));

  return (
    <div className="janela-fundo">
      <form
        ref={janela}
        className="janela-citacao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-da-citacao"
        onSubmit={(ev) => {
          ev.preventDefault();
          confirmar();
        }}
      >
        <h2 id="titulo-da-citacao">{editando ? "Editar citação" : "Citar"}</h2>

        {usaObras && (
          <>
            <p className="janela-rotulo">{f.oQue === "apud" ? "Obra que você leu" : linhas.length > 1 ? "Obras citadas" : "Obra citada"}</p>
            {referencias.length === 0 && (
              <p className="dica-form">
                Você ainda não cadastrou nenhuma referência.{" "}
                {aoCadastrar && (
                  <button type="button" className="mini" onClick={aoCadastrar}>
                    Cadastrar uma referência
                  </button>
                )}
              </p>
            )}
            <ul className="janela-obras">
              {linhas.map((o, i) => {
                const ref = porId.get(o.referencia);
                const resumo = ref ? resumoDaReferencia(ref) : null;
                return (
                  <li key={i} className={`janela-obra ${i === ativa ? "ativa" : ""}`} onFocusCapture={() => setAtiva(i)} onClick={() => setAtiva(i)}>
                    <div className="janela-obra-topo">
                      <span className="janela-obra-nome">
                        {resumo ? (
                          <>
                            <span className="jc-nome-autor">
                              <b>{resumo.autores}</b> <span className="obra-ano">({resumo.ano})</span>
                            </span>
                            <span className="jc-nome-titulo">{resumo.titulo}</span>
                          </>
                        ) : o.referencia ? (
                          <span className="erro-form">Referência apagada. Escolha a obra de novo.</span>
                        ) : (
                          <span className="dica-form">Escolha a obra na lista abaixo.</span>
                        )}
                      </span>
                      {f.oQue === "obra" && linhas.length > 1 && (
                        <button type="button" className="mini" onClick={() => tirarObra(i)}>
                          Tirar
                        </button>
                      )}
                    </div>
                    {erroDe(`obras.${i}`) && <span className="erro-form">{erroDe(`obras.${i}`)}</span>}
                    <div className="janela-onde">
                      <label className="oculto" htmlFor={`citacao-pagina-${i}`}>
                        {o.onde === "pagina" ? "Página" : o.onde === "tempo" ? "Tempo" : "Número do localizador"}
                      </label>
                      <input
                        id={`citacao-pagina-${i}`}
                        className="curto"
                        value={o.valor}
                        disabled={citacaoEmNotas && expressoesDaObra(o).passim}
                        placeholder={o.onde === "pagina" ? "Página, ex.: 15 ou 4-5" : o.onde === "tempo" ? "Tempo, ex.: 1:56" : "7"}
                        onChange={(ev) => mudarObra(i, { valor: ev.target.value })}
                      />
                      {citacaoEmNotas && (
                        <span className="jc-expressoes" role="group" aria-label={`Expressões latinas${linhas.length > 1 ? ` da obra ${i + 1}` : ""}`}>
                          {EXPRESSOES.map((x) => {
                            const ligada = expressoesDaObra(o)[x.id];
                            const semPagina = x.id === "etseq" && !ligada && !podeLigarOEtSeq(o);
                            return (
                              <button
                                key={x.id}
                                type="button"
                                className={`jc-expressao ${ligada ? "on" : ""}`}
                                aria-pressed={ligada}
                                disabled={semPagina}
                                title={semPagina ? "Escreva a página primeiro" : x.id === "passim" ? "No lugar da página" : x.id === "cf" ? "Antes da obra" : "Depois da página"}
                                onClick={() => alternarExpressao(i, x.id)}
                              >
                                <i>{x.rotulo}</i>
                              </button>
                            );
                          })}
                        </span>
                      )}
                      {o.onde !== "pagina" && (
                        <span className="dica-form">
                          {o.onde === "tempo" ? "tempo do vídeo ou áudio" : o.rotulo.trim() ? `tipo: ${o.rotulo.trim()}` : "tipo do localizador em “Tempo do vídeo…”, abaixo"}
                        </span>
                      )}
                    </div>
                    {(erroDe(`obras.${i}.rotulo`) || erroDe(`obras.${i}.valor`)) && (
                      <span className="erro-form">{erroDe(`obras.${i}.rotulo`) ?? erroDe(`obras.${i}.valor`)}</span>
                    )}
                    {/* O texto livre antes e depois da obra (5d-2, ideia 31): "cf.", "grifos no original". */}
                    <div className="jc-texto-livre">
                      <label className="oculto" htmlFor={`citacao-antes-${i}`}>
                        Texto antes da obra{linhas.length > 1 ? ` ${i + 1}` : ""}
                      </label>
                      <input id={`citacao-antes-${i}`} value={o.antes} placeholder="Antes: cf." onChange={(ev) => mudarObra(i, { antes: ev.target.value })} />
                      <label className="oculto" htmlFor={`citacao-depois-${i}`}>
                        Texto depois da obra{linhas.length > 1 ? ` ${i + 1}` : ""}
                      </label>
                      <input id={`citacao-depois-${i}`} value={o.depois} placeholder="Depois: grifos no original" onChange={(ev) => mudarObra(i, { depois: ev.target.value })} />
                    </div>
                  </li>
                );
              })}
            </ul>

            <label className="oculto" htmlFor="citacao-busca">
              Buscar por autor ou título
            </label>
            <input
              id="citacao-busca"
              ref={campoDeBusca}
              type="search"
              className="busca-de-fontes"
              autoFocus={!editando}
              placeholder="Buscar por autor ou título"
              value={busca}
              onChange={(ev) => {
                setBusca(ev.target.value);
                setQuente(0);
              }}
              onKeyDown={(ev) => {
                // Setas escolhem na lista; Enter escolhe a destacada, em vez de enviar a janela.
                const lista = vistas.filter((r) => !usadas.has(r.id)).slice(0, MAXIMO_NA_LISTA);
                if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
                  ev.preventDefault();
                  if (lista.length) setQuente((q) => (Math.min(q, lista.length - 1) + (ev.key === "ArrowDown" ? 1 : -1) + lista.length) % lista.length);
                  return;
                }
                if (ev.key !== "Enter") return;
                ev.preventDefault();
                const escolhida = lista[Math.min(quenteValida, lista.length - 1)];
                if (escolhida) escolherObra(escolhida.id);
              }}
            />
            {referencias.length > 0 &&
              (vistas.length === 0 ? (
                <p className="dica-form">Nenhuma fonte com essa busca.</p>
              ) : (
                <ul className="fontes janela-fontes" aria-label="Fontes cadastradas">
                  {vistas
                    .filter((r) => !usadas.has(r.id))
                    .slice(0, MAXIMO_NA_LISTA)
                    .map((r, k) => {
                      const resumo = resumoDaReferencia(r);
                      return (
                        <li key={r.id} className="fonte">
                          <button type="button" className={`fonte-escolha ${k === quenteValida ? "quente" : ""}`} onClick={() => escolherObra(r.id)}>
                            <span className="obra-autores">
                              {resumo.autores} <span className="obra-ano">({resumo.ano})</span>
                            </span>
                            <span className="obra-titulo">{resumo.titulo}</span>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              ))}
          </>
        )}

        <div className="janela-previa" aria-live="polite">
          <span className="janela-rotulo">Na norma</span>
          {resultado ? (
            <>
              <span className="janela-texto">
                <PedacosDaCitacao pedacos={chamadaComANota(resultado, referenciaDaNota)} />
              </span>
              {resultado.automatica && (
                <span className="jc-automatica">
                  Automático: <PedacosDaCitacao pedacos={resultado.automatica} />
                </span>
              )}
              {resultado.avisos.map((a, i) => (
                <span key={i} className="aviso-form">
                  Atenção: {a.mensagem}
                </span>
              ))}
            </>
          ) : (
            <span className="dica-form">
              {f.oQue === "fala" ? "Escreva quem fala para ver como fica." : "Escolha a obra para ver como fica na norma."}
            </span>
          )}
        </div>

        <div className="janela-secoes" role="group" aria-label="Mais opções">
          {secoesDaTela.map((s) => {
            const aberta = abertas.has(s.id);
            const resumo = s.resumo(f);
            return (
              <div key={s.id} className={`janela-secao ${aberta ? "aberta" : ""}`}>
                <button
                  type="button"
                  className="janela-secao-botao"
                  aria-expanded={aberta}
                  aria-controls={`secao-${s.id}`}
                  onClick={() => alternarSecao(s.id)}
                >
                  <Icone nome={aberta ? "chevronBaixo" : "chevronDireita"} tamanho={16} />
                  <span className="janela-secao-titulo">{s.titulo}</span>
                  {resumo && <span className="janela-secao-resumo">{resumo}</span>}
                </button>
                {aberta && (
                  <div id={`secao-${s.id}`} className="janela-secao-corpo" role="group" aria-label={s.titulo}>
                    {s.id === "varias" && (
                      <>
                        <p className="dica-form">Cada obra tem a sua página. Para duas páginas da mesma obra, escreva as duas na página (4, 9).</p>
                        <button type="button" className="mini" onClick={maisUmaObra}>
                          + outra obra
                        </button>
                      </>
                    )}

                    {s.id === "forma" && (
                      <>
                        <label className="opcao-escolha">
                          <input type="radio" name="direta" checked={!f.direta} onChange={() => mudar({ direta: false })} />
                          <span>
                            Indireta <span className="dica-form">— você conta a ideia com as suas palavras</span>
                          </span>
                        </label>
                        <label className="opcao-escolha">
                          <input type="radio" name="direta" checked={f.direta} onChange={() => mudar({ direta: true })} />
                          <span>
                            Direta <span className="dica-form">— você copia o trecho; a norma pede a página</span>
                          </span>
                        </label>
                        {f.oQue === "obra" &&
                          (linhas.length === 1 ? (
                            <FormasDoAutor
                              id="citacao-formas"
                              rotulo="Como a obra entra no texto"
                              citacao={citacaoDaObra}
                              obra={porId.get(obraEscolhida)}
                              atual={formaDoFormulario}
                              previa={previa}
                              aoEscolher={(forma: FormaNoTexto) =>
                                mudar(forma === "parenteses" ? { autorNoTexto: false, autor: undefined } : { autorNoTexto: true, autor: forma === "sobrenome" ? undefined : forma })
                              }
                            />
                          ) : (
                            <p className="dica-form">Com várias obras, a citação fica entre parênteses.</p>
                          ))}
                      </>
                    )}

                    {s.id === "onde" &&
                      linhas.map((o, i) => (
                        <div key={i} className="janela-onde">
                          {linhas.length > 1 && <span className="dica-form">Obra {i + 1}:</span>}
                          <label className="oculto" htmlFor={`citacao-tipo-${i}`}>
                            Onde na obra {linhas.length > 1 ? i + 1 : ""}
                          </label>
                          <select id={`citacao-tipo-${i}`} value={o.onde} onChange={(ev) => mudarObra(i, { onde: ev.target.value as OndeNaObra })}>
                            <option value="pagina">Página</option>
                            <option value="tempo">Tempo do vídeo ou áudio</option>
                            <option value="outro">Outro (cap., local.…)</option>
                          </select>
                          {o.onde === "outro" && (
                            <>
                              <label className="oculto" htmlFor={`citacao-rotulo-${i}`}>
                                Tipo do localizador
                              </label>
                              <input
                                id={`citacao-rotulo-${i}`}
                                className="curto"
                                value={o.rotulo}
                                placeholder="cap."
                                onChange={(ev) => mudarObra(i, { rotulo: ev.target.value })}
                              />
                            </>
                          )}
                        </div>
                      ))}

                    {s.id === "marcas" &&
                      linhas.map((o, i) => (
                        <div key={i} className="janela-marcas">
                          {linhas.length > 1 && <span className="dica-form">Obra {i + 1}:</span>}
                          <label className="opcao-escolha">
                            <input type="checkbox" checked={o.grifo} onChange={(ev) => mudarObra(i, { grifo: ev.target.checked })} />
                            <span>Grifo meu (destaquei no trecho)</span>
                          </label>
                          <label className="opcao-escolha">
                            <input type="checkbox" checked={o.traducao} onChange={(ev) => mudarObra(i, { traducao: ev.target.checked })} />
                            <span>Tradução minha</span>
                          </label>
                        </div>
                      ))}

                    {s.id === "apud" && (
                      <>
                        <label className="opcao-escolha">
                          <input type="checkbox" checked={f.oQue === "apud"} onChange={(ev) => mudar({ oQue: ev.target.checked ? "apud" : "obra" })} />
                          <span>
                            Esta é uma citação de citação <span className="dica-form">— você leu uma obra que cita outra, e quer citar a outra.</span>
                          </span>
                        </label>
                        {f.oQue === "apud" && (
                          <div className="campo-form">
                            <label htmlFor="citacao-original">Obra original (a que você não leu)</label>
                            {f.referenciaOriginal ? (
                              // A original é uma obra cadastrada (5d-2): a chamada sai na forma do modelo, e o texto fica guardado.
                              <div className="janela-obra-nome" id="citacao-original">
                                {originalCadastrada ? (
                                  <span className="jc-nome-texto">
                                    <span className="jc-nome-autor">
                                      <b>{resumoDaReferencia(originalCadastrada).autores}</b> <span className="obra-ano">({resumoDaReferencia(originalCadastrada).ano})</span>
                                    </span>
                                    <span className="jc-nome-titulo">{resumoDaReferencia(originalCadastrada).titulo}</span>
                                  </span>
                                ) : (
                                  <span className="erro-form">Referência apagada. Vale o texto “{f.original}”; escolha a obra de novo, se quiser.</span>
                                )}
                                <span className="jc-acoes-da-original">
                                  <button type="button" className="mini" onClick={() => setEscolhendoOriginal(true)}>
                                    Trocar
                                  </button>
                                  <button type="button" className="mini" onClick={() => mudar({ referenciaOriginal: undefined })}>
                                    Voltar ao texto
                                  </button>
                                </span>
                              </div>
                            ) : (
                              <>
                                <input
                                  id="citacao-original"
                                  value={f.original}
                                  placeholder="Freud, 1915"
                                  onChange={(ev) => mudar({ original: ev.target.value })}
                                  aria-invalid={!!erroDe("original")}
                                />
                                {erroDe("original") && <span className="erro-form">{erroDe("original")}</span>}
                                <span className="dica-form">
                                  Escreva autor e ano, como no texto.{" "}
                                  {referencias.length > 1 && (
                                    <button type="button" className="jc-mais-texto" onClick={() => setEscolhendoOriginal(true)}>
                                      Ou escolha uma obra cadastrada
                                    </button>
                                  )}
                                </span>
                              </>
                            )}
                            {escolhendoOriginal && (
                              <div className="janela-original-lista">
                                <label className="oculto" htmlFor="citacao-busca-original">
                                  Buscar a obra original por autor ou título
                                </label>
                                <input
                                  id="citacao-busca-original"
                                  type="search"
                                  className="busca-de-fontes"
                                  autoFocus
                                  placeholder="Buscar a obra original: autor ou título"
                                  value={buscaOriginal}
                                  onChange={(ev) => setBuscaOriginal(ev.target.value)}
                                  onKeyDown={(ev) => {
                                    if (ev.key === "Enter") {
                                      ev.preventDefault();
                                      if (opcoesDaOriginal[0]) escolherOriginal(opcoesDaOriginal[0]);
                                    } else if (ev.key === "Escape") {
                                      // O Esc fecha só a lista; a janela fica.
                                      ev.preventDefault();
                                      ev.stopPropagation();
                                      setEscolhendoOriginal(false);
                                    }
                                  }}
                                />
                                {opcoesDaOriginal.length === 0 ? (
                                  <p className="dica-form">Nenhuma obra com essa busca.</p>
                                ) : (
                                  <ul className="fontes janela-fontes" aria-label="Obras cadastradas">
                                    {opcoesDaOriginal.map((r, k) => {
                                      const resumo = resumoDaReferencia(r);
                                      return (
                                        <li key={r.id} className="fonte">
                                          <button type="button" className={`fonte-escolha ${k === 0 ? "quente" : ""}`} onClick={() => escolherOriginal(r)}>
                                            <span className="obra-autores">
                                              {resumo.autores} <span className="obra-ano">({resumo.ano})</span>
                                            </span>
                                            <span className="obra-titulo">{resumo.titulo}</span>
                                          </button>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            )}
                            <span className="dica-form">Só a obra que você leu entra na lista de referências, a menos que o modelo peça a original também.</span>
                          </div>
                        )}
                      </>
                    )}

                    {s.id === "fala" && (
                      <>
                        <label className="opcao-escolha">
                          <input type="checkbox" checked={f.oQue === "fala"} onChange={(ev) => mudar({ oQue: ev.target.checked ? "fala" : "obra" })} />
                          <span>
                            Esta é uma fala sem referência <span className="dica-form">— de paciente ou participante, ou conversa pessoal. Não entra na lista.</span>
                          </span>
                        </label>
                        {f.oQue === "fala" && (
                          <div className="campo-form">
                            <label htmlFor="citacao-fala">Quem fala</label>
                            <input
                              id="citacao-fala"
                              autoFocus
                              value={f.fala}
                              placeholder="Usuária A"
                              onChange={(ev) => mudar({ fala: ev.target.value })}
                              aria-invalid={!!erroDe("fala")}
                            />
                            {erroDe("fala") && <span className="erro-form">{erroDe("fala")}</span>}
                            <span className="dica-form">Sai assim no texto: (Usuária A). Não vai para a lista de referências.</span>
                          </div>
                        )}
                      </>
                    )}

                    {s.id === "amao" &&
                      (f.aMao ? (
                        <div className="campo-form">
                          <label htmlFor="citacao-a-mao">Texto da citação</label>
                          <textarea id="citacao-a-mao" rows={2} value={textoMao} onChange={(ev) => mudarTextoAMao(ev.target.value)} />
                          <span className="dica-form">Para o itálico, ponha o trecho entre asteriscos: *et al.*. Este texto vale no lugar do que o Apud montaria e não acompanha as mudanças da obra.</span>
                          <div className="jc-acoes-da-original">
                            <button type="button" className="mini" onClick={voltarAoAutomatico}>
                              Voltar ao automático
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="dica-form">Escreva você mesmo como a citação sai no texto, quando a norma ou o seu caso pedem algo que o Apud não monta.</p>
                          <button type="button" className="mini" onClick={escreverAMao} disabled={!automaticoAgora}>
                            Escrever o texto à mão
                          </button>
                        </>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {erros.some((e) => e.campo === "") && <p className="erro-form">{erros.find((e) => e.campo === "")?.mensagem}</p>}

        <div className="acoes-form janela-acoes">
          {editando && (
            <button type="button" className="btn perigo" onClick={aoRemover}>
              Remover citação
            </button>
          )}
          <span style={{ flex: 1 }} />
          {estado.origem === "arroba" && (
            <button type="button" className="btn" onClick={aoEscreverArroba} title="Escreve o sinal @ no texto, sem citar">
              Escrever só o @
            </button>
          )}
          <button type="button" className="btn" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn primario">
            {editando ? "Salvar citação" : "Inserir citação"}
          </button>
        </div>
      </form>
    </div>
  );
}
