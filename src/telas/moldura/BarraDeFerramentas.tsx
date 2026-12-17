// A barra de ferramentas da tela de escrita (R6a): 46 px, na cor `superficie`, colada no cabeçalho (uma peça só, com a
// `sombra-topo` embaixo). Na ponta esquerda, sempre no mesmo lugar, o botão da Estrutura; depois os grupos de botões com
// os ícones da peça `Icone`. É uma parada só do Tab; dentro dela andam as setas (reforma-decisoes-ux.md, seção 3.1).
//
// Os campos de valor (o tipo do bloco, a letra, o tamanho, a entrelinha, o alinhamento) ganharam aqui só o desenho novo:
// cada valor no seu campo (R3a: sai o selo "No PDF: …"). O comportamento deles ("Todos os iguais · Só este", o valor
// escrito à mão, o menu que abre junto) é da R6k; até lá, abrir um campo abre o ⚙ do bloco, como o selo fazia.
//
// A barra de contexto (R6c, M-14): com o cursor numa tabela ou numa figura (ou a página em branco e o índice selecionados),
// as opções do bloco tomam o lugar dos botões de inserir, e "Ver elementos" fica só com o ícone, para caber. Na tabela e na
// figura (revisão das fotos da R6c, como no Google Docs), o que não vale ali sai da barra e dá lugar ao que vale: o "Tabela ▾"
// (ou o "Figura ▾") fica no lugar do campo do tipo; numa tabela, os botões de lista saem (a célula não tem lista) e o botão
// do alinhamento alinha o texto das células do cursor ou da seleção. Na Abertura
// (M-10), o campo do tipo diz em que elemento o cursor está, e o negrito, o itálico, o sobrescrito e o desfazer valem nela.
//
// Na janela estreita (abaixo de 1360 px; reforma-decisoes-visual.md, seção 7, "A janela de 1000 px"): os cinco botões de
// inserir viram "+ Inserir ▾", "Ver elementos" vira só o ícone, o tipo do bloco fica com 112 px e a letra com 150 px. Abaixo
// de 1100 px, o sobrescrito e as listas também vão para o ⋯.

import { itensDoMenuDeInserir, jaExistem, type OpcaoDeInserir } from "../../editor/lista-de-inserir";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ChainedCommands, Editor as CampoDaAbertura } from "@tiptap/core";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { haBarraDeContexto } from "../../editor/barra-de-contexto";
import { focoNaAbertura } from "../../editor/foco-na-abertura";
import { alinhamentoDaSelecao, alinharCelulas } from "../../editor/tabela";
import type { AlinhamentoDaCelula } from "../../documento/modelo";
import { BotaoDeIcone, Botao } from "../../pecas/Botao";
import { CampoComLista } from "../../pecas/Campo";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { NomeDeIcone } from "../../pecas/funcoes";
import { blocoAtual, TIPOS_DE_BLOCO, TIPOS_DO_MENU } from "../../editor/blocos";
import { ehTransformavel } from "../../editor/transformar";
import { inserirQuebra } from "../../editor/extensoes";
import type { ControleDaJanela } from "../../editor/citacoes";
import type { ControleDosAjustes } from "../../editor/Ajustes";
import type { TitulosDoTrabalho } from "../../editor/titulos";
import { blocoAjustavel, blocoDaNota, quadroDosValores, valoresDaBarra, type Alinhamento } from "../../editor/janelinha";
import { notaSelecionada } from "../../editor/notas";
import { NO_DA_FIGURA, NO_DA_TABELA } from "../../documento/tiptap";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { ATALHO_DE_VER_ELEMENTOS, ATALHO_DOS_AJUSTES } from "../atalhos";
import { useParadaUnica } from "./paradas";
import { useLarguraDaJanela } from "./useLarguraDaJanela";
import { JANELA_ESTREITA } from "./lugar-do-texto";

/** Abaixo desta janela, o sobrescrito e as listas também vão para o ⋯. */
export const JANELA_MUITO_ESTREITA = 1100;

/** O ícone do alinhamento de uma célula da tabela. */
const ICONE_DA_CELULA: Record<AlinhamentoDaCelula, NomeDeIcone> = {
  "à esquerda": "alinhar-esquerda",
  centralizado: "alinhar-centro",
  "à direita": "alinhar-direita",
};

const ICONE_DO_ALINHAMENTO: Record<Alinhamento, NomeDeIcone> = {
  justificado: "alinhar-justificado",
  esquerda: "alinhar-esquerda",
  centro: "alinhar-centro",
  direita: "alinhar-direita",
};

/** O nome que o campo do tipo mostra com o cursor numa tabela: "Célula da tabela" ou, no quadro, "Quadro"; numa figura,
 * "Figura" (R6c; antes dizia "Parágrafo", o tipo da legenda). Fora delas, nada. */
export function rotuloDaTabela(no: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined): string | null {
  if (no?.type.name === NO_DA_FIGURA) return "Figura";
  if (!no || no.type.name !== NO_DA_TABELA) return null;
  return no.attrs.especie === "quadro" ? "Quadro" : "Célula da tabela";
}

interface Props {
  editor: EditorTipTap | null;
  janela?: ControleDaJanela;
  aoInserir: (o: "imagem" | "tabela" | "nota") => void;
  /** A lista de inserir inteira (o "Inserir ▾", R6b): o mesmo que o menu Inserir do cabeçalho e a "/" fazem. */
  aoInserirDaLista: (o: OpcaoDeInserir) => void;
  titulos: TitulosDoTrabalho;
  ajustes: ControleDosAjustes;
  aoAbrirPainel?: (modo: "todos" | "este") => void;
  verElementos: boolean;
  aoAlternarVerElementos: () => void;
  /** A Estrutura está à mostra (ao lado ou por cima do texto)? E como pedi-la. Sem isto (o Editor de modelo), não há botão. */
  estrutura?: { aberta: boolean; aoAlternar: () => void };
  /** As barras de contexto (a da tabela e da figura, a da página em branco, a do índice): cada uma só aparece no bloco dela. */
  contexto?: ReactNode;
  /** O "Tabela ▾" ou o "Figura ▾": no lugar do campo do tipo, com o cursor numa tabela ou numa figura. */
  contextoNoTipo?: ReactNode;
}

/** Mousedown sem foco: assim o editor não perde a seleção quando se clica num botão da barra. */
const semTirarOFoco = (ev: React.MouseEvent) => ev.preventDefault();

/** O negrito, o itálico e o sobrescrito no cursor de um campo da Abertura (M-10), ou nada sem campo. */
function marcasDoCampo(e: CampoDaAbertura | null): { negrito: boolean; italico: boolean; sobrescrito: boolean } | null {
  if (!e || e.isDestroyed) return null;
  return { negrito: e.isActive("bold"), italico: e.isActive("italic"), sobrescrito: e.isActive("superscript") };
}

export default function BarraDeFerramentas({ editor, janela, aoInserir, aoInserirDaLista, titulos, ajustes, aoAbrirPainel, verElementos, aoAlternarVerElementos, estrutura, contexto, contextoNoTipo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const teclado = useParadaUnica(raiz);
  const largura = useLarguraDaJanela();
  const estreita = largura < JANELA_ESTREITA;
  const muitoEstreita = largura < JANELA_MUITO_ESTREITA;
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);
  // M-10: o cursor está na Abertura? (Ela fica fora do editor do texto.)
  const naAbertura = useSyncExternalStore(focoNaAbertura.ouvir, focoNaAbertura.ler, () => null);
  // As marcas do campo são lidas a cada desenho: o useEditorState só avisa quando o campo muda. Ele guarda a última leitura e
  // não relê quando o campo do foco troca, e o negrito ficava apagado até a primeira tecla no campo novo.
  useEditorState({ editor: naAbertura?.campo ?? null, selector: ({ editor: e }) => marcasDoCampo(e) });
  const campo = marcasDoCampo(naAbertura?.campo ?? null);

  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return null;
      const no = e.state.doc.maybeChild(e.state.selection.$from.index(0));
      const nota = notaSelecionada(e.state);
      return {
        bloco: blocoAtual(e).id,
        // Figura, tabela e Espaço não mudam de tipo: o campo do tipo fica apagado.
        podeMudarDeTipo: ehTransformavel(no),
        // Numa célula, o tipo do parágrafo não vale (a tabela tem o dela): o campo, apagado, diz onde o cursor está (17e-A, 7c).
        naTabela: rotuloDaTabela(no),
        emTabela: no?.type.name === NO_DA_TABELA,
        // O alinhamento das células do cursor ou da seleção (o botão do alinhamento, numa tabela).
        alinhamentoDaCelula: no?.type.name === NO_DA_TABELA ? alinhamentoDaSelecao(e.state) : null,
        ajustavel: JSON.stringify(nota ? blocoDaNota(nota.nota) : blocoAjustavel(no)),
        ehNota: !!nota,
        negrito: e.isActive("bold"),
        italico: e.isActive("italic"),
        sobrescrito: e.isActive("superscript"),
        lista: e.isActive("bulletList"),
        listaEmSequencia: e.isActive("orderedList"),
        podeDesfazer: e.can().undo(),
        podeRefazer: e.can().redo(),
        contexto: haBarraDeContexto(e.state),
      };
    },
  });

  const botaoDaEstrutura = estrutura ? (
    <BotaoDeIcone
      nome={`Estrutura (${ATALHO_DA_ESTRUTURA.texto})`}
      icone="estrutura"
      ligado={estrutura.aberta}
      aria-keyshortcuts={ATALHO_DA_ESTRUTURA.texto}
      onMouseDown={semTirarOFoco}
      onClick={estrutura.aoAlternar}
    />
  ) : null;

  if (!editor || !estado) {
    return (
      <div ref={raiz} className="md-barra" role="toolbar" aria-label="Formatação do texto" {...teclado}>
        {botaoDaEstrutura}
      </div>
    );
  }

  const bloco = estado.ajustavel ? JSON.parse(estado.ajustavel) : null;
  const valores = titulos.modelo ? valoresDaBarra(titulos.modelo, bloco) : {};
  // O que vale no PDF para o bloco ("No PDF: Título 1 · negrito, maiúsculas · numerado"): a dica do campo do tipo.
  const resumo = titulos.modelo ? quadroDosValores(titulos.modelo, titulos.tipo, bloco) : null;
  // Abrir um campo abre o ⚙ do bloco (até a R6k); na nota de rodapé, o painel completo, como o selo fazia.
  const abrirOsAjustes = () => (estado.ehNota && aoAbrirPainel ? aoAbrirPainel("todos") : ajustes.alternar());
  const rotuloDoTipo = estado.naTabela ?? (TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco) ?? TIPOS_DE_BLOCO[0]).rotulo;
  const tipoAtual = TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco)?.para ?? null;

  const cmd = (fazer: (c: ChainedCommands) => ChainedCommands) => () => fazer(editor.chain().focus()).run();
  // Na Abertura (M-10), o negrito, o itálico e o sobrescrito valem no campo do foco; a lista não existe lá.
  const noCampo = (fazer: (c: ChainedCommands) => ChainedCommands) => () => {
    if (naAbertura?.campo) fazer(naAbertura.campo.chain().focus()).run();
  };
  const formatar = naAbertura
    ? [
        { id: "negrito", icone: "negrito" as const, nome: "Negrito (Ctrl+B)", ligado: !!campo?.negrito, apagado: !campo, fazer: noCampo((c) => c.toggleBold()) },
        { id: "italico", icone: "italico" as const, nome: "Itálico (Ctrl+I)", ligado: !!campo?.italico, apagado: !campo, fazer: noCampo((c) => c.toggleItalic()) },
        { id: "sobrescrito", icone: "sobrescrito" as const, nome: "Sobrescrito (Ctrl+.)", ligado: !!campo?.sobrescrito, apagado: !campo, fazer: noCampo((c) => c.toggleSuperscript()), some: muitoEstreita },
        { id: "lista", icone: "lista" as const, nome: "Lista", ligado: false, apagado: true, fazer: () => {}, some: muitoEstreita },
        { id: "lista-em-sequencia", icone: "lista-em-sequencia" as const, nome: "Lista em sequência", ligado: false, apagado: true, fazer: () => {}, some: muitoEstreita },
      ]
    : [
        { id: "negrito", icone: "negrito" as const, nome: "Negrito (Ctrl+B)", ligado: estado.negrito, apagado: false, fazer: cmd((c) => c.toggleBold()) },
        { id: "italico", icone: "italico" as const, nome: "Itálico (Ctrl+I)", ligado: estado.italico, apagado: false, fazer: cmd((c) => c.toggleItalic()) },
        { id: "sobrescrito", icone: "sobrescrito" as const, nome: "Sobrescrito (Ctrl+.)", ligado: estado.sobrescrito, apagado: false, fazer: cmd((c) => c.toggleSuperscript()), some: muitoEstreita },
        // Numa tabela, os botões de lista saem: a célula não aceita lista.
        ...(estado.emTabela
          ? []
          : [
              { id: "lista", icone: "lista" as const, nome: "Lista", ligado: estado.lista, apagado: false, fazer: cmd((c) => (c.toggleBulletList as () => ChainedCommands)()), some: muitoEstreita },
              { id: "lista-em-sequencia", icone: "lista-em-sequencia" as const, nome: "Lista em sequência", ligado: estado.listaEmSequencia, apagado: false, fazer: cmd((c) => (c.toggleOrderedList as () => ChainedCommands)()), some: muitoEstreita },
            ]),
      ].map((f) => (estado.emTabela && f.id === "sobrescrito" ? { ...f, some: false } : f));
  // A barra de contexto toma o lugar dos botões de inserir (M-14); na Abertura, nem uma nem outros (ela tem o "+ Adicionar").
  const comContexto = !naAbertura && estado.contexto && !!contexto;
  const verSoIcone = estreita || comContexto;
  const inserir: { id: string; icone: NomeDeIcone; nome: string; fazer: () => void }[] = [
    ...(janela ? [{ id: "citar", icone: "citar" as const, nome: "Citar (ou digite @ no texto)", fazer: () => janela.abrirParaInserir("botao", editor.state.selection.to) }] : []),
    { id: "tabela", icone: "tabela", nome: "Tabela (dá para colar da planilha)", fazer: () => aoInserir("tabela") },
    { id: "figura", icone: "figura", nome: "Figura: escolha a imagem no computador", fazer: () => aoInserir("imagem") },
    { id: "nota", icone: "nota-de-rodape", nome: "Nota de rodapé", fazer: () => aoInserir("nota") },
    { id: "quebra", icone: "quebra-de-pagina", nome: "Quebra de página (Ctrl+Enter)", fazer: () => inserirQuebra(editor) },
  ];

  return (
    <div ref={raiz} className="md-barra" role="toolbar" aria-label="Formatação do texto" data-estreita={estreita ? "" : undefined} {...teclado}>
      {botaoDaEstrutura}
      {botaoDaEstrutura ? <Separador /> : null}
      <BotaoDeIcone nome="Desfazer (Ctrl+Z)" icone="desfazer" disabled={!naAbertura && !estado.podeDesfazer} onMouseDown={semTirarOFoco} onClick={naAbertura ? naAbertura.desfazer : cmd((c) => c.undo())} />
      <BotaoDeIcone nome="Refazer (Ctrl+Y)" icone="refazer" disabled={!naAbertura && !estado.podeRefazer} onMouseDown={semTirarOFoco} onClick={naAbertura ? naAbertura.refazer : cmd((c) => c.redo())} />
      <Separador />
      {!naAbertura && estado.naTabela && contextoNoTipo ? (
        contextoNoTipo
      ) : (
        <CampoDoTipo editor={editor} rotulo={naAbertura?.nome ?? rotuloDoTipo} tipoAtual={naAbertura ? null : tipoAtual} podeMudar={!naAbertura && estado.podeMudarDeTipo} largura={estreita ? 112 : 150} resumo={naAbertura ? null : resumo} />
      )}
      <CampoDeValor rotulo="Letra" valor={naAbertura ? undefined : valores.letra} largura={estreita ? 150 : 176} aoAbrir={abrirOsAjustes} />
      <CampoDeValor rotulo="Tamanho" valor={naAbertura ? undefined : valores.tamanho} largura={76} aoAbrir={abrirOsAjustes} />
      <CampoDeValor rotulo="Entrelinha" valor={naAbertura ? undefined : valores.entrelinha} largura={estreita ? 80 : 88} aoAbrir={abrirOsAjustes} />
      {estado.emTabela && !naAbertura ? (
        // Numa tabela, o alinhamento é o das células do cursor ou da seleção, como no Word e no Google Docs.
        <BotaoDeMenu
          nome="Alinhar o texto das células"
          icone={estado.alinhamentoDaCelula && estado.alinhamentoDaCelula !== "misto" ? ICONE_DA_CELULA[estado.alinhamentoDaCelula] : ICONE_DO_ALINHAMENTO[valores.alinhamento ?? "esquerda"]}
          largura={232}
          itens={() =>
            (
              [
                ["modelo", "Como o modelo", null],
                ["esq", "À esquerda", "à esquerda"],
                ["cen", "Ao centro", "centralizado"],
                ["dir", "À direita", "à direita"],
              ] as const
            ).map<ItemDoMenu>(([id, rotulo, a]) => ({
              tipo: "item",
              id,
              rotulo,
              icone: a ? ICONE_DA_CELULA[a] : undefined,
              marcado: estado.alinhamentoDaCelula === a,
              aoEscolher: () => {
                const tr = alinharCelulas(editor.state, a);
                if (tr) editor.view.dispatch(tr);
                editor.commands.focus();
              },
            }))
          }
        />
      ) : (
        <BotaoDeIcone
          nome={valores.textoDoAlinhamento && !naAbertura ? `Alinhamento: ${valores.textoDoAlinhamento} (${ATALHO_DOS_AJUSTES.texto})` : "Alinhamento"}
          icone={ICONE_DO_ALINHAMENTO[valores.alinhamento ?? "justificado"]}
          disabled={!valores.alinhamento || !!naAbertura}
          aria-haspopup="dialog"
          // Como os campos de valor: o clique aqui não conta como "clique fora" dos ajustes, e o botão abre e fecha.
          data-ajustes=""
          onMouseDown={semTirarOFoco}
          onClick={abrirOsAjustes}
        />
      )}
      <Separador />
      {formatar
        .filter((f) => !f.some)
        .map((f) => (
          <BotaoDeIcone key={f.id} nome={f.nome} icone={f.icone} ligado={f.ligado} disabled={f.apagado} onMouseDown={semTirarOFoco} onClick={f.fazer} />
        ))}
      {muitoEstreita && formatar.some((f) => f.some) ? (
        <BotaoDeMenu
          nome="Mais formatação"
          itens={() => formatar.filter((f) => f.some).map<ItemDoMenu>((f) => ({ tipo: "item", id: f.id, rotulo: f.nome, icone: f.icone, marcado: f.ligado, chave: true, desativado: f.apagado, aoEscolher: f.fazer }))}
        />
      ) : null}
      {naAbertura ? null : <Separador />}
      {naAbertura ? null : comContexto ? (
        contexto
      ) : (
        <>
          {/* Os cinco botões ficam à vista como atalhos (a 1360 px ou mais); o "Inserir ▾" mostra a lista inteira, a mesma do menu Inserir e da "/". */}
          {estreita ? null : inserir.map((i) => <BotaoDeIcone key={i.id} nome={i.nome} icone={i.icone} onMouseDown={semTirarOFoco} onClick={i.fazer} />)}
          <BotaoDeMenu
            texto="Inserir"
            icone="novo"
            nome="Inserir"
            largura={272}
            busca={{ rotulo: "Buscar o que inserir", dica: "Buscar o que inserir" }}
            itens={() => itensDoMenuDeInserir({ existentes: jaExistem(editor.state), podeCitar: !!janela, aoEscolher: (i) => aoInserirDaLista(i.opcao) })}
          />
        </>
      )}
      <span className="md-barra__resto" />
      {verSoIcone ? (
        <BotaoDeIcone nome={`Ver elementos (${ATALHO_DE_VER_ELEMENTOS.texto})`} icone="ver-elementos" ligado={verElementos} aria-keyshortcuts={ATALHO_DE_VER_ELEMENTOS.texto} onMouseDown={semTirarOFoco} onClick={aoAlternarVerElementos} />
      ) : (
        <span className="md-barra__ver" data-ligado={verElementos ? "" : undefined}>
          <Botao variante="quieto" icone="ver-elementos" aria-pressed={verElementos} aria-keyshortcuts={ATALHO_DE_VER_ELEMENTOS.texto} title={`Mostra o tipo de cada bloco na margem (${ATALHO_DE_VER_ELEMENTOS.texto})`} onMouseDown={semTirarOFoco} onClick={aoAlternarVerElementos}>
            Ver elementos
          </Botao>
        </span>
      )}
    </div>
  );
}

function Separador() {
  return <span className="md-barra__separador" aria-hidden="true" />;
}

/**
 * Um campo de valor da barra (a letra, o tamanho, a entrelinha): o valor do bloco do cursor, com a setinha. Na R6a só
 * mostra; o clique, a setinha e a seta para baixo abrem o ⚙ do bloco. Sem valor (o bloco não tem), fica apagado.
 */
function CampoDeValor({ rotulo, valor, largura, aoAbrir }: { rotulo: string; valor?: string; largura: number; aoAbrir: () => void }) {
  return (
    // data-ajustes: o clique aqui não conta como "clique fora" dos ajustes (senão o mesmo mousedown os abria e fechava).
    <span className="md-barra__campo" style={{ width: largura }} data-ajustes="">
      <CampoComLista
        rotulo={rotulo}
        title={valor ? `${rotulo}: ${valor}. Abre os ajustes do bloco (${ATALHO_DOS_AJUSTES.texto})` : rotulo}
        value={valor ?? ""}
        placeholder="—"
        readOnly
        disabled={!valor}
        onChange={() => {}}
        aberta={false}
        aoAlternar={(abrir) => abrir && aoAbrir()}
        onMouseDown={(ev) => {
          ev.preventDefault();
          aoAbrir();
        }}
      />
    </span>
  );
}

/** O campo do tipo do bloco: abre a lista dos tipos (a mesma de hoje, no desenho do Menu). Apagado quando o bloco não muda de tipo. */
function CampoDoTipo({ editor, rotulo, tipoAtual, podeMudar, largura, resumo }: { editor: EditorTipTap; rotulo: string; tipoAtual: string | null; podeMudar: boolean; largura: number; resumo: string | null }) {
  const [aberta, setAberta] = useState(false);
  // O bloco do cursor deixou de poder mudar de tipo: a lista se fecha.
  useEffect(() => {
    if (!podeMudar) setAberta(false);
  }, [podeMudar]);
  const lista = (_id: string, ancora: React.RefObject<HTMLElement | null>): ReactNode => (
    <Menu
      rotulo="Tipo do bloco"
      ancora={ancora}
      largura={272}
      aoFechar={() => setAberta(false)}
      itens={TIPOS_DO_MENU.map<ItemDoMenu>((t) => ({
        tipo: "item",
        id: t.para,
        rotulo: t.rotulo,
        atalho: t.atalho,
        marcado: t.para === tipoAtual,
        aoEscolher: () => editor.chain().focus().transformarBloco(t.para).run(),
      }))}
    />
  );
  return (
    <span className="md-barra__campo" style={{ width: largura }}>
      <CampoComLista
        rotulo="Tipo do bloco"
        title={[resumo, podeMudar ? "Muda o tipo do bloco, sem perder o texto" : "Este bloco não muda de tipo"].filter(Boolean).join(". ")}
        value={rotulo}
        readOnly
        disabled={!podeMudar}
        onChange={() => {}}
        aberta={aberta}
        aoAlternar={setAberta}
        lista={lista}
        onMouseDown={(ev) => {
          ev.preventDefault();
          if (podeMudar) setAberta(!aberta);
        }}
      />
    </span>
  );
}
