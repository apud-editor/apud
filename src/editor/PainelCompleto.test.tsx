// O painel completo (etapa 3e) desenhado: o que a pessoa vê, sem navegador.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { carregarModelo } from "../../scripts/prova-lib";
import PainelCompleto, { type AlvoDoPainel } from "./PainelCompleto";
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

/** O interruptor com este nome está ligado? (A peça é um campo de marcar: o `checked` fica no `input` depois do nome.) */
const interruptor = (html: string, nome: string) => {
  const m = new RegExp(`${nome}</span><input([^>]*)/>`).exec(html);
  if (!m) throw new Error(`não achei o interruptor “${nome}”`);
  return m[1].includes('checked=""');
};

/** O botão do grupo (B, I, U) com este nome está apertado? (Na coluna do Editor de modelo, R8h, o destaque é um grupo de botões.) */
const apertado = (html: string, nome: string) => {
  const m = new RegExp(`aria-pressed="(true|false)"[^>]*aria-label="${nome}"`).exec(html);
  if (!m) throw new Error(`não achei o botão “${nome}”`);
  return m[1] === "true";
};

const desenhar = (a: AlvoDoPainel | null) =>
  renderToStaticMarkup(<PainelCompleto alvo={a} base={abnt} modelo={abnt} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />);

describe("o painel completo", () => {
  it("mostra o nome do bloco e as duas formas de aplicar", () => {
    const html = desenhar(alvo());
    expect(html).toContain("Parágrafo");
    // R6k-4: "Só este parágrafo · Iguais", na ordem do menu da barra.
    expect(html).toMatch(/>Só este parágrafo<\/button><button[^>]*>Iguais</);
    // R6l: sem abas; as linhas ficam em cartões, como nas Configurações.
    expect(html).not.toContain("pc-abas");
    expect(html).toContain("cfg-cartao");
  });

  it("a página aberta tem o próprio título, para o leitor de tela (R8a, linha 19)", () => {
    const html = desenhar(alvo());
    expect(html).toMatch(/<strong[^>]*class="pc-titulo"[^>]*role="heading"|<strong[^>]*role="heading"[^>]*class="pc-titulo"/);
  });

  it("abre em “Só este” quando o bloco já tem exceção, e a mostra como exceção", () => {
    const html = desenhar(alvo({ excecoes: { alinhamento: "centralizado" } }));
    expect(html).toMatch(/aria-checked="true"[^>]*>Só este/);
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

  it("as linhas de medida e de espaço são campos com lista (a lista, com “Personalizar…”, abre pelo teclado: lista-do-painel.test.tsx)", () => {
    const html = desenhar(alvo());
    expect(html).toMatch(/data-propriedade="recuo da primeira linha"[\s\S]*?role="combobox"[^>]*value="1,25 cm"/);
    expect(html).toMatch(/data-propriedade="entrelinha"[\s\S]*?role="combobox"[^>]*value="1,5"/);
    // Nada de caixa de seleção do navegador.
    expect(html).not.toContain("<select");
    expect(html).not.toContain("<option");
  });

  it("17d-1: nenhuma linha mostra cadeado (parecia um valor bloqueado), e o que ele dizia fica no “de onde vem”", () => {
    const html = desenhar(alvo());
    expect(html).not.toContain("pc-cadeado");
    expect(html).not.toContain("A norma fixa este valor");
    expect(html).toContain("Você pode mudar");
  });

  it("o valor que a norma pede não leva marca; com outro valor, o campo fica “diferente da norma” e diz o que a norma pede (M-38)", () => {
    const limpa = desenhar(alvo());
    expect(limpa).not.toContain("data-diferente");
    expect(limpa).not.toContain("na ABNT:");
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "paragrafo", [["recuo da primeira linha", "2 cm"]]);
    if (!r.ok) throw new Error(r.erro);
    // Pelo modelo da pessoa, o recuo é outro, mas a norma do trabalho (a ABNT, de que ele parte) continua pedindo 1,25 cm.
    const outro = renderToStaticMarkup(<PainelCompleto alvo={alvo()} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />);
    const linha = /<div class="pc-linha[^>]*data-propriedade="recuo da primeira linha"[\s\S]*?<\/div><\/div><\/div>/.exec(outro)?.[0] ?? "";
    expect(linha).toContain("data-diferente");
    expect(linha).toContain("na ABNT: 1,25 cm");
    expect(linha).toContain('value="2 cm"');
  });

  it("sem bloco selecionado, explica em vez de ficar vazio", () => {
    expect(desenhar(null).length).toBeGreaterThan(50);
  });

  it("no Editor de modelo: sem “só este”, o que o modelo muda diz “na ABNT 2025: 4 cm”, e Voltar volta ao de cima (4b-6a, R8h)", () => {
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "citacaoLonga", [["recuo à esquerda", "2 cm"]]);
    if (!r.ok) throw new Error(r.erro);
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto alvo={alvo({ elemento: "citacaoLonga", nome: "Citação longa", chave: "c1" })} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
      </EdicaoDoModeloContexto.Provider>,
    );
    expect(html).toContain("Regras: Citação longa");
    expect(html).not.toContain("Todos os iguais");
    expect(html).not.toContain("Muda o modelo");
    expect(html).not.toContain("pc-alterado");
    expect(html.match(/pc-fora-na-norma/g)).toHaveLength(1);
    expect(html).toMatch(/pc-fora-na-norma[^>]*>na ABNT 2025: 4 cm</);
    expect(html).toContain("Voltar ao da ABNT 2025");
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
    expect(interruptor(html, "Como no título")).toBe(true);
    expect(interruptor(html, "Negrito")).toBe(false);
  });

  it("com um destaque escrito pelo modelo, o botão “Como no título” fica desligado e o destaque, ligado (3n-4c)", () => {
    const r = mudarNoModelo(abnt, modeloAPartirDe(abnt, "Faculdade X", { codigo: "m-1a2b3c4d" }), "abertura.sumario", [["destaque, nível 2", "negrito"]]);
    if (!r.ok) throw new Error(r.erro);
    const html = renderToStaticMarkup(
      <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>
        <PainelCompleto alvo={alvo({ elemento: "abertura.sumario", nome: "Sumário", chave: "s", linhas: ["destaque, nível 2"] })} base={abnt} modelo={porCimaDe(abnt, r.modelo)} aoMudarTodos={() => ({ ok: true, avisos: [] })} aoFechar={() => {}} aoAbrirPrevia={() => {}} />
      </EdicaoDoModeloContexto.Provider>,
    );
    expect(interruptor(html, "Como no título")).toBe(false);
    expect(apertado(html, "Negrito")).toBe(true);
  });
});

describe("os cartões do painel (R6l: as abas viraram cartões, como nas Configurações)", () => {
  const elemento = (id: string, nome: string) => alvo({ elemento: id, nome, chave: id });
  const titulos = (html: string) => [...html.matchAll(/<h3 class="cfg-grupo-titulo">([^<]+)</g)].map((m) => m[1]);

  it("o Parágrafo tem um cartão para a Aparência e outro para as Opções, com todas as linhas, na ordem de antes", () => {
    const html = desenhar(alvo());
    expect(html).not.toContain('role="tab"');
    expect(html).not.toContain("pc-abas");
    expect(titulos(html)).toEqual(["Aparência", "Opções"]);
    const linhas = [...html.matchAll(/data-propriedade="([^"]+)"/g)].map((m) => m[1]);
    expect(linhas.indexOf("alinhamento")).toBeLessThan(linhas.indexOf("hifenização"));
    expect(linhas).toContain("hifenização");
  });

  it("um elemento com linhas numa aba só tem um cartão", () => {
    const html = desenhar(elemento("abertura.dedicatoria", "Dedicatória"));
    expect(html).not.toContain("pc-abas");
    expect((html.match(/class="cfg-cartao"/g) ?? []).length).toBe(1);
    expect(html).toContain('data-propriedade="posição"');
  });

  it("a aba vazia não ganha cartão: a Montagem dos títulos não aparece", () => {
    const html = desenhar(elemento("titulos.nivel1", "Título 1"));
    expect(titulos(html)).toEqual(["Aparência", "Opções"]);
    expect(html).not.toContain("Montagem");
    expect(html).not.toContain("Nada nesta aba");
  });

  it("a tabela tem os três cartões: Aparência, Montagem e Opções", () => {
    const html = desenhar(elemento("ilustracoes.tabela", "Tabela"));
    expect(titulos(html).slice(0, 3)).toEqual(["Aparência", "Montagem", "Opções"]);
    expect(html).not.toContain('role="tab"');
  });

  it("todas as linhas de todas as abas continuam no painel (nada se perde sem as abas)", () => {
    for (const id of ["paragrafo", "titulos.nivel1", "titulos.nivel2", "ilustracoes.tabela", "citacaoLonga"]) {
      const esperadas = painelDoElemento(abnt, abnt, id).secoes.flatMap((s) => Object.values(s.abas).flat().map((l) => l.propriedade));
      const html = desenhar(elemento(id, id));
      const vistas = new Set([...html.matchAll(/data-propriedade="([^"]+)"/g)].map((m) => m[1]));
      for (const e of esperadas) expect(vistas.has(e), `${id}: ${e}`).toBe(true);
    }
  });

  it("um elemento sem nenhuma linha diz isso, e não “nada nesta aba”", () => {
    const html = desenhar(elemento("abertura.paginaEmBranco", "Página em branco"));
    expect(html).toContain("Não há o que ajustar");
    expect(html).not.toContain("pc-abas");
  });
});
