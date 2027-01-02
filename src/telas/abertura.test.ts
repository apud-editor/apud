// A Abertura em blocos sem tela: nomes, situação, o que dá para adicionar, as
// peças das folhas e como uma peça editada muda os dados do trabalho.

import { describe, expect, it } from "vitest";
import {
  aberturaVazia,
  adicionarAAbertura,
  dadosVazios,
  IDIOMA_OUTRO,
  tirarDaAbertura,
  type Abertura,
  type DadosDoTrabalho,
  type Resumo,
  type RotulosDoResumo,
} from "../documento/modelo";
import {
  ancorasDoSolto,
  chaveDoBloco,
  comIdiomaDoResumo,
  comPaginaNova,
  faixasDaFolha,
  linhasDaLista,
  linhasDePaginaNova,
  listasDeIlustracoes,
  moverSolto,
  mudarPeca,
  nomeDoBlocoDaAbertura,
  opcoesDeAdicionar,
  ordemDasListasDoModelo,
  problemaDoOutroIdioma,
  situacaoDoBloco,
  notaDaNorma,
  temEscolhaDePaginaNova,
} from "./abertura";

import { carregarPerfil, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { pluralDaEspecie } from "../modelos/ilustracoes";

const abnt = carregarPerfil("abnt.txt").modelo;
const apa = carregarPerfil("apa.txt").modelo;
const dados = (p: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Ana Souza", "Bruno Lima"], ...p });
const abertura = (p: Partial<Abertura> = {}): Abertura => ({ ...aberturaVazia(), ...p });

describe("nome, chave e situação dos blocos", () => {
  it("o resumo leva o idioma no nome", () => {
    expect(nomeDoBlocoDaAbertura({ tipo: "resumo", idioma: "es", paragrafos: [], palavrasChave: [] })).toBe("Resumo (Espanhol)");
    expect(nomeDoBlocoDaAbertura({ tipo: "folhaDeRosto" })).toBe("Folha de rosto");
  });

  it("a chave não muda com os blocos de antes e separa resumos do mesmo idioma", () => {
    const r = (idioma: string) => ({ tipo: "resumo" as const, idioma, paragrafos: [], palavrasChave: [] });
    const blocos = [{ tipo: "capa" as const }, r("pt-BR"), r("en"), r("pt-BR")];
    expect(blocos.map((_, i) => chaveDoBloco(blocos, i))).toEqual(["capa", "resumo-pt-BR-0", "resumo-en-0", "resumo-pt-BR-1"]);
    expect(chaveDoBloco(blocos.slice(1), 1)).toBe("resumo-en-0");
  });

  it("avisa só quando o texto está vazio: todo bloco da Abertura sai no PDF, em qualquer norma (paridade)", () => {
    expect(situacaoDoBloco({ tipo: "capa" })).toBeNull();
    expect(situacaoDoBloco({ tipo: "sumario" })).toBeNull();
    expect(situacaoDoBloco({ tipo: "dedicatoria", paragrafos: [[{ texto: "  " }]] })).toBe("Vazio: só sai no PDF depois de ter texto.");
    expect(situacaoDoBloco({ tipo: "resumo", idioma: "en", paragrafos: [[{ texto: "A." }]], palavrasChave: [] })).toBeNull();
  });

  it("a nota discreta do que a norma não pede: sai no PDF do mesmo jeito", () => {
    expect(notaDaNorma({ tipo: "capa" }, apa, "APA")).toBe("A APA não pede capa: sai no PDF do mesmo jeito.");
    expect(notaDaNorma({ tipo: "sumario" }, apa, "APA")).toBe("A APA não pede sumário: sai no PDF do mesmo jeito.");
    expect(notaDaNorma({ tipo: "paginaDeTitulo" }, abnt, "ABNT")).toBe("A ABNT não pede página de título: sai no PDF do mesmo jeito.");
    expect(notaDaNorma({ tipo: "capa" }, abnt, "ABNT")).toBeNull();
    expect(notaDaNorma({ tipo: "paginaDeTitulo" }, apa, "APA")).toBeNull();
    // Um modelo de faculdade, ou da própria pessoa, é "o modelo".
    expect(notaDaNorma({ tipo: "paginaDeTitulo" }, abnt, "ABNT – Universidade X")).toBe("O modelo ABNT – Universidade X não pede página de título: sai no PDF do mesmo jeito.");
  });
});

describe("Adicionar à abertura", () => {
  it("ABNT: oferece tudo o que falta, na ordem da norma, com o Resumo como um item só; a página de título vem marcada", () => {
    const a = abertura({ blocos: [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] });
    const o = opcoesDeAdicionar(a, abnt);
    expect(o.map((x) => x.rotulo)).toEqual([
      "Folha de rosto",
      "Ficha catalográfica",
      "Página de título",
      "Errata",
      "Folha de aprovação",
      "Dedicatória",
      "Agradecimentos",
      "Epígrafe",
      "Resumo",
      "Lista de ilustrações",
      "Lista de tabelas",
      "Lista de abreviaturas e siglas",
      "Lista de símbolos",
      "Sumário",
      "Página em branco",
    ]);
    expect(o.filter((x) => x.naoPedido).map((x) => x.tipo)).toEqual(["paginaDeTitulo"]);
    expect(o.every((x) => !x.guardado)).toBe(true);
  });

  it("a página em branco não traz frase embaixo do nome (R8c, linha 30): só a ficha e a folha de aprovação têm descrição", () => {
    const o = opcoesDeAdicionar(abertura({ blocos: [] }), abnt);
    expect(o.find((x) => x.tipo === "paginaEmBranco")?.dica).toBeUndefined();
    expect(o.filter((x) => x.dica).map((x) => x.tipo)).toEqual(["fichaCatalografica", "folhaDeAprovacao"]);
  });

  it("a página em branco (3n-1b): entra logo depois da capa (ou no começo) e fica presa ao bloco de antes", () => {
    const capa = abertura({ blocos: [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] });
    let a = adicionarAAbertura(capa, "paginaEmBranco");
    expect(a.blocos.map((b) => b.tipo)).toEqual(["capa", "paginaEmBranco", "resumo"]);
    // A folha de rosto, que vem depois, entra depois da página em branco: ela fica entre a capa e a folha de rosto.
    a = adicionarAAbertura(a, "folhaDeRosto");
    expect(a.blocos.map((b) => b.tipo)).toEqual(["capa", "paginaEmBranco", "folhaDeRosto", "resumo"]);
    // 3n-4b: a página em branco pode ser posta mais de uma vez; o menu a oferece sempre.
    expect(opcoesDeAdicionar(a, abnt).some((x) => x.tipo === "paginaEmBranco")).toBe(true);
    expect(adicionarAAbertura(abertura({ blocos: [{ tipo: "folhaDeRosto" }] }), "paginaEmBranco").blocos.map((b) => b.tipo)).toEqual(["paginaEmBranco", "folhaDeRosto"]);
  });

  it("a página em branco pode ser posta mais de uma vez, cada uma com a sua chave; os outros blocos continuam um de cada (3n-4b)", () => {
    let a = abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }] });
    a = adicionarAAbertura(a, "paginaEmBranco");
    a = adicionarAAbertura(a, "paginaEmBranco");
    expect(a.blocos.map((b) => b.tipo)).toEqual(["capa", "paginaEmBranco", "paginaEmBranco", "folhaDeRosto"]);
    expect([1, 2].map((i) => chaveDoBloco(a.blocos, i))).toEqual(["paginaEmBranco", "paginaEmBranco-1"]);
    expect(new Set(a.blocos.map((_, i) => chaveDoBloco(a.blocos, i))).size).toBe(4);
    expect(adicionarAAbertura(a, "capa")).toBe(a);
    // Um bloco que vem depois, no lugar da norma, não passa na frente das páginas em branco que já estão presas à capa.
    expect(adicionarAAbertura(a, "dedicatoria").blocos.map((b) => b.tipo)).toEqual(["capa", "paginaEmBranco", "paginaEmBranco", "folhaDeRosto", "dedicatoria"]);
  });

  it("a página em branco anda de bloco em bloco: as âncoras de cima e de baixo, e mover para uma delas (3n-4b)", () => {
    const blocos = abertura({ blocos: [{ tipo: "capa" }, { tipo: "paginaEmBranco" }, { tipo: "folhaDeRosto" }, { tipo: "paginaEmBranco" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] }).blocos;
    const tipos = (bs: typeof blocos) => bs.map((b) => b.tipo);
    // Entre a capa e a folha de rosto: não há bloco antes da capa, então não sobe; desce para depois da folha de rosto.
    expect(ancorasDoSolto(blocos, 1)).toEqual({ cima: null, baixo: 2 });
    const descida = moverSolto(blocos, 1, 2);
    expect(tipos(descida)).toEqual(["capa", "folhaDeRosto", "paginaEmBranco", "paginaEmBranco", "resumo"]);
    // Depois da folha de rosto: sobe para depois da capa, desce para depois do resumo.
    expect(ancorasDoSolto(blocos, 3)).toEqual({ cima: 0, baixo: 4 });
    expect(tipos(moverSolto(blocos, 3, 0))).toEqual(["capa", "paginaEmBranco", "paginaEmBranco", "folhaDeRosto", "resumo"]);
    expect(tipos(moverSolto(blocos, 3, 4))).toEqual(["capa", "paginaEmBranco", "folhaDeRosto", "resumo", "paginaEmBranco"]);
    // O fim da fila: nada abaixo; um bloco que não é solto não anda; mover para onde já está devolve a mesma lista.
    expect(ancorasDoSolto(moverSolto(blocos, 3, 4), 4).baixo).toBeNull();
    expect(ancorasDoSolto(blocos, 0)).toEqual({ cima: null, baixo: null });
    expect(moverSolto(blocos, 0, 2)).toBe(blocos);
    expect(moverSolto(blocos, 3, 2)).toBe(blocos);
    expect(moverSolto(blocos, 3, 1)).toBe(blocos);
  });

  it("APA: oferece a mesma lista da ABNT (paridade); o que a APA não pede vem marcado, e o guardado volta com o texto", () => {
    let a = abertura({ blocos: [{ tipo: "dedicatoria", paragrafos: [[{ texto: "À família." }]] }] });
    a = tirarDaAbertura(a, 0);
    const o = opcoesDeAdicionar(a, apa);
    expect(o.map((x) => x.tipo)).toEqual(opcoesDeAdicionar(a, abnt).map((x) => x.tipo));
    expect(o.find((x) => x.tipo === "paginaDeTitulo")).toEqual({ tipo: "paginaDeTitulo", rotulo: "Página de título", guardado: false, naoPedido: false });
    expect(o.find((x) => x.tipo === "dedicatoria")).toEqual({ tipo: "dedicatoria", rotulo: "Dedicatória", guardado: true, naoPedido: true });
    expect(o.find((x) => x.tipo === "capa")).toEqual({ tipo: "capa", rotulo: "Capa", guardado: false, naoPedido: true });
    expect(o.some((x) => x.tipo === "sumario")).toBe(true);
  });

  it("o Resumo é um item só, que abre a escolha do idioma: os seis conhecidos, o que já está na abertura marcado, e “Outro idioma…” no fim", () => {
    const a = abertura({ blocos: [{ tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] }] });
    const resumos = opcoesDeAdicionar(a, abnt).filter((x) => x.tipo === "resumo");
    expect(resumos).toHaveLength(1);
    const idiomas = resumos[0].idiomas!;
    expect(idiomas.map((i) => i.rotulo)).toEqual(["Resumo (Português)", "Resumo (Inglês)", "Resumo (Espanhol)", "Resumo (Francês)", "Resumo (Italiano)", "Resumo (Alemão)", "Outro idioma…"]);
    expect(idiomas[0]).toMatchObject({ idioma: "pt-BR", naAbertura: true, indice: 0 });
    expect(idiomas.slice(1, 6).every((i) => !i.naAbertura && !i.guardado)).toBe(true);
    expect(idiomas.at(-1)).toMatchObject({ idioma: IDIOMA_OUTRO, pedeRotulos: true, naAbertura: false });
  });

  it("um resumo guardado volta com o texto, e um idioma que a lista não conhece também aparece", () => {
    const a = abertura({
      guardados: [
        { tipo: "resumo", idioma: "en", paragrafos: [[{ texto: "A." }]], palavrasChave: [] },
        { tipo: "resumo", idioma: "ca", paragrafos: [[{ texto: "B." }]], palavrasChave: [] },
      ],
    });
    const idiomas = opcoesDeAdicionar(a, abnt).find((x) => x.tipo === "resumo")!.idiomas!;
    expect(idiomas.find((x) => x.idioma === "en")?.guardado).toBe(true);
    expect(idiomas.find((x) => x.idioma === "es")?.guardado).toBe(false);
    expect(idiomas.find((x) => x.idioma === "ca")).toMatchObject({ guardado: true, rotulo: "Resumo (ca)" });
  });

  it("“Outro idioma…”: o resumo guardado volta com os rótulos da pessoa, e o que já está na abertura aparece marcado", () => {
    const russo: RotulosDoResumo = { rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:" };
    let a = adicionarAAbertura(abertura(), "resumo", IDIOMA_OUTRO, russo);
    expect(opcoesDeAdicionar(a, abnt).find((x) => x.tipo === "resumo")!.idiomas!.find((x) => x.rotulo === "Resumo (Резюме)")).toMatchObject({ idioma: IDIOMA_OUTRO, naAbertura: true, indice: 0 });
    a = tirarDaAbertura({ ...a, blocos: [{ ...(a.blocos[0] as Resumo), paragrafos: [[{ texto: "Текст." }]] }] }, 0);
    const guardado = opcoesDeAdicionar(a, abnt).find((x) => x.tipo === "resumo")!.idiomas!.find((x) => x.rotulo === "Resumo (Резюме)");
    expect(guardado).toMatchObject({ idioma: IDIOMA_OUTRO, naAbertura: false, guardado: true, rotulos: russo });
  });

  it("problemaDoOutroIdioma: o título é obrigatório e não repete um que já está na abertura", () => {
    const a = adicionarAAbertura(abertura(), "resumo", IDIOMA_OUTRO, { rotulo: "Резюме" });
    expect(problemaDoOutroIdioma(a, { rotulo: "  " })).toMatch(/Escreva o título do resumo/);
    expect(problemaDoOutroIdioma(a, { rotulo: " резюме " })).toBe("Já há um resumo com esse título na abertura.");
    expect(problemaDoOutroIdioma(a, { rotulo: "摘要" })).toBeNull();
  });

  it("trocar o idioma de “Outro idioma…” para um que o Apud conhece tira os rótulos da pessoa; o texto fica", () => {
    const r: Resumo = { tipo: "resumo", idioma: IDIOMA_OUTRO, rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", paragrafos: [[{ texto: "Texto." }]], palavrasChave: ["a"] };
    expect(comIdiomaDoResumo(r, "en")).toEqual({ tipo: "resumo", idioma: "en", paragrafos: [[{ texto: "Texto." }]], palavrasChave: ["a"] });
    expect(comIdiomaDoResumo({ ...r, idioma: "en", rotulo: undefined }, IDIOMA_OUTRO).idioma).toBe(IDIOMA_OUTRO);
  });
});

describe("as peças das folhas", () => {
  const nomes = (f: ReturnType<typeof faixasDaFolha>) => f.map((x) => `${x.nome}: ${x.pecas.map((p) => p.rotulo).join(", ")}`);

  it("capa da ABNT: instituição, curso e autoria no topo; título no meio; cidade e ano no pé", () => {
    expect(nomes(faixasDaFolha("capa", dados(), abnt, false))).toEqual(["Topo: Instituição, Curso, Autores", "Meio: Título, Subtítulo", "Pé: Cidade, Ano"]);
  });

  it("folha de rosto: o rótulo do orientador muda em trabalho de disciplina; a natureza é montada", () => {
    const tcc = faixasDaFolha("folhaDeRosto", dados({ tipo: "tcc", curso: "Psicologia" }), abnt, false);
    expect(nomes(tcc)).toEqual(["Topo: Autores", "Meio: Título, Subtítulo, Natureza do trabalho, Orientador(a)", "Pé: Cidade, Ano"]);
    const natureza = tcc[1].pecas.find((p) => p.campo === "natureza")!;
    expect(natureza.montada).toBe(true);
    expect(natureza.valor).toContain("Trabalho de Conclusão de Curso apresentado ao curso de Psicologia");
    expect(natureza.editavel).toBe("");
    expect(faixasDaFolha("folhaDeRosto", dados(), abnt, false)[1].pecas.map((p) => p.rotulo)).toContain("Professor(a)");
  });

  it("página de título da APA: as peças do modo estudante, no Topo, e as três faixas sempre à mostra", () => {
    const f = faixasDaFolha("paginaDeTitulo", dados({ dataDeEntrega: { ano: 2026, mes: 11, dia: 30 } }), apa, false);
    expect(nomes(f)).toEqual(["Topo: Título, Subtítulo, Autores, Afiliação, Disciplina, Professor(a), Data de entrega", "Meio: ", "Pé: "]);
    expect(f[0].pecas.find((p) => p.campo === "dataDeEntrega")).toMatchObject({ valor: "30 de novembro de 2026", editavel: "2026-11-30" });
    // Cada peça sabe onde está (alça, ⚙, mover).
    expect(f[0].pecas[3].lugar).toEqual({ faixa: "topo", indice: 3 });
  });

  it("os autores aparecem separados por ponto e vírgula e se editam um por linha; sem identificação, avisa", () => {
    const capa = faixasDaFolha("capa", dados(), abnt, true);
    const autoria = capa[0].pecas.find((p) => p.campo === "autores")!;
    expect(autoria).toMatchObject({ valor: "Ana Souza; Bruno Lima", editavel: "Ana Souza\nBruno Lima", escondido: true, linhas: true });
    expect(faixasDaFolha("capa", dados({ autores: ["Ana"] }), abnt, false)[0].pecas[2].rotulo).toBe("Autoria");
  });

  it("o ano vem da data de entrega quando falta, mas o campo mostra só o ano escrito", () => {
    const ano = faixasDaFolha("capa", dados({ dataDeEntrega: { ano: 2025 } }), abnt, false)[2].pecas[1];
    expect(ano).toMatchObject({ valor: "2025", editavel: "" });
  });
});

describe("mudar uma peça muda os dados do trabalho", () => {
  it("autores, um por linha, sem linhas em branco", () => {
    expect(mudarPeca(dados(), "autores", " Ana  Souza \n\nCarla Dias\n")).toEqual({ ok: true, dados: dados({ autores: ["Ana Souza", "Carla Dias"] }) });
  });

  it("texto em branco tira o dado; o título não pode ficar vazio", () => {
    const r = mudarPeca(dados({ cidade: "Itajaí" }), "cidade", "   ");
    expect(r.ok && r.dados).not.toHaveProperty("cidade");
    expect(mudarPeca(dados(), "titulo", "  ")).toEqual({ ok: false, erro: "O título do trabalho não pode ficar vazio." });
    expect(mudarPeca(dados(), "instituicao", "  Universidade   do Vale ")).toEqual({ ok: true, dados: dados({ instituicao: "Universidade do Vale" }) });
  });

  it("o ano é conferido", () => {
    expect(mudarPeca(dados(), "ano", "2026")).toEqual({ ok: true, dados: dados({ ano: 2026 }) });
    expect(mudarPeca(dados(), "ano", "20x6")).toEqual({ ok: false, erro: "Escreva o ano com quatro números, como 2026." });
    expect(mudarPeca(dados(), "ano", "12")).toMatchObject({ ok: false });
    const r = mudarPeca(dados({ ano: 2026 }), "ano", "");
    expect(r.ok && r.dados).not.toHaveProperty("ano");
  });

  it("a data de entrega e a natureza (em branco, volta a ser montada)", () => {
    expect(mudarPeca(dados(), "dataDeEntrega", "2026-12-05")).toEqual({ ok: true, dados: dados({ dataDeEntrega: { ano: 2026, mes: 12, dia: 5 } }) });
    expect(mudarPeca(dados(), "natureza", "Relatório.\nSegunda linha. ")).toEqual({ ok: true, dados: dados({ natureza: "Relatório.\nSegunda linha." }) });
    const r = mudarPeca(dados({ natureza: "X" }), "natureza", " ");
    expect(r.ok && r.dados).not.toHaveProperty("natureza");
  });
});

describe("a página nova entre os blocos da abertura", () => {
  const r = (idioma: string, excecoes?: Record<string, string>) => ({ tipo: "resumo" as const, idioma, paragrafos: [[{ texto: "A." }]], palavrasChave: [], ...(excecoes ? { excecoes } : {}) });

  it("uma linha acima de cada bloco menos o primeiro; só sai depois de um bloco que não ocupa a folha inteira", () => {
    const blocos = [{ tipo: "capa" as const }, { tipo: "folhaDeRosto" as const }, r("pt-BR"), r("en"), { tipo: "sumario" as const }];
    expect(linhasDePaginaNova(blocos, abnt)).toEqual([null, { podeSair: false }, { podeSair: false }, { podeSair: true }, { podeSair: true }]);
  });

  it("um bloco sem página nova (“só este”) não tem linha; um bloco que a norma não pede tem, porque sai no PDF", () => {
    const blocos = [{ tipo: "capa" as const }, { tipo: "paginaDeTitulo" as const }, r("pt-BR"), r("en", { "página nova": "não" })];
    // R8f: na ABNT, a página de título fica no alto do texto: a página nova do resumo logo abaixo dela pode sair.
    expect(linhasDePaginaNova(blocos, abnt)).toEqual([null, { podeSair: false }, { podeSair: true }, null]);
    expect(linhasDePaginaNova(blocos, abnt, "tcc")).toEqual([null, { podeSair: false }, { podeSair: true }, null]);
  });

  it("no artigo em ABNT, o resumo fica logo abaixo do título e da autoria, sem página nova (R8f, NBR 6022: “menos em artigo”)", () => {
    const blocos = [{ tipo: "paginaDeTitulo" as const }, r("pt-BR"), r("en")];
    expect(linhasDePaginaNova(blocos, abnt, "artigo")).toEqual([null, null, null]);
    expect(linhasDePaginaNova(blocos, abnt, "resenha")).toEqual([null, null, null]);
    expect(linhasDePaginaNova(blocos, apa, "artigo")).toEqual([null, { podeSair: false }, { podeSair: true }]);
    // O "só este" põe a página nova de volta, e tirá-la de novo apaga a exceção.
    const com = comPaginaNova(r("pt-BR"), abnt, true, "artigo");
    expect(com.excecoes).toEqual({ "página nova": "sim" });
    expect(comPaginaNova(com, abnt, false, "artigo")).toEqual(r("pt-BR"));
    expect(linhasDePaginaNova([blocos[0], com], abnt, "artigo")).toEqual([null, { podeSair: true }]);
  });

  it("tirar e pôr de volta a página nova escreve e apaga a exceção do bloco", () => {
    const sem = comPaginaNova(r("en"), abnt, false);
    expect(sem.excecoes).toEqual({ "página nova": "não" });
    expect(comPaginaNova(sem, abnt, true)).toEqual(r("en"));
    expect(temEscolhaDePaginaNova({ tipo: "capa" })).toBe(false);
    expect(temEscolhaDePaginaNova(r("en"))).toBe(true);
  });
});

describe("as listas de ilustrações por espécie (3n-2a)", () => {
  it("o plural das espécies, para o título da lista", () => {
    const especies = ["Figura", "Quadro", "Gráfico", "Desenho", "Esquema", "Fluxograma", "Fotografia", "Imagem", "Mapa", "Organograma", "Planta", "Retrato", "Ilustração", "Pôster"];
    expect(especies.map(pluralDaEspecie)).toEqual([
      "figuras",
      "quadros",
      "gráficos",
      "desenhos",
      "esquemas",
      "fluxogramas",
      "fotografias",
      "imagens",
      "mapas",
      "organogramas",
      "plantas",
      "retratos",
      "ilustrações",
      "pôsteres",
    ]);
  });

  it("“+ Adicionar”: a Lista de ilustrações é um item só, que abre a escolha: todas juntas e uma para cada espécie do modelo", () => {
    const o = opcoesDeAdicionar(abertura(), abnt).find((x) => x.tipo === "listaDeIlustracoes")!;
    expect(o.listas!.map((x) => x.rotulo)).toEqual([
      "Todas juntas",
      "Lista de figuras",
      "Lista de quadros",
      "Lista de gráficos",
      "Lista de desenhos",
      "Lista de esquemas",
      "Lista de fluxogramas",
      "Lista de fotografias",
      "Lista de imagens",
      "Lista de mapas",
      "Lista de organogramas",
      "Lista de plantas",
      "Lista de retratos",
      "Lista de códigos",
      "Lista de algoritmos",
    ]);
    // A APA lista só Figura; o código e o algoritmo têm a lista deles em qualquer norma (R27d-1 e R27d-2).
    expect(opcoesDeAdicionar(abertura(), apa).find((x) => x.tipo === "listaDeIlustracoes")!.listas!.map((x) => x.rotulo)).toEqual(["Todas juntas", "Lista de figuras", "Lista de códigos", "Lista de algoritmos"]);
  });

  it("com “listas: uma para cada espécie”, as listas das espécies vêm primeiro", () => {
    const { modelo } = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Faculdade", [["abertura.listas.ilustracoes", "listas", "uma para cada espécie"]]));
    const listas = listasDeIlustracoes(abertura(), modelo);
    expect(listas[0].rotulo).toBe("Lista de figuras");
    expect(listas.at(-1)!.rotulo).toBe("Todas juntas");
  });

  it("várias listas na abertura, uma por espécie; a mesma espécie não entra duas vezes, e a que já está vem marcada", () => {
    // Postas pelo “+ Adicionar à abertura”, na ordem do modelo (3n-4c): a de todas juntas primeiro, e as espécies na ordem dele.
    const ordem = ordemDasListasDoModelo(abnt);
    const poe = (a: Abertura, especie?: string) => adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, especie, ordem);
    let a = poe(abertura({ blocos: [{ tipo: "sumario" }] }), "Mapa");
    a = poe(a, "Gráfico");
    a = poe(a);
    expect(poe(a, "grafico")).toBe(a);
    expect(poe(a)).toBe(a);
    expect(a.blocos).toEqual([{ tipo: "listaDeIlustracoes" }, { tipo: "listaDeIlustracoes", especie: "Gráfico" }, { tipo: "listaDeIlustracoes", especie: "Mapa" }, { tipo: "sumario" }]);
    expect(a.blocos.map(nomeDoBlocoDaAbertura)).toEqual(["Lista de ilustrações", "Lista de gráficos", "Lista de mapas", "Sumário"]);
    expect(new Set(a.blocos.map((_, i) => chaveDoBloco(a.blocos, i))).size).toBe(4);
    const marcadas = listasDeIlustracoes(a, abnt).filter((x) => x.naAbertura);
    expect(marcadas.map((x) => [x.rotulo, x.indice])).toEqual([
      ["Todas juntas", 0],
      ["Lista de gráficos", 1],
      ["Lista de mapas", 2],
    ]);
  });

  it("sem a ordem do modelo, a lista nova entra depois das que já estão (o de antes)", () => {
    let a = adicionarAAbertura(abertura({ blocos: [{ tipo: "sumario" }] }), "listaDeIlustracoes", undefined, undefined, "Mapa");
    a = adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, "Gráfico");
    expect(a.blocos.map((b) => (b.tipo === "listaDeIlustracoes" ? b.especie : b.tipo))).toEqual(["Mapa", "Gráfico", "sumario"]);
  });

  it("a ordem vem do modelo: com “uma para cada espécie”, a de todas juntas vai por último", () => {
    const { modelo } = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Faculdade", [["abertura.listas.ilustracoes", "listas", "uma para cada espécie"]]));
    const ordem = ordemDasListasDoModelo(modelo);
    expect(ordem.at(-1)).toBe("");
    expect(ordem[0]).toBe("Figura");
    let a = abertura({ blocos: [{ tipo: "sumario" }] });
    for (const especie of [undefined, "Mapa", "Gráfico"]) a = adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, especie, ordem);
    expect(a.blocos.map((b) => (b.tipo === "listaDeIlustracoes" ? b.especie ?? "todas" : b.tipo))).toEqual(["Gráfico", "Mapa", "todas", "sumario"]);
  });

  it("uma espécie que o modelo não tem fica depois das conhecidas, e a página em branco continua colada ao bloco de antes", () => {
    const ordem = ordemDasListasDoModelo(abnt);
    let a = abertura({ blocos: [{ tipo: "listaDeIlustracoes", especie: "Gráfico" }, { tipo: "paginaEmBranco" }, { tipo: "listaDeIlustracoes", especie: "Mapa" }, { tipo: "sumario" }] });
    a = adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, "Galáxia", ordem);
    a = adicionarAAbertura(a, "listaDeIlustracoes", undefined, undefined, "Fotografia", ordem);
    expect(a.blocos.map((b) => (b.tipo === "listaDeIlustracoes" ? b.especie : b.tipo))).toEqual(["Gráfico", "paginaEmBranco", "Fotografia", "Mapa", "Galáxia", "sumario"]);
  });

  it("na tela, a lista de uma espécie mostra só aquela espécie, com a mesma conta do PDF", () => {
    const figura = (especie?: string) => ({ tipo: "figura" as const, imagem: "i", ...(especie ? { especie } : {}), titulo: [{ texto: especie ?? "Sem espécie" }], fonte: [] });
    const blocos = [figura(), figura("Mapa"), figura("Gráfico"), figura("Mapa")];
    expect(linhasDaLista(blocos, abnt, "ilustracoes", "Mapa").map((l) => l.prefixo + " " + l.titulo)).toEqual(["Mapa 1 – Mapa", "Mapa 2 – Mapa"]);
    expect(linhasDaLista(blocos, abnt, "ilustracoes")).toHaveLength(4);
    // R27o-3: com um título curto, é ele que a lista mostra, como no PDF.
    expect(linhasDaLista([{ tipo: "tabela", titulo: [{ texto: "Um título comprido" }], tituloCurto: [{ texto: "Curto" }], fonte: [], cabecalho: 0, linhas: [] }], abnt, "tabelas").map((l) => l.titulo)).toEqual(["Curto"]);
  });
});
