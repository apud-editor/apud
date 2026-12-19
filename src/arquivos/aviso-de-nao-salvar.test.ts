// R8b, linha 49 da lista final: o trabalho que não salva só dizia "Não salvo: tentando de novo", em letra pequena no
// pé. Agora, depois da terceira falha seguida, um aviso que não some sozinho, com o motivo quando se sabe qual é.

import { describe, expect, it } from "vitest";
import { AvisoDeNaoSalvar, FALHAS_ANTES_DO_AVISO, motivoDaFalha, textoDoAvisoDeNaoSalvar } from "./aviso-de-nao-salvar";
import type { SituacaoDoSalvamento } from "./salvamento";

const erro = (falhasSeguidas: number, mensagem = "não consegui salvar Relato.apud: o disco está cheio"): SituacaoDoSalvamento => ({ tipo: "erro", mensagem, falhasSeguidas });
const salvo: SituacaoDoSalvamento = { tipo: "salvo", quando: new Date() };
const salvando: SituacaoDoSalvamento = { tipo: "salvando" };

describe("o aviso de que o trabalho não está sendo salvo (R8b)", () => {
  it("as duas primeiras falhas ficam discretas; a terceira mostra o aviso, com o motivo", () => {
    const a = new AvisoDeNaoSalvar();
    expect(FALHAS_ANTES_DO_AVISO).toBe(3);
    expect(a.aoMudar(erro(1))).toBeNull();
    expect(a.aoMudar(salvando)).toBeNull();
    expect(a.aoMudar(erro(2))).toBeNull();
    expect(a.aoMudar(erro(3))).toEqual({ tipo: "mostrar", texto: "O trabalho não está sendo salvo. O disco está cheio." });
    expect(a.estaMostrado).toBe(true);
  });

  it("um aviso só, mesmo que falhe cem vezes; quando volta a salvar, ele sai sozinho", () => {
    const a = new AvisoDeNaoSalvar();
    a.aoMudar(erro(3));
    for (let n = 4; n <= 100; n++) expect(a.aoMudar(erro(n))).toBeNull();
    expect(a.aoMudar(salvando)).toBeNull();
    expect(a.aoMudar(salvo)).toEqual({ tipo: "tirar" });
    expect(a.estaMostrado).toBe(false);
    // Salvar de novo, sem aviso na tela, não faz nada.
    expect(a.aoMudar(salvo)).toBeNull();
  });

  it("fechado no ✕, só volta se parar de novo depois de ter salvado", () => {
    const a = new AvisoDeNaoSalvar();
    a.aoMudar(erro(3));
    a.aoSair(true);
    for (let n = 4; n <= 10; n++) expect(a.aoMudar(erro(n))).toBeNull();
    expect(a.aoMudar(salvo)).toBeNull();
    expect(a.aoMudar(erro(1))).toBeNull();
    expect(a.aoMudar(erro(3))).toMatchObject({ tipo: "mostrar" });
  });

  it("\"Tentar agora\" tira o aviso; se a gravação pedida falha, ele volta na hora", () => {
    const a = new AvisoDeNaoSalvar();
    a.aoMudar(erro(3));
    a.aoSair(false);
    expect(a.aoMudar(erro(4))).toMatchObject({ tipo: "mostrar" });
    // A falha da gravação pedida chega depois da situação: o aviso já está lá, e não aparece outro.
    expect(a.aoFalharAPedido(erro(4))).toBeNull();
  });

  it("a gravação pedida (Ctrl+S) que falha mostra o aviso já na primeira vez, mesmo depois do ✕", () => {
    const a = new AvisoDeNaoSalvar();
    expect(a.aoMudar(erro(1))).toBeNull();
    expect(a.aoFalharAPedido(erro(1))).toMatchObject({ tipo: "mostrar" });
    a.aoSair(true);
    expect(a.aoFalharAPedido(erro(2))).toMatchObject({ tipo: "mostrar" });
  });

  it("o texto que não abriria de novo tem a faixa própria: os dois avisos nunca aparecem juntos", () => {
    const a = new AvisoDeNaoSalvar();
    const naoAbriria: SituacaoDoSalvamento = { tipo: "erro", mensagem: "o texto não abriria de novo", naoAbriria: true, falhasSeguidas: 5 };
    expect(a.aoMudar(naoAbriria)).toBeNull();
    expect(a.aoFalharAPedido(naoAbriria)).toBeNull();
    a.aoMudar(erro(3));
    expect(a.aoMudar(naoAbriria)).toEqual({ tipo: "tirar" });
  });

  it("o motivo em palavras simples, quando o Apud sabe qual é", () => {
    expect(motivoDaFalha("não consegui salvar Relato.apud: o arquivo está marcado como “Somente leitura”")).toBe("O arquivo está marcado como “Somente leitura”.");
    expect(motivoDaFalha("o arquivo Relato.apud não está mais na pasta (foi apagado ou renomeado?)")).toMatch(/^O arquivo não está mais na pasta/);
    expect(motivoDaFalha("não consegui salvar Relato.apud: o arquivo está aberto em outro programa, como o Word")).toBe("O arquivo está aberto em outro programa.");
    expect(motivoDaFalha("não consegui salvar Relato.apud: o Windows não deu permissão (o arquivo pode estar aberto em outro programa)")).toBe("O Windows não deu permissão para gravar o arquivo.");
    expect(motivoDaFalha("não consegui guardar uma cópia do arquivo de antes (o disco está cheio), e só gravo por cima dele depois de guardá-la")).toMatch(/cópia do arquivo de antes da conversão/);
    expect(motivoDaFalha("Failed to execute 'setItem' on 'Storage': Setting the value exceeded the quota.")).toBe("O disco está cheio.");
    // Sem motivo conhecido, só o título: nada de mensagem técnica no aviso.
    expect(motivoDaFalha("Access is denied. (os error 5)")).toBeNull();
    expect(textoDoAvisoDeNaoSalvar("Access is denied. (os error 5)")).toBe("O trabalho não está sendo salvo.");
  });
});
