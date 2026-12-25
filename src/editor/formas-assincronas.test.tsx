// @vitest-environment jsdom
// R19c (achado da revisão): num estilo importado a prévia chega depois. Ao trocar de obra, cada botão fica com o texto que
// era da forma dele, e não com o da posição (a obra com nome conhecido tem um botão a mais, antes de "só o ano").

import { act } from "react";
import { describe, expect, it } from "vitest";
import type { CitacaoMontada } from "../citacoes/motor";
import type { Citacao, Referencia } from "../documento/modelo";
import { montagem } from "../pecas/montar-no-teste";
import { FormasDoAutor } from "./FormasDoAutor";

const obra = (id: string, mais: object = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana", ...mais }], titulo: "Obra", data: { ano: 2020 } }) as Referencia;
const montada = (texto: string): CitacaoMontada => ({ pedacos: [{ texto }], obras: [], avisos: [] });
const textoDe = (c: Citacao) => `${c.tipo === "narrativa" ? (c.autor ?? "sobrenome") : "parenteses"}`;

describe("as formas com a prévia que chega depois", () => {
  const m = montagem();

  it("trocar de obra não põe o texto de uma forma no botão de outra", async () => {
    let responder = true;
    const previa = (c: Citacao) => (responder ? Promise.resolve(montada(textoDe(c))) : new Promise<CitacaoMontada>(() => {}));
    const linha = (o: Referencia) => (
      <FormasDoAutor id="f" rotulo="Como entra no texto" citacao={{ tipo: "parenteses", obras: [{ referencia: o.id }] }} obra={o} atual="parenteses" previa={previa} aoEscolher={() => {}} />
    );
    const botoes = () => Array.from(document.querySelectorAll<HTMLButtonElement>(".formas-opcoes button"));
    await m.desenhar(linha(obra("a")));
    await act(async () => {});
    expect(botoes().map((b) => b.textContent)).toEqual(["parenteses", "sobrenome", "nome completo", "só o ano"]);
    responder = false;
    await m.desenhar(linha(obra("b", { nomeConhecido: "Aninha Silva" })));
    expect(botoes()).toHaveLength(5);
    expect(botoes()[4].textContent).toBe("só o ano");
    expect(botoes()[3].textContent).toBe("Nome completo do cadastro no texto");
  });
});
