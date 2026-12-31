// A tela Biblioteca (R6j; redesenhada na R15g). No alto, numa linha: "Biblioteca", o número de obras, a busca (nome,
// título, ano, DOI, ISBN, endereço ou etiqueta), "Filtrar", o ⋯ (Importar, Exportar, Selecionar, a ordem do cadastro) e
// "Nova obra". A tabela usa a tela inteira: Autor, Ano, Título, Etiquetas e quantas anotações a obra tem; a ordem se troca
// no cabeçalho. Clicar numa obra abre a ficha dela num painel à direita (na janela estreita, embaixo da própria linha);
// ✕, Esc ou clicar de novo fecham. "Voltar a …" aparece para quem veio de um trabalho ou de uma página de anotações.
// "Editar" e "Nova obra" abrem uma janela (R3c). Apagar uma obra em uso pode, com a confirmação de perda: os trabalhos
// ficam com a cópia, "só neste trabalho" (M-45). "Juntar" (M-46) pelo ⋯ de uma repetida, pelo filtro "Repetidas" ou com
// duas obras escolhidas. A lista anda pelas setas; Enter abre; a tecla de menu abre o menu da obra; Delete apaga.

import { ouvirOsNomes } from "../trabalhos/renomear";
import { rolarAteCaber } from "../ObrasDaGaveta";
import { CampoDeBusca } from "../../pecas/CampoDeBusca";
import { useEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent, type MouseEvent as EventoDoMouse, type ReactNode } from "react";
import { anotacoesDaPessoa, type LojaDasAnotacoes } from "../../anotacoes/guardada";
import { codigoDeHoje } from "../../anotacoes/contas";
import { MenuDeEtiquetas, listaDeEtiquetas, useEtiquetas } from "../../anotacoes/tela/MenuDeEtiquetas";
import { nomesDasObras, obraDaAnotacao, quantasAnotacoes } from "../../anotacoes/tela/lista";
import { paginaDaObra } from "../../anotacoes/mudancas";
import { armazenamento, arquivosDeObras, type ArquivoEscolhido } from "../../arquivos/armazenamento";
import { apagarDaBiblioteca, cadastrarNaBiblioteca, juntarNaBiblioteca, mudarNaBiblioteca, obraDaBiblioteca, type ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import type { LojaDaBiblioteca } from "../../biblioteca/guardada";
import type { Referencia } from "../../documento/modelo";
import { AbelhaDaEspera } from "../../marca/Marca";
import { useEspera } from "../../marca/espera";
import { estilosEmbutidos, modeloEmbutido } from "../../modelos/embutidos";
import { normaDoTrabalho } from "../../modelos/norma";
import type { PdfParaLer } from "../../pdf/obra-do-pdf";
import { avisar } from "../../pecas/Aviso";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import { ConfirmacaoDePerda } from "../../pecas/Janela";
import { Etiqueta } from "../../pecas/Etiqueta";
import Icone from "../../pecas/Icone";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Selecionar } from "../../pecas/Selecionar";
import { Vazio } from "../../pecas/Vazio";
import { nomeEntreAspas } from "../../percurso/aspas";
import type { Consultador } from "../../referencias/buscaDoi";
import { oQueFoiColado } from "../../referencias/buscaIsbn";
import { buscarReferencias } from "../../referencias/lista";
import type { PedidoDeEndereco } from "../../referencias/rede";
import { trazerParaALoja } from "../../trazer/biblioteca";
import { escolhaDeArquivos, type EscolhaDeObras } from "../../trazer/arquivos-soltos";
import BibliotecaIndisponivel from "../BibliotecaIndisponivel";
import type { BuscaInicial } from "../BuscaDeObra";
import { estiloDoFormulario, type EstiloDoFormulario } from "../estilo-do-formulario";
import LevarObras, { JanelaExportarObras } from "../LevarObras";
import { useContaDasFaltas } from "../ObrasDaGaveta";
import TrazerObras, { type AoTrazer } from "../TrazerObras";
import TrazerPdfs from "../TrazerPdfs";
import { GavetaDaMoldura, useAteAcabarDeFechar } from "../moldura/GavetaDaMoldura";
import { useBibliotecaDaPessoa } from "../use-biblioteca-da-pessoa";
import { adicionarAoTrabalho, avisoDasAdicionadas } from "./adicionar-ao-trabalho";
import { fraseDaCorrecao } from "./correcao-em-outros";
import { JanelaDaObra } from "./JanelaDaObra";
import { JanelaJuntar } from "./JanelaJuntar";
import { FichaDaObra } from "./FichaDaObra";
import { clicarNaColuna, gravarOrdemDaBiblioteca, lerOrdemDaBiblioteca, ordenarObras, sobe, type ColunaDaOrdem, type OrdemDaBiblioteca } from "./ordem-da-biblioteca";
import { ignorarOQueFaltaComAviso } from "./ignorar-o-que-falta";
import { aQueFica, filtrarAsObras, fraseDeApagar, gruposDeRepetidas, nomeDoFiltro, repetidaDe, trabalhosDaJuntada, usoDasObras, type FiltroDaBiblioteca, type UsoDaObra } from "./lista-da-biblioteca";

/** A largura da ficha da obra, ao lado da tabela, em px. */
const LARGURA_DA_FICHA = 460;

interface Props {
  loja: LojaDaBiblioteca;
  /** Lê os trabalhos da pasta (os testes trocam; no programa, a pasta de verdade). */
  lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
  /** Abre um trabalho ("Usada em", "Voltar a …"). */
  aoAbrirTrabalho: (arquivo: string) => void;
  /** De onde a pessoa veio, para o botão "Voltar a “nome”": o trabalho, pela coluna Referências, ou uma página de anotações (R15c). */
  voltarA?: { arquivo: string; nome: string } | { aoVoltar: () => void; nome: string };
  /** A obra que já vem aberta (R15c). */
  obraAberta?: string;
  /** Abre a página de anotações de uma obra (R15c). */
  aoAbrirAnotacoes?: (codigo: string) => void;
  /** Quem consulta o Crossref e pede o ISBN e o título. Só os testes trocam. */
  consultar?: Consultador;
  pedir?: PedidoDeEndereco;
  /** O estilo da referência. Sem isto, a norma do trabalho mexido por último (sem trabalho, a ABNT). Só os testes trocam. */
  estilo?: EstiloDoFormulario;
  /** A etiqueta já filtrada, quando se vem das Anotações (R15g). */
  etiquetaPedida?: string;
  /** As anotações e as etiquetas. Só os testes trocam. */
  anotacoes?: LojaDasAnotacoes;
  /** Só os testes trocam: quem lê e grava o arquivo de um trabalho ("Adicionar a um trabalho"). */
  guarda?: Parameters<typeof adicionarAoTrabalho>[0];
}

type Leitura = { tipo: "lendo" } | { tipo: "lidos"; trabalhos: TrabalhoDaPasta[] } | { tipo: "falhou" };

/** O menu de uma obra, pela tecla de menu (e, no "Selecionar", o das etiquetas). */
type Aberto = { tipo: "menu"; codigo: string; ancora: HTMLElement };

type JanelaAberta =
  | { tipo: "editar"; codigo: string }
  | { tipo: "nova"; inicial?: BuscaInicial }
  | { tipo: "apagar"; codigos: string[] }
  | { tipo: "juntar"; codigos: [string, string] };

/** A norma se monta uma vez: o "Faltam dados" a pede a cada obra, e numa biblioteca grande montá-la de novo pesa (R15g). */
function umaVez<T>(f: () => T): () => T {
  let feito: { valor: T } | null = null;
  return () => (feito ??= { valor: f() }).valor;
}

/** A norma sem nenhum trabalho: a ABNT. A tela usa a do trabalho mexido por último (R15g). */
export const estiloDaBiblioteca = (() => {
  let guardado: EstiloDoFormulario | null = null;
  return () => (guardado ??= estiloDoFormulario(umaVez(() => normaDoTrabalho(modeloEmbutido("ABNT"), estilosEmbutidos()))));
})();

/** A norma do trabalho mexido por último, para mostrar uma referência fora de um trabalho (R15g; "Exportar em Word…", R15f). */
export function estiloDoUltimoTrabalho(trabalhos: ReadonlyArray<Pick<TrabalhoDaPasta, "modelo" | "ajustes" | "idioma"> & { modificado?: number }> | null): EstiloDoFormulario {
  const ultimo = trabalhos?.filter((t) => t.modelo).sort((a, b) => (b.modificado ?? 0) - (a.modificado ?? 0))[0];
  if (!ultimo?.modelo) return estiloDaBiblioteca();
  const { modelo, ajustes, idioma } = ultimo;
  return estiloDoFormulario(umaVez(() => normaDoTrabalho(modelo, estilosEmbutidos(), ajustes?.[modelo.identificacao.nome] ?? {}, idioma)));
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** A busca é de endereço (DOI, ISBN, URL)? Então ela também pode buscar a obra fora (Nova obra). */
const buscaDeFora = (texto: string) => {
  const t = oQueFoiColado(texto.trim()).tipo;
  return t === "doi" || t === "isbn" || t === "endereco";
};

/** A janela tem menos que isto? Na estreita a obra abre embaixo da linha, sem painel. */
function useMenorQue(largura: number): boolean {
  const consulta = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(`(max-width: ${largura - 1}px)`) : null);
  const [menor, setMenor] = useState(() => !!consulta()?.matches);
  useEffect(() => {
    const c = consulta();
    if (!c) return;
    const mudou = () => setMenor(c.matches);
    mudou();
    c.addEventListener?.("change", mudou);
    return () => c.removeEventListener?.("change", mudou);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [largura]);
  return menor;
}

export function TelaBiblioteca({ loja, lerTrabalhos, aoAbrirTrabalho, voltarA, obraAberta, etiquetaPedida, anotacoes = anotacoesDaPessoa, aoAbrirAnotacoes, consultar, pedir, estilo: estiloDeFora, guarda = armazenamento }: Props) {
  const { estado, biblioteca, erroAoGravar } = useBibliotecaDaPessoa(loja);
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const [releitura, setReleitura] = useState(0);
  const esperaDosTrabalhos = useEspera(leitura.tipo === "lendo");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroDaBiblioteca>(() => (etiquetaPedida ? { tipo: "etiqueta", codigo: etiquetaPedida, nome: "" } : { tipo: "todas" }));
  const [ordem, setOrdem] = useState<OrdemDaBiblioteca>(lerOrdemDaBiblioteca);
  const [aberta, setAberta] = useState<string | null>(obraAberta ?? null);
  const [selecionando, setSelecionando] = useState(false);
  const [escolhidas, setEscolhidas] = useState<ReadonlySet<string>>(new Set());
  const [vez, setVez] = useState<string | null>(obraAberta ?? null);
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const [trazendo, setTrazendo] = useState<ArquivoEscolhido | null>(null);
  const [pdfs, setPdfs] = useState<PdfParaLer[] | null>(null);
  const [soltando, setSoltando] = useState(false);
  const [filtrando, setFiltrando] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [exportando, setExportando] = useState(false);
  const [etiquetando, setEtiquetando] = useState(false);
  const [menuDeEtiquetasAberto, setMenuDeEtiquetasAberto] = useState(false);
  /** A obra recém-salva, a mostrar (R14c). */
  const [aMostrar, setAMostrar] = useState<string | null>(obraAberta ?? null);
  const estreita = useMenorQue(1100);
  const apertada = useMenorQue(1300);
  const lista = useRef<HTMLUListElement>(null);
  const botaoDoFiltro = useRef<HTMLButtonElement>(null);
  const botaoMais = useRef<HTMLButtonElement>(null);
  const botaoDasEtiquetas = useRef<HTMLButtonElement>(null);

  // Os trabalhos, lidos ao abrir a tela e depois de "Adicionar a um trabalho": é deles que vem o "Usada em".
  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (trabalhos) => vivo && setLeitura({ tipo: "lidos", trabalhos }),
      () => vivo && setLeitura({ tipo: "falhou" }),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releitura]);
  // O "Desfazer" de uma troca de nome chega aqui com a tela aberta (R14d): o "Usada em" diz os nomes de agora.
  useEffect(() => ouvirOsNomes(() => setReleitura((n) => n + 1)), []);

  const [, mudouAsAnotacoes] = useReducer((n: number) => n + 1, 0);
  useEffect(() => anotacoes.ouvir(mudouAsAnotacoes), [anotacoes]);
  const asEtiquetas = useEtiquetas(anotacoes);
  const etiquetas = asEtiquetas?.tipo === "pronta" ? asEtiquetas.etiquetas : null;
  const daAnotacao = anotacoes.atual();

  const trabalhos = leitura.tipo === "lidos" ? leitura.trabalhos : null;
  const uso = useMemo(() => (biblioteca && trabalhos ? usoDasObras(biblioteca, trabalhos) : null), [biblioteca, trabalhos]);
  const repetidas = useMemo(() => (biblioteca ? gruposDeRepetidas(biblioteca) : []), [biblioteca]);
  const todas = useMemo(() => biblioteca?.obras ?? [], [biblioteca]);
  const porCodigo = useMemo(() => new Map(todas.map((o) => [o.codigo, o])), [todas]);
  const referencias = useMemo(() => todas.map((o) => o.obra), [todas]);
  const chamar = useMemo(() => nomesDasObras(biblioteca), [biblioteca]);
  const nomes = useMemo(() => new Map(todas.map((o) => [o.codigo, chamar(obraDaAnotacao(o))])), [todas, chamar]);

  // Uma norma só na tela: a do trabalho mexido por último; enquanto os trabalhos são lidos, os pontos esperam.
  const estiloDaNorma = useMemo(() => estiloDeFora ?? estiloDoUltimoTrabalho(trabalhos), [estiloDeFora, trabalhos]);
  // "Faltam dados" (R4b-3): a mesma conta da gaveta.
  const { faltam, contou: contouAsFaltas } = useContaDasFaltas(referencias, leitura.tipo === "lendo" ? undefined : estiloDaNorma);

  /** Quantas anotações cada obra tem, pelo código dela. */
  const comAnotacoes = useMemo(() => {
    const saida = new Map<string, number>();
    if (!daAnotacao) return saida;
    const deHoje = codigoDeHoje(biblioteca);
    for (const o of todas) {
      const p = paginaDaObra(daAnotacao, o.codigo, deHoje);
      const n = p ? quantasAnotacoes(p) : 0;
      if (n) saida.set(o.codigo, n);
    }
    return saida;
  }, [daAnotacao, todas, biblioteca]);
  const paginaDe = (codigo: string) => (daAnotacao ? paginaDaObra(daAnotacao, codigo, codigoDeHoje(biblioteca)) : undefined);

  const sobre = useMemo(() => ({ anotacoes: comAnotacoes, faltam, ...(etiquetas ? { etiquetas: etiquetas.obras } : {}) }), [comAnotacoes, faltam, etiquetas]);
  const nomesDasEtiquetas = useMemo(() => new Map((etiquetas?.lista ?? []).map((e) => [e.codigo, e.nome])), [etiquetas]);
  const vistas = useMemo(() => {
    const filtradas = filtrarAsObras(todas, filtro, uso, repetidas, sobre);
    const porObra = (r: Referencia) => (etiquetas?.obras[r.id] ?? []).map((c) => nomesDasEtiquetas.get(c) ?? "").join(" ");
    const achadas = new Set(buscarReferencias(filtradas.map((o) => o.obra), busca, porObra).map((r) => r.id));
    const ordenadas = filtro.tipo === "repetidas" ? filtradas.map((o) => o.obra) : ordenarObras(filtradas.map((o) => o.obra), ordem);
    return ordenadas.filter((r) => achadas.has(r.id)).map((r) => porCodigo.get(r.id)!);
  }, [todas, filtro, uso, repetidas, sobre, busca, ordem, porCodigo, etiquetas, nomesDasEtiquetas]);

  // A etiqueta do filtro que foi apagada (ou tirada da última obra) leva o filtro com ela.
  const etiquetaSumiu = filtro.tipo === "etiqueta" && !!etiquetas && !!biblioteca && !todas.some((o) => etiquetas.obras[o.codigo]?.includes(filtro.codigo));
  useEffect(() => {
    if (etiquetaSumiu) setFiltro({ tipo: "todas" });
  }, [etiquetaSumiu]);

  // Escolhidas que sumiram (apagadas, juntadas) saem da escolha; a obra aberta que sumiu, ou que a busca ou o filtro
  // escondem, fecha (não enquanto o menu de etiquetas dela está aberto).
  useEffect(() => {
    setEscolhidas((atual) => {
      const ficam = new Set([...atual].filter((c) => porCodigo.has(c)));
      return ficam.size === atual.size ? atual : ficam;
    });
    if (biblioteca && aberta && !menuDeEtiquetasAberto && !vistas.some((o) => o.codigo === aberta)) setAberta(null);
  }, [biblioteca, porCodigo, vistas, aberta, menuDeEtiquetasAberto]);

  const linhaDe = (codigo: string) => Array.from(lista.current?.querySelectorAll<HTMLElement>("[data-item]") ?? []).find((el) => el.dataset.item === codigo);
  useEffect(() => {
    if (!aMostrar) return;
    const el = linhaDe(aMostrar)?.closest("li");
    if (!el) return;
    rolarAteCaber(el);
    setAMostrar(null);
  });

  // ---- as ações ------------------------------------------------------------------------------------------------

  const agora = () => new Date().toISOString();

  const salvarObra = (r: Referencia, editando?: Referencia) => {
    const codigo = editando?.id;
    const feito = loja.mudar((b) => (codigo ? { biblioteca: mudarNaBiblioteca(b, codigo, r, agora()), valor: codigo } : (() => {
      const c = cadastrarNaBiblioteca(b, r, agora());
      return { biblioteca: c.biblioteca, valor: c.obra.codigo };
    })()));
    setJanela(null);
    if (!feito) return;
    // A obra salva tem de estar à vista (R14c): a busca ou o filtro que a esconderiam se limpam.
    if (!buscarReferencias([{ ...r, id: feito.valor }], busca).length) setBusca("");
    // A obra nova não está em trabalho, não tem etiqueta nem anotação; a editada pode ter deixado de faltar dados.
    if (codigo ? filtro.tipo === "faltam" : !["todas", "sem-trabalho", "sem-etiqueta"].includes(filtro.tipo)) setFiltro({ tipo: "todas" });
    const usos = uso?.get(feito.valor) ?? [];
    // "Salvar" fica no formulário: a mudança vai para todos os trabalhos, e o aviso diz para quais (R3c).
    const frase = codigo ? fraseDaCorrecao(usos.map((u) => u.nome)) : null;
    if (frase) avisar({ texto: frase });
    setAberta(feito.valor);
    setVez(feito.valor);
    setAMostrar(feito.valor);
  };

  const apagar = (codigos: string[]) => {
    setJanela(null);
    loja.mudar((b) => ({ biblioteca: codigos.reduce((x, c) => apagarDaBiblioteca(x, c), b), valor: null }));
    if (codigos.length > 1) cancelarSelecao();
    avisar({ texto: codigos.length === 1 ? "A obra foi apagada da Biblioteca." : `${codigos.length} obras foram apagadas da Biblioteca.` });
  };

  const juntar = (fica: ObraDaBiblioteca, sai: ObraDaBiblioteca, dados: Referencia) => {
    setJanela(null);
    const trabalhosQueMudam = trabalhosDaJuntada(uso, [fica.codigo, sai.codigo]);
    loja.mudar((b) => ({ biblioteca: juntarNaBiblioteca(b, sai.codigo, fica.codigo, agora(), dados), valor: null }));
    cancelarSelecao();
    setAberta(fica.codigo);
    setVez(fica.codigo);
    avisar({ texto: trabalhosQueMudam ? `As duas obras viraram uma. ${trabalhosQueMudam === 1 ? "O trabalho passa" : `Os ${trabalhosQueMudam} trabalhos passam`} a usá-la quando abrir${trabalhosQueMudam === 1 ? "" : "em"}.` : "As duas obras viraram uma." });
  };

  const adicionar = async (codigos: string[], t: TrabalhoDaPasta) => {
    const obras = codigos.map((c) => porCodigo.get(c)).filter((o): o is ObraDaBiblioteca => !!o);
    try {
      const feito = await adicionarAoTrabalho(guarda, t.arquivo, obras);
      avisar({ texto: avisoDasAdicionadas(feito, t.nome), acoes: [{ rotulo: "Abrir", aoClicar: () => aoAbrirTrabalho(t.arquivo) }] });
      if (codigos.length > 1) cancelarSelecao();
      setReleitura((n) => n + 1);
    } catch (e) {
      avisar({ texto: `Não consegui adicionar ${obras.length === 1 ? "a obra" : "as obras"} a ${nomeEntreAspas(t.nome)}: ${(e as Error).message}.`, erro: true });
    }
  };

  /** Importar: só a biblioteca (a tela Biblioteca não tem trabalho aberto). */
  const aoTrazer: AoTrazer = (trazidas, tambem) => {
    const r = trazerParaALoja(loja, trazidas, tambem);
    return r ? { entraram: r.entraram, jaEstavam: r.jaEstavam } : null;
  };
  const abrirEscolha = (escolha: EscolhaDeObras) => {
    if (escolha.tipo === "arquivo") setTrazendo(escolha.arquivo);
    else setPdfs(escolha.pdfs);
  };
  const importar = async () => {
    try {
      const escolha = await arquivosDeObras.escolher();
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      avisar({ texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo.", erro: true });
    }
  };
  const soltar = async (arquivos: File[]) => {
    if (janela || trazendo || pdfs || estado?.tipo !== "pronta") return;
    try {
      const escolha = await escolhaDeArquivos(arquivos);
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      avisar({ texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo.", erro: true });
    }
  };

  // ---- Selecionar --------------------------------------------------------------------------------------------------

  const cancelarSelecao = () => {
    setSelecionando(false);
    setEscolhidas(new Set());
  };
  const alternarEscolha = (codigo: string) =>
    setEscolhidas((atual) => {
      const n = new Set(atual);
      if (n.has(codigo)) n.delete(codigo);
      else n.add(codigo);
      return n;
    });
  const modoDeEscolha = selecionando || escolhidas.size > 0;
  const ultimaClicada = useRef<string | null>(null);

  const clicarNaObra = (o: ObraDaBiblioteca, e: EventoDoMouse) => {
    setVez(o.codigo);
    // Ctrl+clique e Shift+clique escolhem, como com arquivos no Windows (R3c); no modo Selecionar, o clique escolhe.
    if (e.shiftKey && ultimaClicada.current) {
      const codigos = vistas.map((x) => x.codigo);
      const [i, j] = [codigos.indexOf(ultimaClicada.current), codigos.indexOf(o.codigo)];
      if (i >= 0 && j >= 0) {
        setEscolhidas((atual) => new Set([...atual, ...codigos.slice(Math.min(i, j), Math.max(i, j) + 1)]));
        return;
      }
    }
    ultimaClicada.current = o.codigo;
    if (e.ctrlKey || e.metaKey || modoDeEscolha) {
      alternarEscolha(o.codigo);
      return;
    }
    setAberta((a) => (a === o.codigo ? null : o.codigo));
  };

  /**
   * "Ignorar os dados que faltam" no ⋯ (R11b): a obra ganha a marca em tudo o que falta agora e é gravada como no Salvar
   * do "Editar…" (os trabalhos que a usam recebem a mudança ao abrir). O "Desfazer" do aviso tira só essas marcas.
   */
  const ignorarOQueFalta = (o: ObraDaBiblioteca) =>
    ignorarOQueFaltaComAviso(o.obra, faltam.get(o.codigo) ?? [], (mudar) =>
      !!loja.mudar((b) => {
        const atual = obraDaBiblioteca(b, o.codigo);
        return { biblioteca: atual ? mudarNaBiblioteca(b, o.codigo, mudar(atual.obra), agora()) : b, valor: !!atual };
      })?.valor,
    );

  // ---- os menus ------------------------------------------------------------------------------------------------------

  /** O que a ficha tem a mais, e a tecla de menu na linha (que também edita). */
  const itensDoMais = (o: ObraDaBiblioteca): ItemDoMenu[] => {
    const outra = repetidaDe(o.codigo, repetidas);
    return [
      ...(outra ? [{ tipo: "item" as const, id: "juntar", rotulo: "Juntar com a repetida…", icone: "duplicar" as const, aoEscolher: () => setJanela({ tipo: "juntar", codigos: [o.codigo, outra.codigo] }) }] : []),
      ...(faltam.has(o.codigo) ? [{ tipo: "item" as const, id: "ignorar-o-que-falta", rotulo: "Ignorar os dados que faltam", aoEscolher: () => ignorarOQueFalta(o) }] : []),
      { tipo: "separador", id: "s1" },
      { tipo: "item", id: "apagar", rotulo: "Apagar da biblioteca…", icone: "apagar", atalho: "Delete", perigoso: true, aoEscolher: () => setJanela({ tipo: "apagar", codigos: [o.codigo] }) },
    ];
  };
  const itensDaObra = (o: ObraDaBiblioteca): ItemDoMenu[] => [{ tipo: "item", id: "editar", rotulo: "Editar…", icone: "renomear", aoEscolher: () => setJanela({ tipo: "editar", codigo: o.codigo }) }, ...itensDoMais(o)];

  const itensDeAdicionar = (codigos: string[]): ItemDoMenu[] => {
    if (!trabalhos) return [{ tipo: "item", id: "lendo", rotulo: leitura.tipo === "falhou" ? "Não consegui ler os trabalhos" : "Lendo os trabalhos…", desativado: true, aoEscolher: () => {} }];
    if (trabalhos.length === 0) return [{ tipo: "item", id: "nenhum", rotulo: "Nenhum trabalho ainda", desativado: true, aoEscolher: () => {} }];
    return [...trabalhos]
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((t): ItemDoMenu => ({ tipo: "item", id: t.arquivo, rotulo: t.nome, icone: "trabalho", aoEscolher: () => void adicionar(codigos, t) }));
  };

  /** "Filtrar": um filtro por vez; escolher de novo tira. */
  const itensDoFiltro = (): ItemDoMenu[] => {
    const opcao = (id: string, rotulo: string, novo: FiltroDaBiblioteca, marcado: boolean): ItemDoMenu => ({
      tipo: "item",
      id,
      rotulo,
      // "Faltam dados" não diz um número antes de a conta terminar (R19c: dizia 0).
      ...(novo.tipo === "faltam" && !contouAsFaltas ? {} : { atalho: String(filtrarAsObras(todas, novo, uso, repetidas, sobre).length) }),
      marcado,
      aoEscolher: () => setFiltro(marcado ? { tipo: "todas" } : novo),
    });
    const comObras = listaDeEtiquetas(asEtiquetas).filter((e) => todas.some((o) => etiquetas?.obras[o.codigo]?.includes(e.codigo)));
    return [
      ...(comObras.length ? [{ tipo: "grupo" as const, id: "g-etiqueta", rotulo: "Etiqueta" }] : []),
      ...comObras.map((e) => opcao(`e-${e.codigo}`, e.nome, { tipo: "etiqueta", codigo: e.codigo, nome: e.nome }, filtro.tipo === "etiqueta" && filtro.codigo === e.codigo)),
      ...(trabalhos?.length ? [{ tipo: "grupo" as const, id: "g-trabalho", rotulo: "Trabalho" }] : []),
      ...[...(trabalhos ?? [])]
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
        .map((t) => opcao(`t-${t.arquivo}`, t.nome, { tipo: "trabalho", arquivo: t.arquivo, nome: t.nome }, filtro.tipo === "trabalho" && filtro.arquivo === t.arquivo)),
      { tipo: "grupo", id: "g-mostrar", rotulo: "Mostrar" },
      opcao("com-anotacoes", "Com anotações", { tipo: "com-anotacoes" }, filtro.tipo === "com-anotacoes"),
      opcao("faltam", "Faltam dados", { tipo: "faltam" }, filtro.tipo === "faltam"),
      ...(etiquetas ? [opcao("sem-etiqueta", "Sem etiqueta", { tipo: "sem-etiqueta" }, filtro.tipo === "sem-etiqueta")] : []),
      opcao("sem-trabalho", "Sem trabalho", { tipo: "sem-trabalho" }, filtro.tipo === "sem-trabalho"),
      ...(repetidas.length ? [opcao("repetidas", "Repetidas", { tipo: "repetidas" }, filtro.tipo === "repetidas")] : []),
    ];
  };

  const itensDoAlto = (): ItemDoMenu[] => [
    { tipo: "item", id: "importar", rotulo: "Importar…", icone: "importar", dica: "Importar obras do Zotero, do Mendeley, de outro programa ou de PDFs", aoEscolher: () => void importar() },
    { tipo: "item", id: "exportar", rotulo: "Exportar…", icone: "exportar", dica: "Exportar as obras para o Zotero, o Mendeley ou outro programa", aoEscolher: () => setExportando(true) },
    { tipo: "item", id: "selecionar", rotulo: "Selecionar", icone: "selecionar", chave: true, marcado: modoDeEscolha, aoEscolher: () => (modoDeEscolha ? cancelarSelecao() : setSelecionando(true)) },
    { tipo: "separador", id: "s-ordem" },
    { tipo: "item", id: "cadastro", rotulo: "Cadastradas por último", chave: true, marcado: ordem.por === "cadastro", desativado: filtro.tipo === "repetidas", aoEscolher: () => trocarOrdem({ por: ordem.por === "cadastro" ? "autor" : "cadastro", invertida: false }) },
  ];

  const trocarOrdem = (nova: OrdemDaBiblioteca) => {
    setOrdem(nova);
    gravarOrdemDaBiblioteca(nova);
  };

  // ---- o teclado: a lista é uma parada do Tab; as setas andam, Enter abre, a tecla de menu abre o ⋯ ----------------

  const teclar = (e: KeyboardEvent<HTMLUListElement>) => {
    const itens = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-item]"));
    const i = itens.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const o = porCodigo.get(itens[i].dataset.item!);
    if (!o) return;
    const ir = (j: number) => {
      e.preventDefault();
      const alvo = itens[Math.max(0, Math.min(itens.length - 1, j))];
      setVez(alvo.dataset.item!);
      alvo.focus();
      // Com o painel aberto, as setas passam para a obra de cima ou de baixo.
      if (aberta && !estreita && !modoDeEscolha) setAberta(alvo.dataset.item!);
    };
    if (e.key === "ArrowDown") ir(i + 1);
    else if (e.key === "ArrowUp") ir(i - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(itens.length - 1);
    else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
      e.preventDefault();
      setAberto({ tipo: "menu", codigo: o.codigo, ancora: itens[i] });
    } else if (e.key === "Delete") {
      e.preventDefault();
      setJanela({ tipo: "apagar", codigos: modoDeEscolha && escolhidas.size ? [...escolhidas] : [o.codigo] });
    } else if (e.key === " " && modoDeEscolha) {
      e.preventDefault();
      alternarEscolha(o.codigo);
    }
  };

  // ---- a linha ------------------------------------------------------------------------------------------------------

  const fecharOPainel = () => {
    const voltar = aberta;
    setAberta(null);
    if (voltar) setTimeout(() => linhaDe(voltar)?.focus());
  };

  const pronta = estado?.tipo === "pronta";
  const painelAberto = !estreita && !modoDeEscolha && !!aberta && !!porCodigo.get(aberta);
  // As etiquetas só voltam à tabela quando a ficha acabou de sair (R18b): antes disso, não há lugar para elas.
  const painelNaTela = useAteAcabarDeFechar(painelAberto);
  const semEtiquetas = estreita || painelNaTela;

  const ficha = (o: ObraDaBiblioteca) => (
    <FichaDaObra
      key={o.codigo}
      obra={o}
      estilo={estiloDaNorma}
      pagina={paginaDe(o.codigo)}
      usos={uso ? (uso.get(o.codigo) ?? []) : null}
      faltam={faltam.get(o.codigo)}
      estreita={estreita}
      itensDoMais={() => itensDoMais(o)}
      itensDeAdicionar={() => itensDeAdicionar([o.codigo])}
      existe={(c) => porCodigo.has(c)}
      anotacoes={anotacoes}
      aoEditar={() => setJanela({ tipo: "editar", codigo: o.codigo })}
      aoAbrirTrabalho={aoAbrirTrabalho}
      {...(aoAbrirAnotacoes ? { aoAbrirAnotacoes: () => aoAbrirAnotacoes(o.codigo) } : {})}
      aoFechar={fecharOPainel}
      aoAbrirOMenuDeEtiquetas={setMenuDeEtiquetasAberto}
    />
  );

  const linha = (o: ObraDaBiblioteca, primeira: boolean) => {
    const n = nomes.get(o.codigo);
    const semAutor = n?.embaixo === "sem autor";
    const aberturaAqui = aberta === o.codigo && !modoDeEscolha;
    const escolhida = escolhidas.has(o.codigo);
    const naVez = vez === o.codigo || (!vez && primeira) || (!!vez && !vistas.some((x) => x.codigo === vez) && primeira);
    const falta = faltam.get(o.codigo);
    const textoDaFalta = falta ? `Faltam dados: ${falta.map((d) => d.rotulo).join(", ")}` : "";
    const delaEtiquetas = etiquetas ? (etiquetas.obras[o.codigo] ?? []).map((c) => nomesDasEtiquetas.get(c)).filter((x): x is string => !!x).sort((x, y) => x.localeCompare(y, "pt-BR")) : [];
    const quantas = comAnotacoes.get(o.codigo);
    const titulo = n?.titulo ?? o.obra.titulo;
    return (
      <li key={o.codigo} className="ob-linha" data-aberta={aberturaAqui ? "" : undefined} data-escolhida={escolhida ? "" : undefined}>
        <div className="ob-faixa">
          {modoDeEscolha ? (
            <span className="ob-linha__escolha">
              <Selecionar nome={`Escolher ${titulo}`} marcado={escolhida} tabIndex={-1} aoMudar={() => alternarEscolha(o.codigo)} />
            </span>
          ) : null}
          <button
            type="button"
            className="ob-item"
            data-item={o.codigo}
            tabIndex={naVez ? 0 : -1}
            aria-expanded={modoDeEscolha ? undefined : aberturaAqui}
            aria-pressed={modoDeEscolha ? escolhida : undefined}
            aria-current={aberturaAqui && !estreita ? "true" : undefined}
            onFocus={() => setVez(o.codigo)}
            onClick={(e) => clicarNaObra(o, e)}
          >
            <span className="ob-col-autor">{semAutor ? <span className="ob-sem-autor">Sem autor</span> : n?.nome}</span>
            <span className="ob-col-ano">{n?.ano}</span>
            <span className="ob-col-titulo">
              {falta ? <span className="ob-ponto" role="img" aria-label={textoDaFalta} data-dica={textoDaFalta} /> : null}
              <span className="ob-titulo-texto">{titulo}</span>
            </span>
            {semEtiquetas ? null : (
              <span className="ob-col-etiquetas">
                {delaEtiquetas.slice(0, 2).map((e) => (
                  <Etiqueta key={e} tom="cinza">
                    {e}
                  </Etiqueta>
                ))}
                {delaEtiquetas.length > 2 ? <span className="ob-mais-etiquetas">+{delaEtiquetas.length - 2}</span> : null}
              </span>
            )}
          </button>
          <span className="ob-col-anotacoes">
            {quantas ? (
              aoAbrirAnotacoes ? (
                <button type="button" className="ob-anotacoes" aria-label={`Abrir as anotações de ${titulo}: ${quantas}`} data-dica={quantas === 1 ? "Abrir a anotação" : "Abrir as anotações"} tabIndex={-1} onClick={() => aoAbrirAnotacoes(o.codigo)}>
                  <Icone nome="anotacoes" tamanho={15} />
                  {quantas}
                </button>
              ) : (
                <span className="ob-anotacoes">
                  <Icone nome="anotacoes" tamanho={15} />
                  {quantas}
                </span>
              )
            ) : null}
          </span>
          <span className="ob-seta" aria-hidden="true">
            <Icone nome="seta-direita" tamanho={15} />
          </span>
        </div>
        {estreita && aberturaAqui ? ficha(o) : null}
      </li>
    );
  };

  // ---- a tela ------------------------------------------------------------------------------------------------------

  const escolhidasNaOrdem = vistas.filter((o) => escolhidas.has(o.codigo));
  const janelaDeApagar = janela?.tipo === "apagar" ? janela.codigos.map((c) => porCodigo.get(c)).filter((o): o is ObraDaBiblioteca => !!o) : null;
  const juntando = janela?.tipo === "juntar" ? janela.codigos.map((c) => porCodigo.get(c)) : null;
  const editando = janela?.tipo === "editar" ? porCodigo.get(janela.codigo) : undefined;
  const comArquivos = (e: React.DragEvent) => [...e.dataTransfer.types].includes("Files");
  const comAlgo = pronta && todas.length > 0;
  const nomeDoEscolhido = filtro.tipo === "etiqueta" ? (nomesDasEtiquetas.get(filtro.codigo) ?? filtro.nome) : nomeDoFiltro(filtro);
  const irDeVolta = () => (voltarA ? ("arquivo" in voltarA ? aoAbrirTrabalho(voltarA.arquivo) : voltarA.aoVoltar()) : undefined);
  const cabecalho = (por: ColunaDaOrdem, rotulo: string, classe: string): ReactNode => {
    const vale = ordem.por === por && filtro.tipo !== "repetidas";
    return (
      <span className={classe}>
        <button
          type="button"
          className="ob-ordenar"
          disabled={filtro.tipo === "repetidas"}
          aria-label={vale ? `${rotulo}, ordenado ${sobe(ordem) ? "do primeiro ao último" : "do último ao primeiro"}; inverter` : `Ordenar por ${rotulo.toLowerCase()}`}
          onClick={() => trocarOrdem(clicarNaColuna(ordem, por))}
        >
          {rotulo}
          {vale ? <Icone nome={sobe(ordem) ? "subir" : "descer"} tamanho={15} /> : null}
        </button>
      </span>
    );
  };

  return (
    <div
      className="tt-tela ob-tela"
      data-painel={painelAberto ? "" : undefined}
      data-soltando={soltando ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented || aberto || janela) return;
        const alvo = e.target as HTMLInputElement;
        if (alvo.tagName === "INPUT" && alvo.value) return;
        if (modoDeEscolha) {
          e.preventDefault();
          cancelarSelecao();
        } else if (aberta) {
          e.preventDefault();
          fecharOPainel();
        }
      }}
      onDragEnter={(e) => comArquivos(e) && pronta && setSoltando(true)}
      onDragOver={(e) => {
        if (!comArquivos(e) || !pronta) return;
        e.preventDefault();
        setSoltando(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setSoltando(false)}
      onDrop={(e) => {
        setSoltando(false);
        const arquivos = Array.from(e.dataTransfer.files);
        if (!arquivos.length) return;
        e.preventDefault();
        void soltar(arquivos);
      }}
    >
      <div className="ob-corpo">
        <div className="tt-cabeca ob-cabeca">
          {voltarA ? (
            apertada && painelAberto ? (
              <BotaoDeIcone nome={`Voltar a ${nomeEntreAspas(voltarA.nome)}`} icone="seta-esquerda" altura={36} onClick={irDeVolta} />
            ) : (
              <span className="ob-voltar">
                <Botao variante="quieto" altura={36} icone="seta-esquerda" onClick={irDeVolta}>
                  Voltar a {nomeEntreAspas(voltarA.nome)}
                </Botao>
              </span>
            )
          ) : null}
          <h1 className="tt-cabeca__titulo">Biblioteca</h1>
          {comAlgo ? (
            <span className="ob-contagem" aria-live="polite">
              {/* Com filtro ou busca ligados, o número acompanha o que a lista mostra: "48 de 133 obras" (R8g, linha 38). */}
              {vistas.length === todas.length ? plural(todas.length, "obra", "obras") : `${vistas.length} de ${plural(todas.length, "obra", "obras")}`}
            </span>
          ) : null}
          {comAlgo && leitura.tipo === "lendo" && esperaDosTrabalhos.visivel ? (
            <span className="ob-lendo" role="status">
              <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
              Lendo os trabalhos
            </span>
          ) : null}
          <span className="tt-cabeca__resto" />
          {/* Sem nenhuma obra, a busca, os filtros e o resto não têm o que fazer: o vazio, no meio, já traz Nova obra e
              Importar (polimento da R6m-2). */}
          {comAlgo ? (
            <>
              {filtro.tipo !== "todas" ? (
                <button type="button" className="ob-filtro" data-dica="Tirar o filtro" aria-label={`Tirar o filtro ${nomeDoEscolhido}`} onClick={() => setFiltro({ tipo: "todas" })}>
                  <span>{nomeDoEscolhido}</span>
                  <Icone nome="fechar" tamanho={15} />
                </button>
              ) : null}
              <span className="tt-busca ob-busca">
                <CampoDeBusca
                  rotulo="Buscar obra ou DOI"
                  placeholder="Buscar obra ou DOI"
                  value={busca}
                  onChange={setBusca}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && buscaDeFora(busca)) setJanela({ tipo: "nova", inicial: { chave: Date.now(), texto: busca.trim(), buscarJa: true } });
                  }}
                />
              </span>
              <BotaoDeIcone ref={botaoDoFiltro} nome="Filtrar" icone="filtrar" altura={36} aria-haspopup="menu" aria-expanded={filtrando} ligado={filtrando || filtro.tipo !== "todas"} onClick={() => setFiltrando((f) => !f)} />
              {filtrando ? <Menu rotulo="Filtrar" itens={itensDoFiltro()} ancora={botaoDoFiltro} largura={280} alturaMaxima={480} aoFechar={() => setFiltrando(false)} /> : null}
              <BotaoDeIcone ref={botaoMais} nome="Mais opções da Biblioteca" icone="mais" altura={36} aria-haspopup="menu" aria-expanded={maisAberto} ligado={maisAberto} onClick={() => setMaisAberto((a) => !a)} />
              {maisAberto ? <Menu rotulo="Mais opções da Biblioteca" itens={itensDoAlto()} ancora={botaoMais} largura={264} aoFechar={() => setMaisAberto(false)} /> : null}
              <Botao altura={36} variante="principal" icone="novo" onClick={() => setJanela({ tipo: "nova" })}>
                Nova obra
              </Botao>
            </>
          ) : null}
        </div>

        {estado === null ? (
          <p className="tt-procurando">Abrindo a biblioteca…</p>
        ) : estado.tipo === "indisponivel" ? (
          <BibliotecaIndisponivel erro={estado.erro} esperaAMudanca={estado.esperaAMudanca} loja={loja} lerTrabalhos={lerTrabalhos} aoRefazer={(f) => avisar({ texto: `A biblioteca foi refeita com ${plural(f.obras, "obra", "obras")}. O arquivo de antes ficou como “${f.copia}”, na pasta dos trabalhos.` })} />
        ) : (
          <section className="ob-secao" aria-label="Obras">
            {erroAoGravar ? (
              <p className="ob-erro" role="status">
                {erroAoGravar.charAt(0).toUpperCase() + erroAoGravar.slice(1)}. O programa tenta de novo na próxima mudança.
              </p>
            ) : null}
            {todas.length === 0 ? (
              <Vazio titulo="Nenhuma obra ainda">
                <Botao altura={36} icone="importar" onClick={() => void importar()}>
                  Importar…
                </Botao>
                <Botao variante="principal" altura={36} icone="novo" onClick={() => setJanela({ tipo: "nova" })}>
                  Nova obra
                </Botao>
              </Vazio>
            ) : vistas.length === 0 ? (
              busca.trim() && buscaDeFora(busca) ? (
                <Vazio titulo="Esta obra não está na Biblioteca" tamanho={64} nivel={2}>
                  <Botao variante="principal" altura={36} icone="buscar" onClick={() => setJanela({ tipo: "nova", inicial: { chave: Date.now(), texto: busca.trim(), buscarJa: true } })}>
                    Buscar e cadastrar
                  </Botao>
                </Vazio>
              ) : (
                <Vazio titulo={busca.trim() ? "Nenhuma obra com essa busca" : "Nenhuma obra neste filtro"} tamanho={64} nivel={2}>
                  <Botao altura={36} onClick={() => (busca.trim() ? setBusca("") : setFiltro({ tipo: "todas" }))}>
                    {busca.trim() ? "Limpar a busca" : "Tirar o filtro"}
                  </Botao>
                </Vazio>
              )
            ) : (
              <div className="ob-lista" data-escolhendo={modoDeEscolha ? "" : undefined} data-sem-etiquetas={semEtiquetas ? "" : undefined}>
                <div className="ob-lista__cabeca">
                  {modoDeEscolha ? <span /> : null}
                  {cabecalho("autor", "Autor", "ob-col-autor")}
                  {cabecalho("ano", "Ano", "ob-col-ano")}
                  {cabecalho("titulo", "Título", "ob-col-titulo")}
                  {semEtiquetas ? null : <span className="ob-col-etiquetas">Etiquetas</span>}
                  <span className="ob-col-anotacoes">Anotações</span>
                  <span />
                </div>
                <ul ref={lista} className="ob-linhas" aria-label="Obras da Biblioteca" onKeyDown={teclar}>
                  {vistas.map((o, i) => linha(o, i === 0))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>

      <GavetaDaMoldura lado="direita" largura={LARGURA_DA_FICHA}>
        {painelAberto ? (
          <aside className="ob-painel" aria-label="Obra aberta">
            {ficha(porCodigo.get(aberta!)!)}
          </aside>
        ) : null}
      </GavetaDaMoldura>

      {soltando ? (
        <div className="tm-solta" aria-hidden="true">
          Solte o arquivo de obras ou os PDFs aqui
        </div>
      ) : null}

      {modoDeEscolha ? (
        <div className="tt-selecionar" role="region" aria-label="Obras escolhidas">
          <span className="tt-selecionar__quantos" aria-live="polite">
            {escolhidas.size === 0 ? "Nenhuma escolhida" : escolhidas.size === 1 ? "1 escolhida" : `${escolhidas.size} escolhidas`}
          </span>
          <Botao variante="quieto" altura={28} disabled={escolhidas.size === vistas.length} onClick={() => setEscolhidas(new Set(vistas.map((o) => o.codigo)))}>
            Selecionar todas
          </Botao>
          {escolhidas.size > 0 ? <BotaoDeMenu texto="Adicionar a um trabalho" nome="Adicionar as escolhidas a um trabalho" icone="trabalho" itens={() => itensDeAdicionar(escolhidasNaOrdem.map((o) => o.codigo))} /> : null}
          {escolhidas.size > 0 ? (
            <>
              <Botao ref={botaoDasEtiquetas} variante="quieto" altura={28} aria-haspopup="menu" aria-expanded={etiquetando} onClick={() => setEtiquetando((a) => !a)}>
                Etiquetas
              </Botao>
              {etiquetando ? <MenuDeEtiquetas ancora={botaoDasEtiquetas} obras={escolhidasNaOrdem.map((o) => o.codigo)} existe={(c) => porCodigo.has(c)} comDesfazer loja={anotacoes} aoFechar={() => setEtiquetando(false)} /> : null}
            </>
          ) : null}
          {escolhidas.size === 2 ? (
            <Botao variante="quieto" altura={28} onClick={() => setJanela({ tipo: "juntar", codigos: [escolhidasNaOrdem[0].codigo, escolhidasNaOrdem[1].codigo] })}>
              Juntar…
            </Botao>
          ) : null}
          {escolhidas.size > 0 ? <LevarObras variante="quieto" obras={escolhidasNaOrdem.map((o) => o.obra)} nomeDoArquivo="Obras escolhidas" /> : null}
          <BotaoDeIcone nome={escolhidas.size === 1 ? "Apagar a escolhida da biblioteca" : "Apagar as escolhidas da biblioteca"} icone="apagar" perigoso disabled={escolhidas.size === 0} onClick={() => setJanela({ tipo: "apagar", codigos: escolhidasNaOrdem.map((o) => o.codigo) })} />
          <Botao variante="quieto" altura={28} onClick={cancelarSelecao}>
            Cancelar
          </Botao>
        </div>
      ) : null}

      {aberto?.tipo === "menu" && porCodigo.get(aberto.codigo) ? (
        <Menu key={aberto.codigo} rotulo="Mais opções da obra" largura={264} ancora={{ current: aberto.ancora }} itens={itensDaObra(porCodigo.get(aberto.codigo)!)} aoFechar={() => setAberto(null)} />
      ) : null}
      {exportando ? <JanelaExportarObras grupos={[{ id: "todas", rotulo: "", obras: referencias }]} nomeDoArquivo="Biblioteca do Apud Editor" levar={arquivosDeObras.levar} aoFechar={() => setExportando(false)} /> : null}

      {pdfs ? (
        <TrazerPdfs
          pdfs={pdfs}
          existentes={todas.map((o) => o.codigo)}
          outras={referencias}
          biblioteca={biblioteca}
          tambemNoTrabalho={false}
          aoTrazer={aoTrazer}
          aoBuscar={(b) => {
            setPdfs(null);
            setJanela({ tipo: "nova", inicial: { ...b, chave: Date.now() } });
          }}
          aoFechar={() => setPdfs(null)}
          consultar={consultar}
          pedir={pedir}
        />
      ) : null}
      {trazendo ? (
        <TrazerObras arquivo={trazendo} existentes={todas.map((o) => o.codigo)} outras={referencias} biblioteca={biblioteca} tambemNoTrabalho={false} aoTrazer={aoTrazer} aoFechar={() => setTrazendo(null)} />
      ) : null}
      {janela?.tipo === "nova" || editando ? (
        <JanelaDaObra
          base={editando?.obra}
          existentes={todas.map((o) => o.codigo)}
          outras={referencias}
          estilo={estiloDaNorma}
          inicial={janela?.tipo === "nova" ? janela.inicial : undefined}
          consultar={consultar}
          pedir={pedir}
          aoSalvar={salvarObra}
          aoCancelar={() => setJanela(null)}
          aoFecharComRascunho={() => {
            // O que foi escrito fica guardado (R7u-3): "Continuar" reabre a janela como estava.
            const reabrir: JanelaAberta = editando ? { tipo: "editar", codigo: editando.codigo } : { tipo: "nova" };
            setJanela(null);
            avisar({ texto: "Obra não salva", acoes: [{ rotulo: "Continuar", aoClicar: () => setJanela(reabrir) }] });
          }}
        />
      ) : null}
      {janelaDeApagar && janelaDeApagar.length ? (
        <ConfirmacaoDePerda
          titulo={janelaDeApagar.length === 1 ? `Apagar ${tituloCurto(janelaDeApagar[0].obra)} da Biblioteca?` : `Apagar ${janelaDeApagar.length} obras da Biblioteca?`}
          frase="Não dá para desfazer."
          rotuloDoPerigo={janelaDeApagar.length === 1 ? "Apagar a obra" : "Apagar as obras"}
          aoConfirmar={() => apagar(janelaDeApagar.map((o) => o.codigo))}
          aoCancelar={() => setJanela(null)}
        >
          <p className="ob-apagar">{fraseDeApagar(usosJuntos(uso, janelaDeApagar.map((o) => o.codigo)), leitura.tipo === "lidos", janelaDeApagar.length > 1)}</p>
        </ConfirmacaoDePerda>
      ) : null}
      {juntando && juntando[0] && juntando[1] ? (
        (() => {
          const { fica, sai } = aQueFica(juntando[0]!, juntando[1]!, uso, todas);
          return <JanelaJuntar fica={fica} sai={sai} uso={uso} trabalhos={trabalhosDaJuntada(uso, [fica.codigo, sai.codigo])} estilo={estiloDaNorma} aoCancelar={() => setJanela(null)} aoJuntar={(dados) => juntar(fica, sai, dados)} />;
        })()
      ) : null}
    </div>
  );
}

/** Os trabalhos que usam qualquer uma das obras, sem repetir. */
function usosJuntos(uso: ReadonlyMap<string, readonly UsoDaObra[]> | null, codigos: readonly string[]): UsoDaObra[] | undefined {
  if (!uso) return undefined;
  const porArquivo = new Map<string, UsoDaObra>();
  for (const c of codigos) for (const u of uso.get(c) ?? []) porArquivo.set(u.arquivo, u);
  return [...porArquivo.values()];
}

const tituloCurto = (r: Referencia) => nomeEntreAspas([...r.titulo].length > 60 ? `${[...r.titulo].slice(0, 57).join("").trimEnd()}…` : r.titulo);

