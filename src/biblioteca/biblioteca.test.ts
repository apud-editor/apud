import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import {
  apagarDaBiblioteca,
  BIBLIOTECA_VAZIA,
  buscarNaBiblioteca,
  camposDiferentes,
  codigoNaBiblioteca,
  dadosDaObra,
  destinoDoCodigo,
  gravarNaBiblioteca,
  impressaoDosDados,
  juntarNaBiblioteca,
  ligarAoAbrir,
  mudarNaBiblioteca,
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
    // A ligação guarda a impressão dos dados em comum (R3g-2).
    expect(obra).toEqual({ ...comAChave, biblioteca: { codigo: o.codigo, revisao: 1, dados: impressaoDosDados(comAChave) } });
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
    expect(mudada.obra.biblioteca).toEqual({ codigo: o.codigo, revisao: 2, dados: impressaoDosDados({ ...um.obra, editora: "Vozes" }) });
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
    expect(obra.biblioteca).toEqual({ codigo: "bdeoutrolugar", revisao: 4, dados: impressaoDosDados(silva) });
  });

  it("na obra travada, ou com o trabalho travado, a mudança fica no trabalho (R3g-2); a obra nova entra na biblioteca mesmo assim", () => {
    const { b, doA } = comSilva();
    const travada = { ...doA, editora: "Vozes", biblioteca: { ...doA.biblioteca!, travada: true as const } };
    expect(gravarNaBiblioteca(b, travada, { trabalho: A, doTrabalho: [], agora: AGORA })).toEqual({ biblioteca: b, obra: travada });
    const mudada = { ...doA, editora: "Vozes" };
    expect(gravarNaBiblioteca(b, mudada, { trabalho: A, doTrabalho: [], agora: AGORA, travado: true })).toEqual({ biblioteca: b, obra: mudada });
    // A trava segura as correções, e não o cadastro: a obra nova de um trabalho travado entra na biblioteca, ligada.
    const nova = gravarNaBiblioteca(b, costa, { trabalho: A, doTrabalho: [doA], agora: AGORA, travado: true, sorteio: () => 0.5 });
    expect(nova.biblioteca.obras).toHaveLength(2);
    expect(nova.obra.biblioteca?.codigo).toBe(nova.biblioteca.obras[1].codigo);
  });

  it("a obra apagada da biblioteca fica só neste trabalho; a juntada a outra sobe para a que ficou (R3g-2)", () => {
    const { b, doA } = comSilva();
    const apagada = apagarDaBiblioteca(b, doA.biblioteca!.codigo);
    const g = gravarNaBiblioteca(apagada, { ...doA, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    expect(g.biblioteca).toBe(apagada);
    expect(g.obra.biblioteca).toEqual({ ...doA.biblioteca, soNesteTrabalho: true });
    // Só neste trabalho: a mudança seguinte também fica aqui, e a biblioteca não ganha a obra de volta.
    expect(gravarNaBiblioteca(apagada, { ...g.obra, cidade: "Rio" }, { trabalho: A, doTrabalho: [], agora: AGORA }).biblioteca).toBe(apagada);

    const comCosta = gravarNaBiblioteca(b, costa, { trabalho: B, doTrabalho: [], agora: AGORA, sorteio: () => 0.5 });
    const juntadas = juntarNaBiblioteca(comCosta.biblioteca, doA.biblioteca!.codigo, comCosta.obra.biblioteca!.codigo, AGORA);
    const subiu = gravarNaBiblioteca(juntadas, { ...doA, titulo: "Escuta no CAPS", tipo: "artigo" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    expect(subiu.obra.biblioteca?.codigo).toBe(comCosta.obra.biblioteca!.codigo);
    expect(obraDaBiblioteca(subiu.biblioteca, comCosta.obra.biblioteca!.codigo)?.revisao).toBe(2);
  });
});

/** A biblioteca com a obra do Silva, gravada pelo trabalho A, e a cópia de A. */
function comSilva(): { b: Biblioteca; doA: Referencia } {
  const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
  return { b: g.biblioteca, doA: g.obra };
}

describe("abrir um trabalho: a biblioteca manda (R3g-2)", () => {
  it("o trabalho sem mudanças na biblioteca abre como está (o mesmo objeto)", () => {
    const { b, doA } = comSilva();
    const lista = [doA];
    const l = ligarAoAbrir(b, { criadoEm: A, referencias: lista }, AGORA);
    expect(l.referencias).toBe(lista);
    expect(l.biblioteca).toBe(b);
    expect([l.atualizadas, l.travadas]).toEqual([[], []]);
  });

  it("a obra que mudou na biblioteca (por outro trabalho) chega sozinha, sem pergunta, com o código do trabalho", () => {
    const { b, doA } = comSilva();
    const noB = ligarAoAbrir(b, { criadoEm: B, referencias: [{ ...silva, id: "r1" }] }, AGORA);
    const mudadaPeloB = gravarNaBiblioteca(noB.biblioteca, { ...noB.referencias[0], editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    const aoAbrirA = ligarAoAbrir(mudadaPeloB.biblioteca, { criadoEm: A, referencias: [doA] }, AGORA);
    expect(aoAbrirA.atualizadas).toEqual(["silva2019"]);
    expect(aoAbrirA.referencias[0]).toEqual({ ...mudadaPeloB.biblioteca.obras[0].obra, id: "silva2019", biblioteca: { codigo: doA.biblioteca!.codigo, revisao: 2, dados: impressaoDosDados(mudadaPeloB.obra) } });
    expect(aoAbrirA.biblioteca).toBe(mudadaPeloB.biblioteca);
    expect(oQueMudouNaBiblioteca(aoAbrirA.biblioteca, aoAbrirA.referencias)).toEqual([]);
    // Abrir de novo não muda mais nada.
    const deNovo = ligarAoAbrir(aoAbrirA.biblioteca, { criadoEm: A, referencias: aoAbrirA.referencias }, AGORA);
    expect(deNovo.referencias).toBe(aoAbrirA.referencias);
  });

  it("a correção feita na Biblioteca do Painel chega ao trabalho que a usa", () => {
    const { b, doA } = comSilva();
    const corrigida = mudarNaBiblioteca(b, doA.biblioteca!.codigo, { ...b.obras[0].obra, editora: "Vozes" }, AGORA);
    const l = ligarAoAbrir(corrigida, { criadoEm: A, referencias: [doA] }, AGORA);
    expect(l.referencias[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { revisao: 2 } });
  });

  it("uma revisão nova com os mesmos dados só acompanha", () => {
    const { b, doA } = comSilva();
    const mudou = gravarNaBiblioteca(b, { ...doA, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const voltou = gravarNaBiblioteca(mudou.biblioteca, { ...mudou.obra, editora: "Ática" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const l = ligarAoAbrir(voltou.biblioteca, { criadoEm: B, referencias: [{ ...doA, id: "x" }] }, AGORA);
    expect(l.atualizadas).toEqual([]);
    expect(l.referencias[0].biblioteca?.revisao).toBe(3);
  });

  it("a cópia mudada sem a biblioteca (ou noutro computador) passa para a biblioteca ao abrir", () => {
    const { b, doA } = comSilva();
    const l = ligarAoAbrir(b, { criadoEm: A, referencias: [{ ...doA, editora: "Vozes" }] }, AGORA);
    expect([l.atualizadas, l.travadas]).toEqual([[], []]);
    expect(l.biblioteca.obras[0]).toMatchObject({ revisao: 2, obra: { editora: "Vozes" } });
    expect(l.referencias[0].biblioteca).toEqual({ codigo: doA.biblioteca!.codigo, revisao: 2, dados: impressaoDosDados({ ...doA, editora: "Vozes" }) });
  });

  it("os dois lados mudaram (a cópia noutro computador, a obra aqui): a obra chega travada, com a cópia, e nada se perde", () => {
    const { b, doA } = comSilva();
    // Aqui, a obra é corrigida na biblioteca; lá, a cópia do trabalho mudou de outro jeito (outra biblioteca, mesma ligação).
    const corrigida = mudarNaBiblioteca(b, doA.biblioteca!.codigo, { ...b.obras[0].obra, editora: "Vozes" }, AGORA);
    const deLa = { ...doA, cidade: "Rio de Janeiro", biblioteca: { ...doA.biblioteca!, revisao: 2 } };
    const l = ligarAoAbrir(corrigida, { criadoEm: A, referencias: [deLa] }, AGORA);
    expect(l.travadas).toEqual(["silva2019"]);
    expect(l.referencias[0]).toEqual({ ...deLa, biblioteca: { ...deLa.biblioteca, travada: true } });
    expect(l.biblioteca).toBe(corrigida); // a biblioteca também fica como está
    // O que "Destravar…" (etapa 6) vai mostrar: o antes e o depois.
    expect(oQueMudouNaBiblioteca(l.biblioteca, l.referencias)).toEqual([{ obra: "silva2019", naBiblioteca: corrigida.obras[0], campos: ["cidade", "editora"] }]);
    // Abrir de novo: continua travada, e a correção seguinte da biblioteca também não chega.
    const outra = mudarNaBiblioteca(corrigida, doA.biblioteca!.codigo, { ...corrigida.obras[0].obra, paginas: "200" }, AGORA);
    expect(ligarAoAbrir(outra, { criadoEm: A, referencias: l.referencias }, AGORA).referencias).toBe(l.referencias);
  });

  it("a obra travada, ou o trabalho travado, fica com a cópia; a que sai da trava recebe a correção", () => {
    const { b, doA } = comSilva();
    const corrigida = mudarNaBiblioteca(b, doA.biblioteca!.codigo, { ...b.obras[0].obra, editora: "Vozes" }, AGORA);
    const travada = { ...doA, biblioteca: { ...doA.biblioteca!, travada: true as const } };
    expect(ligarAoAbrir(corrigida, { criadoEm: A, referencias: [travada] }, AGORA).referencias[0]).toBe(travada);
    const noTravado = ligarAoAbrir(corrigida, { criadoEm: A, referencias: [doA], travado: true }, AGORA);
    expect(noTravado.referencias[0]).toBe(doA);
    // A cópia travada mudou no trabalho: a mudança também não sobe.
    const mudadaTravada = { ...travada, cidade: "Rio" };
    expect(ligarAoAbrir(b, { criadoEm: A, referencias: [mudadaTravada] }, AGORA).biblioteca).toBe(b);
    // Sem a trava, a correção chega.
    expect(ligarAoAbrir(corrigida, { criadoEm: A, referencias: [doA] }, AGORA).referencias[0].editora).toBe("Vozes");
  });

  it("um trabalho de antes da biblioteca se liga pela origem, mesmo que a obra tenha mudado entretanto, e recebe a correção", () => {
    const antigo = { criadoEm: A, referencias: [silva, costa] };
    const lida = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [antigo], AGORA, sorteios());
    const codigoDoSilva = lida.obras.find((o) => o.obra.titulo === silva.titulo)!.codigo;
    // Outro trabalho, já ligado, muda a obra do Silva.
    const mudada = gravarNaBiblioteca(lida, { ...silva, id: "r1", biblioteca: { codigo: codigoDoSilva, revisao: 1 }, editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA });
    const l = ligarAoAbrir(mudada.biblioteca, antigo, AGORA);
    expect(l.biblioteca.obras).toHaveLength(2); // não criou outra obra
    expect(l.atualizadas).toEqual(["silva2019"]);
    expect(l.referencias[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { codigo: codigoDoSilva, revisao: 2 } });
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
    expect([...l1.atualizadas, ...l2.atualizadas, ...l1.travadas, ...l2.travadas]).toEqual([]);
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
      expect([l.atualizadas, l.travadas]).toEqual([[], []]);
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

describe("a conversão de \"manter a versão deste trabalho\" (R0c-3, B-D2) em trava (R3g-2)", () => {
  /**
   * A biblioteca e a cópia de B como o Apud de antes da R3g-2 as deixava quando a pessoa respondia "manter a deste
   * trabalho": A tirou o ISBN; B manteve o dele. A ligação de B, sem a impressão, sobe para a revisão de agora, e a
   * biblioteca guarda, entre as origens, a impressão da cópia de B e a revisão (decidirAsMudancas, que saiu).
   */
  function comAMantida() {
    const comIsbn = { ...silva, isbn: "9788508000000" };
    const g = gravarNaBiblioteca(BIBLIOTECA_VAZIA, comIsbn, { trabalho: A, doTrabalho: [], agora: AGORA, sorteio: sorteios() });
    const semIsbn = gravarNaBiblioteca(g.biblioteca, { ...g.obra, isbn: undefined }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const o = semIsbn.biblioteca.obras[0];
    const doB: Referencia = { ...comIsbn, id: "r1", chave: "silva2019", biblioteca: { codigo: o.codigo, revisao: o.revisao } };
    const b: Biblioteca = { ...semIsbn.biblioteca, obras: [{ ...o, origens: [...(o.origens ?? []), { trabalho: B, obra: "r1", dados: impressaoDosDados(doB), revisao: o.revisao }] }] };
    return { b, doB, doA: semIsbn.obra };
  }

  it("a obra mantida vira travada ao abrir, com a cópia do trabalho; a de outro trabalho (A) recebe a correção como sempre", () => {
    const { b, doB, doA } = comAMantida();
    const abreB = ligarAoAbrir(b, { criadoEm: B, referencias: [doB] }, AGORA);
    expect(abreB.travadas).toEqual(["r1"]);
    expect(abreB.referencias[0]).toEqual({ ...doB, biblioteca: { ...doB.biblioteca, travada: true } });
    expect(abreB.biblioteca).toBe(b); // a cópia de B não volta para a biblioteca
    // Travada, a mudança de B fica em B; abrir de novo não muda nada.
    expect(gravarNaBiblioteca(b, { ...abreB.referencias[0], paginas: "10" }, { trabalho: B, doTrabalho: [], agora: AGORA }).biblioteca).toBe(b);
    expect(ligarAoAbrir(b, { criadoEm: B, referencias: abreB.referencias }, AGORA).referencias).toBe(abreB.referencias);
    // A biblioteca muda outra vez: B continua com a cópia dele.
    const outraVez = gravarNaBiblioteca(b, { ...doA, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    expect(ligarAoAbrir(outraVez.biblioteca, { criadoEm: B, referencias: abreB.referencias }, AGORA).referencias[0].isbn).toBe("9788508000000");
  });

  it("a biblioteca mudou de novo depois da resposta (o Apud de antes perguntaria outra vez): a resposta não vale mais, e a correção chega", () => {
    const { b, doB, doA } = comAMantida();
    const outraVez = gravarNaBiblioteca(b, { ...doA, editora: "Vozes" }, { trabalho: A, doTrabalho: [], agora: AGORA });
    const abreB = ligarAoAbrir(outraVez.biblioteca, { criadoEm: B, referencias: [doB] }, AGORA);
    expect(abreB.atualizadas).toEqual(["r1"]);
    expect(abreB.referencias[0]).toMatchObject({ editora: "Vozes", isbn: undefined });
  });
});

describe("apagar e juntar: a biblioteca lembra (R3g-2)", () => {
  it("apagar lembra o código; o trabalho que ainda usa a obra fica com a cópia, só nele, e ela não volta para a biblioteca", () => {
    const { b, doA } = comSilva();
    const codigo = doA.biblioteca!.codigo;
    const apagada = apagarDaBiblioteca(b, codigo);
    expect(apagada.obras).toEqual([]);
    expect(apagada.apagadas).toEqual([codigo]);
    expect(destinoDoCodigo(apagada, codigo)).toEqual({ tipo: "apagada" });
    const l = ligarAoAbrir(apagada, { criadoEm: A, referencias: [doA] }, AGORA);
    expect(l.referencias[0]).toEqual({ ...doA, biblioteca: { ...doA.biblioteca, soNesteTrabalho: true } });
    expect(l.biblioteca).toBe(apagada);
    // Abrir de novo, ou ler os trabalhos (refazer a biblioteca), não a devolve.
    expect(ligarAoAbrir(apagada, { criadoEm: A, referencias: l.referencias }, AGORA).referencias).toBe(l.referencias);
    expect(trazerOsTrabalhos(apagada, [{ criadoEm: A, referencias: [doA] }], AGORA).obras).toEqual([]);
    // Ela não é de nenhuma obra da biblioteca: "usada em" não a conta, e a idêntica da biblioteca é outra obra.
    expect(codigoNaBiblioteca(apagada, A, l.referencias[0])).toBeUndefined();
    // Apagar o que não existe não muda nada.
    expect(apagarDaBiblioteca(apagada, codigo)).toBe(apagada);
  });

  it("apagar lembra também as origens (R8b, linha 64): o trabalho que ainda não tem a ligação gravada fica com a cópia, só nele", () => {
    // Dois trabalhos de antes da biblioteca, com a mesma obra: ela entrou uma vez, com as duas origens.
    const tA = { criadoEm: A, referencias: [silva] };
    const tB = { criadoEm: B, referencias: [{ ...silva, id: "outro-codigo" }] };
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [tA, tB], AGORA, sorteios());
    const codigo = b.obras[0].codigo;
    const apagada = apagarDaBiblioteca(b, codigo);
    expect(apagada.obras).toEqual([]);
    expect(apagada.origensApagadas).toEqual({ [codigo]: b.obras[0].origens });
    // Abrir o trabalho: a obra não volta para a biblioteca como obra nova; o trabalho fica com a cópia, só nele.
    for (const t of [tA, tB]) {
      const l = ligarAoAbrir(apagada, t, AGORA, sorteios());
      expect(l.biblioteca.obras).toEqual([]);
      expect(l.referencias[0]).toEqual({ ...t.referencias[0], biblioteca: { codigo, revisao: 1, soNesteTrabalho: true } });
    }
    // Ler os trabalhos de novo (refazer a biblioteca) também não a devolve, e "usada em" não a conta.
    expect(trazerOsTrabalhos(apagada, [tA, tB], AGORA, sorteios()).obras).toEqual([]);
    expect(codigoNaBiblioteca({ ...apagada, obras: [{ ...b.obras[0], codigo: "boutra", origens: undefined, obra: { ...b.obras[0].obra, id: "boutra" } }] }, A, silva)).toBeUndefined();
    // A obra com outros dados (mudou no trabalho antes de abrir) não é a que foi apagada: entra como sempre.
    const mudada = ligarAoAbrir(apagada, { criadoEm: A, referencias: [{ ...silva, editora: "Vozes" }] }, AGORA, sorteios());
    expect(mudada.biblioteca.obras).toHaveLength(1);
    // Uma obra sem origens (cadastrada na Biblioteca) não deixa nada a mais.
    const sem = { obras: [{ ...b.obras[0], origens: undefined }] };
    expect(apagarDaBiblioteca(sem, codigo).origensApagadas).toBeUndefined();
  });

  it("juntar: a que sai deixa a biblioteca, as origens passam para a que fica, e as juntadas nunca ficam em cadeia", () => {
    const tA = { criadoEm: A, referencias: [silva, costa] };
    const b = trazerOsTrabalhos(BIBLIOTECA_VAZIA, [tA, { criadoEm: B, referencias: [{ ...silva, id: "r1", editora: "Vozes" }] }], AGORA, sorteios());
    const [s1, c, s2] = b.obras;
    const j = juntarNaBiblioteca(b, s2.codigo, s1.codigo, AGORA);
    expect(j.obras.map((o) => o.codigo)).toEqual([s1.codigo, c.codigo]);
    expect(j.juntadas).toEqual({ [s2.codigo]: s1.codigo });
    expect(j.obras[0].origens?.map((o) => o.trabalho)).toEqual([A, B]);
    expect(j.obras[0].revisao).toBe(1);
    // Com os campos escolhidos, a que fica muda e sobe a revisão.
    const comDados = juntarNaBiblioteca(b, s2.codigo, s1.codigo, AGORA, { ...s1.obra, editora: "Vozes" });
    expect(comDados.obras[0]).toMatchObject({ revisao: 2, obra: { editora: "Vozes", id: s1.codigo } });
    // A que ficou, juntada de novo: as de antes passam a apontar para a nova.
    const outra = juntarNaBiblioteca(j, s1.codigo, c.codigo, AGORA);
    expect(outra.juntadas).toEqual({ [s2.codigo]: c.codigo, [s1.codigo]: c.codigo });
    expect(destinoDoCodigo(outra, s2.codigo)).toEqual({ tipo: "obra", obra: outra.obras[0] });
    // Sem as duas obras, ou a mesma nas duas pontas: nada muda.
    expect(juntarNaBiblioteca(j, s2.codigo, s1.codigo, AGORA)).toBe(j);
    expect(juntarNaBiblioteca(j, s1.codigo, s1.codigo, AGORA)).toBe(j);
    // Uma volta (um arquivo mexido à mão) não trava a conta.
    expect(destinoDoCodigo({ obras: [], juntadas: { x: "y", y: "x" } }, "x")).toEqual({ tipo: "apagada" });
  });

  it("o trabalho ligado à que saiu passa a usar a que ficou; travada, fica com a cópia; se já usa a que ficou, a que saiu vai para as trocas (R6j)", () => {
    const { b, doA } = comSilva();
    const comVozes = gravarNaBiblioteca(b, { ...silva, id: "r1", editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA, sorteio: () => 0.5 });
    const fica = comVozes.obra.biblioteca!.codigo;
    const j = juntarNaBiblioteca(comVozes.biblioteca, doA.biblioteca!.codigo, fica, AGORA);
    const l = ligarAoAbrir(j, { criadoEm: A, referencias: [doA] }, AGORA);
    expect(l.atualizadas).toEqual(["silva2019"]);
    expect(l.referencias[0]).toMatchObject({ id: "silva2019", editora: "Vozes", biblioteca: { codigo: fica } });
    // "Usada em" já conta o trabalho na que ficou, antes de ele abrir.
    expect(codigoNaBiblioteca(j, A, doA)).toBe(fica);

    const travada = { ...doA, biblioteca: { ...doA.biblioteca!, travada: true as const } };
    expect(ligarAoAbrir(j, { criadoEm: A, referencias: [travada] }, AGORA).referencias[0]).toEqual({ ...travada, biblioteca: { ...travada.biblioteca, codigo: fica } });

    const asDuas = ligarAoAbrir(j, { criadoEm: A, referencias: [doA, comVozes.obra] }, AGORA);
    // As citações da que saiu passam para a que ficou (quem abre troca no texto); até lá, ela continua como veio.
    expect(asDuas.trocas).toEqual({ silva2019: "r1" });
    expect(asDuas.referencias[0]).toBe(doA);
    expect(asDuas.referencias[1]).toBe(comVozes.obra);
    // A ordem não importa: a que ficou pode vir antes.
    expect(ligarAoAbrir(j, { criadoEm: A, referencias: [comVozes.obra, doA] }, AGORA).trocas).toEqual({ silva2019: "r1" });

    // Num trabalho travado, ou com uma das duas travada, nada é trocado até destravar (caso b).
    expect(ligarAoAbrir(j, { criadoEm: A, referencias: [doA, comVozes.obra], travado: true }, AGORA).trocas).toEqual({});
    const fiTravada = { ...comVozes.obra, biblioteca: { ...comVozes.obra.biblioteca!, travada: true as const } };
    const comAQueFicaTravada = ligarAoAbrir(j, { criadoEm: A, referencias: [doA, fiTravada] }, AGORA);
    expect(comAQueFicaTravada.trocas).toEqual({});
    expect(comAQueFicaTravada.referencias[0]).toBe(doA);
    expect(ligarAoAbrir(j, { criadoEm: A, referencias: [travada, comVozes.obra] }, AGORA).trocas).toEqual({});
  });

  it("duas obras do trabalho juntadas numa terceira que ele não usa: a primeira vira a que ficou, a segunda vai para as trocas", () => {
    const { b, doA } = comSilva();
    const v = gravarNaBiblioteca(b, { ...silva, id: "r1", editora: "Vozes" }, { trabalho: B, doTrabalho: [], agora: AGORA, sorteio: () => 0.5 });
    const w = gravarNaBiblioteca(v.biblioteca, { ...silva, id: "r2", editora: "Ática" }, { trabalho: B, doTrabalho: [v.obra], agora: AGORA, sorteio: () => 0.25 });
    let j = juntarNaBiblioteca(w.biblioteca, doA.biblioteca!.codigo, w.obra.biblioteca!.codigo, AGORA);
    j = juntarNaBiblioteca(j, v.obra.biblioteca!.codigo, w.obra.biblioteca!.codigo, AGORA);
    const l = ligarAoAbrir(j, { criadoEm: A, referencias: [doA, v.obra] }, AGORA);
    expect(l.trocas).toEqual({ r1: "silva2019" });
    expect(l.referencias[0].biblioteca?.codigo).toBe(w.obra.biblioteca!.codigo);
  });

  it("a biblioteca com as juntadas e as apagadas vai e volta pelo arquivo", async () => {
    const { escreverBiblioteca, lerBiblioteca } = await import("./arquivo");
    const { b, doA } = comSilva();
    const g = gravarNaBiblioteca(b, costa, { trabalho: B, doTrabalho: [], agora: AGORA, sorteio: () => 0.5 });
    const outra = gravarNaBiblioteca(g.biblioteca, { ...costa, id: "r2", titulo: "Escuta" }, { trabalho: B, doTrabalho: [g.obra], agora: AGORA, sorteio: () => 0.25 });
    const final = apagarDaBiblioteca(juntarNaBiblioteca(outra.biblioteca, outra.obra.biblioteca!.codigo, g.obra.biblioteca!.codigo, AGORA), doA.biblioteca!.codigo);
    const lida = lerBiblioteca(escreverBiblioteca(final));
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.biblioteca).toEqual(final);
  });
});
