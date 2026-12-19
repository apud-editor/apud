// A janelinha de editar a citação (parte 3i; refeita nas peças na R6i, M-21, M-22, M-25, M-26; enxuta na R8e): embaixo
// da citação, sem cobrir o texto citado. À vista, por obra: o nome (um clique troca a obra), a página e o lápis "Editar a
// obra"; "Outra obra"; como a autora ou o autor entra no texto; o resultado "Na norma"; "Cancelar" e "Salvar". O raro fica
// nos "⋯" (escolha do Francisco, 19/12/2026): o da obra tem "Texto antes e depois", "Não mostrar na lista de referências"
// e "Tirar desta citação"; o da janelinha, "Escrever à mão…", "Mais opções…" e "Remover citação". O que está em uso nunca
// fica escondido: o texto antes e depois aparece, e a obra fora da lista diz que está.
//
// Os campos são os mesmos em qualquer norma e em qualquer sistema de citação: o texto da citação vem sempre do motor
// (o `previa`). É uma janelinha de escrever (R8e, linha 6): só "Salvar" e o Enter gravam. O Esc, o ✕ e o clique fora
// fecham sem gravar; com algo mudado, o que estava escrito fica no rascunho, com o aviso "Citação não salva" e
// "Continuar" (`rascunho-da-janelinha.ts`). "Cancelar" descarta calado.
// A janelinha é a peça `Janelinha` (a de "uma peça leve por vez"): a troca de obra e os "⋯" abrem dentro dela, e não num
// menu por cima, porque abrir outro menu fecharia a janelinha.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { EXPLICACAO_DE_FORA_DA_LISTA } from "../telas/MarcasDaObra";
import { Etiqueta } from "../pecas/Etiqueta";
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
import { nomeNaLista, ordenarParaGaveta, resumoDaReferencia } from "../referencias/lista";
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
  /**
   * Fechou sem gravar (o Esc, o ✕, o clique fora, outra janelinha) com algo mudado: o que estava escrito, para o aviso
   * "Citação não salva" e o "Continuar" (R8e). Sem isto, só fecha.
   */
  aoGuardarRascunho?: (r: RascunhoDaCitacao) => void;
  /** O rascunho que o "Continuar" pediu: a janelinha volta como estava. */
  rascunho?: RascunhoDaCitacao;
  /** "Mais opções…": abre a janela completa, já com o que foi mudado aqui. */
  aoAbrirJanela: (c: Citacao, secao?: IdDaSecao) => void;
  aoRemover: () => void;
  /** Fecha sem mudar nada ("Cancelar", ou nada mudou). */
  aoFechar: () => void;
  /** Abre a gaveta de referências para cadastrar uma obra (a última linha da lista de obras). */
  aoCadastrar?: () => void;
  /**
   * As obras citadas que ficam fora da lista de referências, e como mudar isso (5f-4c, a marca da 5f-4b). A marca é
   * da obra no trabalho; desde a R8e, ela também espera o "Salvar". Sem `aoForaDaLista`, a janelinha não a mostra.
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

/** O que a janelinha tinha quando fechou sem gravar (R8e): volta assim pelo "Continuar". */
export interface RascunhoDaCitacao {
  citacao: Citacao;
  paginas: string[];
  textos: TextoLivre[];
  abertos: number[];
  trazidas: Referencia[];
  /** A marca "fora da lista" mudada e ainda não salva, por obra. */
  fora: Array<[string, boolean]>;
}

/** Onde as obras sem autor aparecem pelo título (R8e, linha 37): "Guia de cuidado (2025)", e não "(sem autor) (2025)". */
const nomeDaLinha = (r: Referencia, resumo: { autores: string; titulo: string }) => nomeNaLista(r, resumo);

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
    const nome = nomeDaLinha(r, resumo);
    return {
      tipo: "item",
      id: `${daBib ? "b" : "t"}-${r.id}`,
      forte: nome.nome,
      rotulo: `(${resumo.ano})${resumo.pista ? ` · ${resumo.pista}` : ""}`,
      detalhe: nome.embaixo,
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
  aoGuardarRascunho,
  rascunho: retomado,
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
  const paginasDoOriginal = useMemo(() => descreverJanelinha(original).linhas.map((l) => l.pagina), [original]);
  const [c, setC] = useState<Citacao>(retomado?.citacao ?? original);
  const [paginas, setPaginas] = useState<string[]>(() => retomado?.paginas ?? paginasDoOriginal);
  // O texto livre antes e depois de cada obra (5d-2): as caixas só aparecem quando a pessoa pede, ou quando a obra já tem texto.
  const [textos, setTextos] = useState<TextoLivre[]>(() => retomado?.textos ?? textosLivresDa(original));
  const [abertos, setAbertos] = useState<Set<number>>(() => (retomado ? new Set(retomado.abertos) : comTexto(textosLivresDa(original))));
  /** Escolhendo a obra: a linha a trocar, ou "nova" para acrescentar outra. */
  const [escolhendo, setEscolhendo] = useState<number | "nova" | null>(comecarPorOutraObra && !retomado ? "nova" : null);
  const [erro, setErro] = useState<{ indice: number; mensagem: string } | null>(null);
  /** As obras que vieram da biblioteca enquanto a janelinha está aberta: a lista do trabalho ainda não as tem. */
  const [trazidas, setTrazidas] = useState<Referencia[]>(retomado?.trazidas ?? []);
  /** A marca "fora da lista" mudada aqui, por obra: só vale no "Salvar" (R8e). */
  const [fora, setFora] = useState<Map<string, boolean>>(() => new Map(retomado?.fora ?? []));
  /** O "⋯" aberto: o de uma obra (o índice) ou o da janelinha. */
  const [maisDaObra, setMaisDaObra] = useState<number | null>(null);
  const [maisAberto, setMaisAberto] = useState(false);
  const idDoMais = useId();
  const corpo = useRef<HTMLDivElement>(null);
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

  const estaFora = (id: string) => fora.get(id) ?? foraDaLista.includes(id);
  const foraMudada = [...fora].filter(([id, f]) => f !== foraDaLista.includes(id));
  const citacaoMudou = JSON.stringify(citacaoAgora) !== JSON.stringify(original) || JSON.stringify(paginas) !== JSON.stringify(paginasDoOriginal);
  const mudou = citacaoMudou || foraMudada.length > 0;

  // Mais recente de tudo, para o clique fora, o Esc e a outra janelinha (que são ouvidos de fora do React).
  const ultimo = useRef({ rascunho, mudou, citacaoMudou, foraMudada, guardar: (): RascunhoDaCitacao => ({ citacao: c, paginas, textos, abertos: [...abertos], trazidas, fora: [...fora] }) });
  ultimo.current = { rascunho, mudou, citacaoMudou, foraMudada, guardar: () => ({ citacao: c, paginas, textos, abertos: [...abertos], trazidas, fora: [...fora] }) };

  /** Grava o que mudou (a citação e a marca "fora da lista") e fecha. Devolve false se uma página não se entende. */
  const gravar = (): boolean => {
    if (fechada.current) return true;
    const { rascunho: r, citacaoMudou: cm, foraMudada: fm } = ultimo.current;
    if (!r.ok) return false;
    fechada.current = true;
    for (const [id, f] of fm) aoForaDaLista?.(id, f);
    if (cm) aoAplicar(r.citacao);
    else aoFechar();
    return true;
  };
  /** Fecha sem gravar: o Esc, o ✕, o clique fora, outra janelinha. Com algo mudado, guarda o rascunho e avisa. */
  const fecharSemGravar = () => {
    if (fechada.current) return;
    fechada.current = true;
    if (ultimo.current.mudou && aoGuardarRascunho) aoGuardarRascunho(ultimo.current.guardar());
    else aoFechar();
  };
  /** "Cancelar": descarta calado, porque a pessoa pediu. */
  const cancelar = () => {
    if (fechada.current) return;
    fechada.current = true;
    aoFechar();
  };
  // Outra janelinha abriu (o Alt+F, por exemplo): esta fecha sem gravar, como no clique fora.
  useUmaJanelinhaPorVez(fecharSemGravar);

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
    gravar();
  };

  /** Depois de trocar, acrescentar ou tirar uma obra: os campos voltam a refletir a citação nova. */
  const sincronizar = (citacao: Citacao, refazerAsCaixas = false) => {
    setPaginas(descreverJanelinha(citacao).linhas.map((l) => l.pagina));
    const t = textosLivresDa(citacao);
    setTextos(t);
    setAbertos((antes) => (refazerAsCaixas ? comTexto(t) : new Set([...antes, ...comTexto(t)])));
  };

  const abrirTexto = (i: number) => {
    setMaisDaObra(null);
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

  /** "Editar a obra" e "Nova obra" levam junto o que já foi mudado (como antes da R8e): gravam, se der, e seguem. */
  const levarJunto = () => {
    if (!gravar()) fecharSemGravar();
  };

  const itensDaLista = useMemo(
    () => (escolhendo === null ? [] : itensDaListaDeObras(todas, biblioteca, anosComLetra, jaNaCitacao, escolher, aoCadastrar && (() => { levarJunto(); aoCadastrar(); }))),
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
    setMaisDaObra(null);
    setC(r.citacao);
    sincronizar(r.citacao, true);
    setErro(null);
    focarPagina(Math.max(0, i - 1));
  };

  const mudarFora = (id: string, f: boolean) => {
    setMaisDaObra(null);
    setFora((antes) => new Map(antes).set(id, f));
  };

  const aoApertarNaCaixa = (ev: React.KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    // Esc na lista de obras volta para a citação, e num "⋯" aberto o fecha (a Janelinha não fecha); nos outros lugares,
    // ela mesma fecha.
    if (escolhendo !== null) {
      ev.preventDefault();
      ev.stopPropagation();
      voltarDaLista();
    } else if (maisDaObra !== null || maisAberto) {
      ev.preventDefault();
      ev.stopPropagation();
      const de = maisDaObra;
      setMaisDaObra(null);
      setMaisAberto(false);
      setTimeout(() => (de === null ? document.getElementById(`${idDoMais}-botao`) : document.getElementById(`${idDoMais}-obra-${de}`))?.focus());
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
  const podeTirar = c.tipo === "parenteses" && maisDeUma;

  return (
    <Janelinha
      nome="Editar citação"
      titulo="Citação"
      apoio={maisDeUma ? `${linhas.length} obras` : undefined}
      ancora={ancoraDaPeca}
      largura={420}
      aoFechar={fecharSemGravar}
      pe={
        escolhendo !== null ? undefined : (
          <div className="citar-da-citacao__pe" onKeyDown={aoApertarNaCaixa}>
            <div id={idDoMais} className="citar-mais" role="group" aria-label="Mais ações da citação" hidden={!maisAberto}>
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
              <Botao variante="quieto" altura={28} onClick={() => aoAbrirJanela(citacaoAgora)} data-dica="A janela completa da citação: o capítulo, o tempo de um vídeo e tudo o mais, já com o que foi mudado aqui">
                Mais opções…
              </Botao>
              {acoes.includes("remover") && (
                <Botao variante="quieto-perigoso" altura={28} onClick={aoRemover}>
                  Remover citação
                </Botao>
              )}
            </div>
            <div className="citar-da-citacao__botoes">
              <BotaoDeIcone
                id={`${idDoMais}-botao`}
                nome="Mais ações da citação"
                icone="mais"
                altura={28}
                ligado={maisAberto}
                aria-expanded={maisAberto}
                aria-controls={idDoMais}
                onClick={() => {
                  setMaisDaObra(null);
                  setMaisAberto((a) => !a);
                }}
              />
              <span className="citar-da-citacao__vao" />
              <Botao altura={28} onClick={cancelar}>
                Cancelar
              </Botao>
              <Botao variante="principal" altura={28} onClick={confirmar}>
                Salvar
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
                const nome = obra && resumo ? nomeDaLinha(obra, resumo) : null;
                const foraDaObra = !!aoForaDaLista && !!resumo && estaFora(linhas[i].referencia);
                const idDaObra = `${idDoMais}-obra-${i}`;
                const maisAqui = maisDaObra === i;
                return (
                  <li key={i} className="citar-obra">
                    <div className="citar-obra__linha">
                      <button
                        type="button"
                        className="citar-obra__nome"
                        onClick={() => setEscolhendo(i)}
                        data-dica="Trocar a obra"
                        aria-label={resumo && nome ? `Obra ${nome.nome}, ${resumo.ano}. Trocar a obra` : "Obra apagada. Escolher outra obra"}
                      >
                        {resumo && nome ? (
                          <>
                            <span className="citar-obra__texto">
                              <span className="citar-obra__autor">
                                <b>{nome.nome}</b> ({resumo.ano})
                              </span>
                              <span className="citar-obra__titulo">{nome.embaixo}</span>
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
                          nome={`Editar a obra ${nome?.nome ?? i + 1}`}
                          icone="renomear"
                          altura={28}
                          onClick={() => {
                            levarJunto();
                            aoEditarObra(obra);
                          }}
                        />
                      )}
                      <BotaoDeIcone
                        id={idDaObra}
                        nome={`Mais ações da obra ${nome?.nome ?? i + 1}`}
                        icone="mais"
                        altura={28}
                        ligado={maisAqui}
                        aria-expanded={maisAqui}
                        aria-controls={`${idDaObra}-lista`}
                        onClick={() => {
                          setMaisAberto(false);
                          setMaisDaObra(maisAqui ? null : i);
                        }}
                      />
                    </div>
                    <div id={`${idDaObra}-lista`} className="citar-mais citar-mais--obra" role="group" aria-label={`Mais ações da obra ${nome?.nome ?? i + 1}`} hidden={!maisAqui}>
                      {!abertos.has(i) && (
                        <Botao variante="quieto" altura={28} onClick={() => abrirTexto(i)} data-dica="Um texto antes da obra (“cf.”) ou depois dela (“grifos no original”), dentro da citação">
                          Texto antes e depois
                        </Botao>
                      )}
                      {aoForaDaLista && resumo && (
                        <Botao variante="quieto" altura={28} onClick={() => mudarFora(linhas[i].referencia, !foraDaObra)} data-dica={EXPLICACAO_DE_FORA_DA_LISTA}>
                          {foraDaObra ? "Mostrar na lista de referências" : "Não mostrar na lista de referências"}
                        </Botao>
                      )}
                      {podeTirar && (
                        <Botao variante="quieto" altura={28} onClick={() => tirar(i)}>
                          Tirar desta citação
                        </Botao>
                      )}
                    </div>
                    {mensagem && <span className="citar-erro">{mensagem}</span>}
                    {foraDaObra && (
                      <span className="citar-obra__marca" data-dica={EXPLICACAO_DE_FORA_DA_LISTA}>
                        <Etiqueta>fora da lista de referências</Etiqueta>
                      </span>
                    )}
                    {abertos.has(i) && (
                      <div className="citar-texto-livre">
                        <CampoDeTexto id={`jc-antes-${i}`} rotulo={`Texto antes da obra ${i + 1}`} placeholder="Antes: cf." value={textos[i]?.antes ?? ""} onChange={(v) => mudarTexto(i, "antes", v)} onKeyDown={aoEnterNoTexto} autoComplete="off" />
                        <CampoDeTexto id={`jc-depois-${i}`} rotulo={`Texto depois da obra ${i + 1}`} placeholder="Depois: grifos no original" value={textos[i]?.depois ?? ""} onChange={(v) => mudarTexto(i, "depois", v)} onKeyDown={aoEnterNoTexto} autoComplete="off" />
                      </div>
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
