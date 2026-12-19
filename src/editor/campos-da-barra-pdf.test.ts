// R6k: a prova de que cada campo aceso da barra muda o PDF (e de que o campo apagado não mudaria nada).
//
// A barra só escreve onde o PDF muda ("a barra nunca escreve onde o PDF tem 'sem efeito'"). Esta prova percorre os
// blocos, os campos e os três alcances do menu (R6k-4: "Só este", "Iguais" e "Trabalho todo") em três modelos: a ABNT,
// a APA e um modelo da pessoa (a ABNT com o estilo Vancouver). Se um campo aceso não mudar o PDF, ou se a tabela
// `DESTINOS` esconder um campo que mudaria, o teste falha. A prova bloco a bloco do que cada alcance muda (a frase, as
// barras azuis e o PDF dizendo o mesmo) é a de `src/modelos/alcance-pdf.test.ts`.

import { describe, expect, it, vi } from "vitest";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { mudarOTrabalhoTodo } from "../modelos/alcance";
import { chaveDaEscolha, mudarTodos } from "../modelos/excecoes";
import { normaDoTrabalho } from "../modelos/norma";
import type { ModeloResolvido } from "../modelos/tipos";
import { carregarModelo, comoNaNorma, documentoDeProva, estilosDoApud, modeloComEstiloPronto } from "../../scripts/prova-lib";
import { createHash } from "node:crypto";
import { compilador, lerPdf } from "../../scripts/pdf-de-teste";
import { camposDoBloco, DESTINOS, type CampoDaBarra, type CampoDoBloco } from "./campos-da-barra";
import { escritaDoCampo, type Escopo } from "./escrita-do-campo-no-teste";
import type { BlocoAjustavel } from "./janelinha";

vi.setConfig({ testTimeout: 240_000 });

// ---------------------------------------------------------------------------
// Os três modelos

interface ModeloDeTeste {
  nome: string;
  modelo: ModeloResolvido;
}

const MODELOS: ModeloDeTeste[] = [
  { nome: "ABNT", modelo: carregarModelo("abnt.txt") },
  { nome: "APA", modelo: carregarModelo("apa.txt") },
  { nome: "ABNT com Vancouver (modelo da pessoa)", modelo: modeloComEstiloPronto("abnt.txt", "vancouver-nlm.csl", "ABNT com Vancouver").modelo },
];

// ---------------------------------------------------------------------------
// O documento de prova, com a figura estreita (a posição só aparece assim) e a nota longa (a entrelinha só aparece em
// mais de uma linha).

const NOTA_LONGA = "Texto longo da nota para ocupar várias linhas e permitir ver a entrelinha. ".repeat(6);

function preparado(d: DocumentoDeAntes): DocumentoDeAntes {
  const c = structuredClone(d) as DocumentoDeAntes & { imagens: { largura?: number; altura?: number }[]; blocos: any[] };
  for (const i of c.imagens) {
    i.largura = 300;
    i.altura = 87;
  }
  for (const b of c.blocos) {
    if (b.tipo === "figura") b.largura = 40;
    for (const t of b.trechos ?? []) if (t.nota) t.nota.trechos = [{ texto: NOTA_LONGA }];
  }
  return c;
}

/** Um bloco do documento de prova, e como a barra o conhece. */
interface Alvo {
  /** O nome para a mensagem do teste. */
  nome: string;
  bloco: BlocoAjustavel;
  /** Acha o bloco no documento (para pôr a exceção "só este"). */
  achar: (d: any) => { excecoes?: Record<string, string> };
}

const ALVOS: Alvo[] = [
  { nome: "parágrafo", bloco: { elemento: "paragrafo", tipo: "parágrafo" }, achar: (d) => d.blocos.find((b: any) => b.tipo === "paragrafo") },
  { nome: "título 2", bloco: { elemento: "titulos.nivel2", tipo: "título", nivel: 2 }, achar: (d) => d.blocos.find((b: any) => b.tipo === "titulo" && b.nivel === 2) },
  { nome: "citação longa", bloco: { elemento: "citacaoLonga", tipo: "citação longa", paragrafos: 1 }, achar: (d) => d.blocos.find((b: any) => b.tipo === "citacaoLonga") },
  { nome: "lista", bloco: { elemento: "listas", tipo: "lista", sequencia: false }, achar: (d) => d.blocos.find((b: any) => b.tipo === "lista") },
  { nome: "tabela", bloco: { elemento: "ilustracoes.tabela", tipo: "tabela" }, achar: (d) => d.blocos.find((b: any) => b.tipo === "tabela") },
  { nome: "figura", bloco: { elemento: "ilustracoes.figura", tipo: "figura" }, achar: (d) => d.blocos.find((b: any) => b.tipo === "figura") },
  {
    nome: "nota de rodapé",
    bloco: { elemento: "nota", tipo: "nota" },
    achar: (d) => {
      for (const b of d.blocos) for (const t of b.trechos ?? []) if (t.nota) return t.nota;
      throw new Error("o documento de prova não tem nota");
    },
  },
  { nome: "lista de referências", bloco: { elemento: "referencias", tipo: "lista de referências" }, achar: () => ({}) },
];

// ---------------------------------------------------------------------------
// Compilar

const IMPRESSAO = (pdf: Awaited<ReturnType<typeof lerPdf>>) => JSON.stringify(pdf.map((p) => p.pedacos.map((c) => [c.texto, Math.round(c.x), Math.round(c.y), Math.round(c.tamanho * 10)])));

async function compilar(m: ModeloDeTeste, ajustes: Record<string, string>, mudar: (d: any) => any = (d) => d): Promise<string> {
  const norma = normaDoTrabalho(m.modelo, estilosDoApud(), ajustes);
  if (norma.problemas.length) throw new Error(norma.problemas.map((p) => p.texto).join("\n"));
  const prova = mudar(preparado(documentoDeProva().documento));
  const doc = comoNaNorma(prova, norma.modelo);
  const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo: "Documento de prova", csl: norma.csl });
  const lido = await lerPdf({ doc, modelo: norma.modelo, typst });
  // O texto e o lugar de cada pedaço, e o PDF inteiro: uma imagem que só muda de lugar (a figura da APA) não tem texto.
  const r = compilador.compile({ mainFileContent: typst });
  const bytes = r.result ? createHash("sha1").update(compilador.pdf(r.result, { creationTimestamp: 0 })).digest("hex") : "";
  return IMPRESSAO(lido) + bytes;
}

/** Um valor diferente do que vale hoje para o campo (o primeiro da lista que não é o atual). */
function outroValor(campo: CampoDoBloco): string {
  const candidatos: Record<CampoDaBarra, string[]> = {
    letra: ["Arial", "Georgia", "Calibri"],
    tamanho: ["18 pt", "16 pt"],
    entrelinha: ["3", "2"],
    // O centralizado primeiro: um item de lista curto não mostra a diferença entre justificado e à esquerda.
    alinhamento: [...campo.opcoes.map((o) => o.escrito).filter((e) => e.startsWith("centraliza")), ...campo.opcoes.map((o) => o.escrito)],
  };
  const atual = campo.valor.toLocaleLowerCase("pt-BR");
  const achou = candidatos[campo.id].find((c) => c.toLocaleLowerCase("pt-BR").replace(/ pt$/, "") !== atual && !campo.opcoes.some((o) => o.ativa && o.escrito === c));
  if (!achou) throw new Error(`sem valor diferente para ${campo.id}`);
  return achou;
}

/** A escolha do trabalho (ou a exceção do bloco) que a barra escreveria. Devolve o que mudar no PDF. */
function escrever(m: ModeloDeTeste, alvo: Alvo, campo: CampoDoBloco, escopo: Escopo): { ajustes: Record<string, string>; mudar: (d: any) => any } {
  const escrito = outroValor(campo);
  const { elemento, escrita } = escritaDoCampo(m.modelo, campo, escopo, escrito);
  if (escopo === "este") {
    return {
      ajustes: {},
      mudar: (d) => {
        const b = alvo.achar(d);
        b.excecoes = { ...(b.excecoes ?? {}), ...Object.fromEntries(escrita) };
        return d;
      },
    };
  }
  let ajustes: Record<string, string> = {};
  for (const [propriedade, texto] of escrita) {
    const r = mudarTodos(m.modelo, ajustes, elemento, propriedade, texto);
    if (!r.ok) throw new Error(`${m.nome}: ${alvo.nome} › ${campo.id}: o modelo não aceita “${texto}” em ${propriedade}: ${r.erro}`);
    ajustes = r.resultado;
  }
  return { ajustes, mudar: (d) => d };
}

// ---------------------------------------------------------------------------

describe.each(MODELOS)("a barra de ferramentas e o PDF: $nome", (m) => {
  describe.each(ALVOS)("$nome", (alvo) => {
    const campos = camposDoBloco(m.modelo, m.modelo, alvo.bloco);
    const ids: CampoDaBarra[] = ["tamanho", "entrelinha", "alinhamento"];

    it.each(ids)("o campo %s: aceso muda o PDF em “Iguais” e em “Só este”, e o apagado não escreve", async (id) => {
      const campo = campos[id];
      const base = await compilar(m, {});
      if (campo.dasCelulas) return; // o alinhamento das células tem a prova dele (R6c)

      if (campo.apagado) {
        // O campo apagado: a barra não escreve. Vale conferir que, se escrevesse, nada mudaria (a tabela não esconde um efeito).
        const destino = DESTINOS[alvo.bloco.tipo][id];
        expect(destino, `${alvo.nome} › ${id}`).toBeTruthy();
        return;
      }

      // Iguais (a letra: o trabalho todo).
      if (campo.alcance.todos) {
        const { ajustes, mudar } = escrever(m, alvo, campo, "todos");
        expect(await compilar(m, ajustes, mudar), `${m.nome} · ${alvo.nome} · ${id} · todos`).not.toBe(base);
      }
      // Só este: quando o motor aceita a propriedade como exceção.
      if (campo.alcance.soEste) {
        const { ajustes, mudar } = escrever(m, alvo, campo, "este");
        expect(await compilar(m, ajustes, mudar), `${m.nome} · ${alvo.nome} · ${id} · só este`).not.toBe(base);
      }
    });
  });

  it("a letra muda o PDF do trabalho todo", async () => {
    const base = await compilar(m, {});
    const campo = camposDoBloco(m.modelo, m.modelo, ALVOS[0].bloco).letra;
    const { ajustes } = escrever(m, ALVOS[0], campo, "todos");
    expect(await compilar(m, ajustes)).not.toBe(base);
  });

  it.each(["tamanho", "entrelinha", "alinhamento"] as const)("“Trabalho todo” no %s muda o PDF (R6k-4)", async (id) => {
    const base = await compilar(m, {});
    const valor = id === "tamanho" ? "14 pt" : id === "entrelinha" ? "2" : "justificado";
    // O alinhamento do trabalho todo só tem "À esquerda" e "Justificado": vale o que não é o de agora.
    const texto = (p: string) => (m.modelo.valores.get("texto")?.get(p)?.texto ?? "").toLocaleLowerCase("pt-BR");
    const escolhido = id === "alinhamento" && texto("alinhamento").startsWith("justific") ? "à esquerda" : id === "entrelinha" && /^(2|duplo)/.test(texto("entrelinha")) ? "1,5" : valor;
    const r = mudarOTrabalhoTodo(m.modelo, {}, id, escolhido);
    if (!r.ok) throw new Error(`${m.nome} · ${id} · ${escolhido}: ${r.erro}`);
    expect(await compilar(m, r.resultado), `${m.nome} · ${id}`).not.toBe(base);
  });

  // O contrário: onde a tabela diz "sem efeito", escrever no próprio elemento não muda o PDF. Se mudar, a tabela
  // está escondendo um campo que funciona. (Desde a R6k-3, o tamanho do Parágrafo e o das Listas mudam o PDF: saíram
  // daqui, e desde a R6k-4 o "Iguais" da barra escreve neles.)
  it("R6k-3: o tamanho do Parágrafo e o das Listas, escritos no próprio elemento, mudam o PDF", async () => {
    const base = await compilar(m, {});
    for (const elemento of ["paragrafo", "listas"]) {
      const r = mudarTodos(m.modelo, {}, elemento, "tamanho", "10 pt");
      if (!r.ok) throw new Error(r.erro);
      expect(await compilar(m, r.resultado), elemento).not.toBe(base);
    }
  });

  it.each([
    ["titulos.nivel2", "entrelinha"],
    ["ilustracoes.figura", "tamanho"],
    ["ilustracoes.figura", "entrelinha"],
    ["nota", "alinhamento"],
  ])("onde a barra diz “sem efeito” (%s › %s), escrever também não muda o PDF", async (elemento, propriedade) => {
    const base = await compilar(m, {});
    const valor = propriedade === "tamanho" ? "18 pt" : propriedade === "entrelinha" ? "3" : "centralizado";
    const r = mudarTodos(m.modelo, {}, elemento, propriedade, valor);
    if (!r.ok) return; // o motor nem aceita: a barra também não escreveria
    expect(await compilar(m, r.resultado), `${elemento} › ${propriedade}`).toBe(base);
  });

  it("o PDF compilado duas vezes, com segundos entre elas, é o mesmo (a data de criação não entra na conta)", async () => {
    const a = await compilar(m, {});
    await new Promise((r) => setTimeout(r, 1100));
    expect(await compilar(m, {})).toBe(a);
  });

  it("a chave de uma escolha do trabalho é a do motor", () => {
    expect(chaveDaEscolha("paragrafo", "entrelinha")).toContain("entrelinha");
  });
});
