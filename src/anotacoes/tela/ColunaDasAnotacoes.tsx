// A coluna Anotações do editor de trabalhos (R15d): enquanto escreve, a pessoa vê o que anotou de uma obra e põe o trecho no texto com
// um clique. Uma página por vez: a do trabalho aberto ("Neste trabalho") ou a de uma obra dele.
//
// O texto da página é o mesmo editor da aba (EditorDeBlocos), em fichas. O trabalho vem como está na tela, e não como está no arquivo.
// Nada do que se escreve aqui muda o trabalho; o único caminho para ele é o "Usar no texto".

import type { Editor } from "@tiptap/core";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { trazerParaOTrabalho } from "../../biblioteca/biblioteca";
import { novoIdDeReferencia, type Referencia } from "../../documento/referencias";
import type { ComandosDoEditor } from "../../editor/comandos";
import { jaEstaNoTexto, obrasCitadas, transcritoDeCadaObra } from "../../editor/usar-trecho";
import { avisar } from "../../pecas/Aviso";
import { Botao, BotaoDeIcone } from "../../pecas/Botao";
import Icone from "../../pecas/Icone";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { Vazio } from "../../pecas/Vazio";
import { MARCA_DO_FECHAR, MARCA_DO_FOCO_DA_PECA } from "../../telas/foco-na-peca";
import { MARCA_DO_ESC } from "../../telas/foco-dos-paineis";
import { codigoDeHoje } from "../contas";
import { nadaEscrito } from "../editor/ligacao";
import { abrirAnotarLendo } from "../lendo/principal";
import { novoCodigo, type BlocoDaAnotacao, type DonoDaPagina, type ObraDaAnotacao, type PaginaDeAnotacoes } from "../modelo";
import { blocoQueAparece } from "../mudancas";
import { letrasDoTrecho, obrasAoAlcance, textoNoTrabalho, trechoParaUsar, trechosDaPagina, type TrabalhoAberto } from "../usar";
import { AnotacaoNova, type RascunhoDaAnotacao } from "./AnotacaoNova";
import { alvoDoDono, FONTES, useAvisoDeNaoGravar, useDadosDasAnotacoes, type Fontes } from "./dados";
import { EditorDeBlocos, type ControleDoTexto, type UsoNoTexto } from "./EditorDeBlocos";
import { anotacoesParaTrazer, comAno, comPagina, letrasDe, obraDaAnotacao, obrasAnotadasDoTrabalho, paginaNaTela, quantasAnotacoes } from "./lista";
import { itemDaObra } from "./menus";
import { NaoAbriu } from "./NaoAbriu";

/** De quem é a página da coluna. */
type Pagina = { tipo: "trabalho" } | { tipo: "obra"; obra: ObraDaAnotacao };

/** O que se escreveu no "+ Anotar" e não foi salvo, com a página em que ia entrar. */
export type AnotacaoNaoSalva = RascunhoDaAnotacao & { pagina: Pagina };

/** O que a tela do trabalho pede à coluna: a página de uma obra (o ⋯ das Referências) ou a anotação que ficou sem salvar. */
export type PedidoDaColuna = { n: number } & ({ tipo: "trabalho" } | { tipo: "obra"; obra: ObraDaAnotacao } | { tipo: "continuar"; rascunho: AnotacaoNaoSalva });

interface Props {
  fontes?: Fontes;
  trabalho: TrabalhoAberto;
  /** O editor do texto do trabalho: a coluna só o lê. */
  editor: Editor | null;
  comandos: () => Pick<ComandosDoEditor, "usarTrecho" | "mostrarOndeCai" | "obraNoCursor" | "escrevendoNaNota"> | null;
  /** A obra da Biblioteca que ainda não está no trabalho entra nele, como ao citar pelo "@". */
  aoTrazer: (obra: Referencia) => void;
  pedido?: PedidoDaColuna | null;
  /** "Continuar", no aviso da anotação que não foi salva: a coluna pode já ter fechado, e quem a abre de novo é a tela. */
  aoContinuar: (rascunho: AnotacaoNaoSalva) => void;
  /** O trabalho ainda está aberto? Quem sai dele no meio de uma anotação a encontra na volta. */
  noTrabalho: () => boolean;
  aoFechar: () => void;
}

const chaveDoTrabalho = (t: TrabalhoAberto) => t.criadoEm || t.arquivo;
/** A última página vista em cada trabalho, enquanto o programa está aberto. */
const ultimas = new Map<string, Pagina>();
/** A anotação que ficou sem salvar em cada trabalho, e como tirar o aviso dela. */
const rascunhos = new Map<string, { r: AnotacaoNaoSalva; tirarOAviso: () => void }>();
/** O que ficou sem salvar neste trabalho, para continuar agora. */
function retomar(chave: string): AnotacaoNaoSalva | undefined {
  const guardado = rascunhos.get(chave);
  rascunhos.delete(chave);
  guardado?.tirarOAviso();
  return guardado?.r;
}

/** Só os testes: como se o programa tivesse acabado de abrir. */
export function esquecerAColuna() {
  ultimas.clear();
  rascunhos.clear();
}

/** Abre o pop-up "Anotar lendo" na página que a coluna mostra; sem ela, a pessoa escolhe a obra. O trabalho vai junto: o "Também em"
 * já vem com ele (R15e). */
export function anotarLendoNoTrabalho(t: TrabalhoAberto, colunaAberta: boolean) {
  const trabalho = { arquivo: t.arquivo, criadoEm: t.criadoEm, nome: t.nome };
  const onde = colunaAberta ? ultimas.get(chaveDoTrabalho(t)) : undefined;
  void abrirAnotarLendo({ alvo: !onde ? null : onde.tipo === "obra" ? { tipo: "obra", obra: onde.obra } : { tipo: "trabalho", trabalho }, trabalho });
}

const mesma = (a: Pagina, b: Pagina, deHoje: (c: string) => string) => (a.tipo === "obra" ? b.tipo === "obra" && deHoje(a.obra.codigo) === deHoje(b.obra.codigo) : b.tipo === "trabalho");

/** As anotações de outras páginas que já aparecem nesta. */
const aparecemNaPagina = (p: PaginaDeAnotacoes | null) => new Set((p?.blocos ?? []).flatMap((b) => (b.tipo === "aparece" ? [b.anotacao] : [])));

/** O texto do trabalho mudou: "No texto" se confere depois de uma pausa. */
const PAUSA = 400;

export function ColunaDasAnotacoes({ fontes = FONTES, trabalho, editor, comandos, aoTrazer, pedido = null, aoContinuar, noTrabalho, aoFechar }: Props) {
  const dados = useDadosDasAnotacoes(fontes, trabalho);
  const { loja, estado, anotacoes, biblioteca, chamar } = dados;
  const chave = chaveDoTrabalho(trabalho);
  const [aberta, setAberta] = useState<{ pagina: Pagina; vez: number; mostrar?: string } | null>(null);
  const [nova, setNova] = useState<{ inicial?: RascunhoDaAnotacao } | null>(null);
  const [menu, setMenu] = useState(false);
  const [escrevendo, setEscrevendo] = useState(false);
  const texto = useRef<ControleDoTexto>(null);
  const rolo = useRef<HTMLDivElement>(null);
  const nomeDaPagina = useRef<HTMLButtonElement>(null);
  const anotar = useRef<HTMLButtonElement>(null);
  useAvisoDeNaoGravar(loja);

  const alcance = useMemo(() => obrasAoAlcance(biblioteca, { criadoEm: trabalho.criadoEm, referencias: trabalho.referencias }), [biblioteca, trabalho.criadoEm, trabalho.referencias]);

  // ---- a página --------------------------------------------------------------------------------------------------------

  /** A obra da citação em que o cursor está; senão, a última vista neste trabalho; senão, a do trabalho. */
  const deEntrada = (): Pagina => {
    const noCursor = comandos()?.obraNoCursor();
    const r = noCursor ? trabalho.referencias.find((x) => x.id === noCursor) : undefined;
    const codigo = r && alcance.codigoDe(r);
    const o = codigo ? alcance.naBiblioteca(codigo) : undefined;
    return o ? { tipo: "obra", obra: obraDaAnotacao(o) } : (ultimas.get(chave) ?? { tipo: "trabalho" });
  };
  const [atendido, setAtendido] = useState(0);
  const pronta = estado?.tipo === "pronta" && !!biblioteca;
  let atual = aberta;
  const [ficou] = useState(() => (pedido ? undefined : rascunhos.get(chave)?.r));
  if (pronta && ((pedido && pedido.n !== atendido) || !aberta)) {
    const rascunho = pedido ? (pedido.tipo === "continuar" ? pedido.rascunho : undefined) : ficou;
    atual = { pagina: pedido?.tipo === "obra" ? { tipo: "obra", obra: pedido.obra } : pedido?.tipo === "trabalho" ? { tipo: "trabalho" } : (rascunho?.pagina ?? deEntrada()), vez: (aberta?.vez ?? 0) + 1 };
    setAberta(atual);
    if (pedido) setAtendido(pedido.n);
    // A outra página que se pediu abre sem o que se escrevia na de antes, que fica guardado (guardarOEscrito).
    if (rascunho || pedido) setNova(rascunho ? { inicial: rascunho } : null);
  }
  // O que se retomou não espera mais, nem o aviso dele.
  useEffect(() => {
    if (ficou) retomar(chave);
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const onde = atual?.pagina ?? null;
  useEffect(() => {
    if (onde) ultimas.set(chave, onde);
  }, [chave, onde]);

  const { arquivo, criadoEm, nome } = trabalho;
  const dono = useMemo((): DonoDaPagina | null => (!onde ? null : onde.tipo === "obra" ? { tipo: "obra", obra: onde.obra } : { tipo: "trabalho", criadoEm, arquivo, nome }), [onde, criadoEm, arquivo, nome]);
  // A página de um trabalho que foi copiado ou renomeado fora daqui só se reconhece com a pasta lida.
  const noLugar = onde?.tipo === "trabalho" && [...anotacoes.values()].some((p) => p.dono.tipo === "trabalho" && p.dono.arquivo === arquivo && p.dono.criadoEm === criadoEm);
  const achavel = onde?.tipo === "obra" || noLugar || dados.pastaLida;
  const alvo = dono && achavel ? alvoDoDono(dados, dono) : null;
  const pagina = alvo?.tipo === "pagina" ? (anotacoes.get(alvo.codigo) ?? null) : null;
  const problema = alvo?.tipo === "problema" ? dados.problemas.find((p) => p.arquivo === alvo.arquivo) : undefined;
  const obra = onde?.tipo === "obra" ? chamar(onde.obra) : null;
  const titulo = obra ? comAno(obra) : "Neste trabalho";
  const vazia = !pagina || nadaEscrito(pagina.blocos);

  // O editor é da página com que nasceu. Se ela passa a ser outra por fora (duas obras juntadas), ele se refaz.
  const doEditor = useRef<{ vez: number; pagina: string | null }>({ vez: 0, pagina: null });
  if (atual && alvo && doEditor.current.vez !== atual.vez) doEditor.current = { vez: atual.vez, pagina: pagina?.codigo ?? null };
  useLayoutEffect(() => {
    if (!pagina || doEditor.current.pagina === pagina.codigo) return;
    // A que nasceu pelo pop-up "Anotar lendo" (R15e): o editor passa a ser dela, sem tirar o cursor do lugar.
    if (doEditor.current.pagina === null && texto.current) {
      doEditor.current.pagina = pagina.codigo;
      texto.current.adotar(pagina.codigo);
    } else {
      setNova(null);
      setAberta((a) => a && { ...a, vez: a.vez + 1 });
    }
  }, [pagina]);

  // ---- a anotação que se escreve ------------------------------------------------------------------------------------------

  const escrita = useRef<RascunhoDaAnotacao | null>(null);
  /** A página em que se escreve: a coluna pode já estar em outra quando o que ficou se guarda. */
  const escritaEm = useRef<Pagina | null>(null);
  /** O "Salvar" e o que se trouxe com o "@" antes de a pasta ser lida: entram assim que o texto da página aparece (R17e). */
  const salvarDepois = useRef<(() => void) | null>(null);
  const trazerDepois = useRef<BlocoDaAnotacao[]>([]);
  const agora = useRef({ onde, chave, aoContinuar, noTrabalho });
  agora.current = { onde, chave, aoContinuar, noTrabalho };
  /** O bloco de escrever fechou sem salvar: o que estava nele espera, e o aviso traz de volta. */
  const guardarOEscrito = useCallback(() => {
    const r = escrita.current;
    escrita.current = null;
    salvarDepois.current = null;
    const { chave: c } = agora.current;
    const pagina = escritaEm.current ?? agora.current.onde;
    if (!r || !pagina) return;
    const guardado: AnotacaoNaoSalva = { ...r, pagina };
    const tirarOAviso = avisar({
      texto: "Anotação não salva",
      acoes: [
        {
          rotulo: "Continuar",
          aoClicar: () => {
            const dele = retomar(c);
            if (dele) agora.current.aoContinuar(dele);
          },
        },
      ],
      aoSumir: () => {
        if (rascunhos.get(c)?.r === guardado && agora.current.noTrabalho()) rascunhos.delete(c);
      },
    });
    rascunhos.set(c, { r: guardado, tirarOAviso });
  }, []);
  // Fechar a coluna, abrir outro painel no lugar dela ou sair do trabalho.
  useEffect(() => guardarOEscrito, [guardarOEscrito]);
  const fecharANova = () => {
    escrita.current = null;
    salvarDepois.current = null;
    setNova(null);
    requestAnimationFrame(() => anotar.current?.focus({ preventScroll: true }));
  };

  const ir = (p: Pagina, mostrar?: string) => {
    guardarOEscrito();
    trazerDepois.current = [];
    setNova(null);
    setAberta((a) => ({ pagina: p, vez: (a?.vez ?? 0) + 1, ...(mostrar ? { mostrar } : {}) }));
  };
  const abrirPagina = (codigo: string, bloco?: string) => {
    const d = anotacoes.get(codigo)?.dono;
    if (d?.tipo === "obra") ir({ tipo: "obra", obra: d.obra }, bloco);
    else if (d?.tipo === "trabalho") ir({ tipo: "trabalho" }, bloco);
  };
  const vez = atual?.vez;
  // A página também muda por fora ("Abrir a página", no pop-up): o que se escrevia, ou esperava a pasta, não vai para a outra (R17e).
  useLayoutEffect(
    () => () => {
      guardarOEscrito();
      trazerDepois.current = [];
    },
    [vez, guardarOEscrito],
  );
  useEffect(() => {
    if (aberta?.mostrar) texto.current?.mostrar(aberta.mostrar);
    // só ao abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez]);

  const salvar = (r: RascunhoDaAnotacao) => {
    if (!texto.current) {
      // Quem continuou escrevendo enquanto a pasta era lida salva o que está escrito agora.
      salvarDepois.current = () => escrita.current && salvar({ ...escrita.current, texto: escrita.current.texto.trim() });
      return;
    }
    const codigo = novoCodigo("a");
    const letras = [{ texto: r.texto }];
    texto.current.acrescentar(r.colado ? { codigo, tipo: "citacao", trecho: letras } : { codigo, tipo: "texto", texto: letras });
    fecharANova();
  };
  useEffect(() => {
    if (!texto.current) return;
    if (trazerDepois.current.length) {
      const naPagina = aparecemNaPagina(pagina);
      for (const b of trazerDepois.current.splice(0)) {
        if (b.tipo === "aparece" && naPagina.has(b.anotacao)) continue;
        if (b.tipo === "aparece") naPagina.add(b.anotacao);
        texto.current.acrescentar(b);
      }
    }
    salvarDepois.current?.();
  });
  const paraTrazer = useCallback(() => {
    return anotacoesParaTrazer(dados, pagina, arquivo, aparecemNaPagina(pagina));
  }, [dados, pagina, arquivo]);

  // ---- o texto do trabalho: "Usar no texto" e "No texto" ------------------------------------------------------------------

  const [transcrito, setTranscrito] = useState<ReturnType<typeof transcritoDeCadaObra>>(() => (editor && !editor.isDestroyed ? transcritoDeCadaObra(editor.state.doc) : new Map()));
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const ler = () => !editor.isDestroyed && setTranscrito(transcritoDeCadaObra(editor.state.doc));
    const aoMudar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(ler, PAUSA);
    };
    ler();
    editor.on("update", aoMudar);
    return () => {
      clearTimeout(relogio);
      editor.off("update", aoMudar);
    };
  }, [editor]);

  const uso = useRef({ comandos, aoTrazer, referencias: trabalho.referencias });
  uso.current = { comandos, aoTrazer, referencias: trabalho.referencias };
  const usoNoTexto = useMemo(
    (): UsoNoTexto => ({
      situacao: (c, o) => {
        const id = alcance.noTrabalho(o.codigo)?.id;
        if (id && jaEstaNoTexto(transcrito, id, letrasDoTrecho(c))) return "ja-esta";
        return id || alcance.naBiblioteca(o.codigo) ? "pode" : "sem-a-obra";
      },
      aoUsar: (c, o) => {
        let id = alcance.noTrabalho(o.codigo)?.id;
        if (!id) {
          const daBiblioteca = alcance.naBiblioteca(o.codigo);
          if (!daBiblioteca) return;
          const { obra: trazida, nova: ehNova } = trazerParaOTrabalho(daBiblioteca, uso.current.referencias, (existentes) => novoIdDeReferencia(existentes));
          if (ehNova) uso.current.aoTrazer(trazida);
          id = trazida.id;
        }
        uso.current.comandos()?.usarTrecho(trechoParaUsar(c, id, alcance));
      },
      aoApontar: (c) => uso.current.comandos()?.mostrarOndeCai(c && textoNoTrabalho(c.trecho)),
      // Com o campo de uma nota aberto, o clique aqui não o fecha: é nele que o trecho entra.
      aoApertar: (e) => uso.current.comandos()?.escrevendoNaNota() && e.stopPropagation(),
    }),
    [alcance, transcrito],
  );
  useEffect(() => () => uso.current.comandos()?.mostrarOndeCai(null), []);

  // ---- o menu das páginas ----------------------------------------------------------------------------------------------

  const itens = useMemo((): ItemDoMenu[] => {
    if (!menu || !onde) return [];
    const ordem = editor && !editor.isDestroyed ? obrasCitadas(editor.state.doc) : [];
    const vezDaObra = (codigo: string) => {
      const i = ordem.indexOf(alcance.noTrabalho(codigo)?.id ?? "");
      return i < 0 ? 1 : 0;
    };
    const obras = obrasAnotadasDoTrabalho(dados, arquivo).sort((x, y) => vezDaObra(x.obra.codigo) - vezDaObra(y.obra.codigo));
    const deHojeAgora = codigoDeHoje(biblioteca);
    const daObra = (p: (typeof obras)[number]["pagina"]) => (p.dono.tipo === "obra" ? p.dono.obra : null)!;
    const trecho = (id: string, letras: string, detalhe: string, comentario: string, aoEscolher: () => void): ItemDoMenu => ({
      tipo: "item",
      id,
      rotulo: letras.length > 160 ? `${letras.slice(0, 160)}…` : letras,
      detalhe,
      textoDeBusca: `${letras} ${comentario}`,
      soNaBusca: true,
      aoEscolher,
    });
    const doTrabalho = alvoDoDono(dados, { tipo: "trabalho", criadoEm, arquivo, nome });
    const trechos = [
      ...obras.flatMap(({ obra: o, pagina: p }) => trechosDaPagina(p).map(({ codigo, citacao: c }) => trecho(codigo, letrasDoTrecho(c).replace(/\s+/g, " ").trim(), comPagina(o, paginaNaTela(c.localizador)), letrasDe(c.comentario), () => ir({ tipo: "obra", obra: daObra(p) }, codigo)))),
      // Os da página do trabalho que ainda não são de nenhuma obra.
      ...trechosDaPagina(doTrabalho.tipo === "pagina" ? anotacoes.get(doTrabalho.codigo) : undefined).map(({ codigo, citacao: c }) => trecho(codigo, letrasDoTrecho(c).replace(/\s+/g, " ").trim(), "Neste trabalho", letrasDe(c.comentario), () => ir({ tipo: "trabalho" }, codigo))),
    ];
    return [
      { tipo: "item", id: "neste-trabalho", rotulo: "Neste trabalho", marcado: onde.tipo === "trabalho", aoEscolher: () => ir({ tipo: "trabalho" }) },
      ...(obras.length ? [{ tipo: "separador" as const, id: "s-obras" }] : []),
      ...obras.map(({ obra: o, pagina: p }): ItemDoMenu => ({ ...(itemDaObra(p.codigo, o, () => ir({ tipo: "obra", obra: daObra(p) })) as Extract<ItemDoMenu, { tipo: "item" }>), marcado: mesma(onde, { tipo: "obra", obra: daObra(p) }, deHojeAgora) })),
      ...(trechos.length ? [{ tipo: "grupo" as const, id: "g-trechos", rotulo: "Trechos" }, ...trechos] : []),
    ];
    // `ir` só muda o que está aberto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, onde, dados, editor, alcance, arquivo]);

  // ---- a tela --------------------------------------------------------------------------------------------------------------

  const quantas = pagina ? quantasAnotacoes(pagina) : 0;
  return (
    <section
      className="an-coluna"
      aria-label="Anotações"
      {...{ [MARCA_DO_ESC]: "" }}
      onKeyDown={(e) => {
        // Num botão da coluna, o Ctrl+Z é o da anotação, e nunca o do trabalho, que está fora daqui.
        const alvoDaTecla = e.target as Element;
        if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey || alvoDaTecla.closest("input, textarea, [contenteditable='true']")) return;
        const k = e.key.toLowerCase();
        if (k !== "z" && k !== "y") return;
        e.preventDefault();
        if (k === "y" || e.shiftKey) texto.current?.refazer();
        else texto.current?.desfazer();
      }}
    >
      <div className="gaveta-topo">
        <span className="gaveta-titulo">Anotações</span>
        {quantas ? (
          <span className="ob-g-quantas" aria-label={quantas === 1 ? "1 anotação" : `${quantas} anotações`}>
            {quantas}
          </span>
        ) : null}
        <span className="ob-g-resto" />
        <BotaoDeIcone nome="Anotar lendo" icone="anotar-lendo" altura={28} onClick={() => anotarLendoNoTrabalho(trabalho, true)} />
        <BotaoDeIcone nome="Fechar as Anotações" icone="fechar" altura={28} {...{ [MARCA_DO_FECHAR]: "" }} onClick={aoFechar} />
      </div>
      {estado?.tipo === "indisponivel" ? (
        <div className="an-coluna__parada">
          <NaoAbriu titulo="As anotações não abriram" erro={estado.erro}>
            <Botao onClick={dados.tentarDeNovo}>Tentar de novo</Botao>
          </NaoAbriu>
        </div>
      ) : onde && dono ? (
        <>
          <div className="an-coluna__alto">
            <div className="an-coluna__linha">
              <Botao ref={nomeDaPagina} variante="quieto" altura={28} aria-haspopup="menu" aria-expanded={menu} aria-label={`Página: ${titulo}`} {...{ [MARCA_DO_FOCO_DA_PECA]: "" }} onClick={() => setMenu((m) => !m)}>
                <span className="an-coluna__nome">{titulo}</span>
                <Icone nome="abrir-lista" tamanho={18} />
              </Botao>
              {nova || problema || !alvo ? null : (
                <Botao ref={anotar} altura={28} icone="novo" aria-label={obra ? `Anotar em ${obra.nome}` : "Anotar neste trabalho"} data-dica={obra ? `Anotar em ${obra.nome}` : "Anotar neste trabalho"} onClick={() => setNova({})}>
                  Anotar
                </Botao>
              )}
            </div>
            {nova && !problema ? (
              <AnotacaoNova
                key={atual!.vez}
                {...(nova.inicial ? { inicial: nova.inicial } : {})}
                aoSalvar={salvar}
                {...(onde.tipo === "trabalho" ? { paraTrazer } : {})}
                aoTrazer={(codigo) => {
                  const bloco = blocoQueAparece(loja.atual() ?? new Map(), codigo);
                  if (!bloco) return;
                  if (texto.current) texto.current.acrescentar(bloco);
                  else trazerDepois.current.push(bloco);
                }}
                aoMudar={(r) => {
                  escrita.current = r;
                  escritaEm.current = onde;
                  // Apagou tudo depois do "Salvar" que ainda esperava a pasta: não há mais o que salvar.
                  if (!r) salvarDepois.current = null;
                }}
                aoCancelar={fecharANova}
                aoFechar={() => {
                  guardarOEscrito();
                  fecharANova();
                }}
              />
            ) : null}
          </div>
          {menu ? <Menu rotulo="De quem é a página" itens={itens} ancora={nomeDaPagina} largura={338} alturaMaxima={420} busca={{ rotulo: "Buscar obra ou trecho" }} aoFechar={() => setMenu(false)} /> : null}
          <div
            ref={rolo}
            className="an-coluna__rolo"
            onFocus={() => setEscrevendo(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setEscrevendo(false)}
            onMouseDown={(e) => {
              // Clicar no vazio embaixo das fichas escreve no fim, como na aba.
              const fim = rolo.current?.querySelector(".an-texto")?.getBoundingClientRect().bottom ?? Infinity;
              if (e.button !== 0 || (vazia && !escrevendo) || e.clientY < fim || (e.target as Element).closest("button, a, input, textarea, [role=menu], [role=dialog]")) return;
              e.preventDefault();
              texto.current?.focar();
            }}
          >
            {problema ? (
              <NaoAbriu titulo="Esta página não abriu" erro={problema.erro}>
                {null}
              </NaoAbriu>
            ) : alvo ? (
              <>
                {vazia && !escrevendo ? <Vazio tamanho={64} titulo="Nenhuma anotação ainda" /> : null}
                <div hidden={vazia && !escrevendo}>
                  <EditorDeBlocos
                    key={atual!.vez}
                    ref={texto}
                    dados={dados}
                    dono={dono}
                    pagina={pagina?.codigo ?? null}
                    soCitacoes={false}
                    rolo={rolo}
                    aoNascer={(codigo) => void (doEditor.current.pagina = codigo)}
                    aoAbrirPagina={abrirPagina}
                    aoSairDasCitacoes={() => {}}
                    usoNoTexto={usoNoTexto}
                  />
                </div>
              </>
            ) : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
