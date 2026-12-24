import { execFileSync, spawn } from "node:child_process";
import { resolve } from "node:path";
const PORTA = 9444;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const CH = "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments";
execFileSync("reg", ["add", CH, "/v", "apud.exe", "/d", `--remote-debugging-port=${PORTA} --remote-allow-origins=*`, "/f"], { stdio: "ignore" });
const ate = async (f) => { for (let i = 0; i < 400; i++) { try { const v = await f(); if (v) return v; } catch {} await espera(100); } throw new Error("tempo"); };
async function entrar(filtro) {
  const p = await ate(async () => (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).find((x) => x.type === "page" && filtro(x.url)));
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((r, e) => ((ws.onopen = r), (ws.onerror = e)));
  let n = 0; const m = new Map();
  ws.onmessage = ({ data }) => { const x = JSON.parse(data); m.get(x.id)?.(x.result?.result?.value); };
  const f = (c) => new Promise((r) => { m.set(++n, r); ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression: c, awaitPromise: true, returnByValue: true } })); });
  f.fechar = () => ws.close();
  return f;
}
const medir = () => JSON.parse(execFileSync("powershell", ["-NoProfile", "-Command", "$p = Get-Process apud, msedgewebview2 -ErrorAction SilentlyContinue; @{ n = @($p).Count; cpu = ($p | Measure-Object -Sum { $_.TotalProcessorTime.TotalMilliseconds }).Sum; mem = ($p | Measure-Object -Sum PrivateMemorySize64).Sum / 1MB; ws = ($p | Measure-Object -Sum WorkingSet64).Sum / 1MB } | ConvertTo-Json"], { encoding: "utf8" }));
for (const [nome, exe] of [["antes", process.argv[2]], ["depois", process.argv[3]], ["antes", process.argv[2]], ["depois", process.argv[3]]]) {
  const programa = spawn(resolve(exe), [], { stdio: "ignore" });
  const main = await entrar((u) => !u.includes("anotar-lendo"));
  await ate(() => main(`!!document.querySelector("#root button")`));
  await espera(4000);
  const sem = medir();
  await main(`window.__TAURI_INTERNALS__.invoke("abrir_anotar_lendo", { comOTeclado: false })`);
  const pop = await entrar((u) => u.includes("anotar-lendo"));
  await ate(() => pop(`!!document.querySelector(".al-caixa")?.offsetWidth`));
  await pop(`document.querySelector("[aria-label=Recolher]").click()`);
  await ate(() => pop(`!!document.querySelector(".al-pastilha")`));
  main.fechar(); pop.fechar();
  await espera(5000);
  const a = medir(); const t = Date.now();
  await espera(10000);
  const b = medir();
  console.log(nome, JSON.stringify({ semOPopUp: { mem: Math.round(sem.mem), ws: Math.round(sem.ws) }, comAPastilha: { mem: Math.round(b.mem), ws: Math.round(b.ws) }, aMais: Math.round(b.mem - sem.mem), cpuPorSegundo: ((b.cpu - a.cpu) / ((Date.now() - t) / 1000)).toFixed(1) + " ms", processos: b.n }));
  programa.kill();
  await espera(1500);
  try { execFileSync("taskkill", ["/F", "/IM", "msedgewebview2.exe"], { stdio: "ignore" }); } catch {}
  await espera(1500);
}
process.exit(0);
