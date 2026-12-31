// Um Chrome de verdade para os testes que o jsdom não faz (R27a-2): a MathLive desenha, mede e lê o teclado, e só um navegador
// mostra se ela devolve a fórmula igual. Sem biblioteca: o Chrome que já está no computador (o do GitHub tem um), pela porta de
// inspeção dele.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const LUGARES = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/pw-browsers/chromium", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"];
export const CHROME = LUGARES.find((l): l is string => !!l && existsSync(l));

/** As teclas que não são uma letra, um algarismo ou um sinal. */
const ESPECIAIS: Record<string, [codigo: string, numero: number, texto?: string]> = {
  Enter: ["Enter", 13, "\r"],
  Tab: ["Tab", 9],
  Backspace: ["Backspace", 8],
  Delete: ["Delete", 46],
  Escape: ["Escape", 27],
  Home: ["Home", 36],
  End: ["End", 35],
  ArrowLeft: ["ArrowLeft", 37],
  ArrowUp: ["ArrowUp", 38],
  ArrowRight: ["ArrowRight", 39],
  ArrowDown: ["ArrowDown", 40],
  " ": ["Space", 32, " "],
};
/** As teclas do teclado numérico com o NumLock desligado. */
const SEM_NUMLOCK: Record<string, string> = { Numpad1: "End", Numpad4: "ArrowLeft", Numpad6: "ArrowRight", Numpad7: "Home" };
const TECLAS_DE_APOIO: Record<string, number> = { Alt: 1, Control: 2, Shift: 8 };

export interface Pagina {
  /** Roda na página e devolve o resultado. */
  rodar<T>(codigo: string): Promise<T>;
  /** "Enter", "a", "Control+Shift+z". */
  tecla(...quais: string[]): Promise<void>;
  /** Letra por letra, como no teclado. O acento entra como texto. */
  digitar(texto: string): Promise<void>;
  /** Um clique de verdade no meio do primeiro elemento achado (ou no fim dele). */
  clicar(seletor: string, onde?: "fim"): Promise<void>;
  /** Os erros que a página deu. */
  erros: string[];
}

/** Abre um Chrome sem janela com `quantas` abas, todas na mesma página (o html e os arquivos dela, por nome). `demora`: quanto o html leva a chegar, em ms. */
export async function abrirOChrome(arquivos: Record<string, string>, quantas = 1, demora = 0): Promise<{ paginas: Pagina[]; fechar: () => Promise<void> }> {
  const servidor = createServer((q, r) => {
    const nome = (q.url ?? "/").slice(1) || "index.html";
    const corpo = arquivos[nome];
    if (corpo === undefined) return void r.writeHead(404).end();
    const responder = () => r.writeHead(200, { "content-type": nome.endsWith("js") ? "text/javascript" : nome.endsWith("css") ? "text/css" : "text/html; charset=utf-8" }).end(corpo);
    if (demora && nome === "index.html") setTimeout(responder, demora);
    else responder();
  });
  await new Promise<void>((pronto) => servidor.listen(0, "127.0.0.1", pronto));
  const endereco = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/`;
  const pasta = mkdtempSync(join(tmpdir(), "apud-chrome-"));
  const chrome = spawn(CHROME as string, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-extensions", "--no-first-run", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--no-default-browser-check", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--remote-debugging-port=0", `--user-data-dir=${pasta}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const daqui = await new Promise<string>((achei, falhou) => {
    let lido = "";
    const prazo = setTimeout(() => falhou(new Error(`O Chrome não abriu: ${lido}`)), 25_000);
    chrome.stderr.on("data", (d) => {
      lido += d;
      const m = /DevTools listening on (ws:\S+)/.exec(lido);
      if (m) (clearTimeout(prazo), achei(m[1]));
    });
    chrome.on("exit", () => falhou(new Error(`O Chrome fechou sozinho: ${lido}`)));
  });
  const http = `http://${new URL(daqui).host}/json`;

  const paginas = await Promise.all(
    Array.from({ length: quantas }, async (): Promise<Pagina> => {
      const { webSocketDebuggerUrl } = (await (await fetch(`${http}/new?about:blank`, { method: "PUT" })).json()) as { webSocketDebuggerUrl: string };
      const ws = new WebSocket(webSocketDebuggerUrl);
      await new Promise((pronto) => ws.addEventListener("open", pronto));
      const esperando = new Map<number, (r: { result?: unknown; error?: { message: string } }) => void>();
      const erros: string[] = [];
      let n = 0;
      ws.addEventListener("message", (ev) => {
        const m = JSON.parse(String(ev.data)) as { id?: number; method?: string; params?: { exceptionDetails?: { exception?: { description?: string }; text: string } }; result?: unknown };
        if (m.id !== undefined) (esperando.get(m.id)?.(m), esperando.delete(m.id));
        else if (m.method === "Runtime.exceptionThrown") erros.push(m.params?.exceptionDetails?.exception?.description ?? m.params?.exceptionDetails?.text ?? "erro");
      });
      const mandar = <T>(method: string, params: object = {}) =>
        new Promise<T>((sim, nao) => {
          const id = ++n;
          esperando.set(id, (r) => (r.error ? nao(new Error(r.error.message)) : sim(r.result as T)));
          ws.send(JSON.stringify({ id, method, params }));
        });
      await mandar("Runtime.enable");
      // Cada aba acha que está na frente: sem isto, só uma teria o cursor.
      await mandar("Emulation.setFocusEmulationEnabled", { enabled: true });
      // A resposta só vem com a página nova no lugar da vazia: nenhum comando se perde na troca.
      await mandar("Page.navigate", { url: endereco });
      const rodar = async <T>(expression: string): Promise<T> => {
        const r = await mandar<{ result: { value: T }; exceptionDetails?: { exception?: { description?: string }; text: string } }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
      };
      const tecla = async (qual: string) => {
        const partes = qual === "+" ? ["+"] : qual.split(/(?<=[^+])\+/);
        const nome = partes.pop() as string;
        const key = SEM_NUMLOCK[nome] ?? nome;
        const modifiers = partes.reduce((s, p) => s + TECLAS_DE_APOIO[p], 0);
        const especial = ESPECIAIS[key];
        const code = SEM_NUMLOCK[nome] ? nome : (especial?.[0] ?? (/[a-z]/i.test(key) ? `Key${key.toUpperCase()}` : /\d/.test(key) ? `Digit${key}` : ""));
        const numero = especial?.[1] ?? (/[a-z0-9]/i.test(key) ? key.toUpperCase().charCodeAt(0) : 0);
        const text = modifiers & ~8 ? undefined : (especial?.[2] ?? (especial ? undefined : key));
        const comum = { key, code, modifiers, windowsVirtualKeyCode: numero, nativeVirtualKeyCode: numero };
        await mandar("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", ...comum, ...(text ? { text } : {}) });
        await mandar("Input.dispatchKeyEvent", { type: "keyUp", ...comum });
      };
      return {
        rodar,
        erros,
        tecla: async (...quais) => {
          for (const q of quais) await tecla(q);
        },
        clicar: async (seletor, onde) => {
          const ponto = await rodar<{ x: number; y: number } | null>(
            `(() => { const e = document.querySelector(${JSON.stringify(seletor)}); if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return { x: ${onde === "fim" ? "r.right - 2" : "r.left + r.width / 2"}, y: r.top + r.height / 2 }; })()`,
          );
          if (!ponto) throw new Error(`Não achei ${seletor} na página`);
          const mouse = (type: string) => mandar("Input.dispatchMouseEvent", { type, ...ponto, button: "left", clickCount: 1, buttons: type === "mousePressed" ? 1 : 0 });
          await mouse("mousePressed");
          await mouse("mouseReleased");
        },
        digitar: async (texto) => {
          for (const c of texto) {
            if (c.charCodeAt(0) > 127) await mandar("Input.insertText", { text: c });
            else await tecla(c);
          }
        },
      };
    }),
  );
  return {
    paginas,
    fechar: async () => {
      const fechou = new Promise((f) => chrome.once("exit", f));
      chrome.kill();
      await fechou;
      servidor.close();
      try {
        rmSync(pasta, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      } catch {
        // Um processo do Chrome que demora a sair ainda grava ali: a pasta é temporária, e sobrar não reprova nada.
      }
    },
  };
}
