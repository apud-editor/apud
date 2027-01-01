// A janelinha do bloco "Referência da obra" (parte 5f-3b). Duas entradas:
//   - ao inserir o bloco (menu Inserir ou "/"): a busca da obra, a mesma do "@" (as
//     mais citadas primeiro); escolher a obra põe o bloco já com a referência;
//   - ao clicar na referência de um bloco que já está no texto: ver como o Apud a
//     monta, "Também na lista de referências", "Trocar a obra…" e a escrita à mão
//     ("Escrever à mão…" e "Voltar ao automático", como na lista, 5d-2).
// Tudo vale só neste bloco e fica nele (documento/tiptap.ts); o PDF sai igual
// (citacoes/lista-a-mao.ts, referenciaDoBloco). Esc fecha e volta ao texto.
// Na peça `Janelinha` (R6m-1); a lista de obras é a peça `Menu` com busca, parada dentro dela (como na citação).

import { SemObras } from "./FonteDaObra";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Referencia } from "../documento/modelo";
import { ehInstituicao } from "../documento/modelo";
import { textoDaReferencia } from "../citacoes/lista";
import { aReferenciaAMao, textoDaReferenciaAMao } from "../citacoes/a-mao-na-tela";
import { referenciaDoBloco } from "../citacoes/lista-a-mao";
import { obrasDoArroba } from "../citacoes/rapida";
import { resumoDaReferencia, vezesDasObras } from "../referencias/lista";
import { NO_DA_REFERENCIA_DA_OBRA } from "../documento/tiptap";
import { cursorDepois } from "./peca-no-texto";
import { Botao } from "../pecas/Botao";
import { Interruptor } from "../pecas/Interruptor";
import { Janelinha } from "../pecas/Janelinha";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { noPonto } from "../pecas/posicao";
import { blocoDoNo, gravarNoBlocoDaObra } from "../telas/ReferenciaDaObraNoTexto";
import { PedacosDaLista } from "../telas/ListaDeReferenciasNoTexto";
import { citacoesDoEditor } from "./arroba";
import type { ControleDaObraNoBloco, ListasNoTexto } from "./listas-no-texto";
import { Teclas } from "../pecas/Teclas";
import { guardarRascunho, trazerParaAVista, type EditorDoRascunho } from "./rascunho-da-janelinha";
import { ancoraNoTexto } from "./seguir";
import type { Ancora } from "../pecas/useFlutuar";

interface Props {
  controle: ControleDaObraNoBloco;
  listas: ListasNoTexto;
  editor: EditorTipTap | null;
  /** As obras cadastradas, lidas na hora de abrir. */
  lerReferencias?: () => Referencia[];
  /** Depois de mexer no bloco (o Editor volta o foco ao texto e refaz a conta). */
  aoFechar?: () => void;
  /** "Cadastrar uma obra", quando o trabalho não tem nenhuma (R14c). */
  aoCadastrar?: () => void;
}

export default function JanelinhaDaObraNoBloco({ controle, listas, editor, lerReferencias, aoFechar, aoCadastrar }: Props) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  if (!estado.aberta || !editor) return null;
  return <Aberta key={estado.chave} estado={estado} controle={controle} listas={listas} editor={editor} lerReferencias={lerReferencias} aoFechar={aoFechar} aoCadastrar={aoCadastrar} />;
}

/** O que a busca da lista de obras procura numa obra: todos os autores, o ano e o título. */
function textoDeBuscaDaObra(r: Referencia): string {
  const autores = r.autores.map((a) => (ehInstituicao(a) ? a.instituicao : `${a.sobrenome} ${a.prenomes ?? ""}`)).join(" ");
  return `${autores} ${r.data?.ano ?? ""} ${r.titulo}`;
}

function Aberta({ estado, controle, listas, editor, lerReferencias, aoFechar, aoCadastrar }: Props & { estado: ReturnType<ControleDaObraNoBloco["ler"]>; editor: EditorTipTap }) {
  // A janelinha se refaz com a lista (o processador pode responder de novo).
  useSyncExternalStore(listas.ouvir, listas.ler);
  // O "Continuar" do aviso "Referência não salva" volta na escrita à mão, com o texto que estava escrito (R8e).
  const [etapa, setEtapa] = useState<"ver" | "escrever" | "trocar">(estado.rascunho !== undefined ? "escrever" : estado.modo === "inserir" ? "trocar" : "ver");
  const [texto, setTexto] = useState(estado.rascunho ?? "");
  /** O texto quando a escrita começou: o que muda é o que se compara a ele. */
  const textoDeAntes = useRef<string | null>(null);
  const corpo = useRef<HTMLDivElement>(null);
  // Escolher uma obra fecha o menu da peça antes de a escolha chegar aqui: isso não é um "voltar".
  const escolheu = useRef(false);

  const no = estado.modo === "bloco" ? editor.state.doc.nodeAt(estado.pos) : null;
  const bloco = no ? blocoDoNo(no.attrs) : null;
  const pronta = bloco ? listas.pronta?.daObra[bloco.obra] : undefined;
  const { referencia, avisos } = bloco ? referenciaDoBloco(pronta, bloco, listas.pronta?.ordem) : { referencia: undefined, avisos: [] };
  const aMao = !!bloco?.aMao;

  // As obras e a contagem das citações são lidas ao abrir (a janelinha começa do zero toda vez).
  const referencias = useMemo(() => lerReferencias?.() ?? [], [lerReferencias]);

  const fechar = () => {
    controle.fechar();
    aoFechar?.();
  };

  // O bloco saiu do texto (apagado, por exemplo): a janelinha fecha.
  useEffect(() => {
    if (estado.modo === "bloco" && !no) controle.fechar();
  });

  const gravar = (parcial: Parameters<typeof gravarNoBlocoDaObra>[2]) => {
    gravarNoBlocoDaObra(editor, estado.pos, parcial);
    listas.blocoMudou();
    listas.agendar(0);
  };

  const escolher = (obra: Referencia) => {
    escolheu.current = true;
    if (estado.modo === "inserir") {
      // O bloco entra onde o cursor estava, e o cursor vai para o texto de baixo (R27o-1: selecionado, a primeira letra o apagava).
      const no = editor.schema.nodes[NO_DA_REFERENCIA_DA_OBRA].create({ obra: obra.id });
      editor.view.dispatch(cursorDepois(editor.state.tr.insert(estado.pos, no), no, estado.pos + no.nodeSize));
      editor.commands.focus();
      listas.agendar(0);
      fechar();
      return;
    }
    // Trocar a obra: o texto escrito à mão era da outra obra, e sai.
    gravar({ obra: obra.id, aMao: null });
    setEtapa("ver");
  };

  // As obras da lista: as mais citadas primeiro. A busca do menu filtra pelo autor, o ano e o título.
  const itens = useMemo<ItemDoMenu[]>(() => {
    if (etapa !== "trocar") return [];
    const vezes = vezesDasObras(citacoesDoEditor(editor.state.doc));
    return obrasDoArroba(referencias, "", vezes).map((r) => {
      const resumo = resumoDaReferencia(r);
      return { tipo: "item" as const, id: r.id, forte: resumo.autores, rotulo: `(${resumo.ano})`, detalhe: resumo.titulo, textoDeBusca: textoDeBuscaDaObra(r), aoEscolher: () => escolher(r) };
    });
    // `escolher` muda a cada desenho, mas só importa na hora do clique
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapa, referencias, editor]);

  const textoDaRef = referencia ? textoDaReferenciaAMao(referencia.pedacos) : "";
  if (textoDeAntes.current === null && etapa === "escrever") textoDeAntes.current = textoDaRef;
  /** "Salvar" (e o Enter): grava o texto escrito à mão e fecha. */
  const guardarTexto = () => {
    if (!texto.trim() || !bloco) return;
    const montada = pronta ? textoDaReferencia(pronta) : (bloco.aMao?.automatica ?? "");
    if (texto !== textoDaRef) gravar({ aMao: aReferenciaAMao(texto, montada) });
    fechar();
  };
  /** O Esc, o ✕ e o clique fora: sem gravar; na escrita à mão com o texto mudado, o rascunho e o aviso (R8e). */
  const fecharSemGravar = () => {
    controle.fechar();
    if (etapa !== "escrever" || estado.modo !== "bloco" || texto === textoDeAntes.current) return;
    const escrito = texto;
    guardarRascunho({
      tipo: "referencia",
      editor: editor as EditorDoRascunho,
      posicoes: [estado.pos],
      ainda: (doc, [p]) => doc.nodeAt(p)?.type.name === NO_DA_REFERENCIA_DA_OBRA,
      reabrir: ([p]) => {
        trazerParaAVista(editor.view, p);
        const r = editor.view.coordsAtPos(p);
        controle.abrir("bloco", p, { x: r.left, y: r.bottom + 6, acima: r.top - 6 }, escrito);
      },
    });
  };

  // Voltar da lista de obras: ao inserir, não há para onde voltar e a janelinha fecha.
  const voltarDaLista = () =>
    setTimeout(() => {
      if (escolheu.current) return;
      if (estado.modo === "inserir") fechar();
      else setEtapa("ver");
    });

  // A janelinha abre embaixo da referência (o elemento dela); ao inserir, na linha do cursor.
  const elemento = estado.modo === "bloco" ? ((editor.view.nodeDOM(estado.pos) as Element | null)?.querySelector("[data-obra-ref]") ?? null) : null;
  const [doCursor] = useState(() => editor.state.selection.from);
  const ancora = useMemo<Ancora>(() => (elemento ? { current: elemento } : estado.modo === "inserir" ? ancoraNoTexto(editor.view, doCursor) : noPonto(estado.posicao?.x ?? 200, (estado.posicao?.y ?? 206) - 6)), [elemento, estado.posicao, estado.modo, editor, doCursor]);
  const devolverFoco = useMemo(() => ({ current: editor.view.dom as HTMLElement }), [editor]);

  useEffect(() => {
    if (etapa === "escrever") document.getElementById("ro-texto-a-mao")?.focus();
    // A lista de obras entra com o foco na busca (a Janelinha dá o foco ao primeiro controle um pouco depois).
    if (etapa !== "trocar") return;
    const t = setTimeout(() => corpo.current?.querySelector<HTMLInputElement>(".ap-menu__busca input")?.focus());
    return () => clearTimeout(t);
  }, [etapa]);

  return (
    <Janelinha nome="Referência da obra" titulo="Referência da obra" aoRolar="escrever" ancora={ancora} largura={440} devolverFoco={devolverFoco} aoFechar={fecharSemGravar}>
      <div
        ref={corpo}
        className="citar-janelinha citar-da-citacao"
        onKeyDown={(ev) => {
          if (ev.key !== "Escape") return;
          // Esc na lista de obras volta à referência; nos outros lugares (a escrita à mão também, desde a R8e), a janelinha
          // mesma fecha, sem gravar.
          if (etapa === "trocar" && estado.modo === "bloco") {
            ev.preventDefault();
            ev.stopPropagation();
            setEtapa("ver");
          }
        }}
      >
        {etapa === "trocar" ? (
          referencias.length === 0 ? (
            <SemObras
              {...(aoCadastrar
                ? {
                    aoCadastrar: () => {
                      fechar();
                      aoCadastrar();
                    },
                  }
                : {})}
            />
          ) : (
            <div className="citar-troca">
              <Menu
                rotulo="Obras"
                itens={itens}
                ancora={ancora}
                aoFechar={voltarDaLista}
                busca={{ rotulo: "Buscar a obra por autor ou título" }}
                emPalco
              />
            </div>
          )
        ) : etapa === "escrever" ? (
          <div className="jx-corpo">
            <label className="jx-rotulo" htmlFor="ro-texto-a-mao">
              Texto da referência
            </label>
            <textarea
              id="ro-texto-a-mao"
              className="cx-area"
              rows={4}
              value={texto}
              onChange={(ev) => setTexto(ev.target.value)}
              onKeyDown={(ev) => {
                // A referência é um parágrafo só: o Enter salva (R8e), como nas outras janelinhas de escrever.
                if (ev.key === "Enter" && !ev.shiftKey) {
                  ev.preventDefault();
                  guardarTexto();
                }
              }}
            />
            <p className="jx-dica">Itálico: *assim*. Negrito: **assim**. Este texto vale só neste bloco e não acompanha as mudanças da obra.</p>
            <div className="jx-acoes">
              <span className="jx-acoes__fim">
                <Botao altura={28} onClick={fechar}>
                  Cancelar
                </Botao>
                <Botao variante="principal" altura={28} onClick={guardarTexto}>
                  Salvar
                </Botao>
              </span>
            </div>
            <Teclas dicas={[["Enter", "salva"], ["Esc", "fecha sem salvar"]]} />
          </div>
        ) : (
          <>
            <div className="citar-referencia citar-da-citacao__previa" aria-live="polite">
              <span className="arroba-na-norma__rotulo">{aMao ? "Escrita à mão" : "Na norma"}</span>
              <span>{referencia ? <PedacosDaLista pedacos={referencia.pedacos} /> : "A obra foi apagada."}</span>
              {referencia?.automatica && (
                <span className="citar-apoio">
                  Automático: <PedacosDaLista pedacos={referencia.automatica} />
                </span>
              )}
              {avisos.map((a) => (
                <span key={a.tipo} className="citar-apoio">
                  Atenção: {a.mensagem}
                </span>
              ))}
            </div>
            <Interruptor ligado={!!bloco?.naLista} aoMudar={(v) => gravar({ naLista: v })} data-dica="Por padrão, a obra aparece só neste bloco. Ligado, ela entra também na lista de referências do fim.">
              Também na lista de referências
            </Interruptor>
            <div className="jx-mover">
              <Botao variante="quieto" altura={28} onClick={() => setEtapa("trocar")}>
                Trocar a obra…
              </Botao>
              {referencia && (
                <Botao
                  variante="quieto"
                  altura={28}
                  onClick={() => {
                    textoDeAntes.current = textoDaReferenciaAMao(referencia.pedacos);
                    setTexto(textoDeAntes.current);
                    setEtapa("escrever");
                  }}
                >
                  {aMao ? "Mudar o texto…" : "Escrever à mão…"}
                </Botao>
              )}
              {aMao && (
                <Botao variante="quieto" altura={28} onClick={() => gravar({ aMao: null })}>
                  Voltar ao automático
                </Botao>
              )}
            </div>
          </>
        )}
      </div>
    </Janelinha>
  );
}
