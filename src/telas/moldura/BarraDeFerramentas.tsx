// A barra de ferramentas da tela de escrita (R6a): 46 px, na cor `superficie`, colada no cabeçalho (uma peça só, com a
// `sombra-topo` embaixo). Na ponta esquerda, sempre no mesmo lugar, o botão da Estrutura; depois os grupos de botões com
// os ícones da peça `Icone`. É uma parada só do Tab; dentro dela andam as setas (reforma-decisoes-ux.md, seção 3.1).
//
// Os campos de valor (o tipo do bloco, a letra, o tamanho, a entrelinha, o alinhamento): cada valor no seu campo (R3a:
// sai o selo "No PDF: …"). Desde a R6k, clicar num campo abre o menu junto, com o alcance ("Só este · Iguais · Trabalho todo") no alto, e o
// tamanho e a entrelinha se escrevem à mão (CamposDaBarra.tsx; a conta é de editor/campos-da-barra.ts).
//
// A barra de contexto (R6c, M-14): com o cursor numa tabela ou numa figura (ou a página em branco e o índice selecionados),
// as opções do bloco tomam o lugar dos botões de inserir, e "Ver elementos" fica só com o ícone, para caber. Na tabela e na
// figura (revisão das fotos da R6c, como no Google Docs), o que não vale ali sai da barra e dá lugar ao que vale: o "Tabela ▾"
// (ou o "Figura ▾") fica no lugar do campo do tipo; numa tabela, os botões de lista saem (a célula não tem lista) e o botão
// do alinhamento alinha o texto das células do cursor ou da seleção. Na Abertura
// (M-10), o campo do tipo diz em que elemento o cursor está, e o negrito, o itálico, o sublinhado, o sobrescrito, o subscrito e o desfazer valem nela.
//
// Na janela estreita (abaixo de 1360 px; reforma-decisoes-visual.md, seção 7, "A janela de 1000 px"): os cinco botões de
// inserir viram "+ Inserir ▾", "Ver elementos" vira só o ícone, o tipo do bloco fica com 112 px e a letra com 150 px. Abaixo
// de 1100 px, o sobrescrito, o subscrito e as listas também vão para o ⋯. Abaixo de 956 px (a janela em meia tela, R9a; com o
// cursor numa tabela, de 1000 px), a letra, o tamanho e a entrelinha saem da barra (ficam no ⚙ do bloco, Alt+F).

import { desfazer, podeDesfazer, podeRefazer, refazer } from "../../editor/historico-unico";
import { ALTURA_DA_LISTA_DE_INSERIR, itensDoMenuDeInserir, jaExistem, type OpcaoDeInserir } from "../../editor/lista-de-inserir";
import type { PecaDaAbertura } from "../pecas-da-abertura";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { ChainedCommands, Editor as CampoDaAbertura } from "@tiptap/core";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { haBarraDeContexto } from "../../editor/barra-de-contexto";
import { focoNaAbertura } from "../../editor/foco-na-abertura";
import { alinhamentoDaSelecao, alinharCelulas } from "../../editor/tabela";
import type { AlinhamentoDaCelula } from "../../documento/modelo";
import { BotaoDeIcone, Botao } from "../../pecas/Botao";
import { CampoComLista } from "../../pecas/Campo";
import { camposDoBloco, combinarCampos, type CampoDaBarra, type CampoDoBloco } from "../../editor/campos-da-barra";
import type { MudarTodos } from "../../editor/Ajustes";
import { nosTocados } from "../../editor/blocos-no-editor";
import type { AlcanceDaTela } from "../../editor/menu-do-campo";
import { BotaoDoAlinhamentoDaBarra, CampoDaLetraDaBarra, CampoDeValorDaBarra } from "./CamposDaBarra";
import { BotaoDeMenu, Menu, type ItemDoMenu } from "../../pecas/Menu";
import type { NomeDeIcone } from "../../pecas/funcoes";
import { blocoAtual, TIPOS_DE_BLOCO, TIPOS_DO_MENU } from "../../editor/blocos";
import { ehTransformavel } from "../../editor/transformar";
import { inserirQuebra } from "../../editor/extensoes";
import type { ControleDaJanela } from "../../editor/citacoes";
import type { TitulosDoTrabalho } from "../../editor/titulos";
import { blocoAjustavel, blocoDaNota, quadroDosValores, type BlocoAjustavel } from "../../editor/janelinha";
import { notaSelecionada } from "../../editor/notas";
import { NO_DA_FIGURA, NO_DA_TABELA, NO_DO_ALGORITMO, NO_DO_CODIGO } from "../../documento/tiptap";
import { codigoDoCursor } from "../../editor/codigo-no-texto";
import { ATALHO_DO_CODIGO, MARCA_DE_CODIGO } from "../../editor/marca-de-codigo";
import { ATALHO_DA_ESTRUTURA } from "../../editor/estrutura-recolhida";
import { ATALHO_DA_EQUACAO, ATALHO_DE_VER_ELEMENTOS } from "../atalhos";
import { useParadaUnica } from "./paradas";
import { useLarguraDaJanela } from "./useLarguraDaJanela";
import { JANELA_ESTREITA } from "./lugar-do-texto";
import { ATALHO_DO_SUBSCRITO } from "../../editor/marcas-da-altura";

/** Abaixo desta janela, o sobrescrito, o subscrito e as listas também vão para o ⋯. */
export const JANELA_MUITO_ESTREITA = 1100;
/** Abaixo desta janela (a janela encaixada em meia tela no Windows, R9a, W3), a barra não cabe inteira: os campos da letra, do
 *  tamanho e da entrelinha saem dela (ficam no ⚙ do bloco, Alt+F, e nas Configurações), e nada fica cortado na ponta. */
export const JANELA_DA_BARRA_INTEIRA = 956;
/** Abaixo desta janela, os campos do tipo, da letra e do tamanho cedem 8 px cada um, dentro e fora da tabela: assim os botões
 *  dela cabem sem que nada saia do lugar (R18b). */
export const JANELA_DOS_CAMPOS_APERTADOS = 1024;
/** Como a JANELA_DA_BARRA_INTEIRA, com o cursor numa tabela, que tem mais botões (R15a: o sublinhado). */
export const JANELA_DA_BARRA_DA_TABELA = 1000;

/** Abaixo desta janela, e até a estreita, os campos do tipo e da entrelinha cedem um pouco (20 e 8 px): com o botão do
 *  subscrito (R23), o "Ver elementos" passava da ponta da janela. O botão da equação (R27a-2) pediu mais 40 px, e o do código
 *  (R27d-1), mais 28. */
export const JANELA_DO_TIPO_MENOR = 1460;
/** Abaixo desta janela, a equação fica só no "Inserir ▾" e no Alt+= (R27a-2): o botão dela empurraria o "Ver elementos" para fora. */
export const JANELA_DO_BOTAO_DA_EQUACAO = 1432;
/** Abaixo desta janela, os campos do tipo, da letra e da entrelinha já têm a largura da janela estreita (R27d-1, o botão do código):
 *  assim nenhum botão sai da barra, nem numa tela de 1366 px. */
export const JANELA_DOS_CAMPOS_MENORES = 1400;

/** O ícone do alinhamento de uma célula da tabela. */
const ICONE_DA_CELULA: Record<AlinhamentoDaCelula, NomeDeIcone> = {
  "à esquerda": "alinhar-esquerda",
  centralizado: "alinhar-centro",
  "à direita": "alinhar-direita",
  "pela vírgula": "alinhar-pela-virgula",
};

/** O ícone do valor que vale para o bloco (o alinhamento do texto, a posição do título e da figura). */
const ICONE_DA_POSICAO: Record<string, NomeDeIcone> = {
  justificado: "alinhar-justificado",
  "à esquerda": "alinhar-esquerda",
  centralizado: "alinhar-centro",
  centralizada: "alinhar-centro",
  "à direita": "alinhar-direita",
};

/** O nome que o campo do tipo mostra com o cursor numa tabela: "Célula da tabela" ou, no quadro, "Quadro"; numa figura,
 * "Figura" (R6c; antes dizia "Parágrafo", o tipo da legenda). Fora delas, nada. */
export function rotuloDaTabela(no: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined): string | null {
  if (no?.type.name === NO_DA_FIGURA) return "Figura";
  if (no?.type.name === NO_DO_CODIGO) return "Código";
  if (no?.type.name === NO_DO_ALGORITMO) return "Algoritmo";
  if (!no || no.type.name !== NO_DA_TABELA) return null;
  return no.attrs.especie === "quadro" ? "Quadro" : "Célula da tabela";
}

interface Props {
  editor: EditorTipTap | null;
  janela?: ControleDaJanela;
  aoInserir: (o: "imagem" | "tabela" | "nota" | "equacao") => void;
  /** A lista de inserir inteira (o "Inserir ▾", R6b): o mesmo que o menu Inserir do cabeçalho e a "/" fazem. */
  aoInserirDaLista: (o: OpcaoDeInserir) => void;
  /** O grupo "Abertura" do "Inserir ▾" (R8c): as peças de agora e quem as põe. Sem isto (o Editor de modelo), o grupo não aparece. */
  abertura?: { pecas: () => readonly PecaDaAbertura[]; aoEscolher: (p: PecaDaAbertura) => void };
  titulos: TitulosDoTrabalho;
  /** A letra: o que a tela do trabalho faz com as escolhas dele (R6k). */
  aoMudarTodos?: MudarTodos;
  /** O menu do tamanho, da entrelinha e do alinhamento (R6k-4): o que ele lê ao abrir e como grava. */
  alcanceDaTela?: AlcanceDaTela;
  verElementos: boolean;
  aoAlternarVerElementos: () => void;
  /** A Estrutura está à mostra (ao lado ou por cima do texto)? E como pedi-la. Sem isto (o Editor de modelo), não há botão. */
  estrutura?: { aberta: boolean; aoAlternar: () => void; /** O nome da gaveta da esquerda, quando não é a Estrutura (o índice do Editor de modelo). */ nome?: string };
  /** As barras de contexto (a da tabela e da figura, a da página em branco, a do índice): cada uma só aparece no bloco dela. */
  contexto?: ReactNode;
  /** O "Tabela ▾" ou o "Figura ▾": no lugar do campo do tipo, com o cursor numa tabela ou numa figura. */
  contextoNoTipo?: ReactNode;
}

/** Mousedown sem foco: assim o editor não perde a seleção quando se clica num botão da barra. */
const semTirarOFoco = (ev: React.MouseEvent) => ev.preventDefault();

const NOME_DO_CODIGO_NA_FRASE = `Código na frase (${ATALHO_DO_CODIGO.texto})`;
const NOME_DO_SUBSCRITO = `Subscrito (${ATALHO_DO_SUBSCRITO.texto})`;

/** O negrito, o itálico, o sublinhado, o sobrescrito e o subscrito no cursor de um campo da Abertura (M-10), ou nada sem campo. */
function marcasDoCampo(e: CampoDaAbertura | null): { negrito: boolean; italico: boolean; sublinhado: boolean; sobrescrito: boolean; subscrito: boolean; codigo: boolean } | null {
  if (!e || e.isDestroyed) return null;
  return { negrito: e.isActive("bold"), italico: e.isActive("italic"), sublinhado: e.isActive("underline"), sobrescrito: e.isActive("superscript"), subscrito: e.isActive("subscript"), codigo: e.isActive(MARCA_DE_CODIGO) };
}

export default function BarraDeFerramentas({ editor, janela, aoInserir, aoInserirDaLista, abertura, titulos, aoMudarTodos, alcanceDaTela, verElementos, aoAlternarVerElementos, estrutura, contexto, contextoNoTipo }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const teclado = useParadaUnica(raiz);
  // O que o leitor de tela ouve depois de uma mudança pelos campos (R6k-4: no lugar do aviso).
  const [falado, setFalado] = useState("");
  const anunciar = (frase: string) => {
    // A mesma frase de novo também é dita: limpa antes.
    setFalado("");
    requestAnimationFrame(() => setFalado(frase));
  };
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
        // R6k-4: todos os blocos que a seleção toca (a barra mostra "—" quando os valores diferem).
        ajustaveis: nota ? null : JSON.stringify(nosTocados(e.state.doc, e.state.selection.from, e.state.selection.to).map((n) => blocoAjustavel(n)).filter(Boolean)),
        ehNota: !!nota,
        negrito: e.isActive("bold"),
        italico: e.isActive("italic"),
        sublinhado: e.isActive("underline"),
        sobrescrito: e.isActive("superscript"),
        subscrito: e.isActive("subscript"),
        codigo: e.isActive(MARCA_DE_CODIGO),
        // Dentro de um programa (R27d-1) não há negrito nem outra marca: os botões ficam apagados.
        noPrograma: !!codigoDoCursor(e.state),
        lista: e.isActive("bulletList"),
        listaEmSequencia: e.isActive("orderedList"),
        // Um histórico só, de texto e de configuração (R6k-2): apagado só sem nada dos dois.
        podeDesfazer: podeDesfazer(e.state),
        podeRefazer: podeRefazer(e.state),
        contexto: haBarraDeContexto(e.state),
      };
    },
  });

  const botaoDaEstrutura = estrutura ? (
    <BotaoDeIcone
      nome={`${estrutura.nome ?? "Estrutura"} (${ATALHO_DA_ESTRUTURA.texto})`}
      icone="estrutura"
      ligado={estrutura.aberta}
      aria-keyshortcuts={ATALHO_DA_ESTRUTURA.texto}
      onMouseDown={semTirarOFoco}
      onClick={estrutura.aoAlternar}
    />
  ) : null;

  if (!editor || !estado) {
    return (
      <section className="md-regiao" aria-label="Barra de ferramentas">
        <div ref={raiz} className="md-barra" role="toolbar" aria-label="Formatação do texto" {...teclado}>
          {botaoDaEstrutura}
        </div>
      </section>
    );
  }

  const bloco = estado.ajustavel ? JSON.parse(estado.ajustavel) : null;
  const blocos: BlocoAjustavel[] = estado.ajustaveis ? JSON.parse(estado.ajustaveis) : bloco ? [bloco] : [];
  const campos = camposDosBlocos(titulos.modelo, titulos.base ?? titulos.modelo, naAbertura ? [] : blocos);
  // O que vale no PDF para o bloco ("No PDF: Título 1 · negrito, maiúsculas · numerado"): a dica do campo do tipo.
  const resumo = titulos.modelo ? quadroDosValores(titulos.modelo, titulos.tipo, bloco) : null;
  const usoDosCampos = { editor, titulos, aoMudarTodos, ...(alcanceDaTela ? { alcanceDaTela } : {}), anunciar };
  const alinhamentoAtivo = campos.alinhamento.opcoes.find((o) => o.ativa)?.escrito;
  // Vários blocos selecionados: o campo do tipo diz quantos (R6k-4).
  const rotuloDoTipo = blocos.length > 1 && !estado.naTabela ? `${blocos.length} blocos` : (estado.naTabela ?? (TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco) ?? TIPOS_DE_BLOCO[0]).rotulo);
  const tipoAtual = TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco)?.para ?? null;

  const cmd = (fazer: (c: ChainedCommands) => ChainedCommands) => () => fazer(editor.chain().focus()).run();
  const andarDaBarra = (andar: (v: EditorTipTap["view"]) => boolean) => {
    andar(editor.view);
    editor.commands.focus();
  };
  // Na Abertura (M-10), o negrito, o itálico, o sublinhado, o sobrescrito e o subscrito valem no campo do foco; a lista não existe lá.
  const noCampo = (fazer: (c: ChainedCommands) => ChainedCommands) => () => {
    if (naAbertura?.campo) fazer(naAbertura.campo.chain().focus()).run();
  };
  // O campo de um título (R27e-3) não tem negrito, sublinhado nem código: os botões deles ficam apagados.
  const aceita = (marca: string) => !!campo && !!naAbertura?.campo?.schema.marks[marca];
  const formatar = naAbertura
    ? [
        { id: "negrito", icone: "negrito" as const, nome: "Negrito (Ctrl+B)", ligado: !!campo?.negrito, apagado: !aceita("bold"), fazer: noCampo((c) => c.toggleBold()) },
        { id: "italico", icone: "italico" as const, nome: "Itálico (Ctrl+I)", ligado: !!campo?.italico, apagado: !aceita("italic"), fazer: noCampo((c) => c.toggleItalic()) },
        { id: "sublinhado", icone: "sublinhado" as const, nome: "Sublinhado (Ctrl+U)", ligado: !!campo?.sublinhado, apagado: !aceita("underline"), fazer: noCampo((c) => c.toggleUnderline()) },
        { id: "sobrescrito", icone: "sobrescrito" as const, nome: "Sobrescrito (Ctrl+.)", ligado: !!campo?.sobrescrito, apagado: !aceita("superscript"), fazer: noCampo((c) => c.toggleSuperscript()), some: muitoEstreita },
        { id: "subscrito", icone: "subscrito" as const, nome: NOME_DO_SUBSCRITO, ligado: !!campo?.subscrito, apagado: !aceita("subscript"), fazer: noCampo((c) => c.toggleSubscript()), some: muitoEstreita },
        { id: "codigo", icone: "codigo-na-frase" as const, nome: NOME_DO_CODIGO_NA_FRASE, ligado: !!campo?.codigo, apagado: !aceita(MARCA_DE_CODIGO), fazer: noCampo((c) => c.alternarCodigo()), some: muitoEstreita },
        { id: "lista", icone: "lista" as const, nome: "Lista", ligado: false, apagado: true, fazer: () => {}, some: muitoEstreita },
        { id: "lista-em-sequencia", icone: "lista-em-sequencia" as const, nome: "Lista em sequência", ligado: false, apagado: true, fazer: () => {}, some: muitoEstreita },
      ]
    : [
        { id: "negrito", icone: "negrito" as const, nome: "Negrito (Ctrl+B)", ligado: estado.negrito, apagado: estado.noPrograma, fazer: cmd((c) => c.toggleBold()) },
        { id: "italico", icone: "italico" as const, nome: "Itálico (Ctrl+I)", ligado: estado.italico, apagado: estado.noPrograma, fazer: cmd((c) => c.toggleItalic()) },
        { id: "sublinhado", icone: "sublinhado" as const, nome: "Sublinhado (Ctrl+U)", ligado: estado.sublinhado, apagado: estado.noPrograma, fazer: cmd((c) => c.toggleUnderline()) },
        { id: "sobrescrito", icone: "sobrescrito" as const, nome: "Sobrescrito (Ctrl+.)", ligado: estado.sobrescrito, apagado: estado.noPrograma, fazer: cmd((c) => c.toggleSuperscript()), some: muitoEstreita },
        { id: "subscrito", icone: "subscrito" as const, nome: NOME_DO_SUBSCRITO, ligado: estado.subscrito, apagado: estado.noPrograma, fazer: cmd((c) => c.toggleSubscript()), some: muitoEstreita },
        { id: "codigo", icone: "codigo-na-frase" as const, nome: NOME_DO_CODIGO_NA_FRASE, ligado: estado.codigo, apagado: estado.noPrograma, fazer: cmd((c) => c.alternarCodigo()), some: muitoEstreita },
        // Numa tabela, os botões de lista saem: a célula não aceita lista.
        ...(estado.emTabela || estado.noPrograma
          ? []
          : [
              { id: "lista", icone: "lista" as const, nome: "Lista", ligado: estado.lista, apagado: false, fazer: cmd((c) => (c.toggleBulletList as () => ChainedCommands)()), some: muitoEstreita },
              { id: "lista-em-sequencia", icone: "lista-em-sequencia" as const, nome: "Lista em sequência", ligado: estado.listaEmSequencia, apagado: false, fazer: cmd((c) => (c.toggleOrderedList as () => ChainedCommands)()), some: muitoEstreita },
            ]),
      ];
  const cede = largura < JANELA_DOS_CAMPOS_APERTADOS ? 8 : 0;
  const tipoMenor = largura < JANELA_DO_TIPO_MENOR;
  const camposMenores = largura < JANELA_DOS_CAMPOS_MENORES;
  const larguraDoTipo = (camposMenores ? 112 : tipoMenor ? 130 : 150) - cede;
  const semOsCampos = largura < (estado.naTabela && !naAbertura ? JANELA_DA_BARRA_DA_TABELA : JANELA_DA_BARRA_INTEIRA);
  // A barra de contexto toma o lugar dos botões de inserir (M-14); na Abertura, nem uma nem outros (ela tem o "+ Adicionar").
  const comContexto = !naAbertura && estado.contexto && !!contexto;
  const verSoIcone = estreita || comContexto;
  const inserir: { id: string; icone: NomeDeIcone; nome: string; fazer: () => void }[] = [
    ...(janela ? [{ id: "citar", icone: "citar" as const, nome: "Citar (ou digite @ no texto)", fazer: () => janela.abrirParaInserir("botao", editor.state.selection.to) }] : []),
    { id: "tabela", icone: "tabela", nome: "Tabela (dá para colar da planilha)", fazer: () => aoInserir("tabela") },
    { id: "figura", icone: "figura", nome: "Figura: escolha a imagem no computador", fazer: () => aoInserir("imagem") },
    ...(largura >= JANELA_DO_BOTAO_DA_EQUACAO ? [{ id: "equacao", icone: "equacao" as const, nome: `Equação (${ATALHO_DA_EQUACAO.texto})`, fazer: () => aoInserir("equacao") }] : []),
    { id: "nota", icone: "nota-de-rodape", nome: "Nota de rodapé", fazer: () => aoInserir("nota") },
    { id: "quebra", icone: "quebra-de-pagina", nome: "Quebra de página (Ctrl+Enter)", fazer: () => inserirQuebra(editor) },
  ];

  return (
    <section className="md-regiao" aria-label="Barra de ferramentas">
      <div ref={raiz} className="md-barra" role="toolbar" aria-label="Formatação do texto" data-estreita={estreita ? "" : undefined} {...teclado}>
        {botaoDaEstrutura}
        {botaoDaEstrutura ? <Separador /> : null}
        <BotaoDeIcone nome="Desfazer (Ctrl+Z)" icone="desfazer" disabled={naAbertura ? !naAbertura.podeDesfazer : !estado.podeDesfazer} onMouseDown={semTirarOFoco} onClick={naAbertura ? naAbertura.desfazer : () => andarDaBarra(desfazer)} />
        <BotaoDeIcone nome="Refazer (Ctrl+Y)" icone="refazer" disabled={naAbertura ? !naAbertura.podeRefazer : !estado.podeRefazer} onMouseDown={semTirarOFoco} onClick={naAbertura ? naAbertura.refazer : () => andarDaBarra(refazer)} />
        <Separador />
        {!naAbertura && estado.naTabela && contextoNoTipo ? (
          // Na largura do campo do tipo: o que vem depois não sai do lugar ao entrar na tabela (R18b).
          <span className="md-barra__campo" style={{ width: larguraDoTipo }}>
            {contextoNoTipo}
          </span>
        ) : (
          <CampoDoTipo editor={editor} rotulo={naAbertura?.nome ?? rotuloDoTipo} tipoAtual={naAbertura ? null : tipoAtual} podeMudar={!naAbertura && estado.podeMudarDeTipo} largura={larguraDoTipo} resumo={naAbertura ? null : resumo} />
        )}
        {semOsCampos ? null : (
          <>
            <CampoDaLetraDaBarra campo={campos.letra} {...usoDosCampos} largura={(camposMenores ? 150 : 164) - cede} />
            <CampoDeValorDaBarra campo={campos.tamanho} {...usoDosCampos} largura={(muitoEstreita ? 76 : 84) - cede} />
            <CampoDeValorDaBarra campo={campos.entrelinha} {...usoDosCampos} largura={camposMenores ? 72 : tipoMenor ? 80 : 88} />
          </>
        )}
        {estado.emTabela && !naAbertura ? (
          // Numa tabela, o alinhamento é o das células do cursor ou da seleção, como no Word e no Google Docs.
          <BotaoDeMenu
            nome="Alinhar o texto das células"
            icone={estado.alinhamentoDaCelula && estado.alinhamentoDaCelula !== "misto" ? ICONE_DA_CELULA[estado.alinhamentoDaCelula] : ICONE_DA_POSICAO[alinhamentoAtivo ?? "justificado"] ?? "alinhar-esquerda"}
            largura={232}
            itens={() =>
              (
                [
                  ["modelo", "Como o modelo", null],
                  ["esq", "À esquerda", "à esquerda"],
                  ["cen", "Ao centro", "centralizado"],
                  ["dir", "À direita", "à direita"],
                  ["vir", "Pela vírgula", "pela vírgula"],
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
          <BotaoDoAlinhamentoDaBarra campo={campos.alinhamento} {...usoDosCampos} icone={ICONE_DA_POSICAO[alinhamentoAtivo ?? ""] ?? "alinhar-justificado"} />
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
            {/* Os botões ficam à vista como atalhos (a 1360 px ou mais); o "Inserir ▾" mostra a lista inteira, a mesma do menu Inserir e da "/". */}
            {estreita ? null : inserir.map((i) => <BotaoDeIcone key={i.id} nome={i.nome} icone={i.icone} onMouseDown={semTirarOFoco} onClick={i.fazer} />)}
            <BotaoDeMenu
              texto="Inserir"
              icone="novo"
              nome="Inserir"
              largura={272}
              busca={{ rotulo: "Buscar o que inserir", dica: "Buscar o que inserir" }}
              alturaMaxima={ALTURA_DA_LISTA_DE_INSERIR}
              itens={() => itensDoMenuDeInserir({ existentes: jaExistem(editor.state, editor.storage), podeCitar: !!janela, aoEscolher: (i) => aoInserirDaLista(i.opcao), ...(abertura ? { abertura: { pecas: abertura.pecas(), lugar: "menu" as const, aoEscolher: abertura.aoEscolher } } : {}) })}
            />
          </>
        )}
        <span className="md-barra__resto" />
        <span className="ap-so-leitor" role="status" aria-live="polite">
          {falado}
        </span>
        {verSoIcone ? (
          <BotaoDeIcone nome={`Ver elementos (${ATALHO_DE_VER_ELEMENTOS.texto})`} icone="ver-elementos" ligado={verElementos} aria-keyshortcuts={ATALHO_DE_VER_ELEMENTOS.texto} onMouseDown={semTirarOFoco} onClick={aoAlternarVerElementos} />
        ) : (
          <span className="md-barra__ver" data-ligado={verElementos ? "" : undefined}>
            <Botao variante="quieto" icone="ver-elementos" aria-pressed={verElementos} aria-keyshortcuts={ATALHO_DE_VER_ELEMENTOS.texto} data-dica={`Mostra o tipo de cada bloco na margem (${ATALHO_DE_VER_ELEMENTOS.texto})`} onMouseDown={semTirarOFoco} onClick={aoAlternarVerElementos}>
              Ver elementos
            </Botao>
          </span>
        )}
      </div>
    </section>
  );
}

function Separador() {
  return <span className="md-barra__separador" aria-hidden="true" />;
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
        data-dica={[resumo, podeMudar ? "Muda o tipo do bloco, sem perder o texto" : "Este bloco não muda de tipo"].filter(Boolean).join(". ")}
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

/** Os quatro campos para os blocos selecionados (R6k-4): cada um combinado entre os blocos que o têm. */
function camposDosBlocos(modelo: Parameters<typeof camposDoBloco>[0], base: Parameters<typeof camposDoBloco>[1], blocos: BlocoAjustavel[]): Record<CampoDaBarra, CampoDoBloco> {
  if (blocos.length <= 1) return camposDoBloco(modelo, base, blocos[0] ?? null);
  const todos = blocos.map((b) => camposDoBloco(modelo, base, b));
  const um = (id: CampoDaBarra) => combinarCampos(todos.map((c) => c[id]));
  return { letra: todos[0].letra, tamanho: um("tamanho"), entrelinha: um("entrelinha"), alinhamento: um("alinhamento") };
}
