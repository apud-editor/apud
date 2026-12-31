import { destaquesDoTrabalho } from "../codigo/destaque";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { mensagemDoPdfComSenha } from "../exportar/erro";
import { comportamentoDaRolagem } from "../tema/movimento";
import { Janelinha } from "../pecas/Janelinha";
import { Ajuda } from "../pecas/Ajuda";
import { Interruptor } from "../pecas/Interruptor";
import { podeAnimar } from "../tema/saida";
import { CabecalhoDaGaveta, TEMPO_DA_GAVETA_MS } from "./moldura/GavetaDaMoldura";
import type { Ampliacao, VistaDaPrevia } from "./moldura/lugar-do-texto";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { textoDe } from "../documento/lista";
import type { Documento } from "../documento/modelo";
import { documentoParaTypst } from "../conversor/typst";
import { doProcessadorNoWorker } from "../citacoes/lista-no-worker";
import { arquivosDasImagens } from "../conversor/elementos";
import { avisoDasLargas } from "../equacoes/avisos";
import { motor } from "../conversor/motor";
import type { NormaDoTrabalho } from "../modelos/norma";
import { textoNoModelo } from "../modelos/embutidos";
import { rodandoNoPrograma } from "../arquivos/armazenamento";
import { avisoDeFonte } from "./fonte";
import { Escrevendo, AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { dividirPaginas, paginaNaTela, paginasParaMontar, papeisDoSvg } from "./paginas-do-svg";
import { alturaNaPrevia, folhasNoDesenho, lugarDoBloco, paginasDasDeitadas, pontoDaRolagem, rolagemDoPonto, rolagemPara, rotuloDaPagina, type FolhaNoDesenho, type NumeroDaFolha, type PosicaoDoBloco } from "./acompanhar";
import { guardarPrevia, lerPreviaGuardada, type PreviaGuardada } from "./previa-guardada";
import { aoMudarOTexto, escolherPreviaAutomatica, lerPreviaAutomatica, ouvirPreviaAutomatica, topoDaPrevia } from "./previa-automatica";

interface Props {
  lerTexto: React.MutableRefObject<(() => Documento) | null>;
  /** A norma do trabalho (modelo com as escolhas do trabalho e estilo CSL), lida a cada montagem. */
  lerNorma: React.MutableRefObject<() => NormaDoTrabalho>;
  /** Avisa quando o texto muda (a prévia espera uma pausa e remonta). */
  mudancas: EventTarget;
  nome: string;
  aoFechar: () => void;
  /** Avisa quando o cursor muda de bloco; lerCursor diz em que bloco ele está. */
  cursor?: EventTarget;
  lerCursor?: () => number | null;
  /** A Prévia está ampliada: a página no tamanho real ("real"), por cima do texto. Sem isto, aberta (R6e). */
  ampliada?: Ampliacao | null;
  /** "Ampliar" e "Reduzir" (o mesmo botão). */
  aoAmpliar?: () => void;
  /** Abaixo de 1200 px, a Prévia ocupa o lugar do texto (R8d): a troca "Texto | Prévia" toma o lugar do título, e "Ampliar" não
   *  aparece (a página já usa o espaço todo). Com "Texto", só a troca e o ✕ ficam à vista; o resto fica montado e escondido. */
  troca?: { vista: VistaDaPrevia; aoMudar: (vista: VistaDaPrevia) => void };
  /** O trabalho destas páginas (R18c): com ele, a Prévia reaberta mostra logo as últimas e as refaz por trás. */
  guardarComo?: string;
  /** Cada montagem diz quantas páginas ocupou cada página deitada do texto, na ordem delas (R26a). */
  aoContarAsDeitadas?: (paginas: number[]) => void;
}

const OPCOES_DA_TROCA = [
  { valor: "texto" as const, rotulo: "Texto" },
  { valor: "previa" as const, rotulo: "Prévia" },
];

/** A frase do "?" ao lado de "Atualizar automaticamente". */
const FRASE_DA_ATUALIZACAO = "Ligado, a Prévia se refaz quando você para de digitar. Desligado, ela só muda quando você aperta Atualizar.";

/** A prévia do PDF: as páginas de verdade, montadas pelo mesmo motor da exportação. */
/** O espaço entre as folhas na prévia, em pt (as medidas do desenho do Typst). */
const ESPACO = 16;

export default function Previa({ lerTexto, lerNorma, mudancas, nome, aoFechar, cursor, lerCursor, ampliada = null, aoAmpliar, troca, guardarComo, aoContarAsDeitadas }: Props) {
  /** As páginas da última vez, deste trabalho (R18c). */
  const [antes] = useState(() => (guardarComo ? lerPreviaGuardada(guardarComo) : null));
  const [svg, setSvg] = useState<string | null>(antes?.svg ?? null);
  const [situacao, setSituacao] = useState<"montando" | "pronta" | "erro">(antes ? "pronta" : "montando");
  const [erro, setErro] = useState("");
  /** Em que página a pessoa está olhando, e quantas há ("Página 3 de 12" no alto). */
  const [pagina, setPagina] = useState({ atual: 0, total: 0 });
  const [menuAberto, setMenuAberto] = useState(false);
  const ancoraDoMenu = useRef<HTMLButtonElement>(null);
  const [avisoDaFonte, setAvisoDaFonte] = useState<string | null>(antes?.avisoDaFonte ?? null);
  const [largas, setLargas] = useState<string | null>(antes?.avisoDasLargas ?? null);
  /** "Atualizar automaticamente" (na janelinha da setinha do "Atualizar"): escolha do programa (como o tema), guardada neste computador. */
  const [automatica, setAutomatica] = useState(() => lerPreviaAutomatica());
  const automaticaRef = useRef(automatica);
  automaticaRef.current = automatica;
  /** O texto mudou depois da última montagem (só importa com a atualização automática desligada). */
  const [desatualizada, setDesatualizada] = useState(false);
  /** Há uma montagem em andamento (a de agora ou a que "Atualizar" pediu). */
  const [atualizando, setAtualizando] = useState(false);
  /** As páginas já foram mostradas: na primeira montagem, só depois de a página do carregando virar colmeia (0d-4). */
  const [entregue, setEntregue] = useState(!!antes);
  // Atualizar costuma levar centésimos de segundo: o aviso só aparece se demorar (marca/espera.ts).
  // Só depois da primeira entrega: na primeira montagem, o carregando grande do meio já mostra a espera (0d-5).
  const esperaDoAtualizar = useEspera(atualizando && entregue);
  /** O relógio da pausa antes de montar (700 ms depois da última mudança). */
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ocupado = useRef(false);
  const deNovo = useRef(false);
  /** A montagem do efeito que está valendo agora (a que pode ser chamada "de novo"). */
  const montarAtual = useRef<(() => Promise<void>) | null>(null);
  const nomeRef = useRef(nome);
  nomeRef.current = nome;
  const caixa = useRef<HTMLDivElement>(null);
  /** O miolo, que é o que rola (o alto da Prévia fica parado). */
  const lateral = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLElement>(null);
  /** Onde cada bloco ficou na última montagem, e a altura de cada folha (pt). */
  const posicoes = useRef<PosicaoDoBloco[]>(antes?.posicoes ?? []);
  /** O número impresso em cada folha que leva o número (R8d, linha 61). */
  const [numeros, setNumeros] = useState<NumeroDaFolha[]>(antes?.numeros ?? []);
  const alturas = useRef<number[]>([]);
  /** As folhas como estão no desenho: a deitada entra na largura das outras, com a escala dela (R26a). */
  const folhas = useRef<FolhaNoDesenho[]>([]);
  const contarAsDeitadas = useRef(aoContarAsDeitadas);
  contarAsDeitadas.current = aoContarAsDeitadas;
  // Trabalho grande: a tela recebe as páginas vazias e cada uma ganha o conteúdo quando chega perto de ser vista (paginas-do-svg.ts).
  const partes = useMemo(() => (svg ? dividirPaginas(svg) : null), [svg]);
  const partesRef = useRef(partes);
  partesRef.current = partes;
  const lerCursorRef = useRef(lerCursor);
  lerCursorRef.current = lerCursor;
  /** O ponto das páginas que a pessoa está olhando, em pt, e a largura do miolo quando ele foi guardado (R8d, linha 60). */
  const ponto = useRef<{ y: number; largura: number } | null>(null);
  /** As páginas ainda não foram mostradas: a primeira vez já nasce na página do cursor (R8d, linha 62). */
  const primeiraVez = useRef(true);

  /** A escala do desenho (px por pt) e onde ele começa, dentro do que rola. */
  const medir = () => {
    const doc = caixa.current?.querySelector("svg.typst-doc");
    const painel = lateral.current;
    if (!doc || !painel) return null;
    const largura = Number(doc.getAttribute("width")) || 1;
    const caixaDoDesenho = doc.getBoundingClientRect();
    const escala = caixaDoDesenho.width / largura;
    const topoDoDesenho = caixaDoDesenho.top - painel.getBoundingClientRect().top + painel.scrollTop;
    return { painel, escala, topoDoDesenho };
  };

  /** A altura do bloco `indice` no desenho, em pt, na escala da folha em que ele está. Null sem marca nenhuma. */
  const alturaDoBloco = (indice: number): number | null => {
    const lugar = lugarDoBloco(posicoes.current, indice);
    return lugar && alturaNaPrevia(alturas.current, ESPACO, lugar.pagina, lugar.y * (folhas.current[lugar.pagina - 1]?.escala ?? 1));
  };

  /** Guarda o ponto que a pessoa está olhando. Com uma mudança de largura pendente, espera: quem a trata é aoMudarDeTamanho. */
  const guardarOPonto = () => {
    const m = medir();
    if (!m || m.escala <= 0) return;
    const largura = m.painel.clientWidth;
    if (ponto.current && ponto.current.largura !== largura) return;
    ponto.current = { y: pontoDaRolagem(m.painel.scrollTop, m.painel.clientHeight, m.topoDoDesenho, m.escala), largura };
  };

  /** Põe o conteúdo nas páginas que estão à vista (ou perto) e ainda estão vazias. */
  const montarAsVisiveis = () => {
    const dividido = partesRef.current;
    const doc = caixa.current?.querySelector("svg.typst-doc");
    const painel = lateral.current;
    if (!dividido || !doc || !painel) return;
    const paginas = doc.querySelectorAll<SVGGElement>(":scope > g.typst-page");
    const largura = Number(doc.getAttribute("width")) || 1;
    const caixaDoDesenho = doc.getBoundingClientRect();
    const escala = caixaDoDesenho.width / largura;
    const topoDoDesenho = caixaDoDesenho.top - painel.getBoundingClientRect().top + painel.scrollTop;
    const precisam = paginasParaMontar(alturas.current, ESPACO, escala, topoDoDesenho, painel.scrollTop, painel.clientHeight, painel.clientHeight / 2);
    for (const i of precisam) {
      const g = paginas[i];
      if (g && !g.firstChild) g.innerHTML = dividido.conteudos[i];
    }
  };

  /** Diz em que página a pessoa está olhando ("Página 3 de 12"). */
  const contarAPagina = () => {
    const doc = caixa.current?.querySelector("svg.typst-doc");
    const painel = lateral.current;
    if (!doc || !painel) return;
    const largura = Number(doc.getAttribute("width")) || 1;
    const caixaDoDesenho = doc.getBoundingClientRect();
    const escala = caixaDoDesenho.width / largura;
    const topoDoDesenho = caixaDoDesenho.top - painel.getBoundingClientRect().top + painel.scrollTop;
    const atual = paginaNaTela(alturas.current, ESPACO, escala, topoDoDesenho, painel.scrollTop, painel.clientHeight);
    setPagina((antes) => (antes.atual === atual && antes.total === alturas.current.length ? antes : { atual, total: alturas.current.length }));
  };

  /** Rola a prévia até o bloco do cursor, se ele não estiver à vista. */
  const acompanhar = () => {
    const indice = lerCursorRef.current?.();
    const doc = caixa.current?.querySelector("svg.typst-doc");
    const painel = lateral.current;
    if (indice == null || !doc || !painel) return;
    const altura = alturaDoBloco(indice);
    if (altura === null) return;
    const largura = Number(doc.getAttribute("width")) || 1;
    const escala = doc.getBoundingClientRect().width / largura;
    const topoDoDesenho = doc.getBoundingClientRect().top - painel.getBoundingClientRect().top + painel.scrollTop;
    const alvo = topoDoDesenho + altura * escala;
    const destino = rolagemPara(alvo, painel.scrollTop, painel.clientHeight);
    if (destino !== null) painel.scrollTo({ top: destino, behavior: comportamentoDaRolagem() });
  };

  /** Põe o bloco do cursor a um terço da altura, de uma vez (sem deslizar). */
  const irAoCursorDeUmaVez = () => {
    const indice = lerCursorRef.current?.();
    const m = medir();
    if (indice == null || !m) return;
    const altura = alturaDoBloco(indice);
    if (altura === null) return;
    m.painel.scrollTop = rolagemDoPonto(altura, m.painel.clientHeight, m.topoDoDesenho, m.escala);
  };

  // O Typst entrega as páginas coladas umas nas outras. Aqui cada página ganha um espaço entre ela e a próxima, e uma folha
  // branca com a sombra-folha por baixo (R6e): a folha é uma caixa de HTML atrás do desenho, porque a sombra do sistema de
  // design (um fio de 1 px mais a sombra) é um box-shadow, que um desenho SVG não tem.
  useLayoutEffect(() => {
    const raiz = caixa.current;
    const doc = raiz?.querySelector("svg.typst-doc");
    if (!raiz || !doc) return;
    raiz.querySelector(":scope > .previa-folhas")?.remove();
    const paginas = Array.from(doc.querySelectorAll<SVGGElement>(":scope > g.typst-page"));
    const noDesenho = folhasNoDesenho(
      paginas.map((g) => ({ largura: Number(g.getAttribute("data-page-width")), altura: Number(g.getAttribute("data-page-height")) })),
      ESPACO,
    );
    const { largura, altura } = noDesenho;
    folhas.current = noDesenho.folhas;
    alturas.current = noDesenho.folhas.map((f) => f.altura);
    noDesenho.folhas.forEach((f, i) => paginas[i].setAttribute("transform", `translate(0, ${f.topo})${f.escala === 1 ? "" : ` scale(${f.escala})`}`));
    doc.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
    doc.setAttribute("width", String(largura));
    doc.setAttribute("height", String(altura));
    // As folhas, em porcentagem da caixa do desenho: acompanham a largura da Prévia (aberta, ampliada) sem refazer a conta.
    const caixaDasFolhas = document.createElement("div");
    caixaDasFolhas.className = "previa-folhas";
    caixaDasFolhas.setAttribute("aria-hidden", "true");
    for (const f of noDesenho.folhas) {
      const folha = document.createElement("div");
      folha.className = "previa-folha";
      folha.style.top = `${(f.topo / altura) * 100}%`;
      folha.style.width = `${(f.largura / largura) * 100}%`;
      folha.style.height = `${(f.altura / altura) * 100}%`;
      caixaDasFolhas.appendChild(folha);
    }
    raiz.insertBefore(caixaDasFolhas, raiz.firstChild);
    if (primeiraVez.current && entregue) {
      // A primeira vez: as páginas já aparecem na página do cursor, sem passar por outra (R8d, linha 62).
      primeiraVez.current = false;
      // Reaberta com o cursor onde estava, ela volta ao ponto em que a pessoa parou (R18c); senão, à página do cursor.
      const m = medir();
      if (antes?.ponto !== undefined && m && m.escala > 0 && (lerCursorRef.current?.() ?? null) === antes.cursor) m.painel.scrollTop = rolagemDoPonto(antes.ponto, m.painel.clientHeight, m.topoDoDesenho, m.escala);
      else irAoCursorDeUmaVez();
    } else acompanhar();
    montarAsVisiveis();
    contarAPagina();
    guardarOPonto();
  }, [svg, entregue]);

  // Rolou ou mudou o tamanho (a janela, "Ampliar", "Reduzir", o lugar do texto): as páginas que chegaram perto ganham conteúdo, e
  // o número da página se refaz. Ao mudar de largura, a pessoa fica no mesmo ponto das páginas (R8d, linha 60): o ponto é guardado
  // em pt e posto de volta com a escala nova. Antes, a rolagem era multiplicada pela razão das larguras, e o navegador, que
  // também segura o que está à vista ("scroll anchoring"), já tinha corrigido: a correção ia duas vezes, da página 18 para a 25.
  useEffect(() => {
    const painel = lateral.current;
    if (!painel) return;
    let quadro = 0;
    const aoRolar = () => {
      if (quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        montarAsVisiveis();
        contarAPagina();
        guardarOPonto();
      });
    };
    const aoMudarDeTamanho = () => {
      const agora = painel.clientWidth;
      const m = medir();
      if (agora > 0 && m && ponto.current && ponto.current.largura !== agora) {
        painel.scrollTop = rolagemDoPonto(ponto.current.y, painel.clientHeight, m.topoDoDesenho, m.escala);
        ponto.current = { y: ponto.current.y, largura: agora };
      }
      aoRolar();
    };
    painel.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    const observador = typeof ResizeObserver === "function" ? new ResizeObserver(aoMudarDeTamanho) : null;
    observador?.observe(painel);
    return () => {
      painel.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      observador?.disconnect();
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, []);

  // O cursor mudou de bloco: a prévia vai atrás.
  useEffect(() => {
    if (!cursor) return;
    const aoMover = () => acompanhar();
    cursor.addEventListener("mudou", aoMover);
    return () => cursor.removeEventListener("mudou", aoMover);
  }, [cursor]);

  /** O que fica para a próxima vez: as páginas de agora e onde a pessoa estava (R18c). */
  const paraGuardar = useRef<PreviaGuardada | null>(antes);
  useEffect(
    () => () => {
      if (paraGuardar.current) guardarPrevia({ ...paraGuardar.current, ponto: ponto.current?.y ?? paraGuardar.current.ponto, cursor: lerCursorRef.current?.() ?? null });
    },
    [],
  );

  const acabouDeAbrir = useRef(true);
  useEffect(() => {
    let ativo = true;

    const montar = async () => {
      acabouDeAbrir.current = false;
      // Uma montagem por vez; se o texto mudar no meio, monta de novo no fim.
      // "De novo" é sempre com a montagem mais recente: se a prévia foi
      // reaberta no meio (ou a norma mudou), a antiga não pode deixar o pedido
      // novo esquecido.
      if (ocupado.current) {
        deNovo.current = true;
        return;
      }
      const ler = lerTexto.current;
      if (!ler) return;
      ocupado.current = true;
      setSituacao((s) => (s === "pronta" ? s : "montando"));
      // O texto é lido logo abaixo: o que mudar daqui em diante deixa a prévia desatualizada de novo.
      setDesatualizada(false);
      setAtualizando(true);
      // Fora do `try`: o erro do motor diz em que folha está o PDF com senha.
      let doc: ReturnType<typeof ler> | undefined;
      try {
        const { modelo, csl } = lerNorma.current();
        doc = ler();
        // As listas de referências vêm prontas do worker (parte 5a; 5d-1b: uma por capítulo, se o modelo pede); sem mudança nas obras, nem são montadas de novo.
        // Num estilo importado, as citações do texto também (4a-3b).
        const { listas, citacoes } = await doProcessadorNoWorker(doc, modelo, csl);
        await destaquesDoTrabalho(doc);
        if (!ativo) return;
        const pronto = await motor.previa(documentoParaTypst(doc, modelo, { titulo: nomeRef.current, listas, citacoes, marcarBlocos: true }), arquivosDasImagens(doc, modelo));
        if (!ativo) return;
        posicoes.current = pronto.posicoes;
        setNumeros(pronto.numeros);
        setSvg(pronto.svg);
        contarAsDeitadas.current?.(paginasDasDeitadas(textoDe(doc), pronto.posicoes, papeisDoSvg(pronto.svg)));
        setSituacao("pronta");
        const familia = textoNoModelo(modelo, "texto", "fonte");
        const aviso = avisoDeFonte(familia, motor.fontesDoComputador, rodandoNoPrograma);
        setAvisoDaFonte(aviso);
        const dasLargas = avisoDasLargas(doc, pronto.largas);
        setLargas(dasLargas);
        if (guardarComo) {
          paraGuardar.current = { trabalho: guardarComo, svg: pronto.svg, posicoes: pronto.posicoes, numeros: pronto.numeros, avisoDaFonte: aviso, avisoDasLargas: dasLargas };
          guardarPrevia(paraGuardar.current);
        }
      } catch (e) {
        if (!ativo) return;
        const mensagem = (e as Error).message;
        setErro(mensagemDoPdfComSenha(mensagem, doc) ?? mensagem);
        setSituacao("erro");
      } finally {
        ocupado.current = false;
        setAtualizando(false);
        if (deNovo.current) {
          deNovo.current = false;
          void montarAtual.current?.();
        }
      }
    };
    montarAtual.current = montar;

    const aoMudar = () => {
      clearTimeout(relogio.current);
      relogio.current = undefined;
      if (aoMudarOTexto(automaticaRef.current) === "montar-depois-de-uma-pausa") relogio.current = setTimeout(() => {
          relogio.current = undefined;
          void montar();
        }, 700);
      else setDesatualizada(true);
    };
    mudancas.addEventListener("mudou", aoMudar);
    // Acabou de abrir: a coluna anda primeiro, e as páginas se montam depois (R18b). Antes, a leitura do trabalho inteiro caía
    // no meio do movimento, e a Prévia abria aos trancos num trabalho comprido.
    let depoisDoMovimento: ReturnType<typeof setTimeout> | undefined;
    if (acabouDeAbrir.current && podeAnimar()) depoisDoMovimento = setTimeout(() => void montarAtual.current?.(), TEMPO_DA_GAVETA_MS + 100);
    else void montar();
    return () => {
      ativo = false;
      clearTimeout(depoisDoMovimento);
      if (montarAtual.current === montar) montarAtual.current = null;
      clearTimeout(relogio.current);
      mudancas.removeEventListener("mudou", aoMudar);
    };
  }, [lerTexto, lerNorma, mudancas]);

  /** "Atualizar": refaz a prévia agora, sem esperar a pausa. */
  const atualizar = () => {
    clearTimeout(relogio.current);
    relogio.current = undefined;
    void montarAtual.current?.();
  };

  const aplicarAutomatica = (valor: boolean) => {
    if (automaticaRef.current === valor) return;
    setAutomatica(valor);
    automaticaRef.current = valor;
    if (valor) {
      // Ligou: se o texto mudou enquanto estava desligada, refaz já.
      if (desatualizada || relogio.current !== undefined) atualizar();
    } else if (relogio.current !== undefined) {
      // Desligou no meio da espera: a montagem marcada não vem mais; a prévia fica desatualizada.
      clearTimeout(relogio.current);
      relogio.current = undefined;
      setDesatualizada(true);
    }
  };
  const aplicarRef = useRef(aplicarAutomatica);
  aplicarRef.current = aplicarAutomatica;
  // A escolha também muda nas Preferências (R6h): a Prévia aberta acompanha.
  useEffect(() => ouvirPreviaAutomatica((valor) => aplicarRef.current(valor)), []);

  const escolherAutomatica = (valor: boolean) => {
    aplicarAutomatica(valor);
    escolherPreviaAutomatica(valor);
  };

  const topo = topoDaPrevia({ automatica, desatualizada, montando: atualizando });
  const atualizandoAVista = esperaDoAtualizar.visivel && entregue;
  /** No lugar do texto, com "Texto" escolhido: só a troca e o ✕ aparecem. */
  const soATroca = troca?.vista === "texto";

  return (
    <aside ref={aside} className="previa" aria-label="Prévia do PDF" data-ampliada={ampliada ?? undefined} data-no-lugar={troca ? "" : undefined} data-vista={troca?.vista}>
      <CabecalhoDaGaveta
        titulo="Prévia"
        inicio={
          troca ? (
            <span className="previa-troca">
              <EscolhaEntrePoucas rotulo="Mostrar o texto ou a Prévia" opcoes={OPCOES_DA_TROCA} valor={troca.vista} aoMudar={troca.aoMudar} />
            </span>
          ) : undefined
        }
        // O número da página dá lugar ao carregando pequeno enquanto atualiza (R4b-6).
        apoio={
          soATroca ? null : atualizandoAVista ? (
            <span className="previa-atualizando">
              <AbelhaDaEspera pronto={esperaDoAtualizar.pronto} aoTerminar={esperaDoAtualizar.terminou} />
              atualizando
            </span>
          ) : pagina.total > 0 ? (
            rotuloDaPagina(pagina.atual, pagina.total, numeros)
          ) : null
        }
        aoFechar={aoFechar}
        nomeDoFechar="Fechar a Prévia"
      >
        {/* "Atualizar ▾" (escolha do Francisco, 17/12/2026, como o "Recompilar" do Overleaf): o botão refaz agora; a setinha
            abre a janelinha com "Atualizar automaticamente". Fica em destaque quando a Prévia está desatualizada. */}
        {soATroca ? null : (
        <span className="previa-atualizar" data-destaque={topo.botaoEmDestaque ? "" : undefined}>
          <Botao altura={28} icone="atualizar" variante={topo.botaoEmDestaque ? "principal" : "comum"} disabled={topo.botaoDesligado} onClick={atualizar} data-dica="Refaz a prévia agora, com o texto como está">
            Atualizar
          </Botao>
          <BotaoDeIcone ref={ancoraDoMenu} altura={28} icone="abrir-lista" nome="Como a Prévia se atualiza" ligado={menuAberto} aria-haspopup="dialog" aria-expanded={menuAberto} onClick={() => setMenuAberto((v) => !v)} />
        </span>
        )}
        {aoAmpliar && !troca ? (
          <Botao altura={28} variante="quieto" icone={ampliada ? "reduzir" : "ampliar"} aria-pressed={!!ampliada} onClick={aoAmpliar} data-dica={ampliada ? "Volta a Prévia ao tamanho de antes" : "Mostra a página maior"}>
            {ampliada ? "Reduzir" : "Ampliar"}
          </Botao>
        ) : null}
      </CabecalhoDaGaveta>
      {menuAberto && !soATroca ? (
        <Janelinha nome="Como a Prévia se atualiza" titulo="Atualizar a Prévia" ancora={ancoraDoMenu} largura={264} aoFechar={() => setMenuAberto(false)} devolverFoco={ancoraDoMenu}>
          <div className="previa-automatica">
            <Interruptor ligado={automatica} aoMudar={escolherAutomatica}>
              Automaticamente
            </Interruptor>
            <Ajuda nome="Para que serve “Atualizar automaticamente”" frase={FRASE_DA_ATUALIZACAO} />
          </div>
        </Janelinha>
      ) : null}
      {topo.faixa && (
        <p className="previa-aviso" role="status">
          Prévia desatualizada: o texto mudou depois desta montagem. Aperte <strong>Atualizar</strong> para ver o PDF como está agora.
        </p>
      )}
      {avisoDaFonte && <p className="previa-aviso">{avisoDaFonte}</p>}
      {largas && <p className="previa-aviso">{largas}</p>}
      {situacao === "erro" && (
        <p className="previa-aviso previa-aviso--erro" role="alert">
          Não consegui montar a prévia: {erro}
        </p>
      )}
      {/* O miolo é o que rola; o alto, com os botões, fica parado. */}
      <div ref={lateral} className="previa-miolo" tabIndex={0} role="region" aria-label="Páginas da Prévia">
        {svg && entregue ? (
          // O SVG vem do motor Typst, a partir do texto do próprio trabalho.
          <div ref={caixa} className="previa-paginas" dangerouslySetInnerHTML={{ __html: partes ? partes.esqueleto : svg }} />
        ) : situacao !== "erro" ? (
          // A primeira montagem: a abelha monta a página e, quando as páginas chegam, ela vira colmeia e só então elas aparecem.
          <div className="previa-espera">
            <Escrevendo altura={48} pronto={svg !== null} aoTerminar={() => setEntregue(true)} />
            <p className="previa-espera__frase">Montando as páginas… Na primeira vez, o motor de PDF leva alguns segundos para começar.</p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
