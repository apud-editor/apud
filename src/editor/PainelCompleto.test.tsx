// O painel completo (etapa 3e) desenhado: o que a pessoa vê, sem navegador.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import PainelCompleto, { abasComLinhas, LINHAS_SEM_ABAS, painelTemAbas, type AlvoDoPainel } from "./PainelCompleto";
import { painelDoElemento } from "../modelos/painel";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { mudarNoModelo } from "../modelos/editar";
import { porCimaDe } from "../modelos/herdar";

const abnt = carregarModelo("abnt.txt");

const alvo = (over: Partial<AlvoDoPainel> = {}): AlvoDoPainel => ({
  chave: "p1",
  elemento: "paragrafo",
  nome: "Parágrafo",
  frase: "este parágrafo",
  escreverExcecoes: () => {},
  ...over,
});

const desenhar = (a: AlvoDoPainel | null) =>
  renderToStaticMarkup(<PainelCompleto alvo={a} base={abnt} modelo={abnt} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />);

describe("o painel completo", () => {
  it("mostra o nome do bloco e as duas formas de aplicar", () => {
    const html = desenhar(alvo());
    expect(html).toContain("Parágrafo");
    expect(html).toContain("Todos os iguais");
    expect(html).toContain("Só este");
    // Até dez linhas no elemento: sem abas, uma lista só (item 8 da revisão); o Parágrafo tem 8.
    expect(html).not.toContain("pc-abas");
  });

  it("abre em “Só este” quando o bloco já tem exceção, e a mostra como exceção", () => {
    const html = desenhar(alvo({ excecoes: { alinhamento: "centralizado" } }));
    expect(html).toMatch(/aria-pressed="true"[^>]*>Só este|Só este[^<]*<\/button>/);
    expect(html).toContain("só este");
  });

  it("serve para lista, figura, tabela e nota", () => {
    for (const [elemento, nome] of [
      ["listas", "Lista"],
      ["ilustracoes.figura", "Figura"],
      ["ilustracoes.tabela", "Tabela"],
      ["nota", "Nota de rodapé"],
    ]) {
      const html = desenhar(alvo({ elemento, nome, frase: "este bloco", chave: elemento }));
      expect(html, elemento).toContain(nome);
      expect(html, elemento).toContain("O que a norma diz");
    }
  });

  it("as linhas de medida e de espaço trazem a lista com “Personalizar…” (4b-5)", () => {
    const html = desenhar(alvo());
    expect(html).toContain("Personalizar…");
    // A lista traz os valores comuns do recuo, como no Word.
    expect(html).toContain("1,25 cm");
    const citacao = desenhar(alvo({ elemento: "citacaoLonga", nome: "Citação longa", chave: "c1" }));
    expect(citacao).toContain("meia linha");
    expect(citacao).toContain("6 pt");
  });

  it("17d-1: nenhuma linha mostra cadeado (parecia um valor bloqueado), e o que ele dizia fica no “de onde vem”", () => {
    const html = desenhar(alvo());
    expect(html).not.toContain("pc-cadeado");
    expect(html).not.toContain("A norma fixa este valor");
    expect(html).toContain("Você pode mudar");
  });

  it("17d-1: o espaçamento entre linhas é uma lista com “Personalizar…”, como no Word, e não três botões", () => {
    const html = desenhar(alvo());
    expect(html).not.toContain("pc-botoes");
    const entrelinha = /data-propriedade="entrelinha".*?<\/select>/s.exec(html)?.[0] ?? "";
    expect(entrelinha).toContain('<option value="simples"');
    expect(entrelinha).toContain('<option value="1,15"');
    expect(entrelinha).toContain("Personalizar…");
  });

  it("o valor da norma leva “padrão” em cinza claro ao lado; com outro valor, a opção da norma leva “· padrão” (17b; 17d-1)", () => {
    // Com o valor da norma escolhido, a palavra fica ao lado do valor (por fora, em cinza claro) e a opção continua limpa.
    const limpa = desenhar(alvo());
    expect(limpa).toContain('<span class="pc-padrao"');
    expect(limpa).not.toContain("· ABNT");
    expect(limpa).toMatch(/<option value="1,25 cm"[^>]*>1,25 cm<\/option>/);
    // Com outro valor, a palavra sai de lá e a opção da norma a leva no texto. O valor da opção é sempre o puro (vai para o modelo).
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "paragrafo", [["recuo da primeira linha", "2 cm"]]);
    if (!r.ok) throw new Error(r.erro);
    const outro = renderToStaticMarkup(<PainelCompleto alvo={alvo()} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />);
    expect(outro).toMatch(/<option value="1,25 cm"[^>]*>1,25 cm · padrão<\/option>/);
    expect(outro).not.toContain("2 cm · padrão");
    expect(outro).not.toContain("1,25 cm</option>");
  });

  it("sem bloco selecionado, explica em vez de ficar vazio", () => {
    expect(desenhar(null).length).toBeGreaterThan(50);
  });

  it("no Editor de modelo: sem “só este”, o que o modelo muda é “Alterado”, e Voltar volta ao de cima (4b-6a)", () => {
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "citacaoLonga", [["recuo à esquerda", "2 cm"]]);
    if (!r.ok) throw new Error(r.erro);
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto alvo={alvo({ elemento: "citacaoLonga", nome: "Citação longa", chave: "c1" })} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
      </EdicaoDoModeloContexto.Provider>,
    );
    expect(html).toContain("Regras: Citação longa");
    expect(html).not.toContain("Todos os iguais");
    expect(html).toContain("Muda o modelo Faculdade X");
    expect(html.match(/pc-alterado/g)).toHaveLength(1);
    expect(html).toContain("Voltar ao da ABNT 2025");
    expect(html).toContain("da ABNT 2025");
    expect(html).toContain("o modelo sai da norma");
  });

  it("uma parte das regras de citação: só as linhas pedidas, na ordem, sem abas, com o que vem antes (4b-6b)", () => {
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto
          alvo={alvo({ elemento: "citacoes", nome: "Avisos", chave: "d", linhas: ["citação curta, até", "citação direta sem página"], antes: <p className="nota-de-teste">antes das linhas</p> })}
          base={abnt}
          modelo={abnt}
          aoMudarTodos={() => ({ ok: true, avisos: [] })}
          aoFechar={() => {}}
          aoAbrirPrevia={() => {}}
        />
      </EdicaoDoModeloContexto.Provider>,
    );
    expect(html).toContain("nota-de-teste");
    expect(html).not.toContain("pc-abas");
    const linhas = [...html.matchAll(/data-propriedade="([^"]+)"/g)].map((m) => m[1]);
    expect(linhas).toEqual(["citação curta, até", "citação direta sem página"]);
    expect(html).toContain("Citação curta, até");
  });

  it("um grupo de linhas de mais de um elemento, com título, depois das linhas do alvo (14e, “Notas”)", () => {
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto
          alvo={alvo({
            elemento: "citacoes",
            nome: "Como citar",
            chave: "d",
            linhas: ["citação curta, até"],
            grupo: { titulo: "Notas", partes: [{ elemento: "citacoes", linhas: ["notas, forma das seguintes"] }, { elemento: "nota", linhas: ["numeração das notas", "lugar das notas", "título das notas de fim"] }] },
          })}
          base={abnt}
          modelo={abnt}
          aoMudarTodos={() => ({ ok: true, avisos: [] })}
          aoFechar={() => {}}
          aoAbrirPrevia={() => {}}
        />
      </EdicaoDoModeloContexto.Provider>,
    );
    const linhas = [...html.matchAll(/data-propriedade="([^"]+)"/g)].map((m) => m[1]);
    expect(linhas).toEqual(["citação curta, até", "notas, forma das seguintes", "numeração das notas", "lugar das notas", "título das notas de fim"]);
    expect(html.indexOf('aria-label="Notas"')).toBeGreaterThan(html.indexOf("citação curta, até"));
  });
  it("o destaque de cada nível do sumário tem o botão “Como no título”, ligado quando ele vale (3n-4c)", () => {
    const html = desenhar(alvo({ elemento: "abertura.sumario", nome: "Sumário", chave: "s", linhas: ["destaque, nível 1", "destaque, nível 2"] }));
    expect(html.match(/Como no título/g)).toHaveLength(2);
    // Valendo “como no título”, o botão está ligado e os destaques, não.
    expect(html).toMatch(/aria-pressed="true"[^>]*>Como no título/);
    expect(html).not.toMatch(/aria-pressed="true"[^>]*>Negrito/);
  });

  it("com um destaque escrito pelo modelo, o botão “Como no título” fica desligado e o destaque, ligado (3n-4c)", () => {
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "abertura.sumario", [["destaque, nível 2", "negrito"]]);
    if (!r.ok) throw new Error(r.erro);
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto alvo={alvo({ elemento: "abertura.sumario", nome: "Sumário", chave: "s", linhas: ["destaque, nível 2"] })} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
      </EdicaoDoModeloContexto.Provider>,
    );
    expect(html).toMatch(/aria-pressed="false"[^>]*>Como no título/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Negrito/);
  });
});

describe("as abas do painel (17d-2, item 8 da revisão de usabilidade)", () => {
  const elemento = (id: string, nome: string) => alvo({ elemento: id, nome, chave: id });
  const secoesDe = (id: string) => painelDoElemento(abnt, abnt, id).secoes;
  const totalDe = (id: string) => secoesDe(id).reduce((n, s) => n + Object.values(s.abas).flat().length, 0);

  it("até dez linhas no elemento: nada de abas, uma lista só; o nome da aba vira um título pequeno quando há mais de uma", () => {
    // O Parágrafo tem 8 linhas, em duas abas (a de Montagem está vazia).
    expect(totalDe("paragrafo")).toBeLessThanOrEqual(LINHAS_SEM_ABAS);
    const html = desenhar(alvo());
    expect(html).not.toContain("pc-abas");
    expect(html).not.toContain('role="tab"');
    expect(html.match(/class="pc-grupo-aba">([^<]+)</g)?.map((m) => m.replace(/.*>([^<]+)<$/, "$1"))).toEqual(["Aparência", "Opções"]);
    // Todas as linhas, na ordem de hoje: a Aparência primeiro, depois as Opções.
    const linhas = [...html.matchAll(/data-propriedade="([^"]+)"/g)].map((m) => m[1]);
    expect(linhas.indexOf("alinhamento")).toBeLessThan(linhas.indexOf("hifenização"));
    expect(linhas).toContain("hifenização");
  });

  it("um elemento com linhas numa aba só não ganha título nem abas", () => {
    expect(abasComLinhas(secoesDe("abertura.dedicatoria"))).toEqual(["aparência"]);
    const html = desenhar(elemento("abertura.dedicatoria", "Dedicatória"));
    expect(html).not.toContain("pc-abas");
    expect(html).not.toContain("pc-grupo-aba");
    expect(html).toContain('data-propriedade="posição"');
  });

  it("com mais de dez linhas há abas, mas só as que têm linhas: a Montagem vazia dos títulos não aparece", () => {
    expect(totalDe("titulos.nivel1")).toBeGreaterThan(LINHAS_SEM_ABAS);
    expect(abasComLinhas(secoesDe("titulos.nivel1"))).toEqual(["aparência", "opções"]);
    const html = desenhar(elemento("titulos.nivel1", "Título 1"));
    const abas = [...html.matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1]);
    expect(abas).toEqual(["Aparência", "Opções"]);
    expect(html).not.toContain("Montagem");
    expect(html).not.toContain("Nada nesta aba");
  });

  it("com mais de dez linhas e as três abas cheias, as três aparecem (a tabela)", () => {
    expect(painelTemAbas(secoesDe("ilustracoes.tabela"))).toBe(true);
    const html = desenhar(elemento("ilustracoes.tabela", "Tabela"));
    expect([...html.matchAll(/role="tab"[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(["Aparência", "Montagem", "Opções"]);
  });

  it("quem decide: mais de dez linhas e mais de uma aba com linhas", () => {
    expect(painelTemAbas(secoesDe("paragrafo"))).toBe(false);
    expect(painelTemAbas(secoesDe("abertura.dedicatoria"))).toBe(false);
    expect(painelTemAbas(secoesDe("titulos.nivel2"))).toBe(true);
  });

  it("um elemento sem nenhuma linha diz isso, e não “nada nesta aba”", () => {
    const html = desenhar(elemento("abertura.paginaEmBranco", "Página em branco"));
    expect(html).toContain("Não há o que ajustar");
    expect(html).not.toContain("pc-abas");
  });
});
