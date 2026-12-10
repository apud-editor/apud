// A aba "Biblioteca" da tela inicial (5e-5), em marcação estática (sem jsdom: os efeitos não rodam,
// então a tela aparece como na primeira pintura, "lendo os trabalhos"). O caminho todo (editar,
// apagar, cadastrar) foi conferido no Chrome de verdade.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { EstadoDaBiblioteca, LojaDaBiblioteca } from "../biblioteca/guardada";
import BibliotecaDaPessoa from "./BibliotecaDaPessoa";
import { motivoDeNaoApagar } from "./biblioteca-da-gaveta";
import { itensDoMenuDaObra } from "./menu-da-obra";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };
const A = "2026-11-20T18:40:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";

/** Uma loja que só responde o que a tela pergunta na primeira pintura. */
const lojaCom = (estado: EstadoDaBiblioteca | null, erro: string | null = null): LojaDaBiblioteca =>
  ({
    estado: () => estado,
    atual: () => (estado?.tipo === "pronta" ? estado.biblioteca : null),
    erroAoGravar: () => erro,
    ouvir: () => () => {},
    carregar: async () => estado as EstadoDaBiblioteca,
  }) as unknown as LojaDaBiblioteca;
const marcar = (estado: EstadoDaBiblioteca | null, erro: string | null = null) =>
  renderToStaticMarkup(<BibliotecaDaPessoa loja={lojaCom(estado, erro)} lerTrabalhos={async () => []} />);

function comDuasObras(): Biblioteca {
  const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA });
  return gravarNaBiblioteca(a.biblioteca, costa, { trabalho: A, doTrabalho: [a.obra], agora: AGORA }).biblioteca;
}

describe("a aba Biblioteca da tela inicial", () => {
  it("antes de abrir, diz que está abrindo, sem o botão de adicionar", () => {
    const html = marcar(null);
    expect(html).toContain("Abrindo a biblioteca");
    expect(html).not.toContain("Adicionar à mão");
  });

  it("biblioteca vazia: diz que as obras entram sozinhas e deixa adicionar", () => {
    const html = marcar({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA });
    expect(html).toContain("A biblioteca ainda está vazia");
    expect(html).toContain("Adicionar à mão");
    expect(html).toContain("Buscar por DOI, ISBN, endereço ou título");
  });

  it("lista todas as obras, cada uma com Editar à vista e o resto no ⋯, e a busca e a ordem", () => {
    const html = marcar({ tipo: "pronta", biblioteca: comDuasObras() });
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Costa</b> (2021)");
    expect(html.match(/>Editar</g)).toHaveLength(2);
    // O Apagar mora no ⋯ de cada obra (17e-B): à vista, só o Editar.
    expect(html).not.toContain(">Apagar<");
    expect(html.match(/aria-label="Mais opções de /g)).toHaveLength(2);
    expect(html).toContain('placeholder="Buscar por autor ou título"');
    expect(html).toContain('aria-label="Ordem das obras"');
  });

  it("enquanto lê os trabalhos, o Apagar do ⋯ fica apagado e diz por quê", () => {
    const motivo = motivoDeNaoApagar({ tipo: "lendo" }, undefined);
    const apagar = itensDoMenuDaObra({ aoApagar: () => {}, motivoDeNaoApagar: motivo }).find((i) => i.tipo === "acao" && i.id === "apagar");
    expect(apagar).toMatchObject({ desativado: true, dica: "Lendo os trabalhos para ver se algum usa esta obra." });
  });

  it("biblioteca indisponível: diz o motivo e oferece refazer, sem lista nem botão de adicionar", () => {
    const html = marcar({ tipo: "indisponivel", erro: "o arquivo está estragado" });
    expect(html).toContain("O arquivo está estragado. Os seus trabalhos continuam funcionando como sempre.");
    expect(html).toContain("Refazer a biblioteca a partir dos trabalhos");
    expect(html).not.toContain("Adicionar à mão");
    expect(html).not.toContain("Buscar por DOI, ISBN, endereço ou título");
  });

  it("a gravação que falhou é dita num lugar discreto", () => {
    const html = marcar({ tipo: "pronta", biblioteca: comDuasObras() }, "o disco está cheio");
    expect(html).toContain("O disco está cheio. O Apud tenta de novo na próxima mudança.");
  });
});

describe("quando se pode apagar uma obra da biblioteca", () => {
  it("só depois de ler os trabalhos, e só a que nenhum usa", () => {
    expect(motivoDeNaoApagar({ tipo: "lendo" }, undefined)).toContain("Lendo os trabalhos");
    expect(motivoDeNaoApagar({ tipo: "falhou" }, undefined)).toContain("Não consegui ler os trabalhos");
    expect(motivoDeNaoApagar({ tipo: "lidos" }, undefined)).toBeNull();
    expect(motivoDeNaoApagar({ tipo: "lidos" }, [])).toBeNull();
    expect(motivoDeNaoApagar({ tipo: "lidos" }, ["Relato"])).toBe("Esta obra está em uso (usada em Relato).");
    expect(motivoDeNaoApagar({ tipo: "lidos" }, ["A", "B", "C"])).toBe("Esta obra está em uso (usada em A, B e mais 1).");
  });
});
