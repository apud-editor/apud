// Etapa 3j-2: as telas da Abertura completa desenhadas sem navegador
// (renderToStaticMarkup) e a prova de que nada se perde ao salvar e reabrir.
// O uso de verdade (digitar, clicar, arrastar) é visto num Chrome real.

import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import { aberturaDe, tituloRepetidoDe } from "../documento/lista";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { aberturaVazia, dadosVazios, documentoVazio, IDIOMA_OUTRO, type Abertura, type Bloco, type DadosDoTrabalho, type Documento } from "../documento/modelo";
import { ImagensNoEditor } from "../editor/imagens";
import { escolhasDoAutor } from "../referencias/escolhas";
import { modeloEmbutido } from "../modelos/embutidos";
import AberturaEmBlocos from "./AberturaEmBlocos";
import { resumoDaAbertura, situacaoDaPaginaDeTitulo } from "./abertura";
import Configuracoes from "./Configuracoes";
import LinhaDoTituloRepetido from "./LinhaDoTituloRepetido";
import MembrosDaBanca from "./MembrosDaBanca";
import TabelaDaAbertura from "./TabelaDaAbertura";
import { limparDados } from "./trabalho";
import { naoRepetirAqui } from "./titulo-repetido";

const nada = () => {};
const abnt = carregarPerfil("abnt.txt");
const apa = carregarPerfil("apa.txt");
const t = (texto: string, marcas?: Array<"negrito" | "italico" | "sobrescrito">) => [{ texto, ...(marcas ? { marcas } : {}) }];

const abertura = (p: Partial<Abertura> = {}): Abertura => ({ ...aberturaVazia(), ...p });
const dados = (p: Partial<DadosDoTrabalho> = {}): DadosDoTrabalho => ({ ...dadosVazios(), titulo: "Meu trabalho", autores: ["Maria Silva"], orientador: "Marta Ribeiro", ...p });

function area(a: Abertura, norma: "ABNT" | "APA" = "ABNT", d = dados(), abertaDeInicio = true) {
  return renderToStaticMarkup(
    createElement(AberturaEmBlocos, {
      abertura: a,
      dados: d,
      nomeDaNorma: norma,
      modelo: (norma === "ABNT" ? abnt : apa).modelo,
      aoMudar: nada,
      aoMudarDados: nada,
      imagens: new ImagensNoEditor(() => [], nada),
      abertaDeInicio,
    }),
  );
}

describe("a Abertura recolhida (decisão 32)", () => {
  it("começa numa linha só, com os nomes dos elementos; a linha continua com o “+ Adicionar” (R6c, quadro da R4b-2)", () => {
    const html = area(abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }] }), "ABNT", dados(), false);
    expect(html).toContain(">Abertura<");
    expect(html).toContain("capa, folha de rosto, sumário");
    expect(html).toContain('aria-expanded="false"');
    // Nada dos blocos aparece; a linha é a mesma aberta ou fechada, com o "+ Adicionar" à direita.
    expect(html).not.toContain("ab-bloco");
    expect(html).toContain('aria-label="Adicionar à abertura"');
    // Sem o "· Editar" (a seta abre) e sem o divisor "Texto" (o texto começa logo abaixo da linha).
    expect(html).not.toContain("Editar");
    expect(html).not.toContain("ab-divisor-texto");
  });

  it("aberta, mostra os blocos e o botão de adicionar", () => {
    const html = area(abertura({ blocos: [{ tipo: "capa" }] }), "ABNT", dados(), true);
    expect(html).toContain("ab-bloco");
    expect(html).toContain("Adicionar à abertura");
    expect(html).toContain('aria-expanded="true"');
  });

  it("a linha corta em quatro nomes e avisa quando a abertura está vazia", () => {
    const blocos = abertura({ blocos: [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "errata", referencia: [], linhas: [] }, { tipo: "dedicatoria", paragrafos: [] }, { tipo: "sumario" }] }).blocos;
    expect(resumoDaAbertura(blocos)).toBe("capa, folha de rosto, errata, dedicatória…");
    expect(resumoDaAbertura([])).toBe("nada antes do texto");
    expect(area(abertura(), "ABNT", dados(), false)).toContain("nada antes do texto");
  });
});

describe("a folha de aprovação na Abertura", () => {
  const folha = abertura({ blocos: [{ tipo: "folhaDeAprovacao" }] });

  it("mostra a data e a banca, um membro abaixo do outro", () => {
    const html = area(folha, "ABNT", dados({ dataDeAprovacao: { ano: 2026, mes: 11, dia: 30 }, banca: [{ orientador: true, titulacao: "Profa. Dra." }, { nome: "Caio Matos", instituicao: "USP" }] }));
    expect(html).toContain('data-etiqueta="Folha de aprovação"');
    expect(html).toContain("Data da aprovação");
    expect(html).toContain("Banca examinadora");
    expect(html).toContain("30 de novembro de 2026");
    expect(html).toContain("ab-peca-linhas");
    expect(html.match(/class="ab-peca-linha"/g)!.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("Marta Ribeiro");
    expect(html).toContain("Caio Matos");
  });

  it("sem banca nem data, as peças chamam para preencher", () => {
    const html = area(folha, "APA", dados());
    expect(html).toContain("clique para preencher");
  });

  it("na versão sem identificação, a banca não sai no PDF (como o autor)", () => {
    const html = area({ ...folha, semIdentificacao: true }, "ABNT", dados({ banca: [{ nome: "Caio Matos" }] }));
    expect(html).toContain("não sai no PDF: versão sem identificação");
  });

  it("a APA avisa em cinza que não pede a folha, e a mesma folha existe nas duas normas", () => {
    expect(area(folha, "APA")).toContain("A APA não pede");
    expect(area(folha, "ABNT")).not.toContain("A ABNT não pede");
  });

  it("os membros: o orientador mostra o campo Orientador e não tem o nome para apagar; os outros têm “Tirar”", () => {
    const html = renderToStaticMarkup(
      createElement(MembrosDaBanca, { dados: dados({ banca: [{ orientador: true }, { nome: "Caio Matos" }] }), aoMudar: nada, funcaoDoOrientador: "Orientador(a)" }),
    );
    expect(html).toContain("Orientador(a)");
    expect(html).toContain('value="Marta Ribeiro"');
    expect(html).toContain("É o nome do campo Orientador");
    expect(html).toContain("Tirar da banca");
    expect(html).toContain(">Tirar</span></button>");
    expect(html).toContain("+ Membro");
    // O orientador já está na banca: não oferece “+ Orientador”.
    expect(html).not.toContain("+ Orientador");
    expect(html).toContain('placeholder="Orientador(a)"');
  });

  it("sem orientador na banca, oferece “+ Orientador”", () => {
    const html = renderToStaticMarkup(createElement(MembrosDaBanca, { dados: dados({ banca: [{ nome: "Caio Matos" }] }), aoMudar: nada }));
    expect(html).toContain("+ Orientador");
  });
});

describe("a errata, as siglas e os símbolos na Abertura", () => {
  it("a errata tem a referência e a tabelinha com “+ Correção”", () => {
    const html = area(
      abertura({ blocos: [{ tipo: "errata", referencia: t("SILVA, A. Meu trabalho."), linhas: [{ folha: "16", linha: "10", ondeSeLe: t("erro", ["italico"]), leiaSe: t("correto") }] }] }),
    );
    expect(html).toContain('data-etiqueta="Errata"');
    expect(html).toContain("Referência do trabalho");
    for (const coluna of ["Folha", "Linha", "Onde se lê", "Leia-se"]) expect(html).toContain(`>${coluna}</th>`);
    expect(html).toContain('value="16"');
    expect(html).toContain("<em>erro</em>");
    expect(html).toMatch(/ab-mais-linha.*?>Correção</);
    expect(html).toContain("Tirar");
  });

  it("a errata sem linhas convida a pôr a primeira", () => {
    const html = area(abertura({ blocos: [{ tipo: "errata", referencia: [], linhas: [] }] }));
    expect(html).toContain("Nenhuma correção ainda");
    expect(html).toMatch(/ab-mais-linha.*?>Correção</);
  });

  it("as siglas dizem que o PDF as põe em ordem alfabética (ABNT); os símbolos, na ordem escrita", () => {
    const html = area(
      abertura({ blocos: [{ tipo: "listaDeSiglas", itens: [{ termo: t("ABNT"), significado: t("Associação Brasileira de Normas Técnicas") }] }, { tipo: "listaDeSimbolos", itens: [] }] }),
    );
    expect(html).toMatch(/ab-mais-linha.*?>Sigla</);
    expect(html).toContain("ordem alfabética");
    expect(html).toMatch(/ab-mais-linha.*?>Símbolo</);
    expect(html).toContain("Escreva o símbolo e o que ele quer dizer");
    expect(html).toContain("ordem em que você escrever os símbolos");
    // M-32 (R6c): a coluna da sigla e a do símbolo são "curtas", com lugar para a palavra do cabeçalho; antes, "estreitas"
    // (as de Folha e Linha), "RAPS" quebrava e "Símbolo" passava por cima de "Significado".
    expect(html).toMatch(/<th scope="col" class="curta">Sigla<\/th>/);
    expect(html).not.toMatch(/class="estreita">Sigla/);
    // A explicação fica na dica do mouse, não numa linha a mais na tela (M-33).
    expect(html).toMatch(/data-dica="[^"]*ordem alfabética[^"]*"/);
  });

  it("nas duas normas a lista de siglas é a mesma tela", () => {
    const b = abertura({ blocos: [{ tipo: "listaDeSiglas", itens: [] }] });
    expect(area(b, "APA")).toMatch(/ab-mais-linha.*?>Sigla</);
    expect(area(b, "ABNT")).toMatch(/ab-mais-linha.*?>Sigla</);
  });

  it("a tabelinha desenha cada coluna e põe o nome acessível em cada célula", () => {
    const html = renderToStaticMarkup(
      createElement(TabelaDaAbertura, {
        rotulo: "Teste",
        nomeDoItem: "Linha",
        vazia: "Nada",
        colunas: [
          { chave: "a", rotulo: "A", simples: true },
          { chave: "b", rotulo: "B", simples: false, dica: "exemplo" },
        ],
        linhas: [{ a: "um", b: t("dois") }],
        aoEscrever: nada,
        aoAcrescentar: nada,
        aoTirar: nada,
      }),
    );
    expect(html).toContain('aria-label="A, linha 1"');
    expect(html).toContain('aria-label="B, linha 1"');
    expect(html).toContain("dois");
    expect(html).toContain('aria-label="Tirar linha 1"');
  });
});

describe("o Resumo e seus rótulos", () => {
  it("em “outro idioma”, o título do resumo e o rótulo das palavras-chave são campos da pessoa", () => {
    const html = area(
      abertura({ blocos: [{ tipo: "resumo", idioma: IDIOMA_OUTRO, rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", trechos: [], palavrasChave: [] }] }),
    );
    expect(html).toContain('data-etiqueta="Resumo (Резюме)"');
    expect(html).toContain("Título do resumo");
    expect(html).toContain('value="Резюме"');
    expect(html).toContain("Rótulo das palavras-chave");
    expect(html).toContain('value="Ключевые слова:"');
  });

  it("nos idiomas que o Apud conhece, os rótulos são do modelo e não há campo para eles", () => {
    const html = area(abertura({ blocos: [{ tipo: "resumo", idioma: "en", trechos: [], palavrasChave: [] }] }));
    expect(html).not.toContain("Rótulo das palavras-chave");
    expect(html).toContain("Keywords");
  });
});

describe("o título repetido no alto do texto", () => {
  const linha = (
    norma: "ABNT" | "APA",
    valor: ComponentProps<typeof LinhaDoTituloRepetido>["valor"],
    blocos: Bloco[] = [{ tipo: "paragrafo", trechos: t("Texto.") }],
    verElementos = false,
  ) =>
    renderToStaticMarkup(
      createElement(LinhaDoTituloRepetido, {
        modelo: (norma === "ABNT" ? abnt : apa).modelo,
        dados: dados({ subtitulo: "e o subtítulo" }),
        valor,
        aoMudar: nada,
        lerBlocos: () => blocos,
        verElementos,
      }),
    );

  it("na APA, mostra o título (com o subtítulo) em cinza, com o Delete avisado", () => {
    const html = linha("APA", undefined);
    expect(html).toContain("Título repetido");
    expect(html).toContain("Meu trabalho: e o subtítulo");
    expect(html).toContain("Delete");
  });

  it("com “Ver elementos”, o nome “Título repetido” fica à vista na margem, como a etiqueta dos blocos (revisão das fotos da R6c)", () => {
    expect(linha("APA", undefined)).not.toContain("ver-elementos");
    expect(linha("APA", undefined, undefined, true)).toContain('class="ab-titulo-repetido-lugar ver-elementos"');
    expect(linha("APA", naoRepetirAqui(apa.modelo, undefined), undefined, true)).toContain('class="ab-titulo-repetido-lugar ver-elementos"');
  });

  it("na ABNT, não há linha", () => {
    expect(linha("ABNT", undefined)).toBe("");
  });

  it("com o “só este: não repetir”, a linha fica apagada e oferece “Repetir aqui”", () => {
    const html = linha("APA", naoRepetirAqui(apa.modelo, undefined));
    expect(html).toContain("Título não repetido");
    expect(html).toContain("Repetir aqui");
    expect(html).toContain("apagada");
  });

  it("quando o texto já começa pelo título, não mostra nada: o título do texto já está ali (R6c, M-33)", () => {
    const html = linha("APA", undefined, [{ tipo: "titulo", nivel: 1, trechos: t("Meu trabalho: e o subtítulo") }]);
    expect(html).toBe("");
  });
});

describe("Configurações › Dados do trabalho", () => {
  const dadosDaAba = (d: DadosDoTrabalho, norma: "ABNT" | "APA" = "ABNT") => {
    const { modelo, perfil } = norma === "ABNT" ? abnt : apa;
    const a = abertura();
    return renderToStaticMarkup(
      createElement(Configuracoes, {
        assunto: "dados",
        aoTrocarAssunto: nada,
        lerModelo: () => modelo,
        aoMudarTodos: () => ({ ok: true, avisos: [] }),
        dados: d,
        abertura: a,
        paginaDeTitulo: situacaoDaPaginaDeTitulo(modelo, d, a),
        nomeDaNorma: norma,
        modelo,
        modelos: [
          { id: "abnt", nome: "ABNT", grupo: "apud" as const },
          { id: "apa", nome: "APA", grupo: "apud" as const },
        ],
        escolhas: escolhasDoAutor(perfil),
        aoMudarDados: nada,
        aoMudarAbertura: nada,
        aoTrocarNorma: nada,
        aoFechar: nada,
        funcaoDoOrientador: "Orientador(a)",
      } as never),
    );
  };

  it("tem a data da aprovação, a banca com o orientador em cima e a dica de que a data vem depois", () => {
    const html = dadosDaAba(dados({ dataDeAprovacao: { ano: 2026, mes: 11, dia: 30 }, banca: [{ orientador: true }, { nome: "Caio Matos" }] }));
    expect(html).toContain("Folha de aprovação");
    expect(html).toContain("Data da aprovação");
    expect(html).toContain('value="2026-11-30"');
    expect(html).toContain("Banca examinadora");
    expect(html).toContain('value="Marta Ribeiro"');
    expect(html).toContain('value="Caio Matos"');
    // A explicação mora no “?” da banca (o cartão só abre com o clique); o resumo da linha diz o que já está preenchido.
    expect(html).toContain("Sobre a banca examinadora");
    expect(html).toContain("30/11/2026 · 2 membros na banca");
    expect(html).toContain("+ Membro");
  });

  it("é igual nas duas normas", () => {
    expect(dadosDaAba(dados(), "APA")).toContain("Banca examinadora");
    expect(dadosDaAba(dados(), "ABNT")).toContain("Banca examinadora");
  });
});

describe("salvar e reabrir não perde nada", () => {
  // A forma de antes (a Abertura e o título repetido à parte), passada para a lista do trabalho pelo modelo.
  const deAntes: DocumentoDeAntes = {
    ...documentoVazio(),
    blocos: [],
    dados: dados({
      dataDeAprovacao: { ano: 2026, mes: 11, dia: 30 },
      banca: [{ orientador: true, titulacao: "Profa. Dra.", instituicao: "UFSC", funcao: "Presidente" }, { nome: "Caio Matos", titulacao: "Prof. Dr.", instituicao: "USP" }],
    }),
    abertura: abertura({
      blocos: [
        { tipo: "capa" },
        {
          tipo: "errata",
          referencia: [...t("SILVA, A. "), ...t("Meu trabalho", ["negrito"]), ...t(".")],
          linhas: [
            { folha: "16", linha: "10", ondeSeLe: t("erro", ["italico"]), leiaSe: t("correto") },
            { folha: "20-21", linha: "3", ondeSeLe: t("H2O"), leiaSe: t("H"), },
          ],
        },
        { tipo: "folhaDeAprovacao" },
        { tipo: "resumo", idioma: IDIOMA_OUTRO, rotulo: "Резюме", rotuloDasPalavrasChave: "Ключевые слова:", trechos: t("Текст."), palavrasChave: ["a", "b"] },
        { tipo: "listaDeSiglas", itens: [{ termo: t("ABNT"), significado: t("Associação Brasileira de Normas Técnicas") }, { termo: t("CNPq"), significado: t("Conselho Nacional") }] },
        { tipo: "listaDeSimbolos", itens: [{ termo: t("ω"), significado: t("Frequência angular") }] },
        { tipo: "sumario" },
      ],
    }),
    tituloRepetido: naoRepetirAqui(apa.modelo, undefined),
  };
  const documento: Documento = naListaDoTrabalho(deAntes, apa.modelo);
  const trabalho: Trabalho = {
    nome: "Aberturas",
    modelo: modeloEmbutido("APA"),
    ajustes: {},
    criadoEm: "2026-11-30T10:00:00.000Z",
    modificadoEm: "2026-11-30T10:05:00.000Z",
    documento,
  };

  it("a abertura completa, a banca, a data e o título repetido voltam iguais", () => {
    const lido = lerArquivo(escreverArquivo(trabalho));
    expect(lido.ok ? "" : lido.erro).toBe("");
    if (!lido.ok) return;
    expect(aberturaDe(lido.trabalho.documento)).toEqual(aberturaDe(documento));
    expect(lido.trabalho.documento.dados).toEqual(documento.dados);
    expect(tituloRepetidoDe(lido.trabalho.documento)).toEqual(tituloRepetidoDe(documento));
  });

  it("os dados limpos para salvar guardam a banca e tiram só o membro em branco", () => {
    const limpos = limparDados({ ...documento.dados, banca: [...documento.dados.banca!, {}, { nome: "   " }] });
    expect(limpos.banca).toEqual(documento.dados.banca);
    expect(limpos.dataDeAprovacao).toEqual({ ano: 2026, mes: 11, dia: 30 });
  });

  it("a errata e as listas com linhas em branco também salvam e voltam (a tela só não as põe no PDF)", () => {
    const comBranco: Documento = naListaDoTrabalho({
      ...deAntes,
      abertura: abertura({ blocos: [{ tipo: "errata", referencia: [], linhas: [{ folha: "", linha: "", ondeSeLe: [], leiaSe: [] }] }, { tipo: "listaDeSiglas", itens: [{ termo: [], significado: [] }] }] }),
    }, apa.modelo);
    const lido = lerArquivo(escreverArquivo({ ...trabalho, documento: comBranco }));
    expect(lido.ok ? "" : lido.erro).toBe("");
    if (lido.ok) expect(aberturaDe(lido.trabalho.documento)).toEqual(aberturaDe(comBranco));
  });
});
