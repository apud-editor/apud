// A janelinha de editar a citação (parte 3i; refeita nas peças na R6i, M-21, M-22, M-25, M-26): embaixo da citação, sem
// cobrir o texto citado. Cada obra tem o nome (um clique troca a obra), a página, "Editar a obra" e o ✕ de tirar.
// "Outra obra" acrescenta uma obra à mesma citação. Embaixo, como a autora ou o autor entra no texto, a citação como
// sai na norma e o que é mais raro (texto antes e depois, escrever à mão, voltar ao automático, remover).
//
// Os campos são os mesmos em qualquer norma e em qualquer sistema de citação: o texto da citação vem sempre do motor
// (o `previa`). Enter confirma; Esc descarta; clicar fora grava o que já está certo (como sair de uma célula).
// A janelinha é a peça `Janelinha` (a de "uma peça leve por vez"): a troca de obra é uma lista dentro dela, e não um
// menu que abre por cima, porque abrir outro menu fecharia a janelinha.

import { useEffect, useMemo, useRef, useState } from "react";
import { ForaDaListaDaObra } from "../telas/MarcasDaObra";
import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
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
import { ehInstituicao, obrasDaCitacao } from "../documento/modelo";
import { ordenarParaGaveta, resumoDaReferencia } from "../referencias/lista";
import { resumosComDistintivo } from "../referencias/distintivo";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import Icone from "../pecas/Icone";
import { Janelinha } from "../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { noPonto } from "../pecas/posicao";
import type { EstadoDaEdicao } from "./edicao-da-citacao";
import { obrasDaBibliotecaNoArroba } from "./arroba";
import { useUmaJanelinhaPorVez } from "./uma-janelinha-por-vez";
import { FormasDoAutor } from "./FormasDoAutor";
import type { IdDaSecao } from "../citacoes/secoes";
import { semACitacaoAMao } from "../citacoes/a-mao-na-tela";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";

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
  /** Abre a gaveta de referências para cadastrar uma obra (a última linha da lista de obras). */
  aoCadastrar?: () => void;
  /**
   * As obras citadas que ficam fora da lista de referências, e como mudar isso (5f-4c, a marca da 5f-4b). A marca é
   * da obra no trabalho, e vale na hora (não espera o "Enter" da citação). Sem `aoForaDaLista`, a janelinha não a mostra.
   */
  foraDaLista?: string[];
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** A citação no texto: a janelinha abre embaixo dela e anda com ela quando a tela rola (sem isto, abre no ponto de `estado.posicao`). */
  ancora?: () => Element | null;
  /** A biblioteca da pessoa: a lista de obras também mostra as dela; escolher uma a traz para o trabalho (R6i, M-23). */
  biblioteca?: readonly ObraDaBiblioteca[];
  anosComLetra?: Readonly<Record<string, string>>;
  trazerDaBiblioteca?: (obra: ObraDaBiblioteca) => Referencia;
  /** "Editar a obra": abre a obra no formulário da gaveta (o formulário novo é da R6j). */
  aoEditarObra?: (obra: Referencia) => void;
  /** Abre já na lista de "Outra obra" (o "+ outra obra" que aparece depois de citar pelo "@"). */
  comecarPorOutraObra?: boolean;
}

/** As obras que já têm texto livre: as caixas delas começam abertas. */
const comTexto = (textos: TextoLivre[]) => new Set(textos.flatMap((t, i) => (t.antes || t.depois ? [i] : [])));

/** O que a busca da lista de obras procura numa obra: todos os autores, o ano e o título. */
function textoDeBuscaDaObra(r: Referencia): string {
  const autores = r.autores.map((a) => (ehInstituicao(a) ? a.instituicao : `${a.sobrenome} ${a.prenomes ?? ""}`)).join(" ");
  return `${autores} ${r.data?.ano ?? ""} ${r.titulo}`;
}

/** As linhas da lista de obras da janelinha: as do trabalho e as da biblioteca (ainda fora do trabalho), sem as que a citação já tem. */
export function itensDaListaDeObras(
  referencias: Referencia[],
  biblioteca: readonly ObraDaBiblioteca[],
  anosComLetra: Readonly<Record<string, string>>,
  jaNaCitacao: ReadonlySet<string>,
  escolher: (obra: Referencia, daBiblioteca?: ObraDaBiblioteca) => void,
  cadastrar?: () => void,
): ItemDoMenu[] {
  const doTrabalho = ordenarParaGaveta(referencias).filter((r) => !jaNaCitacao.has(r.id));
  const daBiblioteca = obrasDaBibliotecaNoArroba(biblioteca, referencias, "");
  const universo = [...referencias, ...biblioteca.map((o) => o.obra)];
  const resumos = resumosComDistintivo([...doTrabalho, ...daBiblioteca.map((o) => o.obra)], universo, anosComLetra);
  const linha = (r: Referencia, daBib?: ObraDaBiblioteca): ItemDoMenu => {
    const resumo = resumos.get(r.id) ?? { ...resumoDaReferencia(r), pista: "" };
    return {
      tipo: "item",
      id: `${daBib ? "b" : "t"}-${r.id}`,
      forte: resumo.autores,
      rotulo: `(${resumo.ano})${resumo.pista ? ` · ${resumo.pista}` : ""}`,
      detalhe: resumo.titulo,
      textoDeBusca: textoDeBuscaDaObra(r),
      ...(daBib ? { marca: "biblioteca" as const, marcaDica: "Está na sua biblioteca; ao citar, entra neste trabalho" } : {}),
      aoEscolher: () => escolher(r, daBib),
    };
  };
  const itens: ItemDoMenu[] = [];
  if (doTrabalho.length) itens.push({ tipo: "grupo", id: "g-trabalho", rotulo: "Neste trabalho" }, ...doTrabalho.map((r) => linha(r)));
  if (daBiblioteca.length) itens.push({ tipo: "grupo", id: "g-biblioteca", rotulo: "Na biblioteca" }, ...daBiblioteca.map((o) => linha(o.obra, o)));
  if (cadastrar) itens.push({ tipo: "separador", id: "s-nova" }, { tipo: "item", id: "nova", rotulo: "Nova obra", icone: "novo", textoDeBusca: "", aoEscolher: cadastrar });
  return itens;
}

export default function JanelinhaDaCitacao({
  estado,
  referencias,
  previa,
  referenciaDaNota,
  aoAplicar,
  aoAbrirJanela,
  aoRemover,
  aoFechar,
  aoCadastrar,
  foraDaLista = [],
  aoForaDaLista,
  ancora,
  biblioteca = [],
  anosComLetra = {},
  trazerDaBiblioteca,
  aoEditarObra,
  comecarPorOutraObra,
}: Props) {
  const original = estado.citacao!;
  const [c, setC] = useState<Citacao>(original);
  const [paginas, setPaginas] = useState<string[]>(() => descreverJanelinha(original).linhas.map((l) => l.pagina));
  // O texto livre antes e depois de cada obra (5d-2): as caixas só aparecem quando a pessoa pede, ou quando a obra já tem texto.
  const [textos, setTextos] = useState<TextoLivre[]>(() => textosLivresDa(original));
  const [abertos, setAbertos] = useState<Set<number>>(() => comTexto(textosLivresDa(original)));
  /** Escolhendo a obra: a linha a trocar, ou "nova" para acrescentar outra. */
  const [escolhendo, setEscolhendo] = useState<number | "nova" | null>(comecarPorOutraObra ? "nova" : null);
  const [erro, setErro] = useState<{ indice: number; mensagem: string } | null>(null);
  /** As obras que vieram da biblioteca enquanto a janelinha está aberta: a lista do trabalho ainda não as tem. */
  const [trazidas, setTrazidas] = useState<Referencia[]>([]);
  const corpo = useRef<HTMLDivElement>(null);
  // Esc descarta; o ✕ e o clique fora gravam. Quem sabe qual foi o Esc é um ouvinte de captura, que roda antes de tudo.
  const descartando = useRef(false);
  const fechada = useRef(false);

  const { linhas, acoes } = descreverJanelinha(c);
  const todas = useMemo(() => [...referencias, ...trazidas.filter((t) => !referencias.some((r) => r.id === t.id))], [referencias, trazidas]);
  const porId = useMemo(() => new Map(todas.map((r) => [r.id, r])), [todas]);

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
  /** Fecha como o clique fora: grava o que já está certo; sem mudança, só fecha. */
  const gravarOuFechar = () => {
    if (fechada.current) return;
    fechada.current = true;
    const { rascunho: r, mudou: m } = ultimo.current;
    if (m && r.ok) aoAplicar(r.citacao);
    else aoFechar();
  };
  // Outra janelinha abriu (o Alt+F, por exemplo): esta fecha como no clique fora.
  useUmaJanelinhaPorVez(gravarOuFechar);

  useEffect(() => {
    const aoApertarEsc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      descartando.current = true;
      setTimeout(() => (descartando.current = false));
    };
    document.addEventListener("keydown", aoApertarEsc, true);
    return () => document.removeEventListener("keydown", aoApertarEsc, true);
  }, []);

  // O que a Janelinha chama ao fechar: o Esc descarta; o ✕ e o clique fora gravam o que já está certo.
  const aoFecharAJanelinha = () => {
    if (descartando.current) {
      fechada.current = true;
      aoFechar();
    } else gravarOuFechar();
  };

  const campoDaPagina = (i: number) => corpo.current?.querySelector<HTMLInputElement>(`#jc-pagina-${i}`) ?? null;
  const focarPagina = (i: number) =>
    setTimeout(() => {
      const campo = campoDaPagina(i);
      campo?.focus();
      campo?.select();
    });

  const confirmar = () => {
    if (!rascunho.ok) {
      setErro({ indice: rascunho.indice, mensagem: rascunho.mensagem });
      campoDaPagina(rascunho.indice)?.focus();
      return;
    }
    gravarOuFechar();
  };

  /** Depois de trocar, acrescentar ou tirar uma obra: os campos voltam a refletir a citação nova. */
  const sincronizar = (citacao: Citacao, refazerAsCaixas = false) => {
    setPaginas(descreverJanelinha(citacao).linhas.map((l) => l.pagina));
    const t = textosLivresDa(citacao);
    setTextos(t);
    setAbertos((antes) => (refazerAsCaixas ? comTexto(t) : new Set([...antes, ...comTexto(t)])));
  };

  const abrirTexto = (i: number) => {
    setAbertos((antes) => new Set(antes).add(i));
    setTimeout(() => corpo.current?.querySelector<HTMLInputElement>(`#jc-antes-${i}`)?.focus());
  };
  const mudarTexto = (i: number, parte: keyof TextoLivre, valor: string) => {
    setTextos((atuais) => atuais.map((t, k) => (k === i ? { ...t, [parte]: valor } : t)));
    setErro(null);
  };

  // --- escolher a obra (trocar ou acrescentar)
  const jaNaCitacao = useMemo(() => new Set(obrasDaCitacao(c).map((o, i) => (escolhendo === i ? "" : o.referencia)).filter(Boolean)), [c, escolhendo]);

  const escolher = (r: Referencia, daBiblioteca?: ObraDaBiblioteca) => {
    if (escolhendo === null) return;
    const obra = daBiblioteca && trazerDaBiblioteca ? trazerDaBiblioteca(daBiblioteca) : r;
    if (obra !== r || daBiblioteca) setTrazidas((antes) => [...antes.filter((t) => t.id !== obra.id), obra]);
    // As páginas escritas e ainda não confirmadas ficam: primeiro entram na citação, depois a obra muda.
    const base = rascunho.ok ? rascunho.citacao : c;
    if (escolhendo === "nova") {
      const nova = acrescentarObra(base, obra.id);
      if (!nova.ok) return setErro({ indice: 0, mensagem: nova.mensagem });
      setC(nova.citacao);
      sincronizar(nova.citacao);
      setEscolhendo(null);
      setErro(null);
      focarPagina(descreverJanelinha(nova.citacao).linhas.length - 1);
      return;
    }
    const troca = trocarObra(base, escolhendo, obra.id);
    if (!troca.ok) return setErro({ indice: escolhendo, mensagem: troca.mensagem });
    setC(troca.citacao);
    sincronizar(troca.citacao);
    setEscolhendo(null);
    setErro(null);
    focarPagina(escolhendo);
  };

  const itensDaLista = useMemo(
    () => (escolhendo === null ? [] : itensDaListaDeObras(todas, biblioteca, anosComLetra, jaNaCitacao, escolher, aoCadastrar && (() => { gravarOuFechar(); aoCadastrar(); }))),
    // `escolher` muda a cada desenho, mas só importa com a lista aberta
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [escolhendo, todas, biblioteca, anosComLetra, jaNaCitacao, c, rascunho],
  );

  const voltarDaLista = () => {
    const voltar = escolhendo === "nova" ? linhas.length - 1 : (escolhendo ?? 0);
    setEscolhendo(null);
    focarPagina(Math.max(0, voltar));
  };

  // A lista de obras entra com o foco na busca.
  useEffect(() => {
    if (escolhendo === null) return;
    const t = setTimeout(() => corpo.current?.querySelector<HTMLInputElement>(".ap-menu__busca input")?.focus());
    return () => clearTimeout(t);
  }, [escolhendo]);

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
    // Esc na lista de obras volta para a citação (a Janelinha não fecha); nos outros lugares, ela mesma fecha.
    if (ev.key === "Escape" && escolhendo !== null) {
      ev.preventDefault();
      ev.stopPropagation();
      voltarDaLista();
    }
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

  // A janelinha abre embaixo da citação (o elemento dela); sem ele (os testes), no ponto que a tela deu.
  const elemento = ancora?.() ?? null;
  const ancoraDaPeca = useMemo(() => (elemento ? { current: elemento } : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao]);
  const maisDeUma = linhas.length > 1;

  return (
    <Janelinha
      nome="Editar citação"
      titulo="Citação"
      apoio={maisDeUma ? `${linhas.length} obras` : undefined}
      ancora={ancoraDaPeca}
      largura={420}
      aoFechar={aoFecharAJanelinha}
      pe={
        escolhendo !== null ? undefined : (
          <div className="citar-da-citacao__pe">
            <div className="citar-acoes citar-acoes--varias">
              {acoes.includes("escrever-a-mao") && (
                <Botao variante="quieto" altura={28} onClick={() => aoAbrirJanela(citacaoAgora, "amao")}>
                  Escrever à mão…
                </Botao>
              )}
              {acoes.includes("voltar-ao-automatico") && (
                <Botao variante="quieto" altura={28} onClick={() => aoAplicar(semACitacaoAMao(citacaoAgora))}>
                  Voltar ao automático
                </Botao>
              )}
              {acoes.includes("remover") && (
                <Botao variante="perigoso" altura={28} onClick={aoRemover}>
                  Remover citação
                </Botao>
              )}
            </div>
            <div className="citar-acoes">
              <Botao variante="quieto" onClick={() => aoAbrirJanela(citacaoAgora)}>
                Mais opções…
              </Botao>
              <Botao variante="principal" onClick={confirmar}>
                OK
              </Botao>
            </div>
          </div>
        )
      }
    >
      <div ref={corpo} className="citar-janelinha citar-da-citacao" onKeyDown={aoApertarNaCaixa}>
        {escolhendo !== null ? (
          <div className="citar-troca">
            <p className="citar-apoio">{escolhendo === "nova" ? "Outra obra para esta citação" : "Trocar a obra"}</p>
            <Menu
              rotulo="Obras"
              itens={itensDaLista}
              ancora={ancoraDaPeca}
              aoFechar={voltarDaLista}
              busca={{ rotulo: "Buscar por autor ou título", dica: "Autor ou título" }}
              emPalco
              rodape={
                <p className="arroba-teclas">
                  <span className="teclas-par">
                    <kbd>↑ ↓</kbd> escolher
                  </span>
                  <span className="teclas-par">
                    <kbd>Enter</kbd> {escolhendo === "nova" ? "acrescentar" : "trocar"}
                  </span>
                  <span className="teclas-par">
                    <kbd>Esc</kbd> voltar
                  </span>
                </p>
              }
            />
            {referencias.length === 0 && biblioteca.length === 0 && <p className="citar-apoio">Você ainda não cadastrou nenhuma obra.</p>}
            {erro && <p className="citar-erro">{erro.mensagem}</p>}
          </div>
        ) : (
          <>
            <ul className="citar-obras">
              {linhas.map((_, i) => {
                const resumo = nomeDaObra(i);
                const mensagem = erro?.indice === i ? erro.mensagem : null;
                const obra = porId.get(linhas[i].referencia);
                return (
                  <li key={i} className="citar-obra">
                    <div className="citar-obra__linha">
                      <button
                        type="button"
                        className="citar-obra__nome"
                        onClick={() => setEscolhendo(i)}
                        data-dica="Trocar a obra"
                        aria-label={resumo ? `Obra ${resumo.autores}, ${resumo.ano}. Trocar a obra` : "Obra apagada. Escolher outra obra"}
                      >
                        {resumo ? (
                          <>
                            <span className="citar-obra__texto">
                              <span className="citar-obra__autor">
                                <b>{resumo.autores}</b> ({resumo.ano})
                              </span>
                              <span className="citar-obra__titulo">{resumo.titulo}</span>
                            </span>
                            <Icone nome="abrir-lista" tamanho={18} />
                          </>
                        ) : (
                          <span className="citar-erro">Referência apagada. Escolha a obra de novo.</span>
                        )}
                      </button>
                      <span className="citar-obra__pagina">
                        <CampoDeTexto
                          id={`jc-pagina-${i}`}
                          rotulo={`Página ou localizador da obra ${i + 1}`}
                          placeholder="Página"
                          value={paginas[i] ?? ""}
                          aria-invalid={!!mensagem || undefined}
                          autoComplete="off"
                          {...(i === 0 ? { "data-foco-inicial": "" } : {})}
                          onChange={(v) => {
                            setPaginas((atuais) => atuais.map((p, k) => (k === i ? v : p)));
                            setErro(null);
                          }}
                          onKeyDown={aoEnterNoTexto}
                        />
                      </span>
                      {aoEditarObra && obra && (
                        <BotaoDeIcone
                          nome={`Editar a obra ${resumo?.autores ?? i + 1}`}
                          icone="renomear"
                          altura={28}
                          onClick={() => {
                            gravarOuFechar();
                            aoEditarObra(obra);
                          }}
                        />
                      )}
                      {c.tipo === "parenteses" && linhas.length > 1 && <BotaoDeIcone nome={`Tirar a obra ${i + 1} da citação`} icone="fechar" altura={28} onClick={() => tirar(i)} />}
                    </div>
                    {mensagem && <span className="citar-erro">{mensagem}</span>}
                    {aoForaDaLista && resumo && <ForaDaListaDaObra fora={foraDaLista.includes(linhas[i].referencia)} aoMudar={(f) => aoForaDaLista(linhas[i].referencia, f)} />}
                    {abertos.has(i) ? (
                      <div className="citar-texto-livre">
                        <CampoDeTexto id={`jc-antes-${i}`} rotulo={`Texto antes da obra ${i + 1}`} placeholder="Antes: cf." value={textos[i]?.antes ?? ""} onChange={(v) => mudarTexto(i, "antes", v)} onKeyDown={aoEnterNoTexto} autoComplete="off" />
                        <CampoDeTexto id={`jc-depois-${i}`} rotulo={`Texto depois da obra ${i + 1}`} placeholder="Depois: grifos no original" value={textos[i]?.depois ?? ""} onChange={(v) => mudarTexto(i, "depois", v)} onKeyDown={aoEnterNoTexto} autoComplete="off" />
                      </div>
                    ) : (
                      <span className="citar-obra__mais">
                        <Botao variante="quieto" altura={24} onClick={() => abrirTexto(i)}>
                          Texto antes e depois
                        </Botao>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            {acoes.includes("outra-obra") && (
              <span className="citar-outra-obra">
                <Botao variante="quieto" altura={28} icone="novo" onClick={() => setEscolhendo("nova")}>
                  Outra obra
                </Botao>
              </span>
            )}

            {forma !== null && <FormasDoAutor id="jc-formas" rotulo="Como entra no texto" citacao={citacaoAgora} obra={porId.get(obrasDaCitacao(citacaoAgora)[0]?.referencia ?? "")} atual={forma} previa={previa} aoEscolher={trocarForma} />}

            <div className="citar-referencia citar-da-citacao__previa" aria-live="polite">
              <span className="arroba-na-norma__rotulo">Na norma</span>
              {montada ? (
                <>
                  <span className="citar-da-citacao__texto">
                    <PedacosDaCitacao pedacos={chamadaComANota(montada, referenciaDaNota)} />
                  </span>
                  {montada.automatica && (
                    <span className="citar-apoio">
                      Automático: <PedacosDaCitacao pedacos={montada.automatica} />
                    </span>
                  )}
                  {montada.avisos.map((a, i) => (
                    <span key={i} className="citar-apoio">
                      Atenção: {a.mensagem}
                    </span>
                  ))}
                </>
              ) : (
                <span className="citar-apoio">Escolha a obra para ver como fica na norma.</span>
              )}
            </div>

          </>
        )}
      </div>
    </Janelinha>
  );
}
