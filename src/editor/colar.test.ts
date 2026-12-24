// @vitest-environment jsdom
// O colar (16a): o Ctrl+V traz a estrutura, o Ctrl+Shift+V só o texto; o que veio do Apud e a planilha seguem como antes.

import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import type { Bloco, Imagem } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { imagemDosBytes } from "./imagens";
import { aplicarNoColado, colarNoEditor, colarPeloMenu, jeitoDeColar, lerImagemDoComputador, semMarcasDasNotas, traduzirColado, type ColagemComSugestoes } from "./colar";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { Referencia } from "../documento/modelo";
import type { ContextoDoReconhecimento } from "../trazer/texto/reconhecer";
import { ilustracaoComOId } from "./ilustracoes";
import { seguirOBloco } from "./lugar-que-segue";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import type { Conferencia } from "../trazer/texto/tradutor";
import type { ImagemDeFora } from "../trazer/texto/forma";
import { desfazer } from "./historico-unico";

const amostra = (nome: string) => readFileSync(`${process.cwd()}/testes/colar/${nome}`, "utf8");
// O jsdom não abre imagens: nos testes, a imagem entra como veio.
const comoVeio = (i: ImagemDeFora): Promise<Imagem | null> => imagemDosBytes(i.bytes, i.formato, i.nome ?? "imagem");

describe("o jeito de colar", () => {
  const html = "<p><i>itálico</i></p>";
  it("Ctrl+Shift+V é só o texto, sempre", () => {
    expect(jeitoDeColar({ html, texto: "itálico", soTexto: true, naGrade: false })).toBe("texto");
  });
  it("o que veio do Apud com citações o editor cola como está", () => {
    expect(jeitoDeColar({ html: '<p>Como diz <span data-citacao="{}">(Silva, 2020)</span></p>', texto: "x", soTexto: false, naGrade: false })).toBe("apud");
  });
  it("a planilha do Excel segue o caminho de hoje; a tabela do Word vem com a estrutura", () => {
    const excel = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><body><table><tr><td>Ano</td><td>Total</td></tr><tr><td>2020</td><td>10</td></tr></table></body></html>';
    expect(jeitoDeColar({ html: excel, texto: "Ano\tTotal\n2020\t10", soTexto: false, naGrade: false })).toBe("planilha");
    const word = "<table class=MsoTableGrid><tr><td><p class=MsoNormal>Ano</p></td><td><p class=MsoNormal>Total</p></td></tr><tr><td>2020</td><td>10</td></tr></table>";
    expect(jeitoDeColar({ html: word, texto: "Ano\tTotal\n2020\t10", soTexto: false, naGrade: false })).toBe("estrutura");
  });
  it("dentro da tabela, como antes: a planilha (ou a tabela do Word) preenche a grade, o resto é texto", () => {
    const word = "<table><tr><td>Ano</td><td>Total</td></tr><tr><td>2020</td><td>10</td></tr></table>";
    expect(jeitoDeColar({ html: word, texto: "Ano\tTotal\n2020\t10", soTexto: false, naGrade: true })).toBe("planilha");
    expect(jeitoDeColar({ html, texto: "itálico", soTexto: false, naGrade: true })).toBe("texto");
  });
  it("sem HTML (o Bloco de Notas), é texto", () => {
    expect(jeitoDeColar({ html: "", texto: "linha", soTexto: false, naGrade: false })).toBe("texto");
  });
});

describe("colar no editor", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  function novo(blocos: Bloco[], controle = new ControleDaBarra()) {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(controle), content: editorDosBlocos(blocos) });
    return editor;
  }
  /** O cursor depois do texto `antes` (no primeiro bloco que o tiver). */
  function cursorDepois(antes: string) {
    let onde = -1;
    editor.state.doc.descendants((no, pos) => {
      if (onde < 0 && no.isText && no.text!.includes(antes)) onde = pos + no.text!.indexOf(antes) + antes.length;
    });
    editor.commands.setTextSelection(onde);
  }
  async function colar(html: string, texto: string, soTexto = false, aoColar?: (c: Conferencia) => void) {
    const r = colarNoEditor(editor, { html, texto, soTexto }, { prepararImagem: comoVeio, aoColar: () => aoColar });
    await r.pronto;
    return r.tratado;
  }

  it("um texto simples comprido colado leva a tela até o fim dele (R18c)", async () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Começo." }] }]);
    cursorDepois("Começo.");
    const rolagens: boolean[] = [];
    editor.on("transaction", ({ transaction }) => {
      if (transaction.docChanged) rolagens.push(transaction.scrolledIntoView);
    });
    await colar("", Array.from({ length: 40 }, (_, i) => `Linha ${i + 1} do texto colado.`).join("\n"), true);
    expect(rolagens[0]).toBe(true);
  });

  it("um parágrafo com itálico entra no meio da frase, com o itálico", async () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Começo  fim." }] }]);
    cursorDepois("Começo ");
    await colar("<p>um <i>termo</i> novo</p>", "um termo novo");
    expect(blocosDoEditor(editor.getJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Começo um " }, { texto: "termo", marcas: ["italico"] }, { texto: " novo fim." }] },
    ]);
  });

  it("Ctrl+Shift+V: o mesmo trecho entra sem o itálico", async () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Começo  fim." }] }]);
    cursorDepois("Começo ");
    await colar("<p>um <i>termo</i> novo</p>", "um termo novo", true);
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Começo um termo novo fim." }] }]);
  });

  // R18a: "novo " colado entre duas palavras saía "Umnovotermo".
  it.each([
    ["Um|termo.", " novo ", "Um novo termo."],
    ["Um| termo.", " novo ", "Um novo termo."],
    ["Um |termo.", "\u00a0 novo\t", "Um novo termo."],
    ["Um |termo.", "novo ", "Um novo termo."],
    ["|Um termo.", " Eis ", "Eis Um termo."],
    ["Um|termo.", " novo\nmesmo ", null],
  ])("só o texto: em %j, %j entra com um espaço de cada lado, e nenhum no começo do bloco", async (onde, colado, esperado) => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: onde.replace("|", "") }] }]);
    editor.commands.setTextSelection(1 + onde.indexOf("|"));
    await colar("", colado, true);
    const textos = blocosDoEditor(editor.getJSON()).map((b) => ("trechos" in b ? (b.trechos as { texto: string }[]).map((t) => t.texto).join("") : ""));
    // Vários parágrafos: sem espaço sobrando no começo nem no fim de nenhum.
    if (esperado === null) expect(textos.every((t) => t === t.trim())).toBe(true);
    else expect(textos).toEqual([esperado]);
  });

  it("vários blocos num parágrafo vazio: título, parágrafo e lista, numa transação só (um Ctrl+Z desfaz)", async () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, { tipo: "paragrafo", trechos: [] }]);
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    const passos = editor.state.doc;
    await colar("<h2>Método</h2><p>Primeiro parágrafo.</p><ul><li>um</li><li>dois</li></ul>", "Método\nPrimeiro parágrafo.\num\ndois");
    const blocos = blocosDoEditor(editor.getJSON());
    // O parágrafo vazio do fim é do editor: depois de uma lista no fim do texto, sempre há uma linha para sair dela.
    expect(blocos.map((b) => b.tipo)).toEqual(["paragrafo", "titulo", "paragrafo", "lista", "paragrafo"]);
    expect(blocos[1]).toMatchObject({ tipo: "titulo", nivel: 2, trechos: [{ texto: "Método" }] });
    desfazer(editor.view);
    expect(editor.state.doc.eq(passos)).toBe(true);
  });

  it("vários parágrafos no meio de um: o primeiro e o último se juntam ao texto de antes e ao de depois", async () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Começo  fim." }] }]);
    cursorDepois("Começo ");
    await colar("<p>um.</p><p>dois</p>", "um.\ndois");
    expect(blocosDoEditor(editor.getJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Começo um." }] },
      { tipo: "paragrafo", trechos: [{ texto: "dois fim." }] },
    ]);
  });

  it("a nota do Word vira nota do Apud, e nada é avisado quando tudo veio", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    let conferencia: Conferencia | null = null;
    await colar(amostra("word.html"), "", false, (c) => (conferencia = c));
    const blocos = blocosDoEditor(editor.getJSON());
    const notas = JSON.stringify(blocos).match(/"nota"/g) ?? [];
    expect(notas.length).toBeGreaterThan(0);
    expect(conferencia).not.toBeNull();
    expect(conferencia!.reconhecido.notas).toBe(notas.length);
  });

  it("a tabela com células juntas do LibreOffice entra com as junções", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    await colar(amostra("libreoffice.html"), "");
    const tabela = blocosDoEditor(editor.getJSON()).find((b) => b.tipo === "tabela");
    expect(tabela && tabela.tipo === "tabela" && tabela.juncoes?.length).toBeGreaterThan(0);
  });

  it("o que não veio chega à tela, para o aviso", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    let conferencia: Conferencia | null = null;
    await colar('<p>Veja <a href="https://exemplo.org">o site</a>.</p>', "Veja o site.", false, (c) => (conferencia = c));
    expect(conferencia!.naoVeio.map((l) => l.rotulo)).toEqual(["Endereço de um link (o texto entrou, o endereço não)"]);
  });

  it("no título da figura (uma linha só), o texto entra numa linha, sem estrutura", async () => {
    novo([{ tipo: "figura", imagem: "", titulo: [{ texto: "Mapa" }], fonte: [] }]);
    cursorDepois("Mapa");
    await colar("<p> do <i>Brasil</i></p><p>em 2020</p>", " do Brasil\nem 2020");
    const figura = blocosDoEditor(editor.getJSON())[0];
    expect(figura).toMatchObject({ tipo: "figura", titulo: [{ texto: "Mapado Brasil em 2020" }] });
  });

  it("a planilha do Excel num parágrafo vazio vira tabela, como antes", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    const excel = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><body><table><tr><td>Ano</td><td>Total</td></tr><tr><td>2020</td><td>10</td></tr></table></body></html>';
    await colar(excel, "Ano\tTotal\n2020\t10");
    expect(blocosDoEditor(editor.getJSON()).some((b) => b.tipo === "tabela")).toBe(true);
  });

  it("o que veio do Apud o editor cola sozinho", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    expect(await colar('<p><span data-citacao="{}">(Silva, 2020)</span></p>', "(Silva, 2020)")).toBe(false);
  });

  it("o Ctrl+Shift+V apertado no editor faz o colar seguinte ser só o texto", () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    const view = editor.view;
    view.someProp("handleKeyDown", (f) => f(view, { ctrlKey: true, shiftKey: true, altKey: false, metaKey: false, code: "KeyV", key: "V" } as KeyboardEvent));
    const dados = { getData: (t: string) => (t === "text/html" ? "<p><b>forte</b></p>" : "forte") };
    view.someProp("handlePaste", (f) => f(view, { clipboardData: dados } as unknown as ClipboardEvent, Slice.empty));
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "forte" }] }]);
  });
});

describe("a imagem colada do Word (16b): o arquivo que o Word deixou na pasta temporária", () => {
  const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
  const prepara = async (i: ImagemDeFora) => ({ id: `img-${i.nome}`, formato: i.formato }) as unknown as Imagem;

  it("no programa instalado, a imagem é lida do computador e entra como figura", async () => {
    const lidos: string[] = [];
    const t = await traduzirColado(amostra("word.html"), prepara, (c) => (lidos.push(c), lerImagemDoComputador(c, async () => PNG)));
    expect(lidos).toContain("C:/Users/FRANCI~1/AppData/Local/Temp/msohtmlclip1/01/clip_image002.png");
    expect(t.blocos.filter((b) => b.tipo === "figura")).toEqual([{ tipo: "figura", imagem: "img-clip_image002.png", titulo: [], fonte: [] }]);
    expect(t.conferencia.naoVeio.map((l) => l.rotulo)).not.toContain("Imagem (insira pela Figura)");
  });

  it("na prévia do navegador (sem a leitura), ela continua em “não veio”", async () => {
    const t = await traduzirColado(amostra("word.html"), prepara, (c) => lerImagemDoComputador(c, undefined));
    expect(t.blocos.some((b) => b.tipo === "figura")).toBe(false);
    expect(t.conferencia.naoVeio.find((l) => l.rotulo === "Imagem (insira pela Figura)")?.ocorrencias).toEqual([
      { detalhe: "clip_image002.png", perto: "depois de “Fonte: Elaborado pelo autor (2026).”" },
    ]);
  });

  it("o arquivo que não se lê ou que não é imagem fica de fora", async () => {
    expect(await lerImagemDoComputador("C:/x/clip_image001.png", async () => { throw new Error("fora da pasta temporária"); })).toBeNull();
    expect(await lerImagemDoComputador("C:/x/clip_image001.png", async () => new TextEncoder().encode("não sou imagem"))).toBeNull();
    expect(await lerImagemDoComputador("C:\\x\\clip_image001.png", async () => PNG)).toEqual({ bytes: PNG, formato: "png", nome: "clip_image001.png" });
  });
});

describe("as sugestões no colar (16f-2)", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  const SILVA: ObraDaBiblioteca = {
    codigo: "silva2019",
    revisao: 1,
    cadastradaEm: "2026-12-01",
    modificadaEm: "2026-12-01",
    obra: { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "A escuta na clínica", data: { ano: 2019 } } as Referencia,
  };
  // Um trecho do Word com um título só em negrito e uma citação escrita "(Autor, ano)" de uma obra da biblioteca.
  const DO_WORD =
    '<p class=MsoNormal><b>A escuta clínica</b></p><p class=MsoNormal>A escuta é o centro do trabalho (Silva, 2019).</p><p class=MsoNormal>Tabela 1 – Atendimentos</p><table><tr><td>Ano</td><td>Total</td></tr><tr><td>2024</td><td>12</td></tr></table><p class=MsoNormal>Fonte: Dados da pesquisa.</p>';

  async function colarComSugestoes(blocos: Bloco[], html: string, ctx: ContextoDoReconhecimento = { biblioteca: [SILVA] }) {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    let conferencia: Conferencia | null = null;
    let colagem: ColagemComSugestoes | undefined;
    const r = colarNoEditor(editor, { html, texto: "", soTexto: false }, { prepararImagem: comoVeio, aoColar: () => (c, g) => ((conferencia = c), (colagem = g)), contexto: () => ctx });
    await r.pronto;
    return { conferencia: conferencia!, colagem };
  }

  it("o trecho entra como veio, e o aviso traz as sugestões: o título, a legenda, a fonte e a citação ligada à obra da biblioteca", async () => {
    const { conferencia, colagem } = await colarComSugestoes([{ tipo: "paragrafo", trechos: [] }], DO_WORD);
    expect(blocosDoEditor(editor.getJSON()).map((b) => b.tipo)).toEqual(["paragrafo", "paragrafo", "paragrafo", "tabela", "paragrafo"]);
    expect(conferencia.sugestoes.map((s) => s.tipo)).toEqual(["titulo", "legenda", "legenda", "citacoes"]);
    expect(colagem).toBeDefined();
  });

  it("aplicar as marcadas refaz o trecho colado numa transação só, e as obras da biblioteca vão para o trabalho", async () => {
    const { conferencia, colagem } = await colarComSugestoes([{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, { tipo: "paragrafo", trechos: [] }], DO_WORD);
    const depoisDoColar = editor.state.doc;
    let trazidas: Referencia[] = [];
    const r = aplicarNoColado(editor, colagem!, conferencia.sugestoes, (refs) => (trazidas = refs));
    expect(r).not.toBeNull();
    expect(trazidas.map((o) => [o.id, o.biblioteca?.codigo])).toEqual([["silva2019", "silva2019"]]);
    const blocos = blocosDoEditor(editor.getJSON());
    // Sem a lista de referências no meio do trecho: ela é do trabalho todo. O parágrafo vazio do fim é do editor (depois da tabela).
    expect(blocos.map((b) => b.tipo)).toEqual(["paragrafo", "titulo", "paragrafo", "tabela", "paragrafo"]);
    expect(blocos[1]).toEqual({ tipo: "titulo", nivel: 1, trechos: [{ texto: "A escuta clínica" }] });
    expect(blocos[3]).toMatchObject({ titulo: [{ texto: "Atendimentos" }], fonte: [{ texto: "Dados da pesquisa." }] });
    expect((blocos[2] as Extract<Bloco, { tipo: "paragrafo" }>).trechos).toContainEqual({ citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } });
    // Um Ctrl+Z volta o trecho como foi colado.
    desfazer(editor.view);
    expect(editor.state.doc.eq(depoisDoColar)).toBe(true);
  });

  it("só as marcadas: a citação sem o título", async () => {
    const { conferencia, colagem } = await colarComSugestoes([{ tipo: "paragrafo", trechos: [] }], DO_WORD);
    aplicarNoColado(editor, colagem!, conferencia.sugestoes.filter((s) => s.tipo === "citacoes"));
    expect(blocosDoEditor(editor.getJSON()).map((b) => b.tipo)).toEqual(["paragrafo", "paragrafo", "paragrafo", "tabela", "paragrafo"]);
  });

  it("o trecho mexido depois do colar (ou desfeito): as sugestões não valem mais, e nada muda", async () => {
    const { conferencia, colagem } = await colarComSugestoes([{ tipo: "paragrafo", trechos: [] }], DO_WORD);
    editor.commands.insertContentAt(3, "x");
    const mexido = editor.state.doc;
    expect(aplicarNoColado(editor, colagem!, conferencia.sugestoes)).toBeNull();
    expect(editor.state.doc.eq(mexido)).toBe(true);
    // O texto que a pessoa escreve fora do trecho não atrapalha.
    const outro = await colarComSugestoes([{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, { tipo: "paragrafo", trechos: [] }], DO_WORD);
    editor.commands.insertContentAt(1, "Bem ");
    expect(aplicarNoColado(editor, outro.colagem!, outro.conferencia.sugestoes)).not.toBeNull();
    expect(blocosDoEditor(editor.getJSON())[0]).toEqual({ tipo: "paragrafo", trechos: [{ texto: "Bem Antes." }] });
  });

  it("a obra que já está no trabalho é ligada sem vir de novo da biblioteca", async () => {
    const doTrabalho = { ...SILVA.obra, id: "s1", biblioteca: { codigo: "silva2019", revisao: 1 } } as Referencia;
    const { conferencia } = await colarComSugestoes([{ tipo: "paragrafo", trechos: [] }], DO_WORD, { obras: [doTrabalho], biblioteca: [SILVA] });
    const citacoes = conferencia.sugestoes.find((s) => s.tipo === "citacoes");
    expect(citacoes?.tipo === "citacoes" && [citacoes.daBiblioteca, citacoes.referencias.map((r) => r.id)]).toEqual([false, ["s1"]]);
  });

  it("no meio de uma frase, o parágrafo colado não vira sugestão de título (ele se junta ao texto)", async () => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Começo  fim." }] }]) });
    editor.commands.setTextSelection(8);
    let conferencia: Conferencia | null = null;
    await colarNoEditor(editor, { html: "<p><b>Os cuidados éticos</b></p>", texto: "", soTexto: false }, { aoColar: () => (c) => (conferencia = c) }).pronto;
    expect(conferencia!.sugestoes).toEqual([]);
  });
});

describe("Editar › Colar faz o mesmo que o Ctrl+V (R0d-2, item 90 do roteiro)", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());
  const citacao = { tipo: "parenteses" as const, obras: [{ referencia: "silva2019", localizador: { tipo: "pagina" as const, valor: "15" } }] };
  const nota = { trechos: [{ texto: "Uma nota." }] };
  function novo(blocos: Bloco[]) {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    return editor;
  }
  /** O que o Ctrl+C do Apud põe na área de transferência: o HTML e o texto do primeiro parágrafo. */
  function copiarPrimeiroParagrafo() {
    const p = editor.state.doc.child(0);
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 1 + p.content.size)));
    const { dom, text } = editor.view.serializeForClipboard(editor.state.selection.content());
    return { html: dom.innerHTML, texto: text };
  }
  const contar = (tipo: string) => (JSON.stringify(blocosDoEditor(editor.getJSON())).match(new RegExp(`"tipo":"${tipo}"`, "g")) ?? []).length;

  it("um parágrafo do Apud com citação e nota, colado pelo menu no mesmo trabalho, volta com as duas", () => {
    novo([
      { tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao }, { texto: " o autor" }, { nota }, { texto: "." }] },
      { tipo: "paragrafo", trechos: [] },
    ]);
    const copiado = copiarPrimeiroParagrafo();
    expect(copiado.html).toContain("data-citacao");
    const citacoes = contar("parenteses");
    const notas = JSON.stringify(blocosDoEditor(editor.getJSON())).split('"nota":').length;
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    expect(colarPeloMenu(editor, copiado, false)).toBe(true);
    expect(contar("parenteses")).toBe(citacoes + 1);
    expect(JSON.stringify(blocosDoEditor(editor.getJSON())).split('"nota":').length).toBe(notas + 1);
    const [copiado1, colado] = blocosDoEditor(editor.getJSON());
    expect(colado).toEqual(copiado1);
  });

  it("quando nada entra, diz que não colou (a tela mostra o aviso \"Use Ctrl+V\"): nunca um colar que não faz nada", () => {
    novo([{ tipo: "paragrafo", trechos: [{ texto: "Texto." }] }]);
    editor.commands.setTextSelection(3);
    const antes = editor.state.doc;
    // Um HTML do Apud cujo colar não traz nada (a citação sem dados nem texto).
    expect(colarPeloMenu(editor, { html: '<p data-pm-slice="1 1 []"><span data-citacao="{}"></span></p>', texto: "" }, false)).toBe(false);
    expect(editor.state.doc.eq(antes)).toBe(true);
  });

  it("sem os dados (o Windows não deixou ler), diz que não colou", () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    expect(colarPeloMenu(editor, null, false)).toBe(false);
  });

  it("o trecho de fora e o só o texto seguem pelo colar de sempre", async () => {
    novo([{ tipo: "paragrafo", trechos: [] }]);
    editor.commands.setTextSelection(1);
    expect(colarPeloMenu(editor, { html: "<p><b>forte</b></p>", texto: "forte" }, true)).toBe(true);
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "forte" }] }]);
  });
});

describe("colar só o texto de um trecho do Word com nota (R0d-2, item 16 do roteiro)", () => {
  // O trecho do Word com nota: "…uma tecnologia leve¹, centrada…" (o HTML de testes/colar/word.html).
  const html = amostra("word.html");
  // O caractere que o Word põe no texto simples no lugar do número da nota: qualquer um destes.
  for (const [nome, marca] of [
    ["um espaço", " "],
    ["o espaço que não quebra", " "],
    ["um espaço especial", " "],
    ["o caractere de objeto", "￼"],
    ["um caractere de controle", "\u0002"],
  ] as const) {
    it(`a marca da nota (${nome}) sai, sem deixar espaço antes da vírgula`, () => {
      const texto = `O acolhimento na atenção básica é discutido por Merhy como uma tecnologia leve${marca}, centrada no vínculo. A fórmula`;
      expect(semMarcasDasNotas(texto, html)).toBe("O acolhimento na atenção básica é discutido por Merhy como uma tecnologia leve, centrada no vínculo. A fórmula");
    });
  }

  it("a frase do roteiro: \"uma nota . Linha um\" vira \"uma nota. Linha um\"", () => {
    const comNota = '<p class=MsoNormal>Texto com uma nota<a style=\'mso-footnote-id:ftn1\' href="#_ftn1" name="_ftnref1" title=""><span class=MsoFootnoteReference>[1]</span></a>. Linha um</p><div style=\'mso-element:footnote-list\'><div style=\'mso-element:footnote\' id=ftn1><p class=MsoFootnoteText><a href="#_ftnref1" name="_ftn1">[1]</a> A nota.</p></div></div>';
    expect(semMarcasDasNotas("Texto com uma nota . Linha um\r\n", comNota)).toBe("Texto com uma nota. Linha um\r\n");
  });

  it("o espaço de verdade fica: as palavras não se juntam, e o texto sem nota não muda", () => {
    const comNota = '<p>Uma nota<a href="#_ftn1" name="_ftnref1">[1]</a> e outra palavra .</p><div id=ftn1><p><a href="#_ftnref1" name="_ftn1">[1]</a> A nota.</p></div>';
    // A marca entre duas palavras sai, e o espaço de verdade fica; o " ." que a pessoa escreveu longe da nota fica.
    expect(semMarcasDasNotas("Uma nota  e outra palavra .", comNota)).toBe("Uma nota e outra palavra .");
    expect(semMarcasDasNotas("Uma frase .", "<p>Uma frase .</p>")).toBe("Uma frase .");
    expect(semMarcasDasNotas("Uma frase .", "")).toBe("Uma frase .");
  });

  it("Ctrl+Shift+V: o navegador só entrega o texto; com um espaço antes da pontuação, o Apud lê o HTML da área de transferência", async () => {
    const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]) });
    editor.commands.setTextSelection(1);
    const comNota = '<p>Texto com uma nota<a href="#_ftn1" name="_ftnref1">[1]</a>. Linha um</p><div id=ftn1><p><a href="#_ftnref1" name="_ftn1">[1]</a> A nota.</p></div>';
    let leituras = 0;
    const lerHtml = async () => (leituras++, comNota);
    await colarNoEditor(editor, { html: "", texto: "Texto com uma nota . Linha um", soTexto: true }, { lerHtml }).pronto;
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Texto com uma nota. Linha um" }] }]);
    // Sem espaço antes da pontuação, nada a ler: o colar é na hora.
    await colarNoEditor(editor, { html: "", texto: "Fim.", soTexto: true }, { lerHtml }).pronto;
    expect(leituras).toBe(1);
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Texto com uma nota. Linha umFim." }] }]);
    // Sem o HTML (o Windows não deixou ler), entra como veio.
    await colarNoEditor(editor, { html: "", texto: "Outra .", soTexto: true }, { lerHtml: async () => "" }).pronto;
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Texto com uma nota. Linha umFim.Outra ." }] }]);
    editor.destroy();
  });

  it("no editor: Ctrl+Shift+V do trecho do Word com nota entra sem o espaço", async () => {
    const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]) });
    editor.commands.setTextSelection(1);
    const comNota = '<p>Texto com uma nota<a href="#_ftn1" name="_ftnref1">[1]</a>. Linha um</p><div id=ftn1><p><a href="#_ftnref1" name="_ftn1">[1]</a> A nota.</p></div>';
    await colarNoEditor(editor, { html: comNota, texto: "Texto com uma nota . Linha um", soTexto: true }).pronto;
    expect(blocosDoEditor(editor.getJSON())).toEqual([{ tipo: "paragrafo", trechos: [{ texto: "Texto com uma nota. Linha um" }] }]);
    editor.destroy();
  });
});

describe("o lugar do que entra (R17b)", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());
  const par = (t: string): Bloco => ({ tipo: "paragrafo", trechos: t ? [{ texto: t }] : [] });
  const abrir = (blocos: Bloco[]) => (editor = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) }));
  const textos = () => blocosDoEditor(editor.getJSON()).map((b) => ("trechos" in b ? b.trechos.map((t) => ("texto" in t ? t.texto : "")).join("") : b.tipo));

  it("nº 20: o que demora a ficar pronto entra onde se colou, e quem escreve noutro ponto continua lá", async () => {
    abrir([par("Aqui vai."), par("E aqui se escreve.")]);
    editor.commands.setTextSelection(6);
    const { pronto } = colarNoEditor(editor, { html: "<p>um <b>forte</b> </p>", texto: "", soTexto: false });
    // Enquanto isso, a pessoa escreve no começo do texto e vai para o fim.
    editor.commands.insertContentAt(1, "Bem. ");
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    editor.commands.insertContent(" Já");
    await pronto;
    expect(textos()[0]).toMatch(/^Bem\. Aqui um forte ?vai\.$/);
    expect(textos()[1]).toBe("E aqui se escreve. Já");
    editor.commands.insertContent("!");
    expect(textos()[1]).toBe("E aqui se escreve. Já!");
  });

  it("nº 20: continuar escrevendo no mesmo ponto deixa o colado antes do que se escreveu depois", async () => {
    abrir([par("Aqui ")]);
    editor.commands.setTextSelection(6);
    const { pronto } = colarNoEditor(editor, { html: "<p>colado</p>", texto: "", soTexto: false });
    editor.commands.insertContent(" depois");
    await pronto;
    expect(textos()).toEqual(["Aqui colado depois"]);
  });

  it("nº 20: colar por cima de uma palavra e continuar digitando não parte o que se digita", async () => {
    abrir([par("abc velho fim")]);
    editor.commands.setTextSelection({ from: 5, to: 10 });
    const { pronto } = colarNoEditor(editor, { html: "<p>COLADO</p>", texto: "", soTexto: false });
    for (const l of "casa") editor.view.dispatch(editor.state.tr.insertText(l));
    await pronto;
    expect(textos()).toEqual(["abc COLADOcasa fim"]);
  });

  it("nº 19: o texto arrastado de outro programa cai onde se solta, com os sinais de menor e maior, sem apagar o selecionado", () => {
    abrir([par("Selecionado."), par("Solta aqui.")]);
    editor.commands.setTextSelection({ from: 1, to: 13 });
    const alvo = editor.state.doc.child(0).nodeSize + 1 + "Solta ".length;
    editor.view.posAtCoords = () => ({ pos: alvo, inside: -1 });
    const evento = new Event("drop", { bubbles: true, cancelable: true });
    Object.assign(evento, { clientX: 5, clientY: 5 });
    Object.defineProperty(evento, "dataTransfer", { value: { getData: (t: string) => (t === "text/plain" ? "se a <b e c> d, " : ""), types: ["text/plain"], files: [] } });
    editor.view.dom.dispatchEvent(evento);
    expect(textos()).toEqual(["Selecionado.", "Solta se a <b e c> d, aqui."]);
  });

  it("nº 33: a figura é achada mesmo com o texto andando; apagada, o lugar dela não vale mais", () => {
    const figura = { tipo: "figura", id: "il-aaaaaaaa", imagem: "x1", titulo: [{ texto: "Um" }], fonte: [] } as unknown as Bloco;
    abrir([par("Antes."), figura, { ...figura, id: "il-bbbbbbbb" } as Bloco, par("Fim.")]);
    const pos = editor.state.doc.child(0).nodeSize;
    const lugar = seguirOBloco(editor, pos);
    editor.commands.insertContentAt(1, "Mais texto. ");
    editor.commands.insertContentAt(0, { type: "paragraph", content: [{ type: "text", text: "Novo." }] });
    expect(editor.state.doc.nodeAt(lugar.ler()!)?.attrs.id).toBe("il-aaaaaaaa");
    // Encostado nela, um bloco novo antes, e uma mudança nela mesma.
    editor.view.dispatch(editor.state.tr.insert(lugar.ler()!, editor.schema.nodes.paragraph.create()));
    editor.view.dispatch(editor.state.tr.setNodeMarkup(lugar.ler()!, undefined, { ...editor.state.doc.nodeAt(lugar.ler()!)!.attrs, largura: 50 }));
    expect(editor.state.doc.nodeAt(lugar.ler()!)?.attrs).toMatchObject({ id: "il-aaaaaaaa", largura: 50 });
    const agora = lugar.ler()!;
    editor.view.dispatch(editor.state.tr.delete(agora, agora + editor.state.doc.nodeAt(agora)!.nodeSize));
    expect(lugar.ler()).toBeNull();
    lugar.parar();
    expect(ilustracaoComOId(editor.state.doc, "il-aaaaaaaa")).toBeNull();
    expect(editor.state.doc.nodeAt(ilustracaoComOId(editor.state.doc, "il-bbbbbbbb")!)?.attrs.id).toBe("il-bbbbbbbb");
  });
});
