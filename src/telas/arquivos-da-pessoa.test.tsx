// @vitest-environment jsdom
// R17a, os arquivos da pessoa: o que a revisão do código de 24/12/2026 achou na interface. Cada teste falharia sem a correção
// dele. (O que é do disco está em src-tauri/arquivos; a biblioteca, em src/biblioteca/juntar-de-fora.test.ts.)

import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BarreiraDoPopUp } from "../anotacoes/lendo/BarreiraDoPopUp";
import type { Armazenamento } from "../arquivos/armazenamento";
import { armazenamento } from "../arquivos/armazenamento";
import { motivoDaFalha, textoDoQueMudouPorFora } from "../arquivos/aviso-de-nao-salvar";
import { escreverConferido, lerArquivo, type Trabalho } from "../arquivos/formato";
import { comCopiaAntesDeGravar, SalvamentoAutomatico } from "../arquivos/salvamento";
import { documentoVazio, type Referencia } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { avisar, contagemDosAvisos, haAvisoNaTela, limparOsAvisos, LugarDosAvisos, tirarOsAvisosDesde, tirarOsAvisosDoArquivo } from "../pecas/Aviso";
import { abrirOPedido } from "../janela/pedido-de-abrir";
import { criarOTrabalho } from "./comecar/criar-o-trabalho";
import { BarreiraDeErro } from "./BarreiraDeErro";
import { adicionarAoTrabalho } from "./obras/adicionar-ao-trabalho";
import { registrarImpedimento } from "./o-que-se-perderia";
import { podeFechar, registrarAntesDeSair, registrarAvisoAoSair, VALE_O_AVISO_POR } from "./sair";
import { abrirOTrabalho } from "./trabalhos/abrir-o-trabalho";
import { renomearOTrabalho, semTrocaDeNome } from "./trabalhos/renomear";
import { travarSemAbrir } from "./trabalhos/travar-sem-abrir";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const trabalho = (nome: string): Trabalho => ({ nome, modelo: modeloEmbutido("ABNT")!, ajustes: {}, criadoEm: "2026-12-01T10:00:00.000Z", modificadoEm: "2026-12-01T10:00:00.000Z", documento: documentoVazio() });
const textoNaTela = () => document.querySelector(".ap-aviso")?.textContent ?? null;

let div: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  div = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(div);
});
afterEach(() => {
  act(() => raiz.unmount());
  div.remove();
  limparOsAvisos();
  localStorage.clear();
  vi.useRealTimers();
});

describe("o salvamento depois de sair do trabalho", () => {
  const disco = (salvar: Armazenamento["salvar"]) => ({ ...armazenamento, salvar });

  it("uma mudança que chega depois (o “Desfazer” de um aviso) não grava o texto velho", async () => {
    vi.useFakeTimers();
    const salvar = vi.fn(async () => null);
    const s = new SalvamentoAutomatico({ armazenamento: disco(salvar), arquivo: "a.apud", conteudo: () => "velho" });
    s.comecar();
    s.houveMudanca();
    await s.salvarAgora();
    s.encerrar();
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(salvar).toHaveBeenCalledTimes(1);
  });

  it("uma gravação que falha enquanto se sai não é tentada de novo por trás da tela seguinte", async () => {
    vi.useFakeTimers();
    let falhar = (_: Error) => {};
    const salvar = vi.fn(() => new Promise<null>((_, r) => (falhar = r)));
    const s = new SalvamentoAutomatico({ armazenamento: disco(salvar), arquivo: "a.apud", conteudo: () => "x" });
    s.houveMudanca();
    await vi.advanceTimersByTimeAsync(1000);
    s.encerrar();
    falhar(new Error("presa"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(salvar).toHaveBeenCalledTimes(1);
  });

  it("o trabalho que mudou por fora: a tela fica sabendo onde está a cópia, também num trabalho convertido", async () => {
    for (const guarda of [disco(async () => "Cópias/a.apud"), comCopiaAntesDeGravar({ ...disco(async () => "Cópias/a.apud"), guardarCopia: async () => "" }, 40)]) {
      const copias: string[] = [];
      const s = new SalvamentoAutomatico({ armazenamento: guarda, arquivo: "a.apud", conteudo: () => "x", aoGuardarODeFora: (c) => copias.push(c) });
      s.houveMudanca();
      await s.salvarAgora();
      expect(copias).toEqual(["Cópias/a.apud"]);
      s.encerrar();
    }
    expect(motivoDaFalha("o arquivo mudou fora do programa, e só gravo por cima dele depois de guardar uma cópia: o disco está cheio")).toContain("mudou fora do programa");
  });
});

describe("o aviso do trabalho que mudou por fora (R18a)", () => {
  it("continua na lista e com outro trabalho aberto: diz o nome, e nada de “este trabalho” nem “nesta tela”", () => {
    const texto = textoDoQueMudouPorFora("Relatório de estágio");
    expect(texto).toMatch(/^O trabalho “Relatório de estágio” mudou fora do programa/);
    expect(texto).not.toMatch(/este trabalho|nesta tela/i);
    expect(readFileSync(join(process.cwd(), "src/telas/TelaDoTrabalho.tsx"), "utf8")).toContain("textoDoQueMudouPorFora(nomeSalvo.current)");
  });
});

describe("os avisos com ações", () => {
  it("os de um trabalho saem com ele; os sem ação e os que não dependem dele ficam", async () => {
    await act(async () => raiz.render(<LugarDosAvisos />));
    const acoes = [{ rotulo: "Desfazer", aoClicar() {} }];
    const antes = contagemDosAvisos();
    await act(async () => void avisar({ texto: "As obras estão travadas", acoes }));
    await act(async () => tirarOsAvisosDesde(antes));
    expect(haAvisoNaTela()).toBe(false);
    for (const dados of [{ texto: "Salvo" }, { texto: "Renomeado", acoes, ficaAoSair: true as const }]) {
      await act(async () => void avisar(dados));
      await act(async () => tirarOsAvisosDesde(antes));
      expect(textoNaTela()).toContain(dados.texto);
    }
    // O de antes de o trabalho abrir não é dele.
    await act(async () => void avisar({ texto: "Movido", acoes }));
    await act(async () => tirarOsAvisosDesde(contagemDosAvisos()));
    expect(textoNaTela()).toContain("Movido");
  });

  it("o que espera atrás de um erro também sai", async () => {
    await act(async () => raiz.render(<LugarDosAvisos />));
    const antes = contagemDosAvisos();
    await act(async () => {
      avisar({ texto: "Um erro", erro: true });
      avisar({ texto: "Travadas", acoes: [{ rotulo: "Desfazer", aoClicar() {} }] });
    });
    await act(async () => tirarOsAvisosDesde(antes));
    await act(async () => document.querySelector<HTMLElement>('[aria-label="Fechar o aviso"]')!.click());
    expect(haAvisoNaTela()).toBe(false);
  });

  it("abrir um trabalho tira o “Desfazer” que mexeria no arquivo dele, e só esse", async () => {
    await act(async () => raiz.render(<LugarDosAvisos />));
    const ateAbrir = ["TCC/Relato.apud"];
    await act(async () => void avisar({ texto: "Movido", acoes: [{ rotulo: "Desfazer", aoClicar() {} }], ateAbrir }));
    await act(async () => tirarOsAvisosDoArquivo("Outro.apud"));
    expect(haAvisoNaTela()).toBe(true);
    await act(async () => tirarOsAvisosDoArquivo("TCC/Relato.apud"));
    expect(haAvisoNaTela()).toBe(false);
  });
});

describe("o aviso de que um trabalho não abriu", () => {
  const abrir = (arquivo: string, antesDeTrocar?: () => Promise<boolean>) => act(async () => void (await abrirOTrabalho(arquivo, () => {}, antesDeTrocar)));
  const bom = () => armazenamento.criar("Bom", escreverConferido(trabalho("Bom")));
  beforeEach(async () => {
    await act(async () => raiz.render(<LugarDosAvisos />));
  });

  it("sai quando um trabalho abre, e o que esperava atrás dele aparece", async () => {
    const arquivo = await bom();
    await abrir(await armazenamento.criar("Estragado", "{ estragado"));
    expect(textoNaTela()).toContain("Não consegui abrir Estragado");
    await act(async () => void avisar({ texto: "Salvo" }));
    await abrir(arquivo);
    expect(textoNaTela()).not.toContain("Não consegui abrir");
    expect(textoNaTela()).toContain("Salvo");
  });

  it("também o do arquivo de fora da pasta", async () => {
    const meios = { lerDeFora: async () => Promise.reject(new Error("o arquivo não foi encontrado")), criar: async () => "" };
    await act(async () => void (await abrirOPedido({ caminho: "C:\\Downloads\\Recebido.apud", naPasta: null }, async () => true, meios)));
    expect(textoNaTela()).toContain("Não consegui abrir “Recebido.apud”");
    await abrir(await bom());
    expect(haAvisoNaTela()).toBe(false);
  });

  it("sai também quando a pessoa cria um trabalho, que já abre", async () => {
    await abrir(await armazenamento.criar("Estragado", "{ estragado"));
    await act(async () => void (await criarOTrabalho(trabalho("Novo"))));
    expect(haAvisoNaTela()).toBe(false);
  });

  it("fica se nenhum trabalho abriu depois, e se a falha é de um pedido mais novo que o que abriu", async () => {
    const arquivo = await bom();
    const estragado = await armazenamento.criar("Estragado", "{ estragado");
    await abrir(estragado);
    await abrir(arquivo, async () => false);
    expect(textoNaTela()).toContain("Não consegui abrir Estragado");
    await act(async () => limparOsAvisos());
    await abrir(arquivo, async () => {
      await abrirOTrabalho(estragado, () => {});
      return true;
    });
    expect(textoNaTela()).toContain("Não consegui abrir Estragado");
  });

  it("os outros erros ficam", async () => {
    await act(async () => void avisar({ texto: "Não consegui salvar.", erro: true }));
    await abrir(await bom());
    expect(textoNaTela()).toContain("Não consegui salvar.");
  });
});

describe("abrir outro trabalho com um aberto", () => {
  it("grava de novo depois de ler o outro, logo antes de trocar; se não gravar, não troca", async () => {
    const arquivo = await armazenamento.criar("Outro", escreverConferido(trabalho("Outro")));
    const ordem: string[] = [];
    const ler = vi.spyOn(armazenamento, "ler").mockImplementation(async (a, abrindo) => (ordem.push(`ler ${a} ${abrindo}`), JSON.parse(localStorage.getItem(`apud:previa:${a}`)!).conteudo));
    try {
      expect(await abrirOTrabalho(arquivo, () => void ordem.push("trocar"), async () => (ordem.push("gravar"), true))).toBe(true);
      expect(ordem).toEqual([`ler ${arquivo} true`, "gravar", "trocar"]);
      expect(await abrirOTrabalho(arquivo, () => void ordem.push("trocar de novo"), async () => false)).toBe(false);
      expect(ordem).not.toContain("trocar de novo");
    } finally {
      ler.mockRestore();
    }
  });
});

describe("abrir outro trabalho no meio de uma troca de nome", () => {
  it("a troca passa na frente, sem um esperar pelo outro, e o arquivo é lido de novo", async () => {
    const arquivo = await armazenamento.criar("Pedido", escreverConferido(trabalho("Pedido")));
    const deLa = await armazenamento.criar("Fechado", escreverConferido(trabalho("Fechado")));
    let leituras = 0;
    const daGuarda = armazenamento.ler.bind(armazenamento);
    const ler = vi.spyOn(armazenamento, "ler").mockImplementation(async (a, abrindo) => (leituras += a === arquivo ? 1 : 0, daGuarda(a, abrindo)));
    let troca: Promise<unknown> | null = null;
    const abriu = vi.fn();
    const comeco = Date.now();
    try {
      await abrirOTrabalho(arquivo, abriu, async () => {
        troca ??= renomearOTrabalho({ arquivo: deLa, nome: "Fechado" }, "Outro nome");
        await semTrocaDeNome();
        return true;
      });
    } finally {
      ler.mockRestore();
    }
    expect(Date.now() - comeco).toBeLessThan(5000);
    expect(abriu).toHaveBeenCalledTimes(1);
    expect(leituras).toBe(2);
    await troca;
  });
});

describe("mexer num trabalho sem abri-lo", () => {
  const antigo = readFileSync(join(import.meta.dirname, "..", "arquivos", "exemplos", "trabalho-de-teste-versao-40.apud"), "utf8");
  const disco = (texto: string) => {
    const d = { texto, passos: [] as string[] };
    return { d, guarda: { ler: async () => d.texto, salvar: async (_: string, t: string) => void (d.passos.push("salvar"), (d.texto = t)), guardarCopia: async (_: string, v: number) => (d.passos.push(`cópia da ${v}`), "") } };
  };
  const obra: Referencia = { id: "nova", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "J." }], titulo: "Uma obra nova", data: { ano: 2020 } };

  it("travar as obras e adicionar uma obra convertem um arquivo antigo: uma cópia dele vai antes", async () => {
    const a = disco(antigo);
    await travarSemAbrir(a.guarda, "t.apud");
    expect(a.d.passos).toEqual(["cópia da 40", "salvar"]);
    const b = disco(antigo);
    await adicionarAoTrabalho(b.guarda, "t.apud", [{ codigo: "bnova", revisao: 1, cadastradaEm: "", modificadaEm: "", obra: { ...obra, id: "bnova" } }]);
    expect(b.d.passos).toEqual(["cópia da 40", "salvar"]);
    // O de agora não precisa.
    const c = disco(escreverConferido(trabalho("T")));
    await travarSemAbrir(c.guarda, "t.apud");
    expect(c.d.passos).toEqual(["salvar"]);
    expect(lerArquivo(c.d.texto).ok).toBe(true);
  });
});

describe("fechar o programa", () => {
  const nada = { mandarTudo: async () => [] };
  const semErro = { gravarAoSair: async () => null } as never;
  const fechar = (agora: number) => podeFechar(semErro, nada, semErro, agora);

  it("com um modelo ou uma anotação por salvar, avisa antes", async () => {
    await act(async () => raiz.render(<LugarDosAvisos />));
    const parar = registrarAntesDeSair(async () => null);
    const tirar = registrarImpedimento(() => "o modelo aberto tem mudanças por salvar; salve ou saia sem salvar");
    let pode = true;
    await act(async () => void (pode = await fechar(0)));
    expect(pode).toBe(false);
    expect(textoNaTela()).toContain("O modelo aberto tem mudanças por salvar; salve ou saia sem salvar. Para sair mesmo assim, feche a janela de novo.");
    expect(await fechar(1000)).toBe(true);
    tirar();
    expect(await fechar(2000)).toBe(true);
    parar();
  });

  it("diz tudo o que falta, e um motivo novo é avisado também", async () => {
    const avisos: string[] = [];
    const pararDeAvisar = registrarAvisoAoSair((m) => avisos.push(m));
    let falha: string | null = null;
    const parar = registrarAntesDeSair(async () => falha);
    await act(async () => raiz.render(<LugarDosAvisos />));
    const tirar = registrarImpedimento(() => "há uma anotação por salvar");
    let pode = true;
    await act(async () => void (pode = await fechar(0)));
    expect(pode).toBe(false);
    falha = "o disco está cheio";
    expect(await fechar(1000)).toBe(false);
    expect(avisos).toEqual(["Há uma anotação por salvar. Não consegui salvar antes de fechar: o disco está cheio. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo."]);
    expect(await fechar(2000)).toBe(true);
    tirar();
    parar();
    pararDeAvisar();
  });

  it("um aviso de muito antes não vale mais: a falha de agora também é avisada", async () => {
    const avisos: string[] = [];
    const pararDeAvisar = registrarAvisoAoSair((m) => avisos.push(m));
    const parar = registrarAntesDeSair(async () => "o disco está cheio");
    expect(await fechar(0)).toBe(false);
    expect(await fechar(VALE_O_AVISO_POR + 1)).toBe(false);
    expect(avisos).toHaveLength(2);
    expect(await fechar(VALE_O_AVISO_POR + 2)).toBe(true);
    parar();
    pararDeAvisar();
  });
});

describe("uma tela que quebra", () => {
  const calado = () => vi.spyOn(console, "error").mockImplementation(() => {});
  const Quebra = () => {
    throw new Error("quebrou");
  };

  it("grava o trabalho aberto, diz se não gravou e oferece a volta aos trabalhos", async () => {
    const erros = calado();
    const gravar = vi.fn(async () => "o disco está cheio" as string | null);
    const Programa = () => {
      const [vez, setVez] = useState(0);
      return (
        <BarreiraDeErro key={vez} gravar={gravar} aoVoltar={() => setVez(1)}>
          {vez === 0 ? <Quebra /> : <p>Os trabalhos</p>}
        </BarreiraDeErro>
      );
    };
    await act(async () => raiz.render(<Programa />));
    expect(gravar).toHaveBeenCalledTimes(1);
    expect(div.textContent).toContain("Algo deu errado nesta tela");
    expect(div.textContent).toContain("As últimas mudanças do trabalho não foram salvas: o disco está cheio.");
    await act(async () => div.querySelector("button")!.click());
    expect(div.textContent).toBe("Os trabalhos");
    erros.mockRestore();
  });

  it("o pop-up recomeça sozinho; se quebra de novo em seguida, espera a pessoa voltar à janela", async () => {
    const erros = calado();
    let quebrar = 1;
    const PopUp = () => {
      if (quebrar > 0) throw new Error("quebrou");
      return <p>O pop-up</p>;
    };
    const depoisDeQuebrar = vi.spyOn(BarreiraDoPopUp.prototype, "componentDidCatch").mockImplementation(function (this: BarreiraDoPopUp, e) {
      quebrar--;
      original.call(this, e);
    });
    await act(async () => raiz.render(<BarreiraDoPopUp><PopUp /></BarreiraDoPopUp>));
    expect(div.textContent).toBe("O pop-up");
    quebrar = 2;
    await act(async () => raiz.render(<BarreiraDoPopUp><PopUp /></BarreiraDoPopUp>));
    expect(div.textContent).toBe("");
    quebrar = 0;
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(div.textContent).toBe("O pop-up");
    depoisDeQuebrar.mockRestore();
    erros.mockRestore();
  });
});
const original = BarreiraDoPopUp.prototype.componentDidCatch;

// A tela do trabalho não se desenha nos testes automáticos: o que segue confere o código dela.
describe("a tela do trabalho", () => {
  const codigo = readFileSync(join(import.meta.dirname, "TelaDoTrabalho.tsx"), "utf8");
  it("depois de aberta, usa o arquivo de agora (ele pode ter mudado de nome), e não o de quando abriu", () => {
    const usos = codigo.split("\n").filter((l) => /(^|[\s,(])arquivo(,|\))/.test(l.replace(/\/\/.*|\/\*.*|^\s*\*.*/, "")) && !/=>|async \(arquivo|function TelaDoTrabalho/.test(l));
    expect(usos.map((l) => l.trim())).toEqual(["const [arquivoDoRascunho, setArquivoDoRascunho] = useState(arquivo);", "const dataDaEdicao = useDataDaEdicao(arquivo, trabalho.modificadoEm);", "arquivo,"]);
  });
  it("todo caminho que sai do trabalho guarda a obra pela metade", () => {
    const importar = codigo.slice(codigo.indexOf("const importar = () =>"), codigo.indexOf("aoImportar(separada)"));
    expect(importar).toContain("obraPelaMetade.aoSair()");
  });
});
