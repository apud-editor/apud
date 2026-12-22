// @vitest-environment jsdom
// R8f, linha 72: Arquivo › "Novo trabalho…" (Ctrl+N), "Duplicar" e "Mostrar na pasta" no trabalho aberto. Os três
// salvam antes; se salvar falhar, a pessoa fica no trabalho, com o aviso da R8b. O Ctrl+N nunca abre outra janela do
// navegador embutido.

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { armazenamento } from "../arquivos/armazenamento";
import { escreverArquivo, lerArquivo, type Trabalho } from "../arquivos/formato";
import { documentoVazio } from "../documento/modelo";
import { modeloEmbutido } from "../modelos/embutidos";
import { ligarOCtrlNDoPrograma } from "./ctrl-s";
import { salvarAntes } from "./salvar-antes";
import { fazerACopia } from "./trabalhos/duplicar";

const trabalho = (nome: string): Trabalho => ({
  nome,
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: "2026-12-01T10:00:00.000Z",
  modificadoEm: "2026-12-01T10:00:00.000Z",
  documento: documentoVazio(),
});

afterEach(() => localStorage.clear());

describe("salvar antes de sair do trabalho (R8f)", () => {
  it("salvou: segue", async () => {
    const aoFalhar = vi.fn();
    expect(await salvarAntes(async () => {}, aoFalhar)).toBe(true);
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it("não salvou: não segue, e o aviso aparece", async () => {
    const aoFalhar = vi.fn();
    const erro = new Error("disco cheio");
    expect(
      await salvarAntes(async () => {
        throw erro;
      }, aoFalhar),
    ).toBe(false);
    expect(aoFalhar).toHaveBeenCalledWith(erro);
  });

  it("no trabalho, os três itens do Arquivo salvam antes, com o aviso da R8b (o que falha não sai do trabalho)", () => {
    const tela = readFileSync("src/telas/TelaDoTrabalho.tsx", "utf8");
    // O aviso "O trabalho não está sendo salvo" (R8b), já na primeira falha, como o Ctrl+S.
    expect(tela).toMatch(/salvarAntesDe\(\s*\(\) => salvamento\.salvarAgora\(\),\s*\(\) => fazerComOAvisoRef\.current\(avisoDeNaoSalvar\.aoFalharAPedido\(salvamento\.situacao\)\)/);
    const corpo = (nome: string) => {
      const i = tela.indexOf(`const ${nome} = async`);
      expect(i, nome).toBeGreaterThan(-1);
      return tela.slice(i, tela.indexOf("\n  };", i));
    };
    for (const acao of ["pedirNovoTrabalho", "duplicar", "mostrarOTrabalhoNaPasta"]) {
      const c = corpo(acao);
      // A primeira coisa que a ação faz é salvar; o resto só acontece se salvou.
      expect(c.split("\n")[1], acao).toMatch(/if \(!?\(?await salvarAntes\(\)\)?\)? ?(return|setNovoTrabalho)/);
    }
    // "Abrir" no aviso de "Cópia criada" salva de novo antes de sair.
    expect(corpo("duplicar")).toMatch(/rotulo: "Abrir", aoClicar: \(\) => void salvarAntes\(\)\.then\(\(ok\) => ok && abrirOTrabalho/);
  });
});

describe("Duplicar (R6f na tela Trabalhos; R8f no trabalho aberto)", () => {
  it("faz “(cópia) …” ao lado, na mesma pasta, com as datas de agora, e o original não muda", async () => {
    await armazenamento.criarPasta("Coleção");
    const original = await armazenamento.criar("Ensaio", escreverArquivo(trabalho("Ensaio")), "Coleção");
    const antes = await armazenamento.ler(original);
    const agora = new Date("2026-12-19T20:00:00.000Z");
    const copia = await fazerACopia(original, agora);
    expect(copia).toEqual({ arquivo: "Coleção/(cópia) Ensaio.apud", nome: "(cópia) Ensaio" });
    const lida = lerArquivo(await armazenamento.ler(copia.arquivo));
    if (!lida.ok) throw new Error(lida.erro);
    expect(lida.trabalho).toMatchObject({ nome: "(cópia) Ensaio", criadoEm: agora.toISOString(), modificadoEm: agora.toISOString() });
    expect(await armazenamento.ler(original)).toBe(antes);
  });

  it("um arquivo que não abre não vira cópia", async () => {
    const estragado = await armazenamento.criar("Estragado", "isto não é um .apud");
    const antes = (await armazenamento.listar()).length;
    await expect(fazerACopia(estragado)).rejects.toThrow();
    expect((await armazenamento.listar()).length).toBe(antes);
  });
});

describe("o Ctrl+N do programa (R8f)", () => {
  const apertar = (mods: KeyboardEventInit) => {
    const ev = new KeyboardEvent("keydown", { key: "n", code: "KeyN", bubbles: true, cancelable: true, ...mods });
    document.body.dispatchEvent(ev);
    return ev.defaultPrevented;
  };

  it("nunca abre outra janela do navegador embutido (nem o Ctrl+Shift+N), e o N sozinho continua sendo letra", () => {
    const desligar = ligarOCtrlNDoPrograma();
    expect(apertar({ ctrlKey: true })).toBe(true);
    expect(apertar({ ctrlKey: true, shiftKey: true })).toBe(true);
    expect(apertar({ metaKey: true })).toBe(true);
    expect(apertar({})).toBe(false);
    // O AltGr (Ctrl+Alt) escreve letras em alguns teclados: fica como está.
    expect(apertar({ ctrlKey: true, altKey: true })).toBe(false);
    desligar();
    expect(apertar({ ctrlKey: true })).toBe(false);
  });

  it("o App o liga uma vez, e o trabalho abre a janela “Novo trabalho” por cima de si (a mesma da tela Trabalhos)", () => {
    expect(readFileSync("src/App.tsx", "utf8")).toMatch(/ligarOCtrlNDoPrograma\(\)/);
    const tela = readFileSync("src/telas/TelaDoTrabalho.tsx", "utf8");
    expect(tela).toMatch(/if \(!ehAtalhoDeNovoTrabalho\(ev\)\) return;\s*ev\.preventDefault\(\);/);
    expect(tela).toMatch(/\{novoTrabalho && <JanelaNovoTrabalho /);
  });
});
