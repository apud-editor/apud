// A capa e a folha de rosto na tela (etapa 3c, parte 3c-2): as peças em três
// faixas (Topo, Meio, Pé), cada uma com a alça ⋮⋮ e o ⚙, como os blocos do
// texto (decisão 16). A conta de tudo está em pecas.ts e abertura.ts (testadas);
// aqui só se desenha e se acompanha o mouse.
//
// - Arrastar pela alça: apertar, mover, soltar; a linha cobalto mostra onde a
//   peça cai (também numa faixa vazia); Esc cancela. Com a alça em foco, as
//   setas ↑ ↓ movem a peça (passando de uma faixa para a outra).
// - O ⚙ da peça: "Todos os iguais" (as escolhas do trabalho, nas duas folhas)
//   ou "Só esta" (a exceção da peça); mudar de lugar, escrever diferente só
//   aqui, voltar ao do modelo e apagar.
// - "+ Peça" e "+ Texto" em cada faixa, ao passar o mouse na folha.
// - Ctrl+Z e Ctrl+Y, com o foco na folha (fora de um campo), desfazem e refazem
//   a arrumação (só as faixas; o texto dos outros blocos não volta).
//
// A página de título da APA continua numa faixa só, sem alça (parte 3h).

import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent as MouseDoReact } from "react";
import { FAIXAS, type DadosDoTrabalho, type FaixasDaFolha, type FolhaMontada, type Imagem, type NomeDaFaixa, type PecaDaFolha } from "../documento/modelo";
import { elementoDaPeca, linhasDoDado } from "../conversor/pecas";
import { JanelinhaDoBloco, type MudarTodos } from "../editor/Ajustes";
import { Icone } from "../editor/icones";
import { enderecoDaImagem, ImagemRecusada, lerImagemDoArquivo, TIPOS_ACEITOS, type ImagensNoEditor } from "../editor/imagens";
import type { AplicarA, Escrita } from "../editor/janelinha";
import type { ModeloResolvido } from "../modelos/tipos";
import { faixasDaFolha, mudarPeca, type FolhaComPecas, type Peca } from "./abertura";
import {
  alturaDaLinhaNaFolha,
  apagarPeca,
  camposQueFaltam,
  copiaDasFaixas,
  ehFolhaEmFaixas,
  escreverNaPeca,
  escreverSoEstaPeca,
  excecoesDaPeca,
  lacunaAoMoverPeca,
  lacunaDaSolturaNaFolha,
  lacunaNaFaixa,
  linhasDaPeca,
  lugarDepoisDeMover,
  moverPeca,
  nomeDaPeca,
  nomeDoCampo,
  origemDaPeca,
  pecaFicaNoMesmoLugar,
  pecaSemExcecoes,
  porPeca,
  temLogo,
  trocarPeca,
  voltarAoDado,
  type FaixaMedida,
  type LacunaDaPeca,
  type LugarDaPeca,
} from "./pecas";

/** Muda as faixas da folha: recebe uma cópia das que valem e devolve as novas (null: nada muda). `depois`: a peça que fica em foco. */
export type Arrumar = (fazer: (faixas: FaixasDaFolha) => FaixasDaFolha | null, depois?: Foco) => void;

/** O que pegar o foco depois de uma mudança. */
export interface Foco {
  lugar: LugarDaPeca;
  alvo: "alca" | "peca" | "editar";
}

interface Props {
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
  aoDesfazer: () => void;
  aoRefazer: () => void;
  /** As imagens do trabalho (as mesmas das figuras): a logo é guardada ali. */
  imagens: ImagensNoEditor;
  /** A imagem da logo do trabalho, se a outra folha já tem: "+ Logo" a usa sem perguntar de novo. */
  logoDoTrabalho?: string;
  /** "Trocar a imagem" no ⚙ da logo: a imagem nova vale nas duas folhas. */
  aoTrocarLogo: (imagem: string) => void;
}

/**
 * Abre a janela de escolher arquivo e lê a imagem como a figura lê (o mesmo
 * jeito de reduzir foto grande e de guardar). Null se a pessoa desistiu.
 * A janela só abre por um clique da pessoa (regra do navegador), e é o caso.
 */
function escolherImagem(): Promise<Imagem | null> {
  return new Promise((resolver, recusar) => {
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = TIPOS_ACEITOS;
    campo.onchange = () => {
      const arquivo = campo.files?.[0];
      if (!arquivo) return resolver(null);
      lerImagemDoArquivo(arquivo).then(resolver, recusar);
    };
    campo.oncancel = () => resolver(null);
    campo.click();
  });
}

const chaveDoLugar = (l: LugarDaPeca) => `${l.faixa}-${l.indice}`;
const mesmoLugar = (a: LugarDaPeca | null | undefined, b: LugarDaPeca | null | undefined) => !!a && !!b && a.faixa === b.faixa && a.indice === b.indice;
const DE_UMA: Record<NomeDaFaixa, string> = { topo: "o Topo", meio: "o Meio", pe: "o Pé" };
const NOME_DA_FAIXA: Record<NomeDaFaixa, string> = { topo: "Topo", meio: "Meio", pe: "Pé" };

interface Arrasto {
  de: LugarDaPeca;
  linha: { top: number; left: number; largura: number } | null;
}

export default function FolhaEmFaixas(p: Props) {
  const { tipo, bloco, dados, modelo } = p;
  const faixas = faixasDaFolha(tipo, dados, modelo, p.semIdentificacao, bloco.faixas);
  const arrumavel = ehFolhaEmFaixas(tipo);
  const folha = useRef<HTMLDivElement>(null);
  const [ajustesDe, setAjustesDe] = useState<LugarDaPeca | null>(null);
  const [editarSoAqui, setEditarSoAqui] = useState<LugarDaPeca | null>(null);
  const [arrasto, setArrasto] = useState<Arrasto | null>(null);
  const focar = useRef<Foco | null>(null);
  const [problemaDaLogo, setProblemaDaLogo] = useState<string | null>(null);
  const [lendoLogo, setLendoLogo] = useState(false);

  // As faixas como estão no documento (para o ⚙ e o "+ Peça").
  const noDocumento = arrumavel ? copiaDasFaixas(modelo, tipo, bloco.faixas) : null;
  const pecaEm = (l: LugarDaPeca): PecaDaFolha | undefined => noDocumento?.[l.faixa][l.indice];

  const arrumar: Arrumar = (fazer, depois) => {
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
    if (f.alvo === "alca") lugar.querySelector<HTMLElement>(".ab-alca")?.focus();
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
    setLendoLogo(true);
    try {
      const imagem = await escolherImagem();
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
  const porLogo = async (faixa: NomeDaFaixa) => {
    const imagem = p.logoDoTrabalho ?? (await lerLogo());
    if (!imagem) return;
    // A logo entra no começo da faixa (o lugar de costume: no alto, antes do nome da instituição).
    const lugar = { faixa, indice: 0 };
    arrumar((fx) => porPeca(fx, faixa, { tipo: "logo", imagem }, 0).faixas, { lugar, alvo: "peca" });
  };
  const trocarLogo = async () => {
    const imagem = await lerLogo();
    if (imagem) p.aoTrocarLogo(imagem);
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
      setArrasto({ de, linha: { top: altura - rf.top, left: pecas ? pecas.left - rf.left + margem : 0, largura: pecas ? pecas.width - margem : rf.width } });
    };
    const rolar = () => {
      if (rolavel) {
        const r = rolavel.getBoundingClientRect();
        const passo = y < r.top + 48 ? -Math.ceil((r.top + 48 - y) / 4) : y > r.bottom - 48 ? Math.ceil((y - (r.bottom - 48)) / 4) : 0;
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
        document.body.classList.add("arrastando-bloco");
        quadro = requestAnimationFrame(rolar);
      }
      atualizar();
    };
    const terminar = (aplicar: boolean) => {
      document.removeEventListener("mousemove", aoMover);
      document.removeEventListener("mouseup", aoSoltar);
      document.removeEventListener("keydown", aoApertar, true);
      cancelAnimationFrame(quadro);
      document.body.classList.remove("arrastando-bloco");
      encerrar.current = null;
      setArrasto(null);
      if (!comecou) {
        // Um clique na alça, sem arrastar: o foco fica na alça (as setas movem).
        el.querySelector<HTMLElement>(`[data-lugar="${chaveDoLugar(de)}"] .ab-alca`)?.focus();
        return;
      }
      if (aplicar && lacuna) moverPara(de, lacuna);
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
      {faixas.map((f) => (
        <div key={f.nome} className={`ab-faixa ${f.pecas.length ? "" : "vazia"}`} data-faixa={f.chave}>
          <span className="ab-faixa-nome">{f.nome}</span>
          <div className="ab-pecas">
            {f.pecas.map((peca, i) => {
              const lugar = peca.lugar;
              if (!lugar || !arrumavel) return <PecaNaTela key={peca.campo ?? i} peca={peca} dados={dados} aoMudarDados={p.aoMudarDados} />;
              const original = pecaEm(lugar)!;
              return (
                <div
                  key={chaveDoLugar(lugar)}
                  className={`ab-peca-lugar ${mesmoLugar(ajustesDe, lugar) ? "com-ajustes" : ""} ${mesmoLugar(arrasto?.de, lugar) ? "arrastada" : ""}`}
                  data-lugar={chaveDoLugar(lugar)}
                >
                  <span className="ab-peca-margem">
                    <button
                      type="button"
                      className="ab-alca"
                      aria-label={`Arrastar a peça ${peca.rotulo} para outro lugar`}
                      title="Arraste para mudar de lugar (também para outra faixa). Com a alça em foco, as setas ↑ e ↓ movem."
                      onMouseDown={(ev) => iniciarArrasto(lugar, ev)}
                      onKeyDown={(ev) => {
                        if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
                        ev.preventDefault();
                        moverPara(lugar, noDocumento && lacunaAoMoverPeca(noDocumento, lugar, ev.key === "ArrowUp" ? "cima" : "baixo"));
                      }}
                    >
                      <Icone nome="alca" tamanho={15} />
                    </button>
                    <button
                      type="button"
                      className="ab-peca-engrenagem"
                      aria-label={`Ajustes da peça ${peca.rotulo}`}
                      aria-expanded={mesmoLugar(ajustesDe, lugar)}
                      title={`Ajustes da peça ${peca.rotulo}`}
                      onClick={() => setAjustesDe(mesmoLugar(ajustesDe, lugar) ? null : lugar)}
                    >
                      <Icone nome="engrenagem" tamanho={15} />
                    </button>
                  </span>
                  <PecaNaTela
                    peca={peca}
                    dados={dados}
                    aoMudarDados={p.aoMudarDados}
                    aoEscrever={(texto) => {
                      const nova = escreverNaPeca(original, texto);
                      arrumar((fx) => (nova ? trocarPeca(fx, lugar, nova) : apagarPeca(fx, lugar)), nova ? { lugar, alvo: "peca" } : undefined);
                    }}
                    soAqui={mesmoLugar(editarSoAqui, lugar) && original.tipo === "dado" ? linhasDoDado(original.campo, dados, modelo).join("\n") : undefined}
                    aoAbrirAjustes={() => setAjustesDe(lugar)}
                    imagem={peca.tipo === "logo" && peca.imagem ? (p.imagens.buscar(peca.imagem) ?? null) : undefined}
                    aoFimDoSoAqui={() => setEditarSoAqui(null)}
                    abrirAgora={focar.current?.alvo === "editar" && mesmoLugar(focar.current.lugar, lugar)}
                  />
                  {mesmoLugar(ajustesDe, lugar) && noDocumento && (
                    <AjustesDaPeca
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
                      aoTrocarImagem={trocarLogo}
                      lendoImagem={lendoLogo}
                    />
                  )}
                </div>
              );
            })}
            {arrumavel && noDocumento && f.chave && (
              <AcoesDaFaixa
                faixa={f.chave}
                vazia={!f.pecas.length}
                faltam={camposQueFaltam(noDocumento)}
                logo={temLogo(noDocumento) ? null : { mesmaDaOutraFolha: !!p.logoDoTrabalho, lendo: lendoLogo, aoPor: () => void porLogo(f.chave!) }}
                aoPor={(peca) => {
                  const lugar = { faixa: f.chave!, indice: noDocumento[f.chave!].length };
                  // Um dado ainda vazio no trabalho já abre o campo, para preencher.
                  const vazio = peca.tipo === "dado" && !linhasDoDado(peca.campo, dados, modelo).length;
                  arrumar((fx) => porPeca(fx, f.chave!, peca).faixas, { lugar, alvo: vazio ? "editar" : "peca" });
                }}
              />
            )}
          </div>
        </div>
      ))}
      {problemaDaLogo && (
        <p className="erro-campo ab-problema-logo" role="alert">
          {problemaDaLogo}
        </p>
      )}
      {arrasto?.linha && <div className="linha-de-soltura" aria-hidden="true" style={{ top: arrasto.linha.top, left: arrasto.linha.left, width: arrasto.linha.largura }} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// "+ Peça" e "+ Texto" no fim de cada faixa

interface LogoNaFaixa {
  /** A outra folha já tem logo: "+ Logo" usa a mesma imagem, sem abrir a janela de arquivo. */
  mesmaDaOutraFolha: boolean;
  lendo: boolean;
  aoPor: () => void;
}

function AcoesDaFaixa({
  faixa,
  vazia,
  faltam,
  aoPor,
  logo,
}: {
  faixa: NomeDaFaixa;
  vazia: boolean;
  faltam: ReturnType<typeof camposQueFaltam>;
  aoPor: (p: PecaDaFolha) => void;
  /** Null: a folha já tem logo (uma por folha). */
  logo: LogoNaFaixa | null;
}) {
  const [menu, setMenu] = useState(false);
  const [novoTexto, setNovoTexto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!menu) return;
    const fora = (ev: MouseEvent) => {
      if (!caixa.current?.contains(ev.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", fora);
    caixa.current?.querySelector<HTMLElement>(".ab-opcao")?.focus();
    return () => document.removeEventListener("mousedown", fora);
  }, [menu]);

  const andar = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      setMenu(false);
      caixa.current?.querySelector<HTMLElement>(".ab-mais-peca")?.focus();
      return;
    }
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    const itens = Array.from(caixa.current?.querySelectorAll<HTMLElement>(".ab-opcao") ?? []);
    const atual = itens.indexOf(document.activeElement as HTMLElement);
    itens[(atual + (ev.key === "ArrowDown" ? 1 : -1) + itens.length) % itens.length]?.focus();
  };

  return (
    <>
      {novoTexto && (
        <PecaNaTela
          peca={{ tipo: "texto", rotulo: "Texto a mais", valor: "", editavel: "", linhas: true, dica: "Só nesta folha (o programa de pós-graduação, o volume…)." }}
          dados={{} as DadosDoTrabalho}
          aoMudarDados={() => undefined}
          abrirAgora
          aoEscrever={(t) => {
            setNovoTexto(false);
            const nova = escreverNaPeca({ tipo: "texto", texto: "" }, t);
            if (nova) aoPor(nova);
          }}
          aoFimDoSoAqui={() => setNovoTexto(false)}
        />
      )}
      <div className={`ab-faixa-acoes ${vazia ? "vazia" : ""}`} ref={caixa}>
        {vazia && !novoTexto && <span className="ab-faixa-vazia">Nenhuma peça em {DE_UMA[faixa]}.</span>}
        <button
          type="button"
          className="ab-mais-peca"
          aria-expanded={menu}
          aria-controls={menu ? id : undefined}
          disabled={!faltam.length}
          title={faltam.length ? "Põe nesta faixa um dado do trabalho que a folha ainda não tem" : "Todos os dados do trabalho já estão nesta folha"}
          onClick={() => setMenu(!menu)}
        >
          <Icone nome="mais" tamanho={13} /> Peça
        </button>
        <button type="button" className="ab-mais-peca" title="Um texto só nesta folha (o programa de pós-graduação, o volume…)" onClick={() => setNovoTexto(true)}>
          <Icone nome="mais" tamanho={13} /> Texto
        </button>
        {logo && (
          <button
            type="button"
            className="ab-mais-peca"
            disabled={logo.lendo}
            title={
              logo.mesmaDaOutraFolha
                ? "Põe nesta faixa a logo do trabalho (a mesma imagem da outra folha)"
                : "Escolhe a imagem da logo no computador (PNG, JPEG, GIF, WebP ou SVG). Ela fica guardada no trabalho e vale para a capa e a folha de rosto."
            }
            onClick={logo.aoPor}
          >
            <Icone nome="mais" tamanho={13} /> {logo.lendo ? "Lendo a imagem…" : "Logo"}
          </button>
        )}
        {menu && (
          <div id={id} className="ab-opcoes ab-opcoes-peca" role="menu" aria-label={`Pôr uma peça em ${DE_UMA[faixa]}`} onKeyDown={andar}>
            {faltam.map((c) => (
              <button
                key={c}
                type="button"
                role="menuitem"
                className="ab-opcao"
                onClick={() => {
                  setMenu(false);
                  aoPor({ tipo: "dado", campo: c });
                }}
              >
                <span>{nomeDoCampo(c)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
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
}

export function PecaNaTela({ peca, dados, aoMudarDados, aoEscrever, soAqui, aoFimDoSoAqui, aoAbrirAjustes, abrirAgora, imagem }: PropsDaPeca) {
  const [editando, setEditando] = useState<false | "dado" | "peca">(abrirAgora ? (peca.tipo === "dado" && !peca.soAqui ? "dado" : "peca") : false);
  const [texto, setTexto] = useState(peca.editavel);
  const [erro, setErro] = useState<string | null>(null);
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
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
  const abrir = () => {
    if (peca.tipo === "logo") return aoAbrirAjustes?.();
    inicial.current = peca.editavel;
    setTexto(peca.editavel);
    setErro(null);
    setEditando(modo());
  };
  const fechar = (voltarFoco = true) => {
    setEditando(false);
    setErro(null);
    aoFimDoSoAqui?.();
    if (voltarFoco) requestAnimationFrame(() => botao.current?.focus());
  };
  const guardar = (voltarFoco = true) => {
    if (texto === inicial.current) return fechar(voltarFoco);
    if (editando === "peca") {
      fechar(voltarFoco);
      aoEscrever?.(texto);
      return;
    }
    const r = mudarPeca(dados, peca.campo!, texto);
    if (!r.ok) return setErro(r.erro);
    aoMudarDados(r.dados);
    fechar(voltarFoco);
  };

  if (!editando) {
    const vazio = !peca.valor && peca.tipo !== "logo";
    return (
      <button
        ref={botao}
        type="button"
        className={`ab-peca ${vazio ? "vazia" : ""} ${peca.tipo === "logo" ? "logo" : ""}`}
        onClick={abrir}
        title={peca.tipo === "logo" ? "Abre os ajustes da logo" : "Clique para editar"}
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
          ) : (
            peca.valor
          )}
          {peca.montada && !vazio && <span className="ab-peca-nota"> (montada pelo Apud)</span>}
          {peca.escondido && <span className="ab-peca-nota"> (não sai no PDF: versão sem identificação)</span>}
          {peca.soAqui && <span className="ab-selo-peca" title="Escrito diferente só nesta folha: o dado do trabalho não muda.">só nesta folha</span>}
          {peca.excecoes?.length ? (
            <span className="ab-selo-peca excecao" title={`Só nesta peça: ${peca.excecoes.join(", ")}`}>
              Exceção
            </span>
          ) : null}
        </span>
      </button>
    );
  }

  const teclas = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      fechar();
    } else if (ev.key === "Enter" && (!(peca.linhas || editando === "peca") || ev.ctrlKey)) {
      ev.preventDefault();
      guardar();
    }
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
  };
  const explicacao =
    editando === "peca"
      ? peca.tipo === "texto"
        ? "Só nesta folha. Em branco, a peça sai."
        : "Escrito só nesta folha: o dado do trabalho não muda. Em branco, volta ao dado."
      : `${peca.dica ? `${peca.dica} ` : ""}É um dado do trabalho: muda em todas as folhas e nas Configurações › Dados.`;
  return (
    <div className="ab-peca editando">
      <label className="ab-peca-rotulo" htmlFor={id}>
        {peca.rotulo}
      </label>
      {varias ? (
        <textarea
          {...comum}
          rows={peca.campo === "natureza" ? 3 : Math.max(2, texto.split("\n").length)}
          placeholder={peca.campo === "natureza" && editando === "dado" ? peca.valor : undefined}
          onChange={(e) => setTexto(e.target.value)}
        />
      ) : peca.campo === "dataDeEntrega" ? (
        <input {...comum} type="date" onChange={(e) => setTexto(e.target.value)} />
      ) : (
        <input {...comum} autoComplete="off" inputMode={peca.campo === "ano" ? "numeric" : undefined} onChange={(e) => setTexto(e.target.value)} />
      )}
      <span id={`${id}-dica`} className={erro ? "erro-campo" : "dica"} role={erro ? "alert" : undefined}>
        {erro ?? `${explicacao} ${varias ? "Ctrl+Enter guarda" : "Enter guarda"}, Esc desiste.`}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// O ⚙ da peça

interface PropsDosAjustes {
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
  const [aplicarA, setAplicarA] = useState<AplicarA>(p.peca.excecoes ? "este" : "todos");
  const [avisos, setAvisos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const { aoFechar } = p;

  useEffect(() => {
    const fora = (ev: MouseEvent) => {
      const alvo = ev.target as Element | null;
      if (!caixa.current?.contains(alvo) && !alvo?.closest?.(".ab-peca-engrenagem")) aoFechar();
    };
    // Esc fecha mesmo com o foco fora da janelinha (na peça, por exemplo); o foco volta ao ⚙ da peça.
    const esc = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      ev.preventDefault();
      const engrenagem = caixa.current?.closest(".ab-peca-lugar")?.querySelector<HTMLElement>(".ab-peca-engrenagem");
      aoFechar();
      engrenagem?.focus();
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    caixa.current?.scrollIntoView?.({ block: "nearest" });
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aoFechar]);

  const escolher = (escrita: Escrita) => {
    setErro(null);
    if (aplicarA === "este") {
      const r = escreverSoEstaPeca(p.modelo, p.peca, escrita);
      if (!r.ok) return setErro(r.erro);
      setAvisos(r.avisos);
      p.aoTrocar(r.peca);
      return;
    }
    if (!p.aoMudarTodos) return;
    const r = p.aoMudarTodos(elementoDaPeca(p.peca), escrita);
    if (!r.ok) return setErro(r.erro);
    setAvisos(r.avisos);
  };

  const cima = lacunaAoMoverPeca(p.faixas, p.lugar, "cima");
  const baixo = lacunaAoMoverPeca(p.faixas, p.lugar, "baixo");
  const dado = p.peca.tipo === "dado";
  const escritoAqui = dado && p.peca.tipo === "dado" && p.peca.texto !== undefined;

  return (
    <div ref={caixa} className="ab-janelinha-peca">
      <JanelinhaDoBloco
        nome={`${nomeDaPeca(p.peca)}${p.nome !== nomeDaPeca(p.peca) ? ` (${p.nome})` : ""}`}
        origem={origemDaPeca(p.modelo, p.peca, aplicarA, p.nomeDoModelo)}
        linhas={linhasDaPeca(p.modelo, p.peca, aplicarA)}
        aplicarA={aplicarA}
        excecoes={excecoesDaPeca(p.peca)}
        avisos={avisos}
        erro={erro}
        aoMudarAplicarA={(a) => {
          setAplicarA(a);
          setAvisos([]);
          setErro(null);
        }}
        aoEscolher={escolher}
        aoMaisOpcoes={p.aoMaisOpcoes && (() => {
          p.aoMaisOpcoes!(aplicarA);
          aoFechar();
        })}
        aoVoltar={() => {
          setAvisos([]);
          p.aoTrocar(pecaSemExcecoes(p.peca));
        }}
        aoFechar={aoFechar}
        podeMover={{ cima: !!cima, baixo: !!baixo }}
        aoMover={(sentido) => p.aoMover(sentido === "cima" ? cima : baixo)}
        soEste={{ rotulo: "Só esta", marca: " · só nesta", soNeste: "só esta" }}
        outrosLugares={
          <div className="ab-mover-faixa">
            <p className="janelinha-rotulo">Mover para a faixa</p>
            <div className="janelinha-seg" role="group" aria-label="Mover para a faixa">
              {FAIXAS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={f === p.lugar.faixa ? "on" : ""}
                  aria-pressed={f === p.lugar.faixa}
                  aria-label={`Mover para ${DE_UMA[f]}`}
                  onClick={() => p.aoMover(lacunaNaFaixa(p.faixas, p.lugar, f))}
                >
                  {NOME_DA_FAIXA[f]}
                </button>
              ))}
            </div>
          </div>
        }
        classe="janelinha-da-peca"
        extras={
          <div className="janelinha-mover ab-peca-extras">
            {dado && !escritoAqui && (
              <button type="button" className="btn" onClick={p.aoEscreverSoAqui} title="O texto passa a ser só desta folha; o dado do trabalho não muda">
                Escrever diferente só aqui
              </button>
            )}
            {escritoAqui && (
              <button type="button" className="btn" onClick={p.aoVoltarAoDado} title="A peça volta a mostrar o dado do trabalho">
                Voltar ao dado do trabalho
              </button>
            )}
            {p.peca.tipo === "logo" && (
              <button type="button" className="btn" disabled={p.lendoImagem} onClick={p.aoTrocarImagem} title="Escolhe outra imagem; ela vale para a capa e a folha de rosto">
                {p.lendoImagem ? "Lendo a imagem…" : "Trocar a imagem…"}
              </button>
            )}
            <button type="button" className="btn" onClick={p.aoApagar} title={dado ? "A peça sai desta folha; o dado continua nas Configurações › Dados" : "A peça sai desta folha"}>
              Apagar a peça
            </button>
          </div>
        }
      />
    </div>
  );
}
