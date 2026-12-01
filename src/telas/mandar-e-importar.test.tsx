// Parte 4b-3: mandar o arquivo de um modelo e importar um que alguém mandou.
// As contas são da 4a-4; aqui, o que a galeria faz com elas.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { PastaDeModelos } from "../arquivos/armazenamento";
import { escreverArquivoDeModelo, lerArquivoDeModelo, modeloAPartirDe, novaRevisao } from "../modelos/arquivo-de-modelo";
import { conferirModelos, type Arquivo } from "../modelos/conferir";
import { arquivoParaMandar, conferirModelosDaPessoa } from "../modelos/da-pessoa";
import { importarModelo } from "../modelos/importar";
import JanelaDeImportar from "./JanelaDeImportar";
import JanelaOModeloMudou from "./JanelaOModeloMudou";
import { avisoDeImportado, avisoDeMandado, ehArquivoDeModelo, mandarModelo, planoDaImportacao, resumoDoPlano } from "./mandar-e-importar";
import { oQueMudou } from "../modelos/mudou";
import type { ValorNoModelo } from "../modelos/tipos";

const raiz = join(import.meta.dirname, "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const abnt = carregarModelo("abnt.txt");
const arquivoDe = (m: ReturnType<typeof modeloAPartirDe>, i = 0): Arquivo => ({ nome: `${i}.apudmodelo`, conteudo: escreverArquivoDeModelo(m) });

const universidade = modeloAPartirDe(abnt, "ABNT – Universidade Y", { codigo: "m-111111111111", data: "01/12/2026" });
const todosDaPessoa = conferirModelosDaPessoa(doApud, [arquivoDe(universidade)]);
const curso = modeloAPartirDe(todosDaPessoa[0].resolvido!, "Curso de Psicologia", { codigo: "m-222222222222", data: "01/12/2026" });
const daPessoa = conferirModelosDaPessoa(doApud, [arquivoDe(universidade, 0), arquivoDe(curso, 1)]);

const naPastaVazia = { arquivos: [] as Arquivo[] };

describe("mandar o arquivo de um modelo", () => {
  it("pede a janela do Windows com o nome do modelo e leva os modelos de cima", async () => {
    let pedido: { nome: string; texto: string } | undefined;
    const pasta: Pick<PastaDeModelos, "mandar"> = {
      mandar: async (nome, texto) => {
        pedido = { nome, texto };
        return `C:\\Documentos\\${nome}`;
      },
    };
    const feito = await mandarModelo(daPessoa[1], daPessoa, pasta);
    expect(pedido?.nome).toBe("Curso de Psicologia.apudmodelo");
    expect(feito).toEqual({ onde: "C:\\Documentos\\Curso de Psicologia.apudmodelo", juntos: ["ABNT – Universidade Y"] });
    // O arquivo mandado é o mesmo que o Apud sabe ler.
    expect(pedido!.texto).toBe(arquivoParaMandar(curso, daPessoa));
    expect(lerArquivoDeModelo(pedido!.texto).ok).toBe(true);
    expect(avisoDeMandado("Curso de Psicologia", feito!)).toBe(
      "O arquivo do modelo “Curso de Psicologia” foi salvo em C:\\Documentos\\Curso de Psicologia.apudmodelo. Foi junto o modelo “ABNT – Universidade Y”, de onde ele vem.",
    );
  });

  it("um modelo feito direto de um do Apud vai sozinho, e a pessoa que cancela a janela não vê aviso", async () => {
    const feito = await mandarModelo(daPessoa[0], daPessoa, { mandar: async (nome) => `Downloads/${nome}` });
    expect(feito?.juntos).toEqual([]);
    expect(avisoDeMandado("ABNT – Universidade Y", feito!)).toBe("O arquivo do modelo “ABNT – Universidade Y” foi salvo em Downloads/ABNT – Universidade Y.apudmodelo.");
    expect(await mandarModelo(daPessoa[0], daPessoa, { mandar: async () => null })).toBeNull();
  });

  it("um modelo que não pôde ser lido não é mandado", async () => {
    const estragado = { ...daPessoa[0], resolvido: undefined };
    await expect(mandarModelo(estragado, daPessoa, { mandar: async () => "x" })).rejects.toThrow("não pôde ser lido");
  });
});

describe("importar o arquivo que alguém mandou", () => {
  const texto = arquivoParaMandar(curso, daPessoa);

  it("só arquivos .apudmodelo, sem ligar para maiúsculas", () => {
    expect(ehArquivoDeModelo("Revista X.apudmodelo")).toBe(true);
    expect(ehArquivoDeModelo("REVISTA.APUDMODELO")).toBe(true);
    expect(ehArquivoDeModelo("Trabalho.apud")).toBe(false);
    expect(ehArquivoDeModelo("modelo.docx")).toBe(false);
  });

  it("numa pasta vazia, entram o modelo e o de cima, e o aviso conta quais", () => {
    const r = planoDaImportacao(texto, doApud, naPastaVazia, true);
    if (!r.ok) throw new Error(r.erro);
    expect(resumoDoPlano(r.plano)).toEqual({ nome: "Curso de Psicologia", entram: ["ABNT – Universidade Y", "Curso de Psicologia"], atualizam: [], jaTem: [], nadaMuda: false });
    expect(avisoDeImportado(r.plano)).toBe("“ABNT – Universidade Y”, “Curso de Psicologia” entraram nos seus modelos.");
  });

  it("quem já tem os dois, iguais: nada muda", () => {
    const r = planoDaImportacao(texto, doApud, { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] }, true);
    if (!r.ok) throw new Error(r.erro);
    expect(resumoDoPlano(r.plano).nadaMuda).toBe(true);
    expect(avisoDeImportado(r.plano)).toBe("Você já tinha o modelo “Curso de Psicologia”, igual a este: nada mudou.");
  });

  it("o recebido é mais novo: atualiza o da pessoa, ou entra como cópia se ela preferir", () => {
    const fonte: ValorNoModelo = { valor: { tipo: "texto", valor: "Arial" }, texto: "Arial", origem: "Normas da revista", situacao: { tipo: "ajustavel" }, de: "Curso de Psicologia" };
    const maisNovo = novaRevisao({ ...curso, diferencas: new Map([["texto", new Map([["fonte", fonte]])]]) }, "O curso pede Arial.");
    const recebido = arquivoParaMandar(maisNovo, conferirModelosDaPessoa(doApud, [arquivoDe(universidade, 0), arquivoDe(maisNovo, 1)]));
    const pasta = { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] };

    const atualiza = planoDaImportacao(recebido, doApud, pasta, true);
    if (!atualiza.ok) throw new Error(atualiza.erro);
    expect(atualiza.plano.atualiza).toBe(true);
    expect(resumoDoPlano(atualiza.plano).atualizam).toEqual([{ nome: "Curso de Psicologia", de: 1, para: 2 }]);
    expect(avisoDeImportado(atualiza.plano)).toBe("“Curso de Psicologia” passou para a revisão 2.");

    const copia = planoDaImportacao(recebido, doApud, pasta, false);
    if (!copia.ok) throw new Error(copia.erro);
    expect(resumoDoPlano(copia.plano).entram).toEqual(["Curso de Psicologia (recebido)"]);
    expect(resumoDoPlano(copia.plano).atualizam).toEqual([]);
  });

  it("um arquivo estragado volta com o motivo, sem gravar nada", () => {
    const r = planoDaImportacao("{ quebrado", doApud, naPastaVazia, true);
    expect(r).toEqual({ ok: false, erro: "não deu para importar o modelo: o arquivo do modelo está estragado (o texto está incompleto ou foi alterado)." });
  });

  it("depois de importar, a pasta tem os modelos prontos para usar", async () => {
    const r = planoDaImportacao(texto, doApud, naPastaVazia, true);
    if (!r.ok) throw new Error(r.erro);
    const arquivos = new Map<string, string>();
    const gravados = await importarModelo(r.plano, {
      criar: async (nome, conteudo) => {
        arquivos.set(`${nome}.apudmodelo`, conteudo);
        return `${nome}.apudmodelo`;
      },
      salvar: async () => {},
    });
    expect(gravados).toEqual(["ABNT – Universidade Y.apudmodelo", "Curso de Psicologia.apudmodelo"]);
    const conferidos = conferirModelosDaPessoa(doApud, [...arquivos].map(([nome, conteudo]) => ({ nome, conteudo })));
    expect(conferidos.every((c) => c.resolvido)).toBe(true);
  });
});

describe("as janelas", () => {
  const html = (e: React.ReactElement) => renderToStaticMarkup(e);

  it("importar: diz o que entra, mostra a pergunta quando há um modelo mais velho e os avisos", () => {
    const r = planoDaImportacao(arquivoParaMandar(curso, daPessoa), doApud, naPastaVazia, true);
    if (!r.ok) throw new Error(r.erro);
    const s = html(<JanelaDeImportar arquivo="Curso.apudmodelo" plano={r.plano} planoSeAtualizar={r.plano} atualizar aoMudarAtualizar={() => {}} aoImportar={async () => {}} aoCancelar={() => {}} />);
    expect(s).toContain("Importar o modelo “Curso de Psicologia”");
    expect(s).toContain("Curso.apudmodelo");
    expect(s).toContain("Vão entrar nos seus modelos");
    expect(s).not.toContain("revisão mais velha");
    expect(s).toContain("Importar</button>");
  });

  it("importar: com \"guardar como cópia\" marcado, a pergunta continua na janela (dá para voltar atrás)", () => {
    const fonte: ValorNoModelo = { valor: { tipo: "texto", valor: "Arial" }, texto: "Arial", origem: "Normas da revista", situacao: { tipo: "ajustavel" }, de: "Curso de Psicologia" };
    const maisNovo = novaRevisao({ ...curso, diferencas: new Map([["texto", new Map([["fonte", fonte]])]]) }, "O curso pede Arial.");
    const recebido = arquivoParaMandar(maisNovo, conferirModelosDaPessoa(doApud, [arquivoDe(universidade, 0), arquivoDe(maisNovo, 1)]));
    const pasta = { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] };
    const copia = planoDaImportacao(recebido, doApud, pasta, false);
    const seAtualizar = planoDaImportacao(recebido, doApud, pasta, true);
    if (!copia.ok || !seAtualizar.ok) throw new Error("plano");
    expect(copia.plano.atualiza).toBe(false);
    const s = html(<JanelaDeImportar arquivo="Curso.apudmodelo" plano={copia.plano} planoSeAtualizar={seAtualizar.plano} atualizar={false} aoMudarAtualizar={() => {}} aoImportar={async () => {}} aoCancelar={() => {}} />);
    expect(s).toContain("numa revisão mais velha");
    expect(s).toContain("revisão 1 → 2");
    expect(s).toContain("Curso de Psicologia (recebido)");
  });

  it("importar, quando nada muda: só o botão Fechar", () => {
    const r = planoDaImportacao(arquivoParaMandar(curso, daPessoa), doApud, { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] }, true);
    if (!r.ok) throw new Error(r.erro);
    const s = html(<JanelaDeImportar arquivo="Curso.apudmodelo" plano={r.plano} planoSeAtualizar={r.plano} atualizar aoMudarAtualizar={() => {}} aoImportar={async () => {}} aoCancelar={() => {}} />);
    expect(s).toContain("Fechar</button>");
    expect(s).not.toContain("Importar</button>");
    expect(s).toContain("nada muda na sua pasta");
  });

  it("o modelo mudou: uma linha por mudança, com a caixa marcada, os botões e a nota da revisão", () => {
    const arquivosNovos = doApud.map((a) =>
      a.nome === "apa.txt"
        ? { ...a, conteudo: a.conteudo.replace(/^revisão: (\d+)$/m, (_, n) => `revisão: ${Number(n) + 1}`).replace(/^fonte e tamanho: Times New Roman 12 pt( +\|)/m, "fonte e tamanho: Arial 11 pt$1") }
        : a,
    );
    const mudou = oQueMudou(carregarModelo("apa.txt"), resolvidoDe(arquivosNovos, "APA"))!;
    const s = html(<JanelaOModeloMudou nomeDoModelo="APA" mudou={mudou} aoAplicar={() => {}} aoAdiar={() => {}} />);
    expect(s).toContain("O modelo “APA” mudou");
    expect(s).toContain("Texto › fonte e tamanho");
    expect(s).toContain("Arial");
    expect(s).toContain("checked");
    for (const botao of ["Agora não", "Recusar todas", "Aplicar as marcadas"]) expect(s).toContain(botao);
  });
});

function resolvidoDe(arquivos: Arquivo[], nome: string) {
  const r = conferirModelos(arquivos).find((x) => x.resolvido?.identificacao.nome === nome);
  if (!r?.resolvido) throw new Error(`o modelo ${nome} não confere`);
  return r.resolvido;
}
