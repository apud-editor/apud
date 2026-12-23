// A tela Biblioteca (R6j; M-45, M-46, M-48, M-52; desenho R3c, R4b-3 e R4b-6). A barra do alto é a da tela Trabalhos;
// no alto, "Biblioteca", a busca (nome, título, ano, DOI, ISBN ou endereço), "Importar…", "Exportar…" e "Nova obra";
// embaixo, o filtro ("Trabalho: todos", um trabalho, "Sem trabalho", "Repetidas"), a ordem e "Selecionar"; a lista é
// a mesma caixa das telas Trabalhos e Modelos: as colunas Obra, Tipo e "Usada em" (como ligação, em tinta com o sublinhado de mel) e o ⋯.
//
// A obra clicada abre no lugar (fundo marcado), com a referência como sai na ABNT, "Editar", "Adicionar a um trabalho"
// e o ⋯; clicar de novo fecha; uma só aberta. "Usada em" com um trabalho abre o trabalho; com mais de um, a lista dos
// nomes, e cada nome abre o trabalho. Quem chegou pela coluna Referências encontra "Voltar a “o trabalho”" (R3e: só
// nesse caso). "Editar" e "Nova obra" abrem uma janela (R3c). Apagar uma obra em uso pode, com a confirmação de perda:
// os trabalhos ficam com a cópia, "só neste trabalho" (M-45). "Juntar" (M-46) pelo ⋯ de uma repetida, pelo filtro
// "Repetidas" ou com duas obras escolhidas. A lista anda pelas setas; Enter abre; a tecla de menu abre o ⋯; Delete
// apaga.

import { ouvirOsNomes } from "../trabalhos/renomear";
import { rolarAteCaber } from "../ObrasDaGaveta";
import { CampoDeBusca } from "../../pecas/CampoDeBusca";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as EventoDoMouse, useLayoutEffect } from "react";
import { armazenamento, arquivosDeObras, type ArquivoEscolhido } from "../../arquivos/armazenamento";
import { apagarDaBiblioteca, cadastrarNaBiblioteca, juntarNaBiblioteca, mudarNaBiblioteca, obraDaBiblioteca, type ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../../biblioteca/dos-trabalhos";
import type { LojaDaBiblioteca } from "../../biblioteca/guardada";
import type { PedacoDaLista } from "../../citacoes/lista";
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
import { Janelinha } from "../../pecas/Janelinha";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Selecionar } from "../../pecas/Selecionar";
import { Vazio } from "../../pecas/Vazio";
import { nomeEntreAspas } from "../../percurso/aspas";
import type { Consultador } from "../../referencias/buscaDoi";
import { oQueFoiColado } from "../../referencias/buscaIsbn";
import { NOME_DO_TIPO_NA_TELA } from "../../referencias/formulario";
import { resumosComDistintivo } from "../../referencias/distintivo";
import { buscarReferencias, NOME_DA_ORDEM_DA_GAVETA, nomeNaLista, ORDENS_DA_GAVETA, ordenarParaGaveta, type OrdemDaGaveta } from "../../referencias/lista";
import type { PedidoDeEndereco } from "../../referencias/rede";
import { trazerParaALoja } from "../../trazer/biblioteca";
import { escolhaDeArquivos, type EscolhaDeObras } from "../../trazer/arquivos-soltos";
import BibliotecaIndisponivel from "../BibliotecaIndisponivel";
import type { BuscaInicial } from "../BuscaDeObra";
import { estiloDoFormulario, type EstiloDoFormulario } from "../estilo-do-formulario";
import LevarObras from "../LevarObras";
import { PedacosDaLista } from "../ListaDeReferenciasNoTexto";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "../ordem-da-gaveta";
import { useFaltam } from "../ObrasDaGaveta";
import TrazerObras, { type AoTrazer } from "../TrazerObras";
import TrazerPdfs from "../TrazerPdfs";
import { useBibliotecaDaPessoa } from "../use-biblioteca-da-pessoa";
import { adicionarAoTrabalho, avisoDasAdicionadas } from "./adicionar-ao-trabalho";
import { fraseDaCorrecao } from "./correcao-em-outros";
import { JanelaDaObra } from "./JanelaDaObra";
import { JanelaJuntar } from "./JanelaJuntar";
import { ignorarOQueFaltaComAviso } from "./ignorar-o-que-falta";
import { aQueFica, filtrarAsObras, fraseDeApagar, gruposDeRepetidas, nomeDoFiltro, repetidaDe, trabalhosDaJuntada, usadaEmNaLista, usoDasObras, type FiltroDaBiblioteca, type UsoDaObra } from "./lista-da-biblioteca";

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
  /** O estilo da referência (a ABNT). Só os testes trocam. */
  estilo?: EstiloDoFormulario;
  /** Só os testes trocam: quem lê e grava o arquivo de um trabalho ("Adicionar a um trabalho"). */
  guarda?: Parameters<typeof adicionarAoTrabalho>[0];
}

type Leitura = { tipo: "lendo" } | { tipo: "lidos"; trabalhos: TrabalhoDaPasta[] } | { tipo: "falhou" };

/** O que flutua: o ⋯ de uma obra, a lista do "Usada em", ou a lista de trabalhos de "Adicionar a um trabalho". */
type Aberto =
  | { tipo: "menu"; codigo: string; ancora: HTMLElement }
  | { tipo: "usada"; codigo: string; usos: readonly UsoDaObra[]; ancora: HTMLElement }
  | { tipo: "adicionar"; codigos: string[]; ancora: HTMLElement };

type JanelaAberta =
  | { tipo: "editar"; codigo: string }
  | { tipo: "nova"; inicial?: BuscaInicial }
  | { tipo: "apagar"; codigos: string[] }
  | { tipo: "juntar"; codigos: [string, string] };

/** A norma da referência na Biblioteca: a ABNT (a Biblioteca não tem trabalho; R3c). */
export const estiloDaBiblioteca = (() => {
  let guardado: EstiloDoFormulario | null = null;
  return () => (guardado ??= estiloDoFormulario(() => normaDoTrabalho(modeloEmbutido("ABNT"), estilosEmbutidos())));
})();

const plural = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

/** A busca é de endereço (DOI, ISBN, URL)? Então ela também pode buscar a obra fora (Nova obra). */
const buscaDeFora = (texto: string) => {
  const t = oQueFoiColado(texto.trim()).tipo;
  return t === "doi" || t === "isbn" || t === "endereco";
};

export function TelaBiblioteca({ loja, lerTrabalhos, aoAbrirTrabalho, voltarA, obraAberta, aoAbrirAnotacoes, consultar, pedir, estilo = estiloDaBiblioteca(), guarda = armazenamento }: Props) {
  const { estado, biblioteca, erroAoGravar } = useBibliotecaDaPessoa(loja);
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const [releitura, setReleitura] = useState(0);
  const esperaDosTrabalhos = useEspera(leitura.tipo === "lendo");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroDaBiblioteca>({ tipo: "todas" });
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
  const [abertaNoLugar, setAbertaNoLugar] = useState<string | null>(obraAberta ?? null);
  const [selecionando, setSelecionando] = useState(false);
  const [escolhidas, setEscolhidas] = useState<ReadonlySet<string>>(new Set());
  const [vez, setVez] = useState<string | null>(obraAberta ?? null);
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const [janela, setJanela] = useState<JanelaAberta | null>(null);
  const [trazendo, setTrazendo] = useState<ArquivoEscolhido | null>(null);
  const [pdfs, setPdfs] = useState<PdfParaLer[] | null>(null);
  const [soltando, setSoltando] = useState(false);
  const lista = useRef<HTMLUListElement>(null);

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

  const trabalhos = leitura.tipo === "lidos" ? leitura.trabalhos : null;
  const uso = useMemo(() => (biblioteca && trabalhos ? usoDasObras(biblioteca, trabalhos) : null), [biblioteca, trabalhos]);
  const repetidas = useMemo(() => (biblioteca ? gruposDeRepetidas(biblioteca) : []), [biblioteca]);
  const todas = useMemo(() => biblioteca?.obras ?? [], [biblioteca]);
  const porCodigo = useMemo(() => new Map(todas.map((o) => [o.codigo, o])), [todas]);
  const referencias = useMemo(() => todas.map((o) => o.obra), [todas]);
  const resumos = useMemo(() => resumosComDistintivo(referencias), [referencias]);
  // "Faltam dados" (R4b-3): a mesma conta da gaveta, com a norma da Biblioteca (a ABNT; a obra não tem trabalho aqui).
  const faltam = useFaltam(referencias, estilo);
  const vistas = useMemo(() => {
    const filtradas = filtrarAsObras(todas, filtro, uso, repetidas);
    const achadas = new Set(buscarReferencias(filtradas.map((o) => o.obra), busca).map((r) => r.id));
    const ordenadas = filtro.tipo === "repetidas" ? filtradas.map((o) => o.obra) : ordenarParaGaveta(filtradas.map((o) => o.obra), ordem);
    return ordenadas.filter((r) => achadas.has(r.id)).map((r) => porCodigo.get(r.id)!);
  }, [todas, filtro, uso, repetidas, busca, ordem, porCodigo]);

  // Escolhidas que sumiram (apagadas, juntadas) saem da escolha; a obra aberta que sumiu fecha.
  useEffect(() => {
    setEscolhidas((atual) => {
      const ficam = new Set([...atual].filter((c) => porCodigo.has(c)));
      return ficam.size === atual.size ? atual : ficam;
    });
    if (biblioteca && abertaNoLugar && !porCodigo.has(abertaNoLugar)) setAbertaNoLugar(null);
  }, [biblioteca, porCodigo, abertaNoLugar]);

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
    if (!codigo && (filtro.tipo === "trabalho" || filtro.tipo === "repetidas")) setFiltro({ tipo: "todas" });
    const usos = uso?.get(feito.valor) ?? [];
    // "Salvar" fica no formulário: a mudança vai para todos os trabalhos, e o aviso diz para quais (R3c).
    const frase = codigo ? fraseDaCorrecao(usos.map((u) => u.nome)) : null;
    if (frase) avisar({ texto: frase });
    setAbertaNoLugar(feito.valor);
    setVez(feito.valor);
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
    setAbertaNoLugar(fica.codigo);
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
    setAbertaNoLugar((a) => (a === o.codigo ? null : o.codigo));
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

  const itensDaObra = (o: ObraDaBiblioteca): ItemDoMenu[] => {
    const outra = repetidaDe(o.codigo, repetidas);
    return [
      { tipo: "item", id: "editar", rotulo: "Editar…", icone: "renomear", atalho: "Enter", aoEscolher: () => setJanela({ tipo: "editar", codigo: o.codigo }) },
      ...(outra ? [{ tipo: "item" as const, id: "juntar", rotulo: "Juntar com a repetida…", icone: "duplicar" as const, aoEscolher: () => setJanela({ tipo: "juntar", codigos: [o.codigo, outra.codigo] }) }] : []),
      ...(faltam.has(o.codigo) ? [{ tipo: "item" as const, id: "ignorar-o-que-falta", rotulo: "Ignorar os dados que faltam", aoEscolher: () => ignorarOQueFalta(o) }] : []),
      { tipo: "separador", id: "s1" },
      { tipo: "item", id: "apagar", rotulo: "Apagar da biblioteca…", icone: "apagar", atalho: "Delete", perigoso: true, aoEscolher: () => setJanela({ tipo: "apagar", codigos: [o.codigo] }) },
    ];
  };

  const itensDeAdicionar = (codigos: string[]): ItemDoMenu[] => {
    if (!trabalhos) return [{ tipo: "item", id: "lendo", rotulo: leitura.tipo === "falhou" ? "Não consegui ler os trabalhos" : "Lendo os trabalhos…", desativado: true, aoEscolher: () => {} }];
    if (trabalhos.length === 0) return [{ tipo: "item", id: "nenhum", rotulo: "Nenhum trabalho ainda", desativado: true, aoEscolher: () => {} }];
    return [...trabalhos]
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((t): ItemDoMenu => ({ tipo: "item", id: t.arquivo, rotulo: t.nome, icone: "trabalho", aoEscolher: () => void adicionar(codigos, t) }));
  };

  const itensDoFiltro = (): ItemDoMenu[] => [
    { tipo: "item", id: "todas", rotulo: "Todos os trabalhos", marcado: filtro.tipo === "todas", aoEscolher: () => setFiltro({ tipo: "todas" }) },
    { tipo: "item", id: "sem-trabalho", rotulo: "Sem trabalho", marcado: filtro.tipo === "sem-trabalho", desativado: !uso, aoEscolher: () => setFiltro({ tipo: "sem-trabalho" }) },
    { tipo: "item", id: "repetidas", rotulo: "Repetidas", marcado: filtro.tipo === "repetidas", detalhe: repetidas.length ? undefined : "Nenhuma obra repetida", desativado: repetidas.length === 0, aoEscolher: () => setFiltro({ tipo: "repetidas" }) },
    ...(trabalhos?.length
      ? [
          { tipo: "grupo" as const, id: "g-trabalhos", rotulo: "Trabalhos" },
          ...[...trabalhos]
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
            .map((t): ItemDoMenu => ({ tipo: "item", id: `t-${t.arquivo}`, rotulo: t.nome, marcado: filtro.tipo === "trabalho" && filtro.arquivo === t.arquivo, aoEscolher: () => setFiltro({ tipo: "trabalho", arquivo: t.arquivo, nome: t.nome }) })),
        ]
      : []),
  ];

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
    };
    if (e.key === "ArrowDown") ir(i + 1);
    else if (e.key === "ArrowUp") ir(i - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(itens.length - 1);
    else if (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)) {
      e.preventDefault();
      const mais = itens[i].closest("li")?.querySelector<HTMLElement>("[data-mais]");
      if (mais) setAberto({ tipo: "menu", codigo: o.codigo, ancora: mais });
    } else if (e.key === "Delete") {
      e.preventDefault();
      setJanela({ tipo: "apagar", codigos: modoDeEscolha && escolhidas.size ? [...escolhidas] : [o.codigo] });
    } else if (e.key === " " && modoDeEscolha) {
      e.preventDefault();
      alternarEscolha(o.codigo);
    }
  };

  // ---- a linha ------------------------------------------------------------------------------------------------------

  const linha = (o: ObraDaBiblioteca, primeira: boolean) => {
    const resumo = resumos.get(o.codigo);
    const nome = resumo ? nomeNaLista(o.obra, resumo) : null;
    const usos = uso?.get(o.codigo);
    const usada = usadaEmNaLista(usos);
    const aberta = abertaNoLugar === o.codigo && !modoDeEscolha;
    const escolhida = escolhidas.has(o.codigo);
    const menuAberto = aberto?.tipo === "menu" && aberto.codigo === o.codigo;
    const naVez = vez === o.codigo || (!vez && primeira) || (!!vez && !vistas.some((x) => x.codigo === vez) && primeira);
    return (
      <li key={o.codigo} className="ob-linha" data-aberta={aberta ? "" : undefined} data-escolhida={escolhida ? "" : undefined}>
        {modoDeEscolha ? (
          <span className="ob-linha__escolha">
            <Selecionar nome={`Escolher ${resumo?.titulo ?? o.obra.titulo}`} marcado={escolhida} tabIndex={-1} aoMudar={() => alternarEscolha(o.codigo)} />
          </span>
        ) : null}
        <button
          type="button"
          className="ob-item"
          data-item={o.codigo}
          tabIndex={naVez ? 0 : -1}
          aria-expanded={modoDeEscolha ? undefined : aberta}
          aria-pressed={modoDeEscolha ? escolhida : undefined}
          onFocus={() => setVez(o.codigo)}
          onClick={(e) => clicarNaObra(o, e)}
        >
          <span className="ob-col-obra">
            <span className="ob-linha__topo">
              <span className="ob-linha__nome">
                {/* Sem autor, a obra aparece pelo título, como na coluna Referências e na norma (R8e, linha 37). */}
                <b>{nome?.nome}</b> ({resumo?.ano}){resumo?.pista ? <span className="ob-linha__pista"> · {resumo.pista}</span> : null}
              </span>
              {faltam.has(o.obra.id) ? <Etiqueta tom="falta">faltam dados</Etiqueta> : null}
            </span>
            <span className="ob-linha__titulo">{nome?.embaixo}</span>
          </span>
          <span className="ob-col-tipo">{tipoDaObra(o.obra)}</span>
        </button>
        <span className="ob-col-usada">
          {usos === undefined && !uso ? null : !usada ? (
            <span className="ob-usada-nenhum">Nenhum</span>
          ) : (
            <button
              type="button"
              className="ob-usada"
              aria-haspopup={usos!.length > 1 ? "dialog" : undefined}
              aria-expanded={usos!.length > 1 ? aberto?.tipo === "usada" && aberto.codigo === o.codigo : undefined}
              data-dica={usos!.length === 1 ? `Abrir “${usos![0].nome}”` : undefined}
              onClick={(e) => {
                if (usos!.length === 1) return aoAbrirTrabalho(usos![0].arquivo);
                const el = e.currentTarget;
                setAberto((a) => (a?.tipo === "usada" && a.codigo === o.codigo ? null : { tipo: "usada", codigo: o.codigo, usos: usos!, ancora: el }));
              }}
            >
              {usada}
            </button>
          )}
        </span>
        <span className="ob-mais">
          <BotaoDeIcone
            nome={`Mais opções de ${resumo?.titulo ?? o.obra.titulo}`}
            icone="mais"
            data-mais=""
            aria-haspopup="menu"
            aria-expanded={menuAberto}
            ligado={menuAberto}
            onClick={(e) => {
              const el = e.currentTarget;
              setAberto((a) => (a?.tipo === "menu" && a.codigo === o.codigo ? null : { tipo: "menu", codigo: o.codigo, ancora: el }));
            }}
          />
        </span>
        {aberta ? <ObraAbertaNaBiblioteca obra={o} estilo={estilo} aoEditar={() => setJanela({ tipo: "editar", codigo: o.codigo })} itensDeAdicionar={() => itensDeAdicionar([o.codigo])} {...(aoAbrirAnotacoes ? { aoAbrirAnotacoes: () => aoAbrirAnotacoes(o.codigo) } : {})} /> : null}
      </li>
    );
  };

  // ---- a tela ------------------------------------------------------------------------------------------------------

  const escolhidasNaOrdem = vistas.filter((o) => escolhidas.has(o.codigo));
  const janelaDeApagar = janela?.tipo === "apagar" ? janela.codigos.map((c) => porCodigo.get(c)).filter((o): o is ObraDaBiblioteca => !!o) : null;
  const juntando = janela?.tipo === "juntar" ? janela.codigos.map((c) => porCodigo.get(c)) : null;
  const editando = janela?.tipo === "editar" ? porCodigo.get(janela.codigo) : undefined;
  const pronta = estado?.tipo === "pronta";
  const comArquivos = (e: React.DragEvent) => [...e.dataTransfer.types].includes("Files");

  return (
    <div
      className="tt-tela ob-tela"
      data-soltando={soltando ? "" : undefined}
      onKeyDown={(e) => e.key === "Escape" && modoDeEscolha && !aberto && !janela && (e.preventDefault(), cancelarSelecao())}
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
      <div className="tt-cabeca">
        {voltarA ? (
          <Botao variante="quieto" altura={36} icone="seta-esquerda" onClick={() => ("arquivo" in voltarA ? aoAbrirTrabalho(voltarA.arquivo) : voltarA.aoVoltar())}>
            Voltar a {nomeEntreAspas(voltarA.nome)}
          </Botao>
        ) : null}
        <h1 className="tt-cabeca__titulo">Biblioteca</h1>
        <span className="tt-cabeca__resto" />
        {/* Sem nenhuma obra, a busca, os filtros e o Exportar não têm o que fazer: o vazio, no meio, já traz Nova obra e
            Importar (polimento da R6m-2). */}
        {pronta && todas.length > 0 ? (
          <>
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
            <Botao altura={36} icone="importar" onClick={() => void importar()} data-dica="Importar obras do Zotero, do Mendeley, de outro programa ou de PDFs">
              Importar…
            </Botao>
            <LevarObras altura={36} obras={referencias} nomeDoArquivo="Biblioteca do Apud Editor" />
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
        <section className="tt-secao" aria-labelledby="ob-titulo-das-obras">
          <div className="tt-secao__cabeca" hidden={todas.length === 0}>
            <h2 id="ob-titulo-das-obras" className="tt-secao__titulo">
              {/* Com filtro ou busca ligados, o número acompanha o que a lista mostra: "48 de 133 obras" (R8g, linha 38). */}
              {vistas.length === todas.length ? plural(todas.length, "obra", "obras") : `${vistas.length} de ${plural(todas.length, "obra", "obras")}`}
            </h2>
            <span className="tt-secao__resto" />
            {leitura.tipo === "lendo" && esperaDosTrabalhos.visivel ? (
              <span className="ob-lendo" role="status">
                <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
                Lendo os trabalhos
              </span>
            ) : null}
            <BotaoDeMenu texto={nomeDoFiltro(filtro)} nome="Filtrar as obras" itens={itensDoFiltro} />
            {filtro.tipo !== "repetidas" ? (
              <BotaoDeMenu
                texto={NOME_DA_ORDEM_DA_GAVETA[ordem]}
                nome="Ordenar as obras"
                itens={() =>
                  ORDENS_DA_GAVETA.map(
                    (o): ItemDoMenu => ({
                      tipo: "item",
                      id: o,
                      rotulo: NOME_DA_ORDEM_DA_GAVETA[o],
                      marcado: o === ordem,
                      aoEscolher: () => {
                        setOrdem(o);
                        gravarOrdemDaGaveta(o);
                      },
                    }),
                  )
                }
              />
            ) : null}
            <Botao variante="quieto" icone="selecionar" aria-pressed={modoDeEscolha} disabled={todas.length === 0} onClick={() => (modoDeEscolha ? cancelarSelecao() : setSelecionando(true))}>
              Selecionar
            </Botao>
          </div>
          {erroAoGravar ? (
            <p className="ob-erro" role="status">
              {erroAoGravar.charAt(0).toUpperCase() + erroAoGravar.slice(1)}. O programa tenta de novo na próxima mudança.
            </p>
          ) : null}
          {todas.length === 0 ? (
            <Vazio titulo="Nenhuma obra ainda" nivel={3}>
              <Botao altura={36} icone="importar" onClick={() => void importar()}>
                Importar…
              </Botao>
              <Botao variante="principal" altura={36} icone="novo" onClick={() => setJanela({ tipo: "nova" })}>
                Nova obra
              </Botao>
            </Vazio>
          ) : vistas.length === 0 ? (
            busca.trim() && buscaDeFora(busca) ? (
              <Vazio titulo="Esta obra não está na Biblioteca" tamanho={64} nivel={3}>
                <Botao variante="principal" altura={36} icone="buscar" onClick={() => setJanela({ tipo: "nova", inicial: { chave: Date.now(), texto: busca.trim(), buscarJa: true } })}>
                  Buscar e cadastrar
                </Botao>
              </Vazio>
            ) : (
              <Vazio titulo={busca.trim() ? "Nenhuma obra com essa busca" : filtro.tipo === "sem-trabalho" ? "Todas as obras estão em algum trabalho" : filtro.tipo === "repetidas" ? "Nenhuma obra repetida" : "Nenhuma obra neste filtro"} tamanho={64} nivel={3} />
            )
          ) : (
            <div className="ob-lista" data-escolhendo={modoDeEscolha ? "" : undefined}>
              <div className="ob-lista__cabeca" aria-hidden="true">
                {modoDeEscolha ? <span /> : null}
                <span className="ob-col-obra">Obra</span>
                <span className="ob-col-tipo">Tipo</span>
                <span className="ob-col-usada">Usada em</span>
                <span />
              </div>
              <ul ref={lista} className="ob-linhas" data-escolhendo={modoDeEscolha ? "" : undefined} aria-label="Obras da Biblioteca" onKeyDown={teclar}>
                {vistas.map((o, i) => linha(o, i === 0))}
              </ul>
            </div>
          )}
        </section>
      )}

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
      {aberto?.tipo === "usada" ? (
        <Janelinha nome="Trabalhos que usam a obra" titulo="Usada em" apoio={plural(aberto.usos.length, "trabalho", "trabalhos")} ancora={{ current: aberto.ancora }} largura={300} aoFechar={() => setAberto(null)}>
          <ul className="ob-usada-lista">
            {aberto.usos.map((u) => (
              <li key={u.arquivo}>
                <button type="button" className="ob-usada" onClick={() => aoAbrirTrabalho(u.arquivo)}>
                  {u.nome}
                </button>
              </li>
            ))}
          </ul>
        </Janelinha>
      ) : null}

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
          estilo={estilo}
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
          return <JanelaJuntar fica={fica} sai={sai} uso={uso} trabalhos={trabalhosDaJuntada(uso, [fica.codigo, sai.codigo])} estilo={estilo} aoCancelar={() => setJanela(null)} aoJuntar={(dados) => juntar(fica, sai, dados)} />;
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

const tituloCurto = (r: Referencia) => nomeEntreAspas(r.titulo.length > 60 ? `${r.titulo.slice(0, 57).trimEnd()}…` : r.titulo);

const tipoDaObra = (r: Referencia) => NOME_DO_TIPO_NA_TELA[r.tipo];

/** A obra aberta no lugar: a referência como sai na ABNT, "Editar" e "Adicionar a um trabalho". */
function ObraAbertaNaBiblioteca({ obra, estilo, aoEditar, itensDeAdicionar, aoAbrirAnotacoes }: { obra: ObraDaBiblioteca; estilo: EstiloDoFormulario; aoEditar: () => void; itensDeAdicionar: () => ItemDoMenu[]; aoAbrirAnotacoes?: () => void }) {
  const [pronta, setPronta] = useState<PedacoDaLista[] | null>(null);
  useEffect(() => {
    let viva = true;
    estilo.montar([obra.obra]).then(
      ([p]) => viva && setPronta(p?.length ? p : null),
      () => viva && setPronta(null),
    );
    return () => {
      viva = false;
    };
  }, [obra, estilo]);
  const caixa = useRef<HTMLDivElement>(null);
  // A obra aberta (a recém-salva, por exemplo) fica inteira à vista, também quando a referência chega (R14c).
  useLayoutEffect(() => rolarAteCaber(caixa.current?.closest("li") ?? caixa.current), [pronta]);
  return (
    <div className="ob-aberta" ref={caixa}>
      <p className="ob-aberta__referencia">{pronta ? <PedacosDaLista pedacos={pronta} /> : obra.obra.titulo}</p>
      <div className="ob-aberta__acoes">
        <Botao altura={28} icone="renomear" onClick={aoEditar}>
          Editar
        </Botao>
        <BotaoDeMenu texto="Adicionar a um trabalho" nome="Adicionar a um trabalho" icone="trabalho" itens={itensDeAdicionar} />
        {aoAbrirAnotacoes ? (
          <Botao variante="quieto" altura={28} icone="comentario" onClick={aoAbrirAnotacoes}>
            Anotações
          </Botao>
        ) : null}
      </div>
    </div>
  );
}
