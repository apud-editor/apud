// A barra de ferramentas da tela de escrita (R6a): 46 px, na cor `superficie`, colada no cabeçalho (uma peça só, com a
// `sombra-topo` embaixo). Na ponta esquerda, sempre no mesmo lugar, o botão da Estrutura; depois os grupos de botões com
// os ícones da peça `Icone`. É uma parada só do Tab; dentro dela andam as setas (reforma-decisoes-ux.md, seção 3.1).
//
// Os campos de valor (o tipo do bloco, a letra, o tamanho, a entrelinha, o alinhamento) ganharam aqui só o desenho novo:
// cada valor no seu campo (R3a: sai o selo "No PDF: …"). O comportamento deles ("Todos os iguais · Só este", o valor
// escrito à mão, o menu que abre junto) é da R6k; até lá, abrir um campo abre o ⚙ do bloco, como o selo fazia.
//
// Na janela estreita (abaixo de 1360 px; reforma-decisoes-visual.md, seção 7, "A janela de 1000 px"): os cinco botões de
// inserir viram "+ Inserir ▾", "Ver elementos" vira só o ícone, o tipo do bloco fica com 112 px e a letra com 150 px. Abaixo
// de 1100 px, o sobrescrito e as listas também vão para o ⋯.

import { itensDoMenuDeInserir, jaExistem, type OpcaoDeInserir } from "../../editor/lista-de-inserir";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ChainedCommands } from "@tiptap/core";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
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
import { NO_DA_TABELA } from "../../documento/tiptap";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { ATALHO_DE_VER_ELEMENTOS, ATALHO_DOS_AJUSTES } from "../atalhos";
import { useParadaUnica } from "./paradas";
import { useLarguraDaJanela } from "./useLarguraDaJanela";
import { JANELA_ESTREITA } from "./lugar-do-texto";

/** Abaixo desta janela, o sobrescrito e as listas também vão para o ⋯. */
export const JANELA_MUITO_ESTREITA = 1100;

const ICONE_DO_ALINHAMENTO: Record<Alinhamento, NomeDeIcone> = {
  justificado: "alinhar-justificado",
  esquerda: "alinhar-esquerda",
  centro: "alinhar-centro",
  direita: "alinhar-direita",
};

/** O nome que o campo do tipo mostra com o cursor numa tabela: "Célula da tabela" ou, no quadro, "Quadro". Fora de tabela, nada. */
export function rotuloDaTabela(no: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined): string | null {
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
}

/** Mousedown sem foco: assim o editor não perde a seleção quando se clica num botão da barra. */
const semTirarOFoco = (ev: React.MouseEvent) => ev.preventDefault();

export default function BarraDeFerramentas({ editor, janela, aoInserir, aoInserirDaLista, titulos, ajustes, aoAbrirPainel, verElementos, aoAlternarVerElementos, estrutura }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const teclado = useParadaUnica(raiz);
  const largura = useLarguraDaJanela();
  const estreita = largura < JANELA_ESTREITA;
  const muitoEstreita = largura < JANELA_MUITO_ESTREITA;
  useSyncExternalStore(titulos.ouvir, () => titulos.versao);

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
        ajustavel: JSON.stringify(nota ? blocoDaNota(nota.nota) : blocoAjustavel(no)),
        ehNota: !!nota,
        negrito: e.isActive("bold"),
        italico: e.isActive("italic"),
        sobrescrito: e.isActive("superscript"),
        lista: e.isActive("bulletList"),
        listaEmSequencia: e.isActive("orderedList"),
        podeDesfazer: e.can().undo(),
        podeRefazer: e.can().redo(),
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
  const formatar = [
    { id: "negrito", icone: "negrito" as const, nome: "Negrito (Ctrl+B)", ligado: estado.negrito, fazer: cmd((c) => c.toggleBold()) },
    { id: "italico", icone: "italico" as const, nome: "Itálico (Ctrl+I)", ligado: estado.italico, fazer: cmd((c) => c.toggleItalic()) },
    { id: "sobrescrito", icone: "sobrescrito" as const, nome: "Sobrescrito (Ctrl+.)", ligado: estado.sobrescrito, fazer: cmd((c) => c.toggleSuperscript()), some: muitoEstreita },
    { id: "lista", icone: "lista" as const, nome: "Lista", ligado: estado.lista, fazer: cmd((c) => (c.toggleBulletList as () => ChainedCommands)()), some: muitoEstreita },
    { id: "lista-em-sequencia", icone: "lista-em-sequencia" as const, nome: "Lista em sequência", ligado: estado.listaEmSequencia, fazer: cmd((c) => (c.toggleOrderedList as () => ChainedCommands)()), some: muitoEstreita },
  ];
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
      <BotaoDeIcone nome="Desfazer (Ctrl+Z)" icone="desfazer" disabled={!estado.podeDesfazer} onMouseDown={semTirarOFoco} onClick={cmd((c) => c.undo())} />
      <BotaoDeIcone nome="Refazer (Ctrl+Y)" icone="refazer" disabled={!estado.podeRefazer} onMouseDown={semTirarOFoco} onClick={cmd((c) => c.redo())} />
      <Separador />
      <CampoDoTipo editor={editor} rotulo={rotuloDoTipo} tipoAtual={tipoAtual} podeMudar={estado.podeMudarDeTipo} largura={estreita ? 112 : 150} resumo={resumo} />
      <CampoDeValor rotulo="Letra" valor={valores.letra} largura={estreita ? 150 : 176} aoAbrir={abrirOsAjustes} />
      <CampoDeValor rotulo="Tamanho" valor={valores.tamanho} largura={76} aoAbrir={abrirOsAjustes} />
      <CampoDeValor rotulo="Entrelinha" valor={valores.entrelinha} largura={estreita ? 80 : 88} aoAbrir={abrirOsAjustes} />
      <BotaoDeIcone
        nome={valores.textoDoAlinhamento ? `Alinhamento: ${valores.textoDoAlinhamento} (${ATALHO_DOS_AJUSTES.texto})` : "Alinhamento"}
        icone={ICONE_DO_ALINHAMENTO[valores.alinhamento ?? "justificado"]}
        disabled={!valores.alinhamento}
        aria-haspopup="dialog"
        // Como os campos de valor: o clique aqui não conta como "clique fora" dos ajustes, e o botão abre e fecha.
        data-ajustes=""
        onMouseDown={semTirarOFoco}
        onClick={abrirOsAjustes}
      />
      <Separador />
      {formatar
        .filter((f) => !f.some)
        .map((f) => (
          <BotaoDeIcone key={f.id} nome={f.nome} icone={f.icone} ligado={f.ligado} onMouseDown={semTirarOFoco} onClick={f.fazer} />
        ))}
      {muitoEstreita ? (
        <BotaoDeMenu
          nome="Mais formatação"
          itens={() => formatar.filter((f) => f.some).map<ItemDoMenu>((f) => ({ tipo: "item", id: f.id, rotulo: f.nome, icone: f.icone, marcado: f.ligado, chave: true, aoEscolher: f.fazer }))}
        />
      ) : null}
      <Separador />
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
      <span className="md-barra__resto" />
      {estreita ? (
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
