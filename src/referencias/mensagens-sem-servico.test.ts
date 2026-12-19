// R8g, linha 36: nenhuma mensagem de erro das buscas na internet diz o nome de um serviço (Crossref, BrasilAPI, Open
// Library): para quem usa, o nome não diz nada. A falha de rede diz sempre a mesma frase.
import { describe, expect, it } from "vitest";
import { buscarPorDoi } from "./buscaDoi";
import { buscarPorIsbn, buscarPorTitulo, MENSAGEM_DO_ISBN_NAO_ACHADO, MENSAGEM_DO_ISBN_SEM_INTERNET, MENSAGEM_DO_TITULO_SEM_RESULTADO } from "./buscaIsbn";
import { MENSAGENS_DA_PAGINA, MENSAGEM_DE_PAGINA_SEM_DADOS } from "./buscaPorEndereco";
import type { ErroDaConsulta } from "./rede";

const ERROS: ErroDaConsulta[] = ["sem-internet", "nao-existe", "servico", "demorou", "fora-do-esperado"];
const SERVICOS = /Crossref|BrasilAPI|Open ?Library|Adicionar à mão/i;
const FALHA_DE_REDE = "Não consegui buscar a obra. Confira a internet ou preencha à mão.";
const sinal = () => new AbortController().signal;
const falhando = (erro: ErroDaConsulta) => async () => ({ ok: false, erro }) as const;

describe("as mensagens de erro das buscas na internet", () => {
  for (const erro of ERROS) {
    it(`o DOI (${erro}), o ISBN e o título não dizem o nome de um serviço`, async () => {
      const doi = await buscarPorDoi("10.1234/x", [], sinal(), falhando(erro));
      const isbn = await buscarPorIsbn("978-85-359-1484-9", [], sinal(), falhando(erro));
      const titulo = await buscarPorTitulo("Uma obra qualquer", [], sinal(), falhando(erro), undefined, "");
      for (const r of [doi, isbn, titulo]) {
        expect(r.tipo).toBe("erro");
        if (r.tipo === "erro") expect(r.mensagem).not.toMatch(SERVICOS);
      }
      if (erro === "sem-internet") for (const r of [doi, titulo]) expect(r.tipo === "erro" && r.mensagem).toBe(FALHA_DE_REDE);
    });
  }
  it("o ISBN sem internet e a página sem internet dizem a mesma frase", () => {
    expect(MENSAGEM_DO_ISBN_SEM_INTERNET).toBe(FALHA_DE_REDE);
    expect(MENSAGENS_DA_PAGINA["sem-internet"]).toBe(FALHA_DE_REDE);
  });
  it("as de “não achei” também não citam serviço", () => {
    for (const m of [MENSAGEM_DO_ISBN_NAO_ACHADO, MENSAGEM_DO_TITULO_SEM_RESULTADO, MENSAGEM_DE_PAGINA_SEM_DADOS, ...Object.values(MENSAGENS_DA_PAGINA)]) expect(m).not.toMatch(SERVICOS);
  });
});
