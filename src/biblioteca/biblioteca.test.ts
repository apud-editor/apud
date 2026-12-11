import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import {
  BIBLIOTECA_VAZIA,
  buscarNaBiblioteca,
  camposDiferentes,
  dadosDaObra,
  decidirAsMudancas,
  gravarNaBiblioteca,
  impressaoDosDados,
  ligarAoAbrir,
  mesmosDados,
  novoCodigoDaBiblioteca,
  obraDaBiblioteca,
  obrasForaDoTrabalho,
  oQueMudouNaBiblioteca,
  trazerOsTrabalhos,
  trazerParaOTrabalho,
  usadaEm,
  type Biblioteca,
} from "./biblioteca";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };

/** Um sorteio previsível: o primeiro código é "b000000000000", o segundo "b111111111111", e depois um diferente a cada vez. */
function sorteios() {
  let i = 0;
  return () => {
    const k = Math.floor(i / 12);
    const p = i % 12;
    i++;
    const digito = k < 2 ? k : Math.floor(k / 36 ** (11 - p)) % 36;
    return (digito + 0.5) / 36;
  };
}

const A = "2026-11-20T18:40:00.000Z"; // o trabalho A, pela data em que foi criado
const B = "2026-11-25T10:00:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";

describe("os dados de uma obra", () => {
  it("comparam sem o código do trabalho, sem a ligação e sem a ordem das chaves", () => {
    const outra = { biblioteca: { codigo: "bx", revisao: 3 }, data: { ano: 2019 }, editora: "Ática", cidade: "São Paulo", titulo: "Clínica e cuidado", autores: [{ prenomes: "João", sobrenome: "Silva" }], tipo: "livro", id: "r9" } as Referencia;
    expect(mesmosDados(silva, outra)).toBe(true);
    expect(dadosDaObra(silva)).not.toContain("silva2019");
    expect(mesmosDados(silva, { ...silva, titulo: "Clínica e cuidado." })).toBe(false);
    expect(camposDiferentes(silva, { ...silva, titulo: "Outro", paginas: "9-30" })).toEqual(["paginas", "titulo"]);
  });

  it("o código da biblioteca não se repete", () => {
    const um = novoCodigoDaBiblioteca([], sorteios());
    expect(um).toBe("b000000000000");
    // O primeiro sorteio dá um código que já existe: sorteia de novo.
    expect(novoCodigoDaBiblioteca([um], sorteios())).toBe("b111111111111");
  });
});

describe("gravar uma obra num trabalho", () => {
  it("a obra nova entra na biblioteca, com o código dela, e o trabalho fica com a ligação", () => {
    const { biblioteca, obra } = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
    expect(biblioteca.obras).toHaveLength(1);
    const o = biblioteca.obras[0];
    expect(o.revisao).toBe(1);
    expect(o.obra.id).toBe(o.codigo);
    expect(o.obra.biblioteca).toBeUndefined();
    // A obra cadastrada ganha a chave legível (5f-1a), na biblioteca e no trabalho.
    const comAChave = { ...silva, chave: "silva2019" };
    expect(mesmosDados(o.obra, comAChave)).toBe(true);
    expect(obra).toEqual({ ...comAChave, biblioteca: { codigo: o.codigo, revisao: 1 } });
    expect(o.origens).toEqual([{ trabalho: A, obra: "silva2019", dados: impressaoDosDados(comAChave), revisao: 1 }]);
    // Não mexe no que recebeu.
    expect(BIBLIOTECA_VAZIA.obras).toHaveLength(0);
    expect(silva.biblioteca).toBeUndefined();
  });

  it("mudar a obra num trabalho muda a biblioteca e sobe a revisão; gravar igual não muda nada", () => {
    const um = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
    const igual = gravarNaBiblioteca(um.biblioteca, um.obra, { trabalho: A, doTrabalho: [], agora: AGORA });
    expect(igual.biblioteca).toBe(um.biblioteca);
    expect(igual.obra).toBe(um.obra);
    const mudada = gravarNaBiblioteca(um.biblioteca, { ...um.obra, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: "2026-12-03T00:00:00.000Z" });
    const o = mudada.biblioteca.obras[0];
    expect(o.revisao).toBe(2);
    expect(o.obra.editora).toBe("Vozes");
    expect(o.modificadaEm).toBe("2026-12-03T00:00:00.000Z");
    expect(o.cadastradaEm).toBe(AGORA);
    expect(mudada.obra.biblioteca).toEqual({ codigo: o.codigo, revisao: 2 });
  });

  it("a obra sem ligação se liga à idêntica que o trabalho ainda não usa", () => {
    const b = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
    const noB = gravarNaBiblioteca(b.biblioteca, { ...silva, id: "r1" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    expect(noB.biblioteca.obras).toHaveLength(1);
    expect(noB.obra.biblioteca?.codigo).toBe(b.biblioteca.obras[0].codigo);
    // No mesmo trabalho que já a usa, uma segunda obra igual vira outra obra da biblioteca.
    const duas = gravarNaBiblioteca(b.biblioteca, { ...silva, id: "r2" }, { trabalho: A, doTrabalho: [b.obra], agora: AGORA, sorteio: () => 0.5 });
    expect(duas.biblioteca.obras).toHaveLength(2);
  });

  it("a obra ligada que não está na biblioteca (outro computador) volta com o mesmo código", () => {
    const ligada = { ...silva, biblioteca: { codigo: "bdeoutrolugar", revisao: 4 } };
    const { biblioteca, obra } = gravarNaBiblioteca(BIBLIOTECA_VAZIA, ligada, { trabalho: A, doTrabalho: [], agora: AGORA });
    expect(obraDaBiblioteca(biblioteca, "bdeoutrolugar")?.revisao).toBe(4);
    expect(obra.biblioteca).toEqual({ codigo: "bdeoutrolugar", revisao: 4 });
  });
});

/** A biblioteca com a obra do Silva, gravada pelo trabalho A, e a cópia de A. */
function comSilva(): { b: Biblioteca; doA: Referencia } {
  const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
  return { b: g.biblioteca, doA: g.obra };
}

describe("abrir um trabalho", () => {
  it("o trabalho sem mudanças na biblioteca abre como está (o mesmo objeto)", () => {
    const { b, doA } = comSilva();
    const lista = [doA];
    const l = ligarAoAbrir(b, { criadoEm: A, referencias: lista }, AGORA);
    expect(l.referencias).toBe(lista);
    expect(l.biblioteca).toBe(b);
    expect(l.mudaram).toEqual([]);
  });

  it("a obra que mudou na biblioteca (por outro trabalho) é perguntada; a resposta é lembrada", () => {
    const { b, doA } = comSilva();
    const noB = ligarAoAbrir(b, { criadoEm: B, referencias: [{ ...silva, id: "r1" }] }, AGORA);
    const mudadaPeloB = gravarNaBiblioteca(noB.biblioteca, { ...noB.referencias[0], editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    const aoAbrirA = ligarAoAbrir(mudadaPeloB.biblioteca, { criadoEm: A, referencias: [doA] }, AGORA);
    expect(aoAbrirA.mudaram).toHaveLength(1);
    expect(aoAbrirA.mudaram[0]).toMatchObject({ obra: "silva2019", campos: ["editora"] });
    expect(aoAbrirA.referencias[0].editora).toBe("Ática"); // a cópia do trabalho não muda sozinha

    // Atualizar: os dados da biblioteca, com o código do trabalho.
    const atualizada = decidirAsMudancas(aoAbrirA.biblioteca, A, aoAbrirA.referencias, new Set(["silva2019"])).referencias;
    expect(atualizada[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { revisao: 2 } });
    expect(oQueMudouNaBiblioteca(aoAbrirA.biblioteca, atualizada)).toEqual([]);

    // Manter a deste trabalho: os dados ficam, e não pergunta de novo até a obra mudar outra vez.
    const mantida = decidirAsMudancas(aoAbrirA.biblioteca, A, aoAbrirA.referencias, new Set()).referencias;
    expect(mantida[0]).toMatchObject({ editora: "Ática", biblioteca: { revisao: 2 } });
    expect(oQueMudouNaBiblioteca(aoAbrirA.biblioteca, mantida)).toEqual([]);
    const outraVez = gravarNaBiblioteca(aoAbrirA.biblioteca, { ...mudadaPeloB.obra, cidade: "Petrópolis" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    expect(oQueMudouNaBiblioteca(outraVez.biblioteca, mantida)).toHaveLength(1);
  });

  it("uma revisão nova com os mesmos dados só acompanha, sem perguntar", () => {
    const { b, doA } = comSilva();
    const mudou = gravarNaBiblioteca(b, { ...doA, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const voltou = gravarNaBiblioteca(mudou.biblioteca, { ...mudou.obra, editora: "Ática" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const l = ligarAoAbrir(voltou.biblioteca, { criadoEm: B, referencias: [{ ...doA, id: "x" }] }, AGORA);
    expect(l.mudaram).toEqual([]);
    expect(l.referencias[0].biblioteca?.revisao).toBe(3);
  });

  it("a cópia mudada sem a biblioteca (ou noutro computador) passa para a biblioteca ao abrir", () => {
    const { b, doA } = comSilva();
    const l = ligarAoAbrir(b, { criadoEm: A, referencias: [{ ...doA, editora: "Vozes" }] }, AGORA);
    expect(l.mudaram).toEqual([]);
    expect(l.biblioteca.obras[0]).toMatchObject({ revisao: 2, obra: { editora: "Vozes" } });
    expect(l.referencias[0].biblioteca?.revisao).toBe(2);
  });

  it("um trabalho de antes da biblioteca se liga pela origem, mesmo que a obra tenha mudado entretanto", () => {
    const antigo = { criadoEm: A, referencias: [silva, costa] };
    const lida = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [antigo], AGORA, sorteios());
    const codigoDoSilva = lida.obras.find((o) => o.obra.titulo === silva.titulo)!.codigo;
    // Outro trabalho, já ligado, muda a obra do Silva.
    const mudada = gravarNaBiblioteca(lida, { ...silva, id: "r1", biblioteca: { codigo: codigoDoSilva, revisao: 1 }, editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    const l = ligarAoAbrir(mudada.biblioteca, antigo, AGORA);
    expect(l.biblioteca.obras).toHaveLength(2); // não criou outra obra
    expect(l.referencias[0].biblioteca).toEqual({ codigo: codigoDoSilva, revisao: 1 });
    expect(l.mudaram.map((m) => m.obra)).toEqual(["silva2019"]);
  });

  it("uma obra que a biblioteca não tem entra como obra nova", () => {
    const l = ligarAoAbrir(BIBLIOTECA_VAZIA, { criadoEm: A, referencias: [silva] }, AGORA, sorteios());
    expect(l.biblioteca.obras).toHaveLength(1);
    expect(l.referencias[0].biblioteca?.codigo).toBe(l.biblioteca.obras[0].codigo);
    // Abrir de novo antes de salvar liga do mesmo jeito (pela origem).
    const outra = ligarAoAbrir(l.biblioteca, { criadoEm: A, referencias: [silva] }, AGORA);
    expect(outra.biblioteca.obras).toHaveLength(1);
    expect(outra.referencias[0].biblioteca).toEqual(l.referencias[0].biblioteca);
  });
});

describe("a primeira abertura: as obras dos trabalhos que já existem", () => {
  it("entram uma vez, as idênticas viram uma só e os trabalhos não mudam", () => {
    const tA = { criadoEm: A, referencias: [silva, costa] };
    const tB = { criadoEm: B, referencias: [{ ...silva, id: "outro-codigo" }, { ...costa, titulo: "Escuta no CAPS (2)" }] };
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [tA, tB], AGORA, sorteios());
    expect(b.trabalhosLidos).toBe(true);
    expect(b.obras).toHaveLength(3);
    const doSilva = b.obras.find((o) => o.obra.titulo === silva.titulo)!;
    expect(doSilva.origens).toEqual([
      { trabalho: A, obra: "silva2019", dados: impressaoDosDados(silva), revisao: 1 },
      { trabalho: B, obra: "outro-codigo", dados: impressaoDosDados(silva), revisao: 1 },
    ]);
    expect(tA.referencias[0].biblioteca).toBeUndefined();
    // Ler de novo não repete nada.
    expect(trazerOsTrabalhos(b, [tA, tB], AGORA).obras).toHaveLength(3);
  });

  it("um .apud copiado (a mesma data e os mesmos códigos, obras um pouco diferentes) não junta as obras", () => {
    const original = { criadoEm: A, referencias: [silva] };
    const copia = { criadoEm: A, referencias: [{ ...silva, editora: "Vozes" }] };
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [original, copia], AGORA, sorteios());
    expect(b.obras).toHaveLength(2);
    const l1 = ligarAoAbrir(b, original, AGORA);
    const l2 = ligarAoAbrir(l1.biblioteca, copia, AGORA);
    expect(l2.biblioteca).toBe(l1.biblioteca);
    expect(l1.referencias[0].biblioteca?.codigo).not.toBe(l2.referencias[0].biblioteca?.codigo);
    expect([...l1.mudaram, ...l2.mudaram]).toEqual([]);
    expect(impressaoDosDados(silva)).toBe(impressaoDosDados({ ...silva, id: "outro" }));
    expect(impressaoDosDados(silva)).not.toBe(impressaoDosDados(copia.referencias[0]));
  });

  it("nos dois artigos de teste (ABNT e APA), as obras iguais viram uma só e as parecidas ficam duas", () => {
    const ler = (arquivo: string) => {
      const d = JSON.parse(readFileSync(new URL(`../../testes/artigos/${arquivo}`, import.meta.url), "utf8"));
      return { criadoEm: d.criadoEm as string, referencias: d.documento.referencias as Referencia[] };
    };
    const abnt = ler("univali-abnt/aqui-na-rua-nao-abnt.apud");
    const apa = ler("revista-apa/aqui-na-rua-nao-apa.apud");
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [abnt, apa], AGORA, sorteios());
    const iguais = abnt.referencias.filter((r) => apa.referencias.some((s) => mesmosDados(r, s))).length;
    expect(b.obras).toHaveLength(abnt.referencias.length + apa.referencias.length - iguais);
    // Os dois abrem ligados, sem pergunta e sem obra nova.
    for (const t of [abnt, apa]) {
      const l = ligarAoAbrir(b, t, AGORA);
      expect(l.mudaram).toEqual([]);
      expect(l.biblioteca.obras).toHaveLength(b.obras.length);
      expect(l.referencias.every((r) => r.biblioteca)).toBe(true);
    }
  });
});

describe("a gaveta, o @ e \"usada em\"", () => {
  it("as obras da biblioteca que o trabalho não tem, com a busca, e a cópia que entra no trabalho", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: A, referencias: [silva, costa] }], AGORA, sorteios());
    const noB = { criadoEm: B, referencias: [{ ...silva, id: "r1" }] };
    expect(obrasForaDoTrabalho(b, noB).map((o) => o.obra.titulo)).toEqual(["Escuta no CAPS"]);
    expect(buscarNaBiblioteca(b, noB, "caps costa").map((o) => o.obra.titulo)).toEqual(["Escuta no CAPS"]);
    expect(buscarNaBiblioteca(b, noB, "silva")).toEqual([]);

    const daCosta = obrasForaDoTrabalho(b, noB)[0];
    const trazida = trazerParaOTrabalho(daCosta, noB.referencias, () => "rnovo");
    expect(trazida.nova).toBe(true);
    expect(trazida.obra).toMatchObject({ id: daCosta.codigo, titulo: "Escuta no CAPS", biblioteca: { codigo: daCosta.codigo, revisao: 1 } });
    // Trazer de novo devolve a que o trabalho já tem; um código ocupado ganha outro.
    expect(trazerParaOTrabalho(daCosta, [trazida.obra], () => "rnovo")).toEqual({ obra: trazida.obra, nova: false });
    expect(trazerParaOTrabalho(daCosta, [{ ...silva, id: daCosta.codigo }], () => "rnovo").obra.id).toBe("rnovo");
  });

  it("\"usada em\" lê os próprios trabalhos: pela ligação, pela origem e pelos dados idênticos", () => {
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [{ criadoEm: A, referencias: [silva, costa] }], AGORA, sorteios());
    const codigoDoSilva = b.obras.find((o) => o.obra.titulo === silva.titulo)!.codigo;
    const usos = usadaEm(b, [
      { nome: "Relato de estágio", criadoEm: A, referencias: [silva, costa] },
      { nome: "Artigo", criadoEm: B, referencias: [{ ...silva, id: "r1", biblioteca: { codigo: codigoDoSilva, revisao: 1 } }] },
      { nome: "Estudo de caso", criadoEm: "2026-11-30T00:00:00.000Z", referencias: [{ ...silva, id: "r9" }] },
    ]);
    expect(usos.get(codigoDoSilva)).toEqual(["Artigo", "Estudo de caso", "Relato de estágio"]);
    expect(usos.get(b.obras.find((o) => o.obra.titulo === costa.titulo)!.codigo)).toEqual(["Relato de estágio"]);
  });
});

describe("manter a versão deste trabalho não volta atrás (R0c-3, B-D2)", () => {
  it("A tira o ISBN; B mantém a versão dele: ao abrir de novo, a de B não volta para a biblioteca nem é perguntada; se a biblioteca mudar outra vez, B pergunta", () => {
    const comIsbn = { ...silva, isbn: "9788508000000" };
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, comIsbn, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
    const doA = g.obra;
    const doB = { ...g.obra, id: "r1" };
    // A tira o ISBN.
    const semIsbn = gravarNaBiblioteca(g.biblioteca, { ...doA, isbn: undefined }, { trabalho: A, doTrabalho: [], agora: AGORA });
    // B abre: pergunta; a pessoa mantém a versão de B.
    const abreB = ligarAoAbrir(semIsbn.biblioteca, { criadoEm: B, referencias: [doB] }, AGORA);
    expect(abreB.mudaram).toHaveLength(1);
    const { biblioteca: depois, referencias: decidido } = decidirAsMudancas(abreB.biblioteca, B, abreB.referencias, new Set());
    expect(decidido[0].isbn).toBe("9788508000000");
    // B grava a obra sem mudar nada (o formulário, salvo como estava): nada muda na biblioteca.
    expect(gravarNaBiblioteca(depois, decidido[0], { trabalho: B, doTrabalho: [], agora: AGORA }).biblioteca).toBe(depois);
    // B fecha e abre de novo: nada é empurrado nem perguntado.
    const deNovoB = ligarAoAbrir(depois, { criadoEm: B, referencias: decidido }, AGORA);
    expect(deNovoB.mudaram).toEqual([]);
    expect(deNovoB.biblioteca.obras[0].obra.isbn).toBeUndefined();
    expect(deNovoB.biblioteca.obras[0].revisao).toBe(2);
    expect(deNovoB.referencias[0].isbn).toBe("9788508000000");
    // A abre de novo: nada mudou para ele.
    const deNovoA = ligarAoAbrir(deNovoB.biblioteca, { criadoEm: A, referencias: [semIsbn.obra] }, AGORA);
    expect(deNovoA.mudaram).toEqual([]);
    expect(deNovoA.biblioteca.obras[0].revisao).toBe(2);
    // B muda de verdade a obra: aí a mudança vai para a biblioteca, como sempre (mudar num trabalho muda a biblioteca).
    expect(gravarNaBiblioteca(deNovoB.biblioteca, { ...decidido[0], paginas: "10" }, { trabalho: B, doTrabalho: [], agora: AGORA }).biblioteca.obras[0]).toMatchObject({ revisao: 3, obra: { isbn: "9788508000000" } });
    // A muda a obra outra vez: aí B pergunta.
    const outraVez = gravarNaBiblioteca(deNovoA.biblioteca, { ...semIsbn.obra, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const terceira = ligarAoAbrir(outraVez.biblioteca, { criadoEm: B, referencias: deNovoB.referencias }, AGORA);
    expect(terceira.mudaram).toHaveLength(1);
    expect(terceira.biblioteca.obras[0].obra).toMatchObject({ editora: "Vozes" });
  });
});
