// Paridade entre as normas (29/11/2026): um modelo (ABNT, APA, o de uma
// faculdade ou um que a própria pessoa fizer) é só um ponto de partida. Tudo o
// que dá para pôr, arrumar e ver no PDF numa norma dá também em qualquer outra.
// Estes testes passam por todos os modelos, inclusive um "da pessoa" que
// desliga tudo, para que nenhum modelo futuro volte a esconder ou bloquear algo.

import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { imagemDoDisco, mapearImagens, modeloComEstiloDoZotero, modeloDaUniversidadeComLogo, PASTA_TESTES } from "../../scripts/prova-lib";
import { escreverArquivoDeModelo } from "../modelos/arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { elementosDaAbertura, pedidoNoModelo, tituloRepetido } from "../forma/abertura";
import { camposDaFolha, elementoDaPeca, valorDaPeca } from "../forma/pecas";
import { elemento as definicaoDoElemento } from "../modelos/elementos";
import { CAMPOS_DAS_PECAS, documentoVazio, FOLHAS_EM_FAIXAS, ORDEM_DA_ABERTURA, TIPOS_SOLTOS_DA_ABERTURA, type BlocoDaAbertura, type TipoDaAbertura } from "../documento/modelo";
import { opcoesDeAdicionar, notaDaNorma } from "../telas/abertura";
import { aberturaVazia } from "../documento/modelo";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });

/** Um modelo feito pela pessoa, que herda da APA e diz "não" a todos os elementos da Abertura que a APA pede. */
const MODELO_DA_PESSOA = `modelo: Meu modelo
herda de: APA 7, revisão 12
revisão: 1
data da revisão: 29/11/2026
nota da revisão: Um modelo de teste que não pede nada na Abertura.

== Abertura › Página de título ==
existe: não | teste

== Abertura › Resumo ==
existe: não | teste
`;

/**
 * Um modelo da pessoa num arquivo .apudmodelo (4a-2), em mais um nível (vem
 * do "Meu modelo", pelo código) e com as citações da ABNT (a peça trocável).
 */
const REVISTA_DA_PESSOA = JSON.stringify({
  formato: "apud-modelo",
  versao: 1,
  modelo: {
    id: "m-0a1b2c3d4e5f",
    nome: "Revista da pessoa",
    revisao: 1,
    dataDaRevisao: "01/12/2026",
    notaDaRevisao: "Teste da 4a-2.",
    herdaDe: { id: "meu-modelo", nome: "Meu modelo", revisao: 1 },
    citacoesDe: { id: "abnt", nome: "ABNT", versao: "2025", revisao: 21 },
    valores: { texto: { fonte: { valor: "Arial", origem: "teste" } } },
    atalhos: {},
  },
});

/** Um modelo da pessoa com um estilo importado (4a-3): a forma da APA, a lista da Revista Brasileira de Ciências do Esporte. */
const REVISTA_COM_ESTILO_IMPORTADO = modeloComEstiloDoZotero("apa.txt", "dependentes/revista-brasileira-de-ciencias-do-esporte.csl", "elsevier-vancouver-author-date.csl").arquivo;

function modelos(): Array<[string, ModeloResolvido]> {
  const ler = (pasta: string): Arquivo[] =>
    readdirSync(pasta)
      .filter((n) => n.endsWith(".txt"))
      .map((nome) => ({ nome, conteudo: readFileSync(join(pasta, nome), "utf8") }));
  const arquivos = [...ler(join(raiz, "modelos")), ...ler(join(raiz, "modelos", "exemplos")), { nome: "meu-modelo.txt", conteudo: MODELO_DA_PESSOA }];
  const resultados = conferirModelos(arquivos, [
    { nome: "revista-da-pessoa.apudmodelo", conteudo: REVISTA_DA_PESSOA },
    // 4a-3: um modelo da pessoa com o estilo de uma revista brasileira importado do Zotero (dependente, com o pai).
    { nome: "revista-com-estilo-importado.apudmodelo", conteudo: REVISTA_COM_ESTILO_IMPORTADO },
    // 4a-4: um modelo da pessoa com os dados da instituição e a logo no alto da capa.
    { nome: "universidade-com-logo.apudmodelo", conteudo: escreverArquivoDeModelo(modeloDaUniversidadeComLogo()) },
  ]);
  return resultados.map((r) => {
    if (!r.resolvido) throw new Error(`${r.arquivo}: ${JSON.stringify(r.mensagens)}`);
    return [r.arquivo, r.resolvido] as [string, ModeloResolvido];
  });
}

const TODOS = modelos();

/** Um bloco de cada tipo da Abertura, com texto (os vazios não saem no PDF). */
const umDeCada = (): BlocoDaAbertura[] =>
  ORDEM_DA_ABERTURA.map((tipo): BlocoDaAbertura => {
    const p = (t: string) => [[{ texto: t }]];
    switch (tipo) {
      case "dedicatoria":
        return { tipo, paragrafos: p("À minha família.") };
      case "agradecimentos":
        return { tipo, paragrafos: p("Obrigada a todos.") };
      case "epigrafe":
        return { tipo, paragrafos: p("Uma frase."), autoria: "Rubem Alves" };
      case "resumo":
        return { tipo, idioma: "pt-BR", trechos: [{ texto: "Este trabalho relata." }], palavrasChave: ["acolhimento"] };
      case "fichaCatalografica":
        return { tipo };
      // Etapa 3j.
      case "errata":
        return { tipo, referencia: [{ texto: "SOUZA, Ana. O acolhimento. 2026. TCC." }], linhas: [{ folha: "16", linha: "10", ondeSeLe: [{ texto: "acolhimeto" }], leiaSe: [{ texto: "acolhimento" }] }] };
      case "listaDeSiglas":
        return { tipo, itens: [{ termo: [{ texto: "CAPS" }], significado: [{ texto: "Centro de Atenção Psicossocial" }] }] };
      case "listaDeSimbolos":
        return { tipo, itens: [{ termo: [{ texto: "%" }], significado: [{ texto: "Porcentagem" }] }] };
      default:
        return { tipo } as BlocoDaAbertura;
    }
  });

function documentoComTudo(): DocumentoDeAntes {
  const figura = imagemDoDisco(join(PASTA_TESTES, "trabalho-de-teste", "fluxo-acolhimento.png"), "fluxo.png");
  return {
    ...documentoVazio(),
    dados: {
      ...documentoVazio().dados,
      titulo: "O acolhimento",
      autores: ["Ana Souza"],
      instituicao: "Universidade do Vale",
      curso: "Psicologia",
      cidade: "Itajaí",
      ano: 2026,
      orientador: "Maria Lima",
      banca: [{ orientador: true, titulacao: "Profa. Dra.", instituicao: "Universidade do Vale" }, { nome: "João Reis", titulacao: "Prof. Me.", funcao: "Membro externo" }],
    },
    abertura: { ...aberturaVazia(), blocos: umDeCada() },
    imagens: [figura],
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      { tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] },
      { tipo: "figura", id: "f1", imagem: figura.id, largura: 50, titulo: [{ texto: "Fluxo" }], fonte: [{ texto: "A autora" }] },
      { tipo: "tabela", id: "t1", titulo: [{ texto: "Dados" }], fonte: [{ texto: "A autora" }], linhas: [[[{ texto: "A" }], [{ texto: "B" }]], [[{ texto: "1" }], [{ texto: "2" }]]], cabecalho: 1 },
    ],
  } as DocumentoDeAntes;
}

describe("paridade entre as normas: todo modelo oferece tudo", () => {
  it("há os modelos de sempre e o da pessoa", () => {
    expect(TODOS.map(([n]) => n).sort()).toEqual([
      "abnt-com-citacoes-da-apa.txt",
      "abnt-universidade-exemplo.txt",
      "abnt.txt",
      "apa.txt",
      "em-branco.txt",
      "meu-modelo.txt",
      "revista-com-estilo-importado.apudmodelo",
      "revista-da-pessoa.apudmodelo",
      "universidade-com-logo.apudmodelo",
    ]);
  });

  for (const [nome, modelo] of TODOS) {
    describe(nome, () => {
      it("“+ Adicionar à abertura” oferece todos os elementos da Abertura, e só marca (não esconde) o que o modelo não pede", () => {
        const opcoes = opcoesDeAdicionar(aberturaVazia(), modelo);
        const tipos = new Set(opcoes.map((o) => o.tipo));
        for (const t of ORDEM_DA_ABERTURA) expect(tipos.has(t), t).toBe(true);
        for (const t of TIPOS_SOLTOS_DA_ABERTURA) expect(tipos.has(t), t).toBe(true);
        // O bloco solto (a página em branco, 3n-1b) é da pessoa: nunca vem marcado.
        for (const o of opcoes) expect(o.naoPedido).toBe(!TIPOS_SOLTOS_DA_ABERTURA.includes(o.tipo as never) && !pedidoNoModelo(modelo)(o.tipo));
      });

      it("o que está na Abertura sai no PDF, inteiro: tirar qualquer elemento muda o código", () => {
        const doc = documentoComTudo();
        const naLista = (d: DocumentoDeAntes) => naListaDoTrabalho(d, modelo);
        expect(elementosDaAbertura(naLista(doc), modelo).map((e) => e.tipo)).toEqual([...ORDEM_DA_ABERTURA]);
        // Sem citações: o estilo das referências não entra.
        const inteiro = documentoParaTypst(naLista(doc), modelo, {});
        mapearImagens(compilador, naLista(doc), undefined, modelo);
        const r = compilador.compile({ mainFileContent: inteiro });
        if (!r.result) r.printDiagnostics();
        expect(r.result, "o PDF com tudo na Abertura monta").toBeTruthy();
        for (const tipo of ORDEM_DA_ABERTURA) {
          const sem = { ...doc, abertura: { ...doc.abertura, blocos: doc.abertura.blocos.filter((b) => b.tipo !== (tipo as TipoDaAbertura)) } };
          expect(documentoParaTypst(naLista(sem), modelo, {}), `sem ${tipo}`).not.toBe(inteiro);
        }
      });

      it("a nota discreta só aparece no que o modelo não pede", () => {
        for (const b of umDeCada()) expect(notaDaNorma(b, modelo, "X") === null).toBe(!!pedidoNoModelo(modelo)(b.tipo));
      });

      it("as folhas em faixas oferecem todas as peças, e cada peça tem forma (posição) em cada folha", () => {
        expect([...FOLHAS_EM_FAIXAS]).toEqual(["capa", "folhaDeRosto", "paginaDeTitulo", "folhaDeAprovacao"]);
        for (const folha of FOLHAS_EM_FAIXAS) {
          expect(camposDaFolha(folha)).toEqual(CAMPOS_DAS_PECAS);
          for (const campo of CAMPOS_DAS_PECAS) {
            const peca = { tipo: "dado" as const, campo };
            expect(definicaoDoElemento(elementoDaPeca(peca, folha)), `${folha} › ${campo}`).toBeTruthy();
            expect(valorDaPeca(modelo, peca, "posição", folha)?.texto, `${folha} › ${campo}`).toBeTruthy();
          }
        }
      });

      it("o título repetido no começo do texto: o “só este” liga e desliga em qualquer modelo (etapa 3j)", () => {
        // Sem a página de título: no alto do texto (a ABNT, R8f), ela já mostra o título, e o título repetido não sai.
        const comTudo = documentoComTudo();
        const doc = { ...comTudo, abertura: { ...comTudo.abertura, blocos: comTudo.abertura.blocos.filter((b) => b.tipo !== "paginaDeTitulo") } };
        const comSoEste = (valor: "sim" | "não") => naListaDoTrabalho({ ...doc, tituloRepetido: { excecoes: { "repetir no começo do texto": valor } } }, modelo);
        expect(tituloRepetido(modelo, comSoEste("sim"))?.sai).toBe(true);
        expect(tituloRepetido(modelo, comSoEste("não"))?.sai ?? false).toBe(false);
        expect(documentoParaTypst(comSoEste("sim"), modelo, {})).not.toBe(documentoParaTypst(comSoEste("não"), modelo, {}));
      });
    });
  }
});
