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

const ajudante = spawn("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, "prova-do-pop-up.ps1")], { stdio: ["pipe", "pipe", "inherit"] });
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
const programa = spawn(resolve(exe), [], { stdio: "ignore" });
programa.on("exit", (c) => console.log(`o programa fechou (${c})`));

async function prova() {
  mkdirSync(FOTOS, { recursive: true });
  await pronto;
  console.log("tela", await pedir("tela"));
  const principal = await entrar((u) => !u.includes("anotar-lendo"));
  await ate("a tela principal", () => principal(`!!document.querySelector("#root button")`));
  // Um servidor vem com as animações desligadas, e o programa obedece ao Windows: aqui, ele se mexe sempre.
  await principal(`localStorage.setItem("apud:movimento", "normal")`);
  await principal(`window.__TAURI_INTERNALS__.invoke("abrir_anotar_lendo", { comOTeclado: false })`);
  const popUp = await entrar((u) => u.includes("anotar-lendo"));
  await ate("o cartão", () => popUp(`!!document.querySelector(".al-caixa")?.offsetWidth`));
  await espera(800);
  await pedir("leitor");
  await popUp(`window.__log = []; for (const t of ["pointerenter","pointerleave","pointermove","pointerdown","pointerup"]) document.querySelector(".al-raiz").addEventListener(t, (e) => { const u = __log.at(-1); if (t === "pointermove" && u?.t === t) { u.n++; u.ate = Math.round(performance.now()); } else __log.push({ t, n: 1, em: Math.round(performance.now()), x: e.clientX, y: e.clientY }); })`);

  /** Onde um elemento do pop-up está na tela. */
  const na = async (seletor) => {
    const [x, y, l, a, e] = await popUp(`(() => { const r = (${seletor.startsWith("=") ? seletor.slice(1) : `document.querySelector(${JSON.stringify(seletor)})`}).getBoundingClientRect(); return [r.left, r.top, r.width, r.height, devicePixelRatio] })()`);
    const [jx, jy] = await pedir("janela");
    return { x: Math.round(jx + x * e), y: Math.round(jy + y * e), l: Math.round(l * e), a: Math.round(a * e), meio: [Math.round(jx + (x + l / 2) * e), Math.round(jy + (y + a / 2) * e)] };
  };
  const botao = (texto) => `=[...document.querySelectorAll("button, [role^=menuitem]")].find((b) => !b.closest("[inert]") && (b.getAttribute("aria-label") ?? b.textContent).trim().startsWith(${JSON.stringify(texto)}))`;
  const caixa = () => na(".al-caixa");
  const LARGURA = 1920;
  const ALTURA = 1080;

  /** Faz a ação e olha a tela até o cartão parar. `canto`: o que tem de ficar parado. */
  async function olhar(nome, acao, { ms = 700, canto = "baixo-direita", muda = true, vazio = 60 } = {}) {
    const c = await caixa();
    const folga = 560;
    const x = Math.max(0, c.x + c.l - (canto.includes("direita") ? 420 : 40 + c.l));
    const y = Math.max(0, canto.includes("baixo") ? c.y + c.a - folga : c.y - 20);
    const area = [x, y, Math.min(LARGURA - x, canto.includes("direita") ? 440 : 440), Math.min(ALTURA - y, folga + 20)];
    const { acao: quando, quadros } = await pedir("gravar", join(FOTOS, nome), ms, ...area, ...acao);
    const presos = (q) => [canto.includes("direita") ? q[3] : q[1], canto.includes("baixo") ? q[4] : q[2]];
    const primeiro = quadros[0];
    const tortos = quadros.filter((q) => presos(q).some((v, i) => Math.abs(v - presos(primeiro)[i]) > 1));
    const vazios = quadros.filter((q) => q[5] < vazio);
    const tamanho = (q) => `${q[3] - q[1]}x${q[4] - q[2]}`;
    const mudou = quadros.find((q) => tamanho(q) !== tamanho(primeiro));
    const parou = quadros.findLast((q) => tamanho(q) !== tamanho(quadros.at(-1)));
    const tamanhos = quadros.map(tamanho).filter((t, i, a) => t !== a[i - 1]);
    console.log(`\n== ${nome}: ${quadros.length} quadros; começou a andar ${mudou ? (mudou[0] - quando).toFixed(0) : "-"} ms depois do clique, e parou aos ${parou ? (parou[0] - quando).toFixed(0) : "-"} ms`);
    console.log(`  ${tamanhos.join(" ")}`);
    console.log("  LOG", await popUp(`(() => { const l = JSON.stringify([Math.round(performance.now()), window.__log?.map((e) => [e.t.slice(7), e.n, e.em, e.ate, e.x, e.y].join(" "))]); window.__log = []; return l; })()`));
    console.log("  ESTADO", await popUp(`(() => { const el = document.querySelector(".al-raiz"); let f = el[Object.keys(el).find((k) => k.startsWith("__reactFiber"))]; const v = {}; for (; f; f = f.return) for (let h = f.memoizedState; h && typeof h === "object" && "next" in h; h = h.next) { const x = h.memoizedState; if (x && typeof x === "object" && "seguro" in x) Object.assign(v, { aberto: x.aberto, seguro: x.seguro, vendo: x.vendo, erro: x.erro, texto: x.r?.texto, aviso: x.aviso?.tipo }); if (x?.current && typeof x.current === "object" && "esperarSair" in x.current) v.mouse = x.current; } return JSON.stringify(v); })()`));
    conferir("o canto parado não sai do lugar", tortos.length === 0, tortos.length ? `${tortos.length} quadros, o pior: ${JSON.stringify(tortos[0])}, de ${JSON.stringify(primeiro)}` : "");
    conferir("nenhum quadro vazio", vazios.length === 0, vazios.length ? JSON.stringify(vazios.slice(0, 3)) : `tinta mínima ${Math.min(...quadros.map((q) => q[5]))}`);
    if (muda) conferir("andou aos poucos", tamanhos.length > 3, `${tamanhos.length} tamanhos`);
    return quadros;
  }
  const clicarEm = async (seletor) => {
    const { meio } = await na(seletor);
    await pedir("mouse", ...meio);
    await espera(250);
    return ["clicar"];
  };
  /** Um clique a 4 px de cada lado do cartão chega ao de baixo; um dentro dele, não. */
  async function emVolta(nome, dentro) {
    console.log(`\n== cliques em volta: ${nome}`);
    const c = await caixa();
    for (const [lado, x, y] of [["à esquerda", c.x - 4, c.y + c.a / 2], ["à direita", c.x + c.l + 3, c.y + c.a / 2], ["em cima", c.x + c.l / 2, c.y - 4], ["embaixo", c.x + c.l / 2, c.y + c.a + 3]]) {
      if (x < 0 || y < 0 || x >= LARGURA || y >= ALTURA) continue;
      for (const [como, passa] of [["com o mouse vindo de longe", false], ["com o mouse saindo do cartão", true]]) {
        if (passa) {
          await pedir("mouse", c.x + 30, c.y + 12);
          await espera(60);
        }
        const antes = await pedir("cliques");
        const depois = await pedir("clicar", Math.round(x), Math.round(y), passa ? 25 : 60);
        conferir(`${lado}, ${como}: chega ao leitor`, depois === antes + 1);
      }
    }
    if (dentro) {
      const antes = await pedir("cliques");
      conferir("dentro do cartão, não", (await pedir("clicar", c.x + c.l - 20, c.y + c.a - 6, 60)) === antes);
    }
    conferir("o teclado está com o leitor, e não com o pop-up", dentro || (await pedir("frente")) === "leitor de mentira", await pedir("frente"));
  }

  console.log("janela", await pedir("janela"), "cartão", await caixa());
  await emVolta("o cartão aberto", false);

  await olhar("1-encolher-escolher-a-obra", await clicarEm(botao("Página nova")));
  await pedir("copiar", "Um trecho copiado do PDF, comprido o bastante para ocupar duas linhas do cartão, e um pouco mais.");
  await olhar("2-crescer-colar", await clicarEm(botao("Colar")));
  await olhar("3-encolher-citacao-texto", await clicarEm(botao("É uma citação")));
  await olhar("4-crescer-texto-citacao", await clicarEm(botao("É um texto")));
  await emVolta("o cartão com um trecho", true);
  await olhar("5-crescer-trocar-de-obra", await clicarEm(".al-nome"));
  await olhar("6-encolher-escolher-de-novo", await clicarEm(botao("Página nova")));
  // Com o movimento, a pastilha sem palavras só tem a colmeia: menos tinta.
  await olhar("7-salvar", await clicarEm(botao("Salvar")), { ms: 1700, vazio: 0 });
  conferir("diz que salvou", /^Salvo/.test(await popUp(`document.querySelector(".al-pastilha__nome")?.textContent ?? ""`)));
  await pedir("mouse", 100, 100);
  await espera(4500);
  await pedir("leitor");
  await emVolta("a pastilha", false);
  await pedir("mouse", 100, 100);
  await espera(700);
  const p = await caixa();
  await olhar("8-crescer-com-o-mouse", ["mouse", p.x + 40, p.y + 18], { vazio: 0 });
  await olhar("9-encolher-ao-sair", ["mouse", 100, 100], { ms: 1100, vazio: 0 });

  // Arrastar pelos quatro cantos: ao soltar, nada se mexe; e em cada um ele cresce para dentro.
  for (const [canto, fx, fy] of [["alto-esquerda", 0.1, 0.15], ["alto-direita", 0.9, 0.15], ["baixo-esquerda", 0.1, 0.9], ["baixo-direita", 0.9, 0.85]]) {
    for (const aberto of [true, false]) {
      const de = await caixa();
      await pedir("mouse", de.x + 60, de.y + 16);
      if (aberto) {
        await espera(700);
        const alto = await na(".al-alto__resto");
        await pedir("mouse", ...alto.meio);
        await espera(100);
      }
      const [x0, y0] = aberto ? (await na(".al-alto__resto")).meio : [de.x + 60, de.y + 16];
      // Aberto, ele vai primeiro para o lado oposto: é o que gasta a folga da janela.
      const [x1, y1] = aberto ? [LARGURA * (1 - fx), ALTURA * (1 - fy)] : [LARGURA * fx, ALTURA * fy];
      await pedir("apertar");
      for (let i = 1; i <= 20; i++) {
        await pedir("mouse", Math.round(x0 + ((x1 - x0) * i) / 20), Math.round(y0 + ((y1 - y0) * i) / 20));
        await espera(16);
      }
      await espera(250);
      const quadros = await olhar(`arrastar-${canto}-${aberto ? "aberto" : "pastilha"}`, ["soltar"], { canto: "", muda: false, vazio: 0, ms: 500 });
      conferir("ao soltar, nenhum lado se mexe", quadros.every((q) => q.slice(1, 5).every((v, i) => Math.abs(v - quadros[0][i + 1]) <= 1)), JSON.stringify([quadros[0], quadros.at(-1)]));
      await pedir("mouse", 960, 540);
      await espera(900);
    }
    const q = await caixa();
    await olhar(`crescer-em-${canto}`, ["mouse", q.x + 40, q.y + 18], { canto, vazio: 0 });
    await emVolta(`aberto em ${canto}`, false);
    await pedir("mouse", 960, 540);
    await espera(1100);
    await emVolta(`a pastilha em ${canto}`, false);
    await pedir("mouse", 960, 540);
    await espera(900);
  }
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
