// Os campos de valor da barra de ferramentas (R6k, R6k-4): a letra, o tamanho, a entrelinha e o alinhamento dos blocos
// selecionados. Cada um é um campo com lista (a peça `CampoComLista`) ou um botão, e o `Menu`.
//
// Desde a R6k-4, o tamanho, a entrelinha e o alinhamento abrem o menu novo: o alcance no alto ("Só este · Iguais ·
// Trabalho todo"), a frase do que vai mudar, os valores e, no "Trabalho todo", o interruptor da citação longa e o
// "Igualar". Com o menu aberto, as barras azuis da margem mostram quem vai mudar. A conta é toda de
// `editor/menu-do-campo.ts` (e do motor, `modelos/alcance.ts`); aqui só se desenha e se grava. A letra continua só no
// trabalho todo.
//
// Não há mais aviso depois de mudar: o Ctrl+Z e o botão Desfazer desfazem, as barras mostram onde mudou e o leitor de
// tela ouve o que foi feito ("Tamanho 11: 14 parágrafos"). O aviso fica só para o erro, que a pessoa não veria.

import { erroNaTela } from "../../editor/erro-na-tela";
import { useEdicaoDoModelo } from "../../editor/edicao-do-modelo";
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import type { Excecoes } from "../../documento/modelo";
import { fimDaAbertura } from "../../documento/lista";
import { NO_DA_NOTA } from "../../documento/tiptap";
import { avisar } from "../../pecas/Aviso";
import { BotaoDeIcone } from "../../pecas/Botao";
import { CampoComLista } from "../../pecas/Campo";
import { Menu, type ItemDoMenu, type ValorDaFileira } from "../../pecas/Menu";
import type { NomeDeIcone } from "../../pecas/funcoes";
import type { MudarTodos } from "../../editor/Ajustes";
import { escritaDaLetra, type CampoDoBloco } from "../../editor/campos-da-barra";
import { escreverExcecoesNosBlocos, indicesNaSelecao, posicoesDosBlocos, type ExcecoesDoBloco } from "../../editor/blocos-no-editor";
import { guardarAsBarras, mostrarAsBarras, piscarAsBarras, tirarAsBarras } from "../../editor/barras-do-alcance";
import { despacharComoPasso } from "../../editor/historico-unico";
import {
  alcancesDoMenu,
  alternarOInterruptor,
  aplicarIgualar,
  aplicarNoMenu,
  blocosQueMudam,
  comoNaTela,
  fraseDoLeitor,
  fraseDoMenu,
  interruptorDoMenu,
  lerOOutro,
  mesmasEscolhas,
  rotuloDoIgualar,
  valoresDoGrupo,
  valoresDoMenu,
  valorForaDaLista,
  type AlcanceDaTela,
  type AlcanceDoMenu,
  type CampoDoMenu,
  type ContextoDoMenu,
} from "../../editor/menu-do-campo";
import { notaSelecionada } from "../../editor/notas";
import type { TitulosDoTrabalho } from "../../editor/titulos";
import { textoTodoSelecionado } from "../../editor/selecao-do-texto";
import { ATALHO_DOS_AJUSTES } from "../atalhos";

interface PropsDoUso {
  campo: CampoDoBloco;
  editor: EditorTipTap;
  titulos: TitulosDoTrabalho;
  /** A letra: "todos os iguais" da tela do trabalho (as escolhas dele). */
  aoMudarTodos?: MudarTodos;
  /** O tamanho, a entrelinha e o alinhamento (R6k-4): o que o menu lê ao abrir e como grava. */
  alcanceDaTela?: AlcanceDaTela;
  /** O leitor de tela ouve o que foi feito (a barra tem a região que fala). */
  anunciar: (frase: string) => void;
}

/** O que a pessoa tinha no grupo da citação antes de ligar o interruptor, por editor e por campo (para devolver ao desligar). */
const antesDoInterruptor = new WeakMap<EditorTipTap, Partial<Record<CampoDoMenu, Record<string, string>>>>();

/** As notas do texto, na ordem, com o "só esta" de cada uma, e a da seleção. */
function notasDoTexto(editor: EditorTipTap): { notas: Array<{ excecoes?: Excecoes }>; selecionada?: { excecoes?: Excecoes }; pos?: number } {
  const sel = notaSelecionada(editor.state);
  const notas: Array<{ excecoes?: Excecoes }> = [];
  let selecionada: { excecoes?: Excecoes } | undefined;
  editor.state.doc.descendants((no, pos) => {
    if (no.type.name !== NO_DA_NOTA) return true;
    const n = { excecoes: (no.attrs.dados as { excecoes?: Excecoes } | null)?.excecoes };
    notas.push(n);
    if (sel && pos === sel.pos) selecionada = n;
    return false;
  });
  return { notas, ...(selecionada ? { selecionada, pos: sel!.pos } : {}) };
}

/** O que o menu precisa saber, lido na hora: o modelo, as escolhas, o documento e o que está selecionado. */
function lerOContexto(editor: EditorTipTap, alcanceDaTela: AlcanceDaTela): { ctx: ContextoDoMenu; inicio: number; posDaNota?: number } {
  const tela = alcanceDaTela.ler();
  const inicio = fimDaAbertura(tela.documento.blocos);
  const { from, to } = editor.state.selection;
  const notas = notasDoTexto(editor);
  const ctx: ContextoDoMenu = {
    base: tela.base,
    escolhas: tela.escolhas,
    documento: tela.documento,
    selecionados: indicesNaSelecao(editor.state.doc, inicio, from, to),
    ...(textoTodoSelecionado(editor.state) ? { textoTodo: true } : {}),
    ...(notas.selecionada ? { nota: notas.selecionada, notas: notas.notas } : {}),
    ...(tela.emModelo ? { emModelo: true } : {}),
  };
  return { ctx, inicio, ...(notas.pos !== undefined ? { posDaNota: notas.pos } : {}) };
}

/**
 * O menu novo de um campo (o tamanho, a entrelinha ou o alinhamento): o alcance, a frase, as barras, os valores e o pé.
 * Mudar o alcance não muda nada nem fecha; escolher um valor grava (num passo só do Ctrl+Z) e fecha; o interruptor e o
 * "Igualar" gravam e deixam o menu aberto.
 */
function useMenuDoCampo({ campo, editor, alcanceDaTela, anunciar }: PropsDoUso) {
  const id = campo.id as CampoDoMenu;
  const [aberto, setAberto] = useState(false);
  const [alcance, setAlcance] = useState<AlcanceDoMenu>("iguais");
  const [leitura, setLeitura] = useState<ReturnType<typeof lerOContexto> | null>(null);
  const escolheu = useRef(false);
  /** O valor que a pessoa escreveu no campo da barra e não valeu (80 pt): o menu abre com o "Outro…" aberto, com o texto e o
   *  erro ao lado do campo, como o "Outro…" faz (R8g). `numero` refaz o menu quando vem outro erro com ele já aberto. */
  const [rascunho, setRascunho] = useState<{ texto: string; erro: string; numero: number } | null>(null);

  useEffect(() => {
    if (campo.apagado) setAberto(false);
  }, [campo.apagado]);

  const abrir = () => {
    if (campo.apagado || !alcanceDaTela) return;
    const l = lerOContexto(editor, alcanceDaTela);
    setLeitura(l);
    setAlcance(alcancesDoMenu(l.ctx, id).inicial);
    escolheu.current = false;
    setAberto(true);
  };
  const mostrarOErro = (texto: string, erro: string) => {
    // Sem bloco para mudar o menu não abre: o erro vai para o aviso.
    if (campo.apagado || !alcanceDaTela) return void avisar({ texto: erroNaTela(erro) });
    if (!aberto) abrir();
    setRascunho((antes) => ({ texto, erro: erroNaTela(erro), numero: (antes?.numero ?? 0) + 1 }));
  };
  const fechar = () => {
    setAberto(false);
    setRascunho(null);
    if (!escolheu.current && !editor.isDestroyed) tirarAsBarras(editor.view);
  };
  const reler = () => alcanceDaTela && setLeitura(lerOContexto(editor, alcanceDaTela));

  // As barras: com o menu aberto, quem vai mudar (forte nos selecionados). Mudar o alcance redesenha na hora.
  const posicoes = (l: NonNullable<typeof leitura>, indices: readonly number[]) => {
    const mapa = posicoesDosBlocos(editor.state.doc, l.inicio);
    return indices.map((i) => mapa.get(i)).filter((p): p is number => p !== undefined);
  };
  useEffect(() => {
    if (!aberto || !leitura || editor.isDestroyed) return;
    const mudam = blocosQueMudam(leitura.ctx, id, alcance);
    const sel = new Set(leitura.ctx.selecionados);
    mostrarAsBarras(
      editor.view,
      posicoes(leitura, mudam.filter((i) => sel.has(i))),
      posicoes(leitura, mudam.filter((i) => !sel.has(i))),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, leitura, alcance]);

  /** Grava o que a conta devolveu, num passo só (as escolhas, o "só este" dos blocos e o da nota). Devolve a marca, ou o erro. */
  const gravar = (l: NonNullable<typeof leitura>, escolhas: Record<string, string>, excecoes: readonly ExcecoesDoBloco[], notaExcecoes?: { excecoes: Excecoes | undefined }): { ok: true; marca: number | null } | { ok: false; erro: string } => {
    const junto = (tr: Parameters<NonNullable<Parameters<AlcanceDaTela["gravar"]>[2]>>[0]) => {
      escreverExcecoesNosBlocos(tr, l.inicio, excecoes);
      if (notaExcecoes && l.posDaNota !== undefined) {
        const no = tr.doc.nodeAt(l.posDaNota);
        const dados = { ...(no?.attrs.dados ?? {}) };
        if (notaExcecoes.excecoes && Object.keys(notaExcecoes.excecoes).length) dados.excecoes = notaExcecoes.excecoes;
        else delete dados.excecoes;
        if (no) tr.setNodeMarkup(l.posDaNota, undefined, { ...no.attrs, dados });
      }
    };
    if (mesmasEscolhas(l.ctx.escolhas, escolhas)) {
      // Só o texto muda (o "só este"): um passo do texto, com a marca para as barras voltarem no Ctrl+Z.
      const tr = editor.state.tr;
      junto(tr);
      if (!tr.docChanged) return { ok: true, marca: null };
      return { ok: true, marca: despacharComoPasso(editor.view, tr) };
    }
    return alcanceDaTela!.gravar(l.ctx.escolhas, escolhas, excecoes.length || notaExcecoes ? junto : undefined);
  };

  /** Escolher um valor: grava, mostra onde mudou, fala e fecha. Devolve o erro, se houve. */
  const escolher = (escrito: string, alcanceUsado: AlcanceDoMenu = alcance, l: typeof leitura = leitura): string | null => {
    if (!l || !alcanceDaTela) return "Coloque o cursor num bloco.";
    const r = aplicarNoMenu(l.ctx, id, alcanceUsado, escrito);
    if (!r.ok) return r.erro;
    const mudam = blocosQueMudam(l.ctx, id, alcanceUsado);
    const frase = fraseDoMenu(l.ctx, id, alcanceUsado);
    const feito = gravar(l, r.escolhas, r.excecoes, "notaExcecoes" in r ? { excecoes: r.notaExcecoes } : undefined);
    if (!feito.ok) return feito.erro;
    const onde = posicoes(l, mudam);
    if (feito.marca !== null) guardarAsBarras(feito.marca, onde);
    escolheu.current = true;
    setRascunho(null);
    piscarAsBarras(editor.view, onde);
    anunciar(fraseDoLeitor(campo.rotulo, rotuloDoValor(id, escrito), frase));
    setAberto(false);
    editor.commands.focus();
    return null;
  };

  /** O valor escrito no campo da barra, com Enter: vale no alcance do menu (ou no que ele abriria). */
  const escreverNoCampo = (escrito: string): string | null => {
    if (!alcanceDaTela) return "Coloque o cursor num bloco.";
    if (aberto && leitura) return escolher(escrito);
    const l = lerOContexto(editor, alcanceDaTela);
    return escolher(escrito, alcancesDoMenu(l.ctx, id).inicial, l);
  };

  const menu = (ancora: RefObject<HTMLElement | null>, devolverFoco: RefObject<HTMLElement | null>, id_?: string): ReactNode => {
    if (!leitura) return null;
    const { ctx } = leitura;
    const alcances = alcancesDoMenu(ctx, id);
    const valores = valoresDoMenu(ctx, id, alcance);
    const ouAvisa = (erro: string | null) => erro && avisar({ texto: erroNaTela(erro) });
    const pe = (() => {
      if (id === "alinhamento") return undefined;
      const chave = interruptorDoMenu(ctx, id, alcance);
      const igualar = rotuloDoIgualar(ctx, id, alcance);
      if (!chave && !igualar) return undefined;
      return {
        ...(chave
          ? {
              interruptor: {
                rotulo: chave.rotulo,
                ligado: chave.ligado,
                aoMudar: (ligar: boolean) => {
                  const guardado = antesDoInterruptor.get(editor) ?? {};
                  if (ligar) antesDoInterruptor.set(editor, { ...guardado, [id]: valoresDoGrupo(ctx, id) });
                  const escolhas = alternarOInterruptor(ctx, id, ligar, guardado[id] ?? {});
                  const r = gravar(leitura, escolhas, []);
                  if (!r.ok) return void avisar({ texto: erroNaTela(r.erro) });
                  anunciar(ligar ? `${chave.rotulo}: ligado` : `${chave.rotulo}: desligado`);
                  reler();
                },
              },
            }
          : {}),
        ...(igualar
          ? {
              acao: {
                rotulo: igualar,
                aoClicar: () => {
                  const r = aplicarIgualar(ctx, id);
                  const feito = gravar(leitura, r.escolhas, r.excecoes);
                  if (!feito.ok) return void avisar({ texto: erroNaTela(feito.erro) });
                  anunciar(`${igualar.replace(/^Igualar /, "Igualado: ")}`);
                  reler();
                },
              },
            }
          : {}),
      };
    })();
    const comum = {
      rotulo: campo.rotulo,
      ancora,
      largura: 320,
      aoFechar: fechar,
      devolverFoco,
      ...(id_ ? { id: id_ } : {}),
      alcance: alcances.opcoes ? { opcoes: alcances.opcoes, valor: alcance, aoMudar: (v: string) => setAlcance(v as AlcanceDoMenu) } : { titulo: alcances.titulo! },
      frase: fraseDoMenu(ctx, id, alcance),
      ...(pe ? { pe } : {}),
    };
    if (id === "alinhamento") {
      const itens: ItemDoMenu[] = valores.map((v) => ({
        tipo: "item",
        id: v.escrito,
        rotulo: v.rotulo,
        ...(v.icone ? { icone: v.icone } : {}),
        ...(v.norma ? { atalho: v.norma } : {}),
        marcado: v.marcado,
        ...(v.desativado ? { desativado: true } : {}),
        ...(v.dica ? { dica: v.dica } : {}),
        aoEscolher: () => void ouAvisa(escolher(v.escrito)),
      }));
      return <Menu {...comum} itens={itens} />;
    }
    const fora = valorForaDaLista(ctx, id, alcance);
    const fileira: ValorDaFileira[] = valores.map((v) => ({
      id: v.escrito,
      rotulo: v.rotulo,
      marcado: v.marcado,
      ...(v.norma ? { nota: v.norma } : {}),
      aoEscolher: () => void ouAvisa(escolher(v.escrito)),
    }));
    return (
      <Menu
        key={rascunho?.numero ?? 0}
        {...comum}
        itens={[]}
        fileira={{
          rotulo: campo.rotulo,
          valores: fileira,
          outro: {
            ...(fora ? { valor: fora } : {}),
            dica: "Escreva outro valor e aperte Enter",
            ...(rascunho ? { inicial: { texto: rascunho.texto, erro: rascunho.erro } } : {}),
            aoConfirmar: (escrito) => {
              const lido = lerOOutro(id, escrito);
              if (!lido.ok) return erroNaTela(lido.erro);
              return escolher(lido.escrito);
            },
          },
        }}
      />
    );
  };

  return { aberto, abrir, fechar, menu, escreverNoCampo, mostrarOErro };
}

/** O valor como a tela o diz ("11", "1,5", "ao centro"). */
function rotuloDoValor(id: CampoDoMenu, escrito: string): string {
  if (id !== "alinhamento") return comoNaTela(id, escrito);
  return ({ "à esquerda": "à esquerda", centralizado: "ao centro", centralizada: "ao centro", "à direita": "à direita", justificado: "justificado", "com recuo": "com recuo" } as Record<string, string>)[escrito] ?? escrito;
}

/** A dica do campo: o valor, o que a norma pede (quando mudou) e, apagado, por que não vale. */
function dicaDoCampo(campo: CampoDoBloco): string {
  if (campo.apagado) return campo.porque ?? campo.rotulo;
  const partes = [`${campo.rotulo}: ${campo.valor}`];
  if (campo.diferenca) partes.push(`na ${campo.diferenca.norma}: ${campo.diferenca.daNorma}`);
  if (campo.diferenca?.soEste) partes.push("só neste bloco");
  return `${partes.join(" · ")}. Abre as opções (${ATALHO_DOS_AJUSTES.texto} abre o ⚙)`;
}

/** O campo do tamanho ou da entrelinha: escreve-se o valor e Enter, ou abre-se o menu. */
export function CampoDeValorDaBarra(props: PropsDoUso & { largura: number }) {
  const { campo, largura } = props;
  const uso = useMenuDoCampo(props);
  const [texto, setTexto] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement | null>(null);
  const caixa = useRef<HTMLSpanElement>(null);

  // A referência ao campo de verdade (o Esc do menu devolve o foco a ele).
  useEffect(() => {
    entrada.current = caixa.current?.querySelector("input") ?? null;
  });

  const confirmar = (escrito: string) => {
    const lido = lerOOutro(campo.id as "tamanho" | "entrelinha", escrito);
    setTexto(null);
    // O erro aparece ao lado do campo, dentro do menu, como o "Outro…" faz, e não no canto da tela (R8g).
    if (!lido.ok) return uso.mostrarOErro(escrito, lido.erro);
    const erro = uso.escreverNoCampo(lido.escrito);
    if (erro) uso.mostrarOErro(escrito, erro);
  };

  return (
    <span ref={caixa} className="md-barra__campo" style={{ width: largura }} data-dica={dicaDoCampo(campo)} data-campo-da-barra={campo.id}>
      <CampoComLista
        rotulo={campo.rotulo}
        value={texto ?? campo.valor}
        placeholder="—"
        disabled={campo.apagado}
        data-diferente={campo.diferenca ? "" : undefined}
        tipoDaLista="dialog"
        onChange={setTexto}
        aoConfirmar={() => confirmar(texto ?? campo.valor)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => setTexto(null)}
        aberta={uso.aberto}
        aoAlternar={(abrir) => (abrir ? uso.abrir() : uso.fechar())}
        onMouseDown={() => {
          if (campo.apagado) return;
          if (!uso.aberto) uso.abrir();
        }}
        lista={(id, ancora) => uso.menu(ancora, entrada, id)}
      />
    </span>
  );
}

/** A letra: só no trabalho todo, com o menu de sempre ("Trabalho todo" no alto). */
export function CampoDaLetraDaBarra({ campo, editor, titulos, aoMudarTodos, anunciar, largura }: PropsDoUso & { largura: number }) {
  const [aberta, setAberta] = useState(false);
  // No Editor de modelo, o alto diz "Modelo todo" (como o menu do tamanho).
  const emModelo = !!useEdicaoDoModelo();
  useEffect(() => {
    if (campo.apagado) setAberta(false);
  }, [campo.apagado]);
  const nivel = /^titulos\.nivel(\d)$/.exec(campo.elementoDeTodos)?.[1];
  const doNivel = nivel && `Títulos de nível ${nivel}`;
  const escolher = (escrito: string) => {
    if (!titulos.modelo || !aoMudarTodos) return avisar({ texto: "Aqui não dá para mudar a letra." });
    const { elemento, escrita } = escritaDaLetra(escrito, campo.elementoDeTodos);
    const r = aoMudarTodos(elemento, escrita);
    if (!r.ok) return avisar({ texto: erroNaTela(r.erro) });
    anunciar(`Letra ${escrito}: ${doNivel ?? "todo o texto"}`);
  };
  const itens = (): ItemDoMenu[] =>
    campo.opcoes.map((o) => ({ tipo: "item", id: o.escrito, rotulo: o.rotulo, ...(o.norma ? { atalho: o.norma } : {}), marcado: o.ativa, aoEscolher: () => escolher(o.escrito) }));
  return (
    <span className="md-barra__campo" style={{ width: largura }} data-dica={dicaDoCampo(campo)} data-campo-da-barra={campo.id}>
      <CampoComLista
        rotulo={campo.rotulo}
        value={campo.valor}
        placeholder="—"
        readOnly
        disabled={campo.apagado}
        data-diferente={campo.diferenca ? "" : undefined}
        tipoDaLista="dialog"
        onChange={() => {}}
        aberta={aberta}
        aoAlternar={(abrir) => setAberta(abrir && !campo.apagado)}
        onMouseDown={(ev) => {
          ev.preventDefault();
          if (campo.apagado) return;
          setAberta(!aberta);
        }}
        lista={(id, ancora) => (
          <Menu
            rotulo={campo.rotulo}
            papel="lista"
            id={id}
            ancora={ancora}
            largura={232}
            aoFechar={() => setAberta(false)}
            devolverFoco={{ current: editor.view.dom as HTMLElement }}
            alcance={{ titulo: doNivel ?? (emModelo ? "Modelo todo" : "Trabalho todo") }}
            itens={itens()}
          />
        )}
      />
    </span>
  );
}

/** O botão do alinhamento (ou da posição do título e da figura): o ícone do valor, e o menu novo. */
export function BotaoDoAlinhamentoDaBarra(props: PropsDoUso & { icone: NomeDeIcone }) {
  const { campo, icone } = props;
  const uso = useMenuDoCampo(props);
  const ancora = useRef<HTMLSpanElement>(null);
  const botao = useRef<HTMLElement | null>(null);
  useEffect(() => {
    botao.current = ancora.current?.querySelector("button") ?? null;
  });
  const nome = useMemo(
    () => (campo.apagado ? campo.rotulo : `${campo.rotulo}: ${campo.opcoes.find((o) => o.ativa)?.rotulo ?? (campo.valor || "—")}${campo.diferenca ? ` · na ${campo.diferenca.norma}: ${campo.diferenca.daNorma}` : ""}`),
    [campo],
  );
  return (
    <span ref={ancora} className="md-barra__botao-de-valor" data-diferente={campo.diferenca ? "" : undefined}>
      <BotaoDeIcone
        nome={nome}
        icone={icone}
        disabled={campo.apagado}
        ligado={uso.aberto}
        aria-haspopup="dialog"
        aria-expanded={uso.aberto}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => (uso.aberto ? uso.fechar() : uso.abrir())}
      />
      {uso.aberto ? uso.menu(ancora, botao) : null}
    </span>
  );
}
