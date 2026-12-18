import { describe, expect, it } from "vitest";
import { escreverConferido, lerArquivoSemDerrubar, type Trabalho } from "../../arquivos/formato";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, juntarNaBiblioteca, mudarNaBiblioteca, type Biblioteca } from "../../biblioteca/biblioteca";
import { criarLojaDaBiblioteca } from "../../biblioteca/guardada";
import { travarObra } from "../../biblioteca/trava";
import { documentoVazio, type Referencia } from "../../documento/modelo";
import { modeloEmbutido } from "../../modelos/embutidos";
import { destravarSemAbrir, prepararODestravar, travarSemAbrir } from "./travar-sem-abrir";

const T = "2026-12-01T10:00:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";
const DEPOIS = "2026-12-03T12:00:00.000Z";
const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const repetida: Referencia = { ...silva, id: "silva2019b", titulo: "Clínica e cuidado." };

const trabalho = (referencias: Referencia[], travadoEm?: string): Trabalho => ({
  nome: "Trabalho de teste",
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: T,
  modificadoEm: T,
  documento: {
    ...documentoVazio(),
    ...(travadoEm ? { obrasTravadasEm: travadoEm } : {}),
    blocos: [{ tipo: "paragrafo", trechos: [{ texto: "Ver " }, { citacao: { tipo: "parenteses", obras: [{ referencia: "silva2019b" }] } }] }],
    referencias,
  },
});

/** Um disco de mentira: o arquivo do trabalho, as gravações e as cópias de segurança. */
function disco(t: Trabalho) {
  const d = { texto: escreverConferido(t), copias: [] as string[], gravacoes: 0 };
  const guarda = {
    ler: async () => d.texto,
    salvar: async (_arquivo: string, texto: string) => {
      d.texto = texto;
      d.gravacoes++;
    },
    guardarCopia: async (arquivo: string) => {
      d.copias.push(d.texto);
      return `${arquivo} (cópia)`;
    },
  };
  const lido = () => {
    const r = lerArquivoSemDerrubar(d.texto);
    if (!r.ok) throw new Error(r.erro);
    return r.trabalho;
  };
  return { d, guarda, lido };
}

function lojaCom(b: Biblioteca) {
  return criarLojaDaBiblioteca({ ler: async () => escreverBiblioteca(b), salvar: async () => {}, guardarEstragada: async () => "" });
}

describe("travar as obras pela tela Trabalhos, sem abrir", () => {
  it("grava a data da trava no arquivo; de novo não muda nada", async () => {
    const { d, guarda, lido } = disco(trabalho([silva]));
    await travarSemAbrir(guarda, "t.apud", AGORA);
    expect(lido().documento.obrasTravadasEm).toBe(AGORA);
    await travarSemAbrir(guarda, "t.apud", DEPOIS);
    expect(lido().documento.obrasTravadasEm).toBe(AGORA);
    expect(d.gravacoes).toBe(1);
  });
});

describe("destravar as obras pela tela Trabalhos, sem abrir", () => {
  it("mostra a obra que mudou; Atualizar traz os dados e tira a trava", async () => {
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: T, doTrabalho: [], agora: AGORA, sorteio: () => 0.1 });
    const b = mudarNaBiblioteca(g.biblioteca, g.obra.biblioteca!.codigo, { ...g.obra, editora: "Vozes" }, DEPOIS);
    const { guarda, lido } = disco(trabalho([g.obra], AGORA));
    const loja = lojaCom(b);
    const p = await prepararODestravar(guarda, loja, "t.apud");
    expect(p.linhas.map((l) => l.obra)).toEqual(["silva2019"]);
    expect(p.outras).toBe(0);
    const juntadas = await destravarSemAbrir(guarda, loja, "t.apud", p.trabalho, { silva2019: "atualizar" }, DEPOIS);
    expect(juntadas).toBe(0);
    const t = lido();
    expect(t.documento.obrasTravadasEm).toBeUndefined();
    expect(t.documento.referencias[0]).toMatchObject({ editora: "Vozes" });
  });

  it("uma obra juntada enquanto o trabalho estava travado vira a que fica nas citações, com cópia de segurança antes", async () => {
    const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: T, doTrabalho: [], agora: AGORA, sorteio: () => 0.1 });
    const c = gravarNaBiblioteca(a.biblioteca, repetida, { trabalho: T, doTrabalho: [a.obra], agora: AGORA, sorteio: () => 0.2 });
    const t0 = trabalho([travarObra(a.obra), travarObra(c.obra)], AGORA);
    const b = juntarNaBiblioteca(c.biblioteca, c.obra.biblioteca!.codigo, a.obra.biblioteca!.codigo, DEPOIS);
    const { d, guarda, lido } = disco(t0);
    const antes = d.texto;
    const loja = lojaCom(b);
    const p = await prepararODestravar(guarda, loja, "t.apud");
    const juntadas = await destravarSemAbrir(guarda, loja, "t.apud", p.trabalho, {}, DEPOIS);
    expect(juntadas).toBe(1);
    expect(d.copias).toEqual([antes]);
    const t = lido();
    expect(JSON.stringify(t.documento)).not.toContain('"silva2019b"');
    expect(t.documento.referencias.map((r) => r.id)).toEqual(["silva2019"]);
  });
});
