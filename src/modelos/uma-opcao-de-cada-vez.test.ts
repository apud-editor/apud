// R22b (decisão 24, a paridade entre as normas): a norma só dá os valores iniciais. Mudar uma opção nunca muda outra que a
// pessoa não tocou, em nenhum modelo do Apud nem num modelo da pessoa feito a partir de cada um. O caso que faltava: na APA,
// a letra e o tamanho eram uma escolha só, e trocar a letra mudava o tamanho.

import { describe, expect, it } from "vitest";
import { camposDoBloco, escritaDaLetra } from "../editor/campos-da-barra";
import { blocoAjustavel, escreverTodos, FONTES_DO_TRABALHO, linhasDaFonte } from "../editor/janelinha";
import { escritaDaLinha, linhasNaTela, opcoesDaLinha, valorDoModeloNaLinha } from "../editor/painel-controles";
import { linhasDosAssuntos } from "../telas/configuracoes-assuntos";
import { aplicarAjustes } from "./ajustes";
import { mudarOTrabalhoTodo } from "./alcance";
import { modeloDoTrabalho } from "./da-pessoa";
import { mudarNoModelo } from "./editar";
import { ELEMENTOS } from "./elementos";
import { modelosDoApud } from "./embutidos";
import { foraDaNormaNasEscolhas } from "./fora-da-norma";
import { porCimaDe, valorEfetivo } from "./herdar";
import { ABAS, linhasDoElemento, painelDoElemento, type LinhaDoPainel } from "./painel";
import type { Modelo, ModeloResolvido } from "./tipos";

/** Cada modelo do Apud e, de cada um, um modelo da pessoa: sem nada mudado e com outra letra e outro tamanho. */
const TODOS: Array<{ nome: string; base: ModeloResolvido; deCima?: ModeloResolvido; proprio?: Modelo }> = modelosDoApud().flatMap((base) => {
  const daPessoa = (nome: string, ajustes: Record<string, string>) => {
    const { modelo } = modeloDoTrabalho(base, ajustes, nome, { codigo: "m-2a2b2c2d2f2g", data: "26/12/2026" });
    return { nome, base: porCimaDe(base, modelo!), deCima: base, proprio: modelo! };
  };
  const de = base.identificacao.nome;
  return [{ nome: de, base }, daPessoa(`${de} da turma`, {}), daPessoa(`${de} em Arial 11`, { "Texto › fonte": "Arial", "Texto › tamanho": "11 pt" })];
});

const com = (base: ModeloResolvido, ajustes: Record<string, string>) => {
  const r = aplicarAjustes(base, ajustes);
  if (r.recusadas.length) throw new Error(r.mensagens.map((m) => m.texto).join("\n"));
  return r.modelo;
};
const doTexto = (m: ModeloResolvido) => [valorEfetivo(m, "texto", "fonte")!.texto, valorEfetivo(m, "texto", "tamanho")!.texto];
const escrever = (base: ModeloResolvido, ajustes: Record<string, string>, elemento: string, escrita: ReturnType<typeof escritaDaLinha>) => {
  const r = escreverTodos(base, ajustes, elemento, escrita);
  if (!r.ok) throw new Error(r.erro);
  return r.ajustes;
};
const linhaDoTexto = (base: ModeloResolvido, m: ModeloResolvido, propriedade: string) => {
  const s = painelDoElemento(base, m, "texto").secoes[0];
  return ABAS.flatMap((a) => s.abas[a]).find((l) => l.propriedade === propriedade)!;
};
const paragrafo = blocoAjustavel({ type: "paragraph", attrs: {} } as never) ?? { tipo: "parágrafo" as const, elemento: "paragrafo", excecoes: undefined };

describe.each(TODOS)("$nome: a letra e o tamanho são duas escolhas", ({ base, deCima, proprio }) => {
  const [letraDoModelo, tamanhoDoModelo] = doTexto(base);

  it("passar pelas cinco letras deixa o tamanho como estava, pela barra, pelas Configurações e pelas Opções do bloco", () => {
    for (const comeco of [{}, { "Texto › tamanho": "14 pt" }] as Array<Record<string, string>>) {
      const tamanho = doTexto(com(base, comeco))[1];
      const caminhos: Record<string, (m: ModeloResolvido, f: string) => ReturnType<typeof escritaDaLinha>> = {
        barra: (_, f) => escritaDaLetra(f).escrita,
        configurações: (m, f) => escritaDaLinha(linhaDoTexto(base, m, "fonte"), f),
        engrenagem: (m, f) => linhasDaFonte(m).find((l) => l.rotulo === "Fonte")!.opcoes!.find((o) => o.rotulo === f)!.escrita,
      };
      for (const [onde, escrita] of Object.entries(caminhos)) {
        let ajustes: Record<string, string> = comeco;
        for (const f of [...FONTES_DO_TRABALHO, ...FONTES_DO_TRABALHO].slice(1)) {
          ajustes = escrever(base, ajustes, "texto", escrita(com(base, ajustes), f));
          expect(doTexto(com(base, ajustes)), `${onde}, ${f}`).toEqual([f, tamanho]);
        }
      }
    }
  });

  it("trocar o tamanho deixa a letra como estava, pela barra, pelas Configurações e pelas Opções do bloco", () => {
    for (const comeco of [{}, { "Texto › fonte": "Georgia" }] as Array<Record<string, string>>) {
      const letra = doTexto(com(base, comeco))[0];
      for (const t of ["10 pt", "14 pt", "12 pt"]) {
        const m = com(base, comeco);
        const daBarra = mudarOTrabalhoTodo(base, comeco, "tamanho", t);
        if (!daBarra.ok) throw new Error(daBarra.erro);
        expect(doTexto(com(base, daBarra.resultado)), "barra").toEqual([letra, t]);
        expect(doTexto(com(base, escrever(base, comeco, "texto", escritaDaLinha(linhaDoTexto(base, m, "tamanho"), t)))), "configurações").toEqual([letra, t]);
        const daEngrenagem = linhasDaFonte(m).find((l) => l.rotulo === "Tamanho")!.opcoes!.find((o) => o.rotulo === t.replace(" pt", ""))!.escrita;
        expect(doTexto(com(base, escrever(base, comeco, "texto", daEngrenagem))), "engrenagem").toEqual([letra, t]);
      }
    }
  });

  it("“Voltar ao modelo” na letra não apaga o tamanho escolhido, e o contrário", () => {
    const ajustes = { "Texto › fonte": "Calibri", "Texto › tamanho": "13 pt" };
    const m = com(base, ajustes);
    for (const [propriedade, fica] of [
      ["fonte", [letraDoModelo, "13 pt"]],
      ["tamanho", ["Calibri", tamanhoDoModelo]],
    ] as const) {
      const l = linhaDoTexto(base, m, propriedade);
      expect(doTexto(com(base, escrever(base, ajustes, "texto", escritaDaLinha(l, valorDoModeloNaLinha(base, l)!))))).toEqual(fica);
    }
  });

  it.runIf(proprio)("no Editor de modelo, mudar uma não muda a outra", () => {
    const depois = (m: Modelo, p: string, v: string) => {
      const r = mudarNoModelo(deCima!, m, "texto", [[p, v]]);
      if (!r.ok) throw new Error(r.erro);
      return r.modelo;
    };
    expect(doTexto(porCimaDe(deCima!, depois(proprio!, "fonte", "Georgia")))).toEqual(["Georgia", tamanhoDoModelo]);
    expect(doTexto(porCimaDe(deCima!, depois(proprio!, "tamanho", "13 pt")))).toEqual([letraDoModelo, "13 pt"]);
  });

  it("a barra mostra as duas, cada uma na sua propriedade, e a letra não leva aviso de fora da norma", () => {
    const m = com(base, { "Texto › fonte": "Georgia" });
    const campos = camposDoBloco(m, base, paragrafo as never);
    expect([campos.letra.propriedade, campos.letra.valor, campos.tamanho.valor]).toEqual(["fonte", "Georgia", tamanhoDoModelo.replace(" pt", "")]);
    expect(foraDaNormaNasEscolhas(base, m)).toEqual([]);
  });
});

describe("as linhas de Configurações › Texto são as mesmas em todos os modelos", () => {
  const linhas = (base: ModeloResolvido) =>
    linhasDosAssuntos(base, base, { paginaDeTitulo: false })["pagina-e-texto"].map((g) => ({
      titulo: g.titulo,
      linhas: linhasNaTela(g.linhas).map((t) => ({ rotulo: t.rotulo, controle: t.controle, propriedade: t.linha.propriedade, opcoes: opcoesDaLinha(t.linha) })),
    }));
  const daAbnt = linhas(TODOS.find((t) => t.nome === "ABNT")!.base)[0];
  it.each(TODOS)("$nome", ({ base }) => {
    expect(linhas(base)[0]).toEqual(daAbnt);
    expect(daAbnt.linhas.map((l) => l.rotulo).slice(0, 2)).toEqual(["Fonte", "Tamanho"]);
  });
});

// ---------------------------------------------------------------------------
// A regra inteira: qualquer opção de aparência, de montagem (R27o-4) ou de opções, em qualquer modelo

/** Outro valor que a linha aceita, diferente do de agora; nada quando não dá para inventar um (um texto, uma lista). */
function outroValor(l: LinhaDoPainel): string | undefined {
  const outra = opcoesDaLinha(l).find((o) => o.toLocaleLowerCase("pt-BR") !== l.valor.toLocaleLowerCase("pt-BR"));
  if (outra) return outra;
  if (l.controle === "chave") return l.valor.toLocaleLowerCase("pt-BR") === "sim" ? "não" : "sim";
  if (l.controle === "espaçamento") return l.valor === "1,5" ? "simples" : "1,5";
  if (l.controle === "destaque") return l.valor === "itálico" ? "negrito" : "itálico";
  if (l.controle === "texto" && !/\d/.test(l.valor)) return `${l.valor} (outro)`;
  const medida = /^(\d+(?:,\d+)?) (cm|pt)$/.exec(l.valor);
  return medida ? `${String(Number(medida[1].replace(",", ".")) + 1).replace(".", ",")} ${medida[2]}` : undefined;
}

/** Os valores que cada elemento escreve, num texto por valor. */
const escritos = (m: ModeloResolvido) => new Map([...m.valores].flatMap(([el, ps]) => [...ps].map(([p, v]) => [`${el} › ${p}`, v.texto] as const)));

describe("mudar uma opção muda só ela, e vale em qualquer norma", () => {
  it.each(TODOS)("$nome", ({ base }) => {
    const antes = escritos(base);
    let mudadas = 0;
    for (const { id: elemento } of ELEMENTOS) {
      // As regras de citação que a norma fixa continuam fixas em toda norma (decisão de 24/11/2026): a pessoa troca as Escolhas do autor.
      if (!linhasDoElemento(elemento) || elemento === "citacoes") continue;
      const s = painelDoElemento(base, base, elemento).secoes[0];
      for (const l of ABAS.flatMap((a) => s.abas[a])) {
        const valor = outroValor(l);
        if (l.todosEm !== elemento || valor === undefined) continue;
        const chave = `${elemento} › ${l.propriedade}`;
        const ajustes = escrever(base, {}, elemento, escritaDaLinha(l, valor));
        // Antes da R22b, a margem de cima (na APA) e o lugar do número da página (na ABNT) davam erro: “essa regra é fixa na norma”.
        const depois = escritos(com(base, ajustes));
        const mudou = [...depois].filter(([k, v]) => antes.get(k) !== v).map(([k]) => k);
        expect(mudou, chave).toEqual([chave]);
        mudadas++;
      }
    }
    expect(mudadas).toBeGreaterThan(100);
  });
});
