// R6k-3, item 2: "como no texto" no tamanho e na entrelinha de todos os elementos, menos o Texto. Vale nas escolhas do
// trabalho e nos modelos, e segue o Texto também nas mudanças que vierem depois. No "só este" de um bloco, não vale
// (para seguir o texto, tira-se a exceção).

import { describe, expect, it } from "vitest";
import { carregarNorma, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { formaResolvida } from "../forma";
import { ELEMENTOS, propriedade } from "./elementos";
import { mudarSoEste } from "./excecoes";
import { COMO_NO_TEXTO } from "./valores";

describe("“como no texto” no tamanho e na entrelinha (R6k-3)", () => {
  it("vale em todo elemento que tem tamanho ou entrelinha, menos no Texto", () => {
    let vistos = 0;
    for (const e of ELEMENTOS) {
      for (const nome of ["tamanho", "entrelinha"]) {
        const def = propriedade(e.id, nome);
        if (!def) continue;
        const lido = def.tipo.ler(COMO_NO_TEXTO, nome);
        if (e.id === "texto") expect(lido.ok, `${e.id} › ${nome}`).toBe(false);
        else {
          expect(lido, `${e.id} › ${nome}`).toMatchObject({ ok: true, texto: COMO_NO_TEXTO });
          vistos++;
        }
        // O valor de sempre continua valendo.
        expect(def.tipo.ler(nome === "tamanho" ? "11 pt" : "1,5", nome).ok, `${e.id} › ${nome}`).toBe(true);
      }
    }
    expect(vistos).toBeGreaterThan(10);
  });

  it("nas escolhas do trabalho: a citação longa e as notas seguem o texto, também quando o texto muda depois", () => {
    const n = carregarNorma("abnt.txt", { "Citação longa › tamanho": "como no texto", "Citação longa › entrelinha": "como no texto", "Nota de rodapé › tamanho": "como no texto" });
    const f = formaResolvida(n.modelo);
    expect(f.citacoes.longa.tamanho).toEqual({ numero: 12, unidade: "pt" });
    expect(f.citacoes.longa.entrelinha).toBe(1.5);
    expect(f.notas.tamanho).toEqual({ numero: 12, unidade: "pt" });
    const depois = formaResolvida(carregarNorma("abnt.txt", { "Citação longa › tamanho": "como no texto", "Texto › tamanho": "14 pt", "Texto › entrelinha": "duplo", "Citação longa › entrelinha": "como no texto" }).modelo);
    expect(depois.citacoes.longa.tamanho).toEqual({ numero: 14, unidade: "pt" });
    expect(depois.citacoes.longa.entrelinha).toBe(2);
  });

  it("num modelo da pessoa: o valor fica gravado no arquivo do modelo e volta igual", () => {
    const n = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Modelo da revista", [["citacaoLonga", "tamanho", "como no texto"], ["referencias", "entrelinha", "como no texto"]]), { "Texto › tamanho": "11 pt" });
    expect(n.modelo.valores.get("citacaoLonga")?.get("tamanho")?.texto).toBe(COMO_NO_TEXTO);
    const f = formaResolvida(n.modelo);
    expect(f.citacoes.longa.tamanho).toEqual({ numero: 11, unidade: "pt" });
  });

  it("no “só este” de um bloco, não vale: a mensagem diz para tirar a exceção", () => {
    const n = carregarNorma("abnt.txt");
    for (const [elemento, nome] of [["paragrafo", "tamanho"], ["citacaoLonga", "entrelinha"], ["listas", "tamanho"]] as const) {
      const r = mudarSoEste(n.modelo, elemento, undefined, nome, COMO_NO_TEXTO);
      expect(r, `${elemento} › ${nome}`).toMatchObject({ ok: false });
      expect((r as { erro: string }).erro).toContain("tire a exceção");
    }
  });
});
