// A prova do pop-up "Anotar lendo" num Windows de verdade (R15h). Roda no check "Instalador Windows", em cada pull request, com o
// programa montado; as mãos e os olhos dela são scripts/prova-do-pop-up.ps1.
// ATENÇÃO: mexe no mouse e abre o programa com a pasta dos trabalhos de quem está no computador. Não rode no computador de ninguém.
//
//   node scripts/prova-do-pop-up.mjs caminho\do\apud.exe [pasta das fotos]
//
// Confere, na tela e não na página: o canto parado do cartão não sai do lugar em nenhum quadro, nunca há um quadro vazio, e um clique
// ao lado da pastilha e ao lado do cartão chega ao programa de baixo.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { createInterface } from "node:readline";

const [exe, FOTOS = "fotos-do-pop-up"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-pop-up.mjs <apud.exe> [pasta das fotos]");
const PORTA = 9333;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let falhas = 0;
const conferir = (oQue, certo, mais = "") => {
  if (!certo) falhas++;
  console.log(`  ${certo ? "ok     " : "FALHOU "} ${oQue}${mais ? `  (${mais})` : ""}`);
};
async function ate(oQue, f, prazo = 30_000) {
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

// ---- as mãos e os olhos ----

const ajudante = spawn("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, "tmp-resto.ps1")], { stdio: ["pipe", "pipe", "inherit"] });
const esperando = [];
const pronto = new Promise((r) => esperando.push(r));
createInterface({ input: ajudante.stdout }).on("line", (l) => esperando.shift()?.(l));
const pedir = (...partes) =>
  new Promise((certo, errado) => {
    esperando.push((l) => {
      const v = JSON.parse(l);
      if (v?.erro) errado(new Error(`${partes[0]}: ${v.erro}`));
      else certo(v);
    });
    ajudante.stdin.write(`${partes.join(" ")}\n`);
  });

// ---- as páginas do programa, por dentro ----

const paginas = async () => (await (await fetch(`http://127.0.0.1:${PORTA}/json`)).json()).filter((p) => p.type === "page");
async function entrar(filtro) {
  const p = await ate("a página abrir", async () => (await paginas()).find((x) => filtro(x.url)));
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((r, e) => ((ws.onopen = r), (ws.onerror = e)));
  const respostas = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    respostas.get(m.id)?.(m);
    respostas.delete(m.id);
  };
  let n = 0;
  return async (codigo) => {
    const id = ++n;
    const m = await new Promise((r) => {
      respostas.set(id, r);
      ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: codigo, awaitPromise: true, returnByValue: true } }));
    });
    if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description ?? "erro na página");
    return m.result?.result?.value;
  };
}

// Num computador em que tudo roda como administrador, como o do GitHub, o WebView2 só aceita isto pelo registro.
const POR_DENTRO = "HKLM\\SOFTWARE\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments";
execFileSync("reg", ["add", POR_DENTRO, "/v", basename(exe), "/d", `--remote-debugging-port=${PORTA} --remote-allow-origins=* ${process.env.MAIS_DO_NAVEGADOR ?? ""}`.trim(), "/f"], { stdio: "ignore" });
let programa = spawn(resolve(exe), [], { stdio: "ignore" });
programa.on("exit", (c) => console.log(`o programa fechou (${c})`));


const abrirPrograma = () => { const p = spawn(resolve(exe), [], { stdio: "ignore" }); return p; };
async function prova() {
  mkdirSync(FOTOS, { recursive: true });
  await pronto;
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { execSync } = await import("node:child_process");
  const documentos = execSync('powershell -NoProfile -Command "[Environment]::GetFolderPath(\'MyDocuments\')"', { encoding: "utf8" }).trim();
  const noDisco = (texto) => readdirSync(documentos, { recursive: true }).map((n) => join(documentos, n)).filter((n) => n.endsWith(".apudanotacoes") && statSync(n).isFile() && readFileSync(n, "utf8").includes(texto));
  let principal, popUp;
  const entrarNoPrograma = async () => {
    principal = await entrar((u) => !u.includes("anotar-lendo"));
    await ate("a tela principal", () => principal(`!!document.querySelector("#root button")`));
  };
  const abrirPopUp = async () => {
    await principal(`window.__TAURI_INTERNALS__.invoke("abrir_anotar_lendo", { comOTeclado: false })`);
    popUp = await entrar((u) => u.includes("anotar-lendo"));
    await ate("o cartão", () => popUp(`!!document.querySelector(".al-caixa")?.offsetWidth`));
    await espera(900);
  };
  const na = async (seletor) => {
    const [x, y, l, a, e] = await popUp(`(() => { const r = (${seletor.startsWith("=") ? seletor.slice(1) : `document.querySelector(${JSON.stringify(seletor)})`}).getBoundingClientRect(); return [r.left, r.top, r.width, r.height, devicePixelRatio] })()`);
    const [jx, jy] = await pedir("janela");
    return { x: Math.round(jx + x * e), y: Math.round(jy + y * e), l: Math.round(l * e), a: Math.round(a * e), meio: [Math.round(jx + (x + l / 2) * e), Math.round(jy + (y + a / 2) * e)] };
  };
  const botao = (texto) => `=[...document.querySelectorAll("button, [role^=menuitem]")].find((b) => !b.closest("[inert]") && (b.getAttribute("aria-label") ?? b.textContent).trim().startsWith(${JSON.stringify(texto)}))`;
  const caixa = () => na(".al-caixa");
  const clicarEm = async (seletor) => { await pedir("mouse", ...(await na(seletor)).meio); await espera(350); const m = (await na(seletor)).meio; await pedir("clicar", ...m, 60); await espera(700); };
  const nome = () => popUp(`document.querySelector(".al-pastilha__nome")?.textContent ?? ""`);

  await entrarNoPrograma();
  await abrirPopUp();
  await clicarEm(botao("Página nova"));

  console.log("\n== salvar com o programa minimizado");
  conferir("a janela principal está minimizada", await pedir("minimizar"));
  await pedir("copiar", "Trecho salvo com o programa minimizado, na prova.");
  await clicarEm(botao("Colar"));
  await clicarEm(botao("Salvar"));
  await espera(1200);
  conferir("diz que salvou", /^Salvo/.test(await nome()), await nome());
  const achados = noDisco("Trecho salvo com o programa minimizado");
  conferir("a anotação está no disco, na pasta das anotações", achados.length === 1, `${achados.length} arquivo(s)`);
  await pedir("mouse", 100, 100);
  await espera(6500);

  console.log("\n== arrastar, fechar e abrir");
  const antes = await caixa();
  await pedir("mouse", antes.x + 60, antes.y + 16);
  await pedir("apertar");
  for (let i = 1; i <= 20; i++) { await pedir("mouse", Math.round(antes.x + 60 + ((400 - antes.x) * i) / 20), Math.round(antes.y + 16 + ((300 - antes.y) * i) / 20)); }
  await espera(250);
  await pedir("soltarja");
  await espera(700);
  await pedir("mouse", 1500, 900);
  await espera(1200);
  const solto = await caixa();
  conferir("foi para o alto, à esquerda", solto.x < 600 && solto.y < 450, JSON.stringify(solto));
  const perto = (a, b) => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;
  void popUp(`document.querySelector("[aria-label^=Fechar]")?.click() ?? window.__TAURI_INTERNALS__.invoke("fechar_anotar_lendo")`).catch(() => {});
  await ate("o pop-up fechar", async () => (await pedir("janela")) === null);
  await espera(500);
  await abrirPopUp();
  const deNovo = await caixa();
  conferir("aberto de novo, volta ao mesmo canto", perto(deNovo, solto), JSON.stringify(deNovo));

  console.log("\n== fechar o programa com o pop-up aberto");
  await pedir("fechar-principal");
  await ate("o programa sair", async () => (await pedir("vivo")) === 0, 15_000).then(() => conferir("o pop-up some e o programa termina", true), () => conferir("o pop-up some e o programa termina", false));
  await espera(1500);
  programa = abrirPrograma();
  await entrarNoPrograma();
  conferir("o programa abre de novo normalmente", true);
  conferir("a anotação continua no disco", noDisco("Trecho salvo com o programa minimizado").length === 1);
  await abrirPopUp();
  const depois = await caixa();
  conferir("depois de reabrir o programa, o pop-up volta ao mesmo canto", perto(depois, solto), JSON.stringify(depois));

  console.log("\n== um PDF de verdade, em tela cheia (o leitor do Edge)");
  await pedir("minimizar");
  await pedir("esconder-leitor");
  const edge = spawn(process.env.EDGE, ["--kiosk", process.env.PDF, "--edge-kiosk-type=fullscreen", "--no-first-run", `--user-data-dir=${process.env.RUNNER_TEMP}\\edge`], { stdio: "ignore" });
  await espera(9000);
  // A janela preta do servidor sai da frente: o clique traz o PDF, que cobre a tela inteira.
  await pedir("clicar", 1700, 700, 100);
  await espera(1500);
  await pedir("foto", join(FOTOS, "pdf-1.png"));
  const c = await caixa();
  const oCartao = await pedir("de-quem", c.x + 60, c.y + 20);
  conferir("o pop-up está por cima do PDF em tela cheia", oCartao === "Anotar lendo", oCartao);
  for (const [lado, x, y] of [["à esquerda", c.x - 4, c.y + 20], ["à direita", c.x + c.l + 3, c.y + 20], ["em cima", c.x + 60, c.y - 4], ["embaixo", c.x + 60, c.y + c.a + 3]]) {
    const dono = await pedir("de-quem", x, y);
    conferir(`${lado}, o ponto é do leitor de PDF`, dono !== "Anotar lendo", dono);
  }
  await pedir("clicar", c.x + c.l + 3, c.y + 20, 60);
  const frente = await pedir("frente");
  conferir("um clique ao lado dá o teclado ao leitor de PDF", frente !== "Anotar lendo", frente);
  await pedir("mouse", c.x + 60, c.y + 20);
  await espera(700);
  await pedir("foto", join(FOTOS, "pdf-2.png"));
  await pedir("tecla-la", "{PGDN}");
  await espera(600);
  await pedir("foto", join(FOTOS, "pdf-3.png"));
  conferir("com o mouse em cima do pop-up, o teclado continua com o leitor", (await pedir("frente")) === frente, await pedir("frente"));
  edge.kill();
}

let codigo = 1;
try {
  await prova();
  codigo = falhas ? 1 : 0;
  console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
} catch (e) {
  console.error("\n✗ A prova parou:", e);
  console.error(await fetch(`http://127.0.0.1:${PORTA}/json`).then((r) => r.text(), String));
  console.error(execFileSync("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'apud|webview' } | ForEach-Object { $_.ProcessId.ToString() + ' ' + $_.CommandLine }"], { encoding: "utf8" }));
} finally {
  execFileSync("reg", ["delete", POR_DENTRO, "/v", basename(exe), "/f"], { stdio: "ignore" });
  programa.kill();
  ajudante.kill();
}
process.exit(codigo);
