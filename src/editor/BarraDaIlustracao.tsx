// A barra da figura e da tabela onde o cursor está (R6c, M-14): mora dentro da barra de ferramentas, no lugar dos botões de
// inserir, e não flutua mais sobre o texto. Com as peças comuns e os ícones da seção 4 de reforma-decisoes-visual.md.
//
// A tabela (R4b-2): "Tabela ▾" e oito à vista: linha abaixo, tirar a linha, coluna à direita, tirar a coluna, juntar células,
// separar células, "Larguras…" e apagar. Na janela estreita (R4b-5), só "Tabela ▾", linha abaixo, coluna à direita e apagar; o
// resto vai para o "Tabela ▾" (ficha, seção 6). O que se mexe uma vez só (o alinhamento das células, o fio, o cabeçalho, a
// fonte) também mora no "Tabela ▾", depois da troca Tabela · Quadro.
//
// A figura (R3b): "Figura ▾" (como chamar: as espécies do modelo), "Trocar…", "Largura ▾", "Fonte…" e apagar. Na janela
// estreita, só o "Figura ▾" e o apagar: "Trocar…", a largura e a fonte vão para o menu.

import { useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import type { EditorState } from "@tiptap/pm/state";
import type { AlinhamentoDaCelula, Referencia } from "../documento/modelo";
import { especiesDoModelo, mesmaEspecie } from "../modelos/ilustracoes";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { BotaoDeMenu, type ItemDoMenu } from "../pecas/Menu";
import type { NomeDeIcone } from "../pecas/funcoes";
import { useLarguraDaJanela } from "../telas/moldura/useLarguraDaJanela";
import { JANELA_ESTREITA } from "../telas/moldura/lugar-do-texto";
import { JanelinhaDaFonte } from "./FonteDaObra";
import { apagarIlustracao, ilustracaoDoCursor, mudarIlustracao } from "./ilustracoes";
import { JanelinhaDaLargura, rotuloDaLargura } from "./LarguraDaTabela";
import { alinhamentoDaSelecao, alinharCelulas, colunaDoCursor, fioDaSelecao, gradeDoBloco, juntarCelulas, largurasDaGrade, ligarFio, podeJuntar, podeSeparar, separarCelula } from "./tabela";
import type { TitulosDoTrabalho } from "./titulos";

const LARGURAS_DA_FIGURA = [100, 80, 60, 50, 40, 30];
/** A largura do "Tabela ▾" e do "Figura ▾": cabe "Primeira linha é o cabeçalho" com a marca, sem reticências. */
export const LARGURA_DO_MENU = 304;

/** As espécies quando não há modelo (o documento de exemplo): as da ABNT de antes da 3n-2a. */
const ESPECIES_SEM_MODELO = ["Figura", "Gráfico", "Quadro"];

/** Mousedown sem foco: o editor não perde a seleção quando se clica num botão da barra. */
const semTirarOFoco = (ev: React.MouseEvent) => ev.preventDefault();

export default function BarraDaIlustracao({
  editor,
  titulos,
  aoEscolherImagem,
  emDuasColunas,
  lerReferencias,
  aoCitar,
}: {
  editor: EditorTipTap | null;
  /** O modelo do trabalho: as espécies que ele lista vão no "Figura ▾" (3n-2a). */
  titulos: TitulosDoTrabalho;
  aoEscolherImagem: (pos: number) => void;
  /** O modelo põe o texto em duas colunas (regra "colunas" da Página): só então "Ocupar as duas colunas" aparece. */
  emDuasColunas: boolean;
  /** Sem isto (o documento de exemplo do Editor de modelo), não há citações: a barra não tem "Fonte…". */
  lerReferencias?: () => Referencia[];
  aoCitar?: () => void;
}) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const il = e ? ilustracaoDoCursor(e.state) : null;
      if (!il) return null;
      const primeiraLinha = il.no.firstChild && il.tipo === "tabela" ? il.no.child(1)?.firstChild : null;
      const grade = il.tipo === "tabela" ? gradeDoBloco(e!.state, il.pos) : null;
      return {
        tipo: il.tipo,
        pos: il.pos,
        especie: (il.no.attrs.especie as string | null) ?? "figura",
        largura: il.no.attrs.largura ? Number(il.no.attrs.largura) : 0,
        fontePropria: !!il.no.attrs.fontePropria,
        duasColunas: !!il.no.attrs.duasColunas,
        cabecalho: primeiraLinha?.firstChild?.type.name === "tableHeader",
        // Os botões da tabela (3f-2): o que pode e o que está marcado na seleção de agora.
        juntar: il.tipo === "tabela" ? podeJuntar(e!.state) : null,
        separar: il.tipo === "tabela" ? podeSeparar(e!.state) : null,
        alinhamento: il.tipo === "tabela" ? alinhamentoDaSelecao(e!.state) : null,
        fio: il.tipo === "tabela" ? fioDaSelecao(e!.state) : false,
        // A largura das colunas (3l-2): a de cada coluna e a coluna do cursor. Em texto, para o seletor comparar.
        larguras: grade ? JSON.stringify(largurasDaGrade(grade.no)) : "[]",
        coluna: grade ? colunaDoCursor(e!.state, grade.pos) : null,
      };
    },
  });
  // 3n-2a (decisão 38, item 5): o "Figura ▾" oferece as espécies que o modelo lista. Uma espécie que o modelo não tem (o
  // trabalho trocou de norma) continua na lista, para não sumir.
  const modelo = useSyncExternalStore(titulos.ouvir, () => titulos.modelo);
  const estreita = useLarguraDaJanela() < JANELA_ESTREITA;
  // As janelinhas da barra ("Larguras…" e "Fonte…"): abrem embaixo de quem foi clicado (o botão, ou o "Tabela ▾").
  const [janelinha, setJanelinha] = useState<{ qual: "larguras" | "fonte"; ancora: RefObject<HTMLElement | null> } | null>(null);
  const ancoraDoMenu = useRef<HTMLSpanElement>(null);
  const ancoraDasLarguras = useRef<HTMLButtonElement>(null);
  const ancoraDaFonte = useRef<HTMLButtonElement>(null);
  const doModelo = (modelo && especiesDoModelo(modelo).length ? especiesDoModelo(modelo) : ESPECIES_SEM_MODELO).filter((e) => !mesmaEspecie(e, "figura"));
  if (!editor || !estado) return null;

  const mudar = (parcial: Record<string, unknown>) => {
    const tr = mudarIlustracao(editor.state, estado.pos, parcial);
    if (tr) editor.view.dispatch(tr);
  };
  const apagar = () => {
    const tr = apagarIlustracao(editor.state, estado.pos);
    if (tr) editor.view.dispatch(tr);
    editor.commands.focus();
  };
  const comando = (fazer: (c: ReturnType<EditorTipTap["chain"]>) => ReturnType<EditorTipTap["chain"]>) => () => fazer(editor.chain().focus()).run();
  const despachar = (fazer: (e: EditorState) => ReturnType<typeof juntarCelulas>) => () => {
    const tr = fazer(editor.state);
    if (tr) editor.view.dispatch(tr);
    editor.view.focus();
  };
  const voltar = (fazer: () => void) => () => {
    fazer();
    editor.commands.focus();
  };
  const eTabela = estado.tipo === "tabela";
  const quadro = estado.especie === "quadro";
  const nome = eTabela ? (quadro ? "quadro" : "tabela") : "figura";
  const artigo = nome === "quadro" ? "o" : "a";
  const chave = (id: string, rotulo: string, marcado: boolean, dica: string, fazer: () => void): ItemDoMenu => ({ tipo: "item", id, rotulo, marcado, chave: true, dica, aoEscolher: voltar(fazer) });
  /** O que se mexe uma vez só, nas duas barras: a fonte, "elaborado pelo próprio autor" e as duas colunas. */
  const daFonte = (): ItemDoMenu[] => [
    { tipo: "separador", id: "sep-fonte" },
    ...(lerReferencias && (eTabela || estreita)
      ? [{ tipo: "item", id: "fonte-da-obra", rotulo: "Fonte da obra…", dica: `Escolher uma obra cadastrada para a fonte d${artigo} ${nome}. A citação acompanha a obra e entra na lista de referências.`, aoEscolher: () => setJanelinha({ qual: "fonte", ancora: ancoraDoMenu }) } as ItemDoMenu]
      : []),
    chave("fonte-propria", "Elaborado pelo próprio autor", estado.fontePropria, `Marque quando ${artigo} ${nome} é sua. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).`, () => mudar({ fontePropria: !estado.fontePropria })),
    // 3n-4b: em largura cheia, no alto ou no pé da página. Só com duas colunas no modelo; se o bloco já a tem ligada e o
    // modelo voltou a uma coluna, o item fica, para a pessoa poder desligar.
    ...(emDuasColunas || estado.duasColunas
      ? [chave("duas-colunas", "Ocupar as duas colunas", estado.duasColunas, "Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.", () => mudar({ duasColunas: !estado.duasColunas }))]
      : []),
  ];
  const apagarBotao = (
    <BotaoDeIcone nome={`Apagar ${artigo} ${nome}`} icone="apagar" perigoso onMouseDown={semTirarOFoco} onClick={apagar} />
  );
  const janelinhas = (
    <>
      {janelinha?.qual === "larguras" && eTabela ? (
        <JanelinhaDaLargura editor={editor} posDoBloco={estado.pos} larguras={JSON.parse(estado.larguras)} coluna={estado.coluna} nome={nome} ancora={janelinha.ancora} aoFechar={() => setJanelinha(null)} />
      ) : null}
      {janelinha?.qual === "fonte" && lerReferencias ? (
        <JanelinhaDaFonte editor={editor} posDoBloco={estado.pos} lerReferencias={lerReferencias} aoAcrescentar={aoCitar} ancora={janelinha.ancora} aoFechar={() => setJanelinha(null)} />
      ) : null}
    </>
  );

  if (!eTabela) {
    const atual = estado.especie === "figura" ? undefined : estado.especie;
    const escolhida = atual === undefined ? "Figura" : (doModelo.find((e) => mesmaEspecie(e, atual)) ?? atual);
    const especies = atual === undefined || doModelo.some((e) => mesmaEspecie(e, atual)) ? doModelo : [...doModelo, atual];
    const primeira = (modelo && especiesDoModelo(modelo)[0]) || "Figura";
    const larguras = estado.largura && !LARGURAS_DA_FIGURA.includes(estado.largura) ? [...LARGURAS_DA_FIGURA, estado.largura].sort((a, b) => b - a) : LARGURAS_DA_FIGURA;
    const itensDaLargura = (): ItemDoMenu[] => [
      { tipo: "item", id: "largura-da-imagem", rotulo: "Tamanho da imagem", marcado: !estado.largura, aoEscolher: voltar(() => mudar({ largura: null })) },
      ...larguras.map<ItemDoMenu>((l) => ({ tipo: "item", id: `largura-${l}`, rotulo: `${l}% do texto`, marcado: estado.largura === l, aoEscolher: voltar(() => mudar({ largura: l })) })),
    ];
    const itensDaFigura = (): ItemDoMenu[] => [
      // Na janela estreita, "Trocar…" e a largura também moram aqui (a barra só tem lugar para o "Figura ▾" e o apagar).
      ...(estreita ? [{ tipo: "item", id: "trocar", rotulo: "Trocar a imagem…", aoEscolher: () => aoEscolherImagem(estado.pos) } as ItemDoMenu, { tipo: "separador", id: "sep-chamar" } as ItemDoMenu] : []),
      { tipo: "grupo", id: "chamar-de", rotulo: "Chamar de" },
      { tipo: "item", id: "figura", rotulo: "Figura", marcado: atual === undefined, aoEscolher: voltar(() => mudar({ especie: null })) },
      ...especies.map<ItemDoMenu>((e) => ({
        tipo: "item",
        id: `especie-${e}`,
        // A espécie que o modelo não tem conta com a primeira dele, como no PDF.
        rotulo: doModelo.some((x) => mesmaEspecie(x, e)) ? e : `${e} (sai como ${primeira})`,
        marcado: atual !== undefined && mesmaEspecie(e, atual),
        aoEscolher: voltar(() => mudar({ especie: e })),
      })),
      ...(estreita ? [{ tipo: "separador", id: "sep-largura" } as ItemDoMenu, { tipo: "grupo", id: "largura", rotulo: "Largura" } as ItemDoMenu, ...itensDaLargura()] : []),
      ...daFonte(),
    ];
    return (
      <span className="md-contexto" role="group" aria-label="Opções da figura">
        <span ref={ancoraDoMenu} className="md-contexto__menu">
          <BotaoDeMenu texto={escolhida} nome="Figura: como chamar e mais opções" largura={LARGURA_DO_MENU} itens={itensDaFigura} />
        </span>
        {estreita ? null : (
          <Botao variante="quieto" title="Escolher outra imagem do computador" onMouseDown={semTirarOFoco} onClick={() => aoEscolherImagem(estado.pos)}>
            Trocar…
          </Botao>
        )}
        {estreita ? null : (
          <BotaoDeMenu texto={estado.largura ? `Largura ${estado.largura}%` : "Largura"} nome="Largura da figura" largura={200} itens={itensDaLargura} />
        )}
        {lerReferencias && !estreita ? (
          <Botao
            ref={ancoraDaFonte}
            variante="quieto"
            aria-haspopup="dialog"
            aria-expanded={janelinha?.qual === "fonte"}
            title="Escolher uma obra cadastrada para a fonte desta figura. A citação acompanha a obra e entra na lista de referências."
            onMouseDown={semTirarOFoco}
            onClick={() => setJanelinha(janelinha?.qual === "fonte" ? null : { qual: "fonte", ancora: ancoraDaFonte })}
          >
            Fonte…
          </Botao>
        ) : null}
        {apagarBotao}
        {janelinhas}
      </span>
    );
  }

  // A tabela
  const motivoDe = (p: { pode: boolean; motivo?: string } | null) => (p && !p.pode ? p.motivo : undefined);
  const alinhar = (a: AlinhamentoDaCelula | null) => despachar((e) => alinharCelulas(e, a));
  const acoes: { id: string; icone: NomeDeIcone; nome: string; dica: string; motivo?: string; naEstreita: boolean; fazer: () => void }[] = [
    { id: "linha-abaixo", icone: "linha-abaixo", nome: "Linha abaixo", dica: "Acrescenta uma linha abaixo da linha do cursor (cada célula nova copia o alinhamento da de cima)", naEstreita: true, fazer: comando((c) => c.addRowAfter()) },
    { id: "tirar-a-linha", icone: "tirar-a-linha", nome: "Tirar a linha", dica: "Apaga a linha do cursor", naEstreita: false, fazer: comando((c) => c.deleteRow()) },
    { id: "coluna-a-direita", icone: "coluna-a-direita", nome: "Coluna à direita", dica: "Acrescenta uma coluna à direita da coluna do cursor", naEstreita: true, fazer: comando((c) => c.addColumnAfter()) },
    { id: "tirar-a-coluna", icone: "tirar-a-coluna", nome: "Tirar a coluna", dica: "Apaga a coluna do cursor", naEstreita: false, fazer: comando((c) => c.deleteColumn()) },
    { id: "juntar", icone: "juntar-celulas", nome: "Juntar células", dica: "Junta as células selecionadas numa só (o texto delas fica junto)", motivo: motivoDe(estado.juntar), naEstreita: false, fazer: despachar(juntarCelulas) },
    { id: "separar", icone: "separar-celulas", nome: "Separar células", dica: "Desfaz a junção: a célula volta a ser as células de antes", motivo: motivoDe(estado.separar), naEstreita: false, fazer: despachar(separarCelula) },
  ];
  const itensDaTabela = (): ItemDoMenu[] => [
    { tipo: "item", id: "tabela", rotulo: "Tabela", marcado: !quadro, aoEscolher: voltar(() => mudar({ especie: null })) },
    {
      tipo: "item",
      id: "quadro",
      rotulo: "Quadro",
      marcado: quadro,
      dica: "Quadro é a tabela de texto (palavras, e não números), com todos os fios. Na ABNT, conta como Quadro; numa norma sem quadro (a APA), sai como Tabela.",
      aoEscolher: voltar(() => mudar({ especie: "quadro" })),
    },
    // Na janela estreita, o que saiu da barra (ficha, seção 6, "Tabela ▾"), com os ícones da barra.
    ...(estreita
      ? [
          { tipo: "separador", id: "sep-saiu" } as ItemDoMenu,
          ...acoes
            .filter((a) => !a.naEstreita)
            .flatMap<ItemDoMenu>((a, i) => [
              ...(i === 2 ? [{ tipo: "separador", id: "sep-celulas" } as ItemDoMenu] : []),
              { tipo: "item", id: a.id, rotulo: a.nome, icone: a.icone, desativado: !!a.motivo, dica: a.motivo ?? a.dica, aoEscolher: a.fazer },
            ]),
          { tipo: "separador", id: "sep-larguras" } as ItemDoMenu,
          { tipo: "item", id: "larguras", rotulo: "Larguras das colunas…", dica: rotuloDaLargura(JSON.parse(estado.larguras)), aoEscolher: () => setJanelinha({ qual: "larguras", ancora: ancoraDoMenu }) } as ItemDoMenu,
        ]
      : []),
    { tipo: "separador", id: "sep-alinhar" },
    { tipo: "grupo", id: "alinhar", rotulo: "Alinhar as células" },
    { tipo: "item", id: "esq", rotulo: "À esquerda", marcado: estado.alinhamento === "à esquerda", dica: "Alinha o texto das células selecionadas à esquerda", aoEscolher: alinhar("à esquerda") },
    { tipo: "item", id: "cen", rotulo: "Ao centro", marcado: estado.alinhamento === "centralizado", dica: "Centraliza o texto das células selecionadas", aoEscolher: alinhar("centralizado") },
    { tipo: "item", id: "dir", rotulo: "À direita", marcado: estado.alinhamento === "à direita", dica: "Alinha o texto das células selecionadas à direita", aoEscolher: alinhar("à direita") },
    { tipo: "item", id: "modelo", rotulo: "Como o modelo", marcado: estado.alinhamento === null, dica: "Tira o alinhamento escolhido: as células voltam a seguir o modelo. O alinhamento só aparece na Prévia e no PDF.", aoEscolher: alinhar(null) },
    { tipo: "separador", id: "sep-fio" },
    chave("fio", "Fio embaixo", estado.fio, "Liga ou desliga um fio (uma linha) embaixo da linha selecionada", despachar(ligarFio)),
    chave("cabecalho", "Primeira linha é o cabeçalho", estado.cabecalho, "A primeira linha vira o cabeçalho da tabela (os nomes das colunas).", () => comando((c) => c.toggleHeaderRow())()),
    ...daFonte(),
  ];
  // O Quadro feito como tabela (3l-2): a barra diz "Quadro", e o "Tabela ▾" troca uma pela outra.
  return (
    <span className="md-contexto" role="group" aria-label={quadro ? "Opções do quadro" : "Opções da tabela"}>
      <span ref={ancoraDoMenu} className="md-contexto__menu">
        <BotaoDeMenu texto={quadro ? "Quadro" : "Tabela"} nome={`${quadro ? "Quadro" : "Tabela"}: trocar e mais opções`} largura={LARGURA_DO_MENU} itens={itensDaTabela} />
      </span>
      {acoes
        .filter((a) => !estreita || a.naEstreita)
        .map((a) => (
          <BotaoDeIcone
            key={a.id}
            nome={a.motivo ? `${a.nome}: ${a.motivo}` : a.nome}
            icone={a.icone}
            disabled={!!a.motivo}
            onMouseDown={semTirarOFoco}
            onClick={a.fazer}
          />
        ))}
      {estreita ? null : (
        <Botao
          ref={ancoraDasLarguras}
          variante="quieto"
          aria-haspopup="dialog"
          aria-expanded={janelinha?.qual === "larguras"}
          title={`${rotuloDaLargura(JSON.parse(estado.larguras))}. A largura das colunas ${nome === "quadro" ? "do quadro" : "da tabela"}, em porcentagem da largura do texto`}
          onMouseDown={semTirarOFoco}
          onClick={() => setJanelinha(janelinha?.qual === "larguras" ? null : { qual: "larguras", ancora: ancoraDasLarguras })}
        >
          Larguras…
        </Botao>
      )}
      {apagarBotao}
      {janelinhas}
    </span>
  );
}
