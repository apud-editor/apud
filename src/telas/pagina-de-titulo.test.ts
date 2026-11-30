// A página de título da APA na tela (etapa 3h-2), sem tela: as peças arrumáveis
// como as da capa, as peças de vários campos (afiliação e nota do autor), a
// linha do cabeçalho com o título curto, o alvo do painel completo e a ficha
// catalográfica.

import { describe, expect, it } from "vitest";
import { carregarNorma, carregarPerfil } from "../../scripts/prova-lib";
import { aberturaVazia, dadosVazios, type Abertura, type DadosDoTrabalho, type FolhaMontada, type PecaDaFolha } from "../documento/modelo";
import { elementoDaPeca } from "../conversor/pecas";
import { painelDoElemento } from "../modelos/painel";
import { aberturaComExcecoes, alvoNaAbertura, ELEMENTO_DO_CABECALHO } from "./alvo-da-abertura";
import {
  comParteDaNota,
  comTituloCurto,
  descricaoDaFicha,
  DICA_DA_FICHA,
  faixasDaFolha,
  formaDaFicha,
  linhaDoCabecalho,
  mudarPartesDaPeca,
  mudarPeca,
  opcoesDeAdicionar,
  situacaoDaPaginaDeTitulo,
  tituloCurtoLimpo,
} from "./abertura";
import {
  camposQueFaltam,
  comFaixas,
  copiaDasFaixas,
  ehFolhaEmFaixas,
  escreverSoEstaPeca,
  excecoesDaPeca,
  folhasComLogo,
  HistoricoDaArrumacao,
  linhasDaPeca,
  logoDoTrabalho,
  moverPeca,
  nomeDaPeca,
  nomeDoCampo,
  origemDaPeca,
  pecaSemExcecoes,
  porPeca,
  trocarImagemDaLogo,
} from "./pecas";

const abnt = carregarPerfil("abnt.txt").modelo;
const apa = carregarPerfil("apa.txt").modelo;
const dados = (p: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Ana Souza", "Bruno Lima"], ...p });
const estudante = dados({ tipo: "disciplina" });
const artigo = dados({ tipo: "artigo" });
const campos = (f: { topo: PecaDaFolha[]; meio: PecaDaFolha[]; pe: PecaDaFolha[] }) => ({
  topo: f.topo.map((p) => (p.tipo === "dado" ? p.campo : p.tipo)),
  meio: f.meio.map((p) => (p.tipo === "dado" ? p.campo : p.tipo)),
  pe: f.pe.map((p) => (p.tipo === "dado" ? p.campo : p.tipo)),
});
const abertura = (p: Partial<Abertura> = {}): Abertura => ({ ...aberturaVazia(), ...p });
const paginaDeTitulo = (faixas?: FolhaMontada["faixas"]): FolhaMontada => ({ tipo: "paginaDeTitulo", ...(faixas ? { faixas } : {}) });

describe("a página de título é uma folha arrumável na tela", () => {
  it("as três folhas em faixas são arrumáveis; as outras partes, não", () => {
    for (const t of ["capa", "folhaDeRosto", "paginaDeTitulo"]) expect(ehFolhaEmFaixas(t)).toBe(true);
    for (const t of ["sumario", "resumo", "fichaCatalografica"]) expect(ehFolhaEmFaixas(t)).toBe(false);
  });

  it("as faixas vêm do modelo e dos dados: estudante no Topo; artigo com a nota do autor no Pé", () => {
    expect(campos(copiaDasFaixas(apa, "paginaDeTitulo", undefined, estudante))).toEqual({
      topo: ["titulo", "subtitulo", "autores", "afiliacao", "disciplina", "orientador", "dataDeEntrega"],
      meio: [],
      pe: [],
    });
    expect(campos(copiaDasFaixas(apa, "paginaDeTitulo", undefined, artigo))).toEqual({ topo: ["titulo", "subtitulo", "autores", "afiliacao"], meio: [], pe: ["notaDoAutor"] });
  });

  it("voltar às peças do modelo: faixas iguais às do modelo saem do bloco; diferentes ficam", () => {
    const doModelo = copiaDasFaixas(apa, "paginaDeTitulo", undefined, artigo);
    expect(comFaixas(paginaDeTitulo(doModelo), doModelo, apa, artigo)).toEqual({ tipo: "paginaDeTitulo" });
    // Mover a nota do autor para o Meio é uma arrumação da pessoa: fica no bloco.
    const arrumadas = moverPeca(doModelo, { faixa: "pe", indice: 0 }, { faixa: "meio", antes: 0 })!;
    expect(comFaixas({ tipo: "paginaDeTitulo" }, arrumadas, apa, artigo)).toEqual({ tipo: "paginaDeTitulo", faixas: arrumadas });
    expect(comFaixas(paginaDeTitulo(arrumadas), undefined, apa, artigo)).toEqual({ tipo: "paginaDeTitulo" });
    // Sem os dados, a conta é a do modo estudante: a nota do autor não é "do modelo".
    expect(comFaixas({ tipo: "paginaDeTitulo" }, doModelo, apa)).toHaveProperty("faixas");
  });

  it("o + Peça da página de título oferece o que falta, com os nomes dos elementos dela", () => {
    const faixas = copiaDasFaixas(apa, "paginaDeTitulo", undefined, artigo);
    const faltam = camposQueFaltam(faixas, "paginaDeTitulo");
    expect(faltam).toContain("dataDeEntrega");
    expect(faltam).toContain("orientador");
    expect(faltam).not.toContain("afiliacao");
    expect(faltam).not.toContain("notaDoAutor");
    // Paridade: a página de título também oferece as peças da capa (a cidade, o ano...).
    expect(faltam).toContain("cidade");
    expect(faltam.map((c) => nomeDoCampo(c, "paginaDeTitulo"))).toContain("Data de entrega");
    // E a capa também oferece as da página de título: as folhas têm as mesmas quinze peças (com a data da aprovação e a banca, 3j).
    expect(camposQueFaltam({ topo: [], meio: [], pe: [] }, "capa")).toHaveLength(15);
    expect(camposQueFaltam({ topo: [], meio: [], pe: [] }, "capa")).toContain("notaDoAutor");
    expect(camposQueFaltam({ topo: [], meio: [], pe: [] }, "paginaDeTitulo")).toHaveLength(15);
    expect(nomeDoCampo("notaDoAutor", "paginaDeTitulo")).toBe("Nota do autor");
  });

  it("o ⚙ da peça usa o elemento da página de título: nome, origem, linhas e 'só esta'", () => {
    const titulo: PecaDaFolha = { tipo: "dado", campo: "titulo" };
    expect(elementoDaPeca(titulo, "paginaDeTitulo")).toBe("abertura.paginaDeTitulo.pecas.titulo");
    expect(nomeDaPeca(titulo, "paginaDeTitulo")).toBe("Título");
    expect(origemDaPeca(apa, titulo, "todos", "APA", "paginaDeTitulo")).toMatch(/todo o trabalho/);
    const rotulos = linhasDaPeca(apa, titulo, "todos", "paginaDeTitulo").map((l) => l.rotulo);
    expect(rotulos).toContain("Posição na página");
    expect(rotulos).toContain("Negrito");

    // "Só esta": a exceção fica na peça, e o ⚙ a mostra; "Voltar ao do modelo" a tira.
    const r = escreverSoEstaPeca(apa, titulo, [["posição", "à esquerda"]], "paginaDeTitulo");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.peca).toMatchObject({ tipo: "dado", campo: "titulo", excecoes: { posição: "à esquerda" } });
    expect(excecoesDaPeca(r.peca, "paginaDeTitulo")).toEqual(["posição"]);
    expect(linhasDaPeca(apa, r.peca, "este", "paginaDeTitulo").find((l) => l.rotulo === "Posição na página")?.deExcecao).toBe(true);
    expect(pecaSemExcecoes(r.peca, "paginaDeTitulo")).toEqual(titulo);
  });

  it("o desfazer da arrumação vale para a página de título", () => {
    const doModelo = copiaDasFaixas(apa, "paginaDeTitulo", undefined, artigo);
    const antes = abertura({ blocos: [paginaDeTitulo()] });
    const arrumadas = porPeca(doModelo, "meio", { tipo: "texto", texto: "Programa de Pós-Graduação" }).faixas;
    const depois = abertura({ blocos: [comFaixas(paginaDeTitulo(), arrumadas, apa, artigo)] });
    const h = new HistoricoDaArrumacao();
    h.guardar(antes, ["paginaDeTitulo"]);
    expect((depois.blocos[0] as FolhaMontada).faixas?.meio).toHaveLength(1);
    const desfeito = h.desfazer(depois)!;
    expect((desfeito.blocos[0] as FolhaMontada).faixas).toBeUndefined();
    const refeito = h.refazer(desfeito)!;
    expect((refeito.blocos[0] as FolhaMontada).faixas?.meio).toHaveLength(1);
  });

  it("a logo é uma só no trabalho: a da página de título conta, e trocar a imagem troca em todas as folhas", () => {
    const logo: PecaDaFolha = { tipo: "logo", imagem: "aaa" };
    const a = abertura({
      blocos: [
        { tipo: "capa", faixas: { topo: [logo], meio: [], pe: [] } },
        paginaDeTitulo({ topo: [{ tipo: "logo", imagem: "aaa" }], meio: [], pe: [] }),
      ],
    });
    expect(folhasComLogo(a)).toEqual(["capa", "paginaDeTitulo"]);
    expect(logoDoTrabalho(abertura({ blocos: [paginaDeTitulo({ topo: [], meio: [], pe: [{ tipo: "logo", imagem: "zzz" }] })] }))).toBe("zzz");
    const nova = trocarImagemDaLogo(a, "bbb");
    expect(nova.blocos.map((b) => (b as FolhaMontada).faixas?.topo[0])).toEqual([
      { tipo: "logo", imagem: "bbb" },
      { tipo: "logo", imagem: "bbb" },
    ]);
  });
});

describe("as peças da página de título como a tela mostra", () => {
  const rotulos = (d: DadosDoTrabalho, semIdentificacao = false, arrumadas?: FolhaMontada["faixas"]) =>
    faixasDaFolha("paginaDeTitulo", d, apa, semIdentificacao, arrumadas).map((f) => `${f.nome}: ${f.pecas.map((p) => p.rotulo).join(", ")}`);

  it("no artigo, a nota do autor fica no Pé, com as quatro partes e a dica de cada uma", () => {
    const d = dados({ tipo: "artigo", notaDoAutor: { orcid: "Ana Souza https://orcid.org/0000-0001", contato: "ana@exemplo.br" } });
    expect(rotulos(d)).toEqual(["Topo: Título, Subtítulo, Autores, Afiliação", "Meio: ", "Pé: Nota do autor"]);
    const nota = faixasDaFolha("paginaDeTitulo", d, apa, false)[2].pecas[0];
    expect(nota.valor).toBe("Ana Souza https://orcid.org/0000-0001 · ana@exemplo.br");
    expect(nota.partes?.map((x) => [x.chave, x.rotulo, x.dica, x.valor])).toEqual([
      ["orcid", "ORCID", "ORCID de cada autor", "Ana Souza https://orcid.org/0000-0001"],
      ["vinculo", "Mudança de vínculo", "Mudança de vínculo desde a pesquisa", ""],
      ["declaracoes", "Declarações", "Conflitos de interesse, financiamento e agradecimentos", ""],
      ["contato", "Contato", "Com quem falar sobre o artigo, com o e-mail", "ana@exemplo.br"],
    ]);
    expect(nota.escondido).toBeUndefined();
  });

  it("na versão sem identificação, o autor, a afiliação, o professor e a nota do autor ficam escondidos", () => {
    // Etapa 3k-2 (escolha do Francisco): a afiliação também identifica, e some junto.
    const f = faixasDaFolha("paginaDeTitulo", dados({ tipo: "artigo" }), apa, true);
    expect(f.flatMap((x) => x.pecas).filter((p) => p.escondido).map((p) => p.rotulo)).toEqual(["Autores", "Afiliação", "Nota do autor"]);
    const prof = faixasDaFolha("paginaDeTitulo", dados({ tipo: "disciplina", orientador: "Prof. Silva" }), apa, true);
    expect(prof[0].pecas.find((p) => p.campo === "orientador")?.escondido).toBe(true);
  });

  it("a afiliação junta o curso e a instituição e se edita nas duas partes", () => {
    const f = faixasDaFolha("paginaDeTitulo", dados({ curso: "Psicologia", instituicao: "Universidade do Vale" }), apa, false);
    const afiliacao = f[0].pecas.find((p) => p.campo === "afiliacao")!;
    expect(afiliacao).toMatchObject({ rotulo: "Afiliação", valor: "Psicologia, Universidade do Vale" });
    expect(afiliacao.partes?.map((x) => [x.chave, x.valor])).toEqual([
      ["curso", "Psicologia"],
      ["instituicao", "Universidade do Vale"],
    ]);
  });

  it("uma peça arrumada pela pessoa aparece onde ela a pôs; escrita só aqui, perde as partes (vira um texto)", () => {
    const base = copiaDasFaixas(apa, "paginaDeTitulo", undefined, estudante);
    const faixas = moverPeca(base, { faixa: "topo", indice: 3 }, { faixa: "pe", antes: 0 })!;
    expect(rotulos(estudante, false, faixas)[2]).toBe("Pé: Afiliação");
    faixas.pe[0] = { tipo: "dado", campo: "afiliacao", texto: "Depto. de Psicologia\nUniVale" };
    const soAqui = faixasDaFolha("paginaDeTitulo", estudante, apa, false, faixas)[2].pecas[0];
    expect(soAqui).toMatchObject({ soAqui: true, linhas: true, editavel: "Depto. de Psicologia\nUniVale" });
    expect(soAqui.partes).toBeUndefined();
  });

  it("mudarPeca ainda recusa a afiliação e a nota do autor (cada parte tem o seu campo)", () => {
    expect(mudarPeca(dados(), "afiliacao", "x")).toMatchObject({ ok: false });
    expect(mudarPeca(dados(), "notaDoAutor", "x")).toMatchObject({ ok: false });
  });
});

describe("mudar as partes de uma peça", () => {
  it("a afiliação muda o curso e a instituição; parte em branco tira o dado", () => {
    const r = mudarPartesDaPeca(dados({ curso: "Psicologia", instituicao: "UniVale" }), "afiliacao", { curso: "  Letras  ", instituicao: " " });
    expect(r).toEqual({ ok: true, dados: dados({ curso: "Letras" }) });
    expect(r.ok && "instituicao" in r.dados).toBe(false);
  });

  it("a nota do autor guarda as partes escritas, com as quebras de linha; as vazias saem; sem nada, a nota sai", () => {
    const r = mudarPartesDaPeca(dados(), "notaDoAutor", { orcid: " Ana  https://orcid.org/1 \n\n Bruno https://orcid.org/2 ", vinculo: "", declaracoes: "  ", contato: "ana@exemplo.br" });
    expect(r).toEqual({ ok: true, dados: dados({ notaDoAutor: { orcid: "Ana https://orcid.org/1\n\nBruno https://orcid.org/2", contato: "ana@exemplo.br" } }) });
    const limpa = mudarPartesDaPeca(dados({ notaDoAutor: { contato: "x" } }), "notaDoAutor", { contato: "" });
    expect(limpa.ok && "notaDoAutor" in limpa.dados).toBe(false);
    expect(mudarPartesDaPeca(dados(), "titulo", {})).toMatchObject({ ok: false });
  });

  it("nas Configurações, cada letra digitada fica como está (a parte só sai se ficar em branco)", () => {
    const um = comParteDaNota(dados(), "vinculo", "Agora na UniVale ");
    expect(um.notaDoAutor).toEqual({ vinculo: "Agora na UniVale " });
    expect(comParteDaNota(um, "orcid", "x").notaDoAutor).toEqual({ vinculo: "Agora na UniVale ", orcid: "x" });
    expect("notaDoAutor" in comParteDaNota(um, "vinculo", "  ")).toBe(false);
  });
});

describe("a linha do cabeçalho com o título curto", () => {
  it("aparece no artigo (modo profissional) da APA e não no trabalho de estudante; na ABNT, fininha, como desligada (dá para ligar)", () => {
    expect(linhaDoCabecalho(apa, artigo)).not.toBeNull();
    expect(linhaDoCabecalho(apa, estudante)).toBeNull();
    // Paridade: a ABNT não pede o título curto ("não"), mas a linha aparece para a pessoa poder ligar.
    expect(linhaDoCabecalho(abnt, artigo)).toMatchObject({ desligado: true });
    const sempre = carregarNorma("abnt.txt", { "Página › Cabeçalho › título curto": "sempre" }).modelo;
    expect(linhaDoCabecalho(sempre, estudante)).toMatchObject({ desligado: false, usado: "Meu trabalho" });
  });

  it("vazia: mostra o título que vai ser usado ('do título'), com a conta de letras", () => {
    expect(linhaDoCabecalho(apa, artigo)).toEqual({ desligado: false, escrito: "", usado: "Meu trabalho", doTitulo: true, tamanho: 12, limite: 50 });
  });

  it("título longo sem título curto: o aviso fala de escrever o título curto ali mesmo; nada sai", () => {
    const longo = dados({ tipo: "artigo", titulo: "Um título que passa bastante das cinquenta letras e espaços" });
    const l = linhaDoCabecalho(apa, longo)!;
    expect(l).toMatchObject({ usado: "", doTitulo: true, tamanho: 0 });
    expect(l.aviso).toMatch(/mais que as 50 do cabeçalho: escreva um título curto aqui/);
    expect(l.aviso).not.toMatch(/Configurações/);
  });

  it("título curto escrito: vale o escrito; passando de 50, avisa e a conta passa do limite", () => {
    expect(linhaDoCabecalho(apa, dados({ tipo: "artigo", tituloCurto: "  Escuta   no CAPS  " }))).toMatchObject({ usado: "Escuta no CAPS", doTitulo: false, tamanho: 14 });
    const passou = linhaDoCabecalho(apa, dados({ tipo: "artigo", tituloCurto: "x".repeat(55) }))!;
    expect(passou.tamanho).toBe(55);
    expect(passou.aviso).toBe("O título curto tem 55 letras e espaços; a APA pede até 50.");
  });

  it("com “título curto: não” na norma do trabalho, a linha fica só como um aviso (o ⚙ traz o painel de volta)", () => {
    const sem = carregarNorma("apa.txt", { "Página › Cabeçalho › título curto": "não" }).modelo;
    expect(linhaDoCabecalho(sem, artigo)).toMatchObject({ desligado: true, escrito: "", usado: "Meu trabalho" });
    // O trabalho de estudante, com “só no modo profissional”, segue sem linha; desligado, só vale a linha avisando.
    expect(linhaDoCabecalho(sem, estudante)).toMatchObject({ desligado: true });
  });

  it("escrever muda o dado; em branco, o dado sai", () => {
    expect(comTituloCurto(artigo, "Escuta no CAPS").tituloCurto).toBe("Escuta no CAPS");
    expect("tituloCurto" in comTituloCurto(dados({ tituloCurto: "x" }), "   ")).toBe(false);
    expect(tituloCurtoLimpo("  Escuta   no  CAPS ")).toBe("Escuta no CAPS");
  });

  it("a situação da página de título: o que sai neste trabalho (para as Configurações › Dados)", () => {
    const a = abertura({ blocos: [paginaDeTitulo()] });
    expect(situacaoDaPaginaDeTitulo(apa, artigo, a)).toEqual({ tituloCurtoSai: true, notaDoAutorSai: true });
    expect(situacaoDaPaginaDeTitulo(apa, estudante, a)).toMatchObject({ tituloCurtoSai: false, notaDoAutorSai: false });
    expect(situacaoDaPaginaDeTitulo(apa, estudante, a).porqueOTituloCurtoNaoSai).toContain("só do artigo");
    // A nota do autor que a pessoa pôs à mão na página também sai.
    const arrumada = abertura({ blocos: [paginaDeTitulo({ topo: [], meio: [], pe: [{ tipo: "dado", campo: "notaDoAutor" }] })] });
    expect(situacaoDaPaginaDeTitulo(apa, estudante, arrumada).notaDoAutorSai).toBe(true);
    // Sem nenhuma folha com a peça, a nota não sai.
    expect(situacaoDaPaginaDeTitulo(apa, artigo, abertura()).notaDoAutorSai).toBe(false);
    // Paridade: na ABNT, o título curto está desligado (e diz onde ligar); a nota do autor posta na capa sai.
    expect(situacaoDaPaginaDeTitulo(abnt, artigo, a).porqueOTituloCurtoNaoSai).toContain("desligado");
    const capaComNota = abertura({ blocos: [{ tipo: "capa", faixas: { topo: [], meio: [], pe: [{ tipo: "dado", campo: "notaDoAutor" }] } }] });
    expect(situacaoDaPaginaDeTitulo(abnt, artigo, capaComNota).notaDoAutorSai).toBe(true);
  });
});

describe("o painel completo", () => {
  const a = abertura({ blocos: [{ tipo: "capa" }, paginaDeTitulo(), { tipo: "fichaCatalografica" }] });

  it("uma peça da página de título abre o painel no elemento dela (abertura.paginaDeTitulo.pecas.*)", () => {
    const alvo = alvoNaAbertura(a, apa, { tipo: "peça", bloco: 1, faixa: "topo", peca: 0 }, artigo)!;
    expect(alvo).toMatchObject({ elemento: "abertura.paginaDeTitulo.pecas.titulo", nome: "Página de título · Título", frase: "esta peça" });
    const pe = alvoNaAbertura(a, apa, { tipo: "peça", bloco: 1, faixa: "pe", peca: 0 }, artigo)!;
    expect(pe.elemento).toBe("abertura.paginaDeTitulo.pecas.notaDoAutor");
    // O painel tem as linhas do elemento.
    expect(() => painelDoElemento(apa, apa, pe.elemento)).not.toThrow();
    // A mesma conta, sem os dados, é a do modo estudante: a nota do autor não existe.
    expect(alvoNaAbertura(a, apa, { tipo: "peça", bloco: 1, faixa: "pe", peca: 0 })).toBeNull();
  });

  it("'só esta' numa peça da página de título grava a exceção no bloco; igual ao modelo, o bloco volta a seguir o modelo", () => {
    const lugar = { tipo: "peça" as const, bloco: 1, faixa: "topo" as const, peca: 0 };
    const com = aberturaComExcecoes(a, apa, lugar, { posição: "à esquerda" }, artigo);
    const bloco = com.blocos[1] as FolhaMontada;
    expect(bloco.faixas?.topo[0]).toEqual({ tipo: "dado", campo: "titulo", excecoes: { posição: "à esquerda" } });
    expect(alvoNaAbertura(com, apa, lugar, artigo)?.excecoes).toEqual({ posição: "à esquerda" });
    const sem = aberturaComExcecoes(com, apa, lugar, undefined, artigo);
    expect((sem.blocos[1] as FolhaMontada).faixas).toBeUndefined();
  });

  it("os blocos novos: a ficha catalográfica e a página de título", () => {
    expect(alvoNaAbertura(a, apa, { tipo: "bloco", bloco: 2 })).toMatchObject({ elemento: "abertura.fichaCatalografica", nome: "Ficha catalográfica" });
    expect(alvoNaAbertura(a, apa, { tipo: "bloco", bloco: 1 })).toMatchObject({ elemento: "abertura.paginaDeTitulo", nome: "Página de título" });
  });

  it("o cabeçalho abre Página › Cabeçalho, sem 'só este'", () => {
    const alvo = alvoNaAbertura(a, apa, { tipo: "cabeçalho" });
    expect(alvo).toEqual({ elemento: ELEMENTO_DO_CABECALHO, nome: "Cabeçalho", frase: "o cabeçalho" });
    expect(ELEMENTO_DO_CABECALHO).toBe("pagina.cabecalho");
    const painel = painelDoElemento(apa, apa, ELEMENTO_DO_CABECALHO);
    expect(painel.aceitaSoEste).toBe(false);
    expect(painel.secoes.flatMap((s) => s.abas.aparência.concat(s.abas.montagem, s.abas.opções)).map((l) => l.propriedade)).toContain("título curto");
    expect(aberturaComExcecoes(a, apa, { tipo: "cabeçalho" }, { x: "y" })).toBe(a);
  });
});

describe("a ficha catalográfica", () => {
  it("entra pelo + Adicionar à abertura da ABNT, com a dica, e não entra sozinha", () => {
    const o = opcoesDeAdicionar(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }] }), abnt).find((x) => x.tipo === "fichaCatalografica");
    expect(o).toEqual({ tipo: "fichaCatalografica", rotulo: "Ficha catalográfica", guardado: false, naoPedido: false, dica: "costuma ser pedida em teses e dissertações" });
    expect(DICA_DA_FICHA).toBe("costuma ser pedida em teses e dissertações");
    // Só a folha de aprovação (3j), que também não entra sozinha, leva dica além dela.
    expect(opcoesDeAdicionar(abertura(), abnt).filter((x) => x.dica).map((x) => x.tipo)).toEqual(["fichaCatalografica", "folhaDeAprovacao"]);
  });

  it("a forma que o modelo pede, numa frase", () => {
    expect(formaDaFicha(abnt)).toBe("Não entra na contagem das páginas · no pé da página · 12,5 cm de largura");
  });

  it("o que dizer da ficha posta: o nome do arquivo e, no PDF, o tamanho da página em centímetros", () => {
    expect(descricaoDaFicha(undefined)).toBe("");
    expect(descricaoDaFicha({ formato: "png", nome: "ficha.png" })).toBe("ficha.png");
    expect(descricaoDaFicha({ formato: "png" })).toBe("arquivo guardado no trabalho");
    expect(descricaoDaFicha({ formato: "pdf", nome: "ficha.pdf", largura: 595, altura: 842 })).toBe("ficha.pdf · PDF, página de 21 × 29,7 cm");
    expect(descricaoDaFicha({ formato: "pdf", nome: "ficha.pdf" })).toBe("ficha.pdf");
  });
});
