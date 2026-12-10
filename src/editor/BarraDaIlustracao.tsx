// As opções da figura ou da tabela onde o cursor está: a barra que flutua sobre o alto do texto (17e-C, item 3), uma linha só, com
// o que se usa ao montar a figura ou a tabela e um "⋯" no fim com o que se mexe uma vez só.

import { useState, useSyncExternalStore } from "react";
import { useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import type { EditorState } from "@tiptap/pm/state";
import type { AlinhamentoDaCelula, Referencia } from "../documento/modelo";
import { especiesDoModelo, mesmaEspecie } from "../modelos/ilustracoes";
import MenuSuspenso from "../telas/MenuSuspenso";
import type { ItemDeMenu } from "../telas/menus";
import { FonteDaObra } from "./FonteDaObra";
import { Icone, type NomeDoIcone } from "./icones";
import { apagarIlustracao, ilustracaoDoCursor, mudarIlustracao } from "./ilustracoes";
import { LarguraDaTabela } from "./LarguraDaTabela";
import { alinhamentoDaSelecao, alinharCelulas, colunaDoCursor, fioDaSelecao, gradeDoBloco, juntarCelulas, largurasDaGrade, ligarFio, podeJuntar, podeSeparar, separarCelula } from "./tabela";
import type { TitulosDoTrabalho } from "./titulos";

// As opções da figura ou da tabela onde o cursor está

const LARGURAS_DA_FIGURA = [100, 80, 60, 50, 40, 30];

/** As espécies quando não há modelo (o documento de exemplo): as da ABNT de antes da 3n-2a. */
const ESPECIES_SEM_MODELO = ["Figura", "Gráfico", "Quadro"];

export default function BarraDaIlustracao({
  editor,
  titulos,
  aoEscolherImagem,
  emDuasColunas,
  lerReferencias,
  aoCitar,
}: {
  editor: EditorTipTap | null;
  /** O modelo do trabalho: as espécies que ele lista vão no "Chamar de" (3n-2a). */
  titulos: TitulosDoTrabalho;
  aoEscolherImagem: (pos: number) => void;
  /** O modelo põe o texto em duas colunas (regra "colunas" da Página): só então a caixa "Ocupar as duas colunas" aparece. */
  emDuasColunas: boolean;
  /** Sem isto (o documento de exemplo do Editor de modelo), não há citações: a barra não tem "Fonte da obra…". */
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
  // 3n-2a (decisão 38, item 5): o "Chamar de" oferece as espécies que o modelo lista. Uma espécie
  // que o modelo não tem (o trabalho trocou de norma) continua na lista, para não sumir.
  const modelo = useSyncExternalStore(titulos.ouvir, () => titulos.modelo);
  // 17e-C: "Fonte da obra…" é um item do "⋯" da barra; a janelinha dela abre logo abaixo dele.
  const [fonteAberta, setFonteAberta] = useState(false);
  const doModelo = (modelo && especiesDoModelo(modelo).length ? especiesDoModelo(modelo) : ESPECIES_SEM_MODELO).filter((e) => !mesmaEspecie(e, "figura"));
  if (!editor || !estado) return null;
  const atual = estado.especie === "figura" ? undefined : estado.especie;
  const escolhida = atual === undefined ? "figura" : (doModelo.find((e) => mesmaEspecie(e, atual)) ?? atual);
  const especies = atual === undefined || doModelo.some((e) => mesmaEspecie(e, atual)) ? doModelo : [...doModelo, atual];
  const primeira = (modelo && especiesDoModelo(modelo)[0]) || "Figura";

  const mudar = (parcial: Record<string, unknown>) => {
    const tr = mudarIlustracao(editor.state, estado.pos, parcial);
    if (tr) editor.view.dispatch(tr);
  };
  const apagar = () => {
    const tr = apagarIlustracao(editor.state, estado.pos);
    if (tr) editor.view.dispatch(tr);
    editor.commands.focus();
  };
  const botao = (rotulo: string, titulo: string, fazer: () => void, classe = "") => (
    <button
      key={rotulo}
      type="button"
      className={`btn ${classe}`}
      title={titulo}
      onMouseDown={(ev) => {
        ev.preventDefault();
        fazer();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          fazer();
        }
      }}
    >
      {rotulo}
    </button>
  );
  const comando = (fazer: (c: ReturnType<EditorTipTap["chain"]>) => ReturnType<EditorTipTap["chain"]>) => () => fazer(editor.chain().focus()).run();
  const despachar = (fazer: (e: EditorState) => ReturnType<typeof juntarCelulas>) => () => {
    const tr = fazer(editor.state);
    if (tr) editor.view.dispatch(tr);
    editor.view.focus();
  };
  // O "⋯" no fim da barra (17e-C, item 3): o que se mexe uma vez só, e não ao montar a figura ou a tabela. Os itens que ligam e
  // desligam mostram o que está marcado; depois de escolher, o foco volta para o texto.
  const eTabela = estado.tipo === "tabela";
  const quadro = estado.especie === "quadro";
  const nome = eTabela ? (quadro ? "quadro" : "tabela") : "figura";
  const voltar = (fazer: () => void) => () => {
    fazer();
    editor.commands.focus();
  };
  const chave = (id: string, rotulo: string, marcado: boolean, dica: string, fazer: () => void): ItemDeMenu => ({ tipo: "opcao", id, rotulo, marcado, chave: true, dica, aoEscolher: voltar(fazer) });
  const itensDoMais = (): ItemDeMenu[] => [
    ...(eTabela
      ? [
          chave("fio", "Fio embaixo", estado.fio, "Liga ou desliga um fio (uma linha) embaixo da linha selecionada", despachar(ligarFio)),
          chave("cabecalho", "Primeira linha é o cabeçalho", estado.cabecalho, "A primeira linha vira o cabeçalho da tabela (os nomes das colunas).", () => comando((c) => c.toggleHeaderRow())()),
        ]
      : []),
    ...(lerReferencias
      ? [{ tipo: "acao", id: "fonte-da-obra", rotulo: "Fonte da obra…", dica: `Escolher uma obra cadastrada para a fonte desta ${nome}. A citação acompanha a obra e entra na lista de referências.`, aoEscolher: () => setFonteAberta(true) } as ItemDeMenu]
      : []),
    chave("fonte-propria", "Elaborado pelo próprio autor", estado.fontePropria, `Marque quando a ${nome} é sua. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).`, () => mudar({ fontePropria: !estado.fontePropria })),
    // 3n-4b: em largura cheia, no alto ou no pé da página. Só com duas colunas no modelo; se o bloco já a tem ligada e o modelo
    // voltou a uma coluna, o item fica, para a pessoa poder desligar.
    ...(emDuasColunas || estado.duasColunas
      ? [chave("duas-colunas", "Ocupar as duas colunas", estado.duasColunas, "Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.", () => mudar({ duasColunas: !estado.duasColunas }))]
      : []),
    { tipo: "separador", id: "sep-apagar" },
    {
      tipo: "acao",
      id: "apagar",
      rotulo: `Apagar ${nome}`,
      perigo: true,
      dica: `Apaga a ${nome} inteira, com o título e a fonte`,
      aoEscolher: voltar(apagar),
    },
  ];
  const mais = (
    <span className="mais-da-barra">
      <MenuSuspenso rotulo={<Icone nome="pontos" tamanho={18} />} rotuloAcessivel={`Mais opções d${eTabela && !quadro ? "a" : eTabela ? "o" : "a"} ${nome}`} titulo="Mais opções" classeDoBotao="btn quadrado" lado="direita" itens={itensDoMais} />
      {lerReferencias && <FonteDaObra editor={editor} posDoBloco={estado.pos} lerReferencias={lerReferencias} aoAcrescentar={aoCitar} controle={{ aberto: fonteAberta, aoFechar: () => setFonteAberta(false) }} />}
    </span>
  );

  if (estado.tipo === "figura") {
    const larguras = estado.largura && !LARGURAS_DA_FIGURA.includes(estado.largura) ? [...LARGURAS_DA_FIGURA, estado.largura].sort((a, b) => b - a) : LARGURAS_DA_FIGURA;
    return (
      <div className="ferramentas contexto" role="toolbar" aria-label="Opções da figura">
        <strong className="contexto-rotulo">Figura</strong>
        {botao("Trocar imagem", "Escolher outra imagem do computador", () => aoEscolherImagem(estado.pos))}
        <label className="campo-simples" title="As espécies que o modelo lista, cada uma com a sua contagem. Na APA, tudo é Figura.">
          <span className="texto-que-encolhe">Chamar de</span>
          <select className="seletor" aria-label="Chamar de" value={escolhida} onChange={(ev) => mudar({ especie: ev.target.value === "figura" ? null : ev.target.value })}>
            <option value="figura">Figura</option>
            {especies.map((e) => (
              <option key={e} value={e}>
                {/* A espécie que o modelo não tem conta com a primeira dele, como no PDF. */}
                {doModelo.some((x) => mesmaEspecie(x, e)) ? e : `${e} (sai como ${primeira})`}
              </option>
            ))}
          </select>
        </label>
        <label className="campo-simples">
          Largura
          <select className="seletor" value={estado.largura || ""} onChange={(ev) => mudar({ largura: ev.target.value ? Number(ev.target.value) : null })}>
            <option value="">Tamanho da imagem</option>
            {larguras.map((l) => (
              <option key={l} value={l}>
                {l}% do texto
              </option>
            ))}
          </select>
        </label>
        <span style={{ flex: 1 }} />
        {mais}
      </div>
    );
  }

  // Um botão da tabela com ícone. Apagado (aria-disabled) ele continua no lugar e explica o motivo ao passar o mouse.
  const botaoDaTabela = (p: {
    id: string;
    icone: NomeDoIcone;
    rotulo?: string;
    nome: string;
    dica: string;
    ligado?: boolean;
    motivo?: string;
    /** Linha e coluna: o ícone só aparece quando a barra é estreita (o nome some); numa barra larga, só o nome. */
    soIconeNaEstreita?: boolean;
    /** Em que ponto do encolher da barra o nome some (1 é o primeiro a sumir); veja o CSS dos "barra-do-bloco". */
    nivel?: 1 | 2;
    fazer: () => void;
  }) => (
    <button
      key={p.id}
      type="button"
      className={`btn ${p.rotulo ? "" : "quadrado"} ${p.ligado ? "on" : ""} ${p.motivo ? "apagado" : ""}`}
      aria-label={p.nome}
      aria-pressed={p.ligado === undefined ? undefined : p.ligado}
      aria-disabled={p.motivo ? true : undefined}
      title={p.motivo ?? p.dica}
      onMouseDown={(ev) => {
        ev.preventDefault();
        if (!p.motivo) p.fazer();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          if (!p.motivo) p.fazer();
        }
      }}
    >
      <Icone nome={p.icone} {...(p.soIconeNaEstreita ? { classe: "so-na-estreita" } : {})} />
      {/* "Do modelo" tem o ícone do "Alinhar à esquerda": o nome fica sempre à vista. */}
      {p.rotulo && <span className={p.id === "modelo" ? undefined : "rotulo-que-encolhe"} data-nivel={p.id === "modelo" ? undefined : (p.nivel ?? 1)}>{p.rotulo}</span>}
    </button>
  );
  const motivoDe = (p: { pode: boolean; motivo?: string } | null) => (p && !p.pode ? p.motivo : undefined);
  const alinhar = (a: AlinhamentoDaCelula | null) => despachar((e) => alinharCelulas(e, a));
  // O Quadro feito como tabela (3l-2): a barra diz "Quadro", e o "Chamar de" vira tabela em quadro e volta.
  return (
    <div className="ferramentas contexto" role="toolbar" aria-label={quadro ? "Opções do quadro" : "Opções da tabela"}>
      <strong className="contexto-rotulo">{quadro ? "Quadro" : "Tabela"}</strong>
      <label className="campo-simples" title="Quadro é a tabela de texto (palavras, e não números), com todos os fios. Na ABNT, conta como Quadro; numa norma sem quadro (a APA), sai como Tabela.">
        <span className="texto-que-encolhe">Chamar de</span>
        <select className="seletor" aria-label="Chamar de" value={nome} onChange={(ev) => mudar({ especie: ev.target.value === "quadro" ? "quadro" : null })}>
          <option value="tabela">Tabela</option>
          <option value="quadro">Quadro</option>
        </select>
      </label>
      <span className="contexto-sep" aria-hidden="true" />
      {/* Linha e coluna: o nome numa barra larga, só o ícone numa estreita (o nome continua na dica e para o leitor de tela). */}
      {botaoDaTabela({ id: "mais-linha", nivel: 2, icone: "linhaMais", rotulo: "+ Linha", nome: "Acrescentar linha", dica: "Acrescenta uma linha abaixo da linha do cursor (cada célula nova copia o alinhamento da de cima)", soIconeNaEstreita: true, fazer: comando((c) => c.addRowAfter()) })}
      {botaoDaTabela({ id: "menos-linha", nivel: 2, icone: "linhaMenos", rotulo: "− Linha", nome: "Apagar linha", dica: "Apaga a linha do cursor", soIconeNaEstreita: true, fazer: comando((c) => c.deleteRow()) })}
      {botaoDaTabela({ id: "mais-coluna", nivel: 2, icone: "colunaMais", rotulo: "+ Coluna", nome: "Acrescentar coluna", dica: "Acrescenta uma coluna à direita da coluna do cursor", soIconeNaEstreita: true, fazer: comando((c) => c.addColumnAfter()) })}
      {botaoDaTabela({ id: "menos-coluna", nivel: 2, icone: "colunaMenos", rotulo: "− Coluna", nome: "Apagar coluna", dica: "Apaga a coluna do cursor", soIconeNaEstreita: true, fazer: comando((c) => c.deleteColumn()) })}
      <LarguraDaTabela editor={editor} posDoBloco={estado.pos} larguras={JSON.parse(estado.larguras)} coluna={estado.coluna} nome={nome} />
      <span className="contexto-sep" aria-hidden="true" />
      {botaoDaTabela({
        id: "juntar",
        icone: "tabelaJuntar",
        rotulo: "Juntar células",
        nome: "Juntar células",
        dica: "Junta as células selecionadas numa só (o texto delas fica junto)",
        motivo: motivoDe(estado.juntar),
        fazer: despachar(juntarCelulas),
      })}
      {botaoDaTabela({
        id: "separar",
        icone: "tabelaSeparar",
        rotulo: "Separar",
        nome: "Separar célula juntada",
        dica: "Desfaz a junção: a célula volta a ser as células de antes",
        motivo: motivoDe(estado.separar),
        fazer: despachar(separarCelula),
      })}
      <span className="contexto-sep" aria-hidden="true" />
      {botaoDaTabela({ id: "esq", icone: "alinharEsquerda", nome: "Alinhar à esquerda", dica: "Alinha o texto das células selecionadas à esquerda", ligado: estado.alinhamento === "à esquerda", fazer: alinhar("à esquerda") })}
      {botaoDaTabela({ id: "cen", icone: "alinharCentro", nome: "Centralizar", dica: "Centraliza o texto das células selecionadas", ligado: estado.alinhamento === "centralizado", fazer: alinhar("centralizado") })}
      {botaoDaTabela({ id: "dir", icone: "alinharDireita", nome: "Alinhar à direita", dica: "Alinha o texto das células selecionadas à direita", ligado: estado.alinhamento === "à direita", fazer: alinhar("à direita") })}
      {botaoDaTabela({
        id: "modelo",
        icone: "alinharEsquerda",
        rotulo: "Do modelo",
        nome: "Alinhamento do modelo",
        dica: "Tira o alinhamento escolhido: as células voltam a seguir o modelo. O alinhamento só aparece na Prévia e no PDF.",
        ligado: estado.alinhamento === null,
        fazer: alinhar(null),
      })}
      <span style={{ flex: 1 }} />
      {mais}
    </div>
  );
}
