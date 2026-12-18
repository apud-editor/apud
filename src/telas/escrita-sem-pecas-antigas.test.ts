// R6m-1: as janelas e janelinhas que sobraram na escrita, a Abertura e as páginas Dados, Escolhas do autor e Fora da norma das
// Configurações usam só as peças comuns (src/pecas/) e o estilo do sistema de design. Nada de antes da reforma: o botão
// .btn, o .mini, o <select> .seletor, as classes de nota e erro antigas (.dica-form, .aviso-form, .erro-campo), a Janela
// de src/telas/ e os ícones de src/editor/icones.

import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const arquivos = [
  // Janelas
  "src/editor/JanelaDoCronograma.tsx",
  "src/editor/JanelaDasRemissivas.tsx",
  "src/editor/JanelaDaNota.tsx",
  "src/telas/JanelaDaContagem.tsx",
  "src/telas/TrocaDeNorma.tsx",
  // Janelinhas do texto
  "src/editor/JanelinhaDoIdioma.tsx",
  "src/editor/JanelinhaDoTermo.tsx",
  "src/editor/JanelinhaDaObraNoBloco.tsx",
  "src/editor/JanelinhaDaReferencia.tsx",
  "src/editor/JanelinhaDeAjustes.tsx",
  // No texto
  "src/telas/ListaDeReferenciasNoTexto.tsx",
  "src/telas/ReferenciaDaObraNoTexto.tsx",
  // Abertura
  "src/telas/AberturaEmBlocos.tsx",
  "src/telas/MenuDeAdicionar.tsx",
  "src/telas/FolhaEmFaixas.tsx",
  "src/telas/ListaDeAfiliacoes.tsx",
  "src/telas/MiniaturaDoPdf.tsx",
  "src/telas/MembrosDaBanca.tsx",
  // Configurações
  "src/telas/CamposDosDados.tsx",
  "src/telas/EscolhasDoAutor.tsx",
  "src/telas/ForaDaNormaDoTrabalho.tsx",
  "src/telas/LinhaDeCampo.tsx",
  "src/telas/ListaDaJanela.tsx",
];
const codigo = (a: string) => readFileSync(a, "utf-8");

describe("as telas da escrita refeitas na R6m-1, sem as peças de antes da reforma", () => {
  it("todas existem (um arquivo que mudou de nome tem de mudar aqui)", () => {
    for (const a of arquivos) expect(existsSync(a), a).toBe(true);
  });

  it("nenhum .btn, .mini, select.seletor, nota ou erro de antes, Janela antiga ou ícones de src/editor/icones", () => {
    for (const a of arquivos) {
      const c = codigo(a);
      expect(c, `${a}: .btn`).not.toMatch(/className=(\{`|")[^"`]*\bbtn\b/);
      expect(c, `${a}: .mini`).not.toMatch(/className="[^"]*\bmini\b/);
      expect(c, `${a}: select.seletor`).not.toMatch(/className="[^"]*\bseletor\b/);
      expect(c, `${a}: <select>`).not.toContain("<select");
      expect(c, `${a}: nota ou erro de antes`).not.toMatch(/className="[^"]*\b(dica-form|dica-campo|aviso-form|erro-campo)\b|className="dica\b/);
      expect(c, `${a}: janelinha-chave`).not.toMatch(/janelinha-(chave|seg|rotulo|mover)/);
      expect(c, `${a}: Janela antiga`).not.toMatch(/from "(\.\/|\.\.\/telas\/)Janela"/);
      expect(c, `${a}: ícones antigos`).not.toMatch(/editor\/icones/);
    }
  });

  it("nenhuma variável de antes da reforma em style={{…}}", () => {
    for (const a of arquivos) expect(codigo(a), `${a}: variável de antes`).not.toMatch(/var\(--(tinta|aviso|cab|borda-forte|borda-antes|fundo-antes|fundo-claro|destaque-claro|destaque-escuro)/);
  });

  it("os estilos de antes que só estas telas usavam saíram do índice", () => {
    const indice = codigo("src/estilo/indice.css");
    for (const velho of ["abertura-recolhida.css", "cronograma-e-indice.css", "escolhas-do-autor.css", "como-entra-no-texto.css"]) expect(indice, velho).not.toContain(velho);
    for (const novo of ["janelas-da-escrita.css", "janelinhas-do-texto.css", "configuracoes-dados.css", "notas-e-fora-da-norma.css", "abertura-adicionar.css", "afiliacoes.css"]) expect(indice, novo).toContain(`@import "./${novo}";`);
  });

  it("a banca (linha inteira) não fica empurrada para a direita da linha de Configurações › Dados", () => {
    // A linha de antes (`.cfg-conteudo .pc-linha > .pc-controle`) alinha o conteúdo ao fim; na linha inteira ele tem de esticar.
    const css = codigo("src/estilo/configuracoes-dados.css");
    expect(css).toMatch(/\.dd-linha\[data-cheia\] > \.pc-controle \{[^}]*justify-content: stretch;/);
    expect(css).toMatch(/\.dd-linha\[data-cheia\] > \.pc-controle > \.mb \{[^}]*flex: 1 1 auto;/);
  });
});
