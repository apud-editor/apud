// A prova do zoom do texto num Windows de verdade (R20b). Roda no check "Instalador Windows", em cada pull request, com o programa
// montado; as mãos dela são scripts/prova-do-zoom.ps1.
// ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador de ninguém.
//
//   node scripts/prova-do-zoom.mjs caminho\do\apud.exe [pasta das fotos]
//
// O WebView2 tem um zoom próprio, que aumenta o programa inteiro: o Chrome daqui (scripts/medir-o-zoom.mjs) não diz se ele está
// mesmo desligado. Aqui se conferem o Ctrl com a roda, os atalhos, dois dedos na tela, a pinça do touchpad, o cabeçalho que não
// cresce, e o tamanho que continua depois de fechar e abrir.
// R20c: o Texto na tela. As quatro letras aparecem mesmo, o Justificado parte as palavras em português (ou a prova diz que o
// WebView2 não sabe), e as escolhas continuam depois de fechar e abrir, sem mudar o arquivo.
// R24: o F5, o Ctrl+R, o Ctrl+P e as outras teclas do WebView2 não recarregam, não imprimem e não abrem nada: só o programa as atende.
// Tudo vem do próprio Windows: o mouse, a roda, o teclado, os dedos na tela e os dois dedos no touchpad. A pinça do touchpad já foi
// simulada pelo navegador, e a prova passou com ela quebrada: o WebView2 a jogava fora antes de o navegador saber dela. O touchpad de
// mentira só existe no Windows 11: a prova o usa quando COM_TOUCHPAD está definido (o "touchpad" do check), e ali um Windows que não o
// aceite reprova a prova. (Os dedos na tela, se não os aceitar, vão pelo navegador.)
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-do-zoom"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-zoom.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho comprido da prova";
const COM_TOUCHPAD = !!process.env.COM_TOUCHPAD;
let falhas = 0;
const conferir = (oQue, certo, mais = "") => {
  if (!certo) falhas++;
  console.log(`  ${certo ? "ok     " : "FALHOU "} ${oQue}${mais ? `  (${mais})` : ""}`);
};
const passo = (nome) => console.log(`\n== ${nome}`);

// ---- as mãos ----

let ajudante;
let esperando = [];
/** Abre o ajudante. Na máquina Windows 11 do GitHub, o próprio PowerShell às vezes quebra ao abrir ("Internal CLR error"), antes de
 *  o programa abrir: aí, e só aí, abre de novo. Depois do "pronto", uma queda dele reprova a prova. */
async function abrirOAjudante() {
  for (let vez = 1; ; vez++) {
    const este = spawn("pwsh", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, "prova-do-zoom.ps1")], { stdio: ["pipe", "pipe", "inherit"] });
    const fila = [];
    ajudante = este;
    esperando = fila;
    const caiu = new Promise((r) => este.once("exit", (codigo) => r({ codigo })));
    const pronto = new Promise((r) => fila.push(() => r(null)));
    createInterface({ input: este.stdout }).on("line", (l) => fila.shift()?.(l));
    const queda = await Promise.race([pronto, caiu]);
    if (!queda) return;
    console.log(`   o ajudante (PowerShell) caiu ao abrir, na vez ${vez} (${queda.codigo})`);
    if (vez === 3) throw new Error("o ajudante (PowerShell) não abriu em três vezes");
  }
}
const pedir = (ordem, dados = {}) =>
  new Promise((certo, errado) => {
    esperando.push((l) => {
      const v = JSON.parse(l);
      if (v?.erro) errado(new Error(`${ordem}: ${v.erro}`));
      else certo(v);
    });
    ajudante.stdin.write(`${JSON.stringify({ ordem, processo: programa?.processo.pid, ...dados })}\n`);
  });
const CTRL = 0x11;
const SHIFT = 0x10;
/** As teclas do Windows: o "+" (com o "="), o "−", o 0 e os do teclado numérico. */
const TECLA = { mais: 0xbb, menos: 0xbd, zero: 0x30, maisNumerico: 0x6b, menosNumerico: 0x6d, zeroNumerico: 0x60 };

// ---- o programa ----

let programa = null;
let pagina = null;
let canto = [0, 0];
let porPixel = 1;
/** Um ponto da página, na tela do Windows. */
const naTela = (x, y) => ({ x: Math.round(canto[0] + x * porPixel), y: Math.round(canto[1] + y * porPixel) });

async function abrir(naTelaInicial = async () => {}) {
  await ate("o programa de antes sair", async () => !(await paginasAbertas().then((p) => p.length, () => 0)));
  programa = abrirOPrograma(exe);
  pagina = await entrar((u) => !u.includes("anotar-lendo"));
  await depoisDaAbertura(pagina);
  canto = await pedir("janela");
  porPixel = await pagina("devicePixelRatio");
  await espera(500);
  // Um Windows novo pode ter o menu Iniciar aberto por cima: o Esc o fecha.
  let onde = "";
  for (let i = 0; i < 10 && (onde = await pedir("onde")).split("Apud Editor (apud)").length !== 3; i++) {
    await pedir("teclar", { codigos: [0x1b] });
    await espera(500);
    canto = await pedir("janela");
  }
  if (onde.split("Apud Editor (apud)").length !== 3) throw new Error(`há algo por cima do programa: ${onde}`);
  await naTelaInicial();
  console.log("   a janela:", await pagina(`JSON.stringify({ largura: innerWidth, altura: innerHeight, porPixel: devicePixelRatio, naFrente: document.hasFocus() })`), "canto", JSON.stringify(canto));
  await pagina(`(() => { window.cliques = []; for (const t of ["pointerdown", "mousedown", "mouseup", "click", "touchstart"]) document.addEventListener(t, (e) => cliques.push(t + " " + Math.round(e.clientX) + "," + Math.round(e.clientY) + " em " + e.target.tagName + "." + e.target.className), { capture: true, passive: true }); })()`);
  await clicarEm(`[...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent).trim().startsWith(${JSON.stringify(NOME)}))`);
  await ate("o texto do trabalho", () => pagina(`!!document.querySelector(".folha .ProseMirror.texto p")`)).catch(async (e) => {
    console.log("   o clique que chegou:", await pagina(`JSON.stringify(cliques)`), await pedir("onde"));
    throw e;
  });
  await espera(1500);
}
/** Pelo X da janela, como a pessoa: fechar espera o que falta gravar. */
async function fechar() {
  await pedir("fechar");
  await Promise.race([programa.fechou, espera(20_000).then(() => Promise.reject(new Error("o programa não fechou")))]);
  programa.acabar();
}
const meioDe = (elemento) => ate(elemento, () => pagina(`(() => { const r = (${elemento})?.getBoundingClientRect(); return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`));
const clicarEm = async (elemento) => {
  await pedir("clicar", naTela(...(await meioDe(elemento))));
  await espera(300);
};
/** Dois dedos no touchpad, com o ponteiro no lugar; sem COM_TOUCHPAD, não faz nada. */
const noTouchpad = async (dados) => {
  if (!COM_TOUCHPAD) return;
  await pagina(`(() => { if (window.rodas) return; window.rodas = []; document.addEventListener("wheel", (e) => rodas.push([Math.round(e.deltaY * 10) / 10, e.ctrlKey]), { capture: true, passive: true }); })()`);
  const gesto = async () => {
    const recusa = await pedir("touchpad", { passos: 30, descer: 0, ...dados });
    if (recusa) conferir("este Windows aceita um touchpad de mentira", false, recusa);
    await espera(400);
    return pagina(`rodas.splice(0)`);
  };
  let chegou = await gesto();
  // Uma janela do Windows (o terminal do WSL) que abre no meio do gesto fica com ele inteiro: só então, sai e o gesto se repete (R27e-3).
  if (!chegou.length) {
    const porCima = await pedir("livrar");
    if (porCima) {
      console.log(`   o gesto no touchpad foi para outra janela, e se repete: ${porCima}`);
      chegou = await gesto();
    }
  }
  // A pinça chega como a roda com o Ctrl, em pedaços pequenos; os dois dedos juntos, como a roda sozinha.
  const dela = chegou.filter(([deltaY, ctrl]) => Math.abs(deltaY) < 50 && ctrl === (dados.de !== dados.ate));
  conferir("o gesto no touchpad chegou à página", dela.length > 5, `${dela.length} pedaços: ${JSON.stringify(dela.slice(0, 4))}`);
};
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

/** O que não pode mudar com o zoom (o programa) e o que muda (o texto). */
const medir = () =>
  pagina(`(() => {
    const alto = (s) => Math.round(document.querySelector(s).getBoundingClientRect().height * 10) / 10;
    const folha = document.querySelector("main.folha");
    return {
      programa: JSON.stringify({ cabecalho: alto(".md-cabecalho"), barra: alto(".md-barra"), rodape: alto(".md-estado"), estrutura: Math.round(document.querySelector(".md-estrutura__item").getBoundingClientRect().width), janela: innerWidth, porPixel: devicePixelRatio, pinca: visualViewport.scale }),
      rodape: document.querySelector(".md-zoom__numero").textContent,
      texto: Math.round(document.querySelector(".folha .texto").currentCSSZoom * 100),
      rolagem: Math.round(folha.scrollTop),
      deLado: folha.scrollLeft,
    };
  })()`);

/** Escolhe a letra do texto mais perto do ponto e devolve o ponto nela; `ondeFicou` diz quantos px ela andou na altura. */
const escolherALetra = (x, y) =>
  pagina(`(() => {
    for (let y = ${y}; y < innerHeight; y += 6) {
      const c = document.caretPositionFromPoint(${x}, y);
      if (c?.offsetNode.nodeType !== 3 || !c.offsetNode.length) continue;
      const t = document.createRange();
      const de = Math.min(c.offset, c.offsetNode.length - 1);
      t.setStart(c.offsetNode, de);
      t.setEnd(c.offsetNode, de + 1);
      const r = t.getClientRects()[0];
      // Num fim de linha, a posição mais perto é a da última letra, que pode estar longe do ponto (R23).
      if (!r || !t.toString().trim() || y < r.top || y > r.bottom || Math.abs(r.left - ${x}) > 20) continue;
      window.letra = { t, parte: (y - r.top) / r.height, y };
      return y;
    }
  })()`);
const quantoAndou = () => pagina(`(() => { const r = letra.t.getClientRects()[0]; return Math.round((r.top + letra.parte * r.height - letra.y) * 100) / 100; })()`);

async function prova() {
  await abrirOAjudante();
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  // O trabalho de teste com o corpo repetido, para o gesto acontecer no meio de um texto comprido.
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-55.apud"), "utf8"));
  const { blocos } = exemplo.documento;
  const de = blocos.findIndex((b) => b.tipo === "titulo" && !b.repetido);
  const fim = blocos.findIndex((b) => b.tipo === "referencias");
  const corpo = blocos.slice(de, fim);
  blocos.splice(fim, 0, ...[0, 1, 2].flatMap((n) => corpo.map((b) => (b.id ? { ...b, id: `${b.id}-${n}` } : b))));
  const trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));
  await abrir(async () => {
    passo("Na tela Trabalhos, nada cresce");
    const daTela = () => pagina(`JSON.stringify({ janela: innerWidth, porPixel: devicePixelRatio, pinca: visualViewport.scale, letra: document.querySelector("#root button").getBoundingClientRect().height })`);
    const antes = await daTela();
    const meio = naTela(...(await pagina("[innerWidth / 2, innerHeight / 2]")));
    for (const [oQue, fazer] of [
      ["o Ctrl com a roda", () => pedir("roda", { ...meio, passos: 2, ctrl: true })],
      ["o Ctrl e +", () => pedir("teclar", { codigos: [CTRL, TECLA.mais] })],
      ["o Ctrl e o + do teclado numérico", () => pedir("teclar", { codigos: [CTRL, TECLA.maisNumerico] })],
      ["a pinça na tela", () => pedir("tocar", { ...meio, de: 100, ate: 220, descer: 0, passos: 20 })],
      ...(COM_TOUCHPAD ? [["a pinça do touchpad", () => noTouchpad({ ...meio, de: 3000, ate: 4200 })]] : []),
    ]) {
      await fazer();
      await espera(500);
      const agora = await daTela();
      conferir(oQue, agora === antes, agora === antes ? "" : `${antes} → ${agora}`);
    }
  });

  passo("Como abre");
  const de100 = await medir();
  console.log("  ", de100.programa);
  conferir("o rodapé diz 100%, e o texto está em 100%", de100.rodape === "100%" && de100.texto === 100, JSON.stringify(de100));
  await foto("1-a-100");
  // Clicar no texto pode gravar a conversão do exemplo antigo: depois dela, o arquivo não pode mais mudar por causa do zoom.
  await pagina(`(() => { const f = document.querySelector("main.folha"); f.scrollTop = f.scrollHeight / 2; })()`);
  await espera(300);
  const [x] = await meioDe(`document.querySelector(".texto > p")`);
  await espera(4000);
  const noDisco = readFileSync(trabalho, "utf8");
  /** Confere um gesto: o tamanho, o programa igual e a palavra no lugar. */
  const depois = async (oQue, tamanho, { palavra = false } = {}) => {
    await espera(600);
    const chegou = (v) => (typeof tamanho === "function" ? tamanho(v.texto) : v.texto === tamanho) && v.rodape === `${v.texto}%`;
    let m = await medir();
    // Numa máquina ocupada, a tecla chega ao programa depois do prazo: espera o tamanho, e o registro diz quanto demorou.
    const comeco = Date.now();
    while (!chegou(m) && Date.now() - comeco < 5000) {
      await espera(100);
      m = await medir();
    }
    if (chegou(m) && Date.now() - comeco > 50) console.log(`   DEMOROU: ${oQue}, ${600 + Date.now() - comeco} ms`);
    const certo = chegou(m);
    conferir(`${oQue}: o texto vai a ${m.texto}%, e o rodapé diz o mesmo`, certo, m.rodape);
    conferir("o cabeçalho, a barra, a Estrutura e o rodapé não cresceram", m.programa === de100.programa, m.programa === de100.programa ? "" : m.programa);
    if (palavra) {
      const andou = await quantoAndou();
      conferir("a palavra debaixo dele ficou no lugar", Math.abs(andou) <= 2, `${andou} px`);
    }
    if (m.deLado) conferir("sem rolagem para o lado", false, `${m.deLado} px`);
    return m;
  };

  passo("O Ctrl com a roda do mouse");
  let y = await escolherALetra(x, 420);
  await pedir("roda", { ...naTela(x, y), passos: 2, ctrl: true });
  await depois("dois passos para cima", 120, { palavra: true });
  await foto("2-ctrl-e-roda");
  y = await escolherALetra(x, 560);
  await pedir("roda", { ...naTela(x, y), passos: -3, ctrl: true });
  await depois("três para baixo", 90, { palavra: true });
  const antesDeRolar = await medir();
  await pedir("roda", { ...naTela(x, y), passos: -2, ctrl: false });
  await espera(700);
  const rolou = await medir();
  conferir("sem o Ctrl, a roda rola e não muda o tamanho", rolou.texto === 90 && rolou.rolagem > antesDeRolar.rolagem + 50, `${antesDeRolar.rolagem} → ${rolou.rolagem}`);

  passo("O teclado");
  await clicarEm(`[...document.querySelectorAll(".texto > p")].find((p) => { const r = p.getBoundingClientRect(); return r.top > 250 && r.bottom < innerHeight - 100; })`);
  const teclar = (...codigos) => pedir("teclar", { codigos });
  await teclar(CTRL, TECLA.zero);
  await depois("Ctrl+0", 100);
  await teclar(CTRL, TECLA.mais);
  await depois("Ctrl e +", 110);
  await teclar(CTRL, SHIFT, TECLA.mais);
  await depois("Ctrl, Shift e +", 125);
  await teclar(CTRL, TECLA.menos);
  await depois("Ctrl e −", 110);
  await teclar(CTRL, TECLA.maisNumerico);
  await depois("Ctrl e o + do teclado numérico", 125);
  await teclar(CTRL, TECLA.menosNumerico);
  await depois("Ctrl e o − do teclado numérico", 110);
  await teclar(CTRL, TECLA.zeroNumerico);
  await depois("Ctrl e o 0 do teclado numérico", 100);

  passo("As teclas do navegador embutido (R24)");
  // Recarregar a página apagaria esta marca; imprimir, a pergunta do F7 e outra janela tirariam o foco dela.
  await pagina("void (window.aMesmaPagina = true)");
  const janelas = (await paginasAbertas()).length;
  const naFrente = () => pagina(`JSON.stringify({ janela: [...document.querySelectorAll('[aria-modal="true"]')].map((e) => e.querySelector("h1, h2")?.textContent ?? "?").join(), localizar: !!document.querySelector(".localizar"), negrito: document.querySelector(".folha .ProseMirror.texto").editor.isActive("bold"), noTexto: !!document.activeElement?.closest(".ProseMirror.texto") })`).then(JSON.parse);
  const NADA = { janela: "", localizar: false, negrito: false, noTexto: true };
  for (const [oQue, codigos, como, desfazer, semVarredura] of [
    ["F5", [0x74], NADA],
    ["F5 de um teclado na tela, sem o código da tecla", [0x74], NADA, null, true],
    ["Ctrl+F5", [CTRL, 0x74], NADA],
    ["Ctrl+R", [CTRL, 0x52], NADA],
    ["Ctrl+Shift+R", [CTRL, SHIFT, 0x52], NADA],
    ["F7", [0x76], NADA],
    ["Ctrl+J", [CTRL, 0x4a], NADA],
    ["Ctrl+H", [CTRL, 0x48], { ...NADA, localizar: true, noTexto: false }, [0x1b]],
    ["Tab", [0x09], NADA],
    ["Ctrl+N (o negrito)", [CTRL, 0x4e], { ...NADA, negrito: true }, [CTRL, 0x4e]],
    ["Ctrl+B (o negrito)", [CTRL, 0x42], { ...NADA, negrito: true }, [CTRL, 0x42]],
    ["Ctrl+P", [CTRL, 0x50], { ...NADA, janela: "Exportar", noTexto: false }, [0x1b]],
    ["Ctrl+O", [CTRL, 0x4f], { ...NADA, janela: "Novo trabalho", noTexto: false }, [0x1b]],
    ["Ctrl+F", [CTRL, 0x46], { ...NADA, localizar: true, noTexto: false }, [0x1b]],
    ["F3", [0x72], { ...NADA, localizar: true, noTexto: false }, [0x1b]],
    ["Ctrl+G", [CTRL, 0x47], { ...NADA, localizar: true, noTexto: false }, [0x1b]],
  ]) {
    await pedir("teclar", { codigos, semVarredura });
    await espera(900);
    const agora = await naFrente().catch((e) => ({ erro: String(e) }));
    const semTroca = () => pagina("window.aMesmaPagina === true && document.hasFocus()").catch(() => false);
    let mesma = await semTroca();
    // O Windows 11 do GitHub abre coisas dele (o terminal do WSL, a Busca) no meio da prova, e elas levam o foco: aí se tira a janela
    // de cima e se olha de novo. Outra janela, ou uma página recarregada, continua reprovando.
    if (!mesma && /WindowsTerminal|SearchHost|WWAHost|explorer/.test(await pedir("livrar"))) mesma = await semTroca();
    const abertas = (await paginasAbertas()).length;
    conferir(oQue, mesma && abertas === janelas && JSON.stringify(agora) === JSON.stringify(como), `${JSON.stringify(agora)}${mesma ? "" : ", a página recarregou ou perdeu o foco"}${abertas === janelas ? "" : `, ${abertas} janelas`}`);
    if (desfazer) {
      await teclar(...desfazer);
      await espera(700);
    }
  }

  passo("Dois dedos na tela");
  y = await escolherALetra(x, 480);
  let doWindows = await pedir("tocar", { ...naTela(x, y), de: 200, ate: 270, descer: 0, passos: 30 });
  if (doWindows) {
    console.log(`  este Windows não aceita dedos de mentira (${doWindows}): vão pelo navegador`);
    const dedos = (d) => [-1, 1].map((lado, id) => ({ x: x + (lado * d) / 2, y, id }));
    await pagina.mandar("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: dedos(200) });
    for (let i = 1; i <= 30; i++) await pagina.mandar("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: dedos(200 + (70 * i) / 30) });
    await pagina.mandar("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }
  await depois(`a pinça na tela, abrindo${doWindows ? " (pelo navegador)" : ""}`, (t) => t >= 125 && t <= 145, { palavra: true });
  await foto("3-dois-dedos");
  if (!doWindows) {
    const antes = await medir();
    await pedir("tocar", { ...naTela(x, 700), de: 0, ate: 0, descer: -250, passos: 20 });
    await espera(1500);
    const m = await medir();
    conferir("com um dedo, a tela rola e o tamanho fica", m.texto === antes.texto && m.rolagem > antes.rolagem + 100, `${antes.rolagem} → ${m.rolagem}`);
    const y2 = await escolherALetra(x, 400);
    const comoEsta = () =>
      pagina(`(() => { const { view, state } = document.querySelector(".folha .ProseMirror.texto").editor; const s = getSelection(); const r = letra.t.getClientRects()[0]; return JSON.stringify({ cursor: state.selection.head, selecao: state.selection.constructor.name + (state.selection.empty ? "" : " cheia"), noNavegador: s.focusNode ? view.posAtDOM(s.focusNode, s.focusOffset) : null, daLetra: view.posAtDOM(letra.t.startContainer, letra.t.startOffset), letraEm: Math.round(r.top), rolagem: Math.round(document.querySelector("main.folha").scrollTop), alto: innerHeight, altoAVista: visualViewport.height }); })()`);
    const antesDoToque = await comoEsta();
    // O que a página recebe do toque, para o registro: sem o `click`, o Windows não o tomou por um toque.
    await pagina(`(() => { window.recebeu = []; for (const t of ["pointerdown", "pointercancel", "touchstart", "touchend", "touchcancel", "mousedown", "contextmenu", "click", "resize", "selectionchange"]) (t === "resize" ? window : document).addEventListener(t, (e) => recebeu.push(t + (e.defaultPrevented ? " (barrado)" : "") + (!e.target.closest || e.target.closest(".texto") ? "" : " em " + e.target.className)), { capture: false, passive: true }); })()`);
    await pedir("tocar", { ...naTela(x, y2), de: 0, ate: 0, descer: 0, passos: 5 });
    await espera(1200);
    console.log("   antes do toque:", antesDoToque, "e depois:", await comoEsta());
    console.log("   a página recebeu:", await pagina(`recebeu.join(", ") + "; o foco está em " + document.activeElement.className`));
    const longe = await pagina(`(() => { const { view, state } = document.querySelector(".folha .ProseMirror.texto").editor; const c = view.coordsAtPos(state.selection.head); return [c.left - ${x}, (c.top + c.bottom) / 2 - ${y2}]; })()`);
    conferir("e um toque põe o cursor na palavra tocada", Math.abs(longe[0]) < 30 && Math.abs(longe[1]) < 30, longe.map(Math.round).join(", "));
  }

  if (COM_TOUCHPAD) {
    passo("A pinça do touchpad");
    await teclar(CTRL, TECLA.zero);
    await depois("Ctrl+0", 100);
    y = await escolherALetra(x, 480);
    await noTouchpad({ ...naTela(x, y), de: 3000, ate: 4200 });
    const aberta = await depois("abrindo os dedos", (t) => t >= 115, { palavra: true });
    await foto("3b-pinca-no-touchpad");
    y = await escolherALetra(x, 480);
    await noTouchpad({ ...naTela(x, y), de: 4200, ate: 3000 });
    await depois("fechando os dedos", (t) => t >= 80 && t < aberta.texto - 10, { palavra: true });
    const paradaNo = await medir();
    await noTouchpad({ ...naTela(x, y), de: 3000, ate: 3000, descer: 2000 });
    await espera(1200);
    const comDois = await medir();
    conferir("dois dedos juntos rolam, e o tamanho fica", comDois.texto === paradaNo.texto && Math.abs(comDois.rolagem - paradaNo.rolagem) > 50, `${paradaNo.rolagem} → ${comDois.rolagem}`);
  }

  passo("Fora do texto, nada cresce");
  await teclar(CTRL, TECLA.zero);
  await depois("Ctrl+0", 100);
  await clicarEm(`document.querySelector(".md-tira button")`);
  await ate("a Prévia", () => pagina(`!!document.querySelector(".previa-paginas")`), 90_000);
  await espera(1500);
  const comAPrevia = await medir();
  for (const [onde, seletor] of [["a barra", ".md-barra"], ["a Prévia", ".previa-paginas"], ["o cabeçalho", ".md-cabecalho"]]) {
    // O meio da parte à vista: as páginas da Prévia são muito mais altas que a janela, e o meio delas ficava fora da tela (R23).
    const [bx, by] = await pagina(`(() => { const r = document.querySelector(${JSON.stringify(seletor)}).getBoundingClientRect(); return [r.left + r.width / 2, Math.min((Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2, 500)]; })()`);
    const alvo = naTela(bx, by);
    await pedir("roda", { ...alvo, passos: 2, ctrl: true });
    if (!doWindows) await pedir("tocar", { ...alvo, de: 60, ate: 140, descer: 0, passos: 15 });
    await noTouchpad({ ...alvo, de: 3000, ate: 4200 });
    await espera(600);
    const m = await medir();
    conferir(`o Ctrl com a roda e as pinças sobre ${onde}`, JSON.stringify(m) === JSON.stringify(comAPrevia), JSON.stringify(m) === JSON.stringify(comAPrevia) ? "" : JSON.stringify(m));
  }
  await foto("4-fora-do-texto");
  await clicarEm(`document.querySelector(".md-tira button")`);
  await espera(800);

  passo("O trabalho não muda, e o tamanho é da pessoa");
  conferir("o arquivo do trabalho é o mesmo de antes do zoom", readFileSync(trabalho, "utf8") === noDisco);
  await clicarEm(`document.querySelector(".md-zoom__passo:last-child")`);
  await clicarEm(`document.querySelector(".md-zoom__passo:last-child")`);
  await depois("o “+” do rodapé, duas vezes", 125);

  passo("O “@” a 125%");
  const p = `[...document.querySelectorAll(".texto > p")].find((p) => { const r = p.getBoundingClientRect(); return r.top > 200 && r.bottom < innerHeight - 380; })`;
  await clicarEm(p);
  await pagina.mandar("Input.insertText", { text: " @" });
  const lista = await ate("a lista do “@”", () =>
    pagina(`(() => { const m = document.querySelector(".ap-menu"); const r = m?.getBoundingClientRect(); if (!r?.height || m.getAnimations().length) return null; const { view, state } = document.querySelector(".folha .ProseMirror.texto").editor; const c = view.coordsAtPos(state.selection.head); return { largura: r.width, abaixo: r.top - c.bottom, acima: c.top - r.bottom, aoLado: r.left - c.left }; })()`),
  );
  conferir("abre junto da palavra, com a largura de sempre", lista.largura === 452 && (Math.abs(lista.abaixo - 4) <= 1 || Math.abs(lista.acima - 4) <= 1) && Math.abs(lista.aoLado) < 30, JSON.stringify(lista));
  await foto("5-lista-a-125");

  passo("O Texto na tela (R20c)");
  await clicarEm(`[...document.querySelectorAll("button, [role=menuitem]")].find((b) => b.textContent.trim() === "Exibir")`);
  await clicarEm(`[...document.querySelectorAll("[role=menuitem]")].find((b) => b.textContent.trim().startsWith("Texto na tela"))`);
  const opcao = (nome) => `[...document.querySelectorAll('.ap-janela [role=radio]')].find((b) => b.textContent.trim() === ${JSON.stringify(nome)})`;
  await ate("as Preferências no Texto na tela", () => pagina(`!!(${opcao("Livro")})`));
  /** No Windows 11 do GitHub, um terminal do WSL às vezes se abre por cima bem na hora do clique e o engole: aí se clica de novo. */
  const escolher = async (nome) => {
    for (let i = 0; i < 3; i++) {
      await clicarEm(opcao(nome));
      if (await pagina(`(${opcao(nome)})?.getAttribute("aria-checked") === "true"`)) return;
      console.log(`   o clique em “${nome}” não chegou:`, await pedir("onde"));
    }
  };
  /** A letra do texto e a largura de uma frase nela: cada fonte tem a sua. */
  const aLetra = () =>
    pagina(`(async () => { await document.fonts.ready; const e = document.querySelector(".folha .texto > p"); const familia = getComputedStyle(e).fontFamily.split(",")[0].replaceAll('"', ""); const c = document.createElement("canvas").getContext("2d"); c.font = '18px "' + familia + '"'; return { familia, chegou: [...document.fonts].some((f) => f.family.replaceAll('"', "") === familia && f.status === "loaded"), largura: Math.round(c.measureText("Quem escreve um trabalho acadêmico, relendo.").width) }; })()`);
  const larguras = new Set();
  for (const [nome, familia] of [["Padrão", "IBM Plex Sans"], ["Livro", "Literata"], ["Nítida", "Atkinson Hyperlegible Next"], ["Máquina", "IBM Plex Mono"]]) {
    await escolher(nome);
    await espera(800);
    const l = await aLetra();
    larguras.add(l.largura);
    conferir(`a letra ${nome} é a ${familia}, carregada`, l.familia === familia && l.chegou, JSON.stringify(l));
    await foto(`7-letra-${familia.split(" ").at(-1).toLowerCase()}`);
  }
  conferir("as quatro letras têm larguras diferentes", larguras.size === 4, [...larguras].join(", "));
  for (const nome of ["Livro", "Folgado", "Justificado", "Papel"]) await escolher(nome);
  await espera(800);
  await teclar(0x1b);
  await espera(800);
  const partidas = await pagina(`(() => { let n = 0; for (const e of document.querySelectorAll(".folha .texto > p")) { const t = document.createRange(); for (const no of e.childNodes) { if (no.nodeType !== 3) continue; for (const m of no.data.matchAll(/\\p{L}{6,}/gu)) { t.setStart(no, m.index); t.setEnd(no, m.index + m[0].length); if (t.getClientRects().length > 1) n++; } } } return n; })()`);
  console.log(`   HIFENIZAÇÃO no WebView2: ${partidas ? `sim, ${partidas} palavras partidas no fim de linha` : "não nesta máquina (sem o dicionário, o justificado fica sem hífen)"}`);
  await foto("8-livro-folgado-justificado-papel");
  const escolhido = () => pagina(`(() => { const h = document.documentElement; const e = document.querySelector(".folha .texto > p"); const s = getComputedStyle(e); return JSON.stringify({ letra: h.getAttribute("data-letra"), espaco: h.getAttribute("data-espaco"), alinhar: h.getAttribute("data-alinhar"), fundo: h.getAttribute("data-fundo"), familia: s.fontFamily.split(",")[0].replaceAll('"', ""), alinhamento: s.textAlign, chao: getComputedStyle(document.querySelector("main.folha")).backgroundColor }); })()`);
  const antesDeFechar = await escolhido();
  conferir("as escolhas estão na tela", /"livro".*"folgado".*"justificado".*"papel".*Literata.*justify/.test(antesDeFechar), antesDeFechar);

  passo("Fechar e abrir de novo");
  await fechar();
  await abrir();
  const m = await medir();
  conferir("o tamanho continua em 125%", m.texto === 125 && m.rodape === "125%", JSON.stringify(m));
  conferir("e o programa, do tamanho de sempre", m.programa === de100.programa, m.programa);
  const aoAbrir = await escolhido();
  conferir("o Texto na tela continua o mesmo, já ao abrir", aoAbrir === antesDeFechar, aoAbrir);
  conferir("o arquivo do trabalho não fala do Texto na tela", !/texto-na-tela|Literata|"fundo"/.test(readFileSync(trabalho, "utf8")));
  conferir("o arquivo do trabalho não fala do zoom", !readFileSync(trabalho, "utf8").includes("zoom"));
  await foto("6-aberto-de-novo");
  await fechar();
}

let codigo = 1;
try {
  await prova();
  codigo = falhas ? 1 : 0;
  console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
} catch (e) {
  console.error("\n✗ A prova parou:", e);
  await foto("onde-parou").catch(() => {});
  for (const l of (await pedir("miniatura").catch(String)).match(/.{1,3000}/g) ?? []) console.log("MINIATURA", l);
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  ajudante?.kill();
}
process.exit(codigo);
