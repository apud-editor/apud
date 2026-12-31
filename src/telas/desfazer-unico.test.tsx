// @vitest-environment jsdom
// Um desfazer só (R6k-2): cada porta de entrada da configuração (a barra, o ⚙, a página do bloco, a janela Configurações,
// as Escolhas do autor, a troca do modelo e "O modelo mudou") entra no mesmo histórico do texto, na ordem em que as coisas
// foram feitas. A tela de mentira daqui guarda a configuração como a TelaDoTrabalho guarda (lerConfiguracao e
// porConfiguracao) e usa as mesmas peças: o editor do Apud, a ConfiguracaoDoTrabalho e as teclas de fora do texto.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Editor } from "@tiptap/core";
import { act, createElement, useReducer } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { escreverArquivo, type Trabalho } from "../arquivos/formato";
import { aberturaVazia, dadosVazios, documentoVazio, type Bloco } from "../documento/modelo";
import { NO_DA_NOTA, blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { camposDoBloco } from "../editor/campos-da-barra";
import { escritaDoCampo } from "../editor/escrita-do-campo-no-teste";
import { gravarExcecoes, selecaoDoPainel } from "../editor/PainelDoCursor";
import { mudarOTrabalhoTodo } from "../modelos/alcance";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { andarNaJanela, desfazer, ligarAConfiguracao, mudarConfiguracao, podeDesfazer, refazer, ultimaMarca } from "../editor/historico-unico";
import { blocoAjustavel } from "../editor/janelinha";
import { notaNaTransacao } from "../editor/notas";
import { ELEMENTO_DA_NOTA } from "../modelos/excecoes";
import { escreverNaLinha } from "../editor/painel-controles";
import { escolherNaLista } from "../editor/teste-de-lista";
import { aplicarAjustes, modeloComAjustes } from "../modelos/ajustes";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { valorEfetivo } from "../modelos/herdar";
import { oQueMudou } from "../modelos/mudou";
import type { ModeloResolvido } from "../modelos/tipos";
import { estilosEmbutidos } from "../modelos/embutidos";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import Configuracoes from "./Configuracoes";
import { linhasDosAssuntos } from "./configuracoes-assuntos";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "./configuracao-do-trabalho";
import { linhasDoModeloMudou } from "./o-modelo-mudou";
import { destinoDoCtrlZ, ligarAsTeclasDoHistorico } from "./teclas-do-historico";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });

let editor: Editor | undefined;
let desligar: Array<() => void> = [];
afterEach(() => {
  for (const d of desligar) d();
  desligar = [];
  editor?.destroy();
  editor = undefined;
});

/** O trabalho aberto: o editor do texto e a configuração, guardada como a TelaDoTrabalho a guarda. */
function abrirTrabalho(inicio: Partial<EstadoDaConfiguracao> = {}, blocos: Bloco[] = [paragrafo("")]) {
  editor = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  const ed = editor;
  let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: abnt, ajustes: {}, pergunta: undefined, decisoes: {}, origem: null, atalhos: [], ...inicio };
  const ouvintes = new Set<() => void>();
  const configuracao = new ConfiguracaoDoTrabalho({
    ler: () => estado,
    por: (e) => {
      estado = e;
      for (const o of ouvintes) o();
    },
    historico: () => (antes, fazer, junto) => mudarConfiguracao(ed.view, antes, fazer, { junto }),
    estilos: estilosEmbutidos,
  });
  desligar.push(ligarAConfiguracao(ed, (e) => configuracao.andar(e as EstadoDaConfiguracao)));
  let relogio = 1_000_000;
  const escrever = (texto: string) => {
    for (const letra of texto) {
      const tr = ed.state.tr.insertText(letra);
      tr.time = relogio += 50;
      ed.view.dispatch(tr);
    }
  };
  ed.commands.setTextSelection(1);
  /** O modelo do trabalho com as escolhas dele (o que a barra e o PDF leem). */
  const modeloComEscolhas = () => {
    const a = estado.ajustes[estado.modelo.identificacao.nome] ?? {};
    return Object.keys(a).length ? aplicarAjustes(estado.modelo, a).modelo! : estado.modelo;
  };
  const tamanhoDoTexto = () => modeloComEscolhas().valores.get("texto")!.get("tamanho")!.texto;
  /** O arquivo inteiro, como seria gravado. */
  const arquivo = () => {
    const t: Trabalho = {
      nome: "Teste",
      modelo: estado.modelo,
      ajustes: estado.ajustes,
      criadoEm: "2026-12-18T00:00:00.000Z",
      modificadoEm: "2026-12-18T00:00:00.000Z",
      documento: { ...documentoVazio(), blocos: blocosDoEditor(ed.getJSON()) },
    };
    return escreverArquivo(t);
  };
  return { ed, configuracao, escrever, estado: () => estado, ouvintes, modeloComEscolhas, tamanhoDoTexto, arquivo, texto: () => ed.state.doc.textContent };
}

/**
 * O que a barra escreve ao escolher um valor: o tamanho e a entrelinha pelo menu em "Trabalho todo" (R6k-4, as escolhas
 * calculadas por `mudarOTrabalhoTodo`), a letra pelo "Trabalho todo" de sempre.
 */
function pelaBarra(t: ReturnType<typeof abrirTrabalho>, campo: "tamanho" | "entrelinha" | "letra", valor: string) {
  if (campo !== "letra") {
    const nome = t.estado().modelo.identificacao.nome;
    const calc = mudarOTrabalhoTodo(t.estado().modelo, t.estado().ajustes[nome] ?? {}, campo, valor);
    if (!calc.ok) throw new Error(calc.erro);
    const r = t.configuracao.mudarEscolhas(calc.resultado);
    if (!r.ok) throw new Error(r.erro);
    return r;
  }
  const bloco = blocoAjustavel(t.ed.state.doc.child(0))!;
  const c = camposDoBloco(t.modeloComEscolhas(), t.estado().modelo, bloco)[campo];
  const { elemento, escrita } = escritaDoCampo(c, "todos", valor);
  const r = t.configuracao.mudarTodos(elemento, escrita);
  if (!r.ok) throw new Error(r.erro);
  return r;
}

describe("o teste que falhava antes da R6k-2", () => {
  it("escrever, mudar o tamanho no trabalho todo, Ctrl+Z: o texto fica e o tamanho volta", () => {
    const t = abrirTrabalho();
    t.escrever("Uma frase.");
    expect(t.tamanhoDoTexto()).toBe("12 pt");
    pelaBarra(t, "tamanho", "14 pt");
    expect(t.tamanhoDoTexto()).toBe("14 pt");
    desfazer(t.ed.view);
    expect(t.texto()).toBe("Uma frase.");
    expect(t.tamanhoDoTexto()).toBe("12 pt");
  });
});

describe("a ordem misturada (o roteiro do Windows)", () => {
  it("frase, tamanho 14, outra frase: três Ctrl+Z voltam na ordem e três Ctrl+Y refazem", () => {
    const t = abrirTrabalho();
    t.escrever("Primeira. ");
    pelaBarra(t, "tamanho", "14 pt");
    t.escrever("Segunda.");
    const fotos: Array<[string, string]> = [];
    const foto = () => [t.texto(), t.tamanhoDoTexto()] as [string, string];
    fotos.push(foto());
    for (let i = 0; i < 3; i++) {
      desfazer(t.ed.view);
      fotos.push(foto());
    }
    expect(fotos).toEqual([
      ["Primeira. Segunda.", "14 pt"],
      ["Primeira. ", "14 pt"],
      ["Primeira. ", "12 pt"],
      ["", "12 pt"],
    ]);
    for (let i = 0; i < 3; i++) refazer(t.ed.view);
    expect(foto()).toEqual(["Primeira. Segunda.", "14 pt"]);
  });

  it("desfazer tudo devolve o mesmo arquivo, comparado inteiro; refazer tudo, o arquivo de depois", () => {
    const t = abrirTrabalho({}, [paragrafo("Começo.")]);
    const antes = t.arquivo();
    t.ed.commands.setTextSelection(8);
    t.escrever(" um");
    pelaBarra(t, "tamanho", "14 pt");
    t.escrever(" dois");
    pelaBarra(t, "entrelinha", "duplo");
    t.escrever(" três");
    t.configuracao.trocarModelo(apa);
    t.escrever(" quatro");
    const depois = t.arquivo();
    expect(depois).not.toBe(antes);
    while (podeDesfazer(t.ed.state)) desfazer(t.ed.view);
    expect(t.arquivo()).toBe(antes);
    while (refazer(t.ed.view));
    expect(t.arquivo()).toBe(depois);
  });
});

describe("uma por porta de entrada", () => {
  it("o ⚙ (“Todos os iguais” na janelinha): o alinhamento do parágrafo volta com o Ctrl+Z", () => {
    const t = abrirTrabalho();
    t.escrever("abc");
    // Ajustes.tsx › escolher: o ⚙ chama `aoMudarTodos(bloco.elemento, escrita)`.
    const r = t.configuracao.mudarTodos("paragrafo", [["alinhamento", "centralizado"]]);
    expect(r.ok).toBe(true);
    expect(JSON.stringify(t.estado().ajustes)).toContain("centralizado");
    desfazer(t.ed.view);
    expect(t.estado().ajustes).toEqual({});
    expect(t.texto()).toBe("abc");
    refazer(t.ed.view);
    expect(JSON.stringify(t.estado().ajustes)).toContain("centralizado");
  });

  // R8e (linha 6 da lista final): os ajustes da nota em "Iguais" esperam o "Salvar" e entram junto com a nota, num
  // passo só do Ctrl+Z (Editor.tsx › aoConfirmar da JanelaDaNota).
  it("a nota nova com “Iguais”: o Salvar põe a nota e o tamanho num passo só; um Ctrl+Z tira os dois", () => {
    const t = abrirTrabalho();
    t.escrever("abc");
    const de = t.ed.state.selection.from;
    const r = t.configuracao.mudarTodos(ELEMENTO_DA_NOTA, [["tamanho", "12 pt"]], (tr) => void notaNaTransacao(tr, "inserir", de, de, { trechos: [{ texto: "Nota." }] }));
    expect(r.ok).toBe(true);
    const temNota = () => {
      let tem = false;
      t.ed.state.doc.descendants((n) => void (n.type.name === NO_DA_NOTA && (tem = true)));
      return tem;
    };
    expect(temNota()).toBe(true);
    expect(JSON.stringify(t.estado().ajustes)).toContain("12 pt");
    desfazer(t.ed.view);
    expect(temNota()).toBe(false);
    expect(t.estado().ajustes).toEqual({});
    expect(t.texto()).toBe("abc");
    refazer(t.ed.view);
    expect(temNota()).toBe(true);
    expect(JSON.stringify(t.estado().ajustes)).toContain("12 pt");
  });

  it("a página do bloco e as linhas das Configurações (escreverNaLinha em “Todos os iguais”)", () => {
    const t = abrirTrabalho();
    t.escrever("abc");
    const linhas = linhasDosAssuntos(abnt, abnt, { paginaDeTitulo: false })["pagina-e-texto"].flatMap((g) => g.linhas);
    const margem = linhas.find((l) => l.propriedade === "margem superior")!;
    const alvo = { elemento: "paragrafo", escreverExcecoes: () => {} };
    const r = escreverNaLinha(margem, "todos", [["margem superior", "2 cm"]], alvo, t.modeloComEscolhas(), (e, x) => t.configuracao.mudarTodos(e, x));
    expect(r.erro).toBeNull();
    expect(t.modeloComEscolhas().valores.get(margem.todosEm)!.get("margem superior")!.texto).toBe("2 cm");
    desfazer(t.ed.view);
    expect(t.modeloComEscolhas().valores.get(margem.todosEm)!.get("margem superior")!.texto).toBe("3 cm");
  });

  it("as Escolhas do autor", () => {
    const t = abrirTrabalho();
    t.escrever("abc");
    const prenomes = escolhasDoTrabalho(abnt, {}).find((e) => e.chave === "estilo, prenomes")!;
    const outro = prenomes.opcoes.find((o) => o !== prenomes.atual)!;
    expect(t.configuracao.escolher(prenomes, outro)).toMatchObject({ ok: true });
    expect(escolhasDoTrabalho(abnt, t.estado().ajustes.ABNT).find((e) => e.chave === "estilo, prenomes")!.atual).toBe(outro);
    desfazer(t.ed.view);
    expect(t.estado().ajustes.ABNT ?? {}).toEqual({});
    expect(t.texto()).toBe("abc");
    refazer(t.ed.view);
    expect(escolhasDoTrabalho(abnt, t.estado().ajustes.ABNT).find((e) => e.chave === "estilo, prenomes")!.atual).toBe(outro);
  });

  it("trocar o modelo do trabalho (as escolhas de cada modelo ficam guardadas)", () => {
    const t = abrirTrabalho();
    pelaBarra(t, "tamanho", "14 pt");
    expect(t.configuracao.trocarModelo(apa).ok).toBe(true);
    expect(t.estado().modelo).toBe(apa);
    desfazer(t.ed.view);
    expect(t.estado().modelo).toBe(abnt);
    expect(t.tamanhoDoTexto()).toBe("14 pt");
    refazer(t.ed.view);
    expect(t.estado().modelo).toBe(apa);
  });

  it("a Latin Modern: de ABNT para APA e de volta, cada norma guarda a letra e o tamanho dela (R22)", () => {
    const t = abrirTrabalho();
    const letra = () => ["fonte", "tamanho"].map((p) => valorEfetivo(modeloComAjustes(t.estado().modelo, t.estado().ajustes), "texto", p)?.texto);
    const escolher = () => expect(t.configuracao.mudarTodos("texto", [["fonte", "Latin Modern"]]).ok).toBe(true);
    escolher();
    expect(letra()).toEqual(["Latin Modern", "12 pt"]);
    t.configuracao.trocarModelo(apa);
    expect(letra()).toEqual(["Times New Roman", "12 pt"]);
    escolher();
    // A letra muda, e o tamanho fica (R22b): cada um se escolhe sozinho.
    expect(letra()).toEqual(["Latin Modern", "12 pt"]);
    expect(t.configuracao.mudarTodos("texto", [["tamanho", "10 pt"]]).ok).toBe(true);
    expect(letra()).toEqual(["Latin Modern", "10 pt"]);
    t.configuracao.trocarModelo(abnt);
    expect(letra()).toEqual(["Latin Modern", "12 pt"]);
    t.configuracao.trocarModelo(apa);
    expect(letra()).toEqual(["Latin Modern", "10 pt"]);
  });

  it("a barra em “Só este” continua no histórico do editor, como um passo sozinho", () => {
    const t = abrirTrabalho({}, [paragrafo("Texto.")]);
    t.escrever("ab");
    // O caminho de verdade: o menu do campo e a página do bloco gravam a exceção pelo `gravarExcecoes` (R8h: o `escrever-na-barra` saiu).
    const sel = selecaoDoPainel(t.ed as never)!;
    gravarExcecoes(t.ed as never, sel, { alinhamento: "centralizado" });
    t.escrever("cd");
    desfazer(t.ed.view);
    expect(t.ed.state.doc.child(0).attrs.excecoes).toEqual({ alinhamento: "centralizado" });
    desfazer(t.ed.view);
    expect(t.ed.state.doc.child(0).attrs.excecoes).toBeNull();
    expect(t.texto()).toBe("abTexto.");
  });
});

/** O APA com a fonte do Texto mudada e uma revisão a mais, como se o Apud tivesse atualizado o modelo. */
function apaQueMudou() {
  const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(import.meta.dirname, "..", "..", "modelos", nome), "utf8") }));
  const novos = doApud.map((a) =>
    a.nome === "apa.txt" ? { ...a, conteudo: a.conteudo.replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + 1}`).replace(/^fonte: Times New Roman( +\|)/m, "fonte: Arial$1").replace(/^tamanho: 12 pt( +\|)/m, "tamanho: 11 pt$1") } : a,
  );
  return conferirModelos(novos).find((x) => x.resolvido?.identificacao.nome === "APA")!.resolvido!;
}

describe("as decisões de “O modelo mudou”", () => {
  const fonte = (m: ModeloResolvido) => m.valores.get("texto")!.get("fonte")!.texto;

  it("desfazer traz de volta a pergunta (e com ela a marca do cabeçalho); refazer decide de novo", () => {
    const atual = apaQueMudou();
    const mudou = oQueMudou(apa, atual)!;
    const pergunta = { atual, mudou };
    const t = abrirTrabalho({ modelo: apa, pergunta });
    t.escrever("abc");
    const linhas = linhasDoModeloMudou(mudou);
    const todas = Object.fromEntries(linhas.map((_, i) => [i, "atualizar" as const]));
    const r = t.configuracao.decidir(todas, { modelo: apa, ajustes: {} } as unknown as Trabalho);
    expect(r.ok && r.completo).toBe(true);
    expect(t.estado().pergunta).toBeUndefined();
    expect(fonte(t.estado().modelo)).toBe("Arial");
    desfazer(t.ed.view);
    expect(t.estado().pergunta).toBe(pergunta);
    expect(fonte(t.estado().modelo)).toBe(fonte(apa));
    expect(t.texto()).toBe("abc");
    refazer(t.ed.view);
    expect(t.estado().pergunta).toBeUndefined();
    expect(fonte(t.estado().modelo)).toBe("Arial");
  });

  it("uma linha de cada vez: cada decisão é um passo, e as que faltam voltam a faltar", () => {
    const atual = apaQueMudou();
    const pergunta = { atual, mudou: oQueMudou(apa, atual)! };
    const t = abrirTrabalho({ modelo: apa, pergunta });
    const base = { modelo: apa, ajustes: {} } as unknown as Trabalho;
    t.configuracao.decidir({ 0: "manter" }, base);
    const linhas = linhasDoModeloMudou(pergunta.mudou);
    if (linhas.length > 1) {
      expect(t.estado().decisoes).toEqual({ 0: "manter" });
      desfazer(t.ed.view);
      expect(t.estado().decisoes).toEqual({});
      expect(t.estado().origem).toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------
// A janela Configurações aberta e as teclas de fora do texto

let raiz: Root;
let div: HTMLDivElement;
beforeEach(() => {
  div = document.createElement("div");
  document.body.appendChild(div);
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
});

/** A janela Configurações ligada à configuração do trabalho e ao histórico, e o Ctrl+Z de fora do texto como na tela. */
function abrirAsConfiguracoes(t: ReturnType<typeof abrirTrabalho>) {
  const desde = ultimaMarca() + 1;
  desligar.push(
    ligarAsTeclasDoHistorico((destino, acao) => {
      if (destino === "janela") andarNaJanela(t.ed.view, acao, desde);
      else if (acao === "desfazer") desfazer(t.ed.view);
      else refazer(t.ed.view);
    }),
  );
  function Tela() {
    const [, redesenhar] = useReducer((n: number) => n + 1, 0);
    t.ouvintes.add(redesenhar);
    const e = t.estado();
    return createElement(Configuracoes, {
      assunto: "pagina-e-texto",
      aoTrocarAssunto: () => {},
      dados: { ...dadosVazios(), titulo: "Meu trabalho" },
      abertura: aberturaVazia(),
      nomeDaNorma: e.modelo.identificacao.nome,
      modelo: e.modelo,
      lerModelo: t.modeloComEscolhas,
      modelos: [{ id: "abnt", nome: "ABNT", grupo: "apud" as const }],
      escolhas: escolhasDoTrabalho(e.modelo, e.ajustes[e.modelo.identificacao.nome]),
      aoMudarDados: () => {},
      aoMudarAbertura: () => {},
      aoTrocarNorma: () => {},
      aoEscolher: (x, v) => void t.configuracao.escolher(x, v),
      aoMudarTodos: (el, x) => t.configuracao.mudarTodos(el, x),
      aoFechar: () => {},
    });
  }
  act(() => raiz.render(createElement(Tela)));
}

const margem = () => document.body.querySelector<HTMLInputElement>('.pc-linha[data-propriedade="margem superior"] input')!;
const ctrl = (tecla: "z" | "y", alvo: EventTarget) => {
  const ev = new KeyboardEvent("keydown", { key: tecla, ctrlKey: true, bubbles: true, cancelable: true });
  act(() => void alvo.dispatchEvent(ev));
  return ev.defaultPrevented;
};

describe("com a janela Configurações aberta", () => {
  it("mudar a margem e apertar Ctrl+Z: só a margem volta; o texto escondido atrás da janela fica", () => {
    const t = abrirTrabalho();
    t.escrever("Uma frase.");
    pelaBarra(t, "tamanho", "14 pt");
    abrirAsConfiguracoes(t);
    escolherNaLista(margem(), "2 cm");
    expect(margem().value).toBe("2 cm");
    // O foco ficou no campo da margem, sem nada escrito nele: o Ctrl+Z desfaz a escolha.
    expect(ctrl("z", document.activeElement ?? document.body)).toBe(true);
    expect(margem().value).toBe("3 cm");
    // O tamanho foi mudado antes de a janela abrir, e o texto também: ficam.
    ctrl("z", document.body);
    expect(t.tamanhoDoTexto()).toBe("14 pt");
    expect(t.texto()).toBe("Uma frase.");
    // O Ctrl+Y refaz a margem, e só ela.
    ctrl("y", document.body);
    expect(margem().value).toBe("2 cm");
    ctrl("y", document.body);
    expect(margem().value).toBe("2 cm");
  });

  it("dentro de um campo em que a pessoa escreveu, o Ctrl+Z é o do campo", () => {
    const t = abrirTrabalho();
    abrirAsConfiguracoes(t);
    const busca = document.body.querySelector<HTMLInputElement>(".cfg-busca input")!;
    expect(ctrl("z", busca)).toBe(false);
    const m = margem();
    act(() => {
      m.focus();
      m.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(ctrl("z", m)).toBe(false);
  });
});

describe("para onde vai o Ctrl+Z de fora do texto", () => {
  const el = (html: string) => {
    const d = document.createElement("div");
    d.innerHTML = html;
    document.body.appendChild(d);
    return d;
  };
  afterEach(() => {
    for (const d of Array.from(document.body.querySelectorAll("[data-teste-ctrlz]"))) d.remove();
  });

  it("um botão ou o ⚙: o histórico único; o texto, um campo e uma busca: deles", () => {
    const d = el('<div data-teste-ctrlz><button id="b">⚙</button><input id="busca" type="text"><input id="lista" role="combobox"><div class="ProseMirror" contenteditable="true"><p id="p">x</p></div><input id="caixa" type="checkbox"></div>');
    expect(destinoDoCtrlZ(d.querySelector("#b"), false, null)).toBe("historico");
    expect(destinoDoCtrlZ(d.querySelector("#caixa"), false, null)).toBe("historico");
    expect(destinoDoCtrlZ(d.querySelector("#busca"), false, null)).toBe("campo");
    expect(destinoDoCtrlZ(d.querySelector("#lista"), false, null)).toBe("historico");
    expect(destinoDoCtrlZ(d.querySelector("#lista"), true, null)).toBe("campo");
    expect(destinoDoCtrlZ(d.querySelector("#p"), false, null)).toBe("texto");
  });

  it("com uma janela aberta: a das Configurações anda só nela; outra janela não deixa desfazer o que está atrás", () => {
    const cfg = el('<div data-teste-ctrlz aria-modal="true"><div class="cfg-janela"><button id="b">x</button><input id="m" role="combobox"><input id="busca"></div></div>');
    expect(destinoDoCtrlZ(cfg.querySelector("#b"), false, cfg)).toBe("janela");
    expect(destinoDoCtrlZ(cfg.querySelector("#m"), false, cfg)).toBe("janela");
    expect(destinoDoCtrlZ(cfg.querySelector("#busca"), false, cfg)).toBe("campo");
    const outra = el('<div data-teste-ctrlz aria-modal="true"><button id="b">x</button><input id="nome"></div>');
    expect(destinoDoCtrlZ(outra.querySelector("#b"), false, outra)).toBe("nada");
    expect(destinoDoCtrlZ(outra.querySelector("#nome"), false, outra)).toBe("campo");
  });

  it("a Abertura cuida do Ctrl+Z dela: com a tecla já tratada, o histórico único não anda", () => {
    const t = abrirTrabalho();
    t.escrever("abc");
    desligar.push(ligarAsTeclasDoHistorico((_, acao) => (acao === "desfazer" ? desfazer(t.ed.view) : refazer(t.ed.view))));
    const abertura = el('<section data-teste-ctrlz tabindex="0"></section>');
    abertura.addEventListener("keydown", (ev) => ev.preventDefault());
    ctrl("z", abertura);
    expect(t.texto()).toBe("abc");
    // Fora da Abertura (num botão), o mesmo Ctrl+Z desfaz o texto.
    const b = el('<button data-teste-ctrlz>ok</button>');
    ctrl("z", b);
    expect(t.texto()).toBe("");
  });
});
