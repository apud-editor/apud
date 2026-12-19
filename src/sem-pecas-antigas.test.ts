// R6n-1: nada de antes da reforma em NENHUM arquivo de src/ (e não só nas telas de uma lista). Este teste lê o código inteiro:
// todo .ts, .tsx e .css de src/, menos os testes. Ele troca os três testes de lista das partes anteriores
// (editor-de-modelo-sem-pecas-antigas, escrita-sem-pecas-antigas e obras-sem-pecas-antigas) e guarda o que cada um provava
// a mais. Uma tela nova que volte a usar o botão .btn, o .mini, o <select>, a Janela antiga de src/telas/, os ícones de
// src/editor/icones ou uma variável de antes da reforma falha aqui, sem ninguém lembrar de pôr o arquivo dela numa lista.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";
import { VARIAVEIS_DE_ANTES } from "./tema/variaveis-de-antes";

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    return e.isDirectory() ? arquivosDe(caminho) : [caminho];
  });
}

const todos = arquivosDe("src").map((a) => a.split("\\").join("/"));
// A lista das variáveis que saíram (variaveis-de-antes.ts) cita os nomes de propósito: ela não conta.
const codigos = todos.filter((a) => /\.tsx?$/.test(a) && !/\.test\.tsx?$/.test(a) && a !== "src/tema/variaveis-de-antes.ts");
const estilos = todos.filter((a) => a.endsWith(".css"));
const texto = (a: string) => readFileSync(a, "utf-8");
const semComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** O arquivo para onde um import relativo aponta, sem a extensão ("src/telas/Janela"). */
function destinos(a: string): string[] {
  const alvos: string[] = [];
  for (const m of texto(a).matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) alvos.push(normalize(join(dirname(a), m[1])).split("\\").join("/"));
  return alvos;
}

describe("nada de antes da reforma em src/ inteiro (R6n-1)", () => {
  it("achou o código e os estilos do app inteiro", () => {
    expect(codigos.length).toBeGreaterThan(300);
    expect(estilos.length).toBeGreaterThan(45);
  });

  it("nenhum arquivo usa o botão .btn, o .mini ou a classe .seletor", () => {
    const achados: string[] = [];
    for (const a of codigos) {
      for (const m of semComentarios(texto(a)).matchAll(/className=(?:\{`|\{"|")([^"`]*)/g)) {
        if (/(^|[\s"`])(btn|mini|seletor)(?=[\s"`$]|$)/.test(m[1])) achados.push(`${a}: ${m[1].trim().slice(0, 60)}`);
      }
    }
    expect(achados).toEqual([]);
  });

  it("nenhum arquivo tem um <select>: a lista é a peça CampoComLista (ListaDaJanela)", () => {
    expect(codigos.filter((a) => /<select[\s>]/.test(semComentarios(texto(a))))).toEqual([]);
  });

  it("a Janela de src/telas/, o MenuSuspenso, o SeletorDoIdioma, o MenuDoTipo e os ícones de src/editor/icones não existem mais, e ninguém os importa", () => {
    const sairam = ["src/telas/Janela", "src/telas/MenuSuspenso", "src/telas/SeletorDoIdioma", "src/editor/MenuDoTipo", "src/editor/icones"];
    for (const s of sairam) expect(existsSync(`${s}.tsx`) || existsSync(`${s}.ts`), s).toBe(false);
    const achados: string[] = [];
    for (const a of [...codigos, ...todos.filter((t) => /\.test\.tsx?$/.test(t))]) {
      for (const d of destinos(a)) if (sairam.includes(d)) achados.push(`${a} importa ${d}`);
    }
    expect(achados).toEqual([]);
  });

  it("nenhuma variável de antes da reforma: o tema.css não as declara e nenhum arquivo as usa", () => {
    const tema = semComentarios(texto("src/tema/tema.css"));
    expect(VARIAVEIS_DE_ANTES.filter((v) => new RegExp(`${v}\\s*:`).test(tema))).toEqual([]);
    const achados: string[] = [];
    for (const a of [...codigos, ...estilos]) {
      const c = semComentarios(texto(a));
      for (const v of VARIAVEIS_DE_ANTES) if (new RegExp(`${v}(?![\\w-])`).test(c)) achados.push(`${a}: ${v}`);
    }
    expect(achados).toEqual([]);
  });

  it("nenhum estilo tem regra para as classes de antes (botão, faixas, janela e menu antigos)", () => {
    const velhas = /\.(btn|mini|seletor|faixa-erro|faixa-ok|janela-citacao|janela-fundo|janela-grupo|aviso-form|erro-campo|dica-campo|dica-form|mn-item|mn-menu|lista-de-tipos|tipo-botao|escolha-segmentada|linha-autor)\b/;
    const achados: string[] = [];
    for (const a of estilos) {
      for (const m of semComentarios(texto(a)).matchAll(/([^{}]+)\{/g)) if (velhas.test(m[1])) achados.push(`${a}: ${m[1].trim().slice(0, 60)}`);
    }
    expect(achados).toEqual([]);
  });

  it("nenhum código usa as classes de nota e erro de antes (.dica-form, .dica-campo, .aviso-form, .erro-campo)", () => {
    const achados = codigos.filter((a) => /className="[^"]*\b(dica-form|dica-campo|aviso-form|erro-campo)\b/.test(texto(a)));
    expect(achados).toEqual([]);
  });

  it("o Open Sans saiu: nenhuma letra, nenhum @font-face e nenhuma pasta dele", () => {
    expect(existsSync("public/fontes/open-sans")).toBe(false);
    // (Um trabalho do usuário pode pedir a Open Sans como fonte do texto: as tabelas de largura de src/word/ a conhecem. Aqui
    // vale só a letra da interface: os estilos e os arquivos de tela.)
    for (const a of estilos) expect(semComentarios(texto(a)), a).not.toMatch(/Open Sans|open-sans/i);
    expect(texto("src/telas/Sobre.tsx")).not.toMatch(/Open Sans/);
    // As fontes do PDF (Liberation, Carlito e Gelasio) não se mexem.
    for (const f of ["LiberationSans-Regular.ttf", "Carlito-Regular.ttf", "Gelasio-Regular.ttf"]) expect(existsSync(`public/fontes/${f}`), f).toBe(true);
  });

  // O que os três testes de lista provavam a mais:
  it("o formulário da obra: a alça do autor e os botões pequenos usam as peças (ícone mover, Botao quieto, lista da peça)", () => {
    const c = texto("src/telas/FormularioDeReferencia.tsx");
    expect(c).toContain('<Icone nome="mover"');
    expect(c).not.toMatch(/IconeDoEditor/);
    expect(c).toContain("ListaDaJanela");
  });

  it("o ⚙ e a alça dos blocos do texto usam os ícones configurar e mover da peça Icone", () => {
    const c = texto("src/editor/Ajustes.tsx");
    expect(c).toContain('<Icone nome="configurar"');
    expect(c).toContain('<Icone nome="mover"');
  });

  it("o último tipo saiu (gravado e nunca usado, pendência 38b): o arquivo, o teste e a propriedade do EscolhaDoTipo", () => {
    expect(existsSync("src/telas/ultimo-tipo.ts")).toBe(false);
    expect(existsSync("src/telas/ultimo-tipo.test.ts")).toBe(false);
    for (const a of ["src/telas/EscolhaDoTipo.tsx", "src/telas/FormularioDeReferencia.tsx", "src/telas/Gaveta.tsx"]) {
      expect(texto(a), a).not.toMatch(/ultimo-tipo|gravarUltimoTipo|lerUltimoTipo|ultimo\??: |tipoEmDestaque.*ultimo/);
    }
  });

  it("o crédito do citeproc-js fica no pé do conteúdo das três abas (Painel), e não em cada aba", () => {
    const painel = texto("src/telas/Painel.tsx");
    expect(painel.match(/<CreditoDoCiteproc /g)).toHaveLength(1);
    for (const aba of ["<TelaModelos", "<TelaBiblioteca", "<TelaTrabalhos"]) expect(painel.indexOf("<CreditoDoCiteproc")).toBeGreaterThan(painel.indexOf(aba));
  });

  it("a JanelaDoNome antiga não mora mais em JanelasDosModelos, e nenhuma faixa-erro/faixa-ok sobrou no código", () => {
    expect(texto("src/telas/JanelasDosModelos.tsx")).not.toContain("export function JanelaDoNome");
    expect(codigos.filter((a) => /faixa-(erro|ok)/.test(texto(a)))).toEqual([]);
  });

  it("a banca (linha inteira) não fica empurrada para a direita da linha de Configurações › Dados", () => {
    // A linha de antes (`.cfg-conteudo .pc-linha > .pc-controle`) alinha o conteúdo ao fim; na linha inteira ele tem de esticar.
    const css = texto("src/estilo/configuracoes-dados.css");
    expect(css).toMatch(/\.dd-linha\[data-cheia\] > \.pc-controle \{[^}]*justify-content: stretch;/);
    expect(css).toMatch(/\.dd-linha\[data-cheia\] > \.pc-controle > \.mb \{[^}]*flex: 1 1 auto;/);
  });
});
