// A barra da figura e da tabela onde o cursor está (R6c, M-14): mora dentro da barra de ferramentas, no lugar dos botões de
// inserir, e não flutua mais sobre o texto. Com as peças comuns e os ícones da seção 4 de reforma-decisoes-visual.md.
//
// A tabela (R4b-2): "Tabela ▾" e oito à vista: linha abaixo, tirar a linha, coluna à direita, tirar a coluna, juntar células,
// separar células, o "⋯" das propriedades e apagar. Desde a revisão das fotos da R6c, o "Tabela ▾" mora no lugar do campo do
// tipo (parte="menu") e só troca Tabela por Quadro; o resto mora no lugar dos botões de inserir (parte="barra"). Na janela
// estreita (abaixo de 1360 px), juntar e separar vão para o "Tabela ▾" (com os botões de lista fora da barra, os outros
// cabem). O que se mexe uma vez só (as larguras, o cabeçalho, o alinhamento, a borda inferior, a fonte) mora na janelinha
// "Propriedades da tabela", aberta pelo "⋯", como no Word e no Google Docs (PropriedadesDaTabela.tsx).
//
// A figura (R3b): "Figura ▾" (como chamar: as espécies do modelo), "Trocar…", "Largura ▾", "Fonte…" e apagar. Na janela
// estreita, só o "Figura ▾" e o apagar: "Trocar…", a largura e a fonte vão para o menu.
//
// O código de programação (R27d-1): "Código ▾" (a fonte e as duas colunas), a linguagem, "Numerar as linhas" e apagar. Na janela
// estreita, "Numerar as linhas" vai para o "Código ▾". O algoritmo (R27d-2) tem a mesma barra, sem a linguagem.
//
// R26b: antes do apagar, também na janela estreita, "Adicionar imagem" e, com duas imagens ou mais, a arrumação delas. Com
// uma imagem selecionada, "Trocar…" e o apagar valem só para ela, e as dicas dizem qual é.

import { useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import type { EditorState } from "@tiptap/pm/state";
import { ARRUMACOES, MAXIMO_DE_PARTES, type Referencia } from "../documento/modelo";
import { arrumacaoDoNo } from "../documento/tiptap";
import { especiesDoModelo, mesmaEspecie } from "../modelos/ilustracoes";
import { formaDasPartes, letraNaFigura } from "../modelos/partes-da-figura";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import { BotaoDeMenu, type ItemDoMenu } from "../pecas/Menu";
import type { NomeDeIcone } from "../pecas/funcoes";
import { useLarguraDaJanela } from "../telas/moldura/useLarguraDaJanela";
import { JANELA_ESTREITA } from "../telas/moldura/lugar-do-texto";
import { JanelinhaDaFonte } from "./FonteDaObra";
import { LINGUAGENS, LINGUAGENS_MAIS_USADAS, nomeQueSeLe } from "../codigo/linguagens";
import { despacharComoPasso } from "./historico-unico";
import { apagarIlustracao, ilustracaoDoCursor, mudarIlustracao } from "./ilustracoes";
import { apagarParte, arrumarPartes, imagensQueCabem, partesDaFigura, parteSelecionada } from "./partes-da-figura";
import { JanelinhaDasPropriedades } from "./PropriedadesDaTabela";
import { DICA_DO_TITULO_CURTO, JanelinhaDoTituloCurto, NOME_DO_TITULO_CURTO } from "./TituloCurto";
import { gradeDoBloco, juntarCelulas, largurasDaGrade, linhasDeCabecalho, podeJuntar, podeSeparar, porLinhasDeCabecalho, separarCelula } from "./tabela";
import type { TitulosDoTrabalho } from "./titulos";

/** Onde uma imagem escolhida ou solta entra: numa figura nova, no lugar de uma imagem, a mais numa figura ou num ponto do texto. */
export type LugarDaImagem = { tipo: "nova" } | { tipo: "trocar" | "parte" | "acrescentar" | "ponto"; pos: number };

const NOMES_DAS_ARRUMACOES = { 1: "Uma por linha", 2: "Duas por linha", 3: "Três por linha" } as const;

const LARGURAS_DA_FIGURA = [100, 80, 60, 50, 40, 30];
/** A largura do "Figura ▾": cabe "Elaborado pelo próprio autor" e "Ocupar as duas colunas" com a marca, sem reticências. */
export const LARGURA_DO_MENU = 304;
/** A largura do "Tabela ▾" na janela estreita, com o que saiu da barra (na larga, só a troca Tabela · Quadro: 168 px, como
 * na ficha, seção 6). */
export const LARGURA_DO_MENU_DA_TABELA = 248;

/** As espécies quando não há modelo (o documento de exemplo): as da ABNT de antes da 3n-2a. */
const ESPECIES_SEM_MODELO = ["Figura", "Gráfico", "Quadro"];

const NUMERAR_AS_LINHAS = "Numerar as linhas";
const DICA_DE_NUMERAR = "Um número ao lado de cada linha. Com ele, dá para apontar para uma linha no texto: digite # e o número dela.";
const DICA_DE_NUMERAR_OS_PASSOS = "Um número ao lado de cada passo. A entrada e a saída não se numeram. Para apontar para um deles no texto, digite # e o número.";

/** As linguagens do código (R27d-1): "Nenhuma", as mais usadas daqui e as outras. Quem procura acha também pelos outros nomes ("py", "js"). */
export function itensDaLinguagem(atual: string | undefined, aoEscolher: (linguagem: string | null) => void): ItemDoMenu[] {
  const item = (id: string, rotulo: string, outros: readonly string[] = []): ItemDoMenu => ({ tipo: "item", id: `linguagem-${id}`, rotulo, textoDeBusca: [rotulo, id, ...outros].join(" "), marcado: atual === id, aoEscolher: () => aoEscolher(id) });
  const usadas = LINGUAGENS_MAIS_USADAS.map((id) => LINGUAGENS.find((l) => l.id === id)!);
  return [
    { tipo: "item", id: "sem-linguagem", rotulo: "Nenhuma", marcado: !atual, aoEscolher: () => aoEscolher(null) },
    // Uma linguagem que veio de fora e não está na lista ("mermaid") continua à vista.
    ...(atual && !LINGUAGENS.some((l) => l.id === atual) ? [item(atual, atual)] : []),
    { tipo: "grupo", id: "mais-usadas", rotulo: "Mais usadas" },
    ...usadas.map((l) => item(l.id, l.nome, l.outros)),
    { tipo: "grupo", id: "outras", rotulo: "Outras" },
    ...LINGUAGENS.filter((l) => !LINGUAGENS_MAIS_USADAS.includes(l.id)).map((l) => item(l.id, l.nome, l.outros)),
  ];
}

/** Mousedown sem foco: o editor não perde a seleção quando se clica num botão da barra. */
const semTirarOFoco = (ev: React.MouseEvent) => ev.preventDefault();

export default function BarraDaIlustracao({
  editor,
  titulos,
  aoEscolherImagem,
  emDuasColunas,
  lerReferencias,
  aoCitar,
  aoCadastrar,
  parte,
}: {
  editor: EditorTipTap | null;
  /** O modelo do trabalho: as espécies que ele lista vão no "Figura ▾" (3n-2a). */
  titulos: TitulosDoTrabalho;
  aoEscolherImagem: (onde: LugarDaImagem) => void;
  /** O modelo põe o texto em duas colunas (regra "colunas" da Página): só então "Ocupar as duas colunas" aparece. */
  emDuasColunas: boolean;
  /** Sem isto (o documento de exemplo do Editor de modelo), não há citações: a barra não tem "Fonte…". */
  lerReferencias?: () => Referencia[];
  aoCitar?: () => void;
  /** "Cadastrar uma obra" na "Fonte da obra" sem nenhuma obra (R14c). */
  aoCadastrar?: () => void;
  /** Onde esta parte mora na barra de ferramentas (revisão das fotos da R6c): o "Tabela ▾" (ou o "Figura ▾") no lugar do
   * campo do tipo ("menu"); o resto no lugar dos botões de inserir ("barra"). Sem isto, as duas juntas (os testes). */
  parte?: "menu" | "barra";
}) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const il = e ? ilustracaoDoCursor(e.state) : null;
      if (!il) return null;
      const grade = il.tipo === "tabela" ? gradeDoBloco(e!.state, il.pos) : null;
      return {
        tipo: il.tipo,
        pos: il.pos,
        especie: (il.no.attrs.especie as string | null) ?? "figura",
        largura: il.no.attrs.largura ? Number(il.no.attrs.largura) : 0,
        fontePropria: !!il.no.attrs.fontePropria,
        linguagem: (il.no.attrs.linguagem as string | null | undefined) ?? null,
        numerarLinhas: il.no.attrs.numerarLinhas === true,
        duasColunas: !!il.no.attrs.duasColunas,
        // As imagens de uma figura com partes (R26b), e a que está selecionada.
        quantas: il.tipo === "figura" ? partesDaFigura(il.no, il.pos).length : 0,
        cabem: il.tipo === "figura" ? imagensQueCabem(il.no) : 0,
        porLinha: arrumacaoDoNo(il.no.attrs),
        parte: parteSelecionada(e!.state)?.pos ?? null,
        ordem: parteSelecionada(e!.state)?.indice ?? 0,
        cabecalho: grade ? linhasDeCabecalho(grade.no) : 0,
        // Os botões da tabela (3f-2): o que pode e o que está marcado na seleção de agora.
        juntar: il.tipo === "tabela" ? podeJuntar(e!.state) : null,
        separar: il.tipo === "tabela" ? podeSeparar(e!.state) : null,
        // A largura das colunas (3l-2). Em texto, para o seletor comparar.
        larguras: grade ? JSON.stringify(largurasDaGrade(grade.no)) : "[]",
      };
    },
  });
  // 3n-2a (decisão 38, item 5): o "Figura ▾" oferece as espécies que o modelo lista. Uma espécie que o modelo não tem (o
  // trabalho trocou de norma) continua na lista, para não sumir.
  const modelo = useSyncExternalStore(titulos.ouvir, () => titulos.modelo);
  const estreita = useLarguraDaJanela() < JANELA_ESTREITA;
  // As janelinhas da barra ("Propriedades…" e "Fonte…"): abrem embaixo de quem foi clicado (o botão, ou o "Tabela ▾").
  const [janelinha, setJanelinha] = useState<{ qual: "propriedades" | "fonte" | "titulo-curto"; ancora: RefObject<HTMLElement | null> } | null>(null);
  const ancoraDoMenu = useRef<HTMLSpanElement>(null);
  const ancoraDasPropriedades = useRef<HTMLButtonElement>(null);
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
  const eAlgoritmo = estado.tipo === "algoritmo";
  const eCodigo = estado.tipo === "codigo" || eAlgoritmo;
  const quadro = estado.especie === "quadro";
  const nome = eAlgoritmo ? "algoritmo" : eCodigo ? "código" : eTabela ? (quadro ? "quadro" : "tabela") : "figura";
  const artigo = quadro || eCodigo ? "o" : "a";
  const chave = (id: string, rotulo: string, marcado: boolean, dica: string, fazer: () => void): ItemDoMenu => ({ tipo: "item", id, rotulo, marcado, chave: true, dica, aoEscolher: voltar(fazer) });
  /** O que se mexe uma vez só, nas duas barras: a fonte, "elaborado pelo próprio autor" e as duas colunas. */
  const daFonte = (): ItemDoMenu[] => [
    { tipo: "separador", id: "sep-fonte" },
    ...(lerReferencias && (eTabela || eCodigo || estreita)
      ? [{ tipo: "item", id: "fonte-da-obra", rotulo: "Fonte da obra…", dica: `Escolher uma obra cadastrada para a fonte d${artigo} ${nome}. A citação acompanha a obra e entra na lista de referências.`, aoEscolher: () => setJanelinha({ qual: "fonte", ancora: ancoraDoMenu }) } as ItemDoMenu]
      : []),
    { tipo: "item", id: "titulo-curto", rotulo: `${NOME_DO_TITULO_CURTO}…`, dica: DICA_DO_TITULO_CURTO, aoEscolher: () => setJanelinha({ qual: "titulo-curto", ancora: ancoraDoMenu }) },
    chave("fonte-propria", "Elaborado pelo próprio autor", estado.fontePropria, `Marque quando ${artigo} ${nome} é ${artigo === "o" ? "seu" : "sua"}. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).`, () => mudar({ fontePropria: !estado.fontePropria })),
    // 3n-4b: em largura cheia, no alto ou no pé da página. Só com duas colunas no modelo; se o bloco já a tem ligada e o
    // modelo voltou a uma coluna, o item fica, para a pessoa poder desligar.
    ...(emDuasColunas || estado.duasColunas
      ? [chave("duas-colunas", "Ocupar as duas colunas", estado.duasColunas, "Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.", () => mudar({ duasColunas: !estado.duasColunas }))]
      : []),
  ];
  // R26b: com uma imagem da figura selecionada, "a imagem (b)".
  const daParte = estado.parte === null ? null : `a imagem ${letraNaFigura(modelo ? formaDasPartes(modelo) : { letra: "(a)" }, estado.ordem)}`;
  const apagarAParte = () => {
    const tr = apagarParte(editor.state, estado.parte!);
    if (tr) editor.view.dispatch(tr);
    editor.commands.focus();
  };
  const apagarBotao = (
    <BotaoDeIcone nome={daParte ? `Apagar ${daParte}` : `Apagar ${artigo} ${nome}`} icone="apagar" perigoso onMouseDown={semTirarOFoco} onClick={daParte ? apagarAParte : apagar} />
  );
  const janelinhas = (
    <>
      {janelinha?.qual === "propriedades" && eTabela ? (
        <JanelinhaDasPropriedades
          editor={editor}
          estado={estado}
          nome={quadro ? "quadro" : "tabela"}
          emDuasColunas={emDuasColunas}
          aoMudarCabecalho={(linhas) => {
            const tr = porLinhasDeCabecalho(editor.state, estado.pos, linhas);
            if (tr) editor.view.dispatch(tr);
          }}
          aoMudar={mudar}
          aoEscolherAFonte={lerReferencias ? () => setJanelinha({ qual: "fonte", ancora: janelinha.ancora }) : undefined}
          aoEscreverOTituloCurto={() => setJanelinha({ qual: "titulo-curto", ancora: janelinha.ancora })}
          ancora={janelinha.ancora}
          aoFechar={() => setJanelinha(null)}
        />
      ) : null}
      {janelinha?.qual === "titulo-curto" ? <JanelinhaDoTituloCurto key={estado.pos} editor={editor} posDoBloco={estado.pos} ancora={janelinha.ancora} aoFechar={() => setJanelinha(null)} /> : null}
      {janelinha?.qual === "fonte" && lerReferencias ? (
        <JanelinhaDaFonte editor={editor} posDoBloco={estado.pos} lerReferencias={lerReferencias} aoAcrescentar={aoCitar} aoCadastrar={aoCadastrar} ancora={janelinha.ancora} aoFechar={() => setJanelinha(null)} />
      ) : null}
    </>
  );

  if (eCodigo) {
    const mudarComoPasso = (parcial: Record<string, unknown>) => {
      const tr = mudarIlustracao(editor.state, estado.pos, parcial);
      if (tr) despacharComoPasso(editor.view, tr);
    };
    const numerar = () => mudarComoPasso({ numerarLinhas: !estado.numerarLinhas });
    const linguagem = estado.linguagem ?? undefined;
    const rotulo = eAlgoritmo ? "Algoritmo" : "Código";
    const dicaDeNumerar = eAlgoritmo ? DICA_DE_NUMERAR_OS_PASSOS : DICA_DE_NUMERAR;
    const doCodigo = (): ItemDoMenu[] => {
      const [, ...fonte] = daFonte();
      return estreita ? [chave("numerar-linhas", NUMERAR_AS_LINHAS, estado.numerarLinhas, dicaDeNumerar, numerar), { tipo: "separador", id: "sep-numerar" }, ...fonte] : fonte;
    };
    const menuDoCodigo = (
      <span ref={ancoraDoMenu} className="md-contexto__menu">
        <BotaoDeMenu texto={rotulo} nome={`${rotulo}: mais opções`} largura={LARGURA_DO_MENU} itens={doCodigo} />
      </span>
    );
    if (parte === "menu")
      return (
        <span className="md-contexto md-contexto--tipo" role="group" aria-label={rotulo}>
          {menuDoCodigo}
          {janelinhas}
        </span>
      );
    return (
      <span className="md-contexto" role="group" aria-label={`Opções do ${nome}`}>
        {parte === "barra" ? null : menuDoCodigo}
        {eAlgoritmo ? null : (
          <span className="md-contexto__linguagem">
            <BotaoDeMenu
              texto={nomeQueSeLe(linguagem) || "Linguagem"}
              nome="Linguagem do código"
              largura={264}
              alturaMaxima={420}
              busca={{ rotulo: "Buscar a linguagem", semNada: "Nenhuma linguagem com esse nome" }}
              itens={() => itensDaLinguagem(linguagem, (l) => voltar(() => mudarComoPasso({ linguagem: l }))())}
            />
          </span>
        )}
        {estreita ? null : (
          <span className="md-contexto__liga" data-ligado={estado.numerarLinhas ? "" : undefined}>
            <Botao variante="quieto" aria-pressed={estado.numerarLinhas} data-dica={dicaDeNumerar} onMouseDown={semTirarOFoco} onClick={voltar(numerar)}>
              {NUMERAR_AS_LINHAS}
            </Botao>
          </span>
        )}
        {apagarBotao}
        {janelinhas}
      </span>
    );
  }

  if (!eTabela) {
    const atual = estado.especie === "figura" ? undefined : estado.especie;
    const escolhida = atual === undefined ? "Figura" : (doModelo.find((e) => mesmaEspecie(e, atual)) ?? atual);
    const especies = atual === undefined || doModelo.some((e) => mesmaEspecie(e, atual)) ? doModelo : [...doModelo, atual];
    const primeira = (modelo && especiesDoModelo(modelo)[0]) || "Figura";
    const larguras = estado.largura && !LARGURAS_DA_FIGURA.includes(estado.largura) ? [...LARGURAS_DA_FIGURA, estado.largura].sort((a, b) => b - a) : LARGURAS_DA_FIGURA;
    const itensDaLargura = (): ItemDoMenu[] => [
      // Com partes (R26b), a largura é do conjunto e começa em 100%: não há o tamanho de uma imagem só.
      ...(estado.quantas ? [] : [{ tipo: "item", id: "largura-da-imagem", rotulo: "Tamanho da imagem", marcado: !estado.largura, aoEscolher: voltar(() => mudar({ largura: null })) } as ItemDoMenu]),
      ...larguras.map<ItemDoMenu>((l) => ({ tipo: "item", id: `largura-${l}`, rotulo: `${l}% do texto`, marcado: (estado.largura || (estado.quantas ? 100 : 0)) === l, aoEscolher: voltar(() => mudar({ largura: l })) })),
    ];
    // Numa figura com partes, trocar é de uma imagem: sem nenhuma selecionada, o botão fica parado e diz por quê.
    const semQualTrocar = estado.quantas > 0 && !daParte ? "Clique antes na imagem que quer trocar" : undefined;
    const trocar = () => aoEscolherImagem(estado.parte === null ? { tipo: "trocar", pos: estado.pos } : { tipo: "parte", pos: estado.parte });
    const cheia = estado.cabem <= 0 ? `Uma figura tem até ${MAXIMO_DE_PARTES} imagens` : undefined;
    const itensDaArrumacao = (): ItemDoMenu[] =>
      ARRUMACOES.map((n) => ({
        tipo: "item",
        id: `arrumacao-${n}`,
        rotulo: NOMES_DAS_ARRUMACOES[n],
        marcado: estado.porLinha === n,
        aoEscolher: voltar(() => {
          const tr = arrumarPartes(editor.state, estado.pos, n);
          if (tr) editor.view.dispatch(tr);
        }),
      }));
    const itensDaFigura = (): ItemDoMenu[] => [
      // Na janela estreita, "Trocar…" e a largura também moram aqui (a barra só tem lugar para o "Figura ▾" e o apagar).
      ...(estreita ? [{ tipo: "item", id: "trocar", rotulo: daParte ? `Trocar ${daParte}…` : "Trocar a imagem…", desativado: !!semQualTrocar, dica: semQualTrocar, aoEscolher: trocar } as ItemDoMenu, { tipo: "separador", id: "sep-chamar" } as ItemDoMenu] : []),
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
    const menuDaFigura = (
      <span ref={ancoraDoMenu} className="md-contexto__menu">
        <BotaoDeMenu texto={escolhida} nome="Figura: como chamar e mais opções" largura={LARGURA_DO_MENU} itens={itensDaFigura} />
      </span>
    );
    if (parte === "menu")
      return (
        <span className="md-contexto md-contexto--tipo" role="group" aria-label="Figura">
          {menuDaFigura}
          {janelinhas}
        </span>
      );
    return (
      <span className="md-contexto" role="group" aria-label="Opções da figura">
        {parte === "barra" ? null : menuDaFigura}
        {estreita ? null : (
          <Botao variante="quieto" disabled={!!semQualTrocar} data-dica={semQualTrocar ?? (daParte ? `Trocar ${daParte} por outra do computador` : "Escolher outra imagem do computador")} onMouseDown={semTirarOFoco} onClick={trocar}>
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
            data-dica="Escolher uma obra cadastrada para a fonte desta figura. A citação acompanha a obra e entra na lista de referências."
            onMouseDown={semTirarOFoco}
            onClick={() => setJanelinha(janelinha?.qual === "fonte" ? null : { qual: "fonte", ancora: ancoraDaFonte })}
          >
            Fonte…
          </Botao>
        ) : null}
        <BotaoDeIcone
          nome={cheia ? `Adicionar imagem: ${cheia}` : "Adicionar imagem"}
          icone="adicionar-imagem"
          disabled={!!cheia}
          onMouseDown={semTirarOFoco}
          onClick={() => aoEscolherImagem({ tipo: "acrescentar", pos: estado.pos })}
        />
        {estado.quantas > 1 ? <BotaoDeMenu nome="Arrumação das imagens" icone="arrumar-imagens" largura={200} itens={itensDaArrumacao} /> : null}
        {apagarBotao}
        {janelinhas}
      </span>
    );
  }

  // A tabela
  const motivoDe = (p: { pode: boolean; motivo?: string } | null) => (p && !p.pode ? p.motivo : undefined);
  const acoes: { id: string; icone: NomeDeIcone; nome: string; dica: string; motivo?: string; naEstreita: boolean; fazer: () => void }[] = [
    { id: "linha-abaixo", icone: "linha-abaixo", nome: "Linha abaixo", dica: "Acrescenta uma linha abaixo da linha do cursor (cada célula nova copia o alinhamento da de cima)", naEstreita: true, fazer: comando((c) => c.addRowAfter()) },
    { id: "tirar-a-linha", icone: "tirar-a-linha", nome: "Tirar a linha", dica: "Apaga a linha do cursor", naEstreita: true, fazer: comando((c) => c.deleteRow()) },
    { id: "coluna-a-direita", icone: "coluna-a-direita", nome: "Coluna à direita", dica: "Acrescenta uma coluna à direita da coluna do cursor", naEstreita: true, fazer: comando((c) => c.addColumnAfter()) },
    { id: "tirar-a-coluna", icone: "tirar-a-coluna", nome: "Tirar a coluna", dica: "Apaga a coluna do cursor", naEstreita: true, fazer: comando((c) => c.deleteColumn()) },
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
            .flatMap<ItemDoMenu>((a) => [
              { tipo: "item", id: a.id, rotulo: a.nome, icone: a.icone, desativado: !!a.motivo, dica: a.motivo ?? a.dica, aoEscolher: a.fazer },
            ]),
        ]
      : []),
  ];
  // O Quadro feito como tabela (3l-2): a barra diz "Quadro", e o "Tabela ▾" troca uma pela outra.
  const menuDaTabela = (
    <span ref={ancoraDoMenu} className="md-contexto__menu">
      <BotaoDeMenu texto={quadro ? "Quadro" : "Tabela"} nome={`${quadro ? "Quadro" : "Tabela"}: trocar${estreita ? " e mais opções" : ""}`} largura={estreita ? LARGURA_DO_MENU_DA_TABELA : 168} itens={itensDaTabela} />
    </span>
  );
  if (parte === "menu")
    return (
      <span className="md-contexto md-contexto--tipo" role="group" aria-label={quadro ? "Quadro" : "Tabela"}>
        {menuDaTabela}
        {janelinhas}
      </span>
    );
  return (
    <span className="md-contexto" role="group" aria-label={quadro ? "Opções do quadro" : "Opções da tabela"}>
      {parte === "barra" ? null : menuDaTabela}
      {acoes
        // W35: na janela estreita, juntar e separar moram no "Tabela ▾", que parece só trocar a espécie; quando dá para
        // juntar (mais de uma célula selecionada) ou separar (a célula juntada), o botão aparece na barra também.
        .filter((a) => !estreita || a.naEstreita || (a.id === "juntar" && !!estado.juntar?.pode) || (a.id === "separar" && !!estado.separar?.pode))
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
      <BotaoDeIcone
        ref={ancoraDasPropriedades}
        nome={`Propriedades d${artigo} ${nome}`}
        icone="mais"
        aria-haspopup="dialog"
        aria-expanded={janelinha?.qual === "propriedades"}
        data-aceso={janelinha?.qual === "propriedades" ? "" : undefined}
        onMouseDown={semTirarOFoco}
        onClick={() => setJanelinha(janelinha?.qual === "propriedades" ? null : { qual: "propriedades", ancora: ancoraDasPropriedades })}
      />
      {apagarBotao}
      {janelinhas}
    </span>
  );
}
