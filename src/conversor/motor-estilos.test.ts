import { describe, expect, it } from "vitest";
import { tirarEstilos } from "./motor";

describe("tirarEstilos (0d-3)", () => {
  it("tira todos os blocos de estilo do SVG e deixa o resto igual", () => {
    const svg = '<svg class="typst-doc"><style type="text/css">.a {\n fill: none;\n}</style><style type="text/css"></style><g class="typst-page"><path d="M0 0"/></g></svg>';
    expect(tirarEstilos(svg)).toBe('<svg class="typst-doc"><g class="typst-page"><path d="M0 0"/></g></svg>');
  });
  it("não mexe num SVG sem estilo", () => {
    const svg = '<svg><g/></svg>';
    expect(tirarEstilos(svg)).toBe(svg);
  });
});
