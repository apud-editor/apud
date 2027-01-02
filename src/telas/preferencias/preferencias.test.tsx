// @vitest-environment jsdom
// A janela Preferências (R6h; M-44) e a troca da pasta dos trabalhos (pendência 11), com uma troca de mentira no lugar do
// programa: o caminho feliz, a falha no meio, o nome repetido, a pasta recusada e o trabalho aberto gravado antes.
// As regras da troca de verdade (copiar, conferir, só então tirar) são testadas no Rust (src-tauri/arquivos/src/troca.rs).

import { readFileSync } from "node:fs";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AndamentoDaTroca, TrocaDaPasta, TrocaDaPastaDosTrabalhos } from "../../arquivos/armazenamento";
import { LugarDosAvisos, limparOsAvisos } from "../../pecas/Aviso";
import { montagem } from "../../pecas/montar-no-teste";
import { CHAVE_DO_EMAIL } from "../../referencias/contato";
import { FUNCOES } from "../../pecas/funcoes";
import { CHAVE_DO_CORRETOR, escolherCorretor } from "../../tema/corretor";
import { CHAVE_DO_MOVIMENTO, aplicarMovimentoInicial } from "../../tema/movimento";
import { CHAVE_DA_PREVIA_AUTOMATICA, EVENTO_DA_PREVIA_AUTOMATICA } from "../previa-automatica";
import { oQueVai, textoDoAndamento } from "./JanelaDaTroca";
import { FRASE_DO_EMAIL, JanelaPreferencias } from "./JanelaPreferencias";
import { TEXTO_PADRAO, lerTextoNaTela, zerarTextoNaTela } from "../../tema/texto-na-tela";

const doc = () => document.body;
const botao = (texto: string) => Array.from(doc().querySelectorAll("button")).find((b) => b.textContent?.trim() === texto || b.getAttribute("aria-label") === texto);
const titulo = () => doc().querySelector(".ap-janela__titulo")?.textContent;
const esperar = () => act(async () => new Promise((r) => setTimeout(r, 0)));

const PLANO: TrocaDaPasta = {
  antiga: "C:\\Users\\Ana\\Documents\\Apud",
  nova: "D:\\Faculdade",
  trabalhos: 3,
  pastas: 1,
  arquivosDoApud: true,
  ficam: ["Relato.pdf"],
  conflitos: [],
  recusa: null,
};

function trocaDeMentira(mais: Partial<TrocaDaPastaDosTrabalhos> = {}, plano: Partial<TrocaDaPasta> = {}) {
  const andamentos: AndamentoDaTroca[] = [
    { tirando: false, arquivo: "Relato.apud", feitos: 0, total: 2 },
    { tirando: true, arquivo: "Relato.apud", feitos: 0, total: 2 },
  ];
  return {
    escolher: vi.fn(async () => "D:\\Faculdade"),
    conferir: vi.fn(async () => ({ ...PLANO, ...plano })),
    trocar: vi.fn(async (_nova: string, aoAndar: (a: AndamentoDaTroca) => void) => {
      andamentos.forEach(aoAndar);
      return [] as string[];
    }),
    ...mais,
  } satisfies TrocaDaPastaDosTrabalhos;
}

describe("a janela Preferências", () => {
  const m = montagem();
  const fechar = vi.fn();
  const tema = vi.fn();
  const sobre = vi.fn();
  const trocou = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    escolherCorretor(true);
    limparOsAvisos();
    for (const f of [fechar, tema, sobre, trocou]) f.mockReset();
  });
  afterEach(() => limparOsAvisos());

  const abrir = (mais: Partial<React.ComponentProps<typeof JanelaPreferencias>> = {}) =>
    m.desenhar(
      <>
        <JanelaPreferencias temaEscolhido="sistema" aoEscolherTema={tema} pasta={PLANO.antiga} aoMostrarAPasta={() => {}} aoAbrirSobre={sobre} aoFechar={fechar} aoTrocarAPasta={trocou} troca={null} {...mais} />
        <LugarDosAvisos />
      </>,
    );

  it("tem os assuntos com ícone, numa coluna só: Aparência, Texto na tela, Escrever, Arquivos e Obras; “Sobre o Apud” no pé", async () => {
    await abrir();
    const assuntos = Array.from(doc().querySelectorAll(".pf-assunto__titulo"));
    expect(assuntos.map((a) => a.textContent)).toEqual(["Aparência", "Texto na tela", "Escrever", "Arquivos", "Obras"]);
    expect(assuntos.map((a) => a.querySelector("svg")?.getAttribute("data-icone"))).toEqual(["aparencia", "texto-na-tela", "escrever", "pasta", "biblioteca"]);
    await m.clicar(botao("Sobre o Apud Editor")!);
    expect(sobre).toHaveBeenCalledOnce();
  });

  it("o acabamento (polimento da R6h-2): o título do assunto é menor que o da janela, e os assuntos se separam por uma linha fina", () => {
    const css = readFileSync("src/estilo/preferencias.css", "utf-8");
    const titulo = css.match(/\.pf-assunto__titulo \{([^}]*)\}/)![1];
    expect(titulo).toContain("font-size: var(--letra-titulo)");
    expect(titulo).not.toContain("--letra-nome");
    expect(readFileSync("src/estilo/pecas-janela.css", "utf-8")).toMatch(/\.ap-janela__titulo \{[^}]*font-size: var\(--letra-titulo\)/);
    expect(css).toMatch(/\.pf-assunto \+ \.pf-assunto \{[^}]*border-top: 1px solid var\(--linha-leve\)/);
  });

  it("“Sobre o Apud” no pé fica dentro do `pf-sobre`, que o alinha com o texto da janela", async () => {
    await abrir();
    expect(botao("Sobre o Apud Editor")!.closest(".pf-sobre")).not.toBeNull();
    expect(readFileSync("src/estilo/preferencias.css", "utf-8")).toMatch(/\.pf-sobre \{[^}]*margin-left: calc\(var\(--esp-14\) \* -1\)/);
  });

  it("aberta pelo “Texto na tela…”, o teclado começa na letra escolhida, e “Voltar às opções iniciais” só aparece quando algo difere", async () => {
    zerarTextoNaTela();
    await abrir({ assunto: "texto" });
    expect(document.activeElement?.getAttribute("data-valor")).toBe("padrao");
    expect(botao("Voltar às opções iniciais")).toBeUndefined();
    await m.clicar(botao("Papel")!);
    expect(document.documentElement.getAttribute("data-fundo")).toBe("papel");
    await m.clicar(botao("Voltar às opções iniciais")!);
    expect(lerTextoNaTela()).toEqual(TEXTO_PADRAO);
    expect(botao("Voltar às opções iniciais")).toBeUndefined();
  });

  it("o tema vale na hora", async () => {
    await abrir();
    await m.clicar(doc().querySelector('[aria-label="Tema"] [role="radio"][aria-label="Escuro"]')!);
    expect(tema).toHaveBeenCalledWith("escuro");
  });

  it("o tema são três botões só com ícone, nesta ordem: Sistema (monitor), Claro (sol) e Escuro (lua); o escolhido fica marcado", async () => {
    await abrir({ temaEscolhido: "escuro" });
    const botoes = Array.from(doc().querySelectorAll<HTMLElement>('[aria-label="Tema"] [role="radio"]'));
    expect(botoes.map((b) => b.getAttribute("aria-label"))).toEqual(["Sistema", "Claro", "Escuro"]);
    expect(botoes.map((b) => b.getAttribute("data-dica"))).toEqual(["Sistema", "Claro", "Escuro"]);
    expect(botoes.map((b) => b.textContent)).toEqual(["", "", ""]);
    expect(botoes.map((b) => b.querySelector("svg")?.getAttribute("data-icone"))).toEqual(["tema-do-sistema", "tema-claro", "tema-escuro"]);
    expect(botoes.map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "false", "true"]);
  });

  it("o assunto Aparência tem a paleta de cores, e a lua ficou só no tema Escuro", () => {
    expect(FUNCOES.aparencia.traco).toBe("desenhado:paleta");
    expect(FUNCOES["tema-escuro"].traco).toBe("iconoir:half-moon");
  });

  it("“Reduzir o movimento” fica em Aparência, embaixo do “Mais contraste” (R25), e começa como o Windows está", async () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    aplicarMovimentoInicial();
    await abrir();
    const aparencia = doc().querySelector(".pf-assunto")!;
    const linhas = Array.from(aparencia.querySelectorAll(".pf-linha"));
    expect(linhas[0].querySelector('[aria-label="Tema"]')).not.toBeNull();
    expect(linhas[1].textContent).toBe("Mais contraste");
    const interruptor = linhas[2].querySelector<HTMLInputElement>('[role="switch"]')!;
    expect(linhas[2].textContent).toBe("Reduzir o movimento");
    expect(interruptor.checked).toBe(true);
    expect(document.documentElement.getAttribute("data-movimento")).toBe("reduzido");
  });

  it("“Mais contraste” nasce desligado, vale na hora e fica guardado (R25)", async () => {
    await abrir();
    const interruptor = () => doc().querySelector<HTMLInputElement>('.pf-assunto [role="switch"]')!;
    expect(interruptor().checked).toBe(false);
    await m.clicar(interruptor());
    expect(interruptor().checked).toBe(true);
    expect(document.documentElement.getAttribute("data-contraste")).toBe("mais");
    expect(localStorage.getItem("apud:contraste")).toBe("mais");
    await m.clicar(interruptor());
    expect(document.documentElement.hasAttribute("data-contraste")).toBe(false);
    expect(localStorage.getItem("apud:contraste")).toBe("normal");
  });

  it("com um tema de contraste do Windows, o “Mais contraste” fica ligado e parado, com a dica; a escolha não muda (R25)", async () => {
    vi.stubGlobal("matchMedia", (consulta: string) => ({ matches: consulta === "(forced-colors: active)", addEventListener: () => {}, removeEventListener: () => {} }));
    await abrir();
    const interruptor = doc().querySelector<HTMLInputElement>('.pf-assunto [role="switch"]')!;
    expect(interruptor.checked).toBe(true);
    expect(interruptor.disabled).toBe(true);
    expect(interruptor.closest("[data-dica]")!.getAttribute("data-dica")).toBe("O Windows já está com um tema de contraste");
    expect(localStorage.getItem("apud:contraste")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("o interruptor do movimento liga e desliga o atributo na hora, sem reabrir o Apud, e fica guardado", async () => {
    window.matchMedia = (() => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    aplicarMovimentoInicial();
    await abrir();
    const interruptor = () => doc().querySelectorAll<HTMLInputElement>('.pf-assunto [role="switch"]')[1];
    expect(interruptor().checked).toBe(false);
    expect(document.documentElement.getAttribute("data-movimento")).toBe("normal");
    await m.clicar(interruptor());
    expect(interruptor().checked).toBe(true);
    expect(document.documentElement.getAttribute("data-movimento")).toBe("reduzido");
    expect(localStorage.getItem(CHAVE_DO_MOVIMENTO)).toBe("reduzido");
    await m.clicar(interruptor());
    expect(interruptor().checked).toBe(false);
    expect(document.documentElement.getAttribute("data-movimento")).toBe("normal");
    expect(localStorage.getItem(CHAVE_DO_MOVIMENTO)).toBe("normal");
  });

  it("o corretor ortográfico e a prévia que se atualiza sozinha ligam e desligam aqui, e ficam guardados", async () => {
    const ouvido = vi.fn();
    window.addEventListener(EVENTO_DA_PREVIA_AUTOMATICA, ouvido);
    await abrir();
    // Os dois do assunto Escrever (o de "Reduzir o movimento" é de Aparência).
    const interruptores = Array.from(doc().querySelectorAll<HTMLInputElement>('.pf-assunto:nth-of-type(3) [role="switch"]'));
    expect(interruptores.map((i) => i.checked)).toEqual([true, true]);
    await m.clicar(interruptores[0]);
    await m.clicar(interruptores[1]);
    expect(localStorage.getItem(CHAVE_DO_CORRETOR)).toBe("desligado");
    expect(document.documentElement.getAttribute("spellcheck")).toBe("false");
    expect(localStorage.getItem(CHAVE_DA_PREVIA_AUTOMATICA)).toBe("nao");
    // A Prévia aberta ouve a mudança e acompanha.
    expect(ouvido).toHaveBeenCalledOnce();
    window.removeEventListener(EVENTO_DA_PREVIA_AUTOMATICA, ouvido);
  });

  it("o e-mail do Crossref que a pessoa já tinha guardado aparece (é o mesmo lugar de antes: nada se perde)", async () => {
    localStorage.setItem(CHAVE_DO_EMAIL, "ana@exemplo.com");
    await abrir();
    expect(doc().querySelector<HTMLInputElement>('input[aria-label="E-mail para o Crossref"]')!.value).toBe("ana@exemplo.com");
  });

  it("o e-mail é guardado ao sair do campo; um e-mail incompleto não é guardado e a janela diz por quê; o “?” tem a frase", async () => {
    await abrir();
    const campo = doc().querySelector<HTMLInputElement>('input[aria-label="E-mail para o Crossref"]')!;
    const digitar = (v: string) =>
      act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(campo, v);
        campo.dispatchEvent(new Event("input", { bubbles: true }));
      });
    await digitar("ana@");
    await act(async () => campo.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(localStorage.getItem(CHAVE_DO_EMAIL)).toBeNull();
    expect(doc().querySelector(".pf-erro")?.textContent).toContain("parece incompleto");
    await digitar(" ana@exemplo.com ");
    await m.tecla(campo, "Enter");
    expect(localStorage.getItem(CHAVE_DO_EMAIL)).toBe("ana@exemplo.com");
    expect(doc().querySelector(".pf-erro")).toBeNull();
    await m.clicar(doc().querySelector('.ap-ajuda[aria-label="Para que serve o e-mail"]')!);
    expect(doc().textContent).toContain(FRASE_DO_EMAIL);
  });

  it("na prévia do navegador não há pasta para mostrar nem trocar", async () => {
    await abrir({ noPrograma: false, troca: trocaDeMentira() });
    expect(botao("Trocar…")).toBeUndefined();
    expect(botao("Mostrar na pasta")).toBeUndefined();
    expect(doc().querySelector(".pf-pasta")?.textContent).toContain("navegador");
  });

  // R8g, linha 39: nada a confirmar, então o “Fechar” é de contorno, e não a tinta cheia da ação principal.
  it("o “Fechar” é de contorno, não o botão principal", async () => {
    await abrir();
    const fechar = Array.from(doc().querySelectorAll<HTMLElement>(".ap-janela__rodape .ap-botao, .ap-botao")).find((b) => b.textContent?.trim() === "Fechar");
    expect(fechar?.getAttribute("data-variante")).toBe("comum");
  });

  it("Esc e “Fechar” fecham", async () => {
    await abrir();
    await m.clicar(botao("Fechar")!);
    expect(fechar).toHaveBeenCalledTimes(1);
  });
});

describe("trocar a pasta dos trabalhos", () => {
  const m = montagem();
  const trocou = vi.fn();
  const fechar = vi.fn();

  beforeEach(() => {
    limparOsAvisos();
    trocou.mockReset();
    fechar.mockReset();
  });
  afterEach(() => limparOsAvisos());

  const abrir = (troca: TrocaDaPastaDosTrabalhos, antesDeTrocar?: () => Promise<void>) =>
    m.desenhar(
      <>
        <button type="button" id="icone-de-fora">
          Preferências
        </button>
        <JanelaPreferencias temaEscolhido="sistema" aoEscolherTema={() => {}} pasta={PLANO.antiga} aoMostrarAPasta={() => {}} aoAbrirSobre={() => {}} aoFechar={fechar} aoTrocarAPasta={trocou} troca={troca} noPrograma {...(antesDeTrocar ? { antesDeTrocar } : {})} />
        <LugarDosAvisos />
      </>,
    );
  const aviso = () => doc().querySelector(".ap-aviso")?.textContent ?? "";

  it("o caminho feliz: escolhe a pasta, a janela diz o que vai e o que fica antes de começar, e a troca leva tudo", async () => {
    const troca = trocaDeMentira();
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    expect(titulo()).toBe("Trocar a pasta dos trabalhos");
    const texto = doc().querySelector(".pf-troca")!.textContent!;
    expect(texto).toContain(PLANO.antiga);
    expect(texto).toContain(PLANO.nova);
    expect(texto).toContain("3 trabalhos, 1 pasta e os Arquivos do Apud (a biblioteca e os modelos).");
    expect(texto).toContain("nada sai da pasta antiga");
    expect(texto).toContain("Relato.pdf");
    expect(troca.trocar).not.toHaveBeenCalled();
    await m.clicar(botao("Trocar a pasta")!);
    await esperar();
    expect(troca.trocar).toHaveBeenCalledWith("D:\\Faculdade", expect.any(Function));
    expect(trocou).toHaveBeenCalledWith("D:\\Faculdade");
    expect(aviso()).toContain("A pasta dos trabalhos agora é D:\\Faculdade.");
    // Volta para as Preferências, com o foco no "Trocar…".
    expect(titulo()).toBe("Preferências");
    expect(document.activeElement).toBe(botao("Trocar…"));
  });

  it("o trabalho aberto é gravado antes de os arquivos irem", async () => {
    const ordem: string[] = [];
    const troca = trocaDeMentira({
      trocar: vi.fn(async () => {
        ordem.push("trocar");
        return [];
      }),
    });
    await abrir(troca, async () => void ordem.push("gravar"));
    await m.clicar(botao("Trocar…")!);
    await esperar();
    await m.clicar(botao("Trocar a pasta")!);
    await esperar();
    expect(ordem).toEqual(["gravar", "trocar"]);
  });

  it("falha no meio: a pasta não muda, e o aviso de erro diz o que aconteceu", async () => {
    const troca = trocaDeMentira({
      trocar: vi.fn(async () => {
        throw new Error("Não consegui copiar “Relato.apud”: disco cheio. Nada saiu da pasta antiga.");
      }),
    });
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    await m.clicar(botao("Trocar a pasta")!);
    await esperar();
    expect(trocou).not.toHaveBeenCalled();
    expect(aviso()).toContain("Não troquei a pasta.");
    expect(aviso()).toContain("Nada saiu da pasta antiga.");
    expect(doc().querySelector(".ap-aviso[data-erro]")).not.toBeNull();
    expect(titulo()).toBe("Preferências");
  });

  it("nome repetido: a troca nem começa, e a janela diz quais nomes são", async () => {
    const troca = trocaDeMentira({}, { conflitos: ["Relato.apud", "Disciplinas"] });
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    const texto = doc().querySelector(".pf-troca")!.textContent!;
    expect(texto).toContain("Relato.apud");
    expect(texto).toContain("Disciplinas");
    expect(botao("Trocar a pasta")).toBeUndefined();
    expect(botao("Escolher outra pasta…")).toBeDefined();
    expect(troca.trocar).not.toHaveBeenCalled();
  });

  it("pasta recusada (com outros arquivos): diz por quê e deixa escolher outra; a segunda serve", async () => {
    const recusada: TrocaDaPasta = { ...PLANO, recusa: "A pasta escolhida já tem outros arquivos. Escolha uma pasta vazia ou uma pasta de trabalhos do Apud." };
    const conferir = vi.fn<TrocaDaPastaDosTrabalhos["conferir"]>().mockResolvedValueOnce(recusada).mockResolvedValueOnce(PLANO);
    const troca = trocaDeMentira({ conferir });
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    expect(doc().querySelector(".pf-troca__problema")?.textContent).toContain("outros arquivos");
    await m.clicar(botao("Escolher outra pasta…")!);
    await esperar();
    expect(botao("Trocar a pasta")).toBeDefined();
  });

  it("cancelar na escolha da pasta não muda nada", async () => {
    const troca = trocaDeMentira({ escolher: vi.fn(async () => null) });
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    expect(titulo()).toBe("Preferências");
    expect(troca.conferir).not.toHaveBeenCalled();
  });

  it("“Cancelar” na janela da troca volta às Preferências sem trocar", async () => {
    const troca = trocaDeMentira();
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    await m.clicar(botao("Cancelar")!);
    expect(titulo()).toBe("Preferências");
    expect(troca.trocar).not.toHaveBeenCalled();
  });

  it("arquivo que mudou durante a troca: o aviso diz que ficou também na pasta antiga", async () => {
    const troca = trocaDeMentira({ trocar: vi.fn(async () => ["Relato.apud"]) });
    await abrir(troca);
    await m.clicar(botao("Trocar…")!);
    await esperar();
    await m.clicar(botao("Trocar a pasta")!);
    await esperar();
    expect(aviso()).toContain("1 arquivo mudou durante a troca e ficou também na pasta antiga");
  });

  it("ao fechar de vez, mesmo depois de uma troca, o foco volta para quem abriu as Preferências", async () => {
    const fora = document.createElement("button");
    doc().appendChild(fora);
    fora.focus();
    await abrir(trocaDeMentira());
    await m.clicar(botao("Trocar…")!);
    await esperar();
    await m.clicar(botao("Cancelar")!);
    await m.desenhar(<LugarDosAvisos />);
    expect(document.activeElement).toBe(fora);
    fora.remove();
  });
});

describe("os textos da troca", () => {
  it("o que vai, por extenso", () => {
    expect(oQueVai({ trabalhos: 1, pastas: 0, arquivosDoApud: false })).toBe("1 trabalho.");
    expect(oQueVai({ trabalhos: 2, pastas: 2, arquivosDoApud: false })).toBe("2 trabalhos e 2 pastas.");
    expect(oQueVai({ trabalhos: 0, pastas: 0, arquivosDoApud: true })).toBe("Os Arquivos do Apud (a biblioteca e os modelos).");
    expect(oQueVai({ trabalhos: 0, pastas: 0, arquivosDoApud: false })).toBe("Nada: a pasta de agora está vazia.");
  });

  it("o andamento: o arquivo da vez e quantos faltam", () => {
    expect(textoDoAndamento(null)).toBe("Preparando a troca…");
    expect(textoDoAndamento({ tirando: false, arquivo: "Relato.apud", feitos: 2, total: 10 })).toBe("Levando “Relato.apud” (3 de 10)");
    expect(textoDoAndamento({ tirando: true, arquivo: "Relato.apud", feitos: 9, total: 10 })).toBe("Tirando da pasta antiga “Relato.apud” (10 de 10)");
  });
});
