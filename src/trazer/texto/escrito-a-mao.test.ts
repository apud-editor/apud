// @vitest-environment jsdom
// O reconhecimento (16f) num trabalho escrito à mão, sem estilos (testes/escrito-a-mao/): a capa, os dados com
// rótulo, os agradecimentos, o resumo e o abstract, o sumário digitado, os títulos em negrito e numerados, as
// legendas e as fontes em parágrafos próprios, as citações "(Autor, ano)" e a lista de referências digitada. O
// mesmo texto em .docx (gravado pelo LibreOffice), em .odt (16f-2), em .html e em .txt.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Bloco, Referencia } from "../../documento/modelo";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "./abrir";
import { AVISO_DA_CITACAO_SEM_OBRA, AVISO_DA_LISTA_DIGITADA, AVISO_DO_SUMARIO_ESCRITO } from "./reconhecer";

const PASTA = join(import.meta.dirname, "..", "..", "..", "testes", "escrito-a-mao");
const ler = (nome: string) => new Uint8Array(readFileSync(join(PASTA, nome)));
const obra = (codigo: string, r: Omit<Referencia, "id">): ObraDaBiblioteca => ({ codigo, revisao: 1, cadastradaEm: "2026-12-01", modificadaEm: "2026-12-01", obra: { ...r, id: codigo } as Referencia });
const BIBLIOTECA = [
  obra("silva2019", { tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "A escuta na clínica", data: { ano: 2019 }, editora: "Editora Exemplo", cidade: "São Paulo" }),
  obra("souza2020", { tipo: "artigo", autores: [{ sobrenome: "Souza", prenomes: "Ana" }, { sobrenome: "Lima", prenomes: "Carlos" }], titulo: "A supervisão na clínica-escola", data: { ano: 2020 } } as Omit<Referencia, "id">),
];

async function abrir(nome: string): Promise<ArquivoAberto> {
  const r = await abrirArquivo(nome, ler(nome), { biblioteca: BIBLIOTECA });
  if ("erro" in r) throw new Error(r.erro);
  return r;
}

/** Os textos das sugestões, do jeito da tela, para comparar. */
const sugestoes = (a: ArquivoAberto) => a.trazido.conferencia.sugestoes.map((s) => (s.tipo === "titulo" ? `título ${s.nivel}: ${s.texto}` : s.tipo === "legenda" ? `${s.parte} da ${s.ilustracao}: ${s.texto}` : s.tipo === "citacoes" ? `citações de ${s.referencias.map((r) => r.id).join("+")}: ${s.ocorrencias.map((o) => o.escrito).join(" · ")}` : s.tipo === "ignorar" ? `ignorar até ${s.pontos[s.ate].texto}` : s.tipo === "tituloDoTrabalho" ? `título do trabalho: ${s.texto}` : s.tipo === "tirar" ? `tirar: ${s.texto}` : `${s.bloco.tipo}: ${s.texto}`));
const rotulos = (linhas: ReadonlyArray<{ rotulo: string }>) => linhas.map((l) => l.rotulo);
const texto = (b: Bloco) => ("trechos" in b ? b.trechos.map((t) => ("texto" in t ? t.texto : "citacao" in t ? "[citação]" : "")).join("") : b.tipo);

describe("o trabalho escrito à mão no Word, sem estilos (16f)", () => {
  it("o .docx: o sumário sai, o resumo e o abstract vão para a Abertura, e o resto vira sugestão", async () => {
    const a = await abrir("tcc.docx");
    const c = a.trazido.conferencia;
    expect(sugestoes(a)).toEqual([
      "ignorar até Orientador: Prof. Dr. João Pereira",
      "título do trabalho: A ESCUTA NA CLÍNICA-ESCOLA: UM ESTUDO DE CASO",
      "agradecimentos: Agradeço à minha família e ao meu orientador…",
      "título 1: 1 INTRODUÇÃO",
      "título 1: 2 REFERENCIAL TEÓRICO",
      "título 2: 2.1 A escuta clínica",
      "titulo da tabela: Atendimentos por semestre",
      "fonte da tabela: Dados da pesquisa (2024).",
      "título 1: 3 MÉTODO",
      // Só em negrito, sem número e sem maiúsculas: a mesma aparência do "2.1", nível 2.
      "título 2: Os cuidados éticos",
      "titulo da figura: O caminho do atendimento",
      "fonte da figura: Elaborada pela autora (2024).",
      "título 1: REFERÊNCIAS",
      "citações de silva2019: (Silva, 2019) · (Silva, 2019, p. 42)",
      "citações de souza2020: Souza e Lima (2020, p. 15)",
    ]);
    // O que é claro já foi feito: o resumo e o abstract (com as palavras-chave) estão na Abertura, e o sumário saiu.
    expect(a.trazido.abertura).toMatchObject([
      { tipo: "resumo", idioma: "pt-BR", palavrasChave: ["escuta", "clínica-escola", "psicologia"] },
      { tipo: "resumo", idioma: "en", palavrasChave: ["listening", "school clinic", "psychology"] },
    ]);
    expect(a.trazido.blocos.map(texto).join(" ")).not.toMatch(/SUMÁRIO|RESUMO|ABSTRACT|\.{5}/);
    expect(rotulos(c.naoVeio)).toEqual([AVISO_DO_SUMARIO_ESCRITO]);
    expect(c.simples).toEqual([
      { rotulo: AVISO_DA_LISTA_DIGITADA, ocorrencias: [{ detalhe: "3 entradas", perto: "REFERÊNCIAS" }] },
      { rotulo: AVISO_DA_CITACAO_SEM_OBRA, ocorrencias: [{ detalhe: "(Freud, 1915)", perto: "A escuta é o centro do trabalho na…" }] },
    ]);
    expect(c.reconhecido).toMatchObject({ textosDaAbertura: 2, tabelas: 1, figuras: 1 });
    // Os dados com rótulo vão para o assistente.
    expect(a.trazido.dados).toEqual({ autores: ["Maria da Silva Souza"], orientador: "Prof. Dr. João Pereira" });
    // Sem a confirmação, nada muda: o texto entra como veio.
    expect(comAsSugestoes(a, [])).toBe(a);
  });

  it("o .docx com todas as sugestões confirmadas", async () => {
    const a = await abrir("tcc.docx");
    const feito = comAsSugestoes(a, a.trazido.conferencia.sugestoes).trazido;
    expect(feito.blocos.map((b) => (b.tipo === "titulo" ? `${b.nivel} ${texto(b)}` : b.tipo === "paragrafo" ? texto(b).slice(0, 30) : b.tipo))).toEqual([
      "1 1 INTRODUÇÃO",
      "A escuta é o centro do trabalh",
      "1 2 REFERENCIAL TEÓRICO",
      "O referencial parte da clínica",
      "2 2.1 A escuta clínica",
      "Escutar é também suportar o si",
      "tabela",
      "1 3 MÉTODO",
      "Trata-se de um estudo de caso,",
      "2 Os cuidados éticos",
      "O nome da pessoa atendida foi ",
      "figura",
      // A lista do Apud entra no lugar do título da lista digitada; as entradas ficam como texto, para cadastrar aos poucos.
      "referencias",
      "FREUD, Sigmund. Luto e melanco",
      "SILVA, João. A escuta na clíni",
      "SOUZA, Ana; LIMA, Carlos. A su",
    ]);
    // O título feito à mão perde o negrito (o destaque vem do modelo).
    const titulo = feito.blocos[0] as Extract<Bloco, { tipo: "titulo" }>;
    expect(titulo.trechos).toEqual([{ texto: "1 INTRODUÇÃO" }]);
    const tabela = feito.blocos.find((b) => b.tipo === "tabela") as Extract<Bloco, { tipo: "tabela" }>;
    expect([tabela.titulo, tabela.fonte]).toEqual([[{ texto: "Atendimentos por semestre" }], [{ texto: "Dados da pesquisa (2024)." }]]);
    const figura = feito.blocos.find((b) => b.tipo === "figura") as Extract<Bloco, { tipo: "figura" }>;
    expect([figura.titulo, figura.fonte]).toEqual([[{ texto: "O caminho do atendimento" }], [{ texto: "Elaborada pela autora (2024)." }]]);
    // As citações escritas viraram citações ligadas às obras da biblioteca; a de Freud ficou como texto.
    expect(texto(feito.blocos[1])).toBe("A escuta é o centro do trabalho na clínica-escola [citação]. [citação] lembram que ela se aprende na supervisão, como já dizia a psicanálise (Freud, 1915).");
    const citacoes = (feito.blocos[1] as Extract<Bloco, { tipo: "paragrafo" }>).trechos.filter((t) => "citacao" in t);
    expect(citacoes).toEqual([
      { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019" }] } },
      { citacao: { tipo: "narrativa", obra: { referencia: "souza2020", localizador: { tipo: "pagina", valor: "15" } } } },
    ]);
    expect(feito.referencias.map((r) => [r.id, r.biblioteca?.codigo])).toEqual([
      ["silva2019", "silva2019"],
      ["souza2020", "souza2020"],
    ]);
    // O título do trabalho, partido no subtítulo, e os agradecimentos.
    expect(feito.dados).toMatchObject({ titulo: "A ESCUTA NA CLÍNICA-ESCOLA", subtitulo: "UM ESTUDO DE CASO", autores: ["Maria da Silva Souza"] });
    expect(feito.abertura.map((b) => b.tipo)).toEqual(["resumo", "resumo", "agradecimentos"]);
  });

  it("o começo ignorado até outro ponto: o resto da capa fica no texto", async () => {
    const a = await abrir("tcc.docx");
    const ignorar = a.trazido.conferencia.sugestoes.find((s) => s.tipo === "ignorar")!;
    const feito = comAsSugestoes(a, [{ ...ignorar, ate: 5 } as typeof ignorar]).trazido;
    expect(feito.blocos.slice(0, 3).map(texto)).toEqual(["Autora: Maria da Silva Souza", "Orientador: Prof. Dr. João Pereira", "AGRADECIMENTOS"]);
  });

  it("o .html com os estilos escritos (a letra maior, o negrito): as mesmas sugestões do .docx", async () => {
    const [docx, html] = [await abrir("tcc.docx"), await abrir("fonte.html")];
    expect(sugestoes(html)).toEqual(sugestoes(docx));
  });

  it("o .odt (16f-2): o tamanho da letra dos estilos e do texto vale como no .docx, e as sugestões são as mesmas", async () => {
    const [docx, odt] = [await abrir("tcc.docx"), await abrir("tcc.odt")];
    expect(sugestoes(odt)).toEqual(sugestoes(docx));
    // O título do trabalho só se acha pela letra maior (14 pt, contra os 12 pt do estilo padrão).
    expect(sugestoes(odt)).toContain("título do trabalho: A ESCUTA NA CLÍNICA-ESCOLA: UM ESTUDO DE CASO");
  });

  it("o .txt: sem negrito nem tamanho, só os títulos numerados e as citações; o resumo e o sumário também", async () => {
    const a = await abrir("tcc.txt");
    expect(sugestoes(a)).toEqual([
      "ignorar até Orientador: Prof. Dr. João Pereira",
      "agradecimentos: Agradeço à minha família e ao meu orientador…",
      // Em maiúsculas, mesmo sem o negrito.
      "título 1: 1 INTRODUÇÃO",
      "título 1: 2 REFERENCIAL TEÓRICO",
      "título 2: 2.1 A escuta clínica",
      "título 1: 3 MÉTODO",
      "título 1: REFERÊNCIAS",
      "citações de silva2019: (Silva, 2019) · (Silva, 2019, p. 42)",
      "citações de souza2020: Souza e Lima (2020, p. 15)",
    ]);
    expect(a.trazido.abertura.map((b) => b.tipo)).toEqual(["resumo", "resumo"]);
    expect(rotulos(a.trazido.conferencia.naoVeio)).toEqual([AVISO_DO_SUMARIO_ESCRITO]);
  });

  it("sem a biblioteca, as citações escritas ficam como texto e entram na conferência", async () => {
    const r = await abrirArquivo("tcc.docx", ler("tcc.docx"));
    if ("erro" in r) throw new Error(r.erro);
    expect(r.trazido.conferencia.sugestoes.some((s) => s.tipo === "citacoes")).toBe(false);
    expect(r.trazido.conferencia.simples.find((l) => l.rotulo === AVISO_DA_CITACAO_SEM_OBRA)?.ocorrencias.map((o) => o.detalhe)).toEqual(["(Silva, 2019)", "Souza e Lima (2020, p. 15)", "(Freud, 1915)", "(Silva, 2019, p. 42)"]);
  });
  it("o Markdown com a lista digitada (16c): o título “REFERÊNCIAS” e as entradas ficam como texto, e as citações viram sugestão", async () => {
    const md = "# Introdução\n\nA escuta é o centro do trabalho (Silva, 2019).\n\n# REFERÊNCIAS\n\nSILVA, João. **A escuta na clínica**. São Paulo: Editora Exemplo, 2019.\n\nFREUD, Sigmund. **Luto e melancolia**. Rio de Janeiro: Imago, 1915.\n";
    const r = await abrirArquivo("tcc.md", new TextEncoder().encode(md), { biblioteca: BIBLIOTECA });
    if ("erro" in r) throw new Error(r.erro);
    expect(r.trazido.conferencia.simples.find((l) => l.rotulo === AVISO_DA_LISTA_DIGITADA)?.ocorrencias.map((o) => o.detalhe)).toEqual(["2 entradas"]);
    expect(sugestoes(r)).toEqual(["citações de silva2019: (Silva, 2019)"]);
    // Confirmada, a lista do Apud entra no lugar do título digitado, e as entradas digitadas ficam logo depois, para a pessoa comparar.
    const doc = comAsSugestoes(r, r.trazido.conferencia.sugestoes).trazido.blocos;
    expect(doc.map((b) => b.tipo)).toEqual(["titulo", "paragrafo", "referencias", "paragrafo", "paragrafo"]);
  });
});
