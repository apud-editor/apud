import { useCallback, useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { deslizar, esconderAteOPouso, levantarCopia, medirAntes, type Copia } from "../editor/copia-do-arrasto";
import type { Editor as EditorTipTap } from "@tiptap/core";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { comportamentoDaRolagem } from "../tema/movimento";
import { Etiqueta } from "../pecas/Etiqueta";
import { Interruptor } from "../pecas/Interruptor";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { Janelinha } from "../pecas/Janelinha";
import IconeDaPeca from "../pecas/Icone";
import { avisar } from "../pecas/Aviso";
import { focoNaAbertura } from "../editor/foco-na-abertura";
import { estrutura } from "../documento/estrutura";
import type { TitulosDoTrabalho } from "../editor/titulos";
import { opcoesEntreOsCartoes, type OpcaoEntre } from "./mais-da-abertura";
import MenuDeAdicionar from "./MenuDeAdicionar";
import ResumoDaAbertura from "./ResumoDaAbertura";
import type { PedidoDaAbertura } from "./pecas-da-abertura";
import { AbelhaDaEspera } from "../marca/Marca";
import { AntesDeMudar } from "../tema/AntesDeMudar";
import { useDesenrolar } from "./useDesenrolar";
import MiniaturaDoPdf from "./MiniaturaDoPdf";
import { useEspera } from "../marca/espera";
import {
  adicionarAAbertura,
  ehBlocoSolto,
  ehFolhaMontada,
  tirarDaAbertura,
  type Abertura,
  type Bloco,
  type BlocoDaAbertura,
  type DadosDoTrabalho,
  type Errata,
  type FichaCatalografica,
  type FolhaMontada,
  type PaginaEmBrancoDaAbertura,
  type ListaDeSiglas,
  type NomeDaFaixa,
  type Resumo,
  type RotulosDoResumo,
  type TipoDaAbertura,
  type TipoDeTrabalho,
  type TrechoDeTexto,
  IDIOMA_OUTRO,
} from "../documento/modelo";
import CampoDeParagrafos from "../editor/CampoDeParagrafos";
import CampoDoTitulo from "../editor/CampoDoTitulo";
import { TextoComFormulas } from "../editor/DesenhoDaFormula";
import { comOTitulo, trechosDoTitulo } from "../documento/titulo-com-forma";
import { enderecoDaImagem, escolherArquivo, ImagemRecusada, lerFichaDoArquivo, lerFolhaProntaDoArquivo, TIPOS_DA_FICHA } from "../editor/imagens";
import { comecaEmPaginaNovaNaAbertura, nomeDoIdiomaNoModelo, paginaDeTituloPropria, rotulosDoResumo } from "../forma/abertura";
import { explicacaoDaLinha } from "../editor/exemplos-do-painel";
import type { ListaDaIlustracao } from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import {
  ancorasDoSolto,
  chaveDoBloco,
  comPaginaNova,
  descricaoDaFicha,
  formaDaFicha,
  linhasDaLista,
  linhasDePaginaNova,
  listaSemNada,
  moverSolto,
  nomeDoBlocoDaAbertura,
  linhasDoSumario,
  ordemDasListasDoModelo,
  comIdiomaDoResumo,
  opcoesDeAdicionar,
  problemaDoOutroIdioma,
  situacaoDoBloco,
  notaDaNorma,
  notaDoResumoEmPartes,
  pedeResumoDeUmParagrafo,
  quemPedeCurto,
  temEscolhaDePaginaNova,
  type FolhaComPecas,
} from "./abertura";
import type { MudarTodos } from "../editor/Ajustes";
import { LinhasDoEngrenagem, PeDoEngrenagem } from "../editor/JanelinhaDeAjustes";
import ListaDaJanela from "./ListaDaJanela";
import type { LugarNaAbertura } from "./alvo-da-abertura";
import FolhaEmFaixas, { type Arrumar } from "./FolhaEmFaixas";
import { comFaixas, copiaDasFaixas, ehFolhaEmFaixas, folhaArrumada, logosDoTrabalho } from "./pecas";
import { comAMudanca } from "../documento/atalhos";
import { atalhosDaqui, ouvirOsAtalhos } from "../editor/atalhos-no-texto";
import { HistoricoDaAbertura, teclaDoHistorico } from "./historico-da-abertura";
import type { ImagensNoEditor } from "../editor/imagens";
import { IDIOMAS_DO_RESUMO, palavrasChaveDoTexto, palavrasChaveParaTexto } from "./trabalho";
import TabelaDaAbertura from "./TabelaDaAbertura";
import {
  CELULAS_DA_ERRATA,
  comCelulaDaErrata,
  comCelulaDoPar,
  comLinhaNaErrata,
  comParNaLista,
  comReferenciaDaErrata,
  dicaDaOrdemDaLista,
  semLinhaNaErrata,
  semParNaLista,
  TEXTOS_DA_LISTA,
  type CelulaDaErrata,
  type CelulaDoPar,
} from "./tabelas-da-abertura";
import { zoomDe } from "../pecas/zoom";
import { pedirParaAvancar, useCamposEmOrdem } from "./campos-em-ordem";

interface Props {
  abertura: Abertura;
  dados: DadosDoTrabalho;
  nomeDaNorma: string;
  modelo: ModeloResolvido;
  /**
   * Muda a abertura. Com `redesenhar`, a área se desenha de novo (pôr e tirar
   * blocos, trocar o idioma); escrever num texto não precisa, porque o campo já
   * mostra o que foi escrito.
   */
  aoMudar: (fazer: (a: Abertura) => Abertura, redesenhar: boolean) => void;
  /** Uma peça da capa, da folha de rosto ou da página de título mudou um dado do trabalho. */
  aoMudarDados: (d: DadosDoTrabalho) => void;
  /**
   * O que a lista de inserir pediu (R8c): pôr uma peça (no lugar da norma, com o foco nela), ir até uma que já está, ou abrir as
   * escolhas do "+ Adicionar". `n` muda a cada pedido.
   */
  pedidoDaPeca?: { n: number; pedido: PedidoDaAbertura } | null;
  /** "Todos os iguais" no ⚙ de uma peça da capa: vai para as escolhas do trabalho. */
  aoMudarTodos?: MudarTodos;
  /** As imagens do trabalho (as das figuras): a logo da capa fica ali. */
  imagens: ImagensNoEditor;
  /** "Mais opções…" de um bloco ou de uma peça: abre o painel completo nele, no modo da janelinha. */
  aoAbrirPainel?: (lugar: LugarNaAbertura, modo: "todos" | "este") => void;
  /** O texto de agora, para as listas de ilustrações e de tabelas mostrarem as linhas. */
  lerBlocos?: () => Bloco[];
  /** Avisa quando o texto muda (as listas se refazem depois de uma pausa). */
  mudancas?: EventTarget;
  /**
   * A Abertura começa aberta? Falso (o comum): ela fica numa linha só, "Abertura:
   * capa, folha de rosto… · Editar", e abre com um clique (decisão 32). Desde a
   * 3m-1, o trabalho lembra como a pessoa a deixou (aoMudarAberta grava no arquivo).
   */
  abertaDeInicio?: boolean;
  /** A Abertura abriu ou se recolheu (pela pessoa ou por "Adicionar" e "Ir ao bloco"): o trabalho guarda (3m-1). */
  aoMudarAberta?: (aberta: boolean) => void;
  /** "Ir ao bloco" (a lista de fora da norma, a Estrutura): abre a Abertura e leva ao bloco `bloco`. `n` muda a cada pedido. */
  pedidoDeIr?: { bloco: number; n: number } | null;
  /** O sumário na tela (M-34): clicar num título leva o cursor até ele, no texto (o índice do bloco no texto). */
  aoIrAoTitulo?: (indice: number) => void;
  /** O número de cada título, como o modelo põe (o mesmo da Estrutura). */
  titulos?: TitulosDoTrabalho;
  /** O nome da lista de referências, como a norma a chama. */
  rotuloDasReferencias?: string;
  /** Tab ou Enter no último campo: o cursor vai para o começo do texto (R27o-6). */
  aoSeguirParaOTexto?: () => void;
}

/** Traz `el` ao meio da folha, se ele não está inteiro à vista; o que é mais alto do que ela aparece pelo começo. */
function trazerAVista(el: HTMLElement): void {
  const folha = el.closest<HTMLElement>("main.folha");
  const caixa = folha?.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (caixa && r.top >= caixa.top && r.bottom <= caixa.bottom) return;
  el.scrollIntoView?.({ block: caixa && r.height > caixa.height * 0.8 ? "start" : "center" });
}

/**
 * A Abertura em blocos (etapa 3, parte 3a): o que vem antes do texto, no alto
 * do editor, como blocos (decisões 12 e 16 e a proposta de 24/11/2026). Cada
 * bloco tem a etiqueta na margem e o ⚙, como os do texto, mas não se arrasta:
 * a ordem é da norma. "Adicionar à abertura" põe um bloco; "Tirar da abertura",
 * no ⚙, tira e guarda o que foi escrito.
 */
export default function AberturaEmBlocos({ abertura, dados, nomeDaNorma, modelo, aoMudar: aoMudarDeFora, aoMudarDados: aoMudarDadosDeFora, pedidoDaPeca = null, aoMudarTodos, imagens, aoAbrirPainel, lerBlocos, mudancas, abertaDeInicio = false, aoMudarAberta, pedidoDeIr, aoIrAoTitulo, titulos, rotuloDasReferencias, aoSeguirParaOTexto }: Props) {
  // O "+ Adicionar" fica no alto e, com a Abertura aberta, também no fim dela (R27o-6): qual dos dois está com o menu aberto.
  const [menuAberto, setMenuAberto] = useState<"alto" | "fim" | null>(null);
  // A Abertura se recolhe numa linha só (a seta no divisor), para escrever o texto sem ela à vista.
  const [aberta, setAberta] = useState(abertaDeInicio);
  // O trabalho lembra se ela ficou aberta ou recolhida (3m-1); o primeiro desenho não conta como mudança.
  const abertaAntes = useRef(abertaDeInicio);
  useEffect(() => {
    if (aberta === abertaAntes.current) return;
    abertaAntes.current = aberta;
    aoMudarAberta?.(aberta);
  }, [aberta, aoMudarAberta]);
  const [ajustes, setAjustes] = useState<string | null>(null);
  const secao = useRef<HTMLElement>(null);
  /** Qual dos dois botões da linha "Abertura" está no Tab (0 o "Abertura", 1 o "+ Adicionar"): o último em que se esteve. */
  const [naLinha, setNaLinha] = useState<0 | 1>(0);
  const botaoDeRecolher = () => secao.current?.querySelector<HTMLElement>(".ab-recolher") ?? null;
  const botaoDeAdicionar = () => secao.current?.querySelector<HTMLElement>(".ab-adicionar") ?? null;

  // O Ctrl+Z e o Ctrl+Y da Abertura inteira (correção de 02/12/2026): cada mudança guarda
  // como a Abertura e os dados estavam antes; a digitação seguida num campo é um passo só.
  const historico = useRef(new HistoricoDaAbertura());
  useEffect(() => ouvirOsAtalhos((reescrever) => historico.current.mapear((v) => comAMudanca(v, reescrever, atalhosDaqui()))), []);
  const dadosAtuais = useRef(dados);
  dadosAtuais.current = dados;
  // A Abertura de agora (o texto digitado muda sem redesenhar, e a propriedade fica para trás).
  const aberturaAtual = useRef(abertura);
  aberturaAtual.current = abertura;
  // Desfazer redesenha os blocos (os textos longos só leem o que está escrito quando aparecem).
  const [versao, setVersao] = useState(0);
  const avisarPassos = () => focoNaAbertura.passos(historico.current.podeDesfazer, historico.current.podeRefazer);
  const aoMudar = (fazer: (a: Abertura) => Abertura, redesenhar: boolean, grupo?: string) =>
    aoMudarDeFora((a) => {
      const novo = fazer(a);
      if (novo !== a) {
        historico.current.guardar({ abertura: a, dados: dadosAtuais.current }, grupo);
        avisarPassos();
      }
      aberturaAtual.current = novo;
      return novo;
    }, redesenhar);
  const aoMudarDados = (d: DadosDoTrabalho) => {
    historico.current.guardar({ abertura: aberturaAtual.current, dados: dadosAtuais.current }, "dados", d);
    avisarPassos();
    dadosAtuais.current = d;
    aoMudarDadosDeFora(d);
  };
  const andarNoHistorico = (para: "desfazer" | "refazer") => {
    let destino: ReturnType<HistoricoDaAbertura["desfazer"]> = null;
    aoMudarDeFora((a) => {
      destino = historico.current[para]({ abertura: a, dados: dadosAtuais.current });
      aberturaAtual.current = destino ? destino.abertura : a;
      return aberturaAtual.current;
    }, true);
    const d = (destino as ReturnType<HistoricoDaAbertura["desfazer"]>)?.dados;
    if (!destino) return;
    avisarPassos();
    setAjustes(null);
    if (d && d !== dadosAtuais.current) {
      dadosAtuais.current = d;
      aoMudarDadosDeFora(d);
    }
    setVersao((v) => v + 1);
    // O foco fica na Abertura, para o próximo Ctrl+Z.
    requestAnimationFrame(() => secao.current?.focus({ preventScroll: true }));
  };
  const desfazer = () => andarNoHistorico("desfazer");
  const refazer = () => andarNoHistorico("refazer");
  /** Ctrl+Z e Ctrl+Y fora de um campo aberto (dentro dele, vale o desfazer do próprio campo). */
  const teclasDoHistorico = (ev: React.KeyboardEvent) => {
    if (ev.defaultPrevented) return;
    const acao = teclaDoHistorico(ev);
    if (!acao) return;
    if ((ev.target as HTMLElement).closest("input, textarea, [contenteditable='true']")) return;
    ev.preventDefault();
    if (acao === "desfazer") desfazer();
    else refazer();
  };
  const teclasDosCampos = useCamposEmOrdem(secao, aoSeguirParaOTexto);
  const opcoes = opcoesDeAdicionar(abertura, modelo, dados.tipo);
  const blocos = abertura.blocos;
  // Depois de pôr um bloco, o cursor vai para o primeiro campo dele.
  const focarDepois = useRef<string | null>(null);
  // "Ir até" não muda nada na Abertura, e com ela já aberta nada se redesenharia: o contador faz o efeito de baixo rodar (R27o-1).
  const [, irDeNovo] = useReducer((n: number) => n + 1, 0);


  // "Ir ao bloco": abre a Abertura (se estava numa linha só) e leva até o bloco.
  useEffect(() => {
    if (!pedidoDeIr) return;
    const estavaFechada = !aberta;
    setAberta(true);
    const frame = requestAnimationFrame(() => {
      // Ela se abre acima de onde a pessoa está: o navegador segura o texto no lugar e, às vezes, corta o movimento no meio
      // (R18a). Do alto da folha, onde ela fica, nada mais se mexe.
      desenrolar.terminar();
      const folha = secao.current?.closest<HTMLElement>("main.folha");
      if (estavaFechada && folha) folha.scrollTop = 0;
      secao.current?.querySelectorAll<HTMLElement>(".ab-lugar")[pedidoDeIr.bloco]?.scrollIntoView?.({ behavior: comportamentoDaRolagem(), block: "center" });
    });
    return () => cancelAnimationFrame(frame);
    // só quando chega um pedido novo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoDeIr]);

  useLayoutEffect(() => {
    const chave = focarDepois.current;
    if (!chave) return;
    focarDepois.current = null;
    const el = secao.current?.querySelector<HTMLElement>(`[data-chave="${chave}"]`);
    if (el) trazerAVista(el);
    // O texto do bloco (o campo do TipTap aparece um instante depois) ou, nas folhas, a primeira peça.
    let tentativas = 10;
    const focar = () => {
      const alvo = el?.querySelector<HTMLElement>(".campo-da-abertura") ?? (el?.querySelector(".ab-folha") ? el.querySelector<HTMLElement>(".ab-peca") : null);
      if (alvo) alvo.focus();
      else if (tentativas-- > 0) requestAnimationFrame(focar);
      else el?.querySelector<HTMLElement>(".ab-engrenagem button")?.focus();
    };
    focar();
  });

  // Abre e recolhe desenrolando, sem o que está à vista sair do lugar (R18b). Ao abrir o trabalho, ela já vem como estava.
  const desenrolar = useDesenrolar(secao, aberta);

  const adicionar = (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, especie?: string) => {
    setAberta(true);
    let nova: Abertura | null = null;
    aoMudar((a) => (nova = adicionarAAbertura(a, tipo, idioma, rotulos, especie, tipo === "listaDeIlustracoes" ? ordemDasListasDoModelo(modelo) : undefined)), true);
    setMenuAberto(null);
    if (nova) {
      const n = nova as Abertura;
      const igual = (a?: string) => (a ?? "").trim().toLocaleLowerCase("pt-BR");
      const i = n.blocos.findIndex(
        (b) =>
          b.tipo === tipo &&
          (tipo !== "listaDeIlustracoes" || igual(b.tipo === "listaDeIlustracoes" ? b.especie : undefined) === igual(especie)) &&
          (tipo !== "resumo" || ((b as Resumo).idioma === idioma && (idioma !== IDIOMA_OUTRO || igual((b as Resumo).rotulo) === igual(rotulos?.rotulo)))),
      );
      if (i >= 0) focarDepois.current = chaveDoBloco(n.blocos, i);
    }
  };

  /** O bloco que já está na abertura (um resumo marcado no menu): o cursor vai para ele. */
  const irA = (indice: number) => {
    setMenuAberto(null);
    setAberta(true);
    focarDepois.current = chaveDoBloco(blocos, indice);
    irDeNovo();
  };

  // O que a lista de inserir pediu (o menu Inserir, o "Inserir ▾" e a "/"; R8c): a peça entra no lugar da norma, com o foco nela.
  const [segundaAoAbrir, setSegundaAoAbrir] = useState<"idiomas" | "listas" | null>(null);
  const [pedidoDoOutro, setPedidoDoOutro] = useState(0);
  const ultimoPedido = useRef(0);
  const adicionarRef = useRef(adicionar);
  adicionarRef.current = adicionar;
  const irARef = useRef(irA);
  irARef.current = irA;
  useEffect(() => {
    if (!pedidoDaPeca || pedidoDaPeca.n === ultimoPedido.current) return;
    ultimoPedido.current = pedidoDaPeca.n;
    const p = pedidoDaPeca.pedido;
    // Quem pediu do meio do texto é trazido antes à linha "Abertura" (R27o-1, item 15): ela se abre com a pessoa ali, e não
    // por cima de onde ela estava, que é quando o texto fica parado e nada se vê.
    const linha = secao.current?.querySelector<HTMLElement>(":scope > .ab-divisor");
    if (linha) trazerAVista(linha);
    setAberta(true);
    if (p.acao === "adicionar") adicionarRef.current(p.tipo, p.idioma, p.rotulos, p.especie);
    else if (p.acao === "ir") irARef.current(p.indice);
    else if (p.acao === "escolher") {
      setSegundaAoAbrir(p.segunda);
      setMenuAberto("alto");
    } else {
      setPedidoDoOutro((n) => n + 1);
    }
  }, [pedidoDaPeca]);

  const tirar = (indice: number) => {
    setAjustes(null);
    aoMudar((a) => tirarDaAbertura(a, indice), true);
  };

  // A página em branco é um bloco solto (3n-4b): a alça (e as setas, e o ⚙) a passam para depois de outro bloco.
  const [arrasto, setArrasto] = useState<{ de: number; linha: { top: number; left: number; largura: number } | null } | null>(null);
  const encerrarArrasto = useRef<(() => void) | null>(null);
  useEffect(() => () => encerrarArrasto.current?.(), []);
  /** Depois de mover pelo teclado, o foco volta à alça do bloco, que agora está em outro índice. */
  const focarAlca = useRef<string | null>(null);
  const moverParaDepoisDe = (indice: number, ancora: number) => {
    setAjustes(null);
    aoMudar((a) => {
      const novos = moverSolto(a.blocos, indice, ancora);
      if (novos === a.blocos) return a;
      focarAlca.current = chaveDoBloco(novos, novos.indexOf(a.blocos[indice]));
      return { ...a, blocos: novos };
    }, true);
  };
  const moverSoltoPara = (indice: number, sentido: "cima" | "baixo") => {
    const ancora = ancorasDoSolto(aberturaAtual.current.blocos, indice)[sentido];
    if (ancora !== null) moverParaDepoisDe(indice, ancora);
  };
  useLayoutEffect(() => {
    const chave = focarAlca.current;
    if (!chave) return;
    focarAlca.current = null;
    secao.current?.querySelector<HTMLElement>(`[data-chave="${chave}"] [data-alca]`)?.focus();
  });
  const iniciarArrasto = (de: number, ev: React.MouseEvent) => {
    const el = secao.current;
    if (ev.button !== 0 || !el) return;
    ev.preventDefault();
    encerrarArrasto.current?.();
    setAjustes(null);
    const inicio = { x: ev.clientX, y: ev.clientY };
    let comecou = false;
    let ancora: number | null = null;
    let copia: Copia | null = null;
    /** Os cartões da abertura, achados depois pela chave. */
    const cartoes = () => Array.from(el.querySelectorAll<HTMLElement>(".ab-bloco")).map((x) => [x.dataset.chave ?? "", x] as const);
    const cartaoDe = (i: number) => el.querySelectorAll<HTMLElement>(".ab-lugar")[i]?.querySelector<HTMLElement>(":scope > .ab-bloco");
    /** Onde a linha de mel fica: no pé do bloco a que a página vai se prender. Nada muda: sem linha. */
    const linhaEm = (ate: number | null) => {
      const blocosAgora = aberturaAtual.current.blocos;
      const alvo = ate === null ? undefined : cartaoDe(ate);
      if (!alvo || ate === null || moverSolto(blocosAgora, de, ate) === blocosAgora) return null;
      const r = alvo.getBoundingClientRect();
      const s = el.getBoundingClientRect();
      const zoom = zoomDe(el);
      return { top: (r.bottom - s.top) / zoom + 4, left: (r.left - s.left) / zoom, largura: r.width / zoom };
    };
    /** O bloco, pela posição do ponteiro: na metade de baixo de um bloco, depois dele; na de cima, depois do de antes. */
    const calcular = (y: number) => {
      const blocosAgora = aberturaAtual.current.blocos;
      const lugares = Array.from(el.querySelectorAll<HTMLElement>(".ab-lugar"));
      let k = lugares.findIndex((l) => y < l.getBoundingClientRect().bottom);
      if (k < 0) k = lugares.length - 1;
      const r = lugares[k]?.getBoundingClientRect();
      if (!r) return null;
      const noPai = (ate: number) => {
        for (let i = ate; i >= 0; i--) if (!ehBlocoSolto(blocosAgora[i])) return i;
        return null;
      };
      // Um solto (inclusive o que se arrasta): fica preso ao bloco a que está preso. Um bloco: depois dele (metade de baixo) ou do de antes.
      if (ehBlocoSolto(blocosAgora[k])) return noPai(k);
      return y > (r.top + r.bottom) / 2 ? k : noPai(k - 1);
    };
    const aoMover = (e: MouseEvent) => {
      if (!comecou) {
        if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 4) return;
        comecou = true;
        const cartao = cartaoDe(de);
        if (cartao) copia = levantarCopia(el, [cartao]);
        document.body.classList.add("arrastando-bloco");
      }
      copia?.mover(e.clientX - inicio.x, e.clientY - inicio.y);
      ancora = calcular(e.clientY);
      setArrasto({ de, linha: linhaEm(ancora) });
    };
    const terminar = (aplicar: boolean) => {
      document.removeEventListener("mousemove", aoMover);
      document.removeEventListener("mouseup", aoSoltar);
      document.removeEventListener("keydown", aoApertar, true);
      document.body.classList.remove("arrastando-bloco");
      encerrarArrasto.current = null;
      const muda = aplicar && comecou && linhaEm(ancora) !== null;
      if (!muda) setArrasto(null);
      if (!comecou) {
        // Um clique na alça, sem arrastar: o foco fica nela (as setas movem).
        el.querySelectorAll<HTMLElement>(".ab-lugar")[de]?.querySelector<HTMLElement>("[data-alca]")?.focus();
        return;
      }
      if (!muda || ancora === null) {
        const cartao = cartaoDe(de);
        if (cartao) esconderAteOPouso(cartao);
        copia?.voltar();
        return;
      }
      const antes = medirAntes(cartoes());
      const bloco = aberturaAtual.current.blocos[de];
      const para = ancora;
      const novos = moverSolto(aberturaAtual.current.blocos, de, para);
      const chave = chaveDoBloco(novos, novos.indexOf(bloco));
      flushSync(() => {
        setArrasto(null);
        moverParaDepoisDe(de, para);
      });
      const depois = cartoes();
      const pousado = depois.find(([c]) => c === chave)?.[1];
      deslizar(antes, depois, new Set(pousado ? [pousado] : []));
      if (!pousado) return copia?.remover();
      esconderAteOPouso(pousado);
      copia?.pousar(pousado.getBoundingClientRect());
    };
    const aoSoltar = () => terminar(true);
    const aoApertar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      terminar(false);
    };
    document.addEventListener("mousemove", aoMover);
    document.addEventListener("mouseup", aoSoltar);
    document.addEventListener("keydown", aoApertar, true);
    encerrarArrasto.current = () => terminar(false);
  };

  /** Muda as faixas de uma folha (o Ctrl+Z traz como estavam). */
  const arrumarFolha = (indice: number, fazer: (b: FolhaMontada) => FolhaMontada) =>
    aoMudar((a) => {
      const b = a.blocos[indice];
      if (!b || !ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return a;
      const novo = fazer(b);
      if (JSON.stringify(novo.faixas) === JSON.stringify(b.faixas)) return a;
      return { ...a, blocos: a.blocos.map((x, i) => (i === indice ? novo : x)) };
    }, true);

  /** Muda um bloco. Sem redesenhar, é o texto que a pessoa digita: a rajada no mesmo bloco é um passo só do Ctrl+Z. */
  const mudarBloco = (indice: number, fazer: (b: BlocoDaAbertura) => BlocoDaAbertura, redesenhar = false) =>
    aoMudar((a) => ({ ...a, blocos: a.blocos.map((b, i) => (i === indice ? fazer(b) : b)) }), redesenhar, redesenhar ? undefined : `bloco:${indice}`);

  const linhas = linhasDePaginaNova(blocos, modelo, dados.tipo);
  const vaos = aberta ? opcoesEntreOsCartoes(abertura, modelo, dados.tipo) : [];

  // O cartão selecionado (R6c): o que tem o foco ou o clique. Leva o contorno do bloco selecionado, e o Delete o tira.
  const [selecionado, setSelecionado] = useState<string | null>(null);
  // M-10: a barra de cima acompanha o cursor na Abertura. O desfazer e o refazer passam por aqui (sempre os de agora).
  const historicoDeAgora = useRef({ desfazer, refazer });
  historicoDeAgora.current = { desfazer, refazer };
  const desfazerDaBarra = useCallback(() => historicoDeAgora.current.desfazer(), []);
  const refazerDaBarra = useCallback(() => historicoDeAgora.current.refazer(), []);
  useEffect(() => {
    const aoFocar = (ev: FocusEvent) => {
      const alvo = ev.target as HTMLElement | null;
      const sec = secao.current;
      if (!alvo || !sec || !alvo.closest) return;
      if (sec.contains(alvo)) {
        const cartao = alvo.closest<HTMLElement>("[data-chave]");
        // O TipTap guarda o editor no elemento do campo: o negrito, o itálico e o sublinhado da barra valem nele.
        const campo = (alvo.closest(".ProseMirror") as (HTMLElement & { editor?: EditorTipTap }) | null)?.editor ?? null;
        focoNaAbertura.pôr({ nome: cartao?.dataset.etiqueta ?? "Abertura", campo, desfazer: desfazerDaBarra, refazer: refazerDaBarra, podeDesfazer: historico.current.podeDesfazer, podeRefazer: historico.current.podeRefazer });
        setSelecionado(cartao?.dataset.chave ?? null);
      } else if (alvo.closest(".folha")) {
        // O foco voltou ao texto: a barra volta a ser a do texto.
        focoNaAbertura.pôr(null);
        setSelecionado(null);
      }
    };
    const aoClicar = (ev: MouseEvent) => {
      const alvo = ev.target as HTMLElement | null;
      if (!alvo?.closest) return;
      const cartao = secao.current?.contains(alvo) ? alvo.closest<HTMLElement>("[data-chave]") : null;
      // Um clique num menu ou numa janelinha (fora da Abertura, por cima) não tira a seleção.
      if (!cartao && alvo.closest(".ap-menu, .ap-janelinha, [role='dialog']")) return;
      setSelecionado(cartao?.dataset.chave ?? null);
    };
    document.addEventListener("focusin", aoFocar);
    document.addEventListener("mousedown", aoClicar);
    return () => {
      document.removeEventListener("focusin", aoFocar);
      document.removeEventListener("mousedown", aoClicar);
      focoNaAbertura.pôr(null);
    };
  }, [desfazerDaBarra, refazerDaBarra]);

  /** Delete no cartão selecionado: ele sai da abertura, com o aviso e o "Desfazer" (o texto fica guardado). */
  const tirarComAviso = (indice: number) => {
    const nome = nomeDoBlocoDaAbertura(blocos[indice]);
    tirar(indice);
    setSelecionado(null);
    avisar({ texto: `${nome} saiu da abertura.`, acoes: [{ rotulo: "Desfazer", aoClicar: desfazer }] });
    requestAnimationFrame(() => secao.current?.focus({ preventScroll: true }));
  };

  /** O que o "+" de um vão faz. */
  const escolherNoVao = (o: OpcaoEntre) => {
    if (o.tipo === "elemento") return adicionar(o.elemento, o.idioma, o.rotulos, o.especie);
    if (o.tipo === "quebra") return mudarBloco(o.antesDe, (x) => comPaginaNova(x, modelo, true, dados.tipo), true);
    // A página em branco: entra no lugar de sempre (depois da capa) e vai para depois do cartão do vão.
    setAberta(true);
    aoMudar((a) => {
      const nova = adicionarAAbertura(a, "paginaEmBranco");
      const k = nova.blocos.findIndex((b, i) => b !== a.blocos[i]);
      const ancora = nova.blocos.indexOf(a.blocos[o.depoisDe]);
      if (k < 0 || ancora < 0) return nova;
      const blocosNovos = moverSolto(nova.blocos, k, ancora);
      focarDepois.current = chaveDoBloco(blocosNovos, blocosNovos.indexOf(nova.blocos[k]));
      return { ...nova, blocos: blocosNovos };
    }, true);
  };
  const maisDoVao = (k: number) => {
    const vao = vaos[k];
    if (!vao?.length) return <div className="ab-vao" aria-hidden="true" />;
    const nomeDoVao = k === 0 ? "antes do primeiro elemento" : `depois de ${nomeDoBlocoDaAbertura(blocos[k - 1])}`;
    return <MaisEntre nome={`Pôr ${nomeDoVao}`} itens={() => itensDoVao(vao, escolherNoVao)} />;
  };

  return (
    <section ref={secao} className={`ab ${aberta ? "" : "recolhida"}`} aria-label="Abertura do trabalho" tabIndex={-1} onKeyDown={(ev) => {
        teclasDoHistorico(ev);
        teclasDosCampos(ev);
      }}>
      {/* A linha "Abertura" (R6c): a mesma aberta ou recolhida, com o que ela tem e o "+ Adicionar" à direita. */}
      {/* A linha é uma parada só do Tab (R8a, linha 16): as setas passam do "Abertura" ao "+ Adicionar" e de volta, como na barra de menus. */}
      <div
        className="ab-divisor"
        onFocus={(ev) => {
          if (ev.target === botaoDeAdicionar()) setNaLinha(1);
          else if (ev.target === botaoDeRecolher()) setNaLinha(0);
        }}
        onKeyDown={(ev) => {
          const de = ev.target === botaoDeRecolher() ? 0 : ev.target === botaoDeAdicionar() ? 1 : -1;
          if (de < 0 || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
          const para = ev.key === "ArrowRight" || ev.key === "End" ? 1 : ev.key === "ArrowLeft" || ev.key === "Home" ? 0 : -1;
          if (para < 0) return;
          ev.preventDefault();
          (para === 1 ? botaoDeAdicionar() : botaoDeRecolher())?.focus();
        }}
      >
        <button type="button" tabIndex={naLinha === 0 ? 0 : -1} className={`ab-recolher ${aberta ? "" : "ab-recolhida"}`} aria-expanded={aberta} data-parada={aberta ? "" : undefined} data-dica={aberta ? "Recolher a abertura numa linha só" : "Mostrar a abertura"} onClick={() => setAberta(!aberta)}>
          <span className={`ab-seta ${aberta ? "" : "fechada"}`} aria-hidden="true">
            <IconeDaPeca nome="abrir-lista" tamanho={18} />
          </span>
          <span className="ab-divisor-nome">Abertura</span>
          <ResumoDaAbertura blocos={blocos} />
        </button>
        <MenuDeAdicionar
          aberto={menuAberto === "alto"}
          aoAlternar={(x) => {
            if (x) setAberta(true);
            setMenuAberto(x ? "alto" : null);
            // Aberto pelo botão "+ Adicionar", o menu começa na lista das peças (a segunda lista só abre a pedido da lista de inserir).
            setSegundaAoAbrir(null);
          }}
          segundaAoAbrir={segundaAoAbrir}
          pedidoDoOutro={pedidoDoOutro}
          opcoes={opcoes}
          nomeDaNorma={nomeDaNorma}
          aoEscolher={adicionar}
          aoIrA={irA}
          problemaDoOutro={(r) => problemaDoOutroIdioma(abertura, r)}
          tabIndex={naLinha === 1 ? 0 : -1}
        />
      </div>
      <AntesDeMudar chave={aberta} fazer={desenrolar.fotografar} />
      {aberta && blocos.length > 0 && (
        <div className="ab-dentro">
          {maisDoVao(0)}
          {blocos.map((b, i) => {
            const chave = chaveDoBloco(blocos, i);
            const linha = linhas[i];
            const ancoras = ehBlocoSolto(b) ? ancorasDoSolto(blocos, i) : null;
            return (
              <div key={`${chave}:${versao}`} className={`ab-lugar ${arrasto?.de === i ? "arrastada" : ""}`}>
                {linha && <LinhaDePaginaNova podeSair={linha.podeSair} nome={nomeDoBlocoDaAbertura(b)} aoTirar={() => mudarBloco(i, (x) => comPaginaNova(x, modelo, false, dados.tipo), true)} />}
                <BlocoNaTela
                  chave={chave}
                  bloco={b}
                  abertura={abertura}
                  dados={dados}
                  modelo={modelo}
                  nomeDaNorma={nomeDaNorma}
                  semIdentificacao={abertura.semIdentificacao}
                  selecionado={selecionado === chave}
                  aoApagar={() => tirarComAviso(i)}
                  ajustesAbertos={ajustes === chave}
                  aoAlternarAjustes={() => setAjustes((x) => (x === chave ? null : chave))}
                  aoFecharAjustes={() => setAjustes(null)}
                  aoTirar={() => tirar(i)}
                  solto={
                    ancoras && {
                      podeCima: ancoras.cima !== null,
                      podeBaixo: ancoras.baixo !== null,
                      aoMover: (sentido) => moverSoltoPara(i, sentido),
                      aoArrastar: (ev) => iniciarArrasto(i, ev),
                    }
                  }
                  aoMudar={(fazer, redesenhar) => mudarBloco(i, fazer, redesenhar)}
                  aoMudarDados={aoMudarDados}
                  aoArrumar={(fazer) =>
                    arrumarFolha(i, (folha) => {
                      if (!ehFolhaEmFaixas(folha.tipo)) return folha;
                      const novas = fazer(copiaDasFaixas(modelo, folha.tipo, folha.faixas, dados));
                      return novas ? comFaixas(folha, novas, modelo, dados) : folha;
                    })
                  }
                  aoVoltarAoModelo={() => arrumarFolha(i, (folha) => comFaixas(folha, undefined, modelo))}
                  aoMudarTodos={aoMudarTodos}
                  aoAbrirPainel={aoAbrirPainel && ((lugar, modo) => aoAbrirPainel(lugar ? { tipo: "peça", bloco: i, ...lugar } : { tipo: "bloco", bloco: i }, modo))}
                  aoAbrirCabecalho={aoAbrirPainel && (() => aoAbrirPainel({ tipo: "cabeçalho" }, "todos"))}
                  aoDesfazer={desfazer}
                  aoRefazer={refazer}
                  imagens={imagens}
                  logosDoTrabalho={logosDoTrabalho(abertura)}
                  lerBlocos={lerBlocos}
                  mudancas={mudancas}
                  aoIrAoTitulo={aoIrAoTitulo}
                  titulos={titulos}
                  rotuloDasReferencias={rotuloDasReferencias}
                />
                {maisDoVao(i + 1)}
              </div>
            );
          })}
          <div className="ab-fim">
            <MenuDeAdicionar
              aberto={menuAberto === "fim"}
              aoAlternar={(x) => {
                setMenuAberto(x ? "fim" : null);
                setSegundaAoAbrir(null);
              }}
              opcoes={opcoes}
              nomeDaNorma={nomeDaNorma}
              aoEscolher={adicionar}
              aoIrA={irA}
              problemaDoOutro={(r) => problemaDoOutroIdioma(abertura, r)}
            />
          </div>
        </div>
      )}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
    </section>
  );
}

/** As escolhas do "+" de um vão, no Menu: os elementos da norma, a página em branco e a quebra de página. */
function itensDoVao(vao: OpcaoEntre[], escolher: (o: OpcaoEntre) => void): ItemDoMenu[] {
  const daNorma = vao.filter((o) => o.tipo === "elemento");
  const outros = vao.filter((o) => o.tipo !== "elemento");
  return [
    ...daNorma.map<ItemDoMenu>((o, n) => ({ tipo: "item", id: `e${n}`, rotulo: o.rotulo, ...(o.guardado ? { dica: "Volta com o texto guardado" } : {}), aoEscolher: () => escolher(o) })),
    ...(daNorma.length && outros.length ? [{ tipo: "separador", id: "sep" } as ItemDoMenu] : []),
    ...outros.map<ItemDoMenu>((o, n) => ({
      tipo: "item",
      id: `o${n}`,
      rotulo: o.rotulo,
      icone: o.tipo === "quebra" ? "quebra-de-pagina" : "pagina-em-branco",
      dica: o.tipo === "quebra" ? "O elemento de baixo começa numa página nova" : "Uma página sem nada; a alça muda o lugar dela",
      aoEscolher: () => escolher(o),
    })),
  ];
}

/**
 * O "+" entre os elementos (R4b-2): uma linha de 1 px em `linha-mais` com o círculo de 20 px em `destaque` e o "+" branco,
 * visível ao passar o mouse (e com o foco do teclado). Abre o Menu com o que cabe naquele lugar.
 */
export function MaisEntre({ nome, itens, soTeclado }: { nome: string; itens: () => ItemDoMenu[]; soTeclado?: boolean }) {
  const [lista, setLista] = useState<ItemDoMenu[] | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <div className={`ab-vao ab-mais ${lista ? "aberto" : ""} ${soTeclado ? "so-teclado" : ""}`}>
      <span className="ab-mais__linha" aria-hidden="true" />
      <button ref={botao} type="button" className="ab-mais__botao" aria-label={nome} data-dica={nome} aria-haspopup="menu" aria-expanded={!!lista} onClick={() => setLista(lista ? null : itens())}>
        <IconeDaPeca nome="novo" tamanho={15} />
      </button>
      {lista ? <Menu rotulo={nome} itens={lista} ancora={botao} largura={248} aoFechar={() => setLista(null)} /> : null}
    </div>
  );
}

/**
 * A quebra de página entre dois cartões (R4b-2): uma linha tracejada em `quebra`, com "Quebra de página" à esquerda, como a do texto (R19c). A fixa
 * (depois de um elemento que ocupa a folha inteira) leva o cadeado; a que se tira leva o ✕ (e o Delete, com o foco nela).
 */
function LinhaDePaginaNova({ podeSair, nome, aoTirar }: { podeSair: boolean; nome: string; aoTirar: () => void }) {
  if (!podeSair) {
    return (
      <div className="ab-pagina-nova fixa" data-dica={`${nome} começa numa página nova: o elemento de cima ocupa a folha inteira.`}>
        <span className="ab-pagina-nova__texto">Quebra de página</span>
        <IconeDaPeca nome="travado" tamanho={15} />
      </div>
    );
  }
  return (
    <div
      className="ab-pagina-nova"
      tabIndex={0}
      role="group"
      aria-label={`Quebra de página antes de ${nome}. Aperte Delete para tirar.`}
      onKeyDown={(ev) => {
        if (ev.target !== ev.currentTarget) return;
        if (ev.key === "Delete" || ev.key === "Backspace") {
          ev.preventDefault();
          aoTirar();
        }
      }}
    >
      <span className="ab-pagina-nova__texto">Quebra de página</span>
      <BotaoDeIcone nome={`Tirar a quebra de página antes de ${nome}`} icone="fechar" altura={24} onClick={aoTirar} />
    </div>
  );
}

// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------

interface PropsDoBloco {
  chave: string;
  bloco: BlocoDaAbertura;
  /** 3n-1b: a Abertura inteira, para a peça "título em outro idioma" (os títulos dos resumos). */
  abertura: Abertura;
  dados: DadosDoTrabalho;
  modelo: ModeloResolvido;
  nomeDaNorma: string;
  semIdentificacao: boolean;
  ajustesAbertos: boolean;
  aoAlternarAjustes: () => void;
  aoFecharAjustes: () => void;
  aoTirar: () => void;
  /** O bloco solto (a página em branco, 3n-4b): a alça de arrastar, as setas e o ⚙ mudam o lugar dele. */
  solto?: { podeCima: boolean; podeBaixo: boolean; aoMover: (sentido: "cima" | "baixo") => void; aoArrastar: (ev: React.MouseEvent) => void } | null;
  aoMudar: (fazer: (b: BlocoDaAbertura) => BlocoDaAbertura, redesenhar?: boolean) => void;
  aoMudarDados: (d: DadosDoTrabalho) => void;
  /** Capa e folha de rosto: arrumar as peças, voltar às do modelo, desfazer. */
  aoArrumar: Arrumar;
  aoVoltarAoModelo: () => void;
  aoMudarTodos?: MudarTodos;
  /** O lugar da peça (faixa e posição), ou nada para o bloco todo. */
  aoAbrirPainel?: (lugar: { faixa: NomeDaFaixa; peca: number } | null, modo: "todos" | "este") => void;
  /** O ⚙ da linha do cabeçalho (página de título): o painel completo em Página › Cabeçalho. */
  aoAbrirCabecalho?: () => void;
  aoDesfazer: () => void;
  aoRefazer: () => void;
  imagens: ImagensNoEditor;
  logosDoTrabalho?: readonly string[];
  lerBlocos?: () => Bloco[];
  mudancas?: EventTarget;
  /** O cartão selecionado: o contorno do bloco selecionado, e o nome em `destaque`. */
  selecionado: boolean;
  /** Delete no cartão (fora de um campo): ele sai da abertura, com o aviso e o "Desfazer". */
  aoApagar: () => void;
  aoIrAoTitulo?: (indice: number) => void;
  titulos?: TitulosDoTrabalho;
  rotuloDasReferencias?: string;
}

function BlocoNaTela(p: PropsDoBloco) {
  const { bloco: b } = p;
  const nome = nomeDoBlocoDaAbertura(b);
  const situacao = situacaoDoBloco(b);
  const nota = notaDaNorma(b, p.modelo, p.nomeDaNorma, p.dados.tipo);
  const emPartes = notaDoResumoEmPartes(b, p.modelo, p.nomeDaNorma);
  const base = useId();
  const pdf = usePdfPronto(b, p.imagens, p.aoMudar);

  // M-33: nenhuma frase de explicação no cartão. O que era frase vira etiqueta no alto, com a frase inteira na dica.
  const quem = quemPedeCurto(p.nomeDaNorma).replace(/^A /, "a ").replace(/^O /, "o ");
  const etiquetas: { texto: string; dica: string }[] = [
    ...(situacao ? [{ texto: "vazio", dica: situacao }] : []),
    ...(b.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(p.modelo) ? [{ texto: "no alto da primeira página", dica: "Fica no alto da primeira página, sem página própria: o que vem depois começa logo abaixo (muda no ⚙)." }] : []),
    ...(nota ? [{ texto: `${quem} não pede`, dica: nota }] : []),
    ...(emPartes ? [{ texto: `${quem} pede um parágrafo só`, dica: emPartes }] : []),
  ];
  // "Usar um PDF…" à vista no alto da capa e da folha de rosto (R3b, M-29); na página em branco, no ⚙, como antes.
  const pdfNoAlto = pdf.aceita && !pdf.emBranco && !pdf.imagem && !pdf.faltaNoArquivo;
  const teclas = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (ev.target !== ev.currentTarget || (ev.key !== "Delete" && ev.key !== "Backspace")) return;
    ev.preventDefault();
    p.aoApagar();
  };
  // Um clique no cartão fora de um campo ou de um botão o seleciona (o foco vai para ele, para o Delete).
  const selecionar = (ev: React.MouseEvent<HTMLDivElement>) => {
    const alvo = ev.target as HTMLElement;
    if (alvo.closest("button, input, textarea, select, a, [contenteditable='true'], .ab-peca, .ab-tabela")) return;
    ev.preventDefault();
    ev.currentTarget.focus({ preventScroll: true });
  };

  return (
    <div
      className={`ab-bloco ${p.ajustesAbertos ? "com-ajustes" : ""} ${p.selecionado ? "selecionado" : ""}`}
      data-etiqueta={nome}
      data-chave={p.chave}
      role="group"
      aria-label={nome}
      tabIndex={-1}
      onKeyDown={teclas}
      onMouseDown={selecionar}
    >
      {/* A margem: o ⚙ e, na página em branco (o bloco solto), a alça. Os outros cartões não se arrastam: a ordem é da norma. */}
      <span className="ab-margem">
        <span className="ab-engrenagem">
          <BotaoDeIcone nome={`Ajustes: ${nome}`} icone="configurar" altura={28} ligado={p.ajustesAbertos} aria-expanded={p.ajustesAbertos} onClick={p.aoAlternarAjustes} />
        </span>
        {p.solto && (
          <BotaoDeIcone
            nome="Mover a página em branco para outro lugar"
            icone="mover"
            altura={28}
            data-alca=""
            onMouseDown={p.solto.aoArrastar}
            onKeyDown={(ev) => {
              if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
              ev.preventDefault();
              p.solto?.aoMover(ev.key === "ArrowUp" ? "cima" : "baixo");
            }}
          />
        )}
      </span>
      {/* O alto do cartão (R4b-2): o nome em maiúsculas pequenas e, à direita, as etiquetas e o "Usar um PDF…". */}
      <div className="ab-cabeca-do-cartao">
        <span className="ab-nome-da-folha" aria-hidden="true">{nome}</span>
        {etiquetas.map((e) => (
          <span key={e.texto} className="ab-etiqueta-do-cartao" data-dica={e.dica}>
            <Etiqueta>{e.texto}</Etiqueta>
          </span>
        ))}
        {pdfNoAlto && (
          <span className="ab-pdf-no-alto">
            <Botao altura={28} disabled={pdf.lendo || pdf.espera.visivel} data-dica="Um PDF pronto (vale a primeira página) ou uma imagem, que sai na página inteira no lugar das linhas" onClick={() => void pdf.escolher()}>
              {pdf.lendo || pdf.espera.visivel ? (
                <>
                  {pdf.espera.visivel && <AbelhaDaEspera pronto={pdf.espera.pronto} aoTerminar={pdf.espera.terminou} />}
                  Lendo o arquivo{pdf.espera.visivel ? "" : "…"}
                </>
              ) : (
                "Usar um PDF…"
              )}
            </Botao>
          </span>
        )}
      </div>
      <div className="ab-corpo">
      {pdf.aceita && <PdfProntoNaTela pdf={pdf} />}
      {(((b.tipo === "capa" || b.tipo === "folhaDeRosto") && !b.pdf) || b.tipo === "paginaDeTitulo" || b.tipo === "folhaDeAprovacao") && (
        <FolhaEmFaixas
          tipo={b.tipo as FolhaComPecas}
          bloco={b}
          abertura={p.abertura}
          dados={p.dados}
          modelo={p.modelo}
          nomeDoModelo={p.modelo.identificacao.nome}
          semIdentificacao={p.semIdentificacao}
          aoMudarDados={p.aoMudarDados}
          aoArrumar={p.aoArrumar}
          aoMudarTodos={p.aoMudarTodos}
          aoAbrirPainel={p.aoAbrirPainel && ((lugar, modo) => p.aoAbrirPainel!({ faixa: lugar.faixa, peca: lugar.indice }, modo))}
          aoAbrirCabecalho={p.aoAbrirCabecalho}
          aoDesfazer={p.aoDesfazer}
          aoRefazer={p.aoRefazer}
          imagens={p.imagens}
          logosDoTrabalho={p.logosDoTrabalho}
        />
      )}
      {b.tipo === "sumario" && <SumarioNaTela lerBlocos={p.lerBlocos} mudancas={p.mudancas} titulos={p.titulos} rotuloDasReferencias={p.rotuloDasReferencias} aoIrAoTitulo={p.aoIrAoTitulo} />}
      {b.tipo === "errata" && <ErrataNaTela bloco={b} base={base} aoMudar={p.aoMudar} />}
      {(b.tipo === "listaDeSiglas" || b.tipo === "listaDeSimbolos") && <ListaDeParesNaTela bloco={b} modelo={p.modelo} aoMudar={p.aoMudar} />}
      {b.tipo === "fichaCatalografica" && <FichaNaTela bloco={b} modelo={p.modelo} imagens={p.imagens} aoMudar={p.aoMudar} />}
      {(b.tipo === "listaDeIlustracoes" || b.tipo === "listaDeTabelas") && (
        <LinhasDaLista
          qual={b.tipo === "listaDeTabelas" ? "tabelas" : "ilustracoes"}
          especie={b.tipo === "listaDeIlustracoes" ? b.especie : undefined}
          modelo={p.modelo}
          lerBlocos={p.lerBlocos}
          mudancas={p.mudancas}
        />
      )}
      {(b.tipo === "dedicatoria" || b.tipo === "agradecimentos") && (
        <CampoDeParagrafos
          id={`${base}-texto`}
          rotulo={nome}
          inicial={b.paragrafos}
          convite={b.tipo === "dedicatoria" ? "Escreva a dedicatória…" : "Escreva os agradecimentos…"}
          aoMudar={(paragrafos) => p.aoMudar((x) => ({ ...x, paragrafos }) as BlocoDaAbertura)}
        />
      )}
      {b.tipo === "epigrafe" && (
        <>
          <CampoDeParagrafos id={`${base}-texto`} rotulo="Epígrafe" inicial={b.paragrafos} convite="Escreva a frase da epígrafe…" aoMudar={(paragrafos) => p.aoMudar((x) => ({ ...x, paragrafos }) as BlocoDaAbertura)} />
          <label className="ab-linha ab-autoria">
            <span className="ab-linha-rotulo">Quem escreveu</span>
            <input
              defaultValue={b.autoria}
              autoComplete="off"
              placeholder="Nome, como deve sair"
              onChange={(ev) => p.aoMudar((x) => ({ ...x, autoria: ev.target.value }) as BlocoDaAbertura)}
            />
          </label>
        </>
      )}
      {b.tipo === "resumo" && <ResumoNaTela bloco={b} base={base} dados={p.dados} modelo={p.modelo} aoMudar={p.aoMudar} />}
      </div>
      {p.ajustesAbertos && <AjustesDoBlocoDaAbertura {...p} nome={nome} pdf={pdf} />}
    </div>
  );
}

/**
 * A errata (etapa 3j-2): a referência do próprio trabalho (texto com negrito e
 * itálico) e a tabelinha das correções, uma linha para cada: folha, linha, onde
 * se lê, leia-se. Linha em branco não sai no PDF.
 */
function ErrataNaTela({ bloco, base, aoMudar }: { bloco: Errata; base: string; aoMudar: PropsDoBloco["aoMudar"] }) {
  return (
    <>
      <div className="ab-linha ab-referencia">
        <label className="ab-linha-rotulo" htmlFor={`${base}-referencia`}>
          Referência do trabalho
        </label>
        <CampoDeParagrafos
          id={`${base}-referencia`}
          rotulo="Referência do trabalho, no alto da errata"
          inicial={[bloco.referencia]}
          unico
          convite="SOBRENOME, Nome. Título: subtítulo. Cidade: Instituição, ano."
          aoMudar={(ps) => aoMudar((x) => comReferenciaDaErrata(x as Errata, ps[0] ?? []))}
        />
      </div>
      <TabelaDaAbertura
        rotulo="Correções da errata"
        dica="Linha em branco não sai no PDF. Sem referência, sai só a tabela. Enter passa para a célula seguinte; na última, abre uma linha nova."
        nomeDoItem="Correção"
        vazia="Nenhuma correção ainda. “+ Correção” põe a primeira."
        colunas={CELULAS_DA_ERRATA.map((c) => ({ ...c, estreita: c.chave === "folha" || c.chave === "linha" }))}
        linhas={bloco.linhas.map((l) => ({ ...l }))}
        aoEscrever={(i, coluna, valor) => aoMudar((x) => comCelulaDaErrata(x as Errata, i, coluna as CelulaDaErrata, valor))}
        aoAcrescentar={() => aoMudar((x) => comLinhaNaErrata(x as Errata), true)}
        aoTirar={(i) => aoMudar((x) => semLinhaNaErrata(x as Errata, i), true)}
      />
    </>
  );
}

/** As listas de siglas e de símbolos (etapa 3j-2): pares de termo e significado, como o glossário do texto. */
function ListaDeParesNaTela({ bloco, modelo, aoMudar }: { bloco: ListaDeSiglas; modelo: ModeloResolvido; aoMudar: PropsDoBloco["aoMudar"] }) {
  const t = TEXTOS_DA_LISTA[bloco.tipo];
  const siglas = bloco.tipo === "listaDeSiglas";
  return (
    <>
      <TabelaDaAbertura
        rotulo={siglas ? "Siglas e abreviaturas" : "Símbolos"}
        dica={dicaDaOrdemDaLista(modelo, bloco.tipo)}
        nomeDoItem={t.mais}
        vazia={t.convite}
        colunas={[
          { chave: "termo", rotulo: t.termo, simples: false, dica: siglas ? "ABNT" : "ω", curta: true },
          { chave: "significado", rotulo: t.significado, simples: false, dica: siglas ? "Associação Brasileira de Normas Técnicas" : "Frequência angular" },
        ]}
        linhas={bloco.itens.map((x) => ({ ...x }))}
        aoEscrever={(i, coluna, valor) => aoMudar((x) => comCelulaDoPar(x as ListaDeSiglas, i, coluna as CelulaDoPar, valor as TrechoDeTexto[]))}
        aoAcrescentar={() => aoMudar((x) => comParNaLista(x as ListaDeSiglas), true)}
        aoTirar={(i) => aoMudar((x) => semParNaLista(x as ListaDeSiglas, i), true)}
      />
    </>
  );
}

/**
 * A ficha catalográfica (etapa 3h-2): uma página reservada logo depois da
 * folha de rosto. A ficha é feita pela biblioteca; a pessoa a põe aqui, como
 * imagem ou PDF, e ela sai no pé da página. O editor mostra a estrutura (a
 * miniatura, ou o nome do PDF), e não a página; a forma (contada, posição,
 * largura) fica no ⚙ do bloco, em "Mais opções…".
 */
function FichaNaTela({ bloco, modelo, imagens, aoMudar }: { bloco: FichaCatalografica; modelo: ModeloResolvido; imagens: ImagensNoEditor; aoMudar: PropsDoBloco["aoMudar"] }) {
  const [lendo, setLendo] = useState(false);
  const esperaDaFicha = useEspera(lendo);
  const [problema, setProblema] = useState<string | null>(null);
  const imagem = bloco.imagem ? imagens.buscar(bloco.imagem) : undefined;
  const faltaNoArquivo = !!bloco.imagem && !imagem;

  const escolher = async () => {
    setProblema(null);
    try {
      const nova = await escolherArquivo(TIPOS_DA_FICHA, lerFichaDoArquivo, () => setLendo(true));
      if (!nova) return;
      imagens.adicionar(nova);
      aoMudar((x) => ({ ...x, imagem: nova.id }) as BlocoDaAbertura, true);
    } catch (e) {
      setProblema(e instanceof ImagemRecusada ? e.message : "Não consegui usar esse arquivo. Tente outro.");
    } finally {
      setLendo(false);
    }
  };
  const tirar = () => {
    setProblema(null);
    aoMudar((x) => {
      const { imagem: _imagem, ...resto } = x as FichaCatalografica;
      return resto;
    }, true);
  };
  const forma = formaDaFicha(modelo);

  return (
    <div className="ab-ficha" data-dica={forma ? `${forma}. Para mudar, use o ⚙ › Mais opções…` : undefined}>
      {imagem ? (
        <div className="ab-ficha-posta">
          {imagem.formato === "pdf" ? (
            <MiniaturaDoPdf imagem={imagem} alt="Miniatura da ficha catalográfica" />
          ) : (
            <img className="ab-ficha-miniatura" src={enderecoDaImagem(imagem)} alt="Miniatura da ficha catalográfica" />
          )}
          <p className="ab-ficha-nome">{descricaoDaFicha(imagem)}</p>
        </div>
      ) : faltaNoArquivo ? (
        <p className="ab-montado">A ficha que estava aqui não está no arquivo do trabalho. Ponha a ficha de novo.</p>
      ) : null}
      <div className="ab-ficha-botoes">
        <Botao
          altura={28}
          disabled={lendo || esperaDaFicha.visivel}
          onClick={escolher}
          data-dica="Página reservada para a ficha da biblioteca, logo depois da folha de rosto: fica em branco até a ficha ser posta. Uma imagem (PNG, JPEG, GIF, WebP ou SVG) ou um PDF, como a biblioteca mandou."
        >
          {lendo || esperaDaFicha.visivel ? (
            <>
              {esperaDaFicha.visivel && <AbelhaDaEspera pronto={esperaDaFicha.pronto} aoTerminar={esperaDaFicha.terminou} />}
              Lendo o arquivo{esperaDaFicha.visivel ? "" : "…"}
            </>
          ) : imagem ? (
            "Trocar a ficha…"
          ) : (
            "Pôr a ficha da biblioteca…"
          )}
        </Botao>
        {(imagem || faltaNoArquivo) && (
          <Botao altura={28} variante="quieto" onClick={tirar} data-dica="A página fica reservada, em branco">
            Tirar a ficha
          </Botao>
        )}
      </div>
      {problema && (
        <p className="ab-erro" role="alert">
          {problema}
        </p>
      )}
    </div>
  );
}

/**
 * 3n-1b (ideia 2): a capa, a folha de rosto ou a página em branco num PDF (ou
 * numa imagem) pronto, que sai na página inteira no lugar das peças. As peças da
 * capa e da folha de rosto ficam guardadas: "Tirar o PDF" volta a elas.
 *
 * R6c (R3b): "Usar um PDF…" fica à vista no alto do cartão da capa e da folha de rosto (na página em branco, no ⚙).
 * O estado fica aqui, num gancho que o cartão e o ⚙ dividem: o cartão mostra o PDF em uso (com "Trocar" e "Tirar")
 * e o erro.
 */
interface PdfPronto {
  /** A folha aceita um PDF pronto (capa, folha de rosto ou página em branco). */
  aceita: boolean;
  emBranco: boolean;
  lendo: boolean;
  espera: ReturnType<typeof useEspera>;
  problema: string | null;
  imagem: ReturnType<ImagensNoEditor["buscar"]>;
  faltaNoArquivo: boolean;
  /** Abre a escolha do arquivo. Devolve `true` quando um arquivo foi posto na folha. */
  escolher: () => Promise<boolean>;
  tirar: () => void;
}

function usePdfPronto(bloco: BlocoDaAbertura, imagens: ImagensNoEditor, aoMudar: PropsDoBloco["aoMudar"]): PdfPronto {
  const [lendo, setLendo] = useState(false);
  const espera = useEspera(lendo);
  const [problema, setProblema] = useState<string | null>(null);
  const aceita = bloco.tipo === "capa" || bloco.tipo === "folhaDeRosto" || bloco.tipo === "paginaEmBranco";
  const idDoPdf = aceita ? (bloco as FolhaMontada | PaginaEmBrancoDaAbertura).pdf : undefined;
  const imagem = idDoPdf ? imagens.buscar(idDoPdf) : undefined;

  const escolher = async () => {
    setProblema(null);
    try {
      const nova = await escolherArquivo(TIPOS_DA_FICHA, lerFolhaProntaDoArquivo, () => setLendo(true));
      if (!nova) return false;
      imagens.adicionar(nova);
      aoMudar((x) => ({ ...x, pdf: nova.id }) as BlocoDaAbertura, true);
      return true;
    } catch (e) {
      setProblema(e instanceof ImagemRecusada ? e.message : "Não consegui usar esse arquivo. Tente outro.");
      return false;
    } finally {
      setLendo(false);
    }
  };
  const tirar = () => {
    setProblema(null);
    aoMudar((x) => {
      const { pdf: _pdf, ...resto } = x as FolhaMontada;
      return resto as BlocoDaAbertura;
    }, true);
  };
  return { aceita, emBranco: bloco.tipo === "paginaEmBranco", lendo, espera, problema, imagem, faltaNoArquivo: !!idDoPdf && !imagem, escolher, tirar };
}

/** O que o quadro da folha diz do PDF pronto: o PDF em uso (com "Trocar" e "Tirar"), o que falta e o erro. Sem PDF, nada. */
function PdfProntoNaTela({ pdf }: { pdf: PdfPronto }) {
  const { imagem, faltaNoArquivo, emBranco, lendo, espera, problema } = pdf;
  if (!imagem && !faltaNoArquivo && !problema) return null;
  return (
    <div className="ab-ficha">
      {imagem ? (
        <div className="ab-ficha-posta" data-dica={`Sai na página inteira${emBranco ? "." : ", no lugar das linhas."}`}>
          {imagem.formato === "pdf" ? <MiniaturaDoPdf imagem={imagem} /> : <img className="ab-ficha-miniatura" src={enderecoDaImagem(imagem)} alt="" />}
          <p className="ab-ficha-nome">{descricaoDaFicha(imagem)}</p>
        </div>
      ) : (
        faltaNoArquivo && <p className="ab-montado">O PDF que estava aqui não está no arquivo do trabalho. Ponha de novo.</p>
      )}
      {(imagem || faltaNoArquivo) && (
        <div className="ab-ficha-botoes">
          <Botao altura={28} disabled={lendo || espera.visivel} onClick={() => void pdf.escolher()} data-dica="Um PDF (vale a primeira página) ou uma imagem">
            {lendo || espera.visivel ? (
              <>
                {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
                Lendo o arquivo{espera.visivel ? "" : "…"}
              </>
            ) : (
              "Trocar o PDF…"
            )}
          </Botao>
          <Botao altura={28} variante="quieto" onClick={pdf.tirar} data-dica={emBranco ? "A página fica em branco" : "As linhas voltam"}>
            Tirar o PDF
          </Botao>
        </div>
      )}
      {problema && (
        <p className="ab-erro" role="alert">
          {problema}
        </p>
      )}
    </div>
  );
}

/**
 * As linhas da lista de ilustrações ou de tabelas, como vão sair no PDF
 * ("Figura 1 – Título"), sem a página (ela fica na Prévia). Se refaz depois de
 * uma pausa na escrita do texto e quando o modelo muda.
 */
export function LinhasDaLista({
  qual,
  especie,
  modelo,
  lerBlocos,
  mudancas,
}: {
  qual: ListaDaIlustracao;
  /** 3n-2a: a lista de uma espécie só. */
  especie?: string;
  modelo: ModeloResolvido;
  lerBlocos?: () => Bloco[];
  mudancas?: EventTarget;
}) {
  const [blocos, setBlocos] = useState<Bloco[]>(() => lerBlocos?.() ?? []);
  useEffect(() => {
    if (!lerBlocos || !mudancas) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => setBlocos(lerBlocos()), 300);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, mudancas]);
  const linhas = linhasDaLista(blocos, modelo, qual, especie);
  if (linhas.length === 0) return <p className="ab-montado">{listaSemNada(qual, especie)}</p>;
  return (
    <>
      <ul
        className="ab-linhas-da-lista"
        aria-label={qual === "tabelas" ? "Linhas da lista de tabelas" : "Linhas da lista de ilustrações"}
        data-dica="Montada sozinha na ordem do texto. A página de cada uma aparece na Prévia e no PDF."
      >
        {linhas.map((l, i) => (
          <li key={i}>
            <span className="ab-prefixo">{l.prefixo}</span> {l.titulo ? <TextoComFormulas trechos={l.trechos} /> : <span className="ab-sem-titulo">(sem título ainda)</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * O sumário na tela (M-34): os títulos do texto, na ordem, com o número que o modelo põe e um degrau por nível (sem a
 * página, que fica na Prévia e no PDF). Clicar num título leva o cursor até ele. Se refaz depois de uma pausa na escrita.
 */
export function SumarioNaTela({
  lerBlocos,
  mudancas,
  titulos,
  rotuloDasReferencias,
  aoIrAoTitulo,
}: {
  lerBlocos?: () => Bloco[];
  mudancas?: EventTarget;
  titulos?: TitulosDoTrabalho;
  rotuloDasReferencias?: string;
  aoIrAoTitulo?: (indice: number) => void;
}) {
  const [blocos, setBlocos] = useState<Bloco[]>(() => lerBlocos?.() ?? []);
  useEffect(() => {
    if (!lerBlocos || !mudancas) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => setBlocos(lerBlocos()), 300);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, mudancas]);
  // Os títulos de dentro de um apêndice ou anexo só entram no sumário quando levam número (R27o-3).
  const formas = titulos?.formasDosBlocos(blocos);
  const entradas = estrutura(blocos).filter((t) => !t.dentroDeParte || formas?.get(t.indice)?.naParte);
  if (!entradas.length) return <p className="ab-montado">Nenhum título no texto ainda.</p>;
  return (
    <ul className="ab-sumario" aria-label="Títulos do sumário">
      {entradas.map((t) => {
        const texto = t.referencias
          ? (rotuloDasReferencias ?? "Referências")
          : t.glossario
            ? "Glossário"
            : t.indiceRemissivo
              ? "Índice"
              : t.parte
                ? `${t.parte.tipo === "anexo" ? "Anexo" : "Apêndice"} ${t.parte.letra}${t.texto ? ` – ${t.texto}` : ""}`
                : t.texto;
        const numero = formas?.get(t.indice)?.numero;
        return (
          <li key={t.indice} data-nivel={Math.min(5, t.nivel)}>
            <button type="button" className="ab-sumario__titulo" disabled={!aoIrAoTitulo} onClick={() => aoIrAoTitulo?.(t.indice)}>
              {numero ? <span className="ab-sumario__numero">{numero}</span> : null}
              {texto || <span className="ab-sumario__vazio">(título vazio)</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Um campo de um valor só que cresce em altura até o texto caber todo (R18a: as palavras-chave e o título do resumo noutro
 * idioma ficavam cortados). O Enter vai ao campo seguinte, e uma quebra de linha colada vira espaço.
 */
function LinhaQueCresce({ inicial, placeholder, lang, aoMudar }: { inicial: string; placeholder: string; lang: string; aoMudar: (texto: string) => void }) {
  return (
    <textarea
      lang={lang}
      rows={1}
      defaultValue={inicial}
      autoComplete="off"
      placeholder={placeholder}
      onKeyDown={(ev) => {
        if (ev.key !== "Enter") return;
        ev.preventDefault();
        if (!ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) pedirParaAvancar(ev.currentTarget);
      }}
      onChange={(ev) => {
        const campo = ev.target;
        if (/[\r\n]/.test(campo.value)) {
          const semQuebras = (t: string) => t.replace(/\s*[\r\n]+\s*/g, " ");
          const cursor = semQuebras(campo.value.slice(0, campo.selectionEnd)).length;
          campo.value = semQuebras(campo.value);
          campo.setSelectionRange(cursor, cursor);
        }
        aoMudar(campo.value);
      }}
    />
  );
}

function ResumoNaTela({
  bloco: b,
  base,
  dados,
  modelo,
  aoMudar,
}: {
  bloco: Resumo;
  base: string;
  dados: DadosDoTrabalho;
  modelo: ModeloResolvido;
  aoMudar: PropsDoBloco["aoMudar"];
}) {
  const idioma = b.idioma === IDIOMA_OUTRO ? b.rotulo?.trim() || "outro idioma" : nomeDoIdiomaNoModelo(b.idioma);
  const outro = b.idioma === IDIOMA_OUTRO;
  // Todo campo do resumo leva o idioma dele, para o corretor (R27o-1: as palavras-chave não levavam). "Outro idioma": sem código,
  // o navegador também não parte as palavras pelas regras erradas.
  const lang = outro ? "" : b.idioma;
  const rotuloDasPalavras = rotulosDoResumo(modelo, b).rotuloDasPalavrasChave || "Palavras-chave:";
  /** Escreve um dos dois rótulos do resumo em "outro idioma" (em branco: sai do bloco). */
  const escreverRotulo = (campo: "rotulo" | "rotuloDasPalavrasChave", texto: string) =>
    aoMudar((x) => {
      const r = { ...(x as Resumo) };
      if (texto.trim()) r[campo] = texto;
      else delete r[campo];
      return r;
    });
  // O título noutro idioma é para os resumos estrangeiros (revistas pedem); no idioma do trabalho, só se já tiver.
  const comTitulo = b.idioma !== dados.idioma || !!b.titulo?.trim();
  return (
    <>
      {outro && (
        <label className="ab-linha">
          <span className="ab-linha-rotulo">Título do resumo</span>
          <input lang={lang} defaultValue={b.rotulo ?? ""} autoComplete="off" placeholder="Por exemplo, Резюме" onChange={(ev) => escreverRotulo("rotulo", ev.target.value)} />
        </label>
      )}
      {comTitulo && (
        <div className="ab-linha">
          <label className="ab-linha-rotulo" htmlFor={`${base}-titulo`}>
            Título neste idioma
          </label>
          <CampoDoTitulo
            id={`${base}-titulo`}
            rotulo="Título neste idioma"
            trechos={trechosDoTitulo(b)}
            convite="Opcional (revistas pedem)"
            idioma={lang}
            aoMudar={(t) =>
              aoMudar((x) => {
                const r = comOTitulo(x as Resumo, "titulo", t);
                if (!r.titulo?.trim()) {
                  delete r.titulo;
                  delete r.formaDoTitulo;
                }
                return r;
              })
            }
          />
        </div>
      )}
      <CampoDeParagrafos
        id={`${base}-texto`}
        rotulo={`Texto do resumo em ${idioma}`}
        idioma={lang}
        inicial={b.paragrafos}
        comFormulas
        convite={pedeResumoDeUmParagrafo(modelo) ? "Escreva o resumo, num parágrafo só…" : "Escreva o resumo…"}
        aoMudar={(ps) => aoMudar((x) => ({ ...x, paragrafos: ps }) as BlocoDaAbertura)}
      />
      {outro && (
        <label className="ab-linha">
          <span className="ab-linha-rotulo">Rótulo das palavras-chave</span>
          <input
            lang={lang}
            defaultValue={b.rotuloDasPalavrasChave ?? ""}
            autoComplete="off"
            placeholder="Por exemplo, Ключевые слова:"
            onChange={(ev) => escreverRotulo("rotuloDasPalavrasChave", ev.target.value)}
          />
        </label>
      )}
      <label className="ab-linha">
        <span className="ab-linha-rotulo">{outro ? "Palavras-chave" : rotuloDasPalavras.replace(/:\s*$/, "")}</span>
        <LinhaQueCresce
          inicial={palavrasChaveParaTexto(b.palavrasChave)}
          placeholder="Separadas por ponto e vírgula"
          lang={lang}
          aoMudar={(texto) => {
            const palavrasChave = palavrasChaveDoTexto(texto);
            aoMudar((x) => ({ ...x, palavrasChave }) as BlocoDaAbertura);
          }}
        />
      </label>
    </>
  );
}

// ---------------------------------------------------------------------------
// O ⚙ de um bloco da abertura

function AjustesDoBlocoDaAbertura(p: PropsDoBloco & { nome: string; pdf: PdfPronto }) {
  const { bloco: b, aoFecharAjustes } = p;
  // O ⚙ do cartão é a âncora da janelinha (a peça), e o foco volta a ele ao fechar.
  const engrenagem = { get current(): HTMLElement | null { return document.querySelector<HTMLElement>('.ab-engrenagem [aria-expanded="true"]'); } };
  const idDoIdioma = useId();
  const noModoEmBranco = p.pdf.aceita && p.pdf.emBranco && !p.pdf.imagem && !p.pdf.faltaNoArquivo;
  const lendo = p.pdf.lendo || p.pdf.espera.visivel;

  return (
    <Janelinha nome={`Ajustes: ${p.nome}`} titulo={p.nome} ancora={engrenagem} devolverFoco={engrenagem} aoFechar={aoFecharAjustes} largura={340}>
      <div className="aj-extras">
        {b.tipo === "resumo" && (
          <div className="aj-linha">
            <span className="aj-linha__rotulo">Idioma</span>
            <ListaDaJanela
              id={idDoIdioma}
              rotulo="Idioma do resumo"
              valor={(IDIOMAS_DO_RESUMO.find((i) => i.codigo === b.idioma)?.nome) ?? (b.idioma === IDIOMA_OUTRO ? `Outro idioma (${b.rotulo?.trim() || "sem título"})` : b.idioma)}
              itens={(IDIOMAS_DO_RESUMO.some((i) => i.codigo === b.idioma) ? IDIOMAS_DO_RESUMO : [{ codigo: b.idioma, nome: b.idioma === IDIOMA_OUTRO ? `Outro idioma (${b.rotulo?.trim() || "sem título"})` : b.idioma }, ...IDIOMAS_DO_RESUMO]).map((i) => ({
                tipo: "item" as const,
                id: i.codigo,
                rotulo: i.nome,
                marcado: i.codigo === b.idioma,
                aoEscolher: () => {
                  if (i.codigo === b.idioma) return;
                  p.aoMudar((x) => comIdiomaDoResumo(x as Resumo, i.codigo), true);
                  aoFecharAjustes();
                },
              }))}
            />
          </div>
        )}
        {b.tipo === "paginaDeTitulo" && p.aoMudarTodos && <PaginaPropriaNoAjuste modelo={p.modelo} aoMudarTodos={p.aoMudarTodos} />}
        {b.tipo === "sumario" && p.aoMudarTodos && <SumarioNoAjuste modelo={p.modelo} aoMudarTodos={p.aoMudarTodos} />}
        {temEscolhaDePaginaNova(b) && (
          <PaginaNovaNoAjuste bloco={b} tipoDoTrabalho={p.dados.tipo} modelo={p.modelo} aoMudar={(quer) => p.aoMudar((x) => comPaginaNova(x, p.modelo, quer, p.dados.tipo), true)} />
        )}
        {/* O "PDF pronto" da página em branco mora aqui (o da capa e o da folha de rosto, no alto do cartão, R6c); com um
            PDF já em uso, o cartão tem o "Trocar" e o "Tirar". */}
        {noModoEmBranco && (
          <div className="aj-acoes">
            <Botao
              variante="quieto"
              disabled={lendo}
              data-dica="Um PDF (vale a primeira página) ou uma imagem"
              onClick={async () => {
                if (await p.pdf.escolher()) aoFecharAjustes();
              }}
            >
              {lendo ? (
                <>
                  {p.pdf.espera.visivel && <AbelhaDaEspera pronto={p.pdf.espera.pronto} aoTerminar={p.pdf.espera.terminou} />}
                  Lendo o arquivo{p.pdf.espera.visivel ? "" : "…"}
                </>
              ) : (
                "Pôr um PDF pronto…"
              )}
            </Botao>
          </div>
        )}
        {ehFolhaMontada(b) && folhaArrumada(b) && (
          <>
            <div className="aj-acoes">
              <Botao variante="quieto" onClick={p.aoVoltarAoModelo}>
                Voltar às peças do modelo
              </Botao>
            </div>
            <p className="aj-nota">Você arrumou as peças desta folha. Voltar tira a arrumação (inclusive os textos a mais e a logo); o Ctrl+Z, com o foco na folha, traz de volta.</p>
          </>
        )}
        {p.solto && (
          <div className="aj-acoes">
            <Botao variante="quieto" disabled={!p.solto.podeCima} onClick={() => p.solto?.aoMover("cima")}>
              Mover para cima
            </Botao>
            <Botao variante="quieto" disabled={!p.solto.podeBaixo} onClick={() => p.solto?.aoMover("baixo")}>
              Mover para baixo
            </Botao>
          </div>
        )}
      </div>
      <PeDoEngrenagem
        avancadas={
          p.aoAbrirPainel
            ? {
                dica: "Abre as Configurações, com todas as opções deste bloco.",
                aoEscolher: () => {
                  p.aoAbrirPainel?.(null, b.excecoes && Object.keys(b.excecoes).length ? "este" : "todos");
                  aoFecharAjustes();
                },
              }
            : { desativado: true, dica: "Abre as Configurações, com todas as opções deste bloco.", aoEscolher: () => {} }
        }
        // W34: "Tirar da abertura" à vista, ao lado de "Opções avançadas…" (antes, escondido no "⋯"). Não perde nada: o texto
        // fica guardado e volta com "+ Adicionar", e o aviso de depois tem o "Desfazer".
        aoLado={
          <span data-perigoso="">
            <Botao variante="quieto" onClick={p.aoTirar}>
              Tirar da abertura
            </Botao>
          </span>
        }
      />
    </Janelinha>
  );
}

/**
 * "Ocupa uma página própria" no ⚙ da página de título (etapa 3k-2, MLA): vale
 * para o trabalho todo (as escolhas do trabalho, como "Todos os iguais"). Com
 * "não", a identificação vai no alto da primeira página e o texto vem logo abaixo.
 */
function PaginaPropriaNoAjuste({ modelo, aoMudarTodos }: { modelo: ModeloResolvido; aoMudarTodos: MudarTodos }) {
  const ligada = paginaDeTituloPropria(modelo);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <Interruptor
        ligado={ligada}
        aoMudar={() => {
          const r = aoMudarTodos("abertura.paginaDeTitulo", [["ocupa uma página própria", ligada ? "não" : "sim"]]);
          setErro(r.ok ? null : r.erro);
        }}
      >
        Ocupa uma página própria
      </Interruptor>
      <p className="aj-nota">{explicacaoDaLinha(modelo, "abertura.paginaDeTitulo", "ocupa uma página própria", ligada ? "sim" : "não")} Vale para o trabalho todo.</p>
      {erro && (
        <p className="aj-erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}

/**
 * "Entradas" e "Recuo de cada nível" no ⚙ do Sumário (3n-4c). Valem para todos os sumários (as regras não têm "só este"),
 * e a escolha vai para o trabalho; os destaques de cada nível ficam nas Configurações (o "Personalizar…" do recuo também).
 */
export function SumarioNoAjuste({ modelo, aoMudarTodos }: { modelo: ModeloResolvido; aoMudarTodos: MudarTodos }) {
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <LinhasDoEngrenagem
        linhas={linhasDoSumario(modelo)}
        aoEscolher={(escrita, todosEm) => {
          const r = aoMudarTodos(todosEm ?? "abertura.sumario", escrita);
          setErro(r.ok ? null : r.erro);
        }}
      />
      <p className="aj-nota">Vale para o sumário do trabalho todo. Os destaques de cada nível ficam em “Opções avançadas…”.</p>
      {erro && (
        <p className="aj-erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}

/** "Começar em página nova" no ⚙ (agradecimentos, resumos e sumário): só neste bloco. */
function PaginaNovaNoAjuste({ bloco, tipoDoTrabalho, modelo, aoMudar }: { bloco: BlocoDaAbertura; tipoDoTrabalho: TipoDeTrabalho; modelo: ModeloResolvido; aoMudar: (quer: boolean) => void }) {
  const ligada = comecaEmPaginaNovaNaAbertura(modelo, bloco.tipo, bloco.excecoes, tipoDoTrabalho);
  const soEste = !!bloco.excecoes?.["página nova"];
  return (
    <>
      <Interruptor ligado={ligada} aoMudar={aoMudar}>
        Começar em página nova
      </Interruptor>
      {soEste && <p className="aj-nota">Só neste bloco. O modelo põe cada elemento numa página nova.</p>}
    </>
  );
}
