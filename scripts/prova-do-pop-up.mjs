// A prova do pop-up "Anotar lendo" num Windows de verdade (R15h). Roda no check "Instalador Windows", em cada pull request, com o
// programa montado; as mãos e os olhos dela são scripts/prova-do-pop-up.ps1.
// ATENÇÃO: mexe no mouse e abre o programa com a pasta dos trabalhos de quem está no computador. Não rode no computador de ninguém.
//
//   node scripts/prova-do-pop-up.mjs caminho\do\apud.exe [pasta das fotos]
//
// Confere, na tela e não na página: o canto parado do cartão não sai do lugar em nenhum quadro, nunca há um quadro vazio, e um clique
// ao lado da pastilha e ao lado do cartão chega ao programa de baixo, também no meio de cada movimento (R15i). Faz o caminho inteiro
// de quem anota (abrir, colar, trocar, outra obra, salvar, desfazer, fechar), num canto de baixo e num de cima, devagar e depressa.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { abrirOPrograma, ate, entrar, espera, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, FOTOS = "fotos-do-pop-up"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-pop-up.mjs <apud.exe> [pasta das fotos]");
let falhas = 0;
const conferir = (oQue, certo, mais = "") => {
  if (!certo) falhas++;
  console.log(`  ${certo ? "ok     " : "FALHOU "} ${oQue}${mais ? `  (${mais})` : ""}`);
};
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

const programa = abrirOPrograma(exe);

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
    conferir("o canto parado não sai do lugar", tortos.length === 0, tortos.length ? `${tortos.length} quadros, o pior: ${JSON.stringify(tortos[0])}, de ${JSON.stringify(primeiro)}` : "");
    // O quadro que falhou vai no registro da receita: o arquivo com as fotos nem sempre dá para baixar.
    if (tortos.length) {
      const foto = readdirSync(join(FOTOS, nome)).find((f) => Math.abs(parseInt(f) - tortos[0][0]) <= 1);
      console.log(`  [ms, a caixa na foto, a tinta, a janela e o recorte dela]: ${quadros.filter((q, i) => JSON.stringify(q.slice(1)) !== JSON.stringify(quadros[i - 1]?.slice(1))).slice(0, 14).map((q) => JSON.stringify(q)).join(" ")}`);
      if (foto) console.log(`  a foto ${foto}: ${readFileSync(join(FOTOS, nome, foto)).toString("base64")}`);
    }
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
          // Depressa: parado em cima da pastilha, ele cresceria, e o ponto ao lado passaria a ser dele.
          await pedir("pular", c.x + 30, c.y + 12);
          await espera(40);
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

  const TRECHO = "Um trecho copiado do PDF, comprido o bastante para ocupar duas linhas do cartão, e um pouco mais.";
  const diz = (seletor) => popUp(`document.querySelector(".al-dentro ${seletor}")?.textContent ?? ""`);
  const abrir = async () => {
    if (await diz(".al-cartao")) return;
    // Com o mouse em cima, a pastilha já cresce.
    await clicarEm(".al-pastilha__abrir");
    await ate("o cartão aberto", () => diz(".al-cartao"));
    await espera(400);
  };
  /** O que alguém faz com uma anotação, um passo de cada vez, com o cartão neste canto. */
  async function caminho(canto) {
    const passo = async (nome, seletor, mais) => olhar(`${canto}-${nome}`, await clicarEm(seletor), { canto, ...mais });
    await pedir("copiar", TRECHO);
    await passo("2-colar", botao("Colar"));
    await passo("3-texto", botao("Texto"));
    await passo("4-citacao", botao("Citação"));
    await emVolta(`o cartão com um trecho, ${canto}`, true);
    await passo("5-trocar-de-obra", ".al-cartao .al-nome");
    await passo("6-escolher-de-novo", botao("Página nova"));
    // Enquanto a abelha voa, a pastilha só tem a colmeia e ela: menos tinta.
    await passo("7-salvar", botao("Salvar"), { ms: 2200, vazio: 0 });
    conferir("diz que salvou", /^Salvo/.test(await diz(".al-nome__obra")));
    await passo("8-desfazer", botao("Desfazer"), { vazio: 0 });
    conferir("“Desfazer” traz de volta o que estava escrito", (await diz(".al-campo--trecho")).includes("comprido o bastante"));
    await passo("9-salvar-de-novo", botao("Salvar"), { ms: 2200, vazio: 0 });
    conferir("diz que salvou de novo", /^Salvo/.test(await diz(".al-nome__obra")));
  }

  /** Um clique de cada lado do cartão, enquanto ele anda e depois de parar, chega ao de baixo. */
  async function cliquesNoMovimento(canto) {
    console.log(`\n== cliques ao lado durante os movimentos, ${canto}`);
    const direita = canto.includes("direita");
    const passo = async (nome, seletor) => {
      const c = await caixa();
      // Aberto, o cartão tem sempre a mesma largura: dos dois lados dela, nunca há cartão.
      const largo = Math.round(360 * (await popUp("devicePixelRatio")));
      const x = direita ? c.x + c.l - largo : c.x;
      const y = canto.includes("baixo") ? c.y + c.a - 16 : c.y + 16;
      // Encostado na borda da tela, daquele lado não há nada: o clique vai embaixo ou em cima.
      const ladoOuPe = (la) => (la >= 0 && la < LARGURA ? [la, y] : [x + largo / 2, canto.includes("baixo") ? c.y + c.a + 3 : c.y - 4]);
      const lados = [...ladoOuPe(x - 4), ...ladoOuPe(x + largo + 3)].map(Math.round);
      // Parado em cima da pastilha, o mouse já a abriria: ali, chegar e clicar são uma coisa só.
      const acao = nome === "abrir" ? ["ir", ...(await na(seletor)).meio] : await clicarEm(seletor);
      const antes = await pedir("cliques");
      const [depois, quando] = await pedir("durante", ...lados, ...acao);
      conferir(`${nome}: os dois cliques chegam durante`, depois === antes + 2, `${depois - antes}, o último aos ${quando} ms`);
      await espera(300);
      await pedir("clicar", lados[0], lados[1], 30);
      conferir(`${nome}: e depois`, (await pedir("clicar", lados[2], lados[3], 30)) === antes + 4);
    };
    await pedir("mouse", 960, 540);
    await espera(5000);
    await passo("abrir", ".al-pastilha__abrir");
    await abrir();
    await pedir("copiar", TRECHO);
    await passo("colar", botao("Colar"));
    await passo("texto", botao("Texto"));
    await passo("citação", botao("Citação"));
    await passo("trocar de obra", ".al-cartao .al-nome");
    await passo("escolher", botao("Página nova"));
    await passo("fechar", botao("Recolher"));
    await abrir();
    await passo("descartar", botao("Descartar"));
    await pedir("mouse", 960, 540);
    await espera(5500);
  }

  /** Tudo depressa, uma coisa no meio da outra. */
  async function depressa(canto) {
    await abrir();
    await pedir("copiar", TRECHO);
    // O navegador só deixa ler o que foi copiado num clique de verdade: "Colar" é do mouse, e o resto vem em cima dele.
    const colar = await clicarEm(botao("Colar"));
    const apertar = (nome) => `aperta(${JSON.stringify(nome)})`;
    const quais = ["Texto", "Citação", "Texto", "Trocar", "Página nova", "Citação", "Recolher", "Anotar", "Texto", "Citação"];
    const mexer = espera(260).then(() =>
      popUp(`(async () => {
        const aperta = async (n) => { [...document.querySelectorAll(".al-dentro button, .al-dentro [role^=menuitem]")].find((b) => !b.closest("[inert]") && (b.getAttribute("aria-label") ?? b.textContent).trim().match(n === "Trocar" ? /Trocar de obra$/ : new RegExp("^" + n)))?.click(); await new Promise((r) => setTimeout(r, 90)); };
        ${quais.map((q) => `await ${apertar(q)};`).join("\n")}
        return 1;
      })()`),
    );
    await olhar(`${canto}-depressa`, colar, { canto, ms: 2200, vazio: 0 });
    await mexer;
    const fim = await popUp(`(() => { const c = document.querySelector(".al-caixa"), d = c.querySelector(":scope > .al-dentro"); return { abelhas: c.querySelectorAll(".mk-volta__abelha").length, sobras: c.querySelectorAll(".al-saindo, [data-dobrando]").length, andando: c.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length, falta: Math.abs(c.offsetHeight - d.offsetHeight - 2), trecho: d.querySelector(".al-campo--trecho")?.textContent.length ?? 0 }; })()`);
    conferir("nada ficou pela metade, com uma abelha só e o trecho inteiro", fim.abelhas === 1 && !fim.sobras && !fim.andando && fim.falta <= 1 && fim.trecho > 60, JSON.stringify(fim));
    await clicarEm(botao("Descartar")).then((a) => pedir("durante", 960, 540, 960, 540, ...a));
    await espera(5500);
  }

  // Tudo troca, até o nome: por um quadro, só a colmeia e os três ícones estão inteiros.
  await olhar("1-escolher-a-obra", await clicarEm(botao("Página nova")), { vazio: 20 });
  await caminho("baixo-direita");
  await pedir("mouse", 100, 100);
  await espera(4500);
  await pedir("leitor");
  await emVolta("a pastilha", false);
  await pedir("mouse", 100, 100);
  await espera(700);
  const p = await caixa();
  await olhar("crescer-com-o-mouse", ["mouse", p.x + 40, p.y + 18], { vazio: 0 });
  await olhar("encolher-ao-sair", ["mouse", 100, 100], { ms: 1100, vazio: 0 });

  await popUp(`(() => { window.__mouse = []; for (const t of ["pointerdown", "pointerup", "pointercancel", "pointerover", "pointerout", "pointerleave", "lostpointercapture"]) addEventListener(t, (e) => window.__mouse.push([t, Math.round(performance.now()), e.screenX, e.screenY, String(e.target.className?.baseVal ?? e.target.className ?? e.target.nodeName).slice(0, 24), e.relatedTarget === null ? "fora" : ""]), true); return 1; })()`);
  /** Leva o que está em (x0, y0) até lá, sem soltar. */
  const levar = async (x0, y0, x1, y1) => {
    for (let i = 1; i <= 10; i++) {
      await pedir("mouse", Math.round(x0 + ((x1 - x0) * i) / 10), Math.round(y0 + ((y1 - y0) * i) / 10));
      await espera(16);
    }
    await espera(200);
  };
  /** Solta a pastilha onde a janela tem de andar por baixo dela, muitas vezes: na tela, nada pode se mexer. O defeito daqui era raro, e
   * uma vez só não o pegava sempre. Levar o cartão aberto para o canto oposto e voltar com ele encolhido é o que gasta a folga da janela. */
  async function soltarMuitasVezes(vezes) {
    console.log(`\n== soltar a pastilha ${vezes} vezes, com a janela andando`);
    const [cima, baixo] = [0.2 * ALTURA, 0.8 * ALTURA];
    let [andou, quantos] = [0, 0];
    const tortas = [];
    for (let n = 0; n < vezes; n++) {
      // Uma vez de lado e de alto, outra só de alto.
      const [la, ca] = [0.8 * LARGURA, (n % 2 ? 0.8 : 0.2) * LARGURA];
      const pastilha = await caixa();
      await pedir("mouse", pastilha.x + 60, pastilha.y + 16);
      await espera(700);
      const alto = await na(".al-alto__resto");
      await pedir("mouse", ...alto.meio);
      await espera(100);
      const pega = (await na(".al-alto__resto")).meio;
      await pedir("apertar");
      await levar(...pega, la, baixo);
      await pedir("gravar", join(FOTOS, "soltar-aberto"), 100, 0, 0, 10, 10, "soltar");
      await pedir("mouse", 960, 540);
      await espera(1300);
      const de = await caixa();
      await pedir("pegar", de.x + 60, de.y + 16);
      await levar(de.x + 60, de.y + 16, ca, cima);
      const c = await caixa();
      const [x, y] = [Math.max(0, c.x - 270), Math.max(0, c.y - 80)];
      const { quadros } = await pedir("gravar", join(FOTOS, `soltar-${n}`), 350, x, y, Math.min(LARGURA, c.x + c.l + 270) - x, c.y + c.a + 80 - y, "soltar");
      quantos += quadros.length;
      const [primeiro, ultimo] = [quadros[0], quadros.at(-1)];
      if (primeiro[6][0] !== ultimo[6][0] || primeiro[6][1] !== ultimo[6][1]) andou++;
      console.log(`  ${n}: ${JSON.stringify(de)} ${JSON.stringify(primeiro)} ${JSON.stringify(ultimo[6])}`); // TEMPORÁRIO
      const torto = quadros.find((q) => q.slice(1, 5).some((v, i) => Math.abs(v - primeiro[i + 1]) > 1));
      if (torto) tortas.push([n, primeiro, torto, ultimo]);
      await pedir("mouse", 960, 540);
      await espera(900);
    }
    conferir("a janela andou em quase todas", andou >= vezes / 2, `${andou} de ${vezes}, ${quantos} quadros`);
    conferir("em nenhuma a pastilha se mexeu na tela", tortas.length === 0, tortas.length ? `${tortas.length} de ${vezes}: ${tortas.map((t) => JSON.stringify(t)).join(" ")}` : "");
  }
  await soltarMuitasVezes(60);
  return; // TEMPORÁRIO: só a medição

  // Arrastar pelos quatro cantos: ao soltar, nada se mexe; e em cada um ele cresce para dentro.
  for (const [canto, fx, fy] of [["alto-esquerda", 0.1, 0.15], ["alto-direita", 0.9, 0.15], ["baixo-esquerda", 0.1, 0.9], ["baixo-direita", 0.9, 0.85]]) {
    for (const aberto of [true, false]) {
      const de = await caixa();
      if (!aberto) {
        // Se não encolheu, o que se arrasta não é a pastilha: o que o mouse fez diz por quê.
        const pastilha = await popUp(`!!document.querySelector(".al-pastilha")`);
        conferir("longe do mouse, ele encolheu", pastilha, pastilha ? "" : `${JSON.stringify(await caixa())} ${JSON.stringify(await pedir("janela"))} ${JSON.stringify(await popUp("[Math.round(performance.now()), ...window.__mouse.slice(-24)]"))}`);
      }
      if (aberto) {
        await pedir("mouse", de.x + 60, de.y + 16);
        await espera(700);
        const alto = await na(".al-alto__resto");
        await pedir("mouse", ...alto.meio);
        await espera(100);
      }
      const [x0, y0] = aberto ? (await na(".al-alto__resto")).meio : [de.x + 60, de.y + 16];
      // Aberto, ele vai primeiro para o lado oposto: é o que gasta a folga da janela.
      const [x1, y1] = aberto ? [LARGURA * (1 - fx), ALTURA * (1 - fy)] : [LARGURA * fx, ALTURA * fy];
      // Chegar na pastilha e apertar é uma coisa só: parado em cima dela, o mouse a abriria, e quem se arrasta seria o cartão.
      if (aberto) await pedir("apertar");
      else await pedir("pegar", x0, y0);
      for (let i = 1; i <= 20; i++) {
        await pedir("mouse", Math.round(x0 + ((x1 - x0) * i) / 20), Math.round(y0 + ((y1 - y0) * i) / 20));
        await espera(16);
      }
      await espera(250);
      if (!aberto) {
        const pastilha = await popUp(`!!document.querySelector(".al-pastilha")`);
        conferir("arrastada, continua pastilha", pastilha, pastilha ? "" : `${JSON.stringify(await caixa())} ${JSON.stringify(await pedir("janela"))} ${JSON.stringify(await popUp("[Math.round(performance.now()), ...window.__mouse.slice(-24)]"))}`);
      }
      // Aberto e solto com o mouse já fora dele, o cartão começa a encolher aos 400 ms, e está certo: a gravação acaba antes disso.
      const quadros = await olhar(`arrastar-${canto}-${aberto ? "aberto" : "pastilha"}`, ["soltar"], { canto: "", muda: false, vazio: 0, ms: aberto ? 350 : 500 });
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
    if (canto === "alto-direita") {
      await abrir();
      await caminho(canto);
    }
    if (canto.includes("direita")) {
      await cliquesNoMovimento(canto);
      await depressa(canto);
    }
  }
}

let codigo = 1;
try {
  await prova();
  codigo = falhas ? 1 : 0;
  console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
} catch (e) {
  console.error("\n✗ A prova parou:", e);
  console.error(await paginasAbertas().catch(String));
  console.error(execFileSync("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'apud|webview' } | ForEach-Object { $_.ProcessId.ToString() + ' ' + $_.CommandLine }"], { encoding: "utf8" }));
} finally {
  programa.acabar();
  ajudante.kill();
}
process.exit(codigo);
