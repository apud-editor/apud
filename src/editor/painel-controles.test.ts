// O painel completo (etapa 3e): o que cada linha desenha e escreve, sem tela.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { controleDoValor, painelDoElemento, ABAS, type LinhaDoPainel } from "../modelos/painel";
import {
  completarValor,
  familiaDaLista,
  valoresComuns,
  VALORES_COMUNS,
  destaqueDepoisDe,
  destaqueLigado,
  escreveEmTodos,
  escreverSoEsteNoAlvo,
  linhaSoParaLer,
  linhasNaTela,
  escritaDaLinha,
  partesDoDestaqueNaLinha,
  podeVoltarAoDoModelo,
  cartoesDoPainel,
  valorDoModeloNaLinha,
  voltarSoEsteNoAlvo,
} from "./painel-controles";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");

const todas = (elemento: string, modelo = abnt) => ABAS.flatMap((a) => painelDoElemento(modelo, modelo, elemento).secoes[0].abas[a]);
const linha = (elemento: string, propriedade: string, modelo = abnt): LinhaDoPainel => {
  const l = todas(elemento, modelo).find((x) => x.propriedade === propriedade);
  if (!l) throw new Error(`${elemento} não tem ${propriedade}`);
  return l;
};

describe("o controle de cada linha", () => {
  it("sim/não é uma chave; poucas opções curtas são botões; muitas ou longas, uma lista", () => {
    const livre = { tipo: "livre" } as never;
    expect(controleDoValor({ tipo: "simnao", sim: true } as never, undefined, livre)).toBe("chave");
    expect(controleDoValor({ tipo: "opcao", texto: "a" } as never, ["a", "b", "c"], livre)).toBe("botões");
    expect(controleDoValor({ tipo: "opcao", texto: "a" } as never, ["a", "b", "c", "d", "e"], livre)).toBe("opções");
    expect(controleDoValor({ tipo: "opcao", texto: "a" } as never, ["curto", "uma opção bem comprida"], livre)).toBe("opções");
  });

  it("todas as linhas de todos os elementos do painel têm um controle", () => {
    for (const el of ["paragrafo", "listas", "ilustracoes.figura", "ilustracoes.tabela", "nota", "titulos.nivel1"]) {
      for (const l of todas(el)) expect(l.controle, `${el}: ${l.propriedade}`).toBeTruthy();
    }
  });
});

describe("valores digitados", () => {
  const medida = { controle: "medida", propriedade: "largura", tipo: "uma medida em cm" } as unknown as LinhaDoPainel;
  const quantidade = { controle: "quantidade", propriedade: "níveis", tipo: "um número de linhas" } as unknown as LinhaDoPainel;

  it("o número ganha a unidade da linha", () => {
    expect(completarValor(medida, "1,25")).toBe("1,25 cm");
    expect(completarValor(medida, "2 cm")).toBe("2 cm");
    expect(completarValor(quantidade, "1")).toBe("1 linha");
    expect(completarValor(quantidade, "2")).toBe("2 linhas");
  });

  it("o recuo e o espaço (4b-5) completam o número sem enrolar com o resto do tipo", () => {
    const recuo = { controle: "medida", propriedade: "recuo da primeira linha", tipo: "uma medida em cm, “nenhum” ou “como no texto”" } as unknown as LinhaDoPainel;
    const espaco = {
      controle: "quantidade",
      propriedade: "espaço antes",
      tipo: "um número de linhas, como “1 linha” ou “meia linha”, pontos, como “6 pt”, ou “nenhuma”",
    } as unknown as LinhaDoPainel;
    expect(completarValor(recuo, "1,5")).toBe("1,5 cm");
    expect(completarValor(recuo, "nenhum")).toBe("nenhum");
    expect(completarValor(espaco, "1,5")).toBe("1,5 linha");
    expect(completarValor(espaco, "3")).toBe("3 linhas");
    expect(completarValor(espaco, "6 pt")).toBe("6 pt");
    // Com 6 pt valendo, o controle do espaço é uma medida: a lista e a regra continuam as mesmas.
    const emPontos = { ...espaco, controle: "medida" } as unknown as LinhaDoPainel;
    expect(familiaDaLista(emPontos)).toBe("espaço");
    expect(completarValor(emPontos, "2")).toBe("2 linhas");
    expect(valoresComuns(emPontos)).toContain("meia linha");
  });
});

describe("as listas com valores comuns e o Personalizar… (4b-5)", () => {
  it("cada linha de medida e de espaço do painel tem a sua lista; as outras ficam como estavam", () => {
    const abnt = carregarModelo("abnt.txt");
    const porLinha = (el: string) => painelDoElemento(abnt, abnt, el).secoes.flatMap((s) => Object.values(s.abas).flat());
    const familias = (el: string) => Object.fromEntries(porLinha(el).filter((l) => familiaDaLista(l)).map((l) => [l.propriedade, familiaDaLista(l)]));
    expect(familias("paragrafo")).toEqual({ "recuo da primeira linha": "recuo", "espaço antes": "espaço", "espaço depois": "espaço", tamanho: "tamanho" });
    expect(familias("citacaoLonga")).toMatchObject({ "recuo à esquerda": "recuo", "recuo dos parágrafos seguintes": "recuo", "espaço antes": "espaço", "espaço depois": "espaço" });
    // Entrelinha tem os seus três botões; não é medida.
    expect(porLinha("paragrafo").find((l) => l.propriedade === "entrelinha")?.controle).toBe("espaçamento");
  });

  it("17d-1: a quantidade vira lista de 1 a 5 com a palavra do tipo, e “sem limite” só onde o tipo aceita", () => {
    const comExemplo = { controle: "quantidade" as const, propriedade: "níveis", tipo: "um número de níveis, como “3 níveis”, ou “sem limite”" };
    expect(valoresComuns(comExemplo)).toContain("sem limite");
  });

  it("R19b: os níveis do sumário, com a linha que vem do modelo, são uma lista de 1 a 5 níveis", () => {
    const abnt = carregarModelo("abnt.txt");
    const linha = painelDoElemento(abnt, abnt, "abertura.sumario").secoes.flatMap((s) => Object.values(s.abas).flat()).find((l) => l.propriedade === "níveis")!;
    expect(valoresComuns(linha)).toEqual(["1 nível", "2 níveis", "3 níveis", "4 níveis", "5 níveis"]);
  });

  it("a lista de recuo traz “como no texto” só onde o tipo aceita", () => {
    const recuoComTexto = { controle: "medida" as const, propriedade: "recuo dos parágrafos seguintes", tipo: "uma medida em cm, “nenhum” ou “como no texto”" };
    const recuoSimples = { controle: "medida" as const, propriedade: "recuo à esquerda", tipo: "uma medida em cm" };
    expect(valoresComuns(recuoComTexto)).toContain("como no texto");
    expect(valoresComuns(recuoSimples)).not.toContain("como no texto");
    expect(valoresComuns({ controle: "medida", propriedade: "tamanho", tipo: "uma medida em pt" })).toContain("10,5 pt");
    expect(valoresComuns({ controle: "texto", propriedade: "fonte", tipo: "um nome" })).toBeNull();
  });

  it("3n-2c: a lista do recuo a mais da sub-lista traz “sob o texto da alínea”, e a do recuo à esquerda, não", () => {
    const abnt = carregarModelo("abnt.txt");
    const linhas = painelDoElemento(abnt, abnt, "listas").secoes.flatMap((s) => Object.values(s.abas).flat());
    const da = (p: string) => valoresComuns(linhas.find((l) => l.propriedade === p)!);
    expect(da("recuo a mais da sub-lista")).toEqual([...VALORES_COMUNS.recuo, "sob o texto da alínea"]);
    expect(da("recuo à esquerda")).toEqual(VALORES_COMUNS.recuo);
  });

  it("3n-2c: com “sob o texto da alínea” no modelo, a linha continua com a lista da medida, e não fica sem controle", async () => {
    const { modeloDaPessoaCom, normaDoModeloDaPessoa } = await import("../../scripts/prova-lib");
    const { modelo } = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da faculdade", [["listas", "recuo a mais da sub-lista", "sob o texto da alínea"]]));
    const sub = painelDoElemento(modelo, modelo, "listas").secoes.flatMap((s) => Object.values(s.abas).flat()).find((l) => l.propriedade === "recuo a mais da sub-lista")!;
    expect([sub.controle, sub.valor]).toEqual(["medida", "sob o texto da alínea"]);
    expect(valoresComuns(sub)).toContain(sub.valor);
    // O mesmo vale para qualquer palavra de um tipo "uma medida … ou palavra" (o "como no texto" do recuo dos parágrafos seguintes).
    expect(controleDoValor({ tipo: "opcao", valor: "como no texto" } as never, undefined, { tipo: "livre" } as never, "uma medida em cm, “nenhum” ou “como no texto”")).toBe("medida");
  });
});

describe("a fonte e o tamanho na APA (R22b)", () => {
  it("são duas linhas, como na ABNT: cada uma com o valor dela, e a escrita só dela", () => {
    for (const m of [abnt, apa]) {
      const naTela = linhasNaTela(todas("texto", m)).filter((l) => ["fonte", "tamanho"].includes(l.linha.propriedade));
      expect(naTela.map((l) => [l.rotulo, l.linha.valor])).toEqual([["Fonte", "Times New Roman"], ["Tamanho", "12 pt"]]);
      expect(escritaDaLinha(naTela[0].linha, "Arial")).toEqual([["fonte", "Arial"]]);
      expect(escritaDaLinha(naTela[1].linha, "14 pt")).toEqual([["tamanho", "14 pt"]]);
    }
  });
});

describe("só este e todos os iguais", () => {
  it("em “só este”, a linha sem exceção possível fica só para ler; a do trabalho todo, não", () => {
    const l = { aceitaSoEste: false, doTrabalho: false } as unknown as LinhaDoPainel;
    expect(linhaSoParaLer(l, "este")).toBe(true);
    expect(linhaSoParaLer(l, "todos")).toBe(false);
    expect(linhaSoParaLer({ ...l, doTrabalho: true } as unknown as LinhaDoPainel, "este")).toBe(false);
    expect(escreveEmTodos({ doTrabalho: true } as unknown as LinhaDoPainel, "este")).toBe(true);
    expect(escreveEmTodos({ doTrabalho: false } as unknown as LinhaDoPainel, "este")).toBe(false);
  });

  it("“voltar ao do modelo” só aparece quando há o que tirar", () => {
    expect(podeVoltarAoDoModelo({ temExcecao: true, origem: "o modelo" } as unknown as LinhaDoPainel, "este")).toBe(true);
    expect(podeVoltarAoDoModelo({ temExcecao: false, origem: "este trabalho" } as unknown as LinhaDoPainel, "este")).toBe(false);
    expect(podeVoltarAoDoModelo({ temExcecao: false, origem: "este trabalho" } as unknown as LinhaDoPainel, "todos")).toBe(true);
    expect(podeVoltarAoDoModelo({ temExcecao: false, origem: "o modelo" } as unknown as LinhaDoPainel, "todos")).toBe(false);
  });

  it("o valor do modelo (sem as escolhas) vem da linha", () => {
    const l = linha("paragrafo", "alinhamento");
    expect(valorDoModeloNaLinha(abnt, l)).toBe(l.valor);
  });

  it("escrever só neste alvo grava uma exceção por propriedade e dá para tirar", () => {
    const r = escreverSoEsteNoAlvo(abnt, { elemento: "paragrafo" }, [["alinhamento", "centralizado"]]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.excecoes).toEqual({ alinhamento: "centralizado" });
    expect(voltarSoEsteNoAlvo({ excecoes: r.excecoes }, "alinhamento")).toBeUndefined();
  });

  it("o que a norma não aceita volta como erro, sem gravar", () => {
    const r = escreverSoEsteNoAlvo(abnt, { elemento: "paragrafo" }, [["alinhamento", "voando"]]);
    expect(r.ok).toBe(false);
  });

  it("nota e lista também aceitam o só este, pelo mesmo caminho", () => {
    const nota = escreverSoEsteNoAlvo(abnt, { elemento: "nota" }, [["tamanho", "10 pt"]]);
    expect(nota.ok).toBe(true);
    const lista = escreverSoEsteNoAlvo(abnt, { elemento: "listas" }, [["recuo à esquerda", "2 cm"]]);
    expect(lista.ok).toBe(true);
  });
});

describe("destaque", () => {
  it("liga e desliga uma parte de cada vez", () => {
    expect(destaqueLigado("negrito e itálico", "negrito")).toBe(true);
    expect(destaqueLigado("negrito", "itálico")).toBe(false);
    expect(destaqueLigado(destaqueDepoisDe("nenhum", "negrito"), "negrito")).toBe(true);
    expect(destaqueLigado(destaqueDepoisDe("negrito", "negrito"), "negrito")).toBe(false);
  });

  it("nos títulos, as maiúsculas são outra propriedade; no resto, são uma parte do destaque", () => {
    expect(partesDoDestaqueNaLinha({ todosEm: "titulos.nivel1" } as unknown as LinhaDoPainel)).not.toContain("maiúsculas");
    expect(partesDoDestaqueNaLinha({ todosEm: "paragrafo" } as unknown as LinhaDoPainel)).toContain("maiúsculas");
  });
});

describe("os cartões do painel (R8h: a mesma conta da página do bloco e da coluna do Editor de modelo)", () => {
  it("cada cartão traz só linhas, e o primeiro de cada seção diz onde ela começa", () => {
    const painel = painelDoElemento(abnt, abnt, "ilustracoes.figura");
    const cartoes = cartoesDoPainel(painel);
    expect(cartoes.length).toBeGreaterThan(1);
    for (const c of cartoes) expect(c.linhas.length).toBeGreaterThan(0);
    expect(cartoes[0].titulo).toBe("Aparência");
    expect(cartoes.filter((c) => c.primeiroDaSecao).map((c) => c.secao.elemento)).toEqual(painel.secoes.filter((s) => cartoes.some((c) => c.secao === s)).map((s) => s.elemento));
  });

  it("sem título (uma parte das regras de citação): um cartão por seção, sem nome", () => {
    const painel = painelDoElemento(abnt, abnt, "ilustracoes.figura");
    for (const c of cartoesDoPainel(painel, true)) expect(c.titulo).toBeUndefined();
  });
});
