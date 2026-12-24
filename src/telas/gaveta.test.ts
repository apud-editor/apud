// A gaveta desenhada sem navegador (renderToStaticMarkup): confere que a tela
// monta, mostra o que deve e só pede o que cada tipo usa.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarPerfil } from "../../scripts/prova-lib";
import type { Bloco, Referencia } from "../documento/modelo";
import { escolhasDoAutor } from "../referencias/escolhas";
import {
  camposDoTipo,
  DESCRICAO_DOS_TIPOS,
  GRUPOS_DE_TIPOS,
  NOME_DO_TIPO_NA_TELA,
  PAPEIS_DO_TIPO,
  PERGUNTA_DO_CASO,
  PERGUNTA_DO_GRUPO,
  primeiroCaso,
  TIPOS_NO_FORMULARIO,
} from "../referencias/formulario";
import FormularioDeReferencia from "./FormularioDeReferencia";
import Gaveta from "./Gaveta";

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome }], titulo, data: { ano: 2019 } });
const nada = () => {};
/** O botão "+ rótulo" do formulário (R6n-1: o botão quieto da peça, com o ícone "novo" e só o nome no texto). */
const mais = (html: string, rotulo: string) => new RegExp(`data-altura="24"><svg(?:(?!<button)[\\s\\S])*?data-icone="novo"(?:(?!<button)[\\s\\S])*?<span class="ap-botao__texto">${rotulo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</span>`).test(html);
const texto: Bloco[] = [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "a" }, { referencia: "a" }] } }] }];

function gaveta(referencias: Referencia[], norma = "abnt.txt") {
  const escolhas = escolhasDoAutor(carregarPerfil(norma).perfil);
  return renderToStaticMarkup(
    createElement(Gaveta, {
      referencias,
      escolhas,
      nomeDaNorma: norma === "abnt.txt" ? "ABNT" : "APA",
      lerBlocos: () => texto,
      mudancas: new EventTarget(),
      aoSalvar: nada,
      aoApagar: nada,
      aoAbrirEscolhas: nada,
      aoFechar: nada,
    }),
  );
}

describe("gaveta de referências", () => {
  it("sem fontes, explica como começar; com fontes, mostra o resumo e quantas vezes cada uma é citada", () => {
    expect(gaveta([])).toContain("Nenhuma obra ainda");
    // Vazia: a peça Vazio (o favo apagado com a abelha); com fontes, não aparece.
    expect(gaveta([])).toContain("ap-vazio");
    expect(gaveta([livro("a", "Silva", "Psicologia clínica")])).not.toContain("ap-vazio");
    const html = gaveta([livro("b", "Souza", "O diário de campo"), livro("a", "Silva", "Psicologia clínica")]);
    expect(html).toContain("2 obras");
    expect(html).toContain("citada 2 vezes");
    expect(html).toContain("ainda não citada");
    // Ordem alfabética: Silva antes de Souza.
    expect(html.indexOf("Silva")).toBeLessThan(html.indexOf("Souza"));
    // Polimento da R6m-2: um campo só (filtra e busca na internet) e "Nova obra" na linha das ações.
    expect(html).toContain(">Nova obra<");
    expect(html).toContain("Buscar obra ou colar DOI, ISBN ou endereço");
    expect(html).not.toContain("Buscar por autor ou título");
    expect(html).not.toContain("Obras cadastradas");
  });

  it("as escolhas do autor não ficam mais na gaveta: ela tem só um atalho para as Configurações", () => {
    const abnt = gaveta([]);
    expect(abnt).toContain("Escolhas do autor…");
    expect(abnt).not.toContain("Prenomes na lista de referências");
    expect(abnt).not.toContain("(padrão da norma)");
  });
});

describe("busca pelo DOI na gaveta", () => {
  it("o campo único fica no topo, antes de \"Nova obra\" e da lista, sem botão ao lado enquanto está vazio", () => {
    const html = gaveta([livro("a", "Silva", "Psicologia clínica")]);
    // R8g, linha 27: a dica cabe no campo a 1000 px ("Buscar obra ou colar DOI"); o nome lido pelo leitor de tela diz tudo o que se pode colar.
    expect(html).toContain('placeholder="Buscar obra ou colar DOI"');
    expect(html).toMatch(/<input[^>]*aria-label="Buscar obra ou colar DOI, ISBN ou endereço"/);
    expect(html).toContain('class="doi-linha doi-linha--junto"');
    // Vazio, o campo não tem o botão Buscar nem a linha de buscar na internet (ela só aparece com texto).
    expect(html).not.toContain(">Buscar<");
    expect(html).not.toContain("doi-internet");
    // Sem o "?" que ensinava (R6j, M-53): o nome do campo já diz o que ele aceita.
    expect(html).not.toContain("Um DOI, um ISBN ou o endereço de uma página abre a obra");
    expect(html.indexOf("busca-de-obra")).toBeLessThan(html.indexOf(">Nova obra<"));
    expect(html.indexOf(">Nova obra<")).toBeLessThan(html.indexOf("obras-da-gaveta__lista"));
    // Parada, a busca não mostra erro, "buscando" nem fonte repetida.
    expect(html).not.toContain("Buscando no Crossref");
    expect(html).not.toContain("role=\"alert\"");
    expect(html).not.toContain("Cancelar");
  });

  it("o campo tem nome para o leitor de tela e não corrige a digitação", () => {
    const html = gaveta([]);
    expect(html).toMatch(/<input[^>]*aria-label="Buscar obra ou colar DOI, ISBN ou endereço"/);
    expect(html).toMatch(/<input[^>]*id="busca-de-obra"/);
    // (O gerador de HTML do React escreve esses dois atributos com maiúscula no meio.)
    expect(html).toContain('autoComplete="off"');
    expect(html).toContain('spellCheck="false"');
  });

  it("aparece nas duas normas, e os resumos continuam: o DOI não atrapalha a lista", () => {
    for (const norma of ["abnt.txt", "apa.txt"]) {
      const html = gaveta([livro("a", "Silva", "Psicologia clínica")], norma);
      expect(html).toContain("Buscar obra ou colar DOI, ISBN ou endereço");
      expect(html).toContain("Psicologia clínica");
    }
  });
});

describe("formulário que veio do DOI", () => {
  const base: Referencia = {
    id: "novo",
    tipo: "artigo",
    autores: [{ sobrenome: "Lima", prenomes: "Ana" }],
    titulo: "Supervisão no estágio",
    doi: "10.1234/rpa.2018.0012",
    publicacao: { titulo: "Revista de Psicologia Aplicada" },
  };
  const abrir = (avisos?: string[], servico: "Crossref" | "BrasilAPI" | "Open Library" = "Crossref", busca: "doi" | "isbn" | "titulo" = "doi") =>
    renderToStaticMarkup(createElement(FormularioDeReferencia, { base, origemDaBusca: avisos ? { servico, busca, avisos } : undefined, existentes: [], aoSalvar: nada, aoCancelar: nada }));

  it("diz que os dados vieram do Crossref, que a pessoa deve conferir e que nada foi salvo ainda", () => {
    const html = abrir([]);
    expect(html).toContain("Conferir a obra do DOI");
    expect(html).toContain("vieram do Crossref");
    expect(html).toContain("só é salva quando você clicar em “Salvar”");
    expect(html).toContain("ficou em branco");
    // R18a: o aviso diz o nome que o botão tem.
    expect(html).toMatch(/type="submit"[^>]*>(<span[^>]*>)?Salvar</);
    expect(html).not.toContain("Salvar obra");
    expect(html).toContain("Cancelar");
  });

  it("mostra cada aviso, e o formulário vem preenchido", () => {
    const html = abrir(["O título veio todo em maiúsculas.", "Um autor veio só com um nome."]);
    expect(html).toContain("O título veio todo em maiúsculas.");
    expect(html).toContain("Um autor veio só com um nome.");
    expect(html).toContain('value="Supervisão no estágio"');
    expect(html).toContain('value="Lima"');
    expect(html).toContain('value="Revista de Psicologia Aplicada"');
  });

  it("sem avisos, não desenha uma lista vazia", () => {
    expect(abrir([])).not.toContain("<ul");
  });

  it("mostra o DOI que fica guardado com a fonte", () => {
    expect(abrir([])).toContain("10.1234/rpa.2018.0012");
  });

  it("fonte editada à mão (sem DOI trazido) não mostra o aviso do Crossref", () => {
    const html = abrir(undefined);
    expect(html).toContain("Editar obra");
    expect(html).not.toContain("Crossref");
    expect(html).not.toContain("Conferir a obra do DOI");
  });
});

describe("formulário na tela", () => {
  const html = (tipo: (typeof TIPOS_NO_FORMULARIO)[number]) => {
    const base: Referencia = { id: "x", tipo, autores: [], titulo: "T" };
    return renderToStaticMarkup(createElement(FormularioDeReferencia, { base, existentes: [], aoSalvar: nada, aoCancelar: nada, maisDadosAbertos: true }));
  };

  for (const tipo of TIPOS_NO_FORMULARIO) {
    it(`${NOME_DO_TIPO_NA_TELA[tipo]}: mostra os campos do tipo, e o DOI no "+" (R0c-2)`, () => {
      const pagina = html(tipo);
      // Os campos raros aparecem como "+ rótulo" (5c-2); os do grupo da lei, só depois da pergunta.
      for (const c of camposDoTipo(tipo, primeiroCaso(tipo) || undefined)) {
        // Um dado de descrição que não é do tipo (o ISBN numa patente) só aparece quando a obra já o tem.
        if (c.fora) expect(mais(pagina, c.rotulo), c.rotulo).toBe(false);
        else if (c.raro) expect(mais(pagina, c.rotulo), c.rotulo).toBe(true);
        else if (c.grupo) expect(pagina, c.rotulo).toContain(PERGUNTA_DO_GRUPO[c.grupo]);
        else expect(pagina, c.rotulo).toContain(c.rotulo);
      }
      expect(pagina).toContain(DESCRICAO_DOS_TIPOS[tipo].rotuloDosAutores);
      expect(pagina).toContain("Data de acesso");
      expect(pagina).toContain("Ou data incerta");
      // Desde a R0c-2, o DOI é um campo de todos os tipos: fechado no "+ DOI" enquanto a obra não tem.
      expect(mais(pagina, "DOI")).toBe(true);
      expect(pagina).not.toContain("DOI guardado com a obra");
      expect(pagina.includes("Total de folhas")).toBe(tipo === "tese");
      expect(pagina.includes("Organizadores d")).toBe(tipo === "capitulo" || tipo === "evento" || tipo === "verbete");
      // O livro tem a caixa "são os organizadores", e a lei e a jurisprudência, a do Diário (5c-2); todos têm as notas.
      expect(pagina.includes('type="checkbox"')).toBe(tipo === "livro" || tipo === "lei" || tipo === "jurisprudencia");
      expect(pagina).toContain("Notas (tradução, publicação original…)");
    });
  }

  it("os campos raros já preenchidos aparecem abertos (5c-2): o nome conhecido, a sigla, a revista abreviada, a lei no Diário Oficial", () => {
    const artigo: Referencia = {
      id: "x",
      tipo: "artigo",
      autores: [{ sobrenome: "Castro", prenomes: "Francisco", nomeConhecido: "Francisco Castro" }, { instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }, { sobrenome: "Lima" }],
      titulo: "T",
      publicacao: { titulo: "Psicologia & Sociedade", tituloAbreviado: "Psicol. Soc." },
    };
    const pagina = renderToStaticMarkup(createElement(FormularioDeReferencia, { base: artigo, existentes: [], aoSalvar: nada, aoCancelar: nada }));
    expect(pagina).toContain('value="Francisco Castro"');
    expect(pagina).toContain('value="IBGE"');
    expect(pagina).toContain("Jurisdição (órgão de governo)");
    expect(pagina).toContain('value="Psicol. Soc."');
    expect(mais(pagina, "Nome abreviado da revista")).toBe(false);
    // A terceira autora não tem nome conhecido: o campo não abre (o "Nome pelo qual é conhecida" fica no ⋯ da linha, R6j).
    expect(pagina).toMatch(/id="[^"]*autores\.0\.conhecido"/);
    expect(pagina).not.toMatch(/id="[^"]*autores\.2\.conhecido"/);
    // A dica da decisão 23 ("escreva Brasil. Ministério da Saúde") saiu: a jurisdição tem campo próprio.
    expect(pagina).not.toContain("Brasil. Ministério da Saúde");
    const lei: Referencia = { id: "y", tipo: "lei", autores: [{ sobrenome: "Brasil" }], titulo: "Lei nº 10.406", publicacao: { titulo: "Diário Oficial da União", subtitulo: "seção 1" }, paginas: "1-74" };
    const daLei = renderToStaticMarkup(createElement(FormularioDeReferencia, { base: lei, existentes: [], aoSalvar: nada, aoCancelar: nada }));
    expect(daLei).toMatch(/type="checkbox" id="[^"]*grupo-lei-publicada" checked=""/);
    expect(daLei).toContain('value="Diário Oficial da União"');
    expect(daLei).toContain('value="1-74"');
  });

  const abrir = (base: Referencia | undefined, tipoEmDestaque?: { ultimo?: Referencia["tipo"] | null; menuAberto?: boolean }) =>
    renderToStaticMarkup(createElement(FormularioDeReferencia, { base, existentes: [], aoSalvar: nada, aoCancelar: nada, tipoEmDestaque: tipoEmDestaque ?? { ultimo: null }, maisDadosAbertos: true }));
  const nova = (tipo: Referencia["tipo"], extra: Partial<Referencia> = {}): Referencia => ({ id: "x", tipo, autores: [], titulo: "T", ...extra });

  it("o tipo numa lista (R6j): fechada, só o tipo escolhido; aberta, os 24 por grupos, com o escolhido marcado", () => {
    const fechado = abrir(nova("livro"));
    expect(fechado).toMatch(/class="tipo-lista"[^>]*aria-expanded="false"/);
    expect(fechado).toContain('<span class="tipo-lista__nome">Livro</span>');
    expect(fechado).not.toContain("menu-dos-tipos");
    expect(fechado).not.toContain("Patente");
    // Os botões redondos e o "Mais tipos…" (5f-4a) saíram.
    expect(fechado).not.toContain("tipo-botao");
    expect(fechado).not.toContain("Mais tipos…");

    const aberto = abrir(nova("livro"), { ultimo: null, menuAberto: true });
    expect(aberto).toMatch(/class="tipo-lista"[^>]*aria-expanded="true"/);
    for (const g of GRUPOS_DE_TIPOS) {
      expect(aberto, g.nome).toContain(`<h4>${g.nome}</h4>`);
      for (const t of g.tipos) expect(aberto, t).toContain(NOME_DO_TIPO_NA_TELA[t]);
    }
    expect(aberto.match(/class="tipo-item[ "]/g)).toHaveLength(24);
    expect(aberto.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(aberto).toMatch(/class="tipo-item sel"[^>]*aria-pressed="true"[^>]*>(<svg.*?<\/svg>)Livro/);
  });

  it("um tipo fora dos seis de antes aparece igual na lista", () => {
    expect(abrir(nova("patente"), { ultimo: "mapa" })).toContain('<span class="tipo-lista__nome">Patente</span>');
  });

  it("os tipos com casos perguntam qual é o caso; o tipo sem casos não pergunta", () => {
    for (const tipo of ["verbete", "filme-e-video", "documento-sonoro", "entrevista-e-correspondencia", "software-e-dados"] as const) {
      const pagina = abrir(nova(tipo));
      expect(pagina, tipo).toContain(PERGUNTA_DO_CASO[tipo]!);
      expect(pagina, tipo).toContain('role="radio"');
    }
    expect(abrir(nova("livro"))).not.toContain("escolha-segmentada");
  });

  it("o filme tem a direção aberta e o vídeo tem o canal; o podcast, quem apresenta", () => {
    const filme = abrir(nova("filme-e-video"));
    expect(filme).toContain("<legend>Direção</legend>");
    expect(mais(filme, "Produção")).toBe(true);
    expect(filme).not.toContain("Canal (vídeo na internet)");
    const video = abrir(nova("filme-e-video", { subtipo: "vídeo" }));
    expect(video).toContain("Canal (vídeo na internet)");
    expect(video).not.toContain("<legend>Direção</legend>");
    const podcast = abrir(nova("documento-sonoro", { subtipo: "podcast" }));
    expect(podcast).toContain("<legend>Quem apresenta</legend>");
    expect(mais(podcast, "Compositor")).toBe(false);
  });

  it("a carta tem o destinatário e o arquivo; a entrevista, a revista", () => {
    const carta = abrir(nova("entrevista-e-correspondencia", { subtipo: "carta" }));
    expect(carta).toContain("<legend>Destinatário</legend>");
    expect(carta).toContain("Arquivo ou acervo");
    expect(carta).not.toContain("Revista ou jornal (entrevista publicada)");
    const entrevista = abrir(nova("entrevista-e-correspondencia"));
    expect(entrevista).toContain("<legend>Quem entrevista</legend>");
    expect(entrevista).toContain("Revista ou jornal (entrevista publicada)");
  });

  it("a patente tem o depositante e as duas datas; a jurisprudência, a data do julgamento", () => {
    const patente = abrir(nova("patente"));
    expect(patente).toContain("<legend>Depositante</legend>");
    expect(patente).toContain("<legend>Data da concessão</legend>");
    expect(patente).toContain("<legend>Data do depósito</legend>");
    expect(mais(patente, "Titular")).toBe(true);
    expect(abrir(nova("jurisprudencia"))).toContain("<legend>Data do julgamento</legend>");
    expect(abrir(nova("livro"))).not.toContain("Data do julgamento");
  });

  it("a referência genérica tem a área do texto da referência com o itálico e o negrito", () => {
    const pagina = abrir(nova("generica", { textoPronto: [{ texto: "SILVA. " }, { texto: "Obra", italico: true }] }));
    expect(pagina).toContain("Texto da referência");
    expect(pagina).toContain("SILVA. *Obra*");
    expect(abrir(nova("livro"))).not.toContain("Texto da referência");
  });

  it("o tradutor abre a obra original; sem tradutor, a obra original é um “+”", () => {
    const sem = abrir(nova("livro"));
    expect(mais(sem, "Tradutor")).toBe(true);
    expect(mais(sem, "Ilustrador")).toBe(true);
    expect(mais(sem, "Obra original")).toBe(true);
    expect(sem).not.toContain("<legend>Obra original</legend>");
    const traduzido = abrir(nova("livro", { papeis: { tradutor: [{ sobrenome: "Souza", prenomes: "Paulo" }] } }));
    expect(traduzido).toContain("<legend>Tradutores</legend>");
    expect(traduzido).toContain("<legend>Obra original</legend>");
    expect(traduzido).toContain("Título da obra original");
    expect(mais(traduzido, "Tradutor")).toBe(false);
    expect(mais(traduzido, "Ilustrador")).toBe(true);
    // Um tipo que não aceita tradução não tem a obra original.
    expect(abrir(nova("site"))).not.toContain("Obra original");
  });

  it("um papel que a obra já traz de outro tipo aparece (um tradutor numa patente), para poder apagar", () => {
    const pagina = abrir(nova("patente", { papeis: { tradutor: [{ sobrenome: "Souza" }] } }));
    expect(pagina).toContain("<legend>Tradutores</legend>");
    expect(pagina).toContain('value="Souza"');
  });

  it("o capítulo pergunta se o livro é de organizadores ou de autores, e mostra só a lista da resposta", () => {
    const organizado = abrir(nova("capitulo"));
    expect(organizado).toContain("O livro é de");
    expect(organizado).toContain("<legend>Organizadores do livro</legend>");
    expect(organizado).not.toContain("<legend>Autores do livro</legend>");
    const deAutores = abrir(nova("capitulo", { publicacao: { titulo: "Raízes do Brasil", autores: [{ sobrenome: "Holanda", prenomes: "Sérgio" }] } }));
    expect(deAutores).toContain("<legend>Autores do livro</legend>");
    expect(deAutores).not.toContain("<legend>Organizadores do livro</legend>");
    expect(deAutores).toContain('value="Holanda"');
  });

  it("os dados raros ficam atrás de “Mais dados ›” (R6j, M-53): o formulário começa curto", () => {
    const curto = renderToStaticMarkup(createElement(FormularioDeReferencia, { base: nova("livro"), existentes: [], aoSalvar: nada, aoCancelar: nada }));
    expect(curto).toContain("Mais dados ›");
    expect(mais(curto, "ISBN")).toBe(false);
    expect(mais(curto, "DOI")).toBe(false);
  });

  it("os dados de descrição: o “+” do tipo, e o dado já preenchido aberto", () => {
    const livro = abrir(nova("livro"));
    for (const r of ["ISBN", "Volume", "Número de volumes", "Número de páginas", "Coleção", "Número na coleção", "Idioma", "Resumo", "Chave para outros programas"]) expect(mais(livro, r), r).toBe(true);
    expect(mais(livro, "ISSN")).toBe(false);
    expect(mais(abrir(nova("artigo")), "ISSN")).toBe(true);
    const cheio = abrir(nova("livro", { isbn: "978-85-359-1484-9", resumo: "Um ensaio.", chave: "freud2011" }));
    expect(cheio).toContain('value="978-85-359-1484-9"');
    expect(cheio).toContain("Um ensaio.</textarea>");
    expect(cheio).toContain('value="freud2011"');
    expect(mais(cheio, "ISBN")).toBe(false);
    // O ISBN de uma patente (veio de fora) aparece preenchido para a pessoa poder apagar.
    expect(abrir(nova("patente", { isbn: "978-85-359-1484-9" }))).toContain('value="978-85-359-1484-9"');
  });

  it("todo tipo com papéis tem o botão de cada papel que não é essencial", () => {
    for (const [tipo, papeis] of Object.entries(PAPEIS_DO_TIPO)) {
      const pagina = abrir(nova(tipo as Referencia["tipo"]));
      for (const p of papeis ?? []) {
        if (p.casos && !p.casos.includes(primeiroCaso(tipo as Referencia["tipo"]))) continue;
        expect(mais(pagina, p.botao) || pagina.includes(`<legend>${p.legenda}</legend>`), `${tipo} ${p.papel}`).toBe(true);
      }
    }
  });
});
