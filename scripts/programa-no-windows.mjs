// O programa montado, aberto num Windows de provas e visto por dentro: o que as provas do check "Instalador Windows" têm em comum
// (prova-do-pop-up.mjs, da R15h, prova-das-anotacoes.mjs, da R15f, prova-do-zoom.mjs, da R20b, e prova-das-equacoes.mjs, da R27a-2).
import { execFileSync, spawn } from "node:child_process";
import { basename, join, resolve } from "node:path";
import { createInterface } from "node:readline";

const PORTA = 9333;
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export async function ate(oQue, f, prazo = 30_000) {
  const fim = Date.now() + prazo;
  for (;;) {
    const v = await Promise.resolve()
      .then(f)
      .catch(() => null);
    if (v) return v;
    if (Date.now() > fim) throw new Error(`não aconteceu a tempo: ${oQue}`);
    await espera(100);
  }
}

export const paginasAbertas = async () => (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).filter((p) => p.type === "page");

/** Uma página do programa: chamada com um código, roda-o nela e devolve o valor; `mandar` fala direto com o navegador de dentro. */
export async function entrar(filtro) {
  const p = await ate("a página abrir", async () => (await paginasAbertas()).find((x) => filtro(x.url)));
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((r, e) => ((ws.onopen = r), (ws.onerror = e)));
  const respostas = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    respostas.get(m.id)?.(m);
    respostas.delete(m.id);
  };
  let n = 0;
  const mandar = async (method, params) => {
    const id = ++n;
    const m = await new Promise((r) => {
      respostas.set(id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
    if (m.error) throw new Error(`${method}: ${m.error.message}`);
    return m.result;
  };
  const rodar = async (codigo) => {
    const r = await mandar("Runtime.evaluate", { expression: codigo, awaitPromise: true, returnByValue: true });
    if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "erro na página");
    return r?.result?.value;
  };
  return Object.assign(rodar, { mandar });
}

/** Espera a tela de abertura sair: enquanto ela está ali, os cliques não chegam à tela de baixo. */
export const depoisDaAbertura = (pagina) => ate("a tela de abertura sair", () => pagina(`!!document.querySelector("#root button") && !document.querySelector(".sb-abertura")`));

/** Abre o programa de um jeito que `entrar` consegue ver. `acabar` o fecha à força e desfaz o que ficou no registro. */
export function abrirOPrograma(exe) {
  // Num computador em que tudo roda como administrador, como o do GitHub, o WebView2 só aceita isto pelo registro.
  const chave = "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments";
  execFileSync("reg", ["add", chave, "/v", basename(exe), "/d", `--remote-debugging-port=${PORTA} --remote-allow-origins=* ${process.env.MAIS_DO_NAVEGADOR ?? ""}`.trim(), "/f"], { stdio: "ignore" });
  const processo = spawn(resolve(exe), [], { stdio: "ignore" });
  const fechou = new Promise((r) => processo.on("exit", (c) => (console.log(`o programa fechou (${c})`), r(c))));
  return {
    processo,
    fechou,
    acabar() {
      processo.kill();
      try {
        execFileSync("reg", ["delete", chave, "/v", basename(exe), "/f"], { stdio: "ignore" });
      } catch {
        // Já tinha saído.
      }
    },
  };
}

/** As mãos de uma prova: um .ps1 que lê uma ordem por linha e responde com uma linha. `processo` diz qual é o programa aberto agora. */
export function maos(script, processo) {
  const ajudante = spawn("pwsh", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, script)], { stdio: ["pipe", "pipe", "inherit"] });
  const esperando = [];
  const pronto = new Promise((r) => esperando.push(r));
  createInterface({ input: ajudante.stdout }).on("line", (l) => esperando.shift()?.(l));
  const pedir = (ordem, dados = {}) =>
    new Promise((certo, errado) => {
      esperando.push((l) => {
        const v = JSON.parse(l);
        if (v?.erro) errado(new Error(`${ordem}: ${v.erro}`));
        else certo(v);
      });
      ajudante.stdin.write(`${JSON.stringify({ ordem, processo: processo(), ...dados })}\n`);
    });
  return Object.assign(pedir, { pronto, acabar: () => ajudante.kill() });
}
