import { BotaoDeIcone } from "../pecas/Botao";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Documento } from "../documento/modelo";
import { documentoParaTypst } from "../conversor/typst";
import { doProcessadorNoWorker } from "../citacoes/lista-no-worker";
import { arquivosDasImagens } from "../conversor/elementos";
import { motor } from "../conversor/motor";
import type { NormaDoTrabalho } from "../modelos/norma";
import { textoNoModelo } from "../modelos/embutidos";
import { rodandoNoPrograma } from "../arquivos/armazenamento";
import { avisoDeFonte } from "./fonte";
import { Escrevendo, AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { dividirPaginas, paginasParaMontar } from "./paginas-do-svg";
import { alturaNaPrevia, lugarDoBloco, rolagemPara, type PosicaoDoBloco } from "./acompanhar";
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
}

/** A prévia do PDF: as páginas de verdade, montadas pelo mesmo motor da exportação. */
/** O espaço entre as folhas na prévia, em pt (as medidas do desenho do Typst). */
const ESPACO = 16;

export default function Previa({ lerTexto, lerNorma, mudancas, nome, aoFechar, cursor, lerCursor }: Props) {
  const [svg, setSvg] = useState<string | null>(null);
  const [situacao, setSituacao] = useState<"montando" | "pronta" | "erro">("montando");
  const [erro, setErro] = useState("");
  const [selo, setSelo] = useState("");
  const [avisoDaFonte, setAvisoDaFonte] = useState<string | null>(null);
  /** "Atualizar sozinha": escolha do programa (como o tema), guardada neste computador. */
  const [automatica, setAutomatica] = useState(() => lerPreviaAutomatica());
  const automaticaRef = useRef(automatica);
  automaticaRef.current = automatica;
  /** O texto mudou depois da última montagem (só importa com a atualização sozinha desligada). */
  const [desatualizada, setDesatualizada] = useState(false);
  /** Há uma montagem em andamento (a de agora ou a que "Atualizar" pediu). */
  const [atualizando, setAtualizando] = useState(false);
  /** As páginas já foram mostradas: na primeira montagem, só depois de a página do carregando virar colmeia (0d-4). */
  const [entregue, setEntregue] = useState(false);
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
  const lateral = useRef<HTMLElement>(null);
  /** Onde cada bloco ficou na última montagem, e a altura de cada folha (pt). */
  const posicoes = useRef<PosicaoDoBloco[]>([]);
  const alturas = useRef<number[]>([]);
  // Trabalho grande: a tela recebe as páginas vazias e cada uma ganha o conteúdo quando chega perto de ser vista (paginas-do-svg.ts).
  const partes = useMemo(() => (svg ? dividirPaginas(svg) : null), [svg]);
  const partesRef = useRef(partes);
  partesRef.current = partes;
  const lerCursorRef = useRef(lerCursor);
  lerCursorRef.current = lerCursor;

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

  /** Rola a prévia até o bloco do cursor, se ele não estiver à vista. */
  const acompanhar = () => {
    const indice = lerCursorRef.current?.();
    const doc = caixa.current?.querySelector("svg.typst-doc");
    const painel = lateral.current;
    if (indice == null || !doc || !painel) return;
    const lugar = lugarDoBloco(posicoes.current, indice);
    if (!lugar) return;
    const largura = Number(doc.getAttribute("width")) || 1;
    const escala = doc.getBoundingClientRect().width / largura;
    const topoDoDesenho = doc.getBoundingClientRect().top - painel.getBoundingClientRect().top + painel.scrollTop;
    const alvo = topoDoDesenho + alturaNaPrevia(alturas.current, ESPACO, lugar.pagina, lugar.y) * escala;
    const destino = rolagemPara(alvo, painel.scrollTop, painel.clientHeight);
    if (destino !== null) painel.scrollTo({ top: destino, behavior: "smooth" });
  };

  // O Typst entrega as páginas coladas umas nas outras. Aqui cada página ganha
  // fundo branco e um espaço entre ela e a próxima, como folhas de papel.
  useLayoutEffect(() => {
    const doc = caixa.current?.querySelector("svg.typst-doc");
    if (!doc) return;
    const paginas = Array.from(doc.querySelectorAll<SVGGElement>(":scope > g.typst-page"));
    let y = 0;
    let largura = 0;
    alturas.current = [];
    for (const g of paginas) {
      const w = Number(g.dataset.pageWidth ?? g.getAttribute("data-page-width"));
      const h = Number(g.dataset.pageHeight ?? g.getAttribute("data-page-height"));
      g.setAttribute("transform", `translate(0, ${y})`);
      const fundo = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      fundo.setAttribute("x", "0");
      fundo.setAttribute("y", String(y));
      fundo.setAttribute("width", String(w));
      fundo.setAttribute("height", String(h));
      fundo.setAttribute("class", "folha-da-previa");
      doc.insertBefore(fundo, g);
      alturas.current.push(h);
      y += h + ESPACO;
      largura = Math.max(largura, w);
    }
    const altura = Math.max(0, y - ESPACO);
    doc.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
    doc.setAttribute("width", String(largura));
    doc.setAttribute("height", String(altura));
    montarAsVisiveis();
    acompanhar();
  }, [svg, entregue]);

  // Rolou ou mudou o tamanho: as páginas que chegaram perto ganham conteúdo.
  useEffect(() => {
    const painel = lateral.current;
    if (!painel) return;
    let quadro = 0;
    const aoRolar = () => {
      if (quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        montarAsVisiveis();
      });
    };
    painel.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar);
    return () => {
      painel.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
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

  useEffect(() => {
    let ativo = true;

    const montar = async () => {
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
      try {
        const { modelo, csl } = lerNorma.current();
        setSelo(modelo.identificacao.nome);
        const doc = ler();
        // As listas de referências vêm prontas do worker (parte 5a; 5d-1b: uma por capítulo, se o modelo pede); sem mudança nas obras, nem são montadas de novo.
        // Num estilo importado, as citações do texto também (4a-3b).
        const { listas, citacoes } = await doProcessadorNoWorker(doc, modelo, csl);
        if (!ativo) return;
        const pronto = await motor.previa(documentoParaTypst(doc, modelo, { titulo: nomeRef.current, listas, citacoes, marcarBlocos: true }), arquivosDasImagens(doc, modelo));
        if (!ativo) return;
        posicoes.current = pronto.posicoes;
        setSvg(pronto.svg);
        setSituacao("pronta");
        const familia = textoNoModelo(modelo, "texto", "fonte");
        setAvisoDaFonte(avisoDeFonte(familia, motor.fontesDoComputador, rodandoNoPrograma));
      } catch (e) {
        if (!ativo) return;
        setErro((e as Error).message);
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
    void montar();
    return () => {
      ativo = false;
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

  return (
    <aside ref={lateral} className="previa" aria-label="Prévia do PDF">
      <div className="previa-topo">
        <span className="previa-titulo">Prévia do PDF</span>
        {selo && <span className="selo-norma">{selo}</span>}
        {esperaDoAtualizar.visivel && entregue && (
          <span className="dica dica-com-favo">
            <AbelhaDaEspera pronto={esperaDoAtualizar.pronto} aoTerminar={esperaDoAtualizar.terminou} />
            atualizando
          </span>
        )}
        <span style={{ flex: 1 }} />
        <button
          type="button"
          className={`btn previa-atualizar ${topo.botaoEmDestaque ? "primario" : ""}`}
          style={{ minHeight: 32 }}
          disabled={topo.botaoDesligado}
          onClick={atualizar}
          title="Refaz a prévia agora, com o texto como está"
        >
          Atualizar
        </button>
        <BotaoDeIcone nome="Fechar a Prévia" icone="fechar" altura={28} onClick={aoFechar} />
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={automatica}
        className={`previa-chave ${automatica ? "on" : ""}`}
        onClick={() => escolherAutomatica(!automatica)}
        title="Ligada, a prévia se refaz sozinha quando você para de digitar. Desligada, só muda quando você aperta Atualizar."
      >
        <span>Atualizar sozinha</span>
        <span className="previa-tg" aria-hidden="true" />
      </button>
      {topo.faixa && (
        <p className="previa-aviso" role="status">
          Prévia desatualizada: o texto mudou depois desta montagem. Aperte <strong>Atualizar</strong> para ver o PDF como está agora.
        </p>
      )}
      {avisoDaFonte && <p className="previa-aviso">{avisoDaFonte}</p>}
      {situacao === "erro" && (
        <p className="previa-aviso erro" role="alert">
          Não consegui montar a prévia: {erro}
        </p>
      )}
      {svg && entregue ? (
        // O SVG vem do motor Typst, a partir do texto do próprio trabalho.
        <div ref={caixa} className="previa-paginas" dangerouslySetInnerHTML={{ __html: partes ? partes.esqueleto : svg }} />
      ) : situacao !== "erro" ? (
        // A primeira montagem: a abelha monta a página e, quando as páginas chegam, ela vira colmeia e só então elas aparecem.
        <div className="previa-espera">
          <Escrevendo altura={48} pronto={svg !== null} aoTerminar={() => setEntregue(true)} />
          <p className="dica">Montando as páginas… Na primeira vez, o motor de PDF leva alguns segundos para começar.</p>
        </div>
      ) : null}
    </aside>
  );
}
