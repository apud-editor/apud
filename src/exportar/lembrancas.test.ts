import { describe, expect, it } from "vitest";
import { CHAVE_DAS_EXPORTACOES, lembrancaDeExportarMovida, lembrarExportado, lerLembrancaDeExportar, nomeDoCaminho, pastaDoCaminho } from "./lembrancas";
import { lembrancaMovida } from "../telas/trabalhos/lembrancas";

const armazem = () => {
  const dados = new Map<string, string>();
  return { dados, getItem: (c: string) => dados.get(c) ?? null, setItem: (c: string, v: string) => void dados.set(c, v) };
};

describe("o que o Exportar lembra (M-54, pendência 10)", () => {
  it("na primeira vez não lembra nada", () => {
    expect(lerLembrancaDeExportar("Relato.apud", armazem())).toEqual({ ultimo: {} });
  });

  it("guarda a pasta e o último arquivo de cada formato, por trabalho", () => {
    const a = armazem();
    lembrarExportado("Relato.apud", "pdf", "C:\\Users\\Maria\\Documents\\Relato.pdf", 1000, a);
    lembrarExportado("Relato.apud", "docx", "D:\\Entregas\\Relato.docx", 2000, a);
    lembrarExportado("Outro.apud", "md", "C:\\Teste\\Outro.md", 3000, a);
    expect(lerLembrancaDeExportar("Relato.apud", a)).toEqual({
      pasta: "D:\\Entregas",
      ultimo: { pdf: { caminho: "C:\\Users\\Maria\\Documents\\Relato.pdf", quando: 1000 }, docx: { caminho: "D:\\Entregas\\Relato.docx", quando: 2000 } },
    });
    expect(lerLembrancaDeExportar("Outro.apud", a).pasta).toBe("C:\\Teste");
  });

  it("exportar de novo no mesmo formato troca o último daquele formato e deixa os outros", () => {
    const a = armazem();
    lembrarExportado("Relato.apud", "pdf", "C:\\A\\um.pdf", 1, a);
    lembrarExportado("Relato.apud", "docx", "C:\\A\\um.docx", 2, a);
    lembrarExportado("Relato.apud", "pdf", "C:\\B\\dois.pdf", 3, a);
    const l = lerLembrancaDeExportar("Relato.apud", a);
    expect(l.ultimo.pdf?.caminho).toBe("C:\\B\\dois.pdf");
    expect(l.ultimo.docx?.caminho).toBe("C:\\A\\um.docx");
    expect(l.pasta).toBe("C:\\B");
  });

  it("não vai para dentro do .apud: só a chave do programa muda", () => {
    const a = armazem();
    lembrarExportado("Relato.apud", "pdf", "C:\\A\\um.pdf", 1, a);
    expect([...a.dados.keys()]).toEqual([CHAVE_DAS_EXPORTACOES]);
  });

  it("o que está torto no armazenamento é ignorado, sem quebrar", () => {
    const a = armazem();
    a.dados.set(CHAVE_DAS_EXPORTACOES, "isto não é json");
    expect(lerLembrancaDeExportar("Relato.apud", a)).toEqual({ ultimo: {} });
    a.dados.set(CHAVE_DAS_EXPORTACOES, JSON.stringify({ "Relato.apud": { pasta: 3, ultimo: { pdf: { caminho: "", quando: "x" }, zip: { caminho: "a", quando: 1 } } } }));
    expect(lerLembrancaDeExportar("Relato.apud", a)).toEqual({ ultimo: {} });
  });

  it("separa a pasta e o nome do caminho do Windows e do de outros sistemas", () => {
    expect(pastaDoCaminho("C:\\Users\\Maria\\Relato.pdf")).toBe("C:\\Users\\Maria");
    expect(pastaDoCaminho("/home/maria/Relato.pdf")).toBe("/home/maria");
    expect(pastaDoCaminho("Relato.pdf")).toBe("");
    expect(nomeDoCaminho("C:\\Users\\Maria\\Relato.pdf")).toBe("Relato.pdf");
    expect(nomeDoCaminho("/home/maria/Relato.pdf")).toBe("Relato.pdf");
    expect(nomeDoCaminho("Relato.pdf")).toBe("Relato.pdf");
  });

  it("renomear ou mover o trabalho leva a lembrança junto", () => {
    const a = armazem();
    lembrarExportado("Relato.apud", "pdf", "C:\\A\\um.pdf", 1, a);
    lembrancaDeExportarMovida("Relato.apud", "TCC/Relato.apud", a);
    expect(lerLembrancaDeExportar("Relato.apud", a)).toEqual({ ultimo: {} });
    expect(lerLembrancaDeExportar("TCC/Relato.apud", a).ultimo.pdf?.caminho).toBe("C:\\A\\um.pdf");
  });

  it("a lembrança que a tela Trabalhos move (renomear, mover de pasta) leva a do Exportar", () => {
    const a = armazem();
    lembrarExportado("Relato.apud", "docx", "C:\\A\\um.docx", 1, a);
    lembrancaMovida("Relato.apud", "Novo nome.apud", a);
    expect(lerLembrancaDeExportar("Novo nome.apud", a).ultimo.docx?.caminho).toBe("C:\\A\\um.docx");
    expect(lerLembrancaDeExportar("Relato.apud", a).ultimo).toEqual({});
  });
});
