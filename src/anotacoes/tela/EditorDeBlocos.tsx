// O texto de uma página de anotações na tela (R15c): o editor de blocos ligado à loja, com o que abre em volta dele. Cada página
// tem o seu: quem o usa o remonta (`key`) ao trocar de página, e o Ctrl+Z começa vazio.

import { Extension } from "@tiptap/core";
import { Selection, TextSelection } from "@tiptap/pm/state";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState, type Ref, type RefObject } from "react";
import { destaqueDosBlocos } from "../../editor/destaque";
import type { Localizador } from "../../documento/referencias";
import { avisar } from "../../pecas/Aviso";
import { Menu, type ItemDoMenu } from "../../pecas/Menu";
import { ondeAparecem, paginaDoTrabalho, trabalhosEmQueAparece } from "../contas";
import { blocosDeCima } from "../editor/codigos";
import { blocoDoCodigo, comentar, irParaALinhaDeBaixo, tirarOsBlocos } from "../editor/comandos";
import { blocoDoNo, noDoBloco } from "../editor/conversao";
import { opcoesDoEditor } from "../editor/criar";
import { criarODesenho, editarALinha, refazerODesenho, type LinhaDaCitacao } from "../editor/desenho";
import { ligarALoja, type Ligacao } from "../editor/ligacao";
import type { DonoDaPagina, ObraDaAnotacao } from "../modelo";
import { comAnotacaoNoTrabalho, ondeMora, semAnotacaoNoTrabalho } from "../mudancas";
import { BarraDeSelecao } from "./BarraDeSelecao";
import { donoDoTrabalho, type DadosDasAnotacoes } from "./dados";
import { EdicaoDaLinha, type DepoisDaEdicao } from "./EdicaoDaLinha";
import { ListaNoTexto } from "./ListaNoTexto";
import { comAno, comPagina, ehAnotacao, obraDaAnotacao, paginaNaTela } from "./lista";
import { Margem } from "./Margem";

export interface ControleDoTexto {
  focar(): void;
  /** O bloco fica à vista, com o cursor nele. */
  irAoBloco(codigo: string): void;
  adotar(pagina: string): void;
}

interface Props {
  dados: DadosDasAnotacoes;
  dono: DonoDaPagina;
  /** Nula enquanto a página não nasceu. */
  pagina: string | null;
  soCitacoes: boolean;
  /** Quem rola a página, e a altura da barra parada em cima dela. */
  rolo: RefObject<HTMLElement | null>;
  aoNascer: (pagina: string) => void;
  aoAbrirPagina: (pagina: string, bloco?: string) => void;
  /** O cursor foi para um bloco que "Só citações" esconde. */
  aoSairDasCitacoes: () => void;
  ref?: Ref<ControleDoTexto>;
}

export function EditorDeBlocos({ dados, dono, pagina, soCitacoes, rolo, aoNascer, aoAbrirPagina, aoSairDasCitacoes, ref }: Props) {
  const { loja } = dados;
  const doTrabalho = dono.tipo === "trabalho";
  const folha = useRef<HTMLDivElement>(null);
  const teclas = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const [edicao, setEdicao] = useState<{ codigo: string; el: HTMLElement } | null>(null);
  const [ondeEsta, setOndeEsta] = useState<{ itens: ItemDoMenu[]; ancora: { left: number; right: number; top: number; bottom: number } } | null>(null);
  // O editor nasce uma vez; o que ele chama lê sempre a tela de agora.
  const agora = useRef({ dados, dono, pagina, aoNascer, aoAbrirPagina, aoSairDasCitacoes, soCitacoes });
  agora.current = { dados, dono, pagina, aoNascer, aoAbrirPagina, aoSairDasCitacoes, soCitacoes };

  const editor = useEditor(
    {
      ...opcoesDoEditor({
        loja,
        dono,
        blocos: (pagina && loja.atual()?.get(pagina)?.blocos) || [],
        teclado: {
          irParaAMarca: (codigo, soSeFalta) => {
            const b = blocoDoCodigo(editorAgora.current!.state.doc, codigo);
            if (!b || (soSeFalta && b.no.attrs.localizador && (!doTrabalho || b.no.attrs.obra))) return false;
            editarALinha(editorAgora.current!.view, codigo);
            return true;
          },
        },
        mais: [
          destaqueDosBlocos,
          criarODesenho({
            comArroba: doTrabalho,
            dica: doTrabalho ? "Escreva, ou digite @ para trazer uma anotação" : "Escreva ou digite /",
            linhaDaCitacao: (no): LinhaDaCitacao => {
              const { dados: d } = agora.current;
              const obra = no.attrs.obra as ObraDaAnotacao | null;
              const trabalhos = doTrabalho ? [] : trabalhosEmQueAparece(d.anotacoes, no.attrs.codigo as string, d.trabalhos ?? []);
              return {
                obra: obra ? comPagina(d.chamar(obra)) : null,
                pagina: paginaNaTela(no.attrs.localizador as Localizador | null),
                perguntaAObra: doTrabalho && !obra,
                tambemEm: trabalhos.length === 0 ? null : trabalhos.length === 1 ? trabalhos[0].nome : `${trabalhos.length} trabalhos`,
                comentada: no.childCount > 1,
              };
            },
            aoEditar: (codigo) => editarALinha(editorAgora.current!.view, codigo),
            aoComentar: (codigo) => {
              const e = editorAgora.current!;
              const b = blocoDoCodigo(e.state.doc, codigo);
              const tr = b && comentar(e.state, b.pos);
              if (tr) e.view.dispatch(tr);
              e.view.focus();
            },
            aoIrAosTrabalhos: (codigo, el) => {
              const { dados: d, aoAbrirPagina: abrir } = agora.current;
              const onde = trabalhosEmQueAparece(d.anotacoes, codigo, d.trabalhos ?? []);
              if (onde.length === 1) return abrir(onde[0].pagina, codigo);
              const { left, right, top, bottom } = el.getBoundingClientRect();
              setOndeEsta({ ancora: { left, right, top, bottom }, itens: onde.map((t) => ({ tipo: "item", id: t.pagina, rotulo: t.nome, icone: "trabalho", aoEscolher: () => abrir(t.pagina, codigo) })) });
            },
            lugarDaEdicao: (lugar) => setEdicao(lugar),
          }),
          Extension.create({
            name: "teclasDaLista",
            priority: 1000,
            addKeyboardShortcuts: () => Object.fromEntries(["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].map((t) => [t, () => teclas.current?.(new KeyboardEvent("keydown", { key: t })) ?? false])),
          }),
        ],
      }),
      immediatelyRender: true,
      shouldRerenderOnTransaction: false,
      editorProps: {
        attributes: { class: "an-texto", role: "textbox", "aria-multiline": "true", "aria-label": "Anotações", spellcheck: "true" },
        // Rolar até o cursor deixa um respiro em cima e embaixo.
        scrollMargin: 48,
        scrollThreshold: 48,
      },
    },
    [],
  );
  const editorAgora = useRef(editor);
  editorAgora.current = editor;

  const ligacao = useRef<Ligacao | null>(null);
  useLayoutEffect(() => {
    const l = ligarALoja(editor, loja, {
      pagina: agora.current.pagina,
      dono,
      aoNascer: (p) => agora.current.aoNascer(p),
      aoIrParaAObra: (obra) => void avisar({ texto: `Vai também para a página de ${comAno(agora.current.dados.chamar(obra))}` }),
    });
    ligacao.current = l;
    return () => {
      ligacao.current = null;
      l.desligar();
    };
    // `dono` só diz de quem é a página que vai nascer; quem o usa remonta o editor quando ele muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, loja]);

  useImperativeHandle(
    ref,
    () => ({
      // Na hora, e não no próximo quadro: a tecla que vem logo depois já é do texto.
      focar: () => {
        editor.view.dispatch(editor.state.tr.setSelection(Selection.atEnd(editor.state.doc)).scrollIntoView());
        editor.view.focus();
      },
      irAoBloco: (codigo) => {
        const b = blocosDeCima(editor.state.doc).find(({ no }) => no.attrs.codigo === codigo || no.attrs.anotacao === codigo);
        if (!b) return;
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(b.pos + 1))));
        editor.view.focus();
        (editor.view.nodeDOM(b.pos) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
      },
      adotar: (p) => ligacao.current?.adotar(p),
    }),
    [editor],
  );

  // O que vem de fora do texto e a linha das citações diz: os nomes das obras e os trabalhos em que cada uma aparece.
  const deFora = useMemo(() => {
    if (doTrabalho) return "";
    const desta = new Set((pagina && dados.anotacoes.get(pagina)?.blocos.map((b) => b.codigo)) || []);
    return JSON.stringify([...ondeAparecem(dados.anotacoes)].filter(([c]) => desta.has(c)).map(([c]) => [c, trabalhosEmQueAparece(dados.anotacoes, c, dados.trabalhos ?? []).map((t) => t.nome)]));
  }, [doTrabalho, pagina, dados.anotacoes, dados.trabalhos]);
  useEffect(() => {
    if (!editor.isDestroyed) refazerODesenho(editor.view);
  }, [editor, deFora, dados.chamar]);

  // Em "Só citações", o cursor que vai para um bloco escondido (o Enter depois de uma citação) mostra tudo de novo.
  useEffect(() => {
    if (!soCitacoes) return;
    const aoMudar = () => {
      const { $from } = editor.state.selection;
      if (editor.view.hasFocus() && $from.depth && $from.node(1).type.name !== "citacao") agora.current.aoSairDasCitacoes();
    };
    editor.on("selectionUpdate", aoMudar);
    return () => void editor.off("selectionUpdate", aoMudar);
  }, [editor, soCitacoes]);

  // ---- a linha de uma citação ----------------------------------------------------------------------------------------

  const [, refazerAEdicao] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!edicao) return;
    editor.on("transaction", refazerAEdicao);
    return () => void editor.off("transaction", refazerAEdicao);
  }, [editor, edicao]);
  const emEdicao = edicao && !editor.isDestroyed ? blocoDoCodigo(editor.state.doc, edicao.codigo) : undefined;
  const itensDasObras = (aoEscolher: (obra: ObraDaAnotacao) => void): ItemDoMenu[] => {
    const arquivo = dono.tipo === "trabalho" ? dono.arquivo : null;
    const doTrabalhoDela = (codigo: string) => !!dados.uso?.get(codigo)?.some((u) => u.arquivo === arquivo);
    return (dados.biblioteca?.obras ?? [])
      .map((o) => ({ o, n: dados.chamar(obraDaAnotacao(o)) }))
      .sort((x, y) => Number(doTrabalhoDela(y.o.codigo)) - Number(doTrabalhoDela(x.o.codigo)) || x.n.nome.localeCompare(y.n.nome, "pt-BR") || x.n.ano.localeCompare(y.n.ano))
      .map(({ o, n }) => ({ tipo: "item", id: o.codigo, forte: n.nome, rotulo: `(${n.ano})`, detalhe: n.embaixo, textoDeBusca: `${n.nome} ${n.ano} ${n.titulo}`, aoEscolher: () => aoEscolher(obraDaAnotacao(o)) }));
  };
  const terminar = (codigo: string, l: Localizador | undefined | null, depois: DepoisDaEdicao) => {
    if (editor.isDestroyed) return;
    const b = blocoDoCodigo(editor.state.doc, codigo);
    if (b && l !== null && JSON.stringify(b.no.attrs.localizador ?? null) !== JSON.stringify(l ?? null)) editor.view.dispatch(editor.state.tr.setNodeAttribute(b.pos, "localizador", l ?? null));
    editarALinha(editor.view, null);
    if (!b || depois === "nada") return;
    const { state } = editor;
    editor.view.dispatch(
      depois === "linha" ? irParaALinhaDeBaixo(state, b.pos) : depois === "comentario" ? comentar(state, b.pos)! : state.tr.setSelection(TextSelection.create(state.doc, b.pos + 2 + b.no.child(0).content.size)),
    );
    editor.view.focus();
  };

  // ---- o menu da alça ------------------------------------------------------------------------------------------------

  const daPagina = {
    ligado: (codigo: string) => {
      const b = blocoDoCodigo(editor.state.doc, codigo);
      return doTrabalho && !!b?.no.attrs.anotacao;
    },
    aoTirar: (codigo: string) => {
      const blocos = blocosDeCima(editor.state.doc);
      const i = blocos.findIndex((b) => b.no.attrs.codigo === codigo);
      if (i < 0) return;
      const saiu = blocoDoNo(blocos[i].no);
      const depoisDe = blocos[i - 1]?.no.attrs.codigo as string | undefined;
      const obra = blocos[i].no.attrs.obra as ObraDaAnotacao;
      editor.view.dispatch(tirarOsBlocos(editor.state, i, i));
      editor.view.focus();
      const noTrabalho = agora.current.pagina;
      avisar({
        texto: `Tirada daqui. Continua na página de ${comAno(dados.chamar(obra))}`,
        acoes: [
          {
            rotulo: "Desfazer",
            aoClicar: () => {
              if (!editor.isDestroyed) {
                const lugar = depoisDe ? blocoDoCodigo(editor.state.doc, depoisDe) : undefined;
                if (blocoDoCodigo(editor.state.doc, codigo)) return;
                editor.view.dispatch(editor.state.tr.insert(lugar ? lugar.pos + lugar.no.nodeSize : 0, noDoBloco(editor.schema, saiu)));
              } else if (noTrabalho) {
                const p = loja.atual()?.get(noTrabalho);
                if (!p || p.blocos.some((b) => b.codigo === codigo)) return;
                const onde = p.blocos.findIndex((b) => b.codigo === depoisDe) + 1;
                loja.mudarBlocos(noTrabalho, [...p.blocos.slice(0, onde), saiu, ...p.blocos.slice(onde)]);
              }
            },
          },
        ],
      });
    },
    itens: (codigo: string, trocar: (itens: ItemDoMenu[]) => void): ItemDoMenu[] => {
      const { anotacoes, trabalhos, uso, deHoje } = dados;
      const b = blocoDoCodigo(editor.state.doc, codigo);
      if (doTrabalho) {
        const mora = b?.no.attrs.anotacao ? ondeMora(anotacoes, b.no.attrs.anotacao as string) : undefined;
        if (!mora) return [];
        return [{ tipo: "item", id: "ver", rotulo: `Ver na página de ${comAno(dados.chamar(b!.no.attrs.obra as ObraDaAnotacao))}`, icone: "referencias", aoEscolher: () => aoAbrirPagina(mora.pagina.codigo, mora.bloco.codigo) }];
      }
      const guardado = pagina ? anotacoes.get(pagina)?.blocos.find((x) => x.codigo === codigo) : undefined;
      if (!guardado || !ehAnotacao(guardado) || !trabalhos) return [];
      const ja = trabalhosEmQueAparece(anotacoes, codigo, trabalhos);
      const daObra = dono.tipo === "obra" ? (uso?.get(deHoje(dono.obra.codigo)) ?? []) : [];
      const todos = [
        ...ja.map((t) => ({ chave: t.pagina, nome: t.nome, pagina: t.pagina as string | undefined, arquivo: t.arquivo, tem: true })),
        ...daObra.filter((u) => !ja.some((t) => t.arquivo === u.arquivo)).map((u) => ({ chave: u.arquivo, nome: u.nome, pagina: paginaDoTrabalho(anotacoes, u.arquivo, trabalhos)?.codigo, arquivo: u.arquivo as string | undefined, tem: false })),
      ].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
      const linha = (t: (typeof todos)[number], nome: string): ItemDoMenu => ({
        tipo: "item",
        id: `t-${t.chave}`,
        rotulo: nome,
        icone: "trabalho",
        ...(t.tem ? { marcado: true } : {}),
        aoEscolher: () => {
          const doTrabalhoDele = trabalhos.find((x) => x.arquivo === t.arquivo);
          const donoDele = doTrabalhoDele && donoDoTrabalho(doTrabalhoDele);
          loja.mudar((a, ao) => {
            if (t.tem && t.pagina) return { anotacoes: semAnotacaoNoTrabalho(a, codigo, t.pagina, ao), valor: null };
            return { anotacoes: donoDele ? comAnotacaoNoTrabalho(a, codigo, { ...(t.pagina ? { pagina: t.pagina } : {}), dono: donoDele }, ao) : a, valor: null };
          });
          editor.view.focus();
        },
      });
      if (todos.length <= 3) return todos.map((t) => linha(t, `Também em ${t.nome}`));
      return [{ tipo: "item", id: "tambem", rotulo: "Também em…", icone: "trabalho", aoEscolher: () => trocar(todos.map((t) => linha(t, t.nome))) }];
    },
  };

  const paginaAberta = pagina ? (dados.anotacoes.get(pagina) ?? null) : null;
  return (
    <div className="an-folha" ref={folha} data-so-citacoes={soCitacoes ? "" : undefined}>
      <EditorContent editor={editor} />
      <BarraDeSelecao editor={editor} folha={folha} teto={() => (rolo.current?.getBoundingClientRect().top ?? 0) + 8} />
      <Margem editor={editor} folha={folha} soCitacoes={soCitacoes} daPagina={daPagina} />
      <ListaNoTexto editor={editor} dados={dados} pagina={doTrabalho ? paginaAberta : null} arquivo={dono.tipo === "trabalho" ? dono.arquivo : null} teclas={teclas} />
      {edicao && emEdicao ? (
        <EdicaoDaLinha
          key={edicao.codigo}
          lugar={edicao.el}
          localizador={(emEdicao.no.attrs.localizador as Localizador | null) ?? null}
          {...(doTrabalho ? { obra: emEdicao.no.attrs.obra ? comPagina(dados.chamar(emEdicao.no.attrs.obra as ObraDaAnotacao)) : null } : {})}
          itensDasObras={itensDasObras}
          aoEscolherAObra={(obra) => {
            const b = blocoDoCodigo(editor.state.doc, edicao.codigo);
            if (!b) return;
            const tr = editor.state.tr.setNodeAttribute(b.pos, "obra", obra);
            if (b.no.attrs.soltaDe) tr.setNodeAttribute(b.pos, "soltaDe", null);
            editor.view.dispatch(tr);
          }}
          aoTerminar={(l, depois) => terminar(edicao.codigo, l, depois)}
        />
      ) : null}
      {ondeEsta ? <Menu rotulo={`Trabalhos em que esta anotação aparece`} itens={ondeEsta.itens} ancora={ondeEsta.ancora} aoFechar={() => setOndeEsta(null)} /> : null}
    </div>
  );
}
