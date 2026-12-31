// @vitest-environment jsdom
// O título do trabalho no começo do texto (R14h) no trabalho aberto: o editor do Apud, a configuração e os Dados, com as
// mesmas peças da TelaDoTrabalho (osTitulosJunto, oQueSaiNaTroca, trocarComOTitulo).

import { Editor } from "@tiptap/core";
import { closeHistory } from "@tiptap/pm/history";
import { afterEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { comTexto, textoDe } from "../documento/lista";
import { dadosVazios, ehTexto, type Bloco, type DadosDoTrabalho, type Titulo, type Trecho } from "../documento/modelo";
import { comOTitulo, tituloPorExtensoEmTrechos } from "../documento/titulo-com-forma";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { soTemOsDados, tituloDoComeco, tituloPorExtenso } from "../documento/titulo-do-comeco";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { desfazer, desfazerOPasso, despacharComoPasso, ligarAConfiguracao, mudarConfiguracao, podeDesfazer, refazer } from "../editor/historico-unico";
import { osTitulosJunto, tituloDoComecoNoEditor } from "../editor/titulo-do-comeco";
import { TitulosDoTrabalho } from "../editor/titulos";
import { estilosEmbutidos } from "../modelos/embutidos";
import { modeloComAjustes } from "../modelos/ajustes";
import type { ModeloResolvido } from "../modelos/tipos";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "./configuracao-do-trabalho";
import { oQueSaiNaTroca, trocarComOTitulo } from "./titulo-na-troca";
import { trabalhoNovo } from "./trabalho";
import { perguntaDaTroca } from "./troca-de-norma";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const DADOS: DadosDoTrabalho = { ...dadosVazios(), tipo: "artigo", titulo: "O acolhimento na escola", subtitulo: "um relato" };
const TITULO = "O acolhimento na escola: um relato";
const par = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const novo = (modelo: ModeloResolvido, dados = DADOS, texto?: Bloco[]) =>
  trabalhoNovo({ dados, ...(texto ? { texto: { blocos: texto, imagens: [] } } : {}) } as Parameters<typeof trabalhoNovo>[0], modelo);

let limpar: Array<() => void> = [];
afterEach(() => {
  for (const f of limpar) f();
  limpar = [];
});

/** O trabalho aberto, como a TelaDoTrabalho o guarda. */
function abrir(t: Trabalho) {
  let dados = t.documento.dados;
  let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: t.modelo, ajustes: t.ajustes, pergunta: undefined, decisoes: {}, origem: null, atalhos: [] };
  const titulos = new TitulosDoTrabalho();
  const doTrabalho = () => modeloComAjustes(estado.modelo, estado.ajustes);
  const avisar = () => {
    titulos.mudarOTitulo(tituloPorExtenso(dados), tituloPorExtensoEmTrechos(dados));
    titulos.mudar(doTrabalho(), dados.tipo, estado.modelo);
  };
  avisar();
  const ed = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, new AparenciaDaNorma(), undefined, undefined, undefined, undefined, titulos),
    content: editorDosBlocos(textoDe(t.documento)),
  });
  limpar.push(() => ed.destroy());
  const configuracao = new ConfiguracaoDoTrabalho({
    ler: () => estado,
    por: (e) => {
      estado = e;
      avisar();
    },
    historico: () => (antes, fazer, junto) => mudarConfiguracao(ed.view, antes, fazer, { junto: osTitulosJunto(titulos, junto) }),
    estilos: estilosEmbutidos,
  });
  limpar.push(ligarAConfiguracao(ed, (e) => configuracao.andar(e as EstadoDaConfiguracao)));
  const texto = () => blocosDoEditor(ed.getJSON());
  const doComeco = () => {
    const pelo = tituloDoComeco(texto(), tituloPorExtenso(dados));
    // O editor e o documento respondem o mesmo.
    expect(!!tituloDoComecoNoEditor(ed.state.doc, titulos.titulo)).toBe(!!pelo);
    return pelo;
  };
  return {
    ed,
    configuracao,
    titulos,
    texto,
    doComeco,
    escritos: () => texto().map((b) => ("trechos" in b ? b.trechos.map((x) => (ehTexto(x) ? x.texto : "")).join("") : b.tipo)),
    modelo: () => estado.modelo.identificacao.nome,
    mudarDados: (d: Partial<DadosDoTrabalho>) => {
      dados = { ...dados, ...d };
      avisar();
    },
    trocar(m: ModeloResolvido) {
      const r = configuracao.trocarModelo(m, undefined, oQueSaiNaTroca(m, dados));
      if (!r.ok) throw new Error(r.erro);
      return r.marca!;
    },
    oferece: () => !!perguntaDaTroca({ blocos: [{ tipo: "paginaDeTitulo" }], guardados: [], semIdentificacao: false }, estado.modelo, dados.tipo, { dados, texto: texto() })?.tituloNoComeco,
    aplicarOTitulo: (m: ModeloResolvido, marca: number) =>
      trocarComOTitulo({ configuracao, modelo: m, marca, ler: () => ({ dados, modelo: doTrabalho() }), desfazerOPasso: (x) => desfazerOPasso(ed.view, x), mudarTexto: (fazer) => {
        const tr = ed.state.tr;
        fazer(tr);
        despacharComoPasso(ed.view, tr);
      } }),
    /** Escreve na posição, como a pessoa. */
    escrever(onde: number, letras: string) {
      ed.commands.setTextSelection(onde);
      ed.view.dispatch(ed.state.tr.insertText(letras));
    },
    /** Tira o bloco inteiro, como o menu da alça. */
    apagar: (indice: number) => {
      let pos = 0;
      for (let i = 0; i < indice; i++) pos += ed.state.doc.child(i).nodeSize;
      ed.view.dispatch(ed.state.tr.delete(pos, pos + ed.state.doc.child(indice).nodeSize));
    },
    gravarEAbrir() {
      const lido = lerArquivo(escreverArquivo({ ...t, modelo: estado.modelo, ajustes: estado.ajustes, documento: comTexto({ ...t.documento, dados }, texto()) }));
      if (!lido.ok) throw new Error(lido.erro);
      return lido.trabalho;
    },
  };
}

const apagarComecando = (t: ReturnType<typeof abrir>) => {
  t.apagar(0);
  expect(t.escritos()).not.toContain(TITULO);
};

describe("um trabalho novo", () => {
  it("em APA, o texto começa pelo título, um Título 1 com a marca e sem nenhum «só este»; em ABNT, não", () => {
    const bloco = { tipo: "titulo", nivel: 1, doTrabalho: true, trechos: [{ texto: TITULO }] };
    expect(textoDe(novo(apa).documento)[0]).toEqual(bloco);
    expect(textoDe(novo(apa, { ...DADOS, tipo: "semTipo" }).documento)).toEqual([bloco, { tipo: "paragrafo", trechos: [] }]);
    expect(textoDe(novo(abnt).documento).some((b) => b.tipo === "titulo" && b.doTrabalho)).toBe(false);
  });

  it("num modelo que o pede e numera os títulos em página nova, ele leva só o que o tira dos dois", () => {
    const numera = modeloComAjustes(apa, { APA: { "Títulos › Nível 1 › numerar sozinho": "sim", "Títulos › Nível 1 › página nova": "sim" } });
    const b = textoDe(novo(numera).documento)[0] as Titulo;
    expect(b.excecoes).toEqual({ "numerar sozinho": "não", "página nova": "não" });
  });

  it("importado: o arquivo que já começa pelo título, num título ou num parágrafo, fica com um só; sem ele, entra o do programa", () => {
    const quantos = (texto: Bloco[]) => textoDe(novo(apa, DADOS, texto).documento).filter((b) => "trechos" in b && b.trechos.some((x) => ehTexto(x) && x.texto.startsWith("O acolhimento na escola"))).length;
    expect(quantos([{ tipo: "titulo", nivel: 1, trechos: [{ texto: TITULO }] }, par("Texto.")])).toBe(1);
    expect(quantos([par("O acolhimento na escola"), par("Texto.")])).toBe(1);
    expect(quantos([par("Texto.")])).toBe(1);
  });
});

describe("o bloco se edita, se move e se apaga como os outros", () => {
  it("editado, é da pessoa: vira um Título 1 qualquer, e o Ctrl+Z o devolve", () => {
    const t = abrir(novo(apa));
    expect(podeDesfazer(t.ed.state)).toBe(false);
    t.escrever(1, "Sobre ");
    expect(t.doComeco()).toBeUndefined();
    expect(textoDe(t.gravarEAbrir().documento)[0]).toMatchObject({ tipo: "titulo", trechos: [{ texto: `Sobre ${TITULO}` }] });
    desfazer(t.ed.view);
    expect(t.doComeco()).toBeDefined();
  });

  it("apagado, volta com o Ctrl+Z; sem ele, salvar e abrir não o traz de volta", () => {
    const t = abrir(novo(apa));
    apagarComecando(t);
    desfazer(t.ed.view);
    expect(t.escritos()[0]).toBe(TITULO);
    refazer(t.ed.view);
    const aberto = abrir(t.gravarEAbrir());
    expect(aberto.escritos()).toEqual(t.escritos());
    expect(aberto.doComeco()).toBeUndefined();
  });

  it("movido para baixo de um texto, vira um capítulo; de volta ao começo, é o título de novo", () => {
    const t = abrir(novo(apa, DADOS, [par("Uma frase.")]));
    const mover = (de: number, para: number) => {
      const no = t.ed.state.doc.child(de);
      t.apagar(de);
      t.ed.view.dispatch(t.ed.state.tr.insert(para === 0 ? 0 : t.ed.state.doc.content.size, no));
    };
    mover(0, 1);
    expect(t.escritos().filter(Boolean)).toEqual(["Uma frase.", TITULO]);
    expect(t.doComeco()).toBeUndefined();
    mover(t.escritos().indexOf(TITULO), 0);
    expect(t.doComeco()).toBeDefined();
  });

  it("com o Enter no começo dele, o título inteiro desce uma linha e continua sendo o do trabalho", () => {
    const t = abrir(novo(apa));
    t.ed.commands.setTextSelection(1);
    t.ed.commands.splitBlock();
    expect(t.escritos().slice(0, 2)).toEqual(["", TITULO]);
    expect(t.doComeco()).toBeDefined();
  });

  it("copiado e colado (o caminho do HTML), a marca vai junto e não aparece na tela", () => {
    const t = abrir(novo(apa));
    const h1 = t.ed.view.dom.querySelector("h1")!;
    expect(h1.hasAttribute("data-do-trabalho")).toBe(true);
    expect(h1.textContent).toBe(TITULO);
    const outro = abrir(novo(abnt));
    outro.ed.commands.setContent(h1.outerHTML);
    expect((outro.texto()[0] as Titulo).doTrabalho).toBe(true);
  });
});

describe("o título acompanha os Dados", () => {
  it("mudar o título ou o subtítulo muda o bloco, letra por letra, sem entrar no Ctrl+Z", () => {
    const t = abrir(novo(apa));
    for (const titulo of ["O acolhimento na escol", "O acolhimento", "", "A", "A escuta"]) t.mudarDados({ titulo });
    expect(t.escritos()[0]).toBe("A escuta: um relato");
    t.mudarDados({ subtitulo: undefined });
    expect(t.escritos()[0]).toBe("A escuta");
    expect(t.doComeco()).toBeDefined();
    expect(podeDesfazer(t.ed.state)).toBe(false);
  });

  it("depois de editado pela pessoa, os Dados não mexem nele, nem quando ficam iguais a ele por acaso", () => {
    const t = abrir(novo(apa));
    t.escrever(1, "Sobre ");
    for (const titulo of ["Outro", "Sobre O acolhimento na escola", "Mais um"]) t.mudarDados({ titulo });
    expect(t.escritos()[0]).toBe(`Sobre ${TITULO}`);
  });

  it("troca só o pedaço que mudou: o itálico e a nota que a pessoa pôs no resto ficam", () => {
    const inicial = novo(apa);
    const nota = { nota: { trechos: [{ texto: "Agradeço." }] } };
    const doc = comTexto(inicial.documento, [{ tipo: "titulo", nivel: 1, doTrabalho: true, trechos: [{ texto: "O " }, { texto: "acolhimento", marcas: ["italico"] }, { texto: " na escola" }, nota, { texto: ": um relato" }] }, par("Texto.")]);
    const t = abrir({ ...inicial, documento: doc });
    t.mudarDados({ titulo: "O acolhimento na clínica" });
    expect((t.texto()[0] as Titulo).trechos).toEqual([{ texto: "O " }, { texto: "acolhimento", marcas: ["italico"] }, { texto: " na clínica" }, nota, { texto: ": um relato" }]);
    t.mudarDados({ titulo: "Acolhimento" });
    const depois = (t.texto()[0] as Titulo).trechos;
    expect(depois.filter(ehTexto).map((x) => x.texto).join("")).toBe("Acolhimento: um relato");
    expect(depois).toContainEqual(nota);
  });

  it("sublinhar é formatar, e não editar (R15a): ele continua acompanhando os Dados e sai na troca de norma", () => {
    const t = abrir(novo(apa));
    t.ed.commands.setTextSelection({ from: 3, to: 14 });
    t.ed.commands.toggleUnderline();
    const sublinhado = [{ texto: "O " }, { texto: "acolhimento", marcas: ["sublinhado"] }, { texto: " na escola: um relato" }];
    expect((t.texto()[0] as Titulo).trechos).toEqual(sublinhado);
    expect((textoDe(t.gravarEAbrir().documento)[0] as Titulo)).toMatchObject({ doTrabalho: true, trechos: sublinhado });
    t.mudarDados({ titulo: "O acolhimento na clínica" });
    expect(t.doComeco()).toBeDefined();
    expect((t.texto()[0] as Titulo).trechos).toEqual([...sublinhado.slice(0, 2), { texto: " na clínica: um relato" }]);
    t.trocar(abnt);
    expect(t.escritos()).not.toContain("O acolhimento na clínica: um relato");
    desfazer(t.ed.view);
    expect(t.doComeco()).toBeDefined();
  });

  it("apagado, os Dados mudam e o Ctrl+Z o traz: volta com o título de agora", () => {
    const t = abrir(novo(apa));
    apagarComecando(t);
    t.mudarDados({ titulo: "A escuta" });
    desfazer(t.ed.view);
    expect(t.escritos()[0]).toBe("A escuta: um relato");
    expect(t.doComeco()).toBeDefined();
    t.mudarDados({ titulo: "A escuta na escola" });
    expect(t.escritos()[0]).toBe("A escuta na escola: um relato");
  });

  it("R17b, nº 4: com o título mudado nos Dados no meio, vários Ctrl+Z voltam o texto letra por letra", () => {
    const a = abrir(novo(apa, DADOS, [par("Primeiro parágrafo."), par("Segundo parágrafo.")]));
    const fim = () => a.ed.state.doc.content.size - 1;
    a.escrever(5, "XY");
    const passo = (fazer: () => void) => {
      a.ed.view.dispatch(closeHistory(a.ed.state.tr));
      fazer();
    };
    passo(() => a.escrever(fim(), " Mais."));
    expect(desfazer(a.ed.view) && desfazer(a.ed.view)).toBe(true);
    // O título volta a ser o do trabalho, muda nos Dados e o texto segue.
    passo(() => a.escrever(fim(), " Um."));
    passo(() => a.apagar(0));
    a.mudarDados({ titulo: "O acolhimento e o cuidado na escola pública", subtitulo: "" });
    passo(() => a.escrever(fim(), " Dois."));
    const vistos: string[][] = [];
    while (podeDesfazer(a.ed.state)) {
      expect(desfazer(a.ed.view)).toBe(true);
      vistos.push(a.escritos());
      expect(vistos.length).toBeLessThan(10);
    }
    const T = "O acolhimento e o cuidado na escola pública";
    expect(vistos).toEqual([
      ["Primeiro parágrafo.", "Segundo parágrafo. Um."],
      [T, "Primeiro parágrafo.", "Segundo parágrafo. Um."],
      [T, "Primeiro parágrafo.", "Segundo parágrafo."],
    ]);
  });

  it("R17b, nº 4: mudanças sorteadas, e o Ctrl+Z desfaz tudo sem travar nem comer letras", () => {
    for (let semente = 1; semente <= 40; semente++) {
      let s = semente;
      const sorteio = (n: number) => (s = (s * 48271) % 2147483647) % n;
      const a = abrir(novo(apa, DADOS, [par("Primeiro parágrafo."), par("Segundo parágrafo.")]));
      const daqui = a.escritos().slice(1);
      for (let i = 0; i < 12; i++) {
        a.ed.view.dispatch(closeHistory(a.ed.state.tr));
        const o = sorteio(5);
        const alvo = sorteio(a.ed.state.doc.childCount);
        let pos = 1;
        for (let k = 0; k < alvo; k++) pos += a.ed.state.doc.child(k).nodeSize;
        if (o === 0) a.mudarDados({ titulo: ["O acolhimento na escola", "A escola", "O cuidado na escola", "Acolher"][sorteio(4)] });
        else if (o === 1 && a.ed.state.doc.childCount > 1 && alvo === 0) a.apagar(0);
        else if (o === 2) desfazer(a.ed.view);
        else if (o === 3) refazer(a.ed.view);
        else a.escrever(pos + sorteio(a.ed.state.doc.child(alvo).content.size + 1), "x");
      }
      for (let i = 0; podeDesfazer(a.ed.state); i++) {
        desfazer(a.ed.view);
        expect(i, `semente ${semente}`).toBeLessThan(40);
      }
      expect(a.escritos().slice(-2), `semente ${semente}`).toEqual(daqui.slice(-2));
      expect(a.escritos()).toHaveLength(3);
    }
  });

  it("apagado, ele não volta porque os Dados mudaram", () => {
    const t = abrir(novo(apa));
    apagarComecando(t);
    const antes = t.escritos();
    t.mudarDados({ titulo: "A escuta" });
    expect(t.escritos()).toEqual(antes);
  });
});

describe("trocar de norma", () => {
  it("da APA para a ABNT, intocado, ele sai; o Ctrl+Z (e o «Voltar à APA») o devolve no lugar, junto com a norma", () => {
    const t = abrir(novo(apa));
    const antes = t.texto();
    const marca = t.trocar(abnt);
    expect([t.modelo(), t.escritos().includes(TITULO)]).toEqual(["ABNT", false]);
    expect(desfazerOPasso(t.ed.view, marca)).toBe(true);
    expect([t.modelo(), t.texto()]).toEqual(["APA", antes]);
    refazer(t.ed.view);
    expect([t.modelo(), t.escritos().includes(TITULO)]).toEqual(["ABNT", false]);
    desfazer(t.ed.view);
    expect([t.modelo(), t.texto()]).toEqual(["APA", antes]);
  });

  it("APA, ABNT e APA de novo: a janela o oferece e ele entra uma vez só, no mesmo passo do Ctrl+Z da troca", () => {
    const t = abrir(novo(apa));
    const antes = t.texto();
    t.trocar(abnt);
    const naAbnt = t.texto();
    const marca = t.trocar(apa);
    expect(t.oferece()).toBe(true);
    t.aplicarOTitulo(apa, marca);
    expect([t.modelo(), t.texto()]).toEqual(["APA", antes]);
    expect(t.oferece()).toBe(false);
    desfazer(t.ed.view);
    expect([t.modelo(), t.texto()]).toEqual(["ABNT", naAbnt]);
    refazer(t.ed.view);
    expect([t.modelo(), t.texto()]).toEqual(["APA", antes]);
  });

  it("editado, ele fica na ABNT como um título da pessoa, e a volta à APA não oferece outro", () => {
    const t = abrir(novo(apa));
    t.escrever(1, "Sobre ");
    t.trocar(abnt);
    expect(t.escritos()[0]).toBe(`Sobre ${TITULO}`);
    t.trocar(apa);
    expect(t.escritos().filter((x) => x.includes(TITULO))).toHaveLength(1);
    expect(t.oferece()).toBe(false);
  });

  it("com uma nota da pessoa nele, ele fica: nada do que ela escreveu some", () => {
    const inicial = novo(apa);
    const nota = { nota: { trechos: [{ texto: "Agradeço." }] } };
    const t = abrir({ ...inicial, documento: comTexto(inicial.documento, [{ tipo: "titulo", nivel: 1, doTrabalho: true, trechos: [{ texto: TITULO }, nota] }, par("Texto.")]) });
    t.trocar(abnt);
    expect((t.texto()[0] as Titulo).trechos).toContainEqual(nota);
  });

  it("um Título 1 igual, escrito pela pessoa, nunca sai", () => {
    const t = abrir(novo(apa, DADOS, [{ tipo: "titulo", nivel: 1, trechos: [{ texto: TITULO }] }, par("Texto.")]));
    t.trocar(abnt);
    expect(t.escritos()[0]).toBe(TITULO);
  });

  it("se ele era tudo o que o texto tinha, fica um parágrafo vazio", () => {
    const inicial = novo(apa, { ...DADOS, tipo: "semTipo" });
    const t = abrir({ ...inicial, documento: comTexto(inicial.documento, [textoDe(inicial.documento)[0]]) });
    t.trocar(abnt);
    expect(t.escritos().every((x) => x === "")).toBe(true);
  });

  it("para outro modelo que também o pede e numera os títulos, ele continua sem número e sem página nova; de volta, sem nenhum «só este»", () => {
    const t = abrir(novo(apa, { ...DADOS, titulo: "10 anos de escola" }));
    const revista: ModeloResolvido = { ...modeloComAjustes(apa, { APA: { "Títulos › Nível 1 › numerar sozinho": "sim" } }), identificacao: { ...apa.identificacao, id: "revista", nome: "Revista X" } };
    t.trocar(revista);
    expect(t.doComeco()?.excecoes).toEqual({ "numerar sozinho": "não" });
    // O "10" é do título, e não um número escrito à mão.
    expect(t.escritos()[0]).toBe("10 anos de escola: um relato");
    expect(t.ed.view.dom.querySelector("h1[data-diferente], h1[data-fora-da-norma]")).toBeNull();
    t.trocar(apa);
    expect(t.doComeco()?.excecoes).toBeUndefined();
  });

  it("ligar a numeração dos títulos no trabalho não numera o título nem corta o começo dele, e um Ctrl+Z desfaz as duas coisas", () => {
    const t = abrir(novo(apa, { ...DADOS, titulo: "10 anos de escola" }));
    const antes = t.texto();
    const r = t.configuracao.mudarTodos("titulos.nivel1", [["numerar sozinho", "sim"]]);
    expect(r.ok).toBe(true);
    expect(t.doComeco()?.excecoes).toEqual({ "numerar sozinho": "não" });
    expect(t.escritos()[0]).toBe("10 anos de escola: um relato");
    desfazer(t.ed.view);
    expect(t.texto()).toEqual(antes);
  });
});

describe("com fórmula, itálico e índices no título (R27e-3)", () => {
  const comForma = (trechos: Trecho[], d = DADOS) => comOTitulo(d, "titulo", trechos);
  const RAIZ = { formula: "\\sqrt{s}" };
  const trechosDe = (t: ReturnType<typeof abrir>) => (t.texto()[0] as Titulo).trechos;

  it("o trabalho novo começa pelo título com a fórmula, e na troca de norma ele sai e volta igual", () => {
    const t = abrir(novo(apa, comForma([{ texto: "Correlações a " }, RAIZ])));
    const esperado = [{ texto: "Correlações a " }, RAIZ, { texto: ": um relato" }];
    expect(trechosDe(t)).toEqual(esperado);
    expect(t.doComeco()).toBeDefined();
    t.trocar(abnt);
    expect(t.doComeco()).toBeUndefined();
    t.aplicarOTitulo(apa, t.trocar(apa));
    expect(trechosDe(t)).toEqual(esperado);
  });

  it("segue os Dados: a fórmula entra, muda e sai, e o que a pessoa pôs no resto fica", () => {
    const t = abrir(novo(apa));
    t.ed.commands.setTextSelection({ from: 3, to: 14 });
    t.ed.commands.toggleUnderline();
    const comeco = [{ texto: "O " }, { texto: "acolhimento", marcas: ["sublinhado"] }];
    t.mudarDados(comForma([{ texto: "O acolhimento a " }, RAIZ]));
    expect(trechosDe(t)).toEqual([...comeco, { texto: " a " }, RAIZ, { texto: ": um relato" }]);
    t.mudarDados(comForma([{ texto: "O acolhimento a " }, { formula: "\\sqrt{t}" }]));
    expect(trechosDe(t)).toEqual([...comeco, { texto: " a " }, { formula: "\\sqrt{t}" }, { texto: ": um relato" }]);
    t.mudarDados(comForma([{ texto: "O acolhimento na " }, { texto: "Escola", marcas: ["italico"] }]));
    expect(trechosDe(t)).toEqual([...comeco, { texto: " na " }, { texto: "Escola", marcas: ["italico"] }, { texto: ": um relato" }]);
    // Só a aparência mudou: o texto legível é o mesmo.
    t.mudarDados({ ...comForma([{ texto: "O acolhimento na Escola" }]), formaDoTitulo: undefined });
    expect(trechosDe(t)).toEqual([...comeco, { texto: " na Escola: um relato" }]);
    expect(podeDesfazer(t.ed.state)).toBe(true);
    desfazer(t.ed.view);
    expect(trechosDe(t)).toEqual([{ texto: "O acolhimento na Escola: um relato" }]);
  });

  it("apagado, os Dados mudam e o Ctrl+Z o traz: volta com a aparência de agora", () => {
    const t = abrir(novo(apa, comForma([{ texto: "A " }, RAIZ, { texto: " e x" }, { texto: "i", marcas: ["subscrito"] }])));
    apagarComecando(t);
    t.mudarDados(comForma([{ texto: "A " }, { texto: "raiz", marcas: ["italico"] }, { texto: " e x" }, { texto: "i", marcas: ["subscrito"] }]));
    desfazer(t.ed.view);
    expect(trechosDe(t)).toEqual([{ texto: "A " }, { texto: "raiz", marcas: ["italico"] }, { texto: " e x" }, { texto: "i", marcas: ["subscrito"] }, { texto: ": um relato" }]);
    expect(t.doComeco()).toBeDefined();
  });

  it("uma fórmula que a pessoa pôs só no texto não se perde quando os Dados mudam nem na troca de norma", () => {
    const inicial = novo(apa, { ...DADOS, titulo: "O valor de x", subtitulo: undefined });
    const doc = comTexto(inicial.documento, [{ tipo: "titulo", nivel: 1, doTrabalho: true, trechos: [{ texto: "O valor de " }, { formula: "x" }] }, par("Texto.")]);
    const t = abrir({ ...inicial, documento: doc });
    expect(t.doComeco()).toBeDefined();
    t.trocar(abnt);
    expect(trechosDe(t)).toEqual([{ texto: "O valor de " }, { formula: "x" }]);
    t.mudarDados(comForma([{ texto: "O valor de " }, { formula: "x^2" }]));
    expect(trechosDe(t)).toEqual([{ texto: "O valor de " }, { formula: "x" }]);
  });

  it("não sai duas vezes no Markdown", () => {
    const d = novo(apa, comForma([{ texto: "A " }, RAIZ])).documento;
    expect(textoDe(d)[0]).toMatchObject({ doTrabalho: true });
    expect(soTemOsDados(textoDe(d)[0] as Titulo, d.dados)).toBe(true);
    expect(soTemOsDados({ tipo: "titulo", nivel: 1, trechos: [{ formula: "y" }] }, d.dados)).toBe(false);
  });
});
