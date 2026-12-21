// A aba "Biblioteca" da gaveta (5e-2), em marcação estática. A janela das obras que mudaram saiu na R3g-2.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, ligarAoAbrir, type Biblioteca } from "../biblioteca/biblioteca";
import { ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES, type EstadoDaBiblioteca, type LojaDaBiblioteca } from "../biblioteca/guardada";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import Gaveta from "./Gaveta";

const silva: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica e cuidado", cidade: "São Paulo", editora: "Ática", data: { ano: 2019 } };
const costa: Referencia = { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } };
const A = "2026-11-20T18:40:00.000Z";
const B = "2026-11-25T10:00:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";

const loja = {} as LojaDaBiblioteca;
const aberto = (referencias: Referencia[]) => ({ arquivo: "B.apud", nome: "Relato", criadoEm: B, referencias });
const marcar = (biblioteca: Biblioteca | null, estado: EstadoDaBiblioteca | null = biblioteca ? { tipo: "pronta", biblioteca } : null, referencias: readonly Referencia[] = []) =>
  renderToStaticMarkup(<BibliotecaNaGaveta loja={loja} estado={estado} biblioteca={biblioteca} aberto={aberto([...referencias])} lerTrabalhos={async () => []} aoTrazer={() => {}} />);

/** A biblioteca com o Silva (gravado pelo trabalho A) e a Costa (gravada por outro trabalho). */
function comDuasObras(): Biblioteca {
  const a = gravarNaBiblioteca(BIBLIOTECA_VAZIA, silva, { trabalho: A, doTrabalho: [], agora: AGORA });
  return gravarNaBiblioteca(a.biblioteca, costa, { trabalho: A, doTrabalho: [a.obra], agora: AGORA }).biblioteca;
}

describe("a aba Biblioteca da gaveta", () => {
  it("antes de abrir, diz que está abrindo", () => {
    expect(marcar(null)).toContain("Abrindo a biblioteca");
  });

  it("biblioteca vazia: diz que as obras entram sozinhas", () => {
    expect(marcar(BIBLIOTECA_VAZIA)).toContain("A Biblioteca ainda está vazia");
  });

  it("lista as obras que o trabalho ainda não tem, cada uma com \"Usar neste trabalho\"", () => {
    const html = marcar(comDuasObras());
    expect(html).toContain("Silva</b> (2019)");
    expect(html).toContain("Costa</b> (2021)");
    expect(html.match(/Usar neste trabalho/g)).toHaveLength(2);
    expect(html).toContain('placeholder="Buscar por autor ou título"');
  });

  it("a obra que o trabalho já tem não aparece; todas aqui, diz isso", () => {
    const b = comDuasObras();
    const noTrabalho = ligarAoAbrir(b, { criadoEm: B, referencias: [{ ...silva, id: "r1" }, { ...costa, id: "r2" }] }, AGORA).referencias;
    expect(marcar(b, undefined, noTrabalho)).toContain("Todas as obras da biblioteca já estão neste trabalho.");
    const sóSilva = ligarAoAbrir(b, { criadoEm: B, referencias: [{ ...silva, id: "r1" }] }, AGORA).referencias;
    const html = marcar(b, undefined, sóSilva);
    expect(html).not.toContain("Silva</b>");
    expect(html).toContain("Costa</b>");
  });

  it("biblioteca indisponível: diz o motivo, que os trabalhos seguem como sempre, e oferece refazer", () => {
    const html = marcar(null, { tipo: "indisponivel", erro: "o arquivo está estragado" });
    expect(html).toContain("O arquivo está estragado. Os seus trabalhos continuam funcionando como sempre.");
    // Polimento da R6m-2: um cartão com o título, o motivo e o botão; a frase de apoio diz o que o botão faz.
    expect(html).toContain(">A biblioteca não abriu</h2>");
    expect(html).toContain(">Refazer a biblioteca…<");
    expect(html).toContain("Monta a biblioteca de novo com as obras dos seus trabalhos.");
    expect(html).not.toContain("Usar neste trabalho");
  });

  it("biblioteca à espera da mudança de lugar (R3g-2): diz o motivo e não oferece refazer", () => {
    const html = marcar(null, { tipo: "indisponivel", erro: ERRO_DA_BIBLIOTECA_NO_LUGAR_DE_ANTES, esperaAMudanca: true });
    expect(html).toContain("A biblioteca ainda está no lugar de antes");
    expect(html).not.toContain("Refazer a biblioteca");
  });
});

describe("as abas da gaveta", () => {
  const lojaPronta = (b: Biblioteca, erro: string | null = null) =>
    ({ estado: () => ({ tipo: "pronta", biblioteca: b }), atual: () => b, erroAoGravar: () => erro, carregar: async () => ({ tipo: "pronta", biblioteca: b }), ouvir: () => () => {} }) as unknown as LojaDaBiblioteca;
  const gaveta = (biblioteca?: Parameters<typeof Gaveta>[0]["biblioteca"]) =>
    renderToStaticMarkup(
      <Gaveta referencias={[silva]} escolhas={[]} nomeDaNorma="ABNT" lerBlocos={() => []} mudancas={new EventTarget()} aoSalvar={() => {}} aoApagar={() => {}} aoAbrirEscolhas={() => {}} aoFechar={() => {}} {...(biblioteca ? { biblioteca } : {})} />,
    );
  const daBiblioteca = (loja: LojaDaBiblioteca) => ({ loja, arquivo: "B.apud", nome: "Relato", criadoEm: B, lerTrabalhos: async () => [], aoTrazer: () => {}, aoTrazerVarias: () => {} });

  it("com a biblioteca, duas abas: \"Neste trabalho\" (aberta) e \"Biblioteca\"", () => {
    const html = gaveta(daBiblioteca(lojaPronta(comDuasObras())));
    expect(html).toContain('role="tablist"');
    expect(html).toContain("Neste trabalho");
    expect(html).toContain(">Biblioteca<");
    expect(html).toMatch(/id="aba-da-gaveta-trabalho"[^>]*aria-selected="true"/);
    expect(html).toContain("Buscar obra ou colar DOI, ISBN ou endereço");
  });

  it("sem a biblioteca (o documento de exemplo do Editor de modelo), a gaveta é a de antes", () => {
    const html = gaveta();
    expect(html).not.toContain('role="tablist"');
    expect(html).toContain("Buscar obra ou colar DOI, ISBN ou endereço");
  });

  it("a gravação da biblioteca que falhou aparece no alto, com o motivo", () => {
    const html = gaveta(daBiblioteca(lojaPronta(comDuasObras(), "o disco está cheio")));
    expect(html).toContain("O disco está cheio. O programa tenta de novo na próxima mudança.");
  });
});
