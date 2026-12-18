import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Editor as EditorTipTap } from "@tiptap/core";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { comportamentoDaRolagem } from "../tema/movimento";
import { Etiqueta } from "../pecas/Etiqueta";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import IconeDaPeca from "../pecas/Icone";
import { avisar } from "../pecas/Aviso";
import { focoNaAbertura } from "../editor/foco-na-abertura";
import { estrutura } from "../documento/estrutura";
import type { TitulosDoTrabalho } from "../editor/titulos";
import { opcoesEntreOsCartoes, type OpcaoEntre } from "./mais-da-abertura";
import { lugarDoMenuAltoDemais } from "./menus";
import { AbelhaDaEspera } from "../marca/Marca";
import MiniaturaDoPdf from "./MiniaturaDoPdf";
import { useEspera } from "../marca/espera";
import {
  adicionarAAbertura,
  ehBlocoSolto,
  ehFolhaMontada,
  temTextoNaAbertura,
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
  type TrechoDeTexto,
  IDIOMA_OUTRO,
} from "../documento/modelo";
import CampoDeParagrafos from "../editor/CampoDeParagrafos";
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
  resumoDaAbertura,
  situacaoDoBloco,
  notaDaNorma,
  quemPede,
  temEscolhaDePaginaNova,
  type FolhaComPecas,
} from "./abertura";
import { LinhasDaJanelinha, type MudarTodos } from "../editor/Ajustes";
import type { LugarNaAbertura } from "./alvo-da-abertura";
import FolhaEmFaixas, { type Arrumar } from "./FolhaEmFaixas";
import { comFaixas, copiaDasFaixas, ehFolhaEmFaixas, folhaArrumada, folhasComLogo, logoDoTrabalho, trocarImagemDaLogo } from "./pecas";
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
  /** Muda quando o menu Modelo › Adicionar à abertura… é escolhido: a lista abre. */
  pedidoDeAdicionar?: number;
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
}

/**
 * A Abertura em blocos (etapa 3, parte 3a): o que vem antes do texto, no alto
 * do editor, como blocos (decisões 12 e 16 e a proposta de 24/11/2026). Cada
 * bloco tem a etiqueta na margem e o ⚙, como os do texto, mas não se arrasta:
 * a ordem é da norma. "Adicionar à abertura" põe um bloco; "Tirar da abertura",
 * no ⚙, tira e guarda o que foi escrito.
 */
export default function AberturaEmBlocos({ abertura, dados, nomeDaNorma, modelo, aoMudar: aoMudarDeFora, aoMudarDados: aoMudarDadosDeFora, pedidoDeAdicionar = 0, aoMudarTodos, imagens, aoAbrirPainel, lerBlocos, mudancas, abertaDeInicio = false, aoMudarAberta, pedidoDeIr, aoIrAoTitulo, titulos, rotuloDasReferencias }: Props) {
  const [menuAberto, setMenuAberto] = useState(false);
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

  // O Ctrl+Z e o Ctrl+Y da Abertura inteira (correção de 02/12/2026): cada mudança guarda
  // como a Abertura e os dados estavam antes; a digitação seguida num campo é um passo só.
  const historico = useRef(new HistoricoDaAbertura());
  const dadosAtuais = useRef(dados);
  dadosAtuais.current = dados;
  // A Abertura de agora (o texto digitado muda sem redesenhar, e a propriedade fica para trás).
  const aberturaAtual = useRef(abertura);
  aberturaAtual.current = abertura;
  // Desfazer redesenha os blocos (os textos longos só leem o que está escrito quando aparecem).
  const [versao, setVersao] = useState(0);
  const aoMudar = (fazer: (a: Abertura) => Abertura, redesenhar: boolean, grupo?: string) =>
    aoMudarDeFora((a) => {
      const novo = fazer(a);
      if (novo !== a) historico.current.guardar({ abertura: a, dados: dadosAtuais.current }, grupo);
      aberturaAtual.current = novo;
      return novo;
    }, redesenhar);
  const aoMudarDados = (d: DadosDoTrabalho) => {
    historico.current.guardar({ abertura: aberturaAtual.current, dados: dadosAtuais.current }, "dados");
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
  const opcoes = opcoesDeAdicionar(abertura, modelo);
  const blocos = abertura.blocos;
  // Depois de pôr um bloco, o cursor vai para o primeiro campo dele.
  const focarDepois = useRef<string | null>(null);

  useEffect(() => {
    if (!pedidoDeAdicionar) return;
    setAberta(true);
    setMenuAberto(true);
    secao.current?.scrollIntoView?.({ block: "start", behavior: comportamentoDaRolagem() });
  }, [pedidoDeAdicionar]);

  // "Ir ao bloco": abre a Abertura (se estava numa linha só) e leva até o bloco.
  useEffect(() => {
    if (!pedidoDeIr) return;
    setAberta(true);
    const frame = requestAnimationFrame(() => secao.current?.querySelectorAll<HTMLElement>(".ab-lugar")[pedidoDeIr.bloco]?.scrollIntoView?.({ behavior: comportamentoDaRolagem(), block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [pedidoDeIr]);

  useLayoutEffect(() => {
    const chave = focarDepois.current;
    if (!chave) return;
    focarDepois.current = null;
    const el = secao.current?.querySelector<HTMLElement>(`[data-chave="${chave}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
    // O texto do bloco (o campo do TipTap aparece um instante depois) ou, nas folhas, a primeira peça.
    let tentativas = 10;
    const focar = () => {
      const alvo = el?.querySelector<HTMLElement>(".campo-da-abertura") ?? (el?.querySelector(".ab-folha") ? el.querySelector<HTMLElement>(".ab-peca") : null);
      if (alvo) alvo.focus();
      else if (tentativas-- > 0) requestAnimationFrame(focar);
      else el?.querySelector<HTMLElement>(".ab-engrenagem")?.focus();
    };
    focar();
  });

  const adicionar = (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, especie?: string) => {
    setAberta(true);
    let nova: Abertura | null = null;
    aoMudar((a) => (nova = adicionarAAbertura(a, tipo, idioma, rotulos, especie, tipo === "listaDeIlustracoes" ? ordemDasListasDoModelo(modelo) : undefined)), true);
    setMenuAberto(false);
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
    setMenuAberto(false);
    focarDepois.current = chaveDoBloco(blocos, indice);
  };

  const tirar = (indice: number) => {
    setAjustes(null);
    aoMudar((a) => tirarDaAbertura(a, indice), true);
  };

  // A página em branco é um bloco solto (3n-4b): a alça (e as setas, e o ⚙) a passam para depois de outro bloco.
  const [arrasto, setArrasto] = useState<{ de: number; ancora: number | null } | null>(null);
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
    secao.current?.querySelector<HTMLElement>(`[data-chave="${chave}"] .ab-alca`)?.focus();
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
        document.body.classList.add("arrastando-bloco");
      }
      ancora = calcular(e.clientY);
      setArrasto({ de, ancora });
    };
    const terminar = (aplicar: boolean) => {
      document.removeEventListener("mousemove", aoMover);
      document.removeEventListener("mouseup", aoSoltar);
      document.removeEventListener("keydown", aoApertar, true);
      document.body.classList.remove("arrastando-bloco");
      encerrarArrasto.current = null;
      setArrasto(null);
      if (!comecou) {
        // Um clique na alça, sem arrastar: o foco fica nela (as setas movem).
        el.querySelectorAll<HTMLElement>(".ab-lugar")[de]?.querySelector<HTMLElement>(".ab-alca")?.focus();
        return;
      }
      if (aplicar && ancora !== null) moverParaDepoisDe(de, ancora);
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
  /** A logo com outra imagem, nas duas folhas (o Ctrl+Z traz a de antes). */
  const trocarLogo = (imagem: string) => aoMudar((a) => (folhasComLogo(a).length ? trocarImagemDaLogo(a, imagem) : a), true);

  /** Muda um bloco. Sem redesenhar, é o texto que a pessoa digita: a rajada no mesmo bloco é um passo só do Ctrl+Z. */
  const mudarBloco = (indice: number, fazer: (b: BlocoDaAbertura) => BlocoDaAbertura, redesenhar = false) =>
    aoMudar((a) => ({ ...a, blocos: a.blocos.map((b, i) => (i === indice ? fazer(b) : b)) }), redesenhar, redesenhar ? undefined : `bloco:${indice}`);

  const linhas = linhasDePaginaNova(blocos, modelo);
  const vaos = aberta ? opcoesEntreOsCartoes(abertura, modelo) : [];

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
        // O TipTap guarda o editor no elemento do campo: o negrito e o itálico da barra valem nele.
        const campo = (alvo.closest(".ProseMirror") as (HTMLElement & { editor?: EditorTipTap }) | null)?.editor ?? null;
        focoNaAbertura.pôr({ nome: cartao?.dataset.etiqueta ?? "Abertura", campo, desfazer: desfazerDaBarra, refazer: refazerDaBarra });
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
    if (o.tipo === "quebra") return mudarBloco(o.antesDe, (x) => comPaginaNova(x, modelo, true), true);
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
    <section ref={secao} className={`ab ${aberta ? "" : "recolhida"}`} aria-label="Abertura do trabalho" tabIndex={-1} onKeyDown={teclasDoHistorico}>
      {/* A linha "Abertura" (R6c): a mesma aberta ou recolhida, com o que ela tem e o "+ Adicionar" à direita. */}
      <div className="ab-divisor">
        <button type="button" className={`ab-recolher ${aberta ? "" : "ab-recolhida"}`} aria-expanded={aberta} title={aberta ? "Recolher a abertura numa linha só" : "Mostrar a abertura"} onClick={() => setAberta(!aberta)}>
          <span className={`ab-seta ${aberta ? "" : "fechada"}`} aria-hidden="true">
            <IconeDaPeca nome="abrir-lista" tamanho={18} />
          </span>
          <span className="ab-divisor-nome">Abertura</span>
          <span className="ab-recolhida-nomes">{resumoDaAbertura(blocos)}</span>
        </button>
        <MenuDeAdicionar
          aberto={menuAberto}
          aoAlternar={(x) => {
            if (x) setAberta(true);
            setMenuAberto(x);
          }}
          opcoes={opcoes}
          nomeDaNorma={nomeDaNorma}
          aoEscolher={adicionar}
          aoIrA={irA}
          problemaDoOutro={(r) => problemaDoOutroIdioma(abertura, r)}
        />
      </div>
      {aberta && blocos.length > 0 && maisDoVao(0)}
      {aberta &&
        blocos.map((b, i) => {
          const chave = chaveDoBloco(blocos, i);
          const linha = linhas[i];
          const ancoras = ehBlocoSolto(b) ? ancorasDoSolto(blocos, i) : null;
          return (
            <div key={`${chave}:${versao}`} className={`ab-lugar ${arrasto?.de === i ? "arrastada" : ""} ${arrasto && arrasto.ancora === i ? "soltar-depois" : ""}`}>
              {linha && <LinhaDePaginaNova podeSair={linha.podeSair} nome={nomeDoBlocoDaAbertura(b)} aoTirar={() => mudarBloco(i, (x) => comPaginaNova(x, modelo, false), true)} />}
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
                logoDoTrabalho={logoDoTrabalho(abertura)}
                aoTrocarLogo={trocarLogo}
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
export function MaisEntre({ nome, itens }: { nome: string; itens: () => ItemDoMenu[] }) {
  const [lista, setLista] = useState<ItemDoMenu[] | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  return (
    <div className={`ab-vao ab-mais ${lista ? "aberto" : ""}`}>
      <span className="ab-mais__linha" aria-hidden="true" />
      <button ref={botao} type="button" className="ab-mais__botao" aria-label={nome} title={nome} aria-haspopup="menu" aria-expanded={!!lista} onClick={() => setLista(lista ? null : itens())}>
        <IconeDaPeca nome="novo" tamanho={15} />
      </button>
      {lista ? <Menu rotulo={nome} itens={lista} ancora={botao} largura={248} aoFechar={() => setLista(null)} /> : null}
    </div>
  );
}

/**
 * A quebra de página entre dois cartões (R4b-2): uma linha tracejada em `quebra`, com "quebra de página" no meio. A fixa
 * (depois de um elemento que ocupa a folha inteira) leva o cadeado; a que se tira leva o ✕ (e o Delete, com o foco nela).
 */
function LinhaDePaginaNova({ podeSair, nome, aoTirar }: { podeSair: boolean; nome: string; aoTirar: () => void }) {
  if (!podeSair) {
    return (
      <div className="ab-pagina-nova fixa" title={`${nome} começa numa página nova: o elemento de cima ocupa a folha inteira.`}>
        <span className="ab-pagina-nova__texto">quebra de página</span>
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
      <span className="ab-pagina-nova__texto">quebra de página</span>
      <BotaoDeIcone nome={`Tirar a quebra de página antes de ${nome}`} icone="fechar" altura={24} onClick={aoTirar} />
    </div>
  );
}

// ---------------------------------------------------------------------------

function MenuDeAdicionar({
  aberto,
  aoAlternar,
  opcoes,
  nomeDaNorma,
  aoEscolher,
  aoIrA,
  problemaDoOutro,
}: {
  aberto: boolean;
  aoAlternar: (aberto: boolean) => void;
  opcoes: ReturnType<typeof opcoesDeAdicionar>;
  nomeDaNorma: string;
  aoEscolher: (tipo: TipoDaAbertura, idioma?: string, rotulos?: RotulosDoResumo, especie?: string) => void;
  /** Um resumo que já está na abertura foi escolhido: o cursor vai até ele. */
  aoIrA: (indice: number) => void;
  /** O que falta para pôr um resumo em "Outro idioma…" (null: pode). */
  problemaDoOutro: (rotulos: RotulosDoResumo) => string | null;
}) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  // O Resumo abre a escolha do idioma, e "Outro idioma…" abre o pedido do título e das palavras-chave.
  const [idiomasAbertos, setIdiomasAbertos] = useState(false);
  // 3n-2a: a Lista de ilustrações abre a escolha da lista (todas juntas ou de uma espécie).
  const [listasAbertas, setListasAbertas] = useState(false);
  const [outroAberto, setOutroAberto] = useState(false);
  const [tituloDoOutro, setTituloDoOutro] = useState("");
  const [palavrasDoOutro, setPalavrasDoOutro] = useState("");
  const [erroDoOutro, setErroDoOutro] = useState<string | null>(null);
  // R2d-2 (M-31): o menu mede o espaço que tem em volta (a área que rola ou a janela) e abre para o lado de mais espaço; se não
  // cabe em nenhum, rola por dentro (só na vertical).
  const [lugar, setLugar] = useState<{ cima: boolean; alturaMaxima: number | null }>({ cima: false, alturaMaxima: null });
  useLayoutEffect(() => {
    const lista = caixa.current?.querySelector<HTMLElement>(".ab-opcoes");
    const botao = caixa.current?.querySelector<HTMLElement>(".ab-adicionar");
    if (!aberto || !lista || !botao) return;
    const alturaMaximaDeAntes = lista.style.maxHeight;
    lista.style.maxHeight = "";
    const natural = lista.getBoundingClientRect().height;
    lista.style.maxHeight = alturaMaximaDeAntes;
    let topo = 0;
    let pe = window.innerHeight;
    for (let a = caixa.current?.parentElement ?? null; a; a = a.parentElement) {
      if (getComputedStyle(a).overflowY === "visible") continue;
      const r = a.getBoundingClientRect();
      topo = Math.max(topo, r.top);
      pe = Math.min(pe, r.bottom);
    }
    const novo = lugarDoMenuAltoDemais(botao.getBoundingClientRect(), natural, { topo, pe });
    setLugar((antes) => (antes.cima === novo.cima && antes.alturaMaxima === novo.alturaMaxima ? antes : novo));
  }, [aberto, idiomasAbertos, listasAbertas, outroAberto, opcoes]);
  useEffect(() => {
    if (aberto) return;
    setIdiomasAbertos(false);
    setListasAbertas(false);
    setOutroAberto(false);
    setErroDoOutro(null);
  }, [aberto]);
  useEffect(() => {
    if (!aberto) return;
    const fora = (ev: MouseEvent) => {
      if (!caixa.current?.contains(ev.target as Node)) aoAlternar(false);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        aoAlternar(false);
        caixa.current?.querySelector<HTMLElement>(".ab-adicionar")?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    // O foco vai para a primeira opção, para o teclado andar pela lista.
    caixa.current?.querySelector<HTMLElement>(".ab-opcao")?.focus();
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, aoAlternar]);

  const andar = (ev: React.KeyboardEvent) => {
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    if ((ev.target as HTMLElement).tagName === "INPUT") return;
    ev.preventDefault();
    const itens = Array.from(caixa.current?.querySelectorAll<HTMLElement>(".ab-opcao") ?? []);
    const atual = itens.indexOf(document.activeElement as HTMLElement);
    const proximo = (atual + (ev.key === "ArrowDown" ? 1 : -1) + itens.length) % itens.length;
    itens[proximo]?.focus();
  };

  const pôrOutro = () => {
    const rotulos: RotulosDoResumo = { rotulo: tituloDoOutro.trim(), ...(palavrasDoOutro.trim() ? { rotuloDasPalavrasChave: palavrasDoOutro.trim() } : {}) };
    const problema = problemaDoOutro(rotulos);
    if (problema) return setErroDoOutro(problema);
    setTituloDoOutro("");
    setPalavrasDoOutro("");
    aoEscolher("resumo", IDIOMA_OUTRO, rotulos);
  };

  return (
    <div className="ab-menu" ref={caixa}>
      <button type="button" className="ab-adicionar" aria-label="Adicionar à abertura" aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => aoAlternar(!aberto)}>
        <IconeDaPeca nome="novo" tamanho={15} /> Adicionar
      </button>
      {aberto && (
        <div
          id={id}
          className={`ab-opcoes${lugar.cima ? " ab-opcoes-cima" : ""}`}
          role="menu"
          aria-label="Adicionar à abertura"
          onKeyDown={andar}
          {...(lugar.alturaMaxima !== null ? { style: { maxHeight: `${lugar.alturaMaxima}px` } } : {})}
        >
          {opcoes.length === 0 ? (
            <p className="dica ab-opcoes-vazio">Tudo o que o modelo {nomeDaNorma} tem já está na abertura.</p>
          ) : (
            opcoes.map((o) => (
              <div key={o.tipo} className="ab-opcao-grupo">
                <button
                  type="button"
                  role="menuitem"
                  className="ab-opcao"
                  aria-haspopup={o.idiomas || o.listas ? "menu" : undefined}
                  aria-expanded={o.idiomas ? idiomasAbertos : o.listas ? listasAbertas : undefined}
                  onClick={() => (o.idiomas ? setIdiomasAbertos((x) => !x) : o.listas ? setListasAbertas((x) => !x) : aoEscolher(o.tipo))}
                >
                  <span>{o.rotulo}</span>
                  {(o.idiomas || o.listas) && (
                    <span className="ab-opcao-seta" aria-hidden="true">
                      {(o.idiomas ? idiomasAbertos : listasAbertas) ? "▾" : "▸"}
                    </span>
                  )}
                  {o.dica && <span className="ab-opcao-dica">{o.dica}</span>}
                  {o.guardado && <span className="ab-etiqueta">texto guardado</span>}
                  {o.naoPedido && <span className="ab-etiqueta ab-etiqueta-nota">{quemPede(nomeDaNorma).replace(/^A /, "a ").replace(/^O /, "o ")} não pede</span>}
                </button>
                {o.listas && listasAbertas && (
                  <div className="ab-subopcoes" role="group" aria-label="Qual lista de ilustrações">
                    {o.listas.map((x) => (
                      <button
                        key={x.especie ?? ""}
                        type="button"
                        role="menuitem"
                        className="ab-opcao ab-subopcao"
                        onClick={() => (x.naAbertura && x.indice !== undefined ? aoIrA(x.indice) : aoEscolher(o.tipo, undefined, undefined, x.especie))}
                      >
                        <span>{x.rotulo}</span>
                        {x.naAbertura && <span className="ab-etiqueta">já na abertura</span>}
                      </button>
                    ))}
                  </div>
                )}
                {o.idiomas && idiomasAbertos && (
                  <div className="ab-subopcoes" role="group" aria-label="Idioma do resumo">
                    {o.idiomas.map((i) =>
                      i.pedeRotulos ? (
                        <div key={i.idioma} className="ab-opcao-grupo">
                          <button type="button" role="menuitem" className="ab-opcao ab-subopcao" aria-expanded={outroAberto} onClick={() => setOutroAberto((x) => !x)}>
                            <span>{i.rotulo}</span>
                          </button>
                          {outroAberto && (
                            <form
                              className="ab-outro-idioma"
                              onSubmit={(ev) => {
                                ev.preventDefault();
                                pôrOutro();
                              }}
                            >
                              <label>
                                <span className="ab-linha-rotulo">Título do resumo</span>
                                <input
                                  autoFocus
                                  autoComplete="off"
                                  value={tituloDoOutro}
                                  placeholder="Por exemplo, Резюме"
                                  onChange={(e) => {
                                    setTituloDoOutro(e.target.value);
                                    setErroDoOutro(null);
                                  }}
                                />
                              </label>
                              <label>
                                <span className="ab-linha-rotulo">Rótulo das palavras-chave</span>
                                <input
                                  autoComplete="off"
                                  value={palavrasDoOutro}
                                  placeholder="Por exemplo, Ключевые слова:"
                                  onChange={(e) => setPalavrasDoOutro(e.target.value)}
                                />
                              </label>
                              {erroDoOutro && (
                                <span className="erro-campo" role="alert">
                                  {erroDoOutro}
                                </span>
                              )}
                              <Botao type="submit" altura={28} variante="principal">
                                Pôr na abertura
                              </Botao>
                            </form>
                          )}
                        </div>
                      ) : (
                        <button
                          key={`${i.idioma}-${i.rotulo}`}
                          type="button"
                          role="menuitem"
                          className="ab-opcao ab-subopcao"
                          onClick={() => (i.naAbertura && i.indice !== undefined ? aoIrA(i.indice) : aoEscolher("resumo", i.idioma, i.rotulos))}
                        >
                          <span>{i.rotulo}</span>
                          {i.naAbertura && <span className="ab-etiqueta">já na abertura</span>}
                          {!i.naAbertura && i.guardado && <span className="ab-etiqueta">texto guardado</span>}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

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
  logoDoTrabalho?: string;
  aoTrocarLogo: (imagem: string) => void;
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
  const nota = notaDaNorma(b, p.modelo, p.nomeDaNorma);
  const base = useId();
  const pdf = usePdfPronto(b, p.imagens, p.aoMudar);

  // M-33: nenhuma frase de explicação no cartão. O que era frase vira etiqueta no alto, com a frase inteira na dica.
  const etiquetas: { texto: string; dica: string }[] = [
    ...(situacao ? [{ texto: "vazio", dica: situacao }] : []),
    ...(b.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(p.modelo) ? [{ texto: "no alto da primeira página", dica: "Fica no alto da primeira página, sem página própria: o que vem depois começa logo abaixo (muda no ⚙)." }] : []),
    ...(nota ? [{ texto: `${quemPede(p.nomeDaNorma).replace(/^A /, "a ").replace(/^O /, "o ")} não pede`, dica: nota }] : []),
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
          <button
            type="button"
            className="ab-alca ab-alca-do-bloco"
            aria-label="Mover a página em branco para outro lugar"
            title="Arraste para mudar de lugar. Com a alça em foco, as setas ↑ e ↓ movem."
            onMouseDown={p.solto.aoArrastar}
            onKeyDown={(ev) => {
              if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
              ev.preventDefault();
              p.solto?.aoMover(ev.key === "ArrowUp" ? "cima" : "baixo");
            }}
          >
            <IconeDaPeca nome="mover" tamanho={18} />
          </button>
        )}
      </span>
      {/* O alto do cartão (R4b-2): o nome em maiúsculas pequenas e, à direita, as etiquetas e o "Usar um PDF…". */}
      <div className="ab-cabeca-do-cartao">
        <span className="ab-nome-da-folha" aria-hidden="true">{nome}</span>
        {etiquetas.map((e) => (
          <span key={e.texto} className="ab-etiqueta-do-cartao" title={e.dica}>
            <Etiqueta>{e.texto}</Etiqueta>
          </span>
        ))}
        {pdfNoAlto && (
          <span className="ab-pdf-no-alto">
            <Botao altura={28} disabled={pdf.lendo || pdf.espera.visivel} title="Um PDF pronto (vale a primeira página) ou uma imagem, que sai na página inteira no lugar das linhas" onClick={() => void pdf.escolher()}>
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
          logoDoTrabalho={p.logoDoTrabalho}
          aoTrocarLogo={p.aoTrocarLogo}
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
    setLendo(true);
    try {
      const nova = await escolherArquivo(TIPOS_DA_FICHA, lerFichaDoArquivo);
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
    <div className="ab-ficha" title={forma ? `${forma}. Para mudar, use o ⚙ › Mais opções…` : undefined}>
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
          title="Página reservada para a ficha da biblioteca, logo depois da folha de rosto: fica em branco até a ficha ser posta. Uma imagem (PNG, JPEG, GIF, WebP ou SVG) ou um PDF, como a biblioteca mandou."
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
          <Botao altura={28} variante="quieto" onClick={tirar} title="A página fica reservada, em branco">
            Tirar a ficha
          </Botao>
        )}
      </div>
      {problema && (
        <p className="erro-campo" role="alert">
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
    setLendo(true);
    try {
      const nova = await escolherArquivo(TIPOS_DA_FICHA, lerFolhaProntaDoArquivo);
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
        <div className="ab-ficha-posta" title={`Sai na página inteira${emBranco ? "." : ", no lugar das linhas."}`}>
          {imagem.formato === "pdf" ? <MiniaturaDoPdf imagem={imagem} /> : <img className="ab-ficha-miniatura" src={enderecoDaImagem(imagem)} alt="" />}
          <p className="ab-ficha-nome">{descricaoDaFicha(imagem)}</p>
        </div>
      ) : (
        faltaNoArquivo && <p className="ab-montado">O PDF que estava aqui não está no arquivo do trabalho. Ponha de novo.</p>
      )}
      {(imagem || faltaNoArquivo) && (
        <div className="ab-ficha-botoes">
          <Botao altura={28} disabled={lendo || espera.visivel} onClick={() => void pdf.escolher()} title="Um PDF (vale a primeira página) ou uma imagem">
            {lendo || espera.visivel ? (
              <>
                {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
                Lendo o arquivo{espera.visivel ? "" : "…"}
              </>
            ) : (
              "Trocar o PDF…"
            )}
          </Botao>
          <Botao altura={28} variante="quieto" onClick={pdf.tirar} title={emBranco ? "A página fica em branco" : "As linhas voltam"}>
            Tirar o PDF
          </Botao>
        </div>
      )}
      {problema && (
        <p className="erro-campo" role="alert">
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
        title="Montada pelo Apud na ordem do texto. A página de cada uma aparece na Prévia e no PDF."
      >
        {linhas.map((l, i) => (
          <li key={i}>
            <span className="ab-prefixo">{l.prefixo}</span> {l.titulo || <span className="dica">(sem título ainda)</span>}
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
  // Os títulos de dentro de um apêndice ou anexo não entram no sumário.
  const entradas = estrutura(blocos).filter((t) => !t.dentroDeParte);
  const formas = titulos?.formasDosBlocos(blocos);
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
          <input defaultValue={b.rotulo ?? ""} autoComplete="off" placeholder="Por exemplo, Резюме" onChange={(ev) => escreverRotulo("rotulo", ev.target.value)} />
        </label>
      )}
      {comTitulo && (
        <label className="ab-linha">
          <span className="ab-linha-rotulo">Título neste idioma</span>
          <input
            defaultValue={b.titulo ?? ""}
            autoComplete="off"
            placeholder="Opcional (revistas pedem)"
            onChange={(ev) => {
              const t = ev.target.value;
              aoMudar((x) => {
                const r = { ...(x as Resumo) };
                if (t.trim()) r.titulo = t;
                else delete r.titulo;
                return r;
              });
            }}
          />
        </label>
      )}
      <CampoDeParagrafos
        id={`${base}-texto`}
        rotulo={`Texto do resumo em ${idioma}`}
        inicial={[b.trechos]}
        unico
        convite="Escreva o resumo, num parágrafo só…"
        aoMudar={(ps) => aoMudar((x) => ({ ...x, trechos: ps[0] ?? [] }) as BlocoDaAbertura)}
      />
      {outro && (
        <label className="ab-linha">
          <span className="ab-linha-rotulo">Rótulo das palavras-chave</span>
          <input
            defaultValue={b.rotuloDasPalavrasChave ?? ""}
            autoComplete="off"
            placeholder="Por exemplo, Ключевые слова:"
            onChange={(ev) => escreverRotulo("rotuloDasPalavrasChave", ev.target.value)}
          />
        </label>
      )}
      <label className="ab-linha">
        <span className="ab-linha-rotulo">{outro ? "Palavras-chave" : rotuloDasPalavras.replace(/:\s*$/, "")}</span>
        <input
          defaultValue={palavrasChaveParaTexto(b.palavrasChave)}
          autoComplete="off"
          placeholder="Separadas por ponto e vírgula"
          onChange={(ev) => {
            const palavrasChave = palavrasChaveDoTexto(ev.target.value);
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
  const caixa = useRef<HTMLDivElement>(null);
  const { bloco: b, aoFecharAjustes } = p;
  useEffect(() => {
    const fora = (ev: MouseEvent) => {
      const alvo = ev.target as Element | null;
      if (!caixa.current?.contains(alvo) && !alvo?.closest?.(".ab-engrenagem")) aoFecharAjustes();
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      aoFecharAjustes();
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    caixa.current?.scrollIntoView?.({ block: "nearest" });
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aoFecharAjustes]);

  const modelo = p.modelo.identificacao.nome;
  const origem = ehFolhaMontada(b)
    ? b.tipo === "sumario"
      ? `Montado com os títulos do texto, na forma do modelo ${modelo}.`
      : b.tipo === "listaDeIlustracoes" || b.tipo === "listaDeTabelas"
        ? `Montada com as ilustrações do texto, na forma do modelo ${modelo}.`
      : `Montada com os dados do trabalho, na forma do modelo ${modelo}.`
    : `O texto é seu; a forma vem do modelo ${modelo}.`;
  const guarda = temTextoNaAbertura(b);

  return (
    <div ref={caixa} className="janelinha ab-janelinha" role="dialog" aria-label={`Ajustes: ${p.nome}`}>
      <div className="janelinha-topo">
        <strong>{p.nome}</strong>
        <button type="button" className="mini" aria-label="Fechar" onClick={aoFecharAjustes}>
          ×
        </button>
      </div>
      <p className="janelinha-origem">{origem}</p>
      {b.tipo === "resumo" && (
        <label className="ab-linha ab-idioma">
          <span className="janelinha-rotulo">Idioma</span>
          <select
            className="seletor"
            value={b.idioma}
            onChange={(ev) => {
              const idioma = ev.target.value;
              if (idioma === b.idioma) return;
              p.aoMudar((x) => comIdiomaDoResumo(x as Resumo, idioma), true);
              aoFecharAjustes();
            }}
          >
            {(IDIOMAS_DO_RESUMO.some((i) => i.codigo === b.idioma) ? IDIOMAS_DO_RESUMO : [{ codigo: b.idioma, nome: b.idioma === IDIOMA_OUTRO ? `Outro idioma (${b.rotulo?.trim() || "sem título"})` : b.idioma }, ...IDIOMAS_DO_RESUMO]).map((i) => (
              <option key={i.codigo} value={i.codigo}>
                {i.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      {b.tipo === "paginaDeTitulo" && p.aoMudarTodos && <PaginaPropriaNoAjuste modelo={p.modelo} aoMudarTodos={p.aoMudarTodos} />}
      {b.tipo === "sumario" && p.aoMudarTodos && <SumarioNoAjuste modelo={p.modelo} aoMudarTodos={p.aoMudarTodos} />}
      {temEscolhaDePaginaNova(b) && (
        <PaginaNovaNoAjuste bloco={b} modelo={p.modelo} aoMudar={(quer) => p.aoMudar((x) => comPaginaNova(x, p.modelo, quer), true)} />
      )}
      {/* O "PDF pronto" da página em branco mora aqui (o da capa e o da folha de rosto, no alto do cartão, R6c); com um
          PDF já em uso, o cartão tem o "Trocar" e o "Tirar". */}
      {p.pdf.aceita && p.pdf.emBranco && !p.pdf.imagem && !p.pdf.faltaNoArquivo && (
        <button
          type="button"
          className="btn ab-pdf-pronto"
          disabled={p.pdf.lendo || p.pdf.espera.visivel}
          title="Um PDF (vale a primeira página) ou uma imagem"
          onClick={async () => {
            if (await p.pdf.escolher()) aoFecharAjustes();
          }}
        >
          {p.pdf.lendo || p.pdf.espera.visivel ? (
            <>
              {p.pdf.espera.visivel && <AbelhaDaEspera pronto={p.pdf.espera.pronto} aoTerminar={p.pdf.espera.terminou} />}
              Lendo o arquivo{p.pdf.espera.visivel ? "" : "…"}
            </>
          ) : p.pdf.emBranco ? (
            "Pôr um PDF pronto…"
          ) : (
            "Usar um PDF pronto no lugar…"
          )}
        </button>
      )}
      {ehFolhaMontada(b) && folhaArrumada(b) && (
        <>
          <button type="button" className="btn ab-voltar-ao-modelo" onClick={p.aoVoltarAoModelo}>
            Voltar às peças do modelo
          </button>
          <p className="dica">Você arrumou as peças desta folha. Voltar tira a arrumação (inclusive os textos a mais e a logo); o Ctrl+Z, com o foco na folha, traz de volta.</p>
        </>
      )}
      {p.solto && (
        <div className="janelinha-mover">
          <button type="button" className="btn" disabled={!p.solto.podeCima} onClick={() => p.solto?.aoMover("cima")}>
            Mover para cima
          </button>
          <button type="button" className="btn" disabled={!p.solto.podeBaixo} onClick={() => p.solto?.aoMover("baixo")}>
            Mover para baixo
          </button>
        </div>
      )}
      <div className="janelinha-mover">
        <button type="button" className="btn" onClick={p.aoTirar}>
          Tirar da abertura
        </button>
        <button
          type="button"
          className="btn"
          disabled={!p.aoAbrirPainel}
          title="Abre o painel completo, com todas as opções deste bloco."
          onClick={() => {
            p.aoAbrirPainel?.(null, b.excecoes && Object.keys(b.excecoes).length ? "este" : "todos");
            aoFecharAjustes();
          }}
        >
          Mais opções…
        </button>
      </div>
      <p className="dica">{guarda ? "O texto fica guardado no trabalho e volta com “Adicionar à abertura”." : "Volta quando quiser, por “Adicionar à abertura”."}</p>
    </div>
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
      <button
        type="button"
        role="switch"
        className={`janelinha-chave ${ligada ? "on" : ""}`}
        aria-checked={ligada}
        onClick={() => {
          const r = aoMudarTodos("abertura.paginaDeTitulo", [["ocupa uma página própria", ligada ? "não" : "sim"]]);
          setErro(r.ok ? null : r.erro);
        }}
      >
        <span>Ocupa uma página própria</span>
        <span className="janelinha-tg" aria-hidden="true" />
      </button>
      <p className="dica">{explicacaoDaLinha(modelo, "abertura.paginaDeTitulo", "ocupa uma página própria", ligada ? "sim" : "não")} Vale para o trabalho todo.</p>
      {erro && (
        <p className="janelinha-erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}

/**
 * "Entradas" e "Recuo de cada nível" no ⚙ do Sumário (3n-4c). Valem para todos os sumários (as regras não têm "só este"),
 * e a escolha vai para o trabalho; os destaques de cada nível ficam no painel completo.
 */
export function SumarioNoAjuste({ modelo, aoMudarTodos }: { modelo: ModeloResolvido; aoMudarTodos: MudarTodos }) {
  const [erro, setErro] = useState<string | null>(null);
  return (
    <>
      <LinhasDaJanelinha
        linhas={linhasDoSumario(modelo)}
        aplicarA="todos"
        marca=""
        aoEscolher={(escrita, todosEm) => {
          const r = aoMudarTodos(todosEm ?? "abertura.sumario", escrita);
          setErro(r.ok ? null : r.erro);
        }}
      />
      <p className="dica">Vale para o sumário do trabalho todo. Os destaques de cada nível ficam em “Mais opções…”.</p>
      {erro && (
        <p className="janelinha-erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}

/** "Começar em página nova" no ⚙ (agradecimentos, resumos e sumário): só neste bloco. */
function PaginaNovaNoAjuste({ bloco, modelo, aoMudar }: { bloco: BlocoDaAbertura; modelo: ModeloResolvido; aoMudar: (quer: boolean) => void }) {
  const ligada = comecaEmPaginaNovaNaAbertura(modelo, bloco.tipo, bloco.excecoes);
  const soEste = !!bloco.excecoes?.["página nova"];
  return (
    <>
      <button type="button" className={`janelinha-chave ${ligada ? "on" : ""}`} aria-pressed={ligada} onClick={() => aoMudar(!ligada)}>
        <span>Começar em página nova</span>
        <span className="janelinha-tg" aria-hidden="true" />
      </button>
      {soEste && <p className="dica janelinha-so-este">Só neste bloco. O modelo põe cada elemento numa página nova.</p>}
    </>
  );
}
