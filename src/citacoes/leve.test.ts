// Citar mais leve (3i): o que a janelinha, o ";" e o localizador digitado fazem
// com a citação, sem navegador. Tudo passa pela mesma conferência do arquivo, e
// o texto sai igual do motor nas duas normas.

import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { conferirCitacao } from "../arquivos/formato";
import type { Citacao, Referencia } from "../documento/modelo";
import { citacaoParaFormulario, formularioParaCitacao } from "./janela";
import { comACitacaoAMao, semACitacaoAMao } from "./a-mao-na-tela";
import {
  acrescentarObra,
  aplicarPaginas,
  aplicarTextosLivres,
  comFormaNoTexto,
  exemploDaForma,
  formaNoTexto,
  FORMAS_NO_TEXTO,
  formaNaLinha,
  formasNoTexto,
  comLocalizadorDigitado,
  descreverJanelinha,
  lerLocalizador,
  localizadorDepoisDaVirgula,
  podeAcrescentarObra,
  textoDoLocalizador,
  textosLivresDa,
  tirarObra,
  trocarLocalizador,
  trocarObra,
} from "./leve";
import { previaDaCitacao, textoDaCitacao } from "./todas";

const livro = (id: string, sobrenome: string, ano: number): Referencia => ({
  id,
  tipo: "livro",
  autores: [{ sobrenome, prenomes: "Ana" }],
  titulo: `Obra ${id}`,
  data: { ano },
  editora: "Vozes",
  cidade: "Petrópolis",
});
const refs = [livro("silva", "Silva", 2019), livro("costa", "Costa", 2020), livro("lima", "Lima", 2018)];
const abnt = carregarNorma("abnt.txt").perfil;
const apa = carregarNorma("apa.txt").perfil;
const naNorma = (c: Citacao) => ({ abnt: textoDaCitacao(previaDaCitacao([], refs, abnt, c)), apa: textoDaCitacao(previaDaCitacao([], refs, apa, c)) });

const pagina = (valor: string) => ({ tipo: "pagina" as const, valor });
const um = (referencia = "silva", localizador?: Citacao extends never ? never : { tipo: "pagina"; valor: string } | { tipo: "outro"; rotulo: string; valor: string }): Citacao => ({
  tipo: "parenteses",
  obras: [{ referencia, ...(localizador ? { localizador } : {}) }],
});
const certo = (r: { ok: boolean }) => {
  expect(r.ok).toBe(true);
  return (r as { ok: true; citacao: Citacao }).citacao;
};

describe("o localizador como texto", () => {
  it("escreve o que o campo mostra: página, tempo, tipo e número", () => {
    expect(textoDoLocalizador(undefined)).toBe("");
    expect(textoDoLocalizador(pagina("15"))).toBe("15");
    expect(textoDoLocalizador({ tipo: "outro", rotulo: "", valor: "1:56" })).toBe("1:56");
    expect(textoDoLocalizador({ tipo: "outro", rotulo: "cap.", valor: "3" })).toBe("cap. 3");
  });

  it("lê o campo: vazio tira, o resto precisa ser entendido", () => {
    expect(lerLocalizador("  ")).toEqual({ ok: true });
    expect(lerLocalizador("15")).toEqual({ ok: true, localizador: pagina("15") });
    expect(lerLocalizador("p. 4–5")).toEqual({ ok: true, localizador: pagina("4-5") });
    expect(lerLocalizador("1:56")).toEqual({ ok: true, localizador: { tipo: "outro", rotulo: "", valor: "1:56" } });
    expect(lerLocalizador("cap. 3")).toEqual({ ok: true, localizador: { tipo: "outro", rotulo: "cap.", valor: "3" } });
    const ruim = lerLocalizador("página quinze");
    expect(ruim.ok).toBe(false);
  });
});

describe("trocar a página", () => {
  it("confirmar sem mexer devolve a mesma citação, mesmo com um localizador que o campo escreve diferente", () => {
    const estranho: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva", localizador: { tipo: "outro", rotulo: "min", valor: "12" } }] };
    const r = trocarLocalizador(estranho, 0, textoDoLocalizador(estranho.obras[0].localizador));
    expect(certo(r)).toBe(estranho);
    const comPagina = um("silva", pagina("15"));
    expect(certo(trocarLocalizador(comPagina, 0, "15"))).toBe(comPagina);
  });

  it("troca a página nas duas normas, sem mexer no resto", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: pagina("15"), grifo: true }] };
    const nova = certo(trocarLocalizador(c, 0, "20"));
    expect(nova).toEqual({ tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: pagina("20"), grifo: true }] });
    expect(conferirCitacao(nova)).toEqual(nova);
    expect(naNorma(nova).abnt).toContain("p. 20");
    expect(naNorma(nova).apa).toContain("p. 20");
  });

  it("campo vazio tira a página; a citação direta sem página só avisa, não impede", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: pagina("15") }] };
    const sem = certo(trocarLocalizador(c, 0, ""));
    expect(sem).toEqual({ tipo: "parenteses", direta: true, obras: [{ referencia: "silva" }] });
    expect(previaDaCitacao([], refs, abnt, sem).avisos.length).toBeGreaterThan(0);
  });

  it("serve para o autor no texto e para o apud", () => {
    const narrativa: Citacao = { tipo: "narrativa", obra: { referencia: "silva" } };
    expect(certo(trocarLocalizador(narrativa, 0, "15"))).toEqual({ tipo: "narrativa", obra: { referencia: "silva", localizador: pagina("15") } });
    const apud: Citacao = { tipo: "apud", original: "Freud, 1915", obra: { referencia: "costa" } };
    expect(certo(trocarLocalizador(apud, 0, "7"))).toEqual({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "costa", localizador: pagina("7") } });
  });

  it("um texto que não se entende devolve a mensagem e não muda nada; a fala sem referência não tem página", () => {
    const r = trocarLocalizador(um(), 0, "página quinze");
    expect(r.ok).toBe(false);
    expect(trocarLocalizador({ tipo: "sem-referencia", texto: "Usuária A" }, 0, "15").ok).toBe(false);
  });

  it("várias obras: cada campo é de uma obra", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] };
    const r = aplicarPaginas(c, ["15", "3"]);
    expect(certo(r)).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva", localizador: pagina("15") }, { referencia: "costa", localizador: pagina("3") }] });
    expect(aplicarPaginas(c, ["", ""])).toEqual({ ok: true, citacao: c });
    const erro = aplicarPaginas(c, ["15", "x y z"]);
    expect(erro.ok).toBe(false);
    expect(!erro.ok && erro.indice).toBe(1);
  });
});

describe("trocar a obra", () => {
  it("troca a obra e guarda a página e as marcas", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva", localizador: pagina("15"), traducao: true }] };
    expect(certo(trocarObra(c, 0, "costa"))).toEqual({ tipo: "parenteses", obras: [{ referencia: "costa", localizador: pagina("15"), traducao: true }] });
    expect(naNorma(certo(trocarObra(c, 0, "costa"))).abnt).toContain("Costa");
  });

  it("não deixa a mesma obra duas vezes", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] };
    const r = trocarObra(c, 1, "silva");
    expect(r.ok).toBe(false);
    // Trocar pela própria obra é permitido (não muda nada).
    expect(certo(trocarObra(c, 1, "costa"))).toEqual(c);
  });
});

describe("acrescentar e tirar uma obra", () => {
  it("acrescenta no fim, com a página se veio escrita; vale nas duas normas", () => {
    const nova = certo(acrescentarObra(um("silva", pagina("15")), "costa", pagina("3")));
    expect(nova).toEqual({
      tipo: "parenteses",
      obras: [{ referencia: "silva", localizador: pagina("15") }, { referencia: "costa", localizador: pagina("3") }],
    });
    expect(conferirCitacao(nova)).toEqual(nova);
    expect(naNorma(nova).abnt).toContain("Silva");
    expect(naNorma(nova).abnt).toContain("Costa");
    expect(naNorma(nova).apa).toContain("Costa");
  });

  it("a citação com o autor no texto vira entre parênteses (autor no texto só vale com uma obra); a direta continua direta", () => {
    expect(certo(acrescentarObra({ tipo: "narrativa", direta: true, obra: { referencia: "silva" } }, "costa"))).toEqual({
      tipo: "parenteses",
      direta: true,
      obras: [{ referencia: "silva" }, { referencia: "costa" }],
    });
  });

  it("recusa a obra repetida; apud e fala vão pela janela completa", () => {
    expect(acrescentarObra(um("silva"), "silva").ok).toBe(false);
    expect(podeAcrescentarObra({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } })).toBe(false);
    expect(acrescentarObra({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } }, "costa").ok).toBe(false);
    expect(acrescentarObra({ tipo: "sem-referencia", texto: "Usuária A" }, "costa").ok).toBe(false);
  });

  it("tira uma obra, mas a citação fica com pelo menos uma", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] };
    expect(certo(tirarObra(c, 0))).toEqual({ tipo: "parenteses", obras: [{ referencia: "costa" }] });
    expect(tirarObra(um(), 0).ok).toBe(false);
  });
});

describe("o localizador digitado depois da citação: o que junta e o que não junta", () => {
  it("junta página, tempo, artigo e capítulo", () => {
    expect(localizadorDepoisDaVirgula(", 15")).toEqual(pagina("15"));
    expect(localizadorDepoisDaVirgula(",15")).toEqual(pagina("15"));
    expect(localizadorDepoisDaVirgula(", p. 15")).toEqual(pagina("15"));
    expect(localizadorDepoisDaVirgula(", pp. 15-16")).toEqual(pagina("15-16"));
    expect(localizadorDepoisDaVirgula(", 3:20")).toEqual({ tipo: "outro", rotulo: "", valor: "3:20" });
    expect(localizadorDepoisDaVirgula(", art. 5")).toEqual({ tipo: "outro", rotulo: "art.", valor: "5" });
    expect(localizadorDepoisDaVirgula(", cap. 2")).toEqual({ tipo: "outro", rotulo: "cap.", valor: "2" });
  });

  it("não junta o que é só pontuação e texto", () => {
    for (const escrito of [", que afirma", ", e", ", mas", "; 2019", " 15", ".", ",", ", ", ", 15 casos", ", art.", ", 3:2"]) {
      expect(localizadorDepoisDaVirgula(escrito)).toBeNull();
    }
  });

  it("põe o localizador na citação de uma obra só, sem localizador, e só nela", () => {
    expect(comLocalizadorDigitado(um(), pagina("15"))).toEqual(um("silva", pagina("15")));
    expect(comLocalizadorDigitado({ tipo: "narrativa", obra: { referencia: "silva" } }, pagina("15"))).toEqual({ tipo: "narrativa", obra: { referencia: "silva", localizador: pagina("15") } });
    // Já tem página: o que vem depois é texto.
    expect(comLocalizadorDigitado(um("silva", pagina("15")), pagina("20"))).toBeNull();
    // Várias obras: não dá para saber de qual é.
    expect(comLocalizadorDigitado({ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] }, pagina("15"))).toBeNull();
    expect(comLocalizadorDigitado({ tipo: "sem-referencia", texto: "Usuária A" }, pagina("15"))).toBeNull();
  });

  it("o rótulo vem do modelo: a APA e a ABNT escrevem 'p. 15', e a de artigo escreve do jeito delas", () => {
    const c = comLocalizadorDigitado(um(), pagina("15"))!;
    expect(naNorma(c).abnt).toBe("(Silva, 2019, p. 15)");
    expect(naNorma(c).apa).toBe("(Silva, 2019, p. 15)");
    const art = comLocalizadorDigitado(um(), { tipo: "outro", rotulo: "art.", valor: "5" })!;
    expect(naNorma(art).abnt).toContain("art. 5");
  });
});

describe("a janelinha mostra as mesmas linhas em qualquer norma", () => {
  it("uma linha por obra com a página, e as ações certas para cada forma", () => {
    expect(descreverJanelinha(um("silva", pagina("15")))).toEqual({
      linhas: [{ indice: 0, referencia: "silva", pagina: "15", antes: "", depois: "" }],
      acoes: ["outra-obra", "mais-opcoes", "escrever-a-mao", "remover"],
    });
    const varias: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa", localizador: pagina("3") }] };
    expect(descreverJanelinha(varias).linhas.map((l) => l.pagina)).toEqual(["", "3"]);
    // No apud, "+ Outra obra" não se oferece (a janela completa é o caminho).
    expect(descreverJanelinha({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } }).acoes).toEqual(["mais-opcoes", "escrever-a-mao", "remover"]);
    // Com o texto já escrito à mão, o menu oferece voltar ao automático; a fala sem referência não tem nenhum dos dois.
    expect(descreverJanelinha(comACitacaoAMao(um(), "(Silva, 2019)", "(Silva, 2019)")).acoes).toEqual(["outra-obra", "mais-opcoes", "voltar-ao-automatico", "remover"]);
    expect(descreverJanelinha({ tipo: "sem-referencia", texto: "Usuária A" }).acoes).not.toContain("escrever-a-mao");
  });

  it("o texto livre antes e depois de cada obra (5d-2): lê, grava e tira o que ficou vazio", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva", antes: "cf." }, { referencia: "costa" }] };
    expect(textosLivresDa(c)).toEqual([
      { antes: "cf.", depois: "" },
      { antes: "", depois: "" },
    ]);
    expect(descreverJanelinha(c).linhas.map((l) => [l.antes, l.depois])).toEqual([["cf.", ""], ["", ""]]);
    const novo = aplicarTextosLivres(c, [{ antes: "  cf.  ", depois: "grifos no original " }, { antes: "", depois: "" }]);
    expect(novo).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva", antes: "cf.", depois: "grifos no original" }, { referencia: "costa" }] });
    // Esvaziar a caixa tira o campo; nada mudou, a mesma citação volta.
    expect(aplicarTextosLivres(c, [{ antes: "", depois: "" }, { antes: "", depois: "" }])).toEqual({ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] });
    expect(aplicarTextosLivres(c, textosLivresDa(c))).toBe(c);
    expect(conferirCitacao(novo)).toEqual(novo);
  });

  it("escrever à mão e voltar ao automático (5d-2): a citação é a mesma, só ganha ou perde o texto", () => {
    const c = um("silva", pagina("15"));
    const aMao = comACitacaoAMao(c, "(SILVA, 2019, p. 15, *grifo nosso*)", "(Silva, 2019, p. 15)");
    expect(aMao).toEqual({ ...c, aMao: { texto: [{ texto: "(SILVA, 2019, p. 15, " }, { texto: "grifo nosso", italico: true }, { texto: ")" }], automatica: "(Silva, 2019, p. 15)" } });
    expect(naNorma(aMao).abnt).toBe("(SILVA, 2019, p. 15, grifo nosso)");
    expect(conferirCitacao(aMao)).toEqual(aMao);
    expect(semACitacaoAMao(aMao)).toEqual(c);
    // O que não tem texto à mão fica como estava; a fala sem referência não aceita texto à mão.
    expect(semACitacaoAMao(c)).toBe(c);
    const fala: Citacao = { tipo: "sem-referencia", texto: "Usuária A" };
    expect(comACitacaoAMao(fala, "x", "x")).toBe(fala);
  });

  it("abrir e confirmar sem mexer devolve a mesma citação, em todas as formas", () => {
    const formas: Citacao[] = [
      um(),
      um("silva", pagina("15")),
      { tipo: "parenteses", direta: true, obras: [{ referencia: "silva", localizador: pagina("15"), grifo: true }, { referencia: "costa", traducao: true }] },
      { tipo: "narrativa", obra: { referencia: "lima", localizador: { tipo: "outro", rotulo: "", valor: "1:56" } } },
      { tipo: "apud", direta: true, original: "Freud, 1915", obra: { referencia: "costa", localizador: pagina("7") } },
    ];
    for (const c of formas) {
      const paginas = descreverJanelinha(c).linhas.map((l) => l.pagina);
      expect(certo(aplicarPaginas(c, paginas))).toBe(c);
      // E a janela completa devolve a mesma citação (o que já valia).
      const r = formularioParaCitacao(citacaoParaFormulario(c));
      expect(r.ok && r.citacao).toEqual(c);
    }
  });
});

describe("a forma do autor (5c-2): a linha “Como entra no texto”", () => {
  const leonel: Referencia = { id: "leonel", tipo: "livro", autores: [{ sobrenome: "Pavan", prenomes: "Leonel" }], titulo: "Obra", data: { ano: 2025 } };
  const naAbnt = (c: Citacao) => textoDaCitacao(previaDaCitacao([], [...refs, leonel], abnt, c));

  it("só a citação de uma obra tem a linha: entre parênteses ou com o autor no texto", () => {
    expect(formaNoTexto(um())).toBe("parenteses");
    expect(formaNoTexto({ tipo: "narrativa", obra: { referencia: "silva" } })).toBe("sobrenome");
    expect(formaNoTexto({ tipo: "narrativa", obra: { referencia: "silva" }, autor: "só o ano" })).toBe("só o ano");
    expect(formaNoTexto({ tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] })).toBeNull();
    expect(formaNoTexto({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "silva" } })).toBeNull();
    expect(formaNoTexto({ tipo: "sem-referencia", texto: "Usuária A" })).toBeNull();
  });

  it("troca a forma e guarda a obra, a página e a citação direta; cada forma sai do motor", () => {
    const c: Citacao = { tipo: "parenteses", direta: true, obras: [{ referencia: "leonel", localizador: pagina("4") }] };
    const textos = FORMAS_NO_TEXTO.map((f) => naAbnt(comFormaNoTexto(c, f)));
    expect(textos).toEqual(["(Pavan, 2025, p. 4)", "Pavan (2025, p. 4)", "Leonel Pavan (2025, p. 4)", "Leonel Pavan (2025, p. 4)", "(2025, p. 4)"]);
    expect(comFormaNoTexto(c, "só o ano")).toEqual({ tipo: "narrativa", direta: true, obra: { referencia: "leonel", localizador: pagina("4") }, autor: "só o ano" });
    // Voltar ao sobrenome tira o campo (sem ele, o sobrenome, como até a versão 24).
    expect(comFormaNoTexto(comFormaNoTexto(c, "nome completo"), "sobrenome")).toEqual({ tipo: "narrativa", direta: true, obra: { referencia: "leonel", localizador: pagina("4") } });
    expect(comFormaNoTexto(comFormaNoTexto(c, "só o ano"), "parenteses")).toEqual(c);
    // Tudo passa pela conferência do arquivo.
    for (const f of FORMAS_NO_TEXTO) expect(conferirCitacao(comFormaNoTexto(c, f))).toEqual(comFormaNoTexto(c, f));
  });

  it("com várias obras (ou no apud), a forma não muda nada", () => {
    const duas: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }, { referencia: "costa" }] };
    expect(comFormaNoTexto(duas, "sobrenome")).toBe(duas);
  });

  it("o exemplo de cada forma: o nome da própria obra, sem a página", () => {
    const c: Citacao = { tipo: "narrativa", obra: { referencia: "leonel", localizador: pagina("4") }, autor: "nome completo" };
    expect(formasNoTexto(leonel).map((f) => naAbnt(exemploDaForma(c, f)))).toEqual(["(Pavan, 2025)", "Pavan (2025)", "Leonel Pavan (2025)", "(2025)"]);
    expect(naNorma(exemploDaForma(um("silva", pagina("9")), "sobrenome")).apa).toBe("Silva (2019)");
  });

  // 5g-2: a obra com o nome pelo qual a pessoa é conhecida tem os dois botões do nome.
  const juliana: Referencia = { id: "juliana", tipo: "livro", autores: [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }], titulo: "Escuta", data: { ano: 2025 } };
  const comJuliana = (c: Citacao) => textoDaCitacao(previaDaCitacao([], [...refs, juliana], abnt, c));

  it("com o nome conhecido, cinco formas: o nome conhecido e o do cadastro (5g-2)", () => {
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "juliana" }] };
    expect(formasNoTexto(juliana)).toEqual(FORMAS_NO_TEXTO);
    expect(formasNoTexto(juliana).map((f) => comJuliana(exemploDaForma(c, f)))).toEqual(["(Pavan, 2025)", "Pavan (2025)", "Juliana Pavan (2025)", "Juliana Martins Pavan (2025)", "(2025)"]);
    expect(comFormaNoTexto(c, "nome do cadastro")).toEqual({ tipo: "narrativa", obra: { referencia: "juliana" }, autor: "nome do cadastro" });
    expect(conferirCitacao(comFormaNoTexto(c, "nome do cadastro"))).toEqual(comFormaNoTexto(c, "nome do cadastro"));
  });

  it("sem o nome conhecido (ou igual ao do cadastro), quatro; o “nome do cadastro” acende o “nome completo”", () => {
    expect(formasNoTexto(leonel)).not.toContain("nome do cadastro");
    expect(formasNoTexto(undefined)).toHaveLength(4);
    const igual: Referencia = { ...juliana, autores: [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: " juliana  martins PAVAN " }] };
    expect(formasNoTexto(igual)).toHaveLength(4);
    expect(formaNaLinha("nome do cadastro", leonel)).toBe("nome completo");
    expect(formaNaLinha("nome do cadastro", juliana)).toBe("nome do cadastro");
    expect(formaNaLinha("sobrenome", leonel)).toBe("sobrenome");
  });

  // 5g-3: a lei, a decisão e a norma técnica pelo nome.
  const penha: Referencia = { id: "penha", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 11.340, de 7 de agosto de 2006", nomeConhecido: "Lei Maria da Penha", data: { ano: 2006 } };
  const re: Referencia = { id: "re", tipo: "jurisprudencia", autores: [{ instituicao: "Supremo Tribunal Federal", jurisdicao: "Brasil" }], titulo: "Recurso Extraordinário 313060/SP", data: { ano: 2006 } };

  it("pelo nome (5g-3): os nomes da obra antes do “só o ano”; o curto só quando difere, o popular só quando há", () => {
    expect(formasNoTexto(penha)).toEqual(["parenteses", "sobrenome", "nome completo", "nome da obra", "nome curto da obra", "nome popular da obra", "só o ano"]);
    expect(formasNoTexto(re)).toEqual(["parenteses", "sobrenome", "nome completo", "nome da obra", "só o ano"]);
    expect(formasNoTexto(leonel)).not.toContain("nome da obra");
    const c: Citacao = { tipo: "parenteses", obras: [{ referencia: "penha", localizador: { tipo: "outro", rotulo: "art.", valor: "5" } }] };
    expect(comFormaNoTexto(c, "nome popular da obra")).toEqual({ tipo: "narrativa", obra: c.obras[0], autor: "nome popular da obra" });
    expect(conferirCitacao(comFormaNoTexto(c, "nome popular da obra"))).toEqual(comFormaNoTexto(c, "nome popular da obra"));
    expect(textoDaCitacao(previaDaCitacao([], [penha], abnt, exemploDaForma(c, "nome popular da obra")))).toBe("Lei Maria da Penha (Brasil, 2006)");
  });

  it("pelo nome: a forma que a obra não tem acende o nome completo; num livro, o autor no texto", () => {
    expect(formaNaLinha("nome popular da obra", re)).toBe("nome da obra");
    expect(formaNaLinha("nome curto da obra", re)).toBe("nome da obra");
    expect(formaNaLinha("nome curto da obra", penha)).toBe("nome curto da obra");
    expect(formaNaLinha("nome da obra", leonel)).toBe("sobrenome");
  });
});
