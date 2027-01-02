// Parte 4b-1: o trabalho e os modelos da pessoa. "Salvar como modelo" (e
// passar a usar o modelo novo, com o mesmo PDF) e o modelo de agora ao abrir
// (o que entra sozinho e o que fica para perguntar, na 4b-3).

import { describe, expect, it } from "vitest";
import { carregarModelo, estilosDoApud } from "../../scripts/prova-lib";
import type { Trabalho } from "../arquivos/formato";
import { documentoParaTypstComLista as documentoParaTypst } from "../conversor/com-lista";
import { escreverArquivoDeModelo, modeloAPartirDe, novaRevisao, renomearModelo } from "../modelos/arquivo-de-modelo";
import { conferirModelosDaPessoa } from "../modelos/da-pessoa";
import { normaDoTrabalho } from "../modelos/norma";
import { caminho, propriedade } from "../modelos/elementos";
import type { Modelo, ModeloResolvido, ValorNoModelo } from "../modelos/tipos";
import { modeloAoAbrir } from "./modelo-ao-abrir";
import { modeloParaSalvar, oQueOsDadosLevam, trabalhoNoModeloNovo } from "./salvar-como-modelo";
import { trabalhoNovo } from "./trabalho";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = join(import.meta.dirname, "..", "..");
const doApud = ["em-branco.txt", "abnt.txt", "apa.txt"].map((nome) => ({ nome, conteudo: readFileSync(join(raiz, "modelos", nome), "utf8") }));
const abnt = carregarModelo("abnt.txt");
const embutido = (nome: string) => (nome === "ABNT" ? abnt : undefined);
const daPessoa = (...m: Modelo[]) => conferirModelosDaPessoa(doApud, m.map((x, i) => ({ nome: `${i}.apudmodelo`, conteudo: escreverArquivoDeModelo(x) })));
const semComentarios = (t: string) => t.split("\n").filter((l) => !l.startsWith("//")).join("\n");

function umTrabalho(modelo: ModeloResolvido, ajustes: Record<string, string> = {}): Trabalho {
  const t = trabalhoNovo(
    { dados: { tipo: "tcc", idioma: "pt-BR", titulo: "O acolhimento", autores: ["Ana Souza"], ano: 2026, instituicao: "Universidade Y", curso: "Psicologia", cidade: "Itajaí" }, resumo: null },
    modelo,
  );
  t.documento.blocos = [
    { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Um texto qualquer para o modelo." }] },
  ];
  return { ...t, ajustes: Object.keys(ajustes).length ? { [modelo.identificacao.nome]: ajustes } : {} };
}

describe("Salvar como modelo", () => {
  const ajustes = { "Texto › fonte": "Arial", "estilo, prenomes": "por extenso" };

  it("leva as escolhas e os dados da instituição; o trabalho no modelo novo sai com o mesmo código Typst", async () => {
    const t = umTrabalho(abnt, ajustes);
    expect(oQueOsDadosLevam(t.documento)).toBe("a instituição, o curso e a cidade");
    const r = modeloParaSalvar(abnt, ajustes, t.documento, "Meu TCC", true);
    if ("erro" in r) throw new Error(r.erro);
    expect(r.modelo.dadosDaInstituicao).toEqual({ instituicao: "Universidade Y", curso: "Psicologia", cidade: "Itajaí" });
    const [novo] = daPessoa(r.modelo);
    expect(novo.mensagens.filter((m) => m.gravidade === "erro")).toEqual([]);
    const agora = { ...t, ...trabalhoNoModeloNovo(t, novo.resolvido!) };
    expect(agora.ajustes).toEqual({});
    const antes = await documentoParaTypst(t.documento, normaDoTrabalho(abnt, estilosDoApud(), ajustes).modelo);
    const depois = await documentoParaTypst(agora.documento, normaDoTrabalho(agora.modelo, estilosDoApud(), {}).modelo);
    expect(semComentarios(depois)).toBe(semComentarios(antes));
  });

  it("um valor fora das opções da norma (o título curto \"não\" na APA) entra no modelo como mais uma opção, e o modelo é lido", async () => {
    // Achado pelo Francisco no Windows (4b-1): o modelo era gravado e recusado na leitura.
    const apa = carregarModelo("apa.txt");
    const escolhas = { "Página › Cabeçalho › título curto": "não" };
    const t = umTrabalho(apa, escolhas);
    const r = modeloParaSalvar(apa, escolhas, t.documento, "Revista Psicologia Política", false);
    if ("erro" in r) throw new Error(r.erro);
    const [novo] = daPessoa(r.modelo);
    expect(novo.mensagens.filter((m) => m.gravidade === "erro")).toEqual([]);
    const v = novo.resolvido!.valores.get("pagina.cabecalho")!.get("título curto")!;
    expect(v.texto).toBe("não");
    expect(v.situacao).toEqual({ tipo: "escolha", opcoes: ["só no modo profissional", "sempre", "não"] });
    const agora = { ...t, ...trabalhoNoModeloNovo(t, novo.resolvido!) };
    const antes = await documentoParaTypst(t.documento, normaDoTrabalho(apa, estilosDoApud(), escolhas).modelo);
    const depois = await documentoParaTypst(agora.documento, normaDoTrabalho(agora.modelo, estilosDoApud(), {}).modelo);
    expect(semComentarios(depois)).toBe(semComentarios(antes));
  });

  it("sem levar os dados, o modelo não tem a instituição; uma escolha que não vale fica de fora, e as outras vão (R27o-4)", () => {
    const t = umTrabalho(abnt);
    const r = modeloParaSalvar(abnt, {}, t.documento, "Sem dados", false);
    expect("modelo" in r && r.modelo.dadosDaInstituicao).toBeFalsy();
    const comUmaRuim = modeloParaSalvar(abnt, { "Texto › tamanho": "99 pt", "Texto › fonte": "Arial" }, t.documento, "X", true);
    expect("modelo" in comUmaRuim && [...comUmaRuim.modelo.diferencas].map(([el, v]) => [el, [...v.keys()]])).toEqual([["texto", ["fonte"]]]);
  });

  it("as escolhas guardadas para outro modelo ficam", () => {
    const t = { ...umTrabalho(abnt, ajustes), ajustes: { ABNT: ajustes, APA: { "Texto › fonte": "Arial" } } };
    expect(trabalhoNoModeloNovo(t, abnt).ajustes).toEqual({ APA: { "Texto › fonte": "Arial" } });
  });
});

describe("o modelo de agora ao abrir o trabalho", () => {
  const revista = modeloAPartirDe(abnt, "Revista X", { codigo: "m-aaaaaaaaaaaa", data: "01/12/2026" });
  const [comoEra] = daPessoa(revista);

  it("nada mudou: abre como está", () => {
    const t = umTrabalho(comoEra.resolvido!);
    expect(modeloAoAbrir(t, embutido, [comoEra])).toEqual({ trabalho: t, atualizado: false });
  });

  it("o modelo foi apagado ou é de outra pessoa: abre como está, com a cópia", () => {
    const t = umTrabalho(comoEra.resolvido!);
    expect(modeloAoAbrir(t, embutido, [])).toEqual({ trabalho: t, atualizado: false });
  });

  it("renomeado: entra sozinho, e as escolhas vão para o nome novo", () => {
    const t = umTrabalho(comoEra.resolvido!, { "Texto › fonte": "Arial" });
    const [renomeado] = daPessoa(renomearModelo(revista, "Revista Z"));
    const r = modeloAoAbrir(t, embutido, [renomeado]);
    expect(r.atualizado).toBe(true);
    expect(r.aPerguntar).toBeUndefined();
    expect(r.trabalho.modelo.identificacao.nome).toBe("Revista Z");
    expect(r.trabalho.ajustes).toEqual({ "Revista Z": { "Texto › fonte": "Arial" } });
  });

  it("um valor que muda o PDF: abre como está, e a pergunta fica para a tela \"o modelo mudou\"", () => {
    const t = umTrabalho(comoEra.resolvido!);
    const fonte: ValorNoModelo = { valor: { tipo: "texto", valor: "Arial" }, texto: "Arial", origem: "Normas da revista", situacao: { tipo: "ajustavel" }, de: "Revista X" };
    const mudado = novaRevisao({ ...revista, diferencas: new Map([["texto", new Map([["fonte", fonte]])]]) }, "A revista pede Arial.");
    const [agora] = daPessoa(mudado);
    expect(agora.mensagens.filter((m) => m.gravidade === "erro")).toEqual([]);
    const r = modeloAoAbrir(t, embutido, [agora]);
    expect(r.trabalho).toBe(t);
    expect(r.atualizado).toBe(false);
    expect(r.aPerguntar?.mudou.perguntar.length).toBeGreaterThan(0);
  });
});

describe("Salvar como modelo com qualquer escolha fora das opções da norma", () => {
  it("em todos os valores de escolha da ABNT e da APA, o modelo salvo é lido sem erro", () => {
    let conferidos = 0;
    for (const base of [abnt, carregarModelo("apa.txt")]) {
      for (const [el, props] of base.valores) {
        for (const [prop, v] of props) {
          if (v.situacao.tipo !== "escolha") continue;
          const outras = (propriedade(el, prop)?.tipo.opcoes ?? []).filter((o) => !(v.situacao as { opcoes: string[] }).opcoes.includes(o));
          for (const o of outras) {
            const escolhas = { [`${caminho(el)} › ${prop}`]: o };
            const t = umTrabalho(base, escolhas);
            const r = modeloParaSalvar(base, escolhas, t.documento, "Teste", false);
            if ("erro" in r) continue; // a escolha não vale no trabalho (uma regra de citação fora das opções): nada é gravado
            const [novo] = daPessoa(r.modelo);
            expect(novo.mensagens.filter((m) => m.gravidade === "erro"), `${caminho(el)} › ${prop}: ${o}`).toEqual([]);
            conferidos++;
          }
        }
      }
    }
    expect(conferidos).toBeGreaterThan(0);
  });
});
