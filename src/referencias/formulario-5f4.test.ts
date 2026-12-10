// A 5f-4a: o formulário com os 24 tipos, os casos, os papéis, as outras datas, a obra original, o texto da
// referência genérica, os dados de descrição e a chave legível. São funções puras, testadas sem tela.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PASTA_PROVA } from "../../scripts/prova-lib";
import { conferirReferencia } from "../arquivos/formato";
import { SUBTIPOS, TIPOS_DE_REFERENCIA, type Referencia, type TipoDeReferencia } from "../documento/modelo";
import {
  camposDoTipo,
  capituloDoLivro,
  casosDoTipo,
  comOCaso,
  formularioParaReferencia,
  formularioVazio,
  GRUPOS_DE_TIPOS,
  papeisDoTipo,
  pessoaVazia,
  referenciaParaFormulario,
  TIPOS_EM_BOTOES,
  TIPOS_NO_FORMULARIO,
  trocarDeTipo,
  type Formulario,
} from "./formulario";

const prova = (arquivo: string) => JSON.parse(readFileSync(join(PASTA_PROVA, arquivo), "utf8")) as Referencia[];
const OBRAS_DE_PROVA = [...prova("referencias.json"), ...prova("tipos-da-5f-1b.json"), ...prova("tipos-da-5f-1b-2.json")];
const porId = (id: string) => OBRAS_DE_PROVA.find((o) => o.id === id)!;

const aceitar = (f: Formulario, mais: { base?: Referencia; outras?: Referencia[] } = {}) => {
  const r = formularioParaReferencia(f, { existentes: [], ...mais });
  if (!r.ok) throw new Error(JSON.stringify(r.erros));
  return r.referencia;
};
const erros = (f: Formulario, mais: { base?: Referencia; outras?: Referencia[] } = {}) => {
  const r = formularioParaReferencia(f, { existentes: [], ...mais });
  if (r.ok) throw new Error("devia recusar");
  return Object.fromEntries(r.erros.map((e) => [e.campo, e.mensagem]));
};
const livro = (mudar: (f: Formulario) => void = () => {}) => {
  const f = formularioVazio("livro");
  f.texto.titulo = "Psicologia clínica";
  f.autores = [{ tipo: "pessoa", sobrenome: "Freud", prenomes: "Sigmund" }];
  f.data = { ano: "2011", mes: "", dia: "" };
  mudar(f);
  return f;
};

describe("a escolha do tipo", () => {
  it("os grupos do menu têm os 24 tipos, cada um uma vez", () => {
    const todos = GRUPOS_DE_TIPOS.flatMap((g) => g.tipos);
    expect([...todos].sort()).toEqual([...TIPOS_DE_REFERENCIA].sort());
    expect(new Set(todos).size).toBe(24);
    expect(TIPOS_NO_FORMULARIO).toHaveLength(24);
  });

  it("os botões do alto são tipos que existem", () => {
    for (const t of TIPOS_EM_BOTOES) expect(TIPOS_NO_FORMULARIO).toContain(t);
  });
});

describe("ida e volta pelo formulário: as obras de prova não mudam", () => {
  it(`as ${OBRAS_DE_PROVA.length} obras passam pelo formulário e voltam iguais`, () => {
    expect(OBRAS_DE_PROVA.length).toBe(48);
    for (const obra of OBRAS_DE_PROVA) {
      const volta = aceitar(referenciaParaFormulario(obra), { base: obra });
      expect(volta, obra.id).toEqual(obra);
    }
  });

  it("as obras de prova dos tipos novos, sem a base, mantêm o que o formulário mostra", () => {
    for (const obra of OBRAS_DE_PROVA) {
      const sem = aceitar(referenciaParaFormulario(obra));
      // O código é novo; o resto, igual. Desde a R0c-2, o DOI é um campo e o que veio de fora (semForma) fica no
      // formulário; só a marca da biblioteca a tela não cuida: só a base a segura (por isso o teste de cima usa a base).
      // O primeiro caso do tipo (o "filme", o "dicionário") é o que vale sem o campo: sem a base, ele não é escrito.
      const { biblioteca, ...resto } = obra as Referencia & { biblioteca?: unknown };
      void biblioteca;
      if (resto.subtipo && resto.subtipo === casosDoTipo(resto.tipo)?.[0]) delete resto.subtipo;
      expect({ ...sem, id: obra.id }, obra.id).toEqual(resto);
    }
  });

  it("uma obra com tudo o que a 5f-1a deu (tradutor, obra original, ISBN, idioma, resumo, coleção, chave) volta igual", () => {
    const obra: Referencia = {
      id: "freud2011",
      tipo: "livro",
      autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }],
      titulo: "O mal-estar na civilização",
      data: { ano: 2011 },
      cidade: "São Paulo",
      editora: "Companhia das Letras",
      papeis: { tradutor: [{ sobrenome: "Souza", prenomes: "Paulo César de" }], ilustrador: [{ sobrenome: "Lyra", prenomes: "Paulo" }] },
      original: { titulo: "Das Unbehagen in der Kultur", data: { ano: 1930 }, editora: "Internationaler Psychoanalytischer Verlag", cidade: "Viena" },
      isbn: "978-85-359-1484-9",
      idioma: "pt-BR",
      resumo: "Um ensaio sobre a cultura.",
      volume: "2",
      numeroDeVolumes: "3",
      numeroDePaginas: "88",
      serie: "Primeiros Passos",
      numeroNaSerie: "39",
      chave: "freud2011",
      semForma: { PMID: "123" },
    };
    expect(conferirReferencia(obra)).toEqual(obra);
    expect(aceitar(referenciaParaFormulario(obra), { base: obra })).toEqual(obra);
    const f = referenciaParaFormulario(obra);
    expect(f.papeis.tradutor).toEqual([{ tipo: "pessoa", sobrenome: "Souza", prenomes: "Paulo César de" }]);
    expect(f.texto["original.titulo"]).toBe("Das Unbehagen in der Kultur");
    expect(f.dataOriginal.ano).toBe("1930");
    expect(f.texto.isbn).toBe("978-85-359-1484-9");
    expect(f.texto.chave).toBe("freud2011");
  });
});

describe("o caso do tipo (filme ou vídeo, música ou podcast…)", () => {
  it("cada tipo com casos tem os da lista SUBTIPOS, e o formulário novo começa pelo primeiro", () => {
    for (const [tipo, casos] of Object.entries(SUBTIPOS)) {
      expect(casosDoTipo(tipo as TipoDeReferencia)).toEqual(casos);
      expect(formularioVazio(tipo as TipoDeReferencia).subtipo).toBe(casos![0]);
    }
    expect(formularioVazio("livro").subtipo).toBe("");
  });

  it("o primeiro caso não vai para o arquivo, e o outro vai (uma obra sem o campo continua sem ele)", () => {
    const f = formularioVazio("filme-e-video");
    f.texto.titulo = "Central do Brasil";
    expect(aceitar(f).subtipo).toBeUndefined();
    expect(aceitar({ ...f, subtipo: "vídeo" }).subtipo).toBe("vídeo");
    // Uma obra que já trazia o primeiro caso continua trazendo.
    const base = aceitar({ ...f, subtipo: "vídeo" });
    const comPrimeiro: Referencia = { ...base, subtipo: "filme" };
    expect(aceitar(referenciaParaFormulario(comPrimeiro), { base: comPrimeiro }).subtipo).toBe("filme");
  });

  it("o canal é do vídeo: trocar o vídeo pelo filme tira o canal", () => {
    const f = formularioVazio("filme-e-video");
    f.texto.titulo = "Como escrever";
    f.texto.canal = "Canal do Fulano";
    f.subtipo = "vídeo";
    const video = aceitar(f);
    expect(video.canal).toBe("Canal do Fulano");
    const filme = aceitar(comOCaso(f, "filme"), { base: video });
    expect(filme.canal).toBeUndefined();
    expect(camposDoTipo("filme-e-video", "filme").map((c) => c.chave)).not.toContain("canal");
    expect(camposDoTipo("filme-e-video", "vídeo").map((c) => c.chave)).toContain("canal");
    // Sem o caso, a lista traz os campos de todos os casos.
    expect(camposDoTipo("filme-e-video").map((c) => c.chave)).toContain("canal");
  });

  it("a carta e o e-mail têm o arquivo; a entrevista, a revista", () => {
    const chaves = (caso: string) => camposDoTipo("entrevista-e-correspondencia", caso).map((c) => c.chave);
    expect(chaves("entrevista")).toContain("publicacao.titulo");
    expect(chaves("entrevista")).not.toContain("arquivo");
    expect(chaves("carta")).toContain("arquivo");
    expect(chaves("carta")).not.toContain("publicacao.titulo");
    expect(chaves("e-mail")).toContain("localNoArquivo");
  });

  it("o verbete guarda o caso (dicionário ou enciclopédia)", () => {
    const f = formularioVazio("verbete");
    f.texto.titulo = "Política";
    f.texto["publicacao.titulo"] = "Enciclopédia Einaudi";
    const r = aceitar({ ...f, subtipo: "enciclopédia" });
    expect(r.subtipo).toBe("enciclopédia");
    expect(referenciaParaFormulario(r).subtipo).toBe("enciclopédia");
  });
});

describe("trocar o tipo com o formulário preenchido (o erro de antes: o caso e os papéis do tipo antigo ficavam)", () => {
  it("do podcast para o livro: sem o caso, sem os papéis, e a obra passa na conferência do .apud", () => {
    const podcast = porId("podcast2021");
    expect(podcast.subtipo).toBe("podcast");
    expect(Object.keys(podcast.papeis ?? {})).toContain("apresentador");
    const f = referenciaParaFormulario(podcast);

    // Sem tratar a troca (o que o formulário fazia antes), o caso "podcast" ia para um livro, e o .apud recusava.
    const semTratar = { ...f, tipo: "livro" as const };
    const r = formularioParaReferencia(semTratar, { existentes: [], base: podcast });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.referencia.subtipo).toBeUndefined();

    const livro = aceitar(trocarDeTipo(f, "livro"), { base: podcast });
    expect(livro.tipo).toBe("livro");
    expect(livro.subtipo).toBeUndefined();
    expect(livro.papeis).toBeUndefined();
    expect(conferirReferencia(livro)).toEqual(livro);
  });

  it("os papéis que valem no tipo novo ficam: o tradutor do livro vai para o capítulo; o do capítulo não vai para a patente", () => {
    const f = livro((f) => {
      f.papeis = { tradutor: [{ tipo: "pessoa", sobrenome: "Souza", prenomes: "Paulo" }] };
    });
    expect(trocarDeTipo(f, "capitulo").papeis.tradutor).toHaveLength(1);
    expect(trocarDeTipo(f, "patente").papeis).toEqual({});
  });

  it("de um caso para outro, o papel do caso de antes sai (o apresentador do podcast não vai para a música)", () => {
    const f = formularioVazio("documento-sonoro");
    f.subtipo = "podcast";
    f.papeis = { apresentador: [{ tipo: "pessoa", sobrenome: "Lima", prenomes: "Ana" }] };
    expect(comOCaso(f, "música").papeis).toEqual({});
  });

  it("a obra original e o texto da genérica não passam para um tipo que não os usa", () => {
    const f = livro((f) => {
      f.texto["original.titulo"] = "Das Unbehagen";
      f.dataOriginal = { ano: "1930", mes: "", dia: "" };
    });
    const patente = trocarDeTipo(f, "patente");
    expect(patente.texto["original.titulo"]).toBe("");
    expect(patente.dataOriginal.ano).toBe("");
    const generica = formularioVazio("generica");
    generica.textoPronto = "*Livro*";
    expect(trocarDeTipo(generica, "livro").textoPronto).toBe("");
  });

  it("o texto escrito nos campos fica quando a pessoa volta ao tipo", () => {
    const f = livro();
    f.texto.editora = "Companhia das Letras";
    const ida = trocarDeTipo(f, "artigo");
    expect(trocarDeTipo(ida, "livro").texto.editora).toBe("Companhia das Letras");
  });
});

describe("as pessoas da obra (papéis)", () => {
  it("cada tipo oferece os seus papéis; o tradutor vale nos tipos que aceitam tradução", () => {
    expect(papeisDoTipo("livro", "").map((p) => p.papel)).toEqual(["tradutor", "ilustrador"]);
    expect(papeisDoTipo("patente", "").map((p) => p.papel)).toEqual(["depositante", "titular", "procurador"]);
    expect(papeisDoTipo("filme-e-video", "filme").map((p) => p.papel)).toEqual(["diretor", "produtor", "interprete", "roteirista"]);
    expect(papeisDoTipo("documento-sonoro", "podcast").map((p) => p.papel)).toEqual(["interprete", "apresentador"]);
    expect(papeisDoTipo("documento-sonoro", "música").map((p) => p.papel)).toEqual(["interprete", "compositor"]);
    expect(papeisDoTipo("entrevista-e-correspondencia", "carta").map((p) => p.papel)).toEqual(["destinatario"]);
    expect(papeisDoTipo("entrevista-e-correspondencia", "entrevista").map((p) => p.papel)).toEqual(["entrevistador"]);
    expect(papeisDoTipo("site", "")).toEqual([]);
  });

  it("o tradutor e o ilustrador vão e voltam, sem linha em branco", () => {
    const f = livro((f) => {
      f.papeis = {
        tradutor: [{ tipo: "pessoa", sobrenome: "Souza", prenomes: "Paulo César de" }, pessoaVazia()],
        ilustrador: [pessoaVazia()],
      };
    });
    const r = aceitar(f);
    expect(r.papeis).toEqual({ tradutor: [{ sobrenome: "Souza", prenomes: "Paulo César de" }] });
  });

  it("o depositante da patente pode ser uma instituição", () => {
    const f = formularioVazio("patente");
    f.texto.titulo = "Processo de obtenção de álcool";
    f.papeis = { depositante: [{ tipo: "instituicao", nome: "Universidade Estadual de Campinas" }] };
    expect(aceitar(f).papeis).toEqual({ depositante: [{ instituicao: "Universidade Estadual de Campinas" }] });
  });

  it("um papel sem sobrenome dá o erro no campo do papel", () => {
    const f = livro((f) => {
      f.papeis = { tradutor: [{ tipo: "pessoa", sobrenome: "", prenomes: "Paulo" }] };
    });
    expect(erros(f)["papeis.tradutor.0.sobrenome"]).toBe("Falta o sobrenome.");
  });

  it("o papel de outro tipo, vindo de fora, continua na obra que já o trazia (a pessoa o vê e pode apagar)", () => {
    const base: Referencia = { ...(porId("bertazzoli2008") as Referencia), papeis: { depositante: [{ instituicao: "Unicamp" }], tradutor: [{ sobrenome: "Souza" }] } };
    const f = referenciaParaFormulario(base);
    expect(aceitar(f, { base }).papeis).toEqual(base.papeis);
    // Apagado na tela, sai.
    const sem = { ...f, papeis: { depositante: f.papeis.depositante } };
    expect(aceitar(sem, { base }).papeis).toEqual({ depositante: [{ instituicao: "Unicamp" }] });
    // Numa obra nova, o papel que não é do tipo fica de fora.
    expect(aceitar(f).papeis).toEqual({ depositante: [{ instituicao: "Unicamp" }] });
  });
});

describe("as datas do julgamento e do depósito", () => {
  it("a jurisprudência tem a data do julgamento, e a patente, a do depósito", () => {
    const j = formularioVazio("jurisprudencia");
    j.texto.titulo = "Recurso Extraordinário 313060/SP";
    j.dataDoJulgamento = { ano: "2005", mes: "11", dia: "29" };
    expect(aceitar(j).dataDoJulgamento).toEqual({ ano: 2005, mes: 11, dia: 29 });
    const p = formularioVazio("patente");
    p.texto.titulo = "Processo de obtenção";
    p.dataDoDeposito = { ano: "2006", mes: "1", dia: "27" };
    expect(aceitar(p).dataDoDeposito).toEqual({ ano: 2006, mes: 1, dia: 27 });
  });

  it("uma data errada dá o erro no campo dela", () => {
    const j = formularioVazio("jurisprudencia");
    j.texto.titulo = "Súmula 333";
    j.dataDoJulgamento = { ano: "2005", mes: "13", dia: "" };
    expect(erros(j)["dataDoJulgamento.mes"]).toBe("O mês vai de 1 a 12.");
  });

  it("num tipo que não usa a data, ela não vai (nem atrapalha)", () => {
    const f = livro((f) => {
      f.dataDoJulgamento = { ano: "xx", mes: "", dia: "" };
    });
    expect(aceitar(f).dataDoJulgamento).toBeUndefined();
  });
});

describe("a obra original", () => {
  it("o título, a data, a editora e a cidade vão e voltam nos tipos que aceitam tradução", () => {
    const f = livro((f) => {
      f.texto["original.titulo"] = "Das Unbehagen in der Kultur";
      f.texto["original.cidade"] = "Viena";
      f.dataOriginal = { ano: "1930", mes: "", dia: "" };
    });
    const r = aceitar(f);
    expect(r.original).toEqual({ titulo: "Das Unbehagen in der Kultur", cidade: "Viena", data: { ano: 1930 } });
    expect(referenciaParaFormulario(r).dataOriginal.ano).toBe("1930");
  });

  it("só a data já vale como obra original; sem nada, não há o campo", () => {
    expect(aceitar(livro()).original).toBeUndefined();
    expect(aceitar(livro((f) => (f.dataOriginal = { ano: "1930", mes: "", dia: "" }))).original).toEqual({ data: { ano: 1930 } });
  });

  it("o ano da obra original errado dá o erro no campo dele", () => {
    expect(erros(livro((f) => (f.dataOriginal = { ano: "19x0", mes: "", dia: "" })))["dataOriginal.ano"]).toBe("O ano tem só números, como 2019.");
  });

  it("num tipo que não aceita tradução, a obra original não vai", () => {
    const f = formularioVazio("patente");
    f.texto.titulo = "Processo";
    f.texto["original.titulo"] = "x";
    expect(aceitar(f).original).toBeUndefined();
  });
});

describe("o texto da referência genérica", () => {
  it("o itálico e o negrito entre asteriscos viram trechos, e voltam como a pessoa escreveu", () => {
    const f = formularioVazio("generica");
    f.texto.titulo = "Carta do arquivo";
    f.textoPronto = "SILVA, João. *Carta ao editor*. **Jornal**, 2020.";
    const r = aceitar(f);
    expect(r.textoPronto).toEqual([{ texto: "SILVA, João. " }, { texto: "Carta ao editor", italico: true }, { texto: ". " }, { texto: "Jornal", negrito: true }, { texto: ", 2020." }]);
    expect(referenciaParaFormulario(r).textoPronto).toBe("SILVA, João. *Carta ao editor*. **Jornal**, 2020.");
  });

  it("o texto que a pessoa não mexeu volta como estava (marcas que a tela não escreve não se perdem)", () => {
    const base: Referencia = { ...porId("lima2021"), textoPronto: [{ texto: "LIMA. ", sublinhado: true }, { texto: "Obra", italico: true }] };
    const volta = aceitar(referenciaParaFormulario(base), { base });
    expect(volta.textoPronto).toEqual(base.textoPronto);
  });

  it("sem texto, a referência fica sem o campo (a lista monta pelos dados); em outro tipo, o texto não vai", () => {
    const f = formularioVazio("generica");
    f.texto.titulo = "Sem texto";
    expect(aceitar(f).textoPronto).toBeUndefined();
    const l = livro((l) => (l.textoPronto = "*x*"));
    expect(aceitar(l).textoPronto).toBeUndefined();
  });
});

describe("o autor do livro no capítulo", () => {
  const capitulo = (mudar: (f: Formulario) => void) => {
    const f = formularioVazio("capitulo");
    f.texto.titulo = "Prefácio";
    f.texto["publicacao.titulo"] = "Raízes do Brasil";
    f.autores = [{ tipo: "pessoa", sobrenome: "Candido", prenomes: "Antonio" }];
    mudar(f);
    return f;
  };

  it("um livro de autores vai em publicacao.autores, sem os organizadores", () => {
    const f = capitulo((f) => {
      f.livroDeAutores = true;
      f.autoresDoLivro = [{ tipo: "pessoa", sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }];
      f.organizadores = [{ tipo: "pessoa", sobrenome: "Melo", prenomes: "Rui" }];
    });
    const r = aceitar(f);
    expect(r.publicacao).toEqual({ titulo: "Raízes do Brasil", autores: [{ sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }] });
    const volta = referenciaParaFormulario(r);
    expect(volta.livroDeAutores).toBe(true);
    expect(volta.autoresDoLivro).toHaveLength(1);
  });

  it("um livro organizado vai nos organizadores, sem os autores do livro", () => {
    const f = capitulo((f) => {
      f.autoresDoLivro = [{ tipo: "pessoa", sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }];
      f.organizadores = [{ tipo: "pessoa", sobrenome: "Melo", prenomes: "Rui" }];
    });
    expect(aceitar(f).publicacao).toEqual({ titulo: "Raízes do Brasil", organizadores: [{ sobrenome: "Melo", prenomes: "Rui" }] });
  });

  it("o verbete também aceita os autores do dicionário (o batuque da prova volta igual)", () => {
    const obra = porId("batuque2012");
    expect(obra.publicacao?.autores).toBeDefined();
    expect(referenciaParaFormulario(obra).livroDeAutores).toBe(true);
    expect(aceitar(referenciaParaFormulario(obra), { base: obra })).toEqual(obra);
  });

  it("o '+ Capítulo' de um livro de autores leva os nomes (antes ficavam de fora)", () => {
    const livroDeAutores: Referencia = { id: "holanda1936", tipo: "livro", autores: [{ sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }], titulo: "Raízes do Brasil", cidade: "Rio de Janeiro", editora: "José Olympio", data: { ano: 1936 } };
    const f = capituloDoLivro(livroDeAutores);
    expect(f.livroDeAutores).toBe(true);
    expect(f.autoresDoLivro).toEqual([{ tipo: "pessoa", sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }]);
    expect(f.organizadores).toEqual([]);
    // Os autores do capítulo continuam por escrever (escolha do Francisco, 02/12/2026).
    expect(f.autores).toEqual([pessoaVazia()]);
    f.texto.titulo = "Prefácio";
    f.autores = [{ tipo: "pessoa", sobrenome: "Candido", prenomes: "Antonio" }];
    expect(aceitar(f).publicacao?.autores).toEqual([{ sobrenome: "Holanda", prenomes: "Sérgio Buarque de" }]);
  });

  it("o '+ Capítulo' de um livro organizado continua levando os nomes para os organizadores", () => {
    const organizado: Referencia = { id: "spink2011", tipo: "livro", autores: [{ sobrenome: "Spink", prenomes: "Mary Jane" }], autoresOrganizadores: true, titulo: "Psicologia social" };
    const f = capituloDoLivro(organizado);
    expect(f.organizadores).toHaveLength(1);
    expect(f.livroDeAutores).toBe(false);
    expect(f.autoresDoLivro).toEqual([]);
  });
});

describe("os dados de descrição (ISBN, idioma, resumo, volume, páginas, coleção)", () => {
  it("aparecem no '+' do tipo, e os que não são do tipo só aparecem preenchidos", () => {
    const campos = (tipo: TipoDeReferencia) => camposDoTipo(tipo).filter((c) => c.emMais);
    const oferecidos = (tipo: TipoDeReferencia) => campos(tipo).filter((c) => !c.fora).map((c) => c.chave);
    // Desde a R0c-2, o DOI é o primeiro, em todos os tipos.
    expect(oferecidos("livro")).toEqual(["doi", "isbn", "volume", "numeroDeVolumes", "numeroDePaginas", "serie", "numeroNaSerie", "idioma", "resumo", "chave"]);
    expect(oferecidos("artigo")).toEqual(["doi", "issn", "idioma", "resumo", "chave"]);
    expect(oferecidos("patente")).toEqual(["doi", "idioma", "resumo", "chave"]);
    // O relatório já tem a série e o número como campos próprios: não se repetem no "+".
    expect(campos("relatorio").map((c) => c.chave)).not.toContain("serie");
    expect(camposDoTipo("relatorio").filter((c) => c.chave === "serie")).toHaveLength(1);
    // Todo tipo guarda os 10: os que não são dele ficam de fora da tela até terem valor.
    for (const tipo of TIPOS_NO_FORMULARIO) {
      const chaves = camposDoTipo(tipo).map((c) => c.chave);
      for (const k of ["isbn", "issn", "idioma", "resumo", "volume", "numeroDeVolumes", "numeroDePaginas", "serie", "numeroNaSerie", "chave"] as const) expect(chaves, `${tipo} ${k}`).toContain(k);
    }
  });

  it("um dado que veio de fora e não é do tipo (o ISBN numa patente) aparece preenchido e se apaga", () => {
    const base: Referencia = { ...porId("bertazzoli2008"), isbn: "978-85-359-1484-9" };
    const f = referenciaParaFormulario(base);
    expect(f.texto.isbn).toBe("978-85-359-1484-9");
    expect(aceitar(f, { base }).isbn).toBe("978-85-359-1484-9");
    expect(aceitar({ ...f, texto: { ...f.texto, isbn: "" } }, { base }).isbn).toBeUndefined();
  });
});

describe("a chave legível", () => {
  const outra = (chave?: string): Referencia => ({ id: "r000001", tipo: "livro", autores: [{ sobrenome: "Freud", prenomes: "Sigmund" }], titulo: "A interpretação dos sonhos", data: { ano: 2011 }, ...(chave ? { chave } : {}) });

  it("a chave nova vai para a obra", () => {
    expect(aceitar(livro((f) => (f.texto.chave = "freud-mal-estar")), { outras: [outra("freud2011")] }).chave).toBe("freud-mal-estar");
  });

  it("a chave de outra obra dá o erro, com a sugestão de uma livre", () => {
    const e = erros(livro((f) => (f.texto.chave = "freud2011")), { outras: [outra("freud2011")] });
    expect(e.chave).toBe("Outra obra já usa a chave “freud2011”. Que tal “freud2011a”?");
  });

  it("repetir a chave sem diferença de maiúsculas também é repetir", () => {
    expect(erros(livro((f) => (f.texto.chave = "Freud2011")), { outras: [outra("freud2011")] }).chave).toContain("Outra obra já usa");
  });

  it("a chave que o Apud calcularia para uma obra de antes (sem chave) também é da obra", () => {
    // A obra de antes não tem chave, mas ao levar ela ganha freud2011: a tela não deixa outra tomá-la.
    expect(erros(livro((f) => (f.texto.chave = "freud2011")), { outras: [outra()] }).chave).toContain("Outra obra já usa");
  });

  it("a sugestão pula as letras que já existem", () => {
    const e = erros(livro((f) => (f.texto.chave = "freud2011")), { outras: [outra("freud2011"), { ...outra("freud2011a"), id: "r000002" }] });
    expect(e.chave).toContain("“freud2011b”");
  });

  it("a obra que está sendo editada mantém a sua chave (não repete a de si mesma)", () => {
    const base: Referencia = { ...outra("freud2011"), id: "r000009" };
    const f = referenciaParaFormulario(base);
    expect(aceitar(f, { base, outras: [base, outra("silva2019")] }).chave).toBe("freud2011");
  });

  it("a chave só tem letras sem acento, números, hífen e sublinhado", () => {
    expect(erros(livro((f) => (f.texto.chave = "freud 2011")))["chave"]).toBe("A chave tem só letras sem acento, números, hífen e sublinhado.");
    expect(erros(livro((f) => (f.texto.chave = "freudç")))["chave"]).toContain("só letras sem acento");
  });

  it("sem a lista das outras obras, a chave não é conferida (e em branco, o Apud escolhe depois)", () => {
    expect(aceitar(livro((f) => (f.texto.chave = "qualquer"))).chave).toBe("qualquer");
    expect(aceitar(livro()).chave).toBeUndefined();
  });
});
