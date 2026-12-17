// @vitest-environment jsdom
// A janela de importar um modelo (R6h, pendência 28; antes, JanelaDeImportar.tsx da parte 4b-3): o que entra, a pergunta
// quando a pessoa já tem o modelo numa revisão mais velha, e só "Fechar" quando nada muda. As contas são testadas em
// mandar-e-importar.test.tsx.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { carregarModelo } from "../../../scripts/prova-lib";
import { escreverArquivoDeModelo, modeloAPartirDe, novaRevisao } from "../../modelos/arquivo-de-modelo";
import type { Arquivo } from "../../modelos/conferir";
import { arquivoParaMandar, conferirModelosDaPessoa } from "../../modelos/da-pessoa";
import type { ValorNoModelo } from "../../modelos/tipos";
import { montagem } from "../../pecas/montar-no-teste";
import { planoDaImportacao } from "../mandar-e-importar";
import { JanelaDeImportarModelo } from "./JanelaDeImportarModelo";

const raiz = join(import.meta.dirname, "..", "..", "..");
const doApud: Arquivo[] = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const abnt = carregarModelo("abnt.txt");
const arquivoDe = (m: ReturnType<typeof modeloAPartirDe>, i = 0): Arquivo => ({ nome: `${i}.apudmodelo`, conteudo: escreverArquivoDeModelo(m) });

const universidade = modeloAPartirDe(abnt, "ABNT – Universidade Y", { codigo: "m-111111111111", data: "01/12/2026" });
const curso = modeloAPartirDe(conferirModelosDaPessoa(doApud, [arquivoDe(universidade)])[0].resolvido!, "Curso de Psicologia", { codigo: "m-222222222222", data: "01/12/2026" });
const daPessoa = conferirModelosDaPessoa(doApud, [arquivoDe(universidade, 0), arquivoDe(curso, 1)]);

const janela = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
const botoes = () => Array.from(janela().querySelectorAll("button")).map((b) => b.textContent?.trim());

describe("a janela de importar um modelo", () => {
  const m = montagem();

  it("diz o nome, o arquivo e o que entra; Cancelar e Importar", async () => {
    const r = planoDaImportacao(arquivoParaMandar(curso, daPessoa), doApud, { arquivos: [] }, true);
    if (!r.ok) throw new Error(r.erro);
    const aoImportar = vi.fn(async () => {});
    await m.desenhar(<JanelaDeImportarModelo arquivo="Curso.apudmodelo" plano={r.plano} planoSeAtualizar={r.plano} atualizar aoMudarAtualizar={() => {}} aoImportar={aoImportar} aoCancelar={() => {}} />);
    expect(janela().textContent).toContain("Importar o modelo “Curso de Psicologia”");
    expect(janela().textContent).toContain("Curso.apudmodelo");
    expect(janela().textContent).toContain("Entram nos seus modelos");
    expect(Array.from(janela().querySelectorAll(".tm-importar__lista li")).map((li) => li.textContent)).toEqual(["ABNT – Universidade Y", "Curso de Psicologia"]);
    expect(janela().textContent).not.toContain("revisão mais velha");
    expect(botoes()).toEqual(expect.arrayContaining(["Cancelar", "Importar"]));
    await m.clicar(Array.from(janela().querySelectorAll("button")).find((b) => b.textContent === "Importar")!);
    expect(aoImportar).toHaveBeenCalledTimes(1);
  });

  it("com um modelo mais velho, pergunta; a escolha \"cópia\" não some com a pergunta e mostra o nome com “(recebido)”", async () => {
    const fonte: ValorNoModelo = { valor: { tipo: "texto", valor: "Arial" }, texto: "Arial", origem: "Normas da revista", situacao: { tipo: "ajustavel" }, de: "Curso de Psicologia" };
    const maisNovo = novaRevisao({ ...curso, diferencas: new Map([["texto", new Map([["fonte", fonte]])]]) }, "O curso pede Arial.");
    const recebido = arquivoParaMandar(maisNovo, conferirModelosDaPessoa(doApud, [arquivoDe(universidade, 0), arquivoDe(maisNovo, 1)]));
    const pasta = { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] };
    const copia = planoDaImportacao(recebido, doApud, pasta, false);
    const seAtualizar = planoDaImportacao(recebido, doApud, pasta, true);
    if (!copia.ok || !seAtualizar.ok) throw new Error("plano");
    const aoMudar = vi.fn();
    await m.desenhar(<JanelaDeImportarModelo arquivo="Curso.apudmodelo" plano={copia.plano} planoSeAtualizar={seAtualizar.plano} atualizar={false} aoMudarAtualizar={aoMudar} aoImportar={async () => {}} aoCancelar={() => {}} />);
    expect(janela().textContent).toContain("Você já tem este modelo, numa revisão mais velha");
    expect(janela().textContent).toContain("Curso de Psicologia: revisão 1 → 2");
    expect(janela().textContent).toContain("Curso de Psicologia (recebido)");
    const atualizar = Array.from(janela().querySelectorAll<HTMLElement>('[role="radio"], input[type="radio"]')).find((r) => (r.closest("label") ?? r).textContent?.includes("Atualizar o meu"))!;
    await m.clicar(atualizar);
    expect(aoMudar).toHaveBeenCalledWith(true);
  });

  it("quando nada muda: diz isso e só tem o botão Fechar", async () => {
    const r = planoDaImportacao(arquivoParaMandar(curso, daPessoa), doApud, { arquivos: [arquivoDe(universidade, 0), arquivoDe(curso, 1)] }, true);
    if (!r.ok) throw new Error(r.erro);
    await m.desenhar(<JanelaDeImportarModelo arquivo="Curso.apudmodelo" plano={r.plano} planoSeAtualizar={r.plano} atualizar aoMudarAtualizar={() => {}} aoImportar={async () => {}} aoCancelar={() => {}} />);
    expect(janela().textContent).toContain("Você já tem este modelo, igual a este.");
    expect(botoes()).toContain("Fechar");
    expect(botoes()).not.toContain("Importar");
  });

  it("um erro ao gravar fica escrito na janela, e ela continua aberta", async () => {
    const r = planoDaImportacao(arquivoParaMandar(curso, daPessoa), doApud, { arquivos: [] }, true);
    if (!r.ok) throw new Error(r.erro);
    await m.desenhar(
      <JanelaDeImportarModelo
        arquivo="Curso.apudmodelo"
        plano={r.plano}
        planoSeAtualizar={r.plano}
        atualizar
        aoMudarAtualizar={() => {}}
        aoImportar={async () => {
          throw new Error("A pasta não deixou gravar.");
        }}
        aoCancelar={() => {}}
      />,
    );
    await m.clicar(Array.from(janela().querySelectorAll("button")).find((b) => b.textContent === "Importar")!);
    expect(janela().querySelector('[role="alert"]')?.textContent).toBe("A pasta não deixou gravar.");
  });
});
