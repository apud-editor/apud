// A página do teste das equações no texto (equacao-no-texto.test.ts): o editor de texto do programa, com as equações dele.
import { Editor } from "@tiptap/core";
import type { Bloco } from "../../src/documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../../src/documento/tiptap";
import { avisarOsAtalhos, ligarOsAtalhosDoTrabalho } from "../../src/editor/atalhos-no-texto";
import { equacaoAberta } from "../../src/editor/equacao-aberta";
import { marcarAsLargas } from "../../src/editor/equacoes-largas";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { porEquacao } from "../../src/editor/por-equacao";
import type { Atalho } from "../../src/equacoes/atalhos";
import { carregarAPeca } from "../../src/equacoes/peca";
import "../../src/estilo/equacoes.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;

w.por = (blocos: Bloco[]) => {
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.innerHTML = "";
  editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  w.editor = editor;
};
/** Os atalhos do trabalho, como a tela dele os guarda. */
let atalhos: Atalho[] = [];
ligarOsAtalhosDoTrabalho(
  () => atalhos,
  (m) => ((atalhos = m.atalhos), avisarOsAtalhos(m.ida ?? null)),
);
w.atalhos = (novos?: Atalho[]) => (novos && ((atalhos = novos), avisarOsAtalhos()), atalhos);
/** O que iria para o arquivo agora, sem o parágrafo vazio que o editor guarda no fim. */
w.blocos = () => blocosDoEditor((editor as Editor).getJSON()).filter((b, i, l) => i < l.length - 1 || b.tipo !== "paragrafo" || b.trechos.length > 0);
/** O que o Alt+= faz (a tecla é da tela do trabalho). */
w.porUmaEquacao = () => porEquacao((editor as Editor).view);
w.marcarAsLargas = (lugares: number[]) => marcarAsLargas((editor as Editor).view, lugares);
w.sessao = equacaoAberta;
w.aberta = () => equacaoAberta() !== null;
/** Um fôlego da página: o React desenha, e o que esperava a vez acontece. */
w.folego = () => new Promise((f) => requestAnimationFrame(() => setTimeout(f, 0)));

// Só depois do primeiro teste, que é o de quem digita antes de ela chegar.
w.carregarAPeca = () => carregarAPeca().then(() => document.fonts.ready).then(() => {});
w.pronto = true;
