import { ForaDaListaDaObra } from "../telas/MarcasDaObra";
import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Citacao, Referencia } from "../documento/modelo";
import {
  aplicarPaginas,
  aplicarTextosLivres,
  acrescentarObra,
  comFormaNoTexto,
  descreverJanelinha,
  formaNoTexto,
  textosLivresDa,
  tirarObra,
  trocarObra,
  type FormaNoTexto,
  type ResultadoDasPaginas,
  type TextoLivre,
} from "../citacoes/leve";
import { obrasDaCitacao } from "../documento/modelo";
import { buscarReferencias, ordenarParaGaveta, resumoDaReferencia } from "../referencias/lista";
import type { EstadoDaEdicao } from "./edicao-da-citacao";
import { Icone } from "./icones";
import { ondeFica } from "./posicao";
import { MARGEM_DA_TELA, topoLivre, useSeguirAAncora } from "./seguir";
import { Teclas } from "./Teclas";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import { FormasDoAutor } from "./FormasDoAutor";
import type { IdDaSecao } from "../citacoes/secoes";
import { semACitacaoAMao } from "../citacoes/a-mao-na-tela";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";

/** O cabeçalho e a barra do editor ficam por cima da janelinha: ela não sobe até eles. */

interface Props {
  estado: EstadoDaEdicao;
  referencias: Referencia[];
  /** Como a citação ficaria na norma (o motor de citações). Devolve null se não der para montar. */
  previa: PreviaDaCitacao;
  /** A referência completa da obra para a nota (14e), quando o processador já a montou. */
  referenciaDaNota?: ReferenciasDasNotas;
  /** Grava a citação no texto e fecha. */
  aoAplicar: (c: Citacao) => void;
  /** "Mais opções…": abre a janela completa, já com o que foi mudado aqui. */
  aoAbrirJanela: (c: Citacao, secao?: IdDaSecao) => void;
  aoRemover: () => void;
  /** Fecha sem mudar nada. */
  aoFechar: () => void;
  /** Abre a gaveta de referências para cadastrar uma obra. */
  aoCadastrar?: () => void;
  /**
   * As obras citadas que ficam fora da lista de referências, e como mudar isso (5f-4c, a marca da 5f-4b). A marca é
   * da obra no trabalho, e vale na hora (não espera o "Enter" da citação). Sem `aoForaDaLista`, a janelinha não a mostra.
   */
  foraDaLista?: string[];
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** A citação no texto: a janelinha anda com ela quando a tela rola (sem isto, fica parada). */
  ancora?: () => Element | null;
}

/** As obras que já têm texto livre: as caixas delas começam abertas. */
const comTexto = (textos: TextoLivre[]) => new Set(textos.flatMap((t, i) => (t.antes || t.depois ? [i] : [])));

/** Quantas obras a lista da janelinha mostra de uma vez; as outras aparecem ao digitar mais. */
const MAXIMO_NA_LISTA = 6;

/**
 * A janelinha de editar a citação (parte 3i): a obra e a página, embaixo da
 * citação. Trocar a página é escrever e dar Enter; trocar a obra é clicar no
 * nome dela e escolher outra. "Mais opções…" abre a janela completa.
 *
 * Desde a 5c-2, a citação de uma obra só tem a linha "Como entra no texto":
 * entre parênteses, o sobrenome, o nome completo ou só o ano (FormasDoAutor).
 * Ela fica entre a obra e a prévia; o texto livre antes e depois da citação
 * (5d, ideia 31) entra em cada obra, embaixo da página, sem mexer nela.
 *
 * Os campos são os mesmos em qualquer norma e em qualquer sistema de citação:
 * o texto da citação vem sempre do motor (o `previa`).
 */
export default function JanelinhaDaCitacao({ estado, referencias, previa, referenciaDaNota, aoAplicar, aoAbrirJanela, aoRemover, aoFechar, aoCadastrar, foraDaLista = [], aoForaDaLista, ancora }: Props) {
  const original = estado.citacao!;
  const [c, setC] = useState<Citacao>(original);
  const [paginas, setPaginas] = useState<string[]>(() => descreverJanelinha(original).linhas.map((l) => l.pagina));
  // O texto livre antes e depois de cada obra (5d-2): as caixas só aparecem quando a pessoa pede, ou quando a obra já tem texto.
  const [textos, setTextos] = useState<TextoLivre[]>(() => textosLivresDa(original));
  const [abertos, setAbertos] = useState<Set<number>>(() => comTexto(textosLivresDa(original)));
  /** Escolhendo a obra: a linha a trocar, ou "nova" para acrescentar outra. */
  const [escolhendo, setEscolhendo] = useState<number | "nova" | null>(null);
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const [erro, setErro] = useState<{ indice: number; mensagem: string } | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  const { linhas, acoes } = descreverJanelinha(c);
  const porId = useMemo(() => new Map(referencias.map((r) => [r.id, r])), [referencias]);

  // O que a citação ficaria com as páginas escritas (e o erro, se alguma não se entende).
  const rascunho = useMemo((): ResultadoDasPaginas => {
    const r = aplicarPaginas(c, paginas);
    return r.ok ? { ok: true, citacao: aplicarTextosLivres(r.citacao, textos) } : r;
  }, [c, paginas, textos]);
  const citacaoAgora = rascunho.ok ? rascunho.citacao : c;
  // Num estilo importado, a prévia chega do worker (4a-3b).
  const montada = usePrevia(() => previa(citacaoAgora), JSON.stringify(citacaoAgora));

  const mudou = JSON.stringify(citacaoAgora) !== JSON.stringify(original);

  // Mais recente de tudo, para o clique fora e o Esc (que são ouvidos de fora do React).
  const ultimo = useRef({ rascunho, mudou });
  ultimo.current = { rascunho, mudou };
  // Outra janelinha abriu (o Alt+F, por exemplo): esta fecha como no clique fora, gravando o que já está certo.
  useUmaJanelinhaPorVez(() => {
    const { rascunho: r, mudou: m } = ultimo.current;
    if (m && r.ok) aoAplicar(r.citacao);
    else aoFechar();
  });

  // A janelinha anda com a citação quando a tela rola; com a citação fora da vista, faz o que o clique fora faz.
  const posicao = useSeguirAAncora(estado.posicao, ancora, caixa, () => {
    const { rascunho: r, mudou: m } = ultimo.current;
    if (m && r.ok) aoAplicar(r.citacao);
    else aoFechar();
  });

  // Põe a janelinha embaixo da citação, ou em cima se embaixo não couber; mede de novo quando a lista abre.
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !posicao) return;
    const TOPO_LIVRE = topoLivre();
    // Mede com a altura natural; se não couber nem embaixo nem em cima, fica do lado com mais espaço e rola por dentro.
    el.style.maxHeight = "";
    const r = el.getBoundingClientRect();
    const { x } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight);
    const embaixo = window.innerHeight - posicao.y - MARGEM_DA_TELA;
    const emCima = posicao.acima - TOPO_LIVRE;
    let y = posicao.y;
    if (r.height > embaixo) {
      if (r.height <= emCima) y = posicao.acima - r.height;
      else if (embaixo >= emCima) el.style.maxHeight = `${Math.max(embaixo, 160)}px`;
      else {
        y = TOPO_LIVRE;
        el.style.maxHeight = `${Math.max(emCima, 160)}px`;
      }
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [posicao, escolhendo, linhas.length, menuAberto, erro]);

  // A página da primeira obra já vem pronta para escrever.
  useEffect(() => {
    const campo = document.getElementById("jc-pagina-0") as HTMLInputElement | null;
    campo?.focus();
    campo?.select();
  }, []);

  // Clicar fora grava o que já está certo e fecha (como sair de uma célula). Esc é que descarta.
  useEffect(() => {
    const aoApertar = (ev: MouseEvent) => {
      if (!caixa.current || caixa.current.contains(ev.target as Node)) return;
      const { rascunho: r, mudou: m } = ultimo.current;
      if (m && r.ok) aoAplicar(r.citacao);
      else aoFechar();
    };
    document.addEventListener("mousedown", aoApertar);
    return () => document.removeEventListener("mousedown", aoApertar);
  }, [aoAplicar, aoFechar]);

  const confirmar = () => {
    if (!rascunho.ok) {
      setErro({ indice: rascunho.indice, mensagem: rascunho.mensagem });
      document.getElementById(`jc-pagina-${rascunho.indice}`)?.focus();
      return;
    }
    if (mudou) aoAplicar(rascunho.citacao);
    else aoFechar();
  };

  const focarPagina = (i: number) =>
    setTimeout(() => {
      const campo = document.getElementById(`jc-pagina-${i}`) as HTMLInputElement | null;
      campo?.focus();
      campo?.select();
    });

  // --- escolher a obra (trocar ou acrescentar)
  const jaNaCitacao = new Set(obrasDaCitacao(c).map((o, i) => (escolhendo === i ? "" : o.referencia)).filter(Boolean));
  const opcoes = useMemo(
    () => ordenarParaGaveta(buscarReferencias(referencias, busca)).filter((r) => !jaNaCitacao.has(r.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [referencias, busca, c, escolhendo],
  );
  const vistas = opcoes.slice(0, MAXIMO_NA_LISTA);
  const ativoValido = Math.min(ativo, Math.max(0, vistas.length - 1));

  /** Depois de trocar, acrescentar ou tirar uma obra: os campos voltam a refletir a citação nova. */
  const sincronizar = (citacao: Citacao, refazerAsCaixas = false) => {
    setPaginas(descreverJanelinha(citacao).linhas.map((l) => l.pagina));
    const t = textosLivresDa(citacao);
    setTextos(t);
    setAbertos((antes) => (refazerAsCaixas ? comTexto(t) : new Set([...antes, ...comTexto(t)])));
  };

  const abrirTexto = (i: number) => {
    setAbertos((antes) => new Set(antes).add(i));
    setTimeout(() => document.getElementById(`jc-antes-${i}`)?.focus());
  };
  const mudarTexto = (i: number, parte: keyof TextoLivre, valor: string) => {
    setTextos((atuais) => atuais.map((t, k) => (k === i ? { ...t, [parte]: valor } : t)));
    setErro(null);
  };

  const abrirLista = (alvo: number | "nova") => {
    setEscolhendo(alvo);
    setBusca("");
    setAtivo(0);
    setMenuAberto(false);
    setTimeout(() => document.getElementById("jc-busca")?.focus());
  };

  const escolher = (r: Referencia) => {
    if (escolhendo === null) return;
    // As páginas escritas e ainda não confirmadas ficam: primeiro entram na citação, depois a obra muda.
    const base = rascunho.ok ? rascunho.citacao : c;
    if (escolhendo === "nova") {
      const nova = acrescentarObra(base, r.id);
      if (!nova.ok) return setErro({ indice: 0, mensagem: nova.mensagem });
      setC(nova.citacao);
      sincronizar(nova.citacao);
      setEscolhendo(null);
      setErro(null);
      focarPagina(descreverJanelinha(nova.citacao).linhas.length - 1);
      return;
    }
    const troca = trocarObra(base, escolhendo, r.id);
    if (!troca.ok) return setErro({ indice: escolhendo, mensagem: troca.mensagem });
    setC(troca.citacao);
    sincronizar(troca.citacao);
    setEscolhendo(null);
    setErro(null);
    focarPagina(escolhendo);
  };

  const forma = escolhendo === null ? formaNoTexto(citacaoAgora) : null;
  const trocarForma = (f: FormaNoTexto) => {
    const base = rascunho.ok ? rascunho.citacao : c;
    setC(comFormaNoTexto(base, f));
    setErro(null);
  };

  const tirar = (i: number) => {
    const base = rascunho.ok ? rascunho.citacao : c;
    const r = tirarObra(base, i);
    if (!r.ok) return;
    setC(r.citacao);
    sincronizar(r.citacao, true);
    setErro(null);
    focarPagina(Math.max(0, i - 1));
  };

  const aoApertarNaCaixa = (ev: React.KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation();
    if (menuAberto) setMenuAberto(false);
    else if (escolhendo !== null) {
      const voltar = escolhendo === "nova" ? linhas.length - 1 : escolhendo;
      setEscolhendo(null);
      focarPagina(voltar);
    } else aoFechar();
  };

  const aoEnterNoTexto = (ev: React.KeyboardEvent) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    confirmar();
  };

  const nomeDaObra = (i: number) => {
    const ref = porId.get(linhas[i].referencia);
    return ref ? resumoDaReferencia(ref) : null;
  };

  return (
    <div ref={caixa} className="janelinha-citacao" role="dialog" aria-label="Editar citação" onKeyDown={aoApertarNaCaixa} style={posicao ? undefined : { visibility: "hidden" }}>
      <ul className="jc-obras">
        {linhas.map((_, i) => {
          const resumo = nomeDaObra(i);
          const mensagem = erro?.indice === i ? erro.mensagem : null;
          return (
            <li key={i} className="jc-obra">
              <div className="jc-linha">
                <button
                  type="button"
                  className="jc-nome"
                  onClick={() => abrirLista(i)}
                  title="Trocar a obra"
                  aria-label={resumo ? `Obra ${resumo.autores}, ${resumo.ano}. Trocar a obra` : "Obra apagada. Escolher outra obra"}
                >
                  {resumo ? (
                    <>
                      <span className="jc-nome-texto">
                        <span className="jc-nome-autor">
                          <b>{resumo.autores}</b> <span className="obra-ano">({resumo.ano})</span>
                        </span>
                        <span className="jc-nome-titulo">{resumo.titulo}</span>
                      </span>
                      <span className="jc-nome-seta" aria-hidden="true">
                        <Icone nome="chevronBaixo" tamanho={14} />
                      </span>
                    </>
                  ) : (
                    <span className="erro-form">Referência apagada. Escolha a obra de novo.</span>
                  )}
                </button>
                <label className="oculto" htmlFor={`jc-pagina-${i}`}>
                  Página ou localizador da obra {i + 1}
                </label>
                <input
                  id={`jc-pagina-${i}`}
                  className="jc-pagina"
                  value={paginas[i] ?? ""}
                  placeholder="Página"
                  aria-invalid={!!mensagem}
                  onChange={(ev) => {
                    setPaginas((atuais) => atuais.map((p, k) => (k === i ? ev.target.value : p)));
                    setErro(null);
                  }}
                  onKeyDown={(ev) => {
                    if (ev.key !== "Enter") return;
                    ev.preventDefault();
                    confirmar();
                  }}
                />
                {c.tipo === "parenteses" && linhas.length > 1 && (
                  <button type="button" className="jc-icone" aria-label={`Tirar a obra ${i + 1} da citação`} title="Tirar esta obra" onClick={() => tirar(i)}>
                    <Icone nome="fechar" tamanho={16} />
                  </button>
                )}
              </div>
              {aoForaDaLista && resumo && <ForaDaListaDaObra fora={foraDaLista.includes(linhas[i].referencia)} aoMudar={(f) => aoForaDaLista(linhas[i].referencia, f)} />}
              {abertos.has(i) ? (
                <div className="jc-texto-livre">
                  <label className="oculto" htmlFor={`jc-antes-${i}`}>
                    Texto antes da obra {i + 1}
                  </label>
                  <input
                    id={`jc-antes-${i}`}
                    className="jc-antes"
                    value={textos[i]?.antes ?? ""}
                    placeholder="Antes: cf."
                    onChange={(ev) => mudarTexto(i, "antes", ev.target.value)}
                    onKeyDown={aoEnterNoTexto}
                  />
                  <label className="oculto" htmlFor={`jc-depois-${i}`}>
                    Texto depois da obra {i + 1}
                  </label>
                  <input
                    id={`jc-depois-${i}`}
                    className="jc-depois"
                    value={textos[i]?.depois ?? ""}
                    placeholder="Depois: grifos no original"
                    onChange={(ev) => mudarTexto(i, "depois", ev.target.value)}
                    onKeyDown={aoEnterNoTexto}
                  />
                </div>
              ) : (
                <button type="button" className="jc-mais-texto" onClick={() => abrirTexto(i)}>
                  + texto antes e depois
                </button>
              )}
              {mensagem && <span className="erro-form">{mensagem}</span>}
            </li>
          );
        })}
      </ul>

      {forma !== null && <FormasDoAutor id="jc-formas" rotulo="Como entra no texto" citacao={citacaoAgora} obra={porId.get(obrasDaCitacao(citacaoAgora)[0]?.referencia ?? "")} atual={forma} previa={previa} aoEscolher={trocarForma} />}

      {escolhendo !== null && (
        <div className="jc-lista">
          <label className="oculto" htmlFor="jc-busca">
            Buscar por autor ou título
          </label>
          <input
            id="jc-busca"
            type="search"
            className="busca-de-fontes"
            placeholder={escolhendo === "nova" ? "Outra obra: autor ou título" : "Trocar a obra: autor ou título"}
            value={busca}
            onChange={(ev) => {
              setBusca(ev.target.value);
              setAtivo(0);
            }}
            onKeyDown={(ev) => {
              if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
                ev.preventDefault();
                if (vistas.length) setAtivo((a) => (Math.min(a, vistas.length - 1) + (ev.key === "ArrowDown" ? 1 : -1) + vistas.length) % vistas.length);
              } else if (ev.key === "Enter") {
                ev.preventDefault();
                if (vistas[ativoValido]) escolher(vistas[ativoValido]);
              }
            }}
          />
          <div role="listbox" aria-label="Obras cadastradas">
            {vistas.length === 0 && (
              <p className="dica com-margem">
                {referencias.length === 0 ? "Você ainda não cadastrou nenhuma obra." : "Nenhuma obra com esse nome."}
                {aoCadastrar && (
                  <>
                    {" "}
                    <button type="button" className="mini" onClick={aoCadastrar}>
                      Cadastrar uma obra
                    </button>
                  </>
                )}
              </p>
            )}
            {vistas.map((r, k) => {
              const resumo = resumoDaReferencia(r);
              return (
                <button
                  key={r.id}
                  type="button"
                  role="option"
                  aria-selected={k === ativoValido}
                  className={`opcao opcao-obra ${k === ativoValido ? "quente" : ""}`}
                  onMouseDown={(ev) => {
                    ev.preventDefault();
                    escolher(r);
                  }}
                >
                  <span className="obra-autores">
                    {resumo.autores} <span className="obra-ano">({resumo.ano})</span>
                  </span>
                  <span className="obra-titulo">{resumo.titulo}</span>
                </button>
              );
            })}
            {opcoes.length > MAXIMO_NA_LISTA && <p className="dica linha-restantes">e mais {opcoes.length - MAXIMO_NA_LISTA}: continue digitando para achar a obra</p>}
          </div>
          <Teclas className="rodape-menu" dicas={[["↑ ↓", "escolher"], ["Enter", escolhendo === "nova" ? "acrescentar" : "trocar"], ["Esc", "voltar"]]} />
        </div>
      )}

      {escolhendo === null && (
        <div className="jc-previa" aria-live="polite">
          <span className="jc-previa-rotulo">Na norma</span>
          {montada ? (
            <>
              <span className="janela-texto">
                <PedacosDaCitacao pedacos={chamadaComANota(montada, referenciaDaNota)} />
              </span>
              {montada.automatica && (
                <span className="jc-automatica">
                  Automático: <PedacosDaCitacao pedacos={montada.automatica} />
                </span>
              )}
              {montada.avisos.map((a, i) => (
                <span key={i} className="aviso-form">
                  Atenção: {a.mensagem}
                </span>
              ))}
            </>
          ) : (
            <span className="dica-form">Escolha a obra para ver como fica na norma.</span>
          )}
        </div>
      )}

      {escolhendo === null && (
        <div className="jc-acoes">
          {acoes.includes("outra-obra") && (
            <button type="button" className="mini" onClick={() => abrirLista("nova")}>
              + Outra obra
            </button>
          )}
          <button type="button" className="mini" onClick={() => aoAbrirJanela(citacaoAgora)}>
            Mais opções…
          </button>
          <span style={{ flex: 1 }} />
          <div className="jc-menu">
            <button type="button" className="jc-icone" aria-label="Mais ações" aria-haspopup="menu" aria-expanded={menuAberto} onClick={() => setMenuAberto((v) => !v)}>
              <Icone nome="pontos" tamanho={16} />
            </button>
            {menuAberto && (
              <div className="jc-menu-caixa" role="menu">
                {acoes.includes("escrever-a-mao") && (
                  <button type="button" role="menuitem" className="opcao" onClick={() => aoAbrirJanela(citacaoAgora, "amao")}>
                    Escrever à mão…
                  </button>
                )}
                {acoes.includes("voltar-ao-automatico") && (
                  <button type="button" role="menuitem" className="opcao" onClick={() => aoAplicar(semACitacaoAMao(citacaoAgora))}>
                    Voltar ao automático
                  </button>
                )}
                {acoes.includes("remover") && (
                  <button type="button" role="menuitem" className="opcao" onClick={aoRemover}>
                    Remover citação
                  </button>
                )}
              </div>
            )}
          </div>
          <button type="button" className="btn primario" onClick={confirmar}>
            OK
          </button>
        </div>
      )}
      <Teclas className="jc-rodape" dicas={[["Enter", "confirma"], ["Esc", "fecha sem mudar"]]} />
    </div>
  );
}
