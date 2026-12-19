// R8g (linha 35): a tela diz "Espaço antes: nenhum" (o espaço é masculino). O modelo e o arquivo continuam guardando "nenhuma",
// para o PDF e os arquivos não mudarem.
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { valorEfetivo } from "./herdar";
import { painelDoElemento, ABAS } from "./painel";
import { espacoEmBranco, textoNaTela } from "./valores";

const abnt = carregarModelo("abnt.txt");

describe("“nenhum” na tela, “nenhuma” guardada (R8g)", () => {
  it("textoNaTela troca só o espaço sem nada; o resto fica como está", () => {
    expect(textoNaTela("espaço antes", "nenhuma")).toBe("nenhum");
    expect(textoNaTela("espaço depois", "nenhuma")).toBe("nenhum");
    expect(textoNaTela("espaço antes", "1 linha")).toBe("1 linha");
    expect(textoNaTela("numeração", "nenhuma")).toBe("nenhuma");
  });

  it("o modelo aceita “nenhum” e “nenhuma” e guarda sempre “nenhuma”", () => {
    for (const escrito of ["nenhum", "nenhuma", "Nenhum"]) {
      const lido = espacoEmBranco().ler(escrito, "espaço antes");
      expect(lido).toMatchObject({ ok: true, texto: "nenhuma", valor: { tipo: "quantidade", numero: 0 } });
    }
  });

  it("o painel mostra “nenhum” no espaço antes do parágrafo, mas o modelo guarda “nenhuma”", () => {
    const painel = painelDoElemento(abnt, abnt, "paragrafo");
    const linha = ABAS.flatMap((a) => painel.secoes[0].abas[a]).find((l) => l.propriedade === "espaço antes")!;
    expect(linha.valor).toBe("nenhum");
    expect(valorEfetivo(abnt, "paragrafo", "espaço antes")?.texto).toBe("nenhuma");
  });
});
