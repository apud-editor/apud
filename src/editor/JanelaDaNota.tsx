import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { idiomaDoTexto } from "./idioma-do-texto";
import { EditorContent, useEditor, type Editor as EditorTipTap } from "@tiptap/react";
import type { EditorState } from "@tiptap/pm/state";
import type { Excecoes, NotaDeRodape } from "../documento/modelo";
import { CitacoesNoTexto, type ControleDaJanela } from "./citacoes";
import { distribuirNaNota, enterConfirmaANota, escFechaANota, tabDaJanelaDaNota, type ListasDoCampo } from "./citar-na-nota";
import { extensoesDaNota } from "./extensoes";
import type { ControleDoArroba } from "./arroba";
import type { ControleDoReconhecimento } from "./reconhecer";
import type { ControleDaEdicaoDaCitacao } from "./edicao-da-citacao";
import type { AlvosDeFora, ControleDaReferenciaCruzada } from "./referencia-cruzada";
import type { ReferenciasCruzadasNoTexto } from "./partes";
import { aoApertarEnter } from "./localizador-digitado";
import { Janelinha } from "../pecas/Janelinha";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { EscolhaEntrePoucas } from "../pecas/Escolha";
import { noPonto } from "../pecas/posicao";
import type { Ancora } from "../pecas/useFlutuar";
import { campoParaNota, notaParaCampo, oQueFazOEsc, type EstadoDaJanelaDaNota } from "./notas";
import { prenderTab } from "./foco";
import type { MudarTodos } from "./Ajustes";
import { LinhasDoEngrenagem, linhasDoEngrenagem } from "./JanelinhaDeAjustes";
import { useEdicaoDoModelo } from "./edicao-do-modelo";
import { linhasDaJanelinha, escreverSoEste, type AplicarA, type BlocoAjustavel, type Escrita } from "./janelinha";
import { ELEMENTO_DA_NOTA } from "../modelos/excecoes";
import type { TitulosDoTrabalho } from "./titulos";
import { colarDoCampo } from "./colar-no-campo";
import { fraseDoColar } from "../trazer/texto/conferencia";
import type { Conferencia } from "../trazer/texto/tradutor";
import { ListasDaConferencia } from "../telas/ConferenciaDoTexto";

/** O campo da nota aberto: o texto liga a ele a janela da citação, a janelinha de editar e o aviso do Tab (14c). */
export interface CampoDaNota {
  editor: EditorTipTap;
  citacoes: CitacoesNoTexto;
}

/** Citar dentro da nota (14c): os mesmos controles do texto, e de onde vêm o trabalho, as figuras e as tabelas. */
export interface CitarNaNota {
  /** O texto principal agora: a nota em rascunho entra nele para a citação sair como no PDF. */
  principal: () => EditorState | null;
  /** As citações do texto: o mesmo motor (e as mesmas obras, para o cartão). */
  citacoes: CitacoesNoTexto;
  janela: ControleDaJanela;
  rapido: { arroba: ControleDoArroba; reconhecimento: ControleDoReconhecimento; outraObra: ControleDoArroba; edicao: ControleDaEdicaoDaCitacao };
  listaDaReferencia: ControleDaReferenciaCruzada;
  referencias: ReferenciasCruzadasNoTexto;
  alvos: AlvosDeFora;
  /** Há obras para citar: sem isto, não há "Citar @" (e o "@" é só um @). */
  podeCitar: boolean;
  aoLigarCampo: (campo: CampoDaNota | null) => void;
}

interface Props {
  estado: EstadoDaJanelaDaNota;
  /** `painel`: depois de salvar, abre o painel completo no modo dado ("Mais opções…"). */
  aoConfirmar: (nota: NotaDeRodape, opcoes?: { painel?: AplicarA }) => void;
  aoRemover: () => void;
  aoFechar: () => void;
  /** O modelo do trabalho e "Todos os iguais": os ajustes da nota no PDF (tamanho e espaçamento). Sem isto, a janela não os mostra. */
  titulos?: TitulosDoTrabalho;
  aoMudarTodos?: MudarTodos;
  /** Citar dentro da nota (14c). Sem isto (nos testes), o campo não monta as citações na norma. */
  citar?: CitarNaNota | null;
  /** Onde a nota abre: embaixo da marca da nota (ou do cursor, numa nota nova). Sem isto, num canto de teste. */
  ancora?: Ancora;
}


/** A janela da nota de rodapé: abre pela barra "/", pelo botão "Nota de rodapé" ou ao clicar no número de uma nota. */
export default function JanelaDaNota({ estado, aoConfirmar, aoRemover, aoFechar, titulos, aoMudarTodos, citar, ancora }: Props) {
  const [erro, setErro] = useState<string | null>(null);
  // Os ajustes desta nota no PDF: "só esta" fica aqui até Salvar; "todos os iguais" vale na hora.
  const [excecoes, setExcecoes] = useState<Excecoes | undefined>(estado.nota?.excecoes ?? undefined);
  const [mudouExcecoes, setMudouExcecoes] = useState(false);
  const edicao = useEdicaoDoModelo();
  const [aplicarA, setAplicarA] = useState<AplicarA>(estado.nota?.excecoes && !edicao ? "este" : "todos");
  const [avisos, setAvisos] = useState<string[]>([]);
  const [erroDoAjuste, setErroDoAjuste] = useState<string | null>(null);
  const janela = useRef<HTMLFormElement>(null);
  const editando = estado.modo === "editar";

  const confirmarRef = useRef<() => void>(() => {});
  // A nota é uma frase (ou um trecho) com negrito, itálico, sobrescrito, citações e referências cruzadas (14c).
  // As citações saem como no PDF: a nota em rascunho entra no lugar dela no texto, montado pelo mesmo motor.
  const ligacao = useRef(citar);
  // O colar (16f-2): o que o campo aceita, pela porta de entrada; o que não veio aparece embaixo do campo.
  const [colado, setColado] = useState<Conferencia | null>(null);
  const [vendoColado, setVendoColado] = useState(false);
  const [citacoesDoCampo, extensoes] = useMemo(() => {
    const colar = colarDoCampo({
      jeito: "nota",
      aoColar: () => (c) => {
        setVendoColado(false);
        setColado(fraseDoColar(c) ? c : null);
      },
    });
    const c = ligacao.current;
    if (!c) return [null, [...extensoesDaNota(), colar]] as const;
    const guarda = new CitacoesNoTexto(c.citacoes.calcular, () => ({}), c.citacoes.referencias, distribuirNaNota(c.principal, estado));
    return [
      guarda,
      [...extensoesDaNota({ citacoes: guarda, janela: c.janela, rapido: c.rapido, titulos, referencias: c.referencias, listaDaReferencia: c.listaDaReferencia, alvos: c.alvos }), colar],
    ] as const;
    // Uma janela por nota (a chave muda a cada abertura): o campo nasce uma vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** O que está aberto por cima do campo: a lista do "@" ou do ";", a do "#" e o aviso do Tab. */
  const abertas = (): ListasDoCampo => {
    const c = ligacao.current;
    if (!c) return { arroba: false, referencia: false, reconhecimento: false };
    return {
      arroba: c.rapido.arroba.ler().aberta || c.rapido.outraObra.ler().aberta,
      referencia: c.listaDaReferencia.ler().aberta,
      reconhecimento: c.rapido.reconhecimento.ler().visivel,
    };
  };
  const campo = useEditor({
    extensions: [...extensoes],
    content: notaParaCampo(estado.nota),
    autofocus: "end",
    editorProps: {
      attributes: () => ({ class: "campo-da-nota", "aria-label": "Texto da nota de rodapé", lang: idiomaDoTexto() }),
      // Enter confirma (a nota é um parágrafo só), a não ser que seja da lista do "@" ou do "#", ou da citação selecionada.
      handleKeyDown: (view, ev) => {
        if (ev.key !== "Enter" || !enterConfirmaANota(view.state, abertas())) return false;
        // Logo depois de ", 15", o localizador fecha antes.
        aoApertarEnter(view);
        ev.preventDefault();
        confirmarRef.current();
        return true;
      },
    },
    onUpdate: () => {
      setErro(null);
      citacoesDoCampo?.agendar();
    },
  });
  const campoAgora = useRef(campo);
  campoAgora.current = campo;

  // O campo liga as citações dele e se apresenta ao texto (a janela da citação, a janelinha e o aviso do Tab agem nele).
  useEffect(() => {
    if (!campo || !citacoesDoCampo) return;
    citacoesDoCampo.ligar(campo);
    citacoesDoCampo.agendar(0);
    ligacao.current?.aoLigarCampo({ editor: campo, citacoes: citacoesDoCampo });
    return () => {
      citacoesDoCampo.ligar(null);
      ligacao.current?.aoLigarCampo(null);
    };
  }, [campo, citacoesDoCampo]);

  const confirmar = (opcoes?: { painel?: AplicarA }) => {
    if (!campo) return;
    const nota = campoParaNota(campo.getJSON());
    if (!nota) {
      setErro("Escreva o texto da nota. Para apagar a nota, use “Remover nota”.");
      return;
    }
    // Com o campo `excecoes` (mesmo vazio), a nota troca o "só esta"; sem ele, ela fica como estava.
    aoConfirmar(mudouExcecoes ? { ...nota, excecoes } : nota, opcoes);
  };
  confirmarRef.current = () => confirmar();

  useSyncExternalStore(
    titulos?.ouvir ?? (() => () => {}),
    () => titulos?.versao ?? 0,
  );
  const modelo = titulos?.modelo;
  const blocoDaNota: BlocoAjustavel = { elemento: ELEMENTO_DA_NOTA, tipo: "nota", excecoes };
  const linhasDoAjuste = modelo && titulos && editando ? linhasDaJanelinha(modelo, titulos.tipo, blocoDaNota, aplicarA) : [];
  const escolherAjuste = (escrita: Escrita) => {
    if (!modelo) return;
    if (aplicarA === "este") {
      const r = escreverSoEste(modelo, blocoDaNota, escrita);
      if (!r.ok) return setErroDoAjuste(r.erro);
      setExcecoes(r.excecoes);
      setMudouExcecoes(true);
      setErroDoAjuste(null);
      setAvisos(r.avisos);
    } else if (aoMudarTodos) {
      const r = aoMudarTodos(ELEMENTO_DA_NOTA, escrita);
      setErroDoAjuste(r.ok ? null : r.erro);
      setAvisos(r.ok ? r.avisos : []);
    }
  };

  // O Esc fecha a nota, a não ser que seja de outra coisa: a lista do "@" ou do "#", o aviso do Tab, a janela da
  // citação por cima. Ouve antes de todos (captura), para ver o que estava aberto antes de a tecla fechar.
  // Com texto escrito, o Esc guarda a nota (17e-B); "Cancelar" é que descarta.
  const escDecidido = useRef(false);
  const mudouExcecoesAgora = useRef(false);
  mudouExcecoesAgora.current = mudouExcecoes;
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      // Este Esc é decidido aqui: a janelinha não o trata de novo (nem fecha a nota por baixo da lista do "@").
      if (ev.key === "Escape") {
        escDecidido.current = true;
        setTimeout(() => (escDecidido.current = false), 0);
      }
      if (ev.key !== "Escape" || !escFechaANota(abertas(), !!janela.current?.contains(document.activeElement))) return;
      ev.preventDefault();
      const escrita = campoAgora.current ? campoParaNota(campoAgora.current.getJSON()) : null;
      if (oQueFazOEsc(escrita, estado.nota, mudouExcecoesAgora.current) === "guardar") confirmarRef.current();
      else aoFechar();
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
    // abertas() lê os controles na hora.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aoFechar]);

  // Fechar pela janelinha (✕, clique fora): o mesmo que o Esc, guarda o que foi escrito. Com a lista do "@", a
  // janela da citação ou o aviso do Tab por cima, o clique é deles e a nota fica.
  const fecharPelaJanelinha = () => {
    if (escDecidido.current) return;
    const l = abertas();
    if (l.arroba || l.referencia || l.reconhecimento || document.querySelector("#formulario-da-citacao, .janela-citacao, .aviso-citacao")) return;
    const escrita = campoAgora.current ? campoParaNota(campoAgora.current.getJSON()) : null;
    if (oQueFazOEsc(escrita, estado.nota, mudouExcecoesAgora.current) === "guardar") confirmarRef.current();
    else aoFechar();
  };
  const fecharPelaJanelinhaRef = useRef(fecharPelaJanelinha);
  fecharPelaJanelinhaRef.current = fecharPelaJanelinha;

  // O Tab dá a volta dentro da janela (mesma regra da janela da citação). Com a lista do "@" ou do "#", ou com
  // o aviso "Tab transforma em citação", ele é do campo, como no texto.
  useEffect(() => {
    const aoApertarTab = (ev: KeyboardEvent) => {
      if (ev.key !== "Tab" || ev.altKey || ev.ctrlKey || ev.metaKey || !janela.current) return;
      const deQuem = tabDaJanelaDaNota(janela.current.contains(document.activeElement), !!campoAgora.current?.view.hasFocus(), abertas());
      if (deQuem !== "andar") return;
      if (prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertarTab, true);
    return () => document.removeEventListener("keydown", aoApertarTab, true);
    // abertas() lê os controles na hora.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const botao = (rotulo: string, _atalho: string, ativo: boolean, fazer: () => void, icone: "negrito" | "italico" | "sobrescrito" | "citar") => (
    <BotaoDeIcone
      nome={rotulo}
      icone={icone}
      altura={28}
      ligado={ativo}
      // O mouse não tira o foco do campo.
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={fazer}
    />
  );

  return (
    <Janelinha nome={editando ? "Editar nota de rodapé" : "Nota de rodapé"} titulo={editando ? "Editar nota de rodapé" : "Nota de rodapé"} ancora={ancora ?? noPonto(200, 200)} largura={380} aoFechar={() => fecharPelaJanelinhaRef.current()}>
      <form
        ref={janela}
        className="janelinha-da-nota"
        onSubmit={(ev) => {
          ev.preventDefault();
          confirmar();
        }}
      >
        <div className="ferramentas-da-nota" role="toolbar" aria-label="Formatação da nota">
          {botao("Negrito", "Negrito (Ctrl+B)", !!campo?.isActive("bold"), () => campo?.chain().focus().toggleBold().run(), "negrito")}
          {botao("Itálico", "Itálico (Ctrl+I)", !!campo?.isActive("italic"), () => campo?.chain().focus().toggleItalic().run(), "italico")}
          {botao("Sobrescrito", "Sobrescrito", !!campo?.isActive("superscript"), () => campo?.chain().focus().toggleSuperscript().run(), "sobrescrito")}
          {citar?.podeCitar && botao("Citar", "Citar (@)", false, () => campo && citar.janela.abrirParaInserir("botao", campo.state.selection.to), "citar")}
        </div>
        <EditorContent editor={campo} className="area-da-nota" />
        {colado && (
          <div className="colado-no-campo" role="status">
            <p className="jn-colado">
              <span>{fraseDoColar(colado)}</span>
              <Botao variante="quieto" altura={24} aria-expanded={vendoColado} onClick={() => setVendoColado((v) => !v)}>
                {vendoColado ? "Esconder" : "Ver o que não veio"}
              </Botao>
            </p>
            {vendoColado && (
              <div className="conferencia-corpo">
                <ListasDaConferencia conferencia={colado} />
              </div>
            )}
          </div>
        )}
        {erro && (
          <p className="jn-erro" role="alert">
            {erro}
          </p>
        )}
        {linhasDoAjuste.length > 0 && (
          <div className="jn-ajustes" role="group" aria-label="Ajustes desta nota no PDF">
            <div className="jn-ajustes__topo">
              <span className="jn-rotulo">Ajustes no PDF</span>
              {/* No Editor de modelo (4b-6a), tudo muda o modelo: sem "só esta". */}
              {!edicao && (
                <EscolhaEntrePoucas
                  rotulo="Vale para"
                  opcoes={[
                    { valor: "este", rotulo: "Só este" },
                    { valor: "todos", rotulo: "Iguais" },
                  ]}
                  valor={aplicarA}
                  aoMudar={(v) => setAplicarA(v)}
                />
              )}
            </div>
            <LinhasDoEngrenagem linhas={linhasDoEngrenagem(linhasDoAjuste, blocoDaNota)} aoEscolher={(escrita) => escolherAjuste(escrita)} />
            {erroDoAjuste && (
              <p className="jn-erro" role="alert">
                {erroDoAjuste}
              </p>
            )}
            {avisos.map((a) => (
              <p key={a} className="jn-aviso" role="status">
                {a}
              </p>
            ))}
            <div className="jn-ajustes__pe">
              {excecoes && Object.keys(excecoes).length > 0 ? (
                <Botao
                  variante="quieto"
                  altura={28}
                  onClick={() => {
                    setExcecoes(undefined);
                    setMudouExcecoes(true);
                    setAvisos([]);
                    setErroDoAjuste(null);
                  }}
                >
                  Voltar ao do modelo
                </Botao>
              ) : (
                <span />
              )}
              <Botao variante="quieto" altura={28} onClick={() => confirmar({ painel: aplicarA })} data-dica="Salva a nota e abre o painel completo, com todas as opções dela.">
                Mais opções…
              </Botao>
            </div>
          </div>
        )}
        <div className="janelinha-da-nota__pe">
          {editando && (
            <Botao variante="perigoso" altura={28} onClick={aoRemover}>
              Remover nota
            </Botao>
          )}
          <span className="janelinha-da-nota__vao" />
          <Botao altura={28} onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" altura={28} type="submit">
            {editando ? "Salvar" : "Inserir nota"}
          </Botao>
        </div>
      </form>
    </Janelinha>
  );
}
