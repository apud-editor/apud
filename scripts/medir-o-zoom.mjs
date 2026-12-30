// Confere o zoom do texto (R20b), num Chrome de verdade: o jsdom dos testes não mede posições.
//
//   npm run trabalho-de-teste                       (uma vez, para ter o trabalho de teste)
//   npm run build && npx vite preview --port 1421   (num terminal)
//   node scripts/medir-o-zoom.mjs [cena]            (em outro; sem a cena, todas)
//   APUD_TEXTO='{"letra":"maquina","alinhamento":"justificado"}' node scripts/medir-o-zoom.mjs   (com o Texto na tela, R20c)
//
// O que se confere:
// - "posicao": a 80, 100, 125 e 150%, as listas do "@", da "/", do ";" e do "#" e as janelinhas da citação, da nota e do ⚙ abrem
//   encostadas na palavra ou no bloco, com a mesma largura e a mesma letra; a alça e o ⚙ ficam na altura da primeira linha;
//   com o zoom mudando, a nota e a citação abertas acompanham a palavra sem perder o escrito, e os menus fecham;
// - "lugar": num trabalho comprido, com a roda, a pinça do touchpad e dois dedos na tela, a letra que estava debaixo dos dedos
//   fica a no máximo 2 px da altura de antes, na coluna que cabe e na que não cabe; fora do texto, nada cresce;
// - "mexer": a 80 e 125%, clicar numa palavra põe o cursor nela, arrastar um bloco o solta na linha mostrada, e a divisa da coluna
//   da tabela anda o que o mouse andou;
// - "linhas": a 1400 px, as linhas quebram nas mesmas palavras a 80, 100 e 125%; em nenhuma largura há rolagem para o lado;
// - "pdf": o PDF sai igual a 80 e a 150%;
// - "peso": num trabalho de umas 50 páginas, a pinça anda sem engasgar.
// Sai com código 1 se algo não estiver certo.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ENDERECO = process.env.APUD_URL ?? "http://localhost:1421/";
const NOME = "Trabalho de teste do Apud";
const curto = readFileSync(join(import.meta.dirname, "..", "testes", "trabalho-de-teste", "saida", `${NOME}.apud`), "utf8");
const TAMANHOS = [80, 100, 125, 150];
const TEXTO_NA_TELA = process.env.APUD_TEXTO ?? "";

/** O trabalho de teste com o corpo repetido, até umas 50 páginas. */
function comprido(vezes = 3) {
  const t = JSON.parse(curto);
  const { blocos } = t.documento;
  const de = blocos.findIndex((b) => b.tipo === "titulo" && !b.repetido);
  const ate = blocos.findIndex((b) => b.tipo === "referencias");
  const corpo = blocos.slice(de, ate);
  blocos.splice(ate, 0, ...Array.from({ length: vezes }, (_, n) => corpo.map((b) => (b.id ? { ...b, id: `${b.id}-${n}` } : b))).flat());
  return JSON.stringify(t);
}

const { chromium } = createRequire(import.meta.url)("playwright");
const navegador = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });

async function abrir({ largura = 1400, altura = 900, conteudo = curto, zoom = 100, toque = false } = {}) {
  const contexto = await navegador.newContext({ viewport: { width: largura, height: altura }, hasTouch: toque });
  await contexto.addInitScript(
    ({ conteudo, nome, zoom, texto }) => {
      if (localStorage.getItem("apud:semeado")) return;
      localStorage.setItem(`apud:previa:${nome}.apud`, JSON.stringify({ conteudo, modificado: Date.now() }));
      localStorage.setItem("apud:zoom-do-texto", String(zoom));
      if (texto) localStorage.setItem("apud:texto-na-tela", texto);
      localStorage.setItem("apud:semeado", "1");
    },
    { conteudo, nome: NOME, zoom, texto: TEXTO_NA_TELA },
  );
  const p = await contexto.newPage();
  p.on("pageerror", (e) => dizer(false, `erro na página: ${e}`));
  await p.goto(ENDERECO);
  await p.locator(".tt-item").first().click();
  await p.locator(".ProseMirror p").first().waitFor();
  await p.waitForTimeout(1000);
  return p;
}

/** Põe o cursor no fim (ou no começo) do bloco `n` que casa com o seletor, com ele a `daTela` da altura da folha. */
const cursorEm = (p, seletor, n = 0, noFim = true, daTela = 0.35) =>
  p.evaluate(
    ([seletor, n, noFim, daTela]) => {
      const dom = document.querySelector(".folha .ProseMirror.texto");
      const alvo = dom.querySelectorAll(seletor)[n];
      const folha = document.querySelector("main.folha");
      folha.scrollTop += alvo.getBoundingClientRect().top - folha.getBoundingClientRect().top - folha.clientHeight * daTela;
      const { editor } = dom;
      editor.commands.focus(null, { scrollIntoView: false });
      editor.commands.setTextSelection(editor.view.posAtDOM(alvo, noFim ? alvo.childNodes.length : 0));
    },
    [seletor, n, noFim, daTela],
  );

/** A peça aberta e o que ela tem por âncora: a linha do cursor, ou um elemento. */
const medirAPeca = (p, peca, ancora) =>
  p.evaluate(
    ([peca, ancora]) => {
      const el = [...document.querySelectorAll(peca)].at(-1);
      if (!el) return null;
      const { editor } = document.querySelector(".folha .ProseMirror.texto");
      const a = ancora ? [...document.querySelectorAll(ancora)].at(-1).getBoundingClientRect() : editor.view.coordsAtPos(editor.state.selection.head);
      const r = el.getBoundingClientRect();
      const letra = el.querySelector("button, input, h2") ?? el;
      return { acima: r.top >= a.bottom ? r.top - a.bottom : a.top - r.bottom, aoLado: r.left - a.left, borda: innerWidth - r.right, largura: r.width, letra: getComputedStyle(letra).fontSize, alturaDaLetra: letra.getBoundingClientRect().height };
    },
    [peca, ancora],
  );

const quantas = (p, seletor) => p.locator(seletor).count();
let erros = 0;
const dizer = (certo, texto) => {
  if (!certo) erros++;
  console.log(`${certo ? "✓" : "✗"} ${texto}`);
};
const mil = (n) => Math.round(n * 100) / 100;
const zoomDaPagina = (p) => p.evaluate(() => Math.round(document.querySelector(".folha .texto").currentCSSZoom * 100));

/** As peças: como cada uma se abre, o que ela é na tela e a que se prende (sem nada, à linha do cursor). */
const PECAS = [
  { nome: "a lista do “@”", peca: ".ap-menu", async abrir(p) { await cursorEm(p, ":scope > p", 2); await p.keyboard.type(" @"); } },
  { nome: "a lista do “#”", peca: ".ap-menu", async abrir(p) { await cursorEm(p, ":scope > p", 2); await p.keyboard.type(" #"); } },
  { nome: "a lista da “/”", peca: ".ap-menu", async abrir(p) { await cursorEm(p, ":scope > p", 2); await p.keyboard.press("Enter"); await p.keyboard.type("/"); } },
  { nome: "a janelinha da citação", peca: ".ap-janelinha", ancora: ".zz-alvo", async abrir(p) { await cursorEm(p, ":scope > p", 2); await clicarEm(p, ".texto > p .citacao"); } },
  { nome: "a janelinha da nota", peca: ".ap-janelinha", ancora: ".zz-alvo", async abrir(p) { await cursorEm(p, ":scope > p:has(.nota-de-rodape)"); await clicarEm(p, ".texto > p .nota-de-rodape"); } },
  { nome: "a janelinha do ⚙", peca: ".ap-janelinha", ancora: ".engrenagem", async abrir(p) { await cursorEm(p, ":scope > p", 2); await p.keyboard.press("Alt+f"); } },
  { nome: "o cartão da equação na frase", peca: ".eq-cartao", ancora: ".formula.aberta", async abrir(p) { await cursorEm(p, ":scope > p", 2); await naEquacao(p); } },
  { nome: "a busca de fórmulas", peca: ".ap-menu", ancora: ".equacao.aberta", async abrir(p) { await cursorEm(p, ":scope > p", 2); await p.keyboard.press("Enter"); await naEquacao(p); await p.getByRole("button", { name: /^Símbolos/ }).click(); } },
];
async function naEquacao(p) {
  await p.keyboard.press("Alt+=");
  await p.locator("math-field").waitFor();
  await p.keyboard.type("a=b");
}
/** Clica no primeiro, e o marca para ser medido. */
async function clicarEm(p, seletor) {
  const alvo = p.locator(seletor).first();
  await alvo.evaluate((e) => (window.alvo = e));
  await alvo.click();
}

const CENAS = {
  async posicao() {
    const de100 = {};
    const medidas = await Promise.all(
      TAMANHOS.map(async (zoom) => {
        const achadas = {};
        const p = await abrir({ zoom });
        for (const { nome, peca, ancora, abrir: abrirAPeca } of PECAS) {
          await abrirAPeca(p);
          await p.waitForTimeout(350);
          if (ancora === ".zz-alvo") await p.evaluate(() => window.alvo.classList.add("zz-alvo"));
          achadas[nome] = await medirAPeca(p, peca, ancora);
          await p.evaluate(() => window.alvo?.classList.remove("zz-alvo"));
          for (let i = 0; i < 2; i++) await p.keyboard.press("Escape");
          await p.waitForTimeout(150);
        }
        // A alça e o ⚙ no meio da primeira linha, do tamanho de sempre.
        const alvo = await p.locator(".texto > p").nth(2).boundingBox();
        await p.mouse.move(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2, { steps: 3 });
        await p.waitForTimeout(250);
        const linha = await p.evaluate(() => {
          const bloco = document.querySelectorAll(".texto > p")[2];
          const y = bloco.getBoundingClientRect().top + 15 * bloco.currentCSSZoom;
          const e = document.querySelector(".engrenagem").getBoundingClientRect();
          return { fora: (e.top + e.bottom) / 2 - y, largura: e.width, folga: bloco.getBoundingClientRect().left - e.right };
        });
        await p.context().close();
        return { zoom, achadas, linha };
      }),
    );
    Object.assign(de100, medidas.find((m) => m.zoom === 100).achadas);
    for (const { zoom, achadas, linha } of medidas) {
      for (const [nome, m] of Object.entries(achadas)) {
        if (!m) { dizer(false, `${zoom}%: ${nome} não abriu`); continue; }
        const igual = de100[nome];
        // As listas começam no sinal digitado, que cresce com o texto.
        // Sem lugar à direita, a lista abre para a esquerda e termina no sinal: conta-se daquele canto (a letra Máquina, R20c,
        // leva o fim da linha mais para perto da borda num tamanho do que no outro).
        const canto = (l) => (l.aoLado < -l.largura / 2 ? l.aoLado + l.largura : l.aoLado);
        const perto = m.acima >= 0 && m.acima <= 12 && (Math.abs(canto(m) - (canto(igual) * zoom) / 100) <= 1 || m.borda <= 9);
        dizer(perto && m.largura === igual.largura && m.letra === igual.letra && Math.abs(m.alturaDaLetra - igual.alturaDaLetra) < 0.6, `${zoom}%: ${nome}, a ${mil(m.acima)} px da palavra (para o lado, ${mil(m.aoLado)}), com ${mil(m.largura)} px e letra ${m.letra}`);
      }
      dizer(Math.abs(linha.fora) <= 4 && linha.largura === 24 && linha.folga >= 0 && linha.folga <= 4, `${zoom}%: o ⚙ a ${mil(linha.fora)} px do meio da primeira linha, a ${mil(linha.folga)} px do bloco`);
    }
    // Com a janelinha da nota aberta e algo escrito nela, o zoom muda: ela fica, com o escrito, junto do número da nota.
    const p = await abrir();
    await PECAS[4].abrir(p);
    await p.waitForTimeout(400);
    await p.keyboard.type(" mais isto");
    for (const [tecla, zoom] of [["Control+Equal", 110], ["Control+Equal", 125], ["Control+Minus", 110], ["Control+0", 100], ["Control+Minus", 90]]) {
      await p.keyboard.press(tecla);
      await p.waitForTimeout(500);
      await p.evaluate(() => window.alvo.classList.add("zz-alvo"));
      const m = await medirAPeca(p, ".ap-janelinha", ".zz-alvo");
      await p.evaluate(() => window.alvo.classList.remove("zz-alvo"));
      const texto = m && (await p.locator(".ap-janelinha .campo-da-nota").first().innerText());
      dizer(!!m && m.acima >= 0 && m.acima <= 12 && texto.includes("mais isto") && (await zoomDaPagina(p)) === zoom, `a nota aberta, a ${zoom}%: ${m ? `a ${mil(m.acima)} px do número, com o que se escreveu` : "fechou"}`);
    }
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    await PECAS[0].abrir(p);
    await p.waitForTimeout(300);
    const antes = await quantas(p, ".ap-menu");
    await p.keyboard.press("Control+Equal");
    await p.waitForTimeout(400);
    dizer(antes === 1 && (await quantas(p, ".ap-menu")) === 0, "a lista do “@” fecha quando o tamanho muda");
    await p.context().close();
  },

  async lugar() {
    await Promise.all(
      [
        { largura: 1400, direita: null },
        { largura: 1279, direita: "Alt+p" },
      ].map(async ({ largura, direita }) => {
        const p = await abrir({ largura, altura: 752, conteudo: comprido(), toque: true });
        const cdp = await p.context().newCDPSession(p);
        if (direita) {
          await p.keyboard.press(direita);
          await p.waitForTimeout(700);
        }
        const x = await p.evaluate(() => {
          const f = document.querySelector("main.folha");
          f.scrollTop = f.scrollHeight / 2;
          const r = document.querySelector(".texto > p").getBoundingClientRect();
          return r.left + r.width / 2;
        });
        const roda = async (y, deltas, ctrl) => {
          if (ctrl) await p.keyboard.down("Control");
          for (const deltaY of deltas) {
            await cdp.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY, modifiers: 2 });
            await p.waitForTimeout(8);
          }
          if (ctrl) await p.keyboard.up("Control");
        };
        const dedos = async (y, de, ate, meio = x) => {
          const pontos = (d) => [{ x: meio - d / 2, y, id: 0 }, { x: meio + d / 2, y, id: 1 }];
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pontos(de) });
          for (let i = 1; i <= 25; i++) {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pontos(de + ((ate - de) * i) / 25) });
            await p.waitForTimeout(8);
          }
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        };
        for (const [nome, perto, gesto, espera] of [
          ["Ctrl e a roda, para mais", 420, (y) => roda(y, [-100, -100], true), 120],
          ["Ctrl e a roda, para menos", 300, (y) => roda(y, [100, 100, 100], true), 90],
          ["a pinça do touchpad, abrindo", 380, (y) => roda(y, Array(28).fill(-1.5)), null],
          ["a pinça do touchpad, fechando", 520, (y) => roda(y, Array(30).fill(2)), null],
          ["dois dedos na tela, abrindo", 450, (y) => dedos(y, 100, 170), null],
          ["dois dedos na tela, fechando", 350, (y) => dedos(y, 200, 130), null],
        ]) {
          // A letra debaixo dos dedos (a mais perto desta altura), e a que parte da altura dela eles estão.
          const { y, parte } = await p.evaluate(
            ([x, y]) => {
              for (let ay = y; ; ay += 6) {
                const c = document.caretPositionFromPoint(x, ay);
                if (c?.offsetNode.nodeType !== Node.TEXT_NODE || !c.offsetNode.length) continue;
                const t = document.createRange();
                const de = Math.min(c.offset, c.offsetNode.length - 1);
                t.setStart(c.offsetNode, de);
                t.setEnd(c.offsetNode, de + 1);
                const r = t.getClientRects()[0];
                if (!r || /\s/.test(t.toString()) || ay < r.top || ay > r.bottom) continue;
                window.letra = t;
                return { y: ay, parte: (ay - r.top) / r.height };
              }
            },
            [x, perto],
          );
          const antes = await zoomDaPagina(p);
          await gesto(y);
          await p.waitForTimeout(450);
          const depois = await p.evaluate((parte) => {
            const r = window.letra.getClientRects()[0];
            const f = document.querySelector("main.folha");
            return { y: r.top + parte * r.height, deLado: Math.max(0, f.scrollWidth - f.offsetWidth), sobrou: f.hasAttribute("data-na-pinca") || !!document.querySelector(".texto").parentElement.style.transform };
          }, parte);
          const zoom = await zoomDaPagina(p);
          dizer(Math.abs(depois.y - y) <= 2 && zoom !== antes && (!espera || zoom === espera) && !depois.deLado && !depois.sobrou, `${largura} px${direita ? ", com a Prévia" : ""}, ${nome}: de ${antes} a ${zoom}%, e a palavra a ${mil(depois.y - y)} px de onde estava${depois.deLado ? `, com ${depois.deLado} px de rolagem para o lado` : ""}${depois.sobrou ? ", e a pinça não acabou" : ""}`);
        }
        // Fora do texto: a barra, a tira, a Estrutura (ou a Prévia).
        const antes = await p.evaluate(() => [document.querySelector(".md-zoom__numero").textContent, visualViewport.scale, document.querySelector("main.folha").scrollTop].join());
        for (const seletor of [".md-barra", ".md-tira", direita ? ".previa-paginas" : ".md-estrutura__item", ".md-estado"]) {
          const r = await p.locator(seletor).first().boundingBox();
          const [fx, fy] = [r.x + r.width / 2, r.y + Math.min(r.height / 2, 200)];
          for (let i = 0; i < 8; i++) await cdp.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: fx, y: fy, deltaX: 0, deltaY: -5, modifiers: 2 });
          await dedos(fy, 20, 60, fx);
        }
        await p.waitForTimeout(300);
        const agora = await p.evaluate(() => [document.querySelector(".md-zoom__numero").textContent, visualViewport.scale, document.querySelector("main.folha").scrollTop].join());
        dizer(antes === agora, `${largura} px: a pinça fora do texto não faz nada (${antes} e ${agora})`);
        await p.context().close();
      }),
    );
  },

  async mexer() {
    await Promise.all(
      [80, 125].map(async (zoom) => {
        const p = await abrir({ zoom, altura: 1400 });
        await cursorEm(p, ":scope > p", 2, false, 0.15);
        // Clicar no meio de uma palavra: o cursor fica dentro dela.
        const palavra = await p.evaluate(() => {
          const no = document.querySelectorAll(".texto > p")[2].firstChild;
          const t = document.createRange();
          const de = no.data.indexOf("oferecida");
          t.setStart(no, de);
          t.setEnd(no, de + 9);
          const r = t.getClientRects()[0];
          const { view } = document.querySelector(".folha .ProseMirror.texto").editor;
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, pos: view.posAtDOM(no, de) };
        });
        await p.mouse.click(palavra.x, palavra.y);
        const cursor = await p.evaluate(() => document.querySelector(".folha .ProseMirror.texto").editor.state.selection.head);
        dizer(cursor > palavra.pos && cursor < palavra.pos + 9, `${zoom}%: clicar em “oferecida” põe o cursor nela`);

        // Arrastar um bloco: a linha de mel aparece no vão, e ele cai ali.
        await p.mouse.move(palavra.x, palavra.y + 5);
        await p.waitForTimeout(200);
        const alca = await p.locator(".alca").boundingBox();
        const [texto, vao] = await p.evaluate(() => {
          const b = document.querySelectorAll(".texto > p")[2];
          let v = b.nextElementSibling.nextElementSibling;
          return [b.textContent.slice(0, 30), { de: v.getBoundingClientRect().bottom, ate: v.nextElementSibling.getBoundingClientRect().top }];
        });
        await p.mouse.move(alca.x + 12, alca.y + 14);
        await p.mouse.down();
        await p.mouse.move(alca.x + 40, alca.y + 60, { steps: 4 });
        const copia = await p.evaluate(() => {
          const [c, b] = [document.querySelector(".copia-do-arrasto__miolo > *").getBoundingClientRect(), document.querySelectorAll(".texto > p")[2].getBoundingClientRect()];
          return { x: c.left - b.left, y: c.top - b.top, largura: c.width - b.width, altura: c.height - b.height };
        });
        dizer(Math.abs(copia.x - 28) <= 9 && Math.abs(copia.y - 46) <= 1 && Math.abs(copia.altura) <= 1, `${zoom}%: a cópia que se arrasta tem o tamanho do bloco e anda com o mouse (${mil(copia.x)}, ${mil(copia.y)}; ${mil(copia.altura)})`);
        await p.mouse.move(alca.x + 40, (vao.de + vao.ate) / 2 + 3, { steps: 5 });
        await p.waitForTimeout(300);
        const linha = await p.locator(".linha-de-soltura").boundingBox();
        dizer(linha.y + 3 >= vao.de - 1 && linha.y <= vao.ate + 1, `${zoom}%: a linha de mel cai no vão (${mil(linha.y)}, entre ${mil(vao.de)} e ${mil(vao.ate)})`);
        await p.mouse.up();
        await p.waitForTimeout(500);
        const caiu = await p.evaluate((texto) => [...document.querySelectorAll(".texto > *")].findIndex((e) => e.textContent.startsWith(texto)), texto);
        await p.keyboard.press("Control+z");
        await p.waitForTimeout(200);
        const era = await p.evaluate((texto) => [...document.querySelectorAll(".texto > *")].findIndex((e) => e.textContent.startsWith(texto)), texto);
        dizer(caiu === era + 2, `${zoom}%: o bloco cai dois abaixo, e o Ctrl+Z o devolve`);

        // A divisa da coluna da tabela: anda com o mouse.
        const divisa = await p.evaluate(() => {
          const t = document.querySelector(".texto .tableWrapper table");
          const f = document.querySelector("main.folha");
          f.scrollTop += t.getBoundingClientRect().top - 300;
          const c = t.querySelector("td, th").getBoundingClientRect();
          return { x: c.right, y: c.top + 8 };
        });
        await p.mouse.move(divisa.x - 1, divisa.y, { steps: 3 });
        await p.mouse.down();
        await p.mouse.move(divisa.x + 40, divisa.y, { steps: 5 });
        await p.waitForTimeout(100);
        const andou = await p.evaluate(() => {
          const c = document.querySelector(".texto .tableWrapper table").querySelector("td, th").getBoundingClientRect();
          const d = document.querySelector(".com-divisa > .divisa-da-coluna")?.getBoundingClientRect();
          return { borda: c.right, divisa: d ? (d.left + d.right) / 2 : 0, largura: d?.width };
        });
        await p.mouse.up();
        dizer(Math.abs(andou.borda - divisa.x - 40) <= 5 && Math.abs(andou.divisa - andou.borda) <= 2 && andou.largura === 11, `${zoom}%: a divisa da tabela andou ${mil(andou.borda - divisa.x)} px com o mouse a 40, e o traço está nela (${mil(andou.divisa - andou.borda)})`);
        await p.context().close();
      }),
    );
  },

  async linhas() {
    /** As linhas de cada parágrafo, item, citação e célula, com as palavras de cada uma. */
    const linhas = (p) =>
      p.evaluate(() =>
        [...document.querySelectorAll(".texto > :is(h1, h2, h3, h4, h5, p), .texto > blockquote > p, .texto li, .texto :is(td, th)")].map((e) => {
          const t = document.createRange();
          const nos = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          const saida = [];
          /** Quanto falta, em px do texto, para cada linha encostar na borda direita (serve para reconhecer a quebra no fio). */
          const sobra = [];
          let meio = null;
          for (let no = nos.nextNode(); no; no = nos.nextNode()) {
            let bloco = no.parentElement;
            while (getComputedStyle(bloco).display === "inline") bloco = bloco.parentElement;
            for (const m of no.data.matchAll(/\S+/g)) {
              t.setStart(no, m.index);
              t.setEnd(no, m.index + 1);
              const r = t.getClientRects()[0];
              if (!r) continue;
              if (meio === null || Math.abs((r.top + r.bottom) / 2 - meio) > r.height * 0.9) {
                saida.push("");
                meio = (r.top + r.bottom) / 2;
              }
              saida[saida.length - 1] += `${m[0]} `;
              t.setEnd(no, m.index + m[0].length);
              const fim = t.getClientRects()[0].right;
              sobra[saida.length - 1] = (bloco.getBoundingClientRect().right - fim) / bloco.currentCSSZoom - parseFloat(getComputedStyle(bloco).paddingRight);
            }
          }
          return { saida, sobra };
        }),
      );
    const p = await abrir();
    const de100 = await linhas(p);
    for (const [teclas, zoom] of [[["Control+Minus", "Control+Minus"], 80], [["Control+0", "Control+Equal", "Control+Equal"], 125]]) {
      for (const t of teclas) await p.keyboard.press(t);
      await p.waitForTimeout(300);
      const agora = await linhas(p);
      const outras = [];
      let noFio = 0;
      agora.forEach(({ saida, sobra }, i) => {
        const antes = de100[i];
        if (saida.join("|") === antes.saida.join("|")) return;
        // O Chrome arredonda a largura das letras em cada tamanho (uns 0,1%). Uma linha que enche a coluna a menos de 1 px
        // pode passar a palavra para a de baixo: é a quebra "no fio", contada à parte.
        const l = saida.findIndex((x, n) => x !== antes.saida[n]);
        const maior = saida[l].length > (antes.saida[l]?.length ?? 0) ? sobra[l] : antes.sobra[l];
        if (Math.abs(maior) < 1) noFio++;
        else outras.push(saida);
      });
      dizer(!outras.length, `${zoom}%: ${de100.flatMap((x) => x.saida).length} linhas, ${outras.length} trechos quebram em outra palavra${noFio ? ` (e ${noFio} no fio, a menos de 1 px da borda)` : ""}${outras[0] ? `: ${outras[0].join(" | ").slice(0, 200)}` : ""}`);
    }
    await p.context().close();
    await Promise.all(
      [800, 1000, 1279, 1920].map(async (largura) => {
        const p = await abrir({ largura, zoom: 150 });
        for (const [nome, tecla] of [["nada aberto", null], ["a Prévia", "Alt+p"], ["as Referências", "Alt+r"]]) {
          if (tecla) await p.keyboard.press(tecla);
          await p.waitForTimeout(700);
          const m = await p.evaluate(() => {
            const f = document.querySelector("main.folha");
            const c = f.getBoundingClientRect();
            const passam = [...document.querySelectorAll(".texto :is(p, h1, h2, h3, table, img, blockquote)")].filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width && (r.left < c.left || r.right > c.left + f.clientWidth);
            });
            return { rola: getComputedStyle(f).overflowX !== "hidden", passam: passam.map((e) => `${e.tagName} “${e.textContent.slice(0, 20)}”`) };
          });
          dizer(!m.rola && !m.passam.length, `${largura} px a 150%, com ${nome}: sem rolagem para o lado, e nada passa da folha ${m.passam.slice(0, 3).join(", ")}`);
        }
        await p.context().close();
      }),
    );
  },

  async pdf() {
    const [a, b] = await Promise.all(
      [80, 150].map(async (zoom) => {
        const p = await abrir({ zoom });
        await p.keyboard.press("Alt+x");
        const baixado = p.waitForEvent("download", { timeout: 60_000 });
        await p.waitForTimeout(500);
        await p.locator(".ap-janela").getByRole("button", { name: /^Salvar/ }).last().click();
        const arquivo = readFileSync(await (await baixado).path());
        // O dia e o número de cada PDF mudam de uma vez para outra.
        const texto = arquivo.toString("latin1").replace(/\/(CreationDate|ModDate)\s*\([^)]*\)/g, "").replace(/\/ID\s*\[[^\]]*\]/g, "").replace(/<xmp:(CreateDate|ModifyDate)>.*?<\/xmp:\1>|<xmpMM:(DocumentID|InstanceID)>.*?<\/xmpMM:\2>/g, "");
        await p.context().close();
        return { bytes: arquivo.length, soma: createHash("sha256").update(texto).digest("hex") };
      }),
    );
    dizer(a.soma === b.soma && a.bytes > 10_000, `o PDF a 80% (${a.bytes} bytes) e a 150% (${b.bytes} bytes) são ${a.soma === b.soma ? "iguais" : "diferentes"}`);
  },

  async peso() {
    const p = await abrir({ conteudo: comprido() });
    const cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => {
      const f = document.querySelector("main.folha");
      f.scrollTop = f.scrollHeight / 2;
    });
    await p.waitForTimeout(800);
    const meios = [];
    for (const sentido of [-1, 1, -1, 1, -1]) {
      const gravando = p.evaluate(
        () =>
          new Promise((fim) => {
            const quadros = [];
            let antes = performance.now();
            const passo = (agora) => {
              quadros.push(agora - antes);
              antes = agora;
              if (window.parou) fim(quadros.slice(1));
              else requestAnimationFrame(passo);
            };
            window.parou = false;
            requestAnimationFrame(passo);
          }),
      );
      for (let i = 0; i < 45; i++) {
        await cdp.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 700, y: 450, deltaX: 0, deltaY: sentido, modifiers: 2 });
        await p.waitForTimeout(12);
      }
      await p.evaluate(() => (window.parou = true));
      const quadros = (await gravando).sort((a, b) => a - b);
      meios.push({ meio: quadros[quadros.length >> 1], p90: quadros[Math.floor(quadros.length * 0.9)] });
      await p.waitForTimeout(500);
    }
    const p90 = meios.map((m) => m.p90).sort((a, b) => a - b)[2];
    dizer(p90 < 20, `num trabalho de umas 50 páginas, 9 de cada 10 quadros da pinça em até ${mil(p90)} ms (${meios.map((m) => mil(m.p90)).join(" · ")})`);
    await p.context().close();
  },
};

const pedida = process.argv[2];
if (pedida && !CENAS[pedida]) throw new Error(`Cena desconhecida: ${pedida}. Há: ${Object.keys(CENAS).join(", ")}`);
for (const [nome, cena] of Object.entries(CENAS)) {
  if (pedida && pedida !== nome) continue;
  console.log(`\n${nome}`);
  await cena();
}
await navegador.close();
console.log(erros ? `\n${erros} coisas fora do lugar` : "\nTudo no lugar");
process.exit(erros ? 1 : 0);
