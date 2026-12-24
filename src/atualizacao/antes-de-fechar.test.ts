// @vitest-environment jsdom
// O que a atualização faz antes de o programa fechar (R12c): o mesmo salvar do fechar da janela, sem o "feche de novo
// para sair mesmo assim".
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApagarDepois } from "../telas/trabalhos/apagar-depois";
import { registrarAntesDeSair, registrarAvisoAoSair } from "../telas/sair";
import { gravarAntesDeAtualizar, oQueImpede, pararATela } from "./antes-de-fechar";
import { registrarImpedimento } from "../telas/o-que-se-perderia";
import { emAndamento, esperarOQueAnda } from "./em-andamento";
import { esquecerOsRascunhosDasObras, guardarORascunho } from "../telas/obras/rascunho-da-obra";

const loja = (erro: string | null = null) => ({ gravarAoSair: vi.fn(async () => erro) });
const lixeira = (apagar = vi.fn(async () => {})) => new ApagarDepois(apagar, async () => {});

describe("gravar antes de atualizar", () => {
  const soltar: (() => void)[] = [];
  afterEach(() => soltar.splice(0).forEach((f) => f()));

  it("tudo gravado: pode instalar", async () => {
    const salvar = vi.fn(async () => null);
    soltar.push(registrarAntesDeSair(salvar));
    const l = loja();
    expect(await gravarAntesDeAtualizar(l, lixeira())).toBeNull();
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(l.gravarAoSair).toHaveBeenCalledTimes(1);
  });

  it("o trabalho não gravou: diz o motivo, quantas vezes tentar, sem usar o aviso de fechar", async () => {
    const aviso = vi.fn();
    soltar.push(registrarAntesDeSair(async () => "o OneDrive está usando o arquivo"), registrarAvisoAoSair(aviso));
    for (let i = 0; i < 3; i++) expect(await gravarAntesDeAtualizar(loja(), lixeira())).toContain("o OneDrive está usando o arquivo");
    expect(aviso).not.toHaveBeenCalled();
  });

  it("a biblioteca não gravou: diz o motivo", async () => {
    expect(await gravarAntesDeAtualizar(loja("a biblioteca não foi gravada: disco cheio"), lixeira())).toContain("disco cheio");
  });

  it("um trabalho apagado que não foi para a Lixeira: diz o motivo", async () => {
    const l = lixeira(vi.fn(async () => { throw new Error("o arquivo está aberto em outro programa"); }));
    l.esconder(["Relato.apud"]);
    expect(await gravarAntesDeAtualizar(loja(), l)).toContain("aberto em outro programa");
  });

  it("espera a Lixeira que já estava andando", async () => {
    let foi = () => {};
    const l = lixeira(vi.fn(() => new Promise<void>((r) => (foi = r))));
    void l.mandar(l.esconder(["Relato.apud"]));
    let pronto = false;
    const fim = gravarAntesDeAtualizar(loja(), l).then(() => (pronto = true));
    await new Promise((r) => setTimeout(r, 10));
    expect(pronto).toBe(false);
    foi();
    await fim;
  });
});

describe("o que impede", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    esquecerOsRascunhosDasObras();
  });

  it("nada aberto: nada impede", () => expect(oQueImpede()).toBeNull());

  it("as mudanças do modelo por salvar impedem, até serem salvas", () => {
    const tirar = registrarImpedimento(() => "o modelo tem mudanças por salvar");
    expect(oQueImpede()).toBe("o modelo tem mudanças por salvar");
    tirar();
    expect(oQueImpede()).toBeNull();
  });

  it("uma obra começada e não salva impede: ela só mora na memória", () => {
    guardarORascunho("biblioteca|nova", {} as never);
    expect(oQueImpede()).toMatch(/obra/);
  });

  it("uma janela com campos impede; a janela Sobre, de onde se atualiza, e uma sem campos, não", () => {
    document.body.innerHTML = '<div role="dialog"><textarea></textarea></div>';
    expect(oQueImpede()).toMatch(/janela aberta/);
    document.body.innerHTML = '<div role="dialog"><button>Fechar</button></div>';
    expect(oQueImpede()).toBeNull();
  });
});

describe("o que anda e a tela parada", () => {
  it("espera a exportação e a troca da pasta terminarem, mesmo com erro", async () => {
    let termina: (e: Error) => void = () => {};
    const exportando = emAndamento(new Promise<void>((_, r) => (termina = r)));
    let livre = false;
    const espera = esperarOQueAnda().then(() => (livre = true));
    await new Promise((r) => setTimeout(r, 5));
    expect(livre).toBe(false);
    termina(new Error("disco cheio"));
    await expect(exportando).rejects.toThrow("disco cheio");
    await espera;
  });

  it("para a tela enquanto grava e, ao soltar, devolve o foco", () => {
    document.body.innerHTML = '<div id="root"><textarea></textarea></div>';
    const campo = document.querySelector("textarea")!;
    campo.focus();
    const soltar = pararATela();
    expect(document.body.hasAttribute("inert")).toBe(true);
    soltar();
    expect(document.body.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(campo);
  });
});
