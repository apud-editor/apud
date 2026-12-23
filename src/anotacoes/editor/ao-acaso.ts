// Só para os testes (R15c): centenas de coisas ao acaso, em duas páginas ligadas. A cada passo, o que está na tela é o que está na
// loja, nenhum código se repete, e o que aparece num trabalho diz o mesmo que na obra. No fim, é o que se lê do disco.

import { closeHistory } from "@tiptap/pm/history";
import { TextSelection } from "@tiptap/pm/state";
import { expect } from "vitest";
import type { LojaDasAnotacoes } from "../guardada";
import type { AnotacaoMandada } from "../lendo/conversa";
import { criarQuemAtende } from "../lendo/quem-atende";
import { novoCodigo } from "../modelo";
import { ondeMora, conteudoDo } from "../mudancas";
import { blocosDeCima } from "./codigos";
import { blocosDaSelecao, comentar, duplicar, moverUmLugar, porBlocos, porNoFim, porCitacaoDaObra, tirarOsBlocos, transformar, type TipoDoBloco } from "./comandos";
import { blocoQueAparece } from "../mudancas";
import { nadaEscrito } from "./ligacao";
import { citacao, daObra, disco, dizem, doTrabalho, Mesa, obraDe, paginaDe, texto } from "./para-testes";

/** Um sorteio que se repete: o mesmo número dá sempre os mesmos passos. */
function sorteio(semente: number) {
  let s = semente;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * n);
  };
}

const semAsDoFim = (l: string[]) => {
  let fim = l.length;
  while (fim && l[fim - 1] === "") fim--;
  return l.slice(0, fim);
};

function conferir(loja: LojaDasAnotacoes, mesas: Mesa[], passo: string) {
  const a = loja.atual()!;
  const codigos = [...a.values()].flatMap((p) => p.blocos.map((b) => b.codigo));
  expect(new Set(codigos).size, `código repetido depois de ${passo}`).toBe(codigos.length);
  for (const m of mesas) {
    expect(new Set(m.codigos).size, `código repetido na tela depois de ${passo}`).toBe(m.codigos.length);
    const guardados = m.pagina ? (a.get(m.pagina)?.blocos ?? []) : [];
    // Sem página guardada, a tela só pode ter o que ainda não tem nada escrito.
    if (!m.pagina || !a.has(m.pagina)) {
      expect(nadaEscrito(m.blocos), `só na tela depois de ${passo}`).toBe(true);
      continue;
    }
    // As linhas vazias do fim da tela são só o lugar de escrever.
    expect(semAsDoFim(m.diz), `a tela e a loja depois de ${passo}`).toEqual(semAsDoFim(m.naLoja ?? []));
    expect(m.codigos.slice(0, guardados.length)).toEqual(guardados.map((b) => b.codigo));
    for (const [i, b] of guardados.entries()) {
      const no = m.editor.state.doc.child(i);
      expect(no.attrs.anotacao, `a ligação depois de ${passo}`).toBe(b.tipo === "aparece" ? b.anotacao : null);
      if (b.tipo !== "aparece") continue;
      const la = ondeMora(a, b.anotacao);
      if (!la && !paginaDe(loja, b.obra.codigo)) continue;
      expect(la, `ligada ao nada depois de ${passo}`).toBeDefined();
      expect(conteudoDo(b.copia)).toEqual(conteudoDo(la!.bloco));
    }
  }
  for (const p of a.values()) if (p.dono.tipo === "obra") expect(p.blocos.every((b) => b.tipo !== "aparece")).toBe(true);
}

/** Quais das duas páginas estão abertas numa tela. */
export type Arranjo = "só a obra" | "só o trabalho" | "as duas";

/** `comAnotar`: também o "+ Anotar" da coluna (R15d). Fica à parte porque um passo a mais muda o que sai de cada semente antiga.
 * `comPopUp`: e o que o pop-up "Anotar lendo" salva e desfaz, com as páginas abertas e alguém escrevendo nelas (R15e). */
export async function aoAcaso(semente: number, quantos: number, arranjo: Arranjo, comAnotar = false, comPopUp = false) {
  const d = disco();
  const loja = await d.abrir();
  const obra = loja.criarPagina(daObra("cndh"), [texto("a1", "Uma ideia sobre o texto"), citacao("a2", "O trecho que chamou a atenção", "bom"), texto("a3", "Mais uma", "item")])!.codigo;
  const trabalho = loja.criarPagina(doTrabalho("artigo"), [blocoQueAparece(loja.atual()!, "a2")!, texto("t1", "O plano")])!.codigo;
  const abertas = [arranjo !== "só o trabalho" ? new Mesa(loja, daObra("cndh"), obra) : null, arranjo !== "só a obra" ? new Mesa(loja, doTrabalho("artigo"), trabalho) : null];
  const mesas = abertas.filter((m): m is Mesa => !!m);
  const n = sorteio(semente);
  let guardado: Record<string, string> = { "text/plain": "de fora\ncom duas linhas" };
  const popUp = criarQuemAtende({ loja, biblioteca: { carregar: async () => ({}) as never, atual: () => null }, lerTrabalhos: async () => Promise.reject(new Error("sem a pasta")), pegarAAbertura: () => null, aoAbrirAPagina: () => {}, aoChegar: () => {} });
  const mandadas: AnotacaoMandada[] = [];
  const quantasVezes = (codigo: string) => [...loja.atual()!.values()].flatMap((p) => p.blocos).filter((b) => b.codigo === codigo || (b.tipo === "aparece" && b.anotacao === codigo)).length;
  const TIPOS: TipoDoBloco[] = ["texto", "titulo", "item", "tarefa", "citacao", "divisoria"];

  for (let passo = 0; passo < quantos; passo++) {
    const sorteada = n(2);
    const qual = arranjo === "as duas" ? sorteada : arranjo === "só a obra" ? 0 : 1;
    const m = abertas[qual]!;
    const e = () => m.editor.state;
    const total = e().doc.childCount;
    // O cursor, ou uma seleção, num lugar qualquer.
    if (n(2)) {
      const textos: number[] = [];
      e().doc.descendants((no, pos) => (no.isTextblock ? (textos.push(pos + 1 + n(no.content.size + 1)), false) : true));
      if (textos.length) {
        const de = textos[n(textos.length)];
        const ate = n(4) ? de : textos[n(textos.length)];
        m.view.dispatch(e().tr.setSelection(TextSelection.create(e().doc, Math.min(de, ate), Math.max(de, ate))));
      }
    }
    const bloco = blocosDeCima(e().doc)[n(total)];
    const passos: Record<string, () => unknown> = {
      escrever: () => m.escrever(["abc ", "x", "- ", "> ", "# "][n(5)]),
      enter: () => m.tecla("Enter"),
      backspace: () => m.tecla("Backspace"),
      delete: () => m.tecla("Delete"),
      quebra: () => m.tecla("Enter", { shiftKey: true }),
      mover: () => m.tecla(n(2) ? "ArrowUp" : "ArrowDown", { altKey: true }),
      desfazer: () => m.desfazer(),
      "desfazer muito": () => { for (let i = 0; i < 6; i++) m.desfazer(); },
      refazer: () => m.refazer(),
      copiar: () => { const c = m.copiar(); if (c["text/plain"]) guardado = c; },
      recortar: () => { if (blocosDaSelecao(e()).length < 1 || e().selection.empty) return; const c = m.recortar(); if (c["text/plain"]) guardado = c; },
      colar: () => m.colar(guardado),
      duplicar: () => { const tr = duplicar(e(), bloco.pos); if (tr) m.view.dispatch(tr); },
      apagar: () => { const i = n(total); m.view.dispatch(tirarOsBlocos(e(), i, i)); },
      transformar: () => { const tr = transformar(e(), bloco.pos, TIPOS[n(TIPOS.length)]); if (tr) m.view.dispatch(tr); },
      comentar: () => { const tr = comentar(e(), bloco.pos); if (tr) { m.view.dispatch(tr); m.escrever("nota"); } },
      "mover pelo menu": () => { const i = n(total); const tr = moverUmLugar(e(), i, i, n(2) ? "cima" : "baixo"); if (tr) m.view.dispatch(tr); },
      "trazer uma anotação": () => {
        if (qual === 0) return;
        const daObra = loja.atual()!.get(obra)?.blocos.filter((b) => b.tipo !== "divisoria") ?? [];
        const b = daObra.length ? blocoQueAparece(loja.atual()!, daObra[n(daObra.length)].codigo) : undefined;
        const tr = b && porBlocos(e(), [b]);
        if (tr) m.view.dispatch(tr);
      },
      "citação da obra": () => { if (qual === 1) { const tr = porCitacaoDaObra(e(), obraDe(n(3) ? "cndh" : "outra")); if (tr) { m.view.dispatch(tr); if (n(3)) m.escrever("novo"); } } },
      ...(comAnotar
        ? {
            // O bloco de escrever da coluna: o digitado, o colado e o que o "@" dele traz.
            "+ Anotar": () => {
              const qualDeles = n(qual === 1 ? 3 : 2);
              const daObra = loja.atual()!.get(obra)?.blocos.filter((b) => b.tipo !== "divisoria") ?? [];
              const codigo = novoCodigo("a");
              const b = qualDeles === 2 ? (daObra.length ? blocoQueAparece(loja.atual()!, daObra[n(daObra.length)].codigo) : undefined) : qualDeles ? citacao(codigo, "um trecho\ncolado") : texto(codigo, "uma ideia");
              if (b) m.view.dispatch(closeHistory(porNoFim(e(), b)));
            },
          }
        : {}),
      ...(comPopUp
        ? {
            "o pop-up salva": async () => {
              const noTrabalho = n(4) === 0;
              const { tipo: _t, ...artigo } = doTrabalho("artigo") as Extract<ReturnType<typeof doTrabalho>, { tipo: "trabalho" }>;
              const a: AnotacaoMandada = {
                codigo: novoCodigo("a"),
                alvo: noTrabalho ? { tipo: "trabalho", trabalho: artigo } : { tipo: "obra", obra: obraDe("cndh") },
                tipo: n(3) ? "citacao" : "texto",
                texto: [{ texto: `do pop-up ${passo}` }],
                ...(n(2) ? { comentario: [{ texto: "lido agora" }] } : {}),
                tambemEm: !noTrabalho && n(3) ? artigo : null,
              };
              expect((await popUp.salvar({ anotacao: a, abrir: false })).ok).toBe(true);
              mandadas.push(a);
              expect(quantasVezes(a.codigo), "a anotação do pop-up entra uma vez em cada página").toBe(a.tambemEm ? 2 : 1);
            },
            "o pop-up desfaz": async () => {
              const [a] = mandadas.splice(Math.max(0, mandadas.length - 1 - n(3)), 1);
              if (!a) return;
              expect((await popUp.desfazer({ codigo: a.codigo })).ok).toBe(true);
              expect(quantasVezes(a.codigo), "desfeita, a anotação do pop-up sai das duas páginas").toBe(0);
            },
          }
        : {}),
    };
    const nomes = Object.keys(passos);
    const nome = nomes[n(nomes.length)];
    await passos[nome]();
    if (comPopUp)
      for (const mesa of mesas) {
        // Como a tela: a página que nasceu por fora passa a ser a que está aberta.
        if (mesa.pagina && loja.atual()!.has(mesa.pagina)) continue;
        const daqui = [...loja.atual()!.values()].find((p) => (p.dono.tipo === "obra" ? p.dono.obra.codigo === "cndh" && mesa.dono.tipo === "obra" : p.dono.tipo === "trabalho" && mesa.dono.tipo === "trabalho"));
        if (daqui) mesa.adotar(daqui.codigo);
      }
    conferir(loja, mesas, `${nome} (passo ${passo}, página ${qual})`);
  }

  await loja.gravando();
  expect(loja.erroAoGravar()).toBeNull();
  const relida = await d.abrir();
  for (const m of mesas) expect(dizem(relida, m.pagina)).toEqual(m.naLoja);
  expect([...relida.atual()!.keys()].sort()).toEqual([...loja.atual()!.keys()].sort());
  for (const m of mesas) m.fechar();
}
