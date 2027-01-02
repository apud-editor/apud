// A capa, a folha de rosto e a página de título da APA na tela (etapas 3c-2 e
// 3h-2): as peças em três faixas (Topo, Meio, Pé), cada uma com a alça ⋮⋮ e o ⚙,
// como os blocos do texto (decisão 16). A conta de tudo está em pecas.ts e
// abertura.ts (testadas); aqui só se desenha e se acompanha o mouse.
//
// - Arrastar pela alça: apertar, mover, soltar; a linha de mel mostra onde a
//   peça cai (também numa faixa vazia); Esc cancela. Com a alça em foco, as
//   setas ↑ ↓ movem a peça (passando de uma faixa para a outra).
// - O ⚙ da peça: "Todos os iguais" (as escolhas do trabalho, nas duas folhas)
//   ou "Só esta" (a exceção da peça); mudar de lugar, escrever diferente só
//   aqui, voltar ao do modelo e apagar.
// - R6c: o "+" entre as linhas (e no começo de cada faixa) põe ali um dado do
//   trabalho que a folha ainda não tem, um texto só desta folha ou a logo. As
//   faixas não levam nome à vista: a pessoa escreve as linhas na ordem e o
//   modelo põe cada uma no lugar da norma (o nome fica para o leitor de tela).
// - Ctrl+Z e Ctrl+Y, com o foco na folha (fora de um campo), desfazem e refazem
//   a arrumação (só as faixas; o texto dos outros blocos não volta).
//
// Na página de título, o alto do bloco leva a linha "Cabeçalho: título curto",
// fina e editável ali mesmo (o título curto é um dado do trabalho).

import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent as MouseDoReact } from "react";
import { flushSync } from "react-dom";
import { paradasDoTab } from "../pecas/foco";
import type { ItemDoMenu } from "../pecas/Menu";
import { MaisEntre } from "./AberturaEmBlocos";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { FAIXAS, type Abertura, type DadosDoTrabalho, type FaixasDaFolha, type FolhaMontada, type Imagem, type NomeDaFaixa, type PecaDaFolha, type TrechoDoTitulo } from "../documento/modelo";
import { trechosDoTitulo } from "../documento/titulo-com-forma";
import CampoDoTitulo from "../editor/CampoDoTitulo";
import { TituloDesenhado } from "../editor/TituloDesenhado";
import { elementoDaPeca, linhasDoDado } from "../forma/pecas";
import { ladoDaLogo } from "../forma/linha-de-logos";
import type { MudarTodos } from "../editor/Ajustes";
import { JanelinhaDeAjustes } from "../editor/JanelinhaDeAjustes";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { useEdicaoDoModelo } from "../editor/edicao-do-modelo";
import { ELEMENTO_DA_FOLHA } from "../forma/pecas";
import { enderecoDaImagem, escolherArquivo, ImagemRecusada, lerImagemDoArquivo, TIPOS_ACEITOS, type ImagensNoEditor } from "../editor/imagens";
import type { AplicarA, Escrita } from "../editor/janelinha";
import type { ModeloResolvido } from "../modelos/tipos";
import MembrosDaBanca from "./MembrosDaBanca";
import { formaDasAfiliacoes } from "./afiliacoes";
import ListaDeAfiliacoes, { type FormaNaTela } from "./ListaDeAfiliacoes";
import { deslizar, esconderAteOPouso, levantarCopia, medirAntes, type Copia } from "../editor/copia-do-arrasto";
import { medidorDaRolagem, velocidadeDaRolagem } from "../editor/rolagem-ao-arrastar";
import { comTituloCurto, faixasDaFolha, funcaoPadraoDoOrientador, linhaDoCabecalho, mudarPartesDaPeca, mudarPeca, mudarTituloDaPeca, tituloCurtoLimpo, type FolhaComPecas, type Peca } from "./abertura";
import {
  alturaDaLinhaNaFolha,
  apagarPeca,
  camposQueFaltam,
  copiaDasFaixas,
  escritaDasFaixasNoModelo,
  ehFolhaEmFaixas,
  escreverNaPeca,
  escreverSoEstaPeca,
  excecoesDaPeca,
  lacunaAoMoverPeca,
  lacunaDaSolturaNaFolha,
  lacunaNaFaixa,
  linhasDaPeca,
  linhasDoEngrenagemDaPeca,
  lugarDepoisDeMover,
  moverPeca,
  nomeDaPeca,
  nomeDoCampo,
  pecaFicaNoMesmoLugar,
  pecaSemExcecoes,
  porPeca,
  porLogo,
  trocarPeca,
  voltarAoDado,
  type FaixaMedida,
  type LacunaDaPeca,
  type LugarDaPeca,
} from "./pecas";
import { zoomDe } from "../pecas/zoom";
import { entrarNaParada, paradasDosCampos, paradaVizinha, pedirParaAvancar } from "./campos-em-ordem";
import { letraDoClique } from "./lugar-do-clique";

/** Muda as faixas da folha: recebe uma cópia das que valem e devolve as novas (null: nada muda). `depois`: a peça que fica em foco. */
export type Arrumar = (fazer: (faixas: FaixasDaFolha) => FaixasDaFolha | null, depois?: Foco) => void;

/** Guarda o campo aberto (`origem` é a caixa dele) e abre o vizinho. `false`: não há vizinho, e nada foi feito. */
type Passar = (origem: HTMLElement, sentido: 1 | -1, guardar: () => boolean) => boolean;

/** O que pegar o foco depois de uma mudança. */
export interface Foco {
  lugar: LugarDaPeca;
  alvo: "alca" | "peca" | "editar";
}

interface Props {
  /** 3n-1b: a Abertura, para a peça "título em outro idioma" mostrar os títulos dos resumos. */
  abertura?: Abertura;
  tipo: FolhaComPecas;
  bloco: FolhaMontada;
  dados: DadosDoTrabalho;
  /** O modelo do trabalho, com as escolhas dele (o mesmo do PDF). */
  modelo: ModeloResolvido;
  nomeDoModelo: string;
  semIdentificacao: boolean;
  aoMudarDados: (d: DadosDoTrabalho) => void;
  aoArrumar: Arrumar;
  aoMudarTodos?: MudarTodos;
  /** "Mais opções…" no ⚙ de uma peça: abre o painel completo nela. */
  aoAbrirPainel?: (lugar: LugarDaPeca, modo: AplicarA) => void;
  /** O ⚙ da linha do cabeçalho (página de título): abre o painel completo em Página › Cabeçalho. */
  aoAbrirCabecalho?: () => void;
  aoDesfazer: () => void;
  aoRefazer: () => void;
  /** As imagens do trabalho (as mesmas das figuras): a logo é guardada ali. */
  imagens: ImagensNoEditor;
  /** As imagens das logos do trabalho: "+ Logo" usa, sem perguntar de novo, a que esta folha ainda não tem. */
  logosDoTrabalho?: readonly string[];
}

/**
 * Abre a janela de escolher arquivo e lê a imagem como a figura lê (o mesmo
 * jeito de reduzir foto grande e de guardar). Null se a pessoa desistiu.
 */
const escolherImagem = (aoEscolher: () => void) => escolherArquivo(TIPOS_ACEITOS, lerImagemDoArquivo, aoEscolher);

const chaveDoLugar = (l: LugarDaPeca) => `${l.faixa}-${l.indice}`;
const mesmoLugar = (a: LugarDaPeca | null | undefined, b: LugarDaPeca | null | undefined) => !!a && !!b && a.faixa === b.faixa && a.indice === b.indice;
/** "em" + a faixa: no Topo, no Meio, no Pé. */
const EM_UMA: Record<NomeDaFaixa, string> = { topo: "no Topo", meio: "no Meio", pe: "no Pé" };
const NOME_DA_FAIXA: Record<NomeDaFaixa, string> = { topo: "Topo", meio: "Meio", pe: "Pé" };

interface Arrasto {
  de: LugarDaPeca;
  linha: { top: number; left: number; largura: number } | null;
}

export default function FolhaEmFaixas(p: Props) {
  const { tipo, bloco, dados, modelo } = p;
  const faixas = faixasDaFolha(tipo, dados, modelo, p.semIdentificacao, bloco.faixas, p.abertura);
  const arrumavel = ehFolhaEmFaixas(tipo);
  const edicao = useEdicaoDoModelo();
  // No Editor de modelo (4b-6c), arrumar a capa, a folha de rosto ou a de aprovação muda as peças do modelo.
  // A página de título monta as peças por outras regras (os campos de cada modo): lá, só a forma de cada peça.
  const noModelo = !!edicao && tipo !== "paginaDeTitulo";
  const funcaoDoOrientador = tipo === "folhaDeAprovacao" ? funcaoPadraoDoOrientador(modelo) : "";
  const funcaoDoCoorientador = tipo === "folhaDeAprovacao" ? funcaoPadraoDoOrientador(modelo, "coorientador") : "";
  const formaDaAfiliacao = formaDasAfiliacoes(modelo, tipo);
  // A linha do cabeçalho só existe na página de título (o título curto é da APA).
  const cabecalho = tipo === "paginaDeTitulo" ? linhaDoCabecalho(modelo, dados) : null;
  const folha = useRef<HTMLDivElement>(null);
  const [ajustesDe, setAjustesDe] = useState<LugarDaPeca | null>(null);
  const [editarSoAqui, setEditarSoAqui] = useState<LugarDaPeca | null>(null);
  const [arrasto, setArrasto] = useState<Arrasto | null>(null);
  const focar = useRef<Foco | null>(null);
  const [problemaDaLogo, setProblemaDaLogo] = useState<string | null>(null);
  const [lendoLogo, setLendoLogo] = useState(false);

  // As faixas como estão no documento (para o ⚙ e o "+ Peça").
  const noDocumento = arrumavel ? copiaDasFaixas(modelo, tipo, bloco.faixas, dados) : null;
  const pecaEm = (l: LugarDaPeca): PecaDaFolha | undefined => noDocumento?.[l.faixa][l.indice];

  const arrumar: Arrumar = (fazer, depois) => {
    if (noModelo) {
      const folhaDoModelo = tipo as Parameters<typeof escritaDasFaixasNoModelo>[2];
      const nova = fazer(copiaDasFaixas(modelo, folhaDoModelo, undefined, dados));
      if (!nova) return;
      const r = escritaDasFaixasNoModelo(nova, modelo, folhaDoModelo);
      const feito = r.ok ? p.aoMudarTodos?.(ELEMENTO_DA_FOLHA[folhaDoModelo], r.escrita) : r;
      if (feito && !feito.ok) return setProblemaDaLogo(feito.erro);
      setProblemaDaLogo(null);
      if (depois) focar.current = depois;
      return;
    }
    if (depois) focar.current = depois;
    p.aoArrumar(fazer, depois);
  };

  // Depois de mover, pôr ou desfazer, o foco vai para a peça certa (a alça, para as setas continuarem).
  useLayoutEffect(() => {
    const f = focar.current;
    if (!f) return;
    focar.current = null;
    const lugar = folha.current?.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(f.lugar)}"]`);
    if (!lugar) return;
    if (f.alvo === "alca") lugar.querySelector<HTMLElement>("[data-alca]")?.focus();
    else if (f.alvo === "peca") lugar.querySelector<HTMLElement>(".ab-peca")?.focus();
    lugar.scrollIntoView?.({ block: "nearest" });
  });

  const moverPara = (de: LugarDaPeca, para: LacunaDaPeca | null, alvo: Foco["alvo"] = "alca") => {
    if (!para || pecaFicaNoMesmoLugar(de, para)) return;
    const depois = lugarDepoisDeMover(de, para);
    if (mesmoLugar(ajustesDe, de)) setAjustesDe(depois);
    arrumar((f) => moverPeca(f, de, para), { lugar: depois, alvo });
  };

  // ---- a logo: escolher a imagem (ou usar a da outra folha) e trocar
  const lerLogo = async (): Promise<string | null> => {
    setProblemaDaLogo(null);
    try {
      const imagem = await escolherImagem(() => setLendoLogo(true));
      if (!imagem) return null;
      p.imagens.adicionar(imagem);
      return imagem.id;
    } catch (e) {
      setProblemaDaLogo(e instanceof ImagemRecusada ? e.message : "Não consegui usar essa imagem. Tente outro arquivo.");
      return null;
    } finally {
      setLendoLogo(false);
    }
  };
  /** No Editor de modelo: a imagem escolhida vira a logo do modelo (ou a segunda logo, R27o-4). */
  const lerLogoDoModelo = async (qual: "logo" | "segundaLogo"): Promise<string | null> => {
    setProblemaDaLogo(null);
    try {
      const imagem = await escolherImagem(() => setLendoLogo(true));
      if (!imagem) return null;
      edicao?.aoTrocarLogo?.(imagem, qual);
      return imagem.id;
    } catch (e) {
      setProblemaDaLogo(e instanceof ImagemRecusada ? e.message : "Não consegui usar essa imagem. Tente outro arquivo.");
      return null;
    } finally {
      setLendoLogo(false);
    }
  };
  const logosDaFolha = noDocumento ? FAIXAS.flatMap((f) => noDocumento[f].flatMap((x) => (x.tipo === "logo" ? [x] : []))) : [];
  /** A logo que o "+ Logo" põe sem perguntar: uma das outras folhas (ou do modelo, no Editor) que ainda não está nesta. */
  const qualFalta = logosDaFolha.some((x) => !x.aoLado) ? "segundaLogo" : "logo";
  const logoPronta = noModelo ? modelo.dadosDaInstituicao?.[qualFalta]?.id : p.logosDoTrabalho?.find((i) => !logosDaFolha.some((x) => x.imagem === i));
  const porALogo = async (faixa: NomeDaFaixa, indice: number) => {
    const imagem = logoPronta ?? (await (noModelo ? lerLogoDoModelo(qualFalta) : lerLogo()));
    if (!imagem || !noDocumento) return;
    arrumar((fx) => porLogo(fx, faixa, indice, imagem).faixas, { lugar: porLogo(noDocumento, faixa, indice, imagem).lugar, alvo: "peca" });
  };
  // O texto novo, só desta folha: o campo abre no lugar do "+" que foi clicado.
  const [novoTexto, setNovoTexto] = useState<LugarDaPeca | null>(null);
  const esperaDaLogo = useEspera(lendoLogo);
  /** O "+" de um lugar da faixa: as escolhas do Menu (os dados que faltam, um texto, a logo). */
  const maisNaFaixa = (faixa: NomeDaFaixa, indice: number, depoisDe: string | null, soTeclado = false) => {
    if (!arrumavel || !noDocumento || (edicao && !noModelo)) return null;
    const faltam = camposQueFaltam(noDocumento, tipo);
    // R27o-4: cabem várias numa folha; no modelo, as duas que ele guarda.
    const comLogo = !noModelo || logosDaFolha.length < 2;
    const primeira = !logosDaFolha.length;
    const itens = (): ItemDoMenu[] => [
      ...(faltam.length ? [{ tipo: "grupo", id: "g-dados", rotulo: "Dados do trabalho" } as ItemDoMenu] : []),
      ...faltam.map<ItemDoMenu>((c) => ({
        tipo: "item",
        id: `dado-${c}`,
        rotulo: nomeDoCampo(c, tipo),
        aoEscolher: () => {
          const peca: PecaDaFolha = { tipo: "dado", campo: c };
          // Um dado ainda vazio no trabalho já abre o campo, para preencher.
          const vazio = !linhasDoDado(c, dados, modelo, tipo).length;
          arrumar((fx) => porPeca(fx, faixa, peca, indice).faixas, { lugar: { faixa, indice }, alvo: vazio ? "editar" : "peca" });
        },
      })),
      ...(faltam.length && (!edicao || comLogo) ? [{ tipo: "separador", id: "sep" } as ItemDoMenu] : []),
      ...(!edicao ? [{ tipo: "item", id: "texto", rotulo: "Texto só nesta folha", dica: "O programa de pós-graduação, o volume…", aoEscolher: () => setNovoTexto({ faixa, indice }) } as ItemDoMenu] : []),
      ...(comLogo
        ? [
            {
              tipo: "item",
              id: "logo",
              rotulo: "Logo",
              dica: !primeira
                ? "Ao lado da que já está na folha, na mesma linha"
                : logoPronta
                  ? "A mesma imagem das outras folhas"
                  : "Escolha a imagem no computador (PNG, JPEG, GIF, WebP ou SVG)",
              desativado: lendoLogo || esperaDaLogo.visivel,
              aoEscolher: () => void porALogo(faixa, indice),
            } as ItemDoMenu,
          ]
        : []),
    ];
    const onde = depoisDe ? `depois de ${depoisDe}` : `${EM_UMA[faixa]}, no começo`;
    return <MaisEntre key={`mais-${faixa}-${indice}`} nome={`Pôr uma linha ${onde}`} itens={itens} soTeclado={soTeclado} />;
  };
  const campoDoTextoNovo = (faixa: NomeDaFaixa, indice: number) =>
    novoTexto && novoTexto.faixa === faixa && novoTexto.indice === indice ? (
      <PecaNaTela
        aoPassar={passar}
        peca={{ tipo: "texto", rotulo: "Texto a mais", valor: "", editavel: "", linhas: true, dica: "Só nesta folha (o programa de pós-graduação, o volume…)." }}
        dados={{} as DadosDoTrabalho}
        aoMudarDados={() => undefined}
        abrirAgora
        aoEscrever={(t) => {
          setNovoTexto(null);
          const nova = escreverNaPeca({ tipo: "texto", texto: "" }, t);
          if (nova) arrumar((fx) => porPeca(fx, faixa, nova, indice).faixas, { lugar: { faixa, indice }, alvo: "peca" });
        }}
        aoFimDoSoAqui={() => setNovoTexto(null)}
      />
    ) : null;
  /** "Trocar a imagem": só a desta peça (R27o-4); a largura e o resto dela ficam. */
  const trocarLogo = async (lugar: LugarDaPeca, peca: PecaDaFolha) => {
    if (peca.tipo !== "logo") return;
    if (edicao) return void (await lerLogoDoModelo(peca.aoLado ? "segundaLogo" : "logo"));
    const imagem = await lerLogo();
    if (imagem) arrumar((fx) => trocarPeca(fx, lugar, { ...peca, imagem }), { lugar, alvo: "peca" });
  };

  // ---- R14b: a folha se preenche pelo teclado. Tab e Enter guardam o campo aberto e abrem o de baixo; Shift+Tab, o de cima.
  /** `false`: não há vizinho nessa direção, e a tecla segue o caminho dela. */
  const passar: Passar = (origem, sentido, guardar) => {
    // Os lugares de escrever, de cima para baixo (a logo não se escreve: ela fica fora).
    const lugares = () => Array.from(folha.current?.querySelectorAll<HTMLElement>(".ab-faixa .ab-peca:not(.logo)") ?? []);
    const antes = lugares();
    const de = antes.indexOf(origem);
    if (de < 0) return false;
    // R27o-6: da ponta da folha, o cursor passa à folha vizinha (ou, da última, ao texto).
    if (de + sentido < 0 || de + sentido >= antes.length) return pedirParaAvancar(origem, sentido, guardar);
    let guardou = false;
    flushSync(() => {
      guardou = guardar();
    });
    // Um valor recusado fica aberto, com o erro.
    if (!guardou) return true;
    const depois = lugares();
    // O de agora pode ter saído (um texto apagado): o de baixo subiu para o lugar dele.
    const alvo = depois[sentido < 0 ? de - 1 : depois.length < antes.length ? de : de + 1];
    if (!alvo) return true;
    entrarNaParada(alvo, sentido);
    return true;
  };

  // ---- arrastar pela alça
  const medir = (): FaixaMedida[] => {
    const el = folha.current;
    if (!el) return [];
    return Array.from(el.querySelectorAll<HTMLElement>("[data-faixa]")).map((fx) => {
      const r = (fx.querySelector(".ab-pecas") ?? fx).getBoundingClientRect();
      return {
        faixa: fx.dataset.faixa as NomeDaFaixa,
        topo: r.top,
        base: r.bottom,
        pecas: Array.from(fx.querySelectorAll<HTMLElement>(".ab-peca-lugar")).map((x) => {
          const rp = x.getBoundingClientRect();
          return { topo: rp.top, base: rp.bottom };
        }),
      };
    });
  };
  const encerrar = useRef<(() => void) | null>(null);
  useEffect(() => () => encerrar.current?.(), []);

  const iniciarArrasto = (de: LugarDaPeca, ev: MouseDoReact) => {
    const el = folha.current;
    if (ev.button !== 0 || !el) return;
    ev.preventDefault();
    encerrar.current?.();
    setAjustesDe(null);
    const inicio = { x: ev.clientX, y: ev.clientY };
    let comecou = false;
    let lacuna: LacunaDaPeca | null = null;
    let y = ev.clientY;
    let quadro = 0;
    let copia: Copia | null = null;
    const rolavel = el.closest<HTMLElement>(".folha");

    const atualizar = () => {
      const medidas = medir();
      lacuna = lacunaDaSolturaNaFolha(medidas, y);
      const altura = lacuna && alturaDaLinhaNaFolha(medidas, lacuna);
      if (!lacuna || altura === null || pecaFicaNoMesmoLugar(de, lacuna)) return setArrasto({ de, linha: null });
      const rf = el.getBoundingClientRect();
      const pecas = el.querySelector<HTMLElement>(`[data-faixa="${lacuna.faixa}"] .ab-pecas`)?.getBoundingClientRect();
      // A linha começa onde começa o texto das peças (depois da alça e do ⚙).
      const margem = 46;
      const zoom = zoomDe(el);
      setArrasto({ de, linha: { top: (altura - rf.top) / zoom, left: pecas ? (pecas.left - rf.left) / zoom + margem : 0, largura: pecas ? pecas.width / zoom - margem : rf.width / zoom } });
    };
    const medidor = medidorDaRolagem();
    const rolar = (agora: number) => {
      if (rolavel) {
        const r = rolavel.getBoundingClientRect();
        const passo = medidor.passo(velocidadeDaRolagem(y, r.top, r.bottom), agora);
        if (passo) {
          const antes = rolavel.scrollTop;
          rolavel.scrollTop += passo;
          if (rolavel.scrollTop !== antes) atualizar();
        }
      }
      quadro = requestAnimationFrame(rolar);
    };
    const aoMover = (e: MouseEvent) => {
      y = e.clientY;
      if (!comecou) {
        if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < 4) return;
        comecou = true;
        const origem = el.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(de)}"]`);
        if (origem) copia = levantarCopia(el, [origem]);
        document.body.classList.add("arrastando-bloco");
        quadro = requestAnimationFrame(rolar);
      }
      copia?.mover(e.clientX - inicio.x, e.clientY - inicio.y);
      atualizar();
    };
    /** As peças da folha, achadas depois pelo que está escrito nelas (o índice muda com a mudança). */
    const pecasDesenhadas = () => Array.from(el.querySelectorAll<HTMLElement>(".ab-peca-lugar")).map((x) => [x.textContent ?? "", x] as const);
    const terminar = (aplicar: boolean) => {
      document.removeEventListener("mousemove", aoMover);
      document.removeEventListener("mouseup", aoSoltar);
      document.removeEventListener("keydown", aoApertar, true);
      cancelAnimationFrame(quadro);
      document.body.classList.remove("arrastando-bloco");
      encerrar.current = null;
      const muda = aplicar && comecou && !!lacuna && !pecaFicaNoMesmoLugar(de, lacuna);
      if (!muda) setArrasto(null);
      if (!comecou) {
        // Um clique na alça, sem arrastar: o foco fica na alça (as setas movem).
        el.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(de)}"] .ab-alca`)?.focus();
        return;
      }
      const origem = () => el.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(de)}"]`);
      if (!muda || !lacuna) {
        const o = origem();
        if (o) esconderAteOPouso(o);
        copia?.voltar();
        return;
      }
      const antes = medirAntes(pecasDesenhadas());
      const texto = origem()?.textContent ?? "";
      const para = lacuna;
      // A folha é redesenhada na hora, para medir os lugares novos.
      flushSync(() => {
        setArrasto(null);
        moverPara(de, para);
      });
      const depois = pecasDesenhadas();
      const lugar = lugarDepoisDeMover(de, para);
      const pousada = el.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(lugar)}"]`) ?? depois.find(([t]) => t === texto)?.[1];
      deslizar(antes, depois, new Set(pousada ? [pousada] : []));
      if (!pousada) return copia?.remover();
      esconderAteOPouso(pousada);
      copia?.pousar(pousada.getBoundingClientRect());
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
    encerrar.current = () => terminar(false);
  };

  // ---- Ctrl+Z e Ctrl+Y na folha (fora dos campos, que têm o desfazer deles)
  const teclas = (ev: React.KeyboardEvent) => {
    if (!arrumavel || !(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const alvo = ev.target as HTMLElement;
    if (alvo.closest("input, textarea, [contenteditable='true']")) return;
    const k = ev.key.toLowerCase();
    const fazer = k === "z" && !ev.shiftKey ? p.aoDesfazer : k === "y" || (k === "z" && ev.shiftKey) ? p.aoRefazer : null;
    if (!fazer) return;
    ev.preventDefault();
    setAjustesDe(null);
    fazer();
    // A peça em foco pode ter saído do lugar: o foco fica na folha, para o próximo Ctrl+Z.
    requestAnimationFrame(() => {
      if (folha.current && !folha.current.contains(document.activeElement)) folha.current.focus();
    });
  };

  return (
    <div ref={folha} className={`ab-folha ${arrumavel ? "arrumavel" : ""} ${arrasto ? "com-arrasto" : ""}`} onKeyDown={teclas} tabIndex={arrumavel ? -1 : undefined}>
      {cabecalho && <LinhaDoCabecalho modelo={modelo} dados={dados} aoMudarDados={p.aoMudarDados} aoAbrirCabecalho={p.aoAbrirCabecalho} />}
      {faixas.map((f, k) => (
        <div key={f.nome} className={`ab-faixa ${f.pecas.length ? "" : "vazia"}`} data-faixa={f.chave} role="group" aria-label={f.nome}>
          <span className="ab-faixa-nome">{f.nome}</span>
          <div className="ab-pecas">
            {f.chave && maisNaFaixa(f.chave, 0, null, k > 0 && faixas[k - 1].pecas.length > 0 && f.pecas.length > 0)}
            {f.chave && campoDoTextoNovo(f.chave, 0)}
            {f.pecas.map((peca, i) => {
              const lugar = peca.lugar;
              if (!lugar || !arrumavel) return <PecaNaTela key={peca.campo ?? i} aoPassar={passar} peca={peca} dados={dados} aoMudarDados={p.aoMudarDados} funcaoDoOrientador={funcaoDoOrientador} funcaoDoCoorientador={funcaoDoCoorientador} formaDasAfiliacoes={formaDaAfiliacao} />;
              const original = pecaEm(lugar)!;
              return (
                <div
                  key={chaveDoLugar(lugar)}
                  className={`ab-peca-lugar ${mesmoLugar(ajustesDe, lugar) ? "com-ajustes" : ""} ${mesmoLugar(arrasto?.de, lugar) ? "arrastada" : ""}`}
                  data-lugar={chaveDoLugar(lugar)}
                >
                  <span className="ab-peca-margem">
                    {/* No Editor de modelo (4b-6a), as peças não mudam de lugar no exemplo: a ordem é do modelo (Montagem). */}
                    {(!edicao || noModelo) && (
                      <BotaoDeIcone
                        nome={`Arrastar a peça ${peca.rotulo} para outro lugar`}
                        icone="mover"
                        altura={28}
                        data-alca=""
                        onMouseDown={(ev) => iniciarArrasto(lugar, ev)}
                        onKeyDown={(ev) => {
                          if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
                          ev.preventDefault();
                          moverPara(lugar, noDocumento && lacunaAoMoverPeca(noDocumento, lugar, ev.key === "ArrowUp" ? "cima" : "baixo"));
                        }}
                      />
                    )}
                    <BotaoDeIcone
                      nome={`Ajustes da peça ${peca.rotulo}`}
                      icone="configurar"
                      altura={28}
                      data-engrenagem-da-peca=""
                      ligado={mesmoLugar(ajustesDe, lugar)}
                      aria-expanded={mesmoLugar(ajustesDe, lugar)}
                      onClick={() => setAjustesDe(mesmoLugar(ajustesDe, lugar) ? null : lugar)}
                    />
                  </span>
                  <PecaNaTela
                    aoPassar={passar}
                    peca={peca}
                    dados={dados}
                    aoMudarDados={p.aoMudarDados}
                    funcaoDoOrientador={funcaoDoOrientador} funcaoDoCoorientador={funcaoDoCoorientador}
                    formaDasAfiliacoes={formaDaAfiliacao}
                    aoEscrever={(texto) => {
                      const nova = escreverNaPeca(original, texto);
                      arrumar((fx) => (nova ? trocarPeca(fx, lugar, nova) : apagarPeca(fx, lugar)), nova ? { lugar, alvo: "peca" } : undefined);
                    }}
                    soAqui={mesmoLugar(editarSoAqui, lugar) && original.tipo === "dado" ? linhasDoDado(original.campo, dados, modelo, tipo).join("\n") : undefined}
                    aoAbrirAjustes={() => setAjustesDe(lugar)}
                    imagem={peca.tipo === "logo" && peca.imagem ? (p.imagens.buscar(peca.imagem) ?? null) : undefined}
                    aoFimDoSoAqui={() => setEditarSoAqui(null)}
                    abrirAgora={focar.current?.alvo === "editar" && mesmoLugar(focar.current.lugar, lugar)}
                  />
                  {mesmoLugar(ajustesDe, lugar) && noDocumento && (
                    <AjustesDaPeca
                      folha={tipo}
                      peca={original}
                      nome={peca.rotulo}
                      lugar={lugar}
                      faixas={noDocumento}
                      modelo={modelo}
                      nomeDoModelo={p.nomeDoModelo}
                      aoFechar={() => setAjustesDe(null)}
                      aoTrocar={(nova) => arrumar((fx) => trocarPeca(fx, lugar, nova))}
                      aoMudarTodos={p.aoMudarTodos}
                      aoMaisOpcoes={p.aoAbrirPainel && ((modo) => p.aoAbrirPainel!(lugar, modo))}
                      aoMover={(para) => moverPara(lugar, para, "alca")}
                      aoEscreverSoAqui={() => {
                        setAjustesDe(null);
                        setEditarSoAqui(lugar);
                      }}
                      aoVoltarAoDado={() => arrumar((fx) => trocarPeca(fx, lugar, voltarAoDado(original)), { lugar, alvo: "peca" })}
                      aoApagar={() => {
                        setAjustesDe(null);
                        arrumar((fx) => apagarPeca(fx, lugar));
                      }}
                      aoTrocarImagem={() => void trocarLogo(lugar, original)}
                      lendoImagem={lendoLogo}
                    />
                  )}
                  {maisNaFaixa(lugar.faixa, lugar.indice + 1, peca.rotulo)}
                  {campoDoTextoNovo(lugar.faixa, lugar.indice + 1)}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {(lendoLogo || esperaDaLogo.visivel) && (
        <p className="ab-lendo-logo" role="status">
          {esperaDaLogo.visivel ? <AbelhaDaEspera pronto={esperaDaLogo.pronto} aoTerminar={esperaDaLogo.terminou} /> : null} Lendo a imagem{esperaDaLogo.visivel ? "" : "…"}
        </p>
      )}
      {problemaDaLogo && (
        <p className="ab-erro ab-problema-logo" role="alert">
          {problemaDaLogo}
        </p>
      )}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Uma peça: o rótulo e o texto; clicar edita ali mesmo

interface PropsDaPeca {
  peca: Peca;
  dados: DadosDoTrabalho;
  aoMudarDados: (d: DadosDoTrabalho) => void;
  /** Texto a mais, ou dado escrito só aqui: o texto vai para a peça, não para os dados. */
  aoEscrever?: (texto: string) => void;
  /** Começar a escrever diferente só aqui, com este texto (o dado de agora). */
  soAqui?: string;
  aoFimDoSoAqui?: () => void;
  /** A logo não tem texto: clicar abre o ⚙. */
  aoAbrirAjustes?: () => void;
  /** Abrir o campo assim que aparecer (peça nova). */
  abrirAgora?: boolean;
  /** A imagem da logo (null: não está no arquivo). */
  imagem?: Imagem | null;
  /** A função que o modelo dá ao orientador na banca (em cinza no campo Função dele). */
  funcaoDoOrientador?: string;
  funcaoDoCoorientador?: string;
  /** A forma das afiliações (para a prévia da lista, na peça Afiliação). */
  formaDasAfiliacoes?: FormaNaTela;
  /** Tab e Enter no campo aberto: passar à linha vizinha (R14b). */
  aoPassar?: Passar;
}

export function PecaNaTela({ peca, dados, aoMudarDados, aoEscrever, soAqui, aoFimDoSoAqui, aoAbrirAjustes, abrirAgora, imagem, funcaoDoOrientador, funcaoDoCoorientador, formaDasAfiliacoes, aoPassar }: PropsDaPeca) {
  // A banca (um cartão por membro) e a lista de afiliações editam ao vivo: cada letra já muda os dados, e "Pronto" fecha.
  const porMembros = !!peca.membros && !peca.soAqui;
  const porAfiliacoes = !!peca.afiliacoes && !peca.soAqui;
  const [editando, setEditando] = useState<false | "dado" | "peca" | "partes" | "membros" | "afiliacoes">(
    abrirAgora ? (porMembros ? "membros" : porAfiliacoes ? "afiliacoes" : peca.partes ? "partes" : peca.tipo === "dado" && !peca.soAqui ? "dado" : "peca") : false,
  );
  const [texto, setTexto] = useState(peca.editavel);
  // O título e o subtítulo do trabalho aceitam fórmula, itálico e índices (R27e-3): o campo deles guarda os trechos.
  const doTitulo = peca.campo === "titulo" || peca.campo === "subtitulo" ? peca.campo : null;
  const [trechos, setTrechos] = useState<readonly TrechoDoTitulo[]>(() => (doTitulo ? trechosDoTitulo(dados, doTitulo) : []));
  const mudouOTitulo = useRef(false);
  // Uma peça de vários campos (a afiliação, a nota do autor): o texto de cada parte.
  const [partes, setPartes] = useState<Record<string, string>>(() => valoresDasPartes(peca));
  const inicialDasPartes = useRef(JSON.stringify(valoresDasPartes(peca)));
  const [erro, setErro] = useState<string | null>(null);
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const caixaDaPeca = useRef<HTMLDivElement>(null);
  /** A letra em que o cursor fica ao abrir; null: no fim. */
  const cursor = useRef<number | null>(null);
  useLayoutEffect(() => {
    const campo = editando ? caixaDaPeca.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("textarea, input:not([type='date'])") : null;
    const letra = cursor.current ?? campo?.value.length ?? 0;
    campo?.setSelectionRange(letra, letra);
  }, [editando]);
  // O texto que o campo abriu: guardar sem mudar nada não escreve.
  const inicial = useRef(peca.editavel);

  useEffect(() => {
    if (soAqui === undefined) return;
    inicial.current = soAqui;
    setTexto(soAqui);
    setErro(null);
    setEditando("peca");
  }, [soAqui]);

  // O texto escrito na peça (texto a mais ou só aqui) vai para a peça; o dado do trabalho, para os dados.
  const modo = (): "dado" | "peca" => (peca.tipo === "texto" || peca.soAqui ? "peca" : "dado");
  const abrir = (ev?: React.MouseEvent) => {
    // Um clique de verdade (e não o Enter no botão) diz em que letra o cursor fica.
    const clicada = (letras: number) => (ev?.detail && peca.valor ? letraDoClique(ev.currentTarget.querySelector(".ab-peca-valor"), ev.clientX, ev.clientY, letras) : null);
    if (doTitulo) cursor.current = clicada(trechosDoTitulo(dados, doTitulo).reduce((n, t) => n + ("texto" in t ? (t.texto ?? "").length : 1), 0));
    else {
      // Parados, os autores ficam numa linha só ("Maria; João"); no campo, um por linha.
      const numaLinha = peca.editavel.split("\n").join("; ");
      const letra = peca.valor === numaLinha ? clicada(numaLinha.length) : clicada(peca.editavel.length);
      cursor.current = letra !== null && peca.valor === numaLinha ? numaLinha.slice(0, letra).split("; ").join("\n").length : letra;
    }
    if (peca.tipo === "logo") return aoAbrirAjustes?.();
    if (porMembros) {
      setErro(null);
      return setEditando("membros");
    }
    if (porAfiliacoes) {
      setErro(null);
      return setEditando("afiliacoes");
    }
    if (peca.partes) {
      const valores = valoresDasPartes(peca);
      inicialDasPartes.current = JSON.stringify(valores);
      setPartes(valores);
      setErro(null);
      return setEditando("partes");
    }
    inicial.current = peca.editavel;
    setTexto(peca.editavel);
    if (doTitulo) setTrechos(trechosDoTitulo(dados, doTitulo));
    mudouOTitulo.current = false;
    setErro(null);
    setEditando(modo());
  };
  const fechar = (voltarFoco = true) => {
    setEditando(false);
    setErro(null);
    aoFimDoSoAqui?.();
    if (voltarFoco) requestAnimationFrame(() => botao.current?.focus());
  };
  /** Guarda o que está escrito e fecha. `false`: o valor foi recusado, e o campo fica aberto. */
  const guardar = (voltarFoco = true): boolean => {
    const feito = () => {
      fechar(voltarFoco);
      return true;
    };
    const recusado = (frase: string) => {
      setErro(frase);
      return false;
    };
    if (editando === "partes") {
      if (JSON.stringify(partes) === inicialDasPartes.current) return feito();
      const r = mudarPartesDaPeca(dados, peca.campo!, partes);
      if (!r.ok) return recusado(r.erro);
      aoMudarDados(r.dados);
      return feito();
    }
    if (editando === "dado" && doTitulo) {
      if (!mudouOTitulo.current) return feito();
      const r = mudarTituloDaPeca(dados, doTitulo, trechos);
      if (!r.ok) return recusado(r.erro);
      mudouOTitulo.current = false;
      aoMudarDados(r.dados);
      return feito();
    }
    if (texto === inicial.current) return feito();
    if (editando === "peca") {
      fechar(voltarFoco);
      aoEscrever?.(texto);
      return true;
    }
    const r = mudarPeca(dados, peca.campo!, texto);
    if (!r.ok) return recusado(r.erro);
    aoMudarDados(r.dados);
    return feito();
  };
  /** A banca e as afiliações: o Tab anda pelos campos e, na ponta, passa para a linha vizinha (cada letra já valeu). */
  const teclasDoGrupo = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      return fechar();
    }
    const noCampo = ev.target instanceof HTMLInputElement;
    if ((ev.key !== "Tab" && !(ev.key === "Enter" && noCampo && !ev.shiftKey)) || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const alvo = ev.target as HTMLElement;
    if (paradasDosCampos(ev.currentTarget).includes(alvo)) {
      // De campo em campo, sem passar por subir, descer e tirar (R27o-6).
      const vizinha = paradaVizinha(ev.currentTarget, alvo, ev.shiftKey ? -1 : 1);
      if (vizinha) {
        ev.preventDefault();
        return entrarNaParada(vizinha, ev.shiftKey ? -1 : 1);
      }
    } else {
      const paradas = paradasDoTab(ev.currentTarget);
      if (alvo !== (ev.shiftKey ? paradas[0] : paradas.at(-1))) return;
    }
    if (
      aoPassar?.(ev.currentTarget, ev.shiftKey ? -1 : 1, () => {
        fechar(false);
        return true;
      })
    )
      ev.preventDefault();
  };

  if (!editando) {
    const vazio = !peca.valor && peca.tipo !== "logo";
    return (
      <button
        ref={botao}
        type="button"
        className={`ab-peca ${vazio ? "vazia" : ""} ${peca.tipo === "logo" ? "logo" : ""}`}
        data-campo={peca.campo}
        onClick={abrir}
        data-dica={peca.tipo === "logo" ? "Abre os ajustes da logo" : undefined}
      >
        <span className="ab-peca-rotulo">{peca.rotulo}</span>
        <span className="ab-peca-valor">
          {peca.tipo === "logo" ? (
            imagem ? (
              <span className="ab-logo">
                <img className="ab-logo-miniatura" src={enderecoDaImagem(imagem)} alt="" />
                <span className="ab-peca-nota">{imagem.nome ?? "imagem guardada no trabalho"}</span>
              </span>
            ) : (
              <span className="ab-peca-nota aviso">A imagem não está no arquivo. Use “Trocar a imagem” no ⚙.</span>
            )
          ) : vazio ? (
            "clique para preencher"
          ) : peca.valorEmLinhas && peca.valorEmLinhas.length > 0 && !peca.soAqui ? (
            <span className="ab-peca-linhas">
              {peca.valorEmLinhas.map((l, i) => (
                <span key={i} className="ab-peca-linha">
                  {l}
                </span>
              ))}
            </span>
          ) : peca.trechos ? (
            <TituloDesenhado trechos={peca.trechos} />
          ) : (
            peca.valor
          )}
          {peca.montada && !vazio && <span className="ab-peca-nota"> (montada sozinha)</span>}
          {peca.escondido && <span className="ab-peca-nota"> (não sai no PDF: versão sem identificação)</span>}
          {peca.soAqui && <span className="ab-selo-peca" data-dica="Escrito diferente só nesta folha: o dado do trabalho não muda.">só nesta folha</span>}
          {peca.excecoes?.length ? (
            <span className="ab-selo-peca excecao" data-dica={`Só nesta peça: ${peca.excecoes.join(", ")}`}>
              Exceção
            </span>
          ) : null}
        </span>
      </button>
    );
  }

  if (editando === "membros") {
    return (
      <div
        className="ab-peca editando ab-peca-banca"
        onKeyDown={teclasDoGrupo}
      >
        <span className="ab-peca-rotulo">{peca.rotulo}</span>
        <MembrosDaBanca dados={dados} aoMudar={aoMudarDados} funcaoDoOrientador={funcaoDoOrientador} funcaoDoCoorientador={funcaoDoCoorientador} focarAoAbrir />
        <span className="ab-nota">Cada letra já vale para o trabalho: são dados do trabalho (também em Configurações › Dados). Em branco, o membro não sai.</span>
        <div className="ab-banca-botoes">
          <Botao altura={28} onClick={() => fechar()}>
            Pronto
          </Botao>
        </div>
      </div>
    );
  }

  if (editando === "afiliacoes") {
    return (
      <div
        className="ab-peca editando ab-peca-banca"
        onKeyDown={teclasDoGrupo}
      >
        <span className="ab-peca-rotulo">{peca.rotulo}</span>
        <ListaDeAfiliacoes dados={dados} aoMudar={aoMudarDados} forma={formaDasAfiliacoes} focarAoAbrir comMarcasNosAutores />
        <span className="ab-nota">Cada letra já vale para o trabalho: são dados do trabalho (também em Configurações › Dados). Em branco, a afiliação não sai.</span>
        <div className="ab-banca-botoes">
          <Botao altura={28} onClick={() => fechar()}>
            Pronto
          </Botao>
        </div>
      </div>
    );
  }

  if (editando === "partes" && peca.partes) {
    return (
      <PartesNaTela
        peca={peca}
        id={id}
        valores={partes}
        erro={erro}
        aoMudar={(chave, valor) => setPartes((v) => ({ ...v, [chave]: valor }))}
        aoGuardar={guardar}
        aoDesistir={fechar}
        aoPassar={aoPassar}
      />
    );
  }

  const teclas = (ev: React.KeyboardEvent<HTMLElement>) => teclasEm(ev.currentTarget.closest<HTMLElement>(".ab-peca")!, ev);
  /** Verdadeiro: a tecla era da peça. */
  const teclasEm = (caixa: HTMLElement, ev: Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey" | "defaultPrevented" | "preventDefault" | "stopPropagation">): boolean => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      fechar();
    } else if (ev.key === "Tab" && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      // Sem vizinho, o Tab segue o caminho de sempre (e o campo guarda ao perder o foco).
      if (aoPassar?.(caixa, ev.shiftKey ? -1 : 1, () => guardar(false))) ev.preventDefault();
    } else if (ev.key === "Enter" && (!(peca.linhas || editando === "peca") || ev.ctrlKey)) {
      ev.preventDefault();
      // No último campo da folha, guarda e fecha.
      if (!aoPassar?.(caixa, 1, () => guardar(false))) guardar();
    }
    return ev.defaultPrevented;
  };
  const varias = peca.linhas || editando === "peca";
  const comum = {
    id,
    value: texto,
    autoFocus: true,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": `${id}-dica`,
    onKeyDown: teclas,
    onBlur: () => guardar(false),
    // Nomes de pessoa: o corretor não tem o que dizer (R18c).
    ...(peca.campo === "autores" || peca.campo === "orientador" ? { spellCheck: false } : {}),
  };
  const explicacao =
    editando === "peca"
      ? peca.tipo === "texto"
        ? "Só nesta folha. Em branco, a peça sai."
        : "Escrito só nesta folha: o dado do trabalho não muda. Em branco, volta ao dado."
      : `${peca.dica ? `${peca.dica} ` : ""}É um dado do trabalho: muda em todas as folhas e nas Configurações › Dados.`;
  return (
    <div ref={caixaDaPeca} className="ab-peca editando">
      <label className="ab-peca-rotulo" htmlFor={id}>
        {peca.rotulo}
      </label>
      {doTitulo && editando === "dado" ? (
        <CampoDoTitulo
          id={id}
          rotulo={peca.rotulo}
          trechos={trechos}
          aoMudar={(t) => {
            mudouOTitulo.current = true;
            setTrechos(t);
          }}
          autoFocar={cursor.current === null ? true : cursor.current + 1}
          aoTeclar={(ev) => teclasEm(caixaDaPeca.current!, ev)}
          aoSair={() => guardar(false)}
          invalido={!!erro}
          descritoPor={`${id}-dica`}
        />
      ) : varias ? (
        <textarea
          {...comum}
          rows={peca.campo === "natureza" ? 3 : Math.max(2, texto.split("\n").length)}
          placeholder={peca.campo === "natureza" && editando === "dado" ? peca.valor : undefined}
          onChange={(e) => setTexto(e.target.value)}
        />
      ) : peca.campo === "dataDeEntrega" || peca.campo === "dataDeAprovacao" ? (
        <input {...comum} type="date" onChange={(e) => setTexto(e.target.value)} />
      ) : (
        <input {...comum} autoComplete="off" inputMode={peca.campo === "ano" ? "numeric" : undefined} onChange={(e) => setTexto(e.target.value)} />
      )}
      <span id={`${id}-dica`} className={erro ? "ab-erro" : "ab-nota"} role={erro ? "alert" : undefined}>
        {erro ?? `${explicacao} ${varias ? "Ctrl+Enter guarda" : "Enter guarda"}, Esc desiste.`}
      </span>
    </div>
  );
}

/** O texto de cada parte de uma peça de vários campos, pela chave. */
const valoresDasPartes = (peca: Peca): Record<string, string> => Object.fromEntries((peca.partes ?? []).map((x) => [x.chave, x.valor]));

/**
 * Uma peça de vários campos aberta para editar (etapa 3h-2): a afiliação tem
 * o curso e a instituição; a nota do autor, as quatro partes, cada uma com uma
 * dica curta. Guarda quando o foco sai do grupo, com Ctrl+Enter ou no botão;
 * Esc desiste. Cada parte é um dado do trabalho (Configurações › Dados).
 */
function PartesNaTela({
  peca,
  id,
  valores,
  erro,
  aoMudar,
  aoGuardar,
  aoDesistir,
  aoPassar,
}: {
  peca: Peca;
  id: string;
  valores: Record<string, string>;
  erro: string | null;
  aoMudar: (chave: string, valor: string) => void;
  aoGuardar: (voltarFoco?: boolean) => boolean;
  aoDesistir: () => void;
  aoPassar?: Passar;
}) {
  return (
    <div
      className="ab-peca editando ab-peca-partes"
      role="group"
      aria-label={peca.rotulo}
      aria-describedby={`${id}-dica`}
      onBlur={(ev) => {
        // Passar de uma parte para a outra não guarda: só quando o foco sai do grupo.
        if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) aoGuardar(false);
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          aoDesistir();
          return;
        }
        const grupo = ev.currentTarget;
        const alvo = ev.target as HTMLElement;
        const campos = Array.from(grupo.querySelectorAll<HTMLElement>("input, textarea"));
        const passar = (sentido: 1 | -1) => !!aoPassar?.(grupo, sentido, () => aoGuardar(false));
        if (ev.key === "Tab" && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
          const naPonta = ev.shiftKey ? alvo === campos[0] : alvo === campos.at(-1) || alvo === paradasDoTab(grupo).at(-1);
          if (naPonta && passar(ev.shiftKey ? -1 : 1)) ev.preventDefault();
        } else if (ev.key === "Enter" && (ev.ctrlKey || alvo.tagName === "INPUT")) {
          // Enter numa parte de uma linha só vai à parte de baixo; na última (e com Ctrl), guarda e segue.
          ev.preventDefault();
          const proxima = ev.ctrlKey ? undefined : campos[campos.indexOf(alvo) + 1];
          if (proxima) proxima.focus();
          else if (!passar(1)) aoGuardar();
        }
      }}
    >
      <span className="ab-peca-rotulo">{peca.rotulo}</span>
      <div className="ab-partes">
        {(peca.partes ?? []).map((x, i) => (
          <label key={x.chave} className="ab-parte">
            <span className="ab-parte-rotulo">{x.rotulo}</span>
            {x.linhas ? (
              <textarea
                value={valores[x.chave] ?? ""}
                rows={Math.max(2, (valores[x.chave] ?? "").split("\n").length)}
                autoFocus={i === 0}
                aria-describedby={`${id}-${x.chave}`}
                onChange={(e) => aoMudar(x.chave, e.target.value)}
              />
            ) : (
              <input value={valores[x.chave] ?? ""} autoFocus={i === 0} autoComplete="off" aria-describedby={`${id}-${x.chave}`} onChange={(e) => aoMudar(x.chave, e.target.value)} />
            )}
            <span id={`${id}-${x.chave}`} className="ab-nota ab-parte-dica">
              {x.dica}
            </span>
          </label>
        ))}
      </div>
      <span id={`${id}-dica`} className={erro ? "ab-erro" : "ab-nota"} role={erro ? "alert" : undefined}>
        {erro ?? `${peca.dica ? `${peca.dica} ` : ""}São dados do trabalho: mudam em todas as folhas e nas Configurações › Dados. Ctrl+Enter guarda, Esc desiste.`}
      </span>
      <span className="ab-partes-botoes">
        <Botao altura={28} onClick={() => aoGuardar()}>
          Guardar
        </Botao>
        <Botao altura={28} variante="quieto" onClick={aoDesistir}>
          Desistir
        </Botao>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A linha do cabeçalho, no alto da página de título

/**
 * "Cabeçalho: TÍTULO CURTO" (etapa 3h-2): uma linha fina que mostra o título
 * curto que sai no alto de todas as páginas (APA, artigo profissional) e o
 * edita ali mesmo. Vazio, mostra em cinza o título do trabalho, se ele couber
 * em 50 letras e espaços; se não couber, avisa. O contador conta o que sai.
 * O ⚙ abre o painel completo (Página › Cabeçalho), onde se pode desligar o
 * título curto; desligado, a linha fica só como um aviso, com o ⚙ para voltar.
 * Guarda no Enter ou quando o foco sai; Esc desiste.
 */
function LinhaDoCabecalho({
  modelo,
  dados,
  aoMudarDados,
  aoAbrirCabecalho,
}: {
  modelo: ModeloResolvido;
  dados: DadosDoTrabalho;
  aoMudarDados: (d: DadosDoTrabalho) => void;
  aoAbrirCabecalho?: () => void;
}) {
  const id = useId();
  const [texto, setTexto] = useState(dados.tituloCurto ?? "");
  // Mudou de fora (as Configurações › Dados): o campo acompanha, se a pessoa não está nele.
  useEffect(() => {
    if (document.activeElement?.id !== id) setTexto(dados.tituloCurto ?? "");
  }, [dados.tituloCurto, id]);
  // A conta é feita com o que está escrito agora (antes de guardar): o contador e o aviso acompanham a digitação.
  const linha = linhaDoCabecalho(modelo, comTituloCurto(dados, texto));
  if (!linha) return null;

  const guardar = () => {
    const limpo = tituloCurtoLimpo(texto);
    setTexto(limpo);
    if (limpo !== tituloCurtoLimpo(dados.tituloCurto ?? "")) aoMudarDados(comTituloCurto(dados, limpo));
  };
  const engrenagem = (
    <BotaoDeIcone nome="Ajustes do cabeçalho" icone="configurar" altura={24} disabled={!aoAbrirCabecalho} onClick={aoAbrirCabecalho} />
  );
  if (linha.desligado) {
    return (
      <div className="ab-cabecalho desligado" data-cabecalho="">
        <span className="ab-cabecalho-rotulo">Cabeçalho:</span>
        <span className="ab-cabecalho-nota">sem título curto (o modelo está com “título curto: não”)</span>
        {engrenagem}
      </div>
    );
  }
  const passou = linha.tamanho > linha.limite;
  const doTitulo = !texto.trim() && linha.doTitulo && !!linha.usado;
  return (
    <div className="ab-cabecalho" data-cabecalho="">
      <label className="ab-cabecalho-rotulo" htmlFor={id}>
        Cabeçalho:
      </label>
      <input
        id={id}
        className="ab-cabecalho-campo"
        value={texto}
        autoComplete="off"
        placeholder={doTitulo ? linha.usado : "TÍTULO CURTO"}
        aria-describedby={`${id}-nota`}
        aria-invalid={passou || undefined}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
        onKeyDown={(ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            guardar();
            pedirParaAvancar(ev.currentTarget);
          } else if (ev.key === "Escape") {
            ev.preventDefault();
            ev.stopPropagation();
            setTexto(dados.tituloCurto ?? "");
            (ev.target as HTMLElement).blur();
          }
        }}
      />
      <span id={`${id}-nota`} className="ab-cabecalho-nota">
        {doTitulo && "do título"}
      </span>
      <span className={`ab-cabecalho-conta ${passou ? "passou" : ""}`} data-dica={`A APA pede até ${linha.limite} letras e espaços`}>
        {linha.tamanho}/{linha.limite}
      </span>
      {engrenagem}
      {linha.aviso && (
        <p className="ab-cabecalho-aviso" role="status">
          {linha.aviso}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// O ⚙ da peça

interface PropsDosAjustes {
  folha: FolhaComPecas;
  peca: PecaDaFolha;
  nome: string;
  lugar: LugarDaPeca;
  faixas: FaixasDaFolha;
  modelo: ModeloResolvido;
  nomeDoModelo: string;
  aoFechar: () => void;
  aoTrocar: (p: PecaDaFolha) => void;
  aoMudarTodos?: MudarTodos;
  aoMaisOpcoes?: (modo: AplicarA) => void;
  aoMover: (para: LacunaDaPeca | null) => void;
  aoEscreverSoAqui: () => void;
  aoVoltarAoDado: () => void;
  aoApagar: () => void;
  aoTrocarImagem: () => void;
  lendoImagem: boolean;
}

function AjustesDaPeca(p: PropsDosAjustes) {
  // No Editor de modelo (4b-6a), o ⚙ da peça só muda a forma (no modelo): mudar de lugar, escrever só aqui e apagar são do trabalho.
  const edicao = useEdicaoDoModelo();
  // O ⚙ muda só a peça dele; no Editor de modelo não há "só esta peça": tudo muda o modelo.
  const aplicarA: AplicarA = edicao ? "todos" : "este";
  const esperaDaImagem = useEspera(Boolean(p.lendoImagem));
  const [, setAvisos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const { aoFechar } = p;
  // O ⚙ da peça é a âncora da janelinha, e o foco volta a ele ao fechar.
  const engrenagem = { get current(): HTMLElement | null { return document.querySelector<HTMLElement>('[data-engrenagem-da-peca][aria-expanded="true"]'); } };

  const escolher = (escrita: Escrita, todosEm?: string) => {
    setErro(null);
    // `todosEm`: a regra não tem "só esta peça" (o subtítulo, a banca da Univali): vai sempre para "todos os iguais".
    if (aplicarA === "este" && !todosEm) {
      const r = escreverSoEstaPeca(p.modelo, p.peca, escrita, p.folha);
      if (!r.ok) return setErro(r.erro);
      setAvisos(r.avisos);
      p.aoTrocar(r.peca);
      return;
    }
    if (!p.aoMudarTodos) return;
    const r = p.aoMudarTodos(todosEm ?? elementoDaPeca(p.peca, p.folha), escrita);
    if (!r.ok) return setErro(r.erro);
    setAvisos(r.avisos);
  };

  // Na capa, na folha de rosto e na de aprovação, mudar de lugar e apagar mudam as peças do modelo (4b-6c).
  const soAForma = !!edicao && p.folha === "paginaDeTitulo";
  const dado = p.peca.tipo === "dado";
  const escritoAqui = dado && p.peca.tipo === "dado" && p.peca.texto !== undefined;

  const faixaDaPeca = p.lugar.faixa;
  return (
    <JanelinhaDeAjustes
      // "Logo (à esquerda)" já começa pelo nome da peça.
      nome={p.nome === nomeDaPeca(p.peca, p.folha) || p.nome.startsWith(`${nomeDaPeca(p.peca, p.folha)} (`) ? p.nome : `${nomeDaPeca(p.peca, p.folha)} (${p.nome})`}
      ancora={engrenagem}
      devolverFoco={engrenagem}
      linhas={linhasDoEngrenagemDaPeca(linhasDaPeca(p.modelo, p.peca, aplicarA, p.folha)).filter(
        // R27o-4: numa linha de logos, o lugar de cada uma é o da ordem delas; a posição não teria efeito.
        (l) => !(ladoDaLogo(p.faixas[p.lugar.faixa], p.lugar.indice) && l.propriedades.includes("posição")),
      )}
      aoEscolher={escolher}
      excecoes={edicao ? [] : excecoesDaPeca(p.peca, p.folha)}
      soEste={aplicarA === "este"}
      nomeDoQueVolta={edicao ? edicao.nomeDeCima : "modelo"}
      erro={erro}
      aoVoltar={() => {
        setAvisos([]);
        p.aoTrocar(pecaSemExcecoes(p.peca, p.folha));
      }}
      aoFechar={aoFechar}
      aoAvancadas={
        p.aoMaisOpcoes &&
        (() => {
          p.aoMaisOpcoes!(aplicarA);
          aoFechar();
        })
      }
      extras={
        soAForma ? undefined : (
          <div className="aj-extras">
            {/* Mudar de faixa: Topo, Meio ou Pé. As setas de mover são da alça da peça. */}
            <div className="aj-linha">
              <span className="aj-linha__rotulo">Lugar na página</span>
              <EscolhaEntrePoucas
                rotulo="Mover para a faixa"
                opcoes={FAIXAS.map((f) => ({ valor: f, rotulo: NOME_DA_FAIXA[f] }))}
                valor={faixaDaPeca}
                aoMudar={(f) => {
                  if (f !== faixaDaPeca) p.aoMover(lacunaNaFaixa(p.faixas, p.lugar, f));
                }}
              />
            </div>
            {p.peca.tipo === "logo" && (
              <div className="aj-acoes">
                <Botao variante="quieto" disabled={p.lendoImagem || esperaDaImagem.visivel} onClick={p.aoTrocarImagem} data-dica="Só nesta logo; a largura dela fica">
                  {p.lendoImagem || esperaDaImagem.visivel ? (
                    <>
                      {esperaDaImagem.visivel && <AbelhaDaEspera pronto={esperaDaImagem.pronto} aoTerminar={esperaDaImagem.terminou} />}
                      Lendo a imagem{esperaDaImagem.visivel ? "" : "…"}
                    </>
                  ) : (
                    "Trocar a imagem…"
                  )}
                </Botao>
              </div>
            )}
          </div>
        )
      }
      mais={
        soAForma ? undefined : (
          <>
            {dado && !escritoAqui && !edicao && (
              <Botao variante="quieto" onClick={p.aoEscreverSoAqui} data-dica="O texto passa a ser só desta folha; o dado do trabalho não muda">
                Escrever diferente só aqui
              </Botao>
            )}
            {escritoAqui && (
              <Botao variante="quieto" onClick={p.aoVoltarAoDado} data-dica="A peça volta a mostrar o dado do trabalho">
                Voltar ao dado do trabalho
              </Botao>
            )}
            <span data-perigoso="">
              <Botao variante="quieto" onClick={p.aoApagar} data-dica={dado ? "A peça sai desta folha; o dado continua nas Configurações › Dados" : "A peça sai desta folha"}>
                Apagar a peça
              </Botao>
            </span>
          </>
        )
      }
    />
  );
}
