// W40: o aviso do canto de baixo não cobre a linha do cursor.
import { describe, expect, it } from "vitest";
import { FOLGA_EMBAIXO_DO_CURSOR, margemDeBaixo, margemPorCausaDoAviso, quantoRolarPorCausaDoAviso } from "./longe-do-aviso";

const area = { top: 100, bottom: 820, left: 300, right: 1100 };
const texto = { top: 100, bottom: 5000, left: 346, right: 1054 };
const aviso = { top: 760, bottom: 806, left: 900, right: 1384 };

describe("W40: o aviso e a linha do cursor", () => {
  it("a linha do cursor embaixo do aviso: o texto rola até ela ficar 8 px acima dele", () => {
    expect(quantoRolarPorCausaDoAviso(aviso, { top: 770, bottom: 790, left: 400, right: 401 }, texto)).toBe(38);
    // A linha que só encosta no aviso também sobe.
    expect(quantoRolarPorCausaDoAviso(aviso, { top: 735, bottom: 755, left: 400, right: 401 }, texto)).toBe(3);
  });

  it("a linha acima do aviso, ou sem aviso, ou o aviso ao lado do texto: nada rola", () => {
    expect(quantoRolarPorCausaDoAviso(aviso, { top: 700, bottom: 720, left: 400, right: 401 }, texto)).toBe(0);
    expect(quantoRolarPorCausaDoAviso(null, { top: 770, bottom: 790, left: 400, right: 401 }, texto)).toBe(0);
    expect(quantoRolarPorCausaDoAviso({ ...aviso, left: 1060 }, { top: 770, bottom: 790, left: 400, right: 401 }, texto)).toBe(0);
  });

  it("a margem de baixo da rolagem é a altura do aviso, com a folga; sem aviso sobre o texto, nenhuma", () => {
    expect(margemPorCausaDoAviso(aviso, area, texto)).toBe(68);
    expect(margemPorCausaDoAviso(null, area, texto)).toBe(0);
    expect(margemPorCausaDoAviso({ ...aviso, left: 1060 }, area, texto)).toBe(0);
  });
});

describe("R14b: a linha que se escreve não cola no pé", () => {
  it("há sempre uma folga de três ou quatro linhas, e o aviso, quando pede mais, vale", () => {
    expect(margemDeBaixo(0)).toBe(FOLGA_EMBAIXO_DO_CURSOR);
    expect(margemDeBaixo(68)).toBe(FOLGA_EMBAIXO_DO_CURSOR);
    expect(margemDeBaixo(140)).toBe(140);
  });
});
