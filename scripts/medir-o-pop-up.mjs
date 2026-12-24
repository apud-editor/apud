// Mede, quadro a quadro, o movimento do pop-up "Anotar lendo" (R15h), num Chrome de verdade.
//
//   npm run dev                                   (num terminal)
//   node scripts/medir-o-pop-up.mjs [pasta]       (em outro; com a pasta, grava uma foto de cada estado)
//
// O programa é de mentira e responde meio segundo atrasado, de propósito. Em cada passagem, confere que:
// - o canto parado do cartão não sai do lugar em nenhum quadro;
// - nunca há um quadro vazio, nem um cartão maior do que devia no fim;
// - o cartão começa a andar logo depois do clique, sem esperar o programa;
// - o que se disse ao programa (o recorte) sempre cobre o cartão que está na tela.
// Sai com código 1 se algo não estiver certo. No Windows, quem olha a tela é scripts/prova-do-pop-up.mjs.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ENDERECO = `${process.env.APUD_URL ?? "http://localhost:1420/"}anotar-lendo.html`;
const FOTOS = process.argv[2];
const ATRASO = 500;
const JANELA = { width: 720, height: 1280 };

/** Roda na página, antes dela: o programa e a janela principal, de mentira, com respostas atrasadas. */
function programaDeMentira({ ATRASO, direita, baixo }) {
  const chamadas = {};
  let conta = 0;
  const ouvintes = [];
  const obra = (codigo, autores, ano) => ({ tipo: "obra", obra: { codigo, nome: { autores, ano, titulo: `O livro de ${autores}` } } });
  const NOMES = { a: ["Adorno", "2016"], b: ["Batista", "2025"], c: ["Bernardes e Menegon", "2007"], d: ["Catie", "2023"] };
  const trabalhos = ["Aqui na rua, não", "Onde fica o sujeito?"].map((nome, i) => ({ arquivo: `${i}.apud`, criadoEm: `2026-0${i + 1}-01`, nome }));
  const fichaDe = (alvo) => {
    const [nome, ano] = alvo.tipo === "obra" ? NOMES[alvo.obra.codigo] : [alvo.tipo === "nova" ? "Sem título" : (alvo.trabalho?.nome ?? "Página"), ""];
    return { alvo, nome, ano, ultimaPagina: { tipo: "pagina", valor: "31" }, trabalhos: alvo.tipo === "obra" ? trabalhos.map((t) => ({ ...t, temAObra: true })) : [] };
  };
  const prova = (window.prova = { atraso: 0, recusar: null, recortes: [], salvas: [], quadros: null });
  const linha = (l) => ({ embaixo: "", recente: true, ...l });
  const respostas = {
    ola: () => ({ abertura: { alvo: obra("a", ...NOMES.a), trabalho: trabalhos[0] }, guardadas: [] }),
    ficha: ({ alvo }) => fichaDe(alvo),
    lista: () => ({
      obras: Object.entries(NOMES).map(([c, [nome, ano]]) => linha({ alvo: obra(c, nome, ano), nome, ano })),
      trabalhos: trabalhos.map((t) => linha({ alvo: { tipo: "trabalho", trabalho: t }, nome: t.nome, ano: "" })),
      semObra: [],
    }),
    salvar: ({ anotacao }) => (prova.recusar ? { ok: false, motivo: prova.recusar } : (prova.salvas.push(anotacao), { ok: true, alvo: anotacao.alvo })),
    desfazer: () => ({ ok: true }),
    "abrir-a-pagina": () => null,
  };
  const depois = (v) => new Promise((r) => setTimeout(() => r(v), prova.atraso));
  const posta = { lugar: { x: 0, y: 0, direita, baixo }, ancora: [360, 640], livre: { x: direita ? -1200 : 340, y: baixo ? -340 : 620, largura: 1580, altura: 1000 }, cabe: [360, 640], muda: false };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener() {} };
  window.__TAURI_INTERNALS__ = {
    transformCallback: (f) => ((chamadas[++conta] = f), conta),
    unregisterCallback() {},
    async invoke(comando, dados) {
      if (comando === "plugin:event|listen") return void ouvintes.push(dados.handler);
      if (comando === "plugin:event|emit_to") {
        const m = dados.payload;
        return void depois(respostas[m.nome](m.dados)).then((valor) => ouvintes.forEach((h) => chamadas[h]({ event: "", id: 0, payload: { tipo: "resposta", n: m.n, valor } })));
      }
      if (comando === "arrumar_anotar_lendo") {
        if (dados.cartao) prova.recortes.push(dados.cartao);
        return depois(posta);
      }
      return null;
    },
  };
  // Um retrato de cada quadro, do clique em diante.
  prova.gravar = (evento) => {
    prova.quadros = [];
    const caixa = document.querySelector(".al-caixa");
    const olhar = (t0) => {
      const r = caixa.getBoundingClientRect();
      const forte = (el) => {
        let o = 1;
        for (let x = el; x && x !== caixa.parentElement; x = x.parentElement) o *= Number(getComputedStyle(x).opacity);
        return o;
      };
      // O que se vê: as letras e os ícones que caem dentro do cartão, com a força de cada um.
      let tinta = 0;
      for (const el of caixa.querySelectorAll("svg, span, b, p, input, button")) {
        const e = el.getBoundingClientRect();
        if (e.width && e.right > r.left && e.left < r.right && e.bottom > r.top && e.top < r.bottom && getComputedStyle(el).visibility !== "hidden") tinta += forte(el);
      }
      prova.quadros.push({ t: performance.now() - t0, r: [r.left, r.top, r.right, r.bottom], tinta, recorte: prova.recortes.at(-1), nome: caixa.querySelector(".al-nome__obra")?.textContent ?? null });
    };
    const comecar = () => {
      const t0 = performance.now();
      const cada = () => {
        olhar(t0);
        if (performance.now() - t0 < 900) requestAnimationFrame(cada);
        else prova.pronto = true;
      };
      requestAnimationFrame(cada);
    };
    prova.pronto = false;
    olhar(performance.now());
    if (evento) window.addEventListener(evento, comecar, { capture: true, once: true });
    else comecar();
  };
}

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const navegador = await chromium.launch();
let falhas = 0;
const botao = (page, nome) => page.locator(".al-dentro").getByRole("button", { name: nome }).first();

async function rodar({ direita, baixo, reduzido = false, tema = "claro" }) {
  const nome = `${baixo ? "baixo" : "alto"}-${direita ? "direita" : "esquerda"}${reduzido ? ", sem movimento" : ""}, ${tema}`;
  const relato = [`\n== ${nome}`];
  const conferir = (oQue, certo, mais = "") => {
    if (!certo) falhas++;
    if (!certo || process.env.TUDO) relato.push(`    ${certo ? "ok     " : "FALHOU "} ${oQue}${mais ? `  (${mais})` : ""}`);
  };
  const contexto = await navegador.newContext({ viewport: JANELA, deviceScaleFactor: FOTOS ? 2 : 1, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await contexto.newPage();
  const erros = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  page.on("pageerror", (e) => erros.push(String(e)));
  await page.addInitScript(programaDeMentira, { ATRASO, direita, baixo });
  await page.addInitScript(([r, t]) => {
    localStorage.setItem("apud:movimento", r ? "reduzido" : "normal");
    localStorage.setItem("apud:tema", t);
    if (r || t) document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.background = "#d8d3c8"));
  }, [reduzido, tema]);
  await page.goto(ENDERECO);
  await page.locator(".al-caixa").waitFor();
  await page.waitForTimeout(400);
  // Dali em diante, tudo o que se pede ao programa volta com meio segundo de atraso.
  await page.evaluate((a) => (prova.atraso = a), ATRASO);
  await page.evaluate(() => navigator.clipboard.writeText("Um trecho copiado do PDF, comprido o bastante para ocupar duas linhas do cartão, e mais um pouco."));

  const foto = async (qual) => {
    if (!FOTOS) return;
    mkdirSync(FOTOS, { recursive: true });
    await page.screenshot({ path: join(FOTOS, `${qual}-${baixo ? "baixo" : "alto"}-${direita ? "direita" : "esquerda"}-${tema}.png`), clip: direita && baixo ? { x: 0, y: 100, width: 380, height: 560 } : { x: 340, y: 620, width: 380, height: 560 } });
  };

  async function passagem(qual, acao, { evento = "click", nomeJa } = {}) {
    await page.evaluate((e) => prova.gravar(e), evento);
    await acao();
    await page.waitForFunction(() => prova.pronto);
    const quadros = await page.evaluate(() => prova.quadros);
    const [antes, ...q] = quadros;
    const canto = ({ r }) => [direita ? r[2] : r[0], baixo ? r[3] : r[1]];
    const tortos = quadros.filter((x) => canto(x).some((v, i) => Math.abs(v - canto(antes)[i]) > 0.01));
    const tamanho = ({ r }) => `${(r[2] - r[0]).toFixed(1)}x${(r[3] - r[1]).toFixed(1)}`;
    const andou = q.findIndex((x) => tamanho(x) !== tamanho(antes));
    const parou = q.findLastIndex((x) => tamanho(x) !== tamanho(q.at(-1))) + 1;
    relato.push(`  ${qual}: ${tamanho(antes)} → ${tamanho(q.at(-1))}, começa no quadro ${andou + 1} (${q[andou]?.t.toFixed(0)} ms) e para aos ${q[parou]?.t.toFixed(0)} ms`);
    conferir("o canto parado não sai do lugar", tortos.length === 0, JSON.stringify(tortos[0]?.r));
    const minimo = Math.min(antes.tinta, q.at(-1).tinta) * 0.45;
    conferir("nenhum quadro vazio", q.every((x) => x.tinta >= minimo), `${Math.min(...q.map((x) => x.tinta)).toFixed(1)}, com o mínimo de ${minimo.toFixed(1)}`);
    conferir("começa a andar nos dois primeiros quadros", andou >= 0 && andou <= 2, `quadro ${andou + 1}`);
    // Sem movimento, "Salvar" passa por "Salvando…" até a resposta.
    if (reduzido) conferir("de uma vez", new Set(q.slice(andou).map(tamanho)).size === (qual === "Salvar" ? 2 : 1));
    else conferir("anda aos poucos, e para em 0,3 s", new Set(q.map(tamanho)).size > 5 && q[parou].t < 320, `${q[parou]?.t}`);
    const cobre = (x) => {
      const c = x.recorte;
      return c && [360 + c.x - 1 <= x.r[0], 640 + c.y - 1 <= x.r[1], 360 + c.x + c.largura + 1 >= x.r[2], 640 + c.y + c.altura + 1 >= x.r[3]].every(Boolean);
    };
    conferir("o recorte cobre o cartão em todos os quadros", q.every(cobre), JSON.stringify(q.find((x) => !cobre(x))));
    const fim = q.at(-1);
    conferir("no fim, o recorte é só o cartão", Math.abs(fim.recorte.largura - (fim.r[2] - fim.r[0])) < 1 && Math.abs(fim.recorte.altura - (fim.r[3] - fim.r[1])) < 1);
    if (nomeJa) conferir("o nome da obra aparece no primeiro quadro", q[0].nome === nomeJa, q[0].nome);
    if (!reduzido) await page.waitForTimeout(100);
    conferir("o que saiu não ficou na página", (await page.locator(".al-saindo").count()) === 0);
    return quadros;
  }

  await foto("1-vazio");
  await passagem("Colar", () => botao(page, "Colar").click());
  await foto("2-citacao");
  await passagem("Citação para Texto", () => botao(page, /Trocar para texto/).click());
  {
    // Logo depois da troca, "Salvar" não aceita o mouse; passado um instante, aceita.
    await page.waitForTimeout(400);
    await botao(page, /Trocar para citação/).click();
    const aceita = () => page.evaluate(() => [...document.querySelectorAll(".al-dentro .al-pe button")].map((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("button") === b; }));
    conferir("logo depois da troca, “Salvar” e “Descartar” não aceitam o mouse", (await aceita()).every((x) => !x));
    await page.waitForTimeout(350);
    conferir("e 0,3 s depois, aceitam", (await aceita()).every(Boolean));
    await botao(page, /Trocar para texto/).click();
    await page.waitForTimeout(700);
  }
  await foto("3-texto");
  await passagem("Texto para Citação", () => botao(page, /Trocar para citação/).click());
  await passagem("Trocar de obra", () => botao(page, /Trocar de obra/).click());
  await foto("4-trocar-de-obra");
  await passagem("escolher a obra", () => page.locator(".al-dentro").getByRole("menuitemradio", { name: /Batista/ }).or(page.locator(".al-dentro").getByText("Batista (2025)")).first().click(), { nomeJa: "Batista" });
  {
    // Abrir e fechar depressa: sai de onde está, sem pular.
    await page.evaluate(() => prova.gravar("click"));
    await botao(page, /Trocar para texto/).click();
    await page.waitForTimeout(80);
    await botao(page, /Trocar para citação/).click();
    await page.waitForFunction(() => prova.pronto);
    const alturas = await page.evaluate(() => prova.quadros.map((q) => [q.t, q.r[3] - q.r[1]]));
    const pulo = Math.max(...alturas.slice(1).map(([t, a], i) => Math.abs(a - alturas[i][1]) / Math.max(1, (t - alturas[i][0]) / 16.7)));
    if (!reduzido) conferir("ida e volta depressa, sem pular", pulo < 40, `${pulo.toFixed(0)} px num quadro`);
  }
  await passagem("Salvar", () => botao(page, "Salvar").click());
  if (!reduzido) {
    await page.waitForTimeout(500);
    await foto("5-salvo");
  }
  conferir("diz “Salvo, p. 31”", (await page.locator(".al-dentro .al-pastilha__nome").textContent()) === "Salvo, p. 31");
  conferir("uma anotação foi salva", (await page.evaluate(() => prova.salvas.length)) === 1);
  // Uma gravação mais lenta do que o voo: pousa, e diz "Salvando…" até a resposta.
  await page.mouse.move(5, 5);
  await page.waitForTimeout(100);
  const [x, y] = await page.evaluate(() => { const r = document.querySelector(".al-pastilha__abrir").getBoundingClientRect(); return [r.left + 20, r.top + 18]; });
  await passagem("crescer com o mouse", async () => { await page.mouse.move(x, y); await page.mouse.move(x + 8, y); await page.waitForTimeout(110); await page.evaluate(() => window.dispatchEvent(new Event("abriu"))); }, { evento: "abriu" });
  await botao(page, "Colar").click();
  await page.waitForTimeout(400);
  await page.evaluate(() => (prova.atraso = 2000));
  await botao(page, "Salvar").click();
  const letras = async () => page.evaluate(() => { const n = document.querySelector(".al-dentro .al-pastilha__nome"); return Number(getComputedStyle(n).opacity) > 0.5 ? n.textContent : ""; });
  await page.waitForTimeout(700);
  if (!reduzido) conferir("durante o voo, nenhuma palavra", (await letras()) === "", await letras());
  await page.waitForTimeout(700);
  conferir("pousou, e ainda grava: “Salvando…”, sem “Desfazer”", (await letras()) === "Salvando…" && !(await page.locator(".al-dentro").getByRole("button", { name: "Desfazer" }).count()), await letras());
  await foto("6-salvando");
  await page.waitForTimeout(1000);
  conferir("a resposta chegou: “Salvo, p. 31”, com “Desfazer”", (await letras()) === "Salvo, p. 31" && (await page.locator(".al-dentro").getByRole("button", { name: "Desfazer" }).count()) === 1, await letras());
  conferir("sem erros no console", erros.length === 0, erros[0]);
  await contexto.close();
  console.log(relato.join("\n"));
}

// Dois arranjos por vez: mais do que isso disputa o processador e estraga a medida do tempo.
const direitaBaixo = { direita: true, baixo: true };
const arranjos = [direitaBaixo, { direita: false, baixo: false }, { direita: true, baixo: false }, { direita: false, baixo: true }, { ...direitaBaixo, tema: "escuro" }, { ...direitaBaixo, reduzido: true }];
for (let i = 0; i < arranjos.length; i += 2) await Promise.all(arranjos.slice(i, i + 2).map(rodar));
await navegador.close();
console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
process.exit(falhas ? 1 : 0);
