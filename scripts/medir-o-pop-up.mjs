// Mede, quadro a quadro, o movimento do pop-up "Anotar lendo" (R15h), num Chrome de verdade.
//
//   npm run dev                                   (num terminal)
//   node scripts/medir-o-pop-up.mjs [pasta]       (em outro; com a pasta, grava uma foto de cada estado)
//
// O programa é de mentira e responde meio segundo atrasado, de propósito. Em cada passagem, confere que:
// - o canto parado do cartão não sai do lugar em nenhum quadro;
// - nunca há um quadro vazio, nem um cartão maior do que devia no fim;
// - o cartão começa a andar logo depois do clique, sem esperar o programa;
// - o que se disse ao programa (o recorte) sempre cobre o cartão que está na tela;
// - há sempre uma bolinha, e uma só, longe do nome da obra, e o nome desliza sem pular (R15i);
// - entre "Citação" e "Texto", com o canto parado embaixo, o pé não se mexe, e o trecho não muda de linhas;
// - interrompido no meio, nada pula nem fica pela metade.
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
      const dentro = caixa.querySelector(":scope > .al-dentro");
      const meio = (el) => { const e = el.getBoundingClientRect(); return [(e.left + e.right) / 2, (e.top + e.bottom) / 2]; };
      const bolinhas = [...caixa.querySelectorAll('circle[r="2.1"]')].filter((el) => forte(el) > 0.99 && getComputedStyle(el).visibility !== "hidden");
      const rotulo = dentro.querySelector(".al-nome__rotulo:not(.al-saindo)");
      const obra = rotulo.querySelector(".al-nome__obra").getBoundingClientRect();
      const [pe, texto] = [[".al-pe .ap-escolha", ".al-pe [data-variante=principal]"].map((x) => dentro.querySelector(x)?.getBoundingClientRect()), dentro.querySelector(".al-campo--trecho .al-campo__texto")];
      const linhas = () => { const faixa = document.createRange(); faixa.selectNodeContents(texto); return [...faixa.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.width)).join(" "); };
      prova.quadros.push({
        t: performance.now() - t0,
        r: [r.left, r.top, r.right, r.bottom],
        tinta,
        recorte: prova.recortes.at(-1),
        nome: rotulo.textContent,
        noNome: [obra.left - r.left, obra.top - r.top],
        // Até onde vão as letras do alto, também as que estão saindo.
        letras: Math.min(...[...caixa.querySelectorAll(".al-nome__obra")].filter((x) => forte(x) > 0.02 && getComputedStyle(x).visibility !== "hidden").map((x) => x.getBoundingClientRect().left)),
        bolinhas: bolinhas.map(meio),
        pe: pe[0] && pe[1] ? [pe[0].left, pe[0].top, pe[1].left, pe[1].top] : null,
        linhas: texto ? linhas() : "",
        vazio: !!dentro.querySelector(".al-cartao[data-vazio]"),
        canto: parseFloat(getComputedStyle(caixa).borderTopLeftRadius),
      });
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
/** Sem esperar o botão parar, como o `click` espera: é para interromper um movimento no meio. */
const jaClicar = (qual) => qual.evaluate((el) => el.click());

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

  /** Em qualquer movimento: uma bolinha só, sem pular, e o nome que desliza. */
  function aBolinhaEONome(quadros, { voo = false } = {}) {
    const passos = quadros.slice(1).map((x, i) => ({ de: quadros[i], x, n: Math.max(1, (x.t - quadros[i].t) / 16.7) }));
    conferir("uma bolinha em todos os quadros", quadros.every((x) => x.bolinhas.length === 1), quadros.map((x) => x.bolinhas.length).join(""));
    if (reduzido) return;
    const nome = Math.max(...passos.filter(({ de, x }) => de.nome === x.nome).map(({ de, x, n }) => Math.hypot(x.noNome[0] - de.noNome[0], x.noNome[1] - de.noNome[1]) / n));
    conferir("o nome desliza: no máximo 5 px de um quadro para o outro", nome <= 5, nome.toFixed(1));
    if (!voo) conferir("a bolinha a 6 px ou mais do nome", quadros.every((x) => x.bolinhas[0][0] + 2.1 + 6 <= x.letras), Math.min(...quadros.map((x) => x.letras - x.bolinhas[0][0] - 2.1)).toFixed(1));
    const pulo = Math.max(...passos.map(({ de, x, n }) => Math.hypot(...[0, 1].map((e) => x.bolinhas[0][e] - x.r[e] - de.bolinhas[0][e] + de.r[e])) / n));
    conferir("a bolinha não pula", pulo < (voo ? 32 : 6), pulo.toFixed(1));
  }
  /** Parado, nada ficou pela metade. */
  async function parado(quando) {
    await page.waitForTimeout(150);
    const sobra = await page.evaluate(() => {
      const [caixa, dentro] = [document.querySelector(".al-caixa"), document.querySelector(".al-dentro")];
      const [c, d] = [caixa, dentro].map((x) => x.getBoundingClientRect());
      return [
        ...document.getAnimations().filter((a) => a.playState !== "finished").map((a) => `anda: ${a.id || a.constructor.name} em ${a.effect.target.className?.baseVal ?? a.effect.target.className}${a.effect.pseudoElement ?? ""}, ${a.playState} ${a.currentTime}`),
        ...[...document.querySelectorAll(".al-saindo, [data-dobrando], [data-pe-parado]")].map((x) => `ficou: ${x.className}`),
        ...(Math.abs(c.width - d.width - 2) < 1.01 && Math.abs(c.height - d.height - 2) < 0.5 ? [] : [`caixa ${c.width}x${c.height}, conteúdo ${d.width}x${d.height}`]),
      ];
    });
    conferir(`${quando}: nada ficou pela metade`, sobra.length === 0, sobra.join("; "));
  }

  async function passagem(qual, acao, { evento = "click", nomeJa, voo = false } = {}) {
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
    const minimo = Math.min(antes.tinta, q.at(-1).tinta) * 0.4;
    conferir("nenhum quadro vazio", q.every((x) => x.tinta >= minimo), `${Math.min(...q.map((x) => x.tinta)).toFixed(1)}, com o mínimo de ${minimo.toFixed(1)}`);
    // Três quadros, ou o tempo deles quando o Chrome entrega vários juntos. "Colar" ainda pergunta ao Windows o que foi copiado.
    conferir("começa a andar nos primeiros quadros", andou >= 0 && (andou <= (qual === "Colar" ? 4 : 2) || q[andou].t <= 50), `quadro ${andou + 1}`);
    // Sem movimento, "Salvar" passa por "Salvando…" até a resposta.
    if (reduzido) conferir("de uma vez", new Set(q.slice(andou).map(tamanho)).size === (qual === "Salvar" ? 2 : 1));
    else conferir("anda aos poucos, e para em 0,3 s", new Set(q.map(tamanho)).size > 5 && q[parou].t - q[andou].t < 320, `${q[parou]?.t}`);
    const cobre = (x) => {
      const c = x.recorte;
      return c && [360 + c.x - 1 <= x.r[0], 640 + c.y - 1 <= x.r[1], 360 + c.x + c.largura + 1 >= x.r[2], 640 + c.y + c.altura + 1 >= x.r[3]].every(Boolean);
    };
    conferir("o recorte cobre o cartão em todos os quadros", q.every(cobre), JSON.stringify(q.find((x) => !cobre(x))));
    const fim = q.at(-1);
    conferir("no fim, o recorte é só o cartão", Math.abs(fim.recorte.largura - (fim.r[2] - fim.r[0])) < 1 && Math.abs(fim.recorte.altura - (fim.r[3] - fim.r[1])) < 1);
    if (nomeJa) conferir("o nome da obra aparece no primeiro quadro", q[0].nome === nomeJa, q[0].nome);
    aBolinhaEONome(quadros, { voo });
    if (!voo) await parado(qual);
    if (!reduzido) {
      const largura = (x) => x.r[2] - x.r[0];
      const meio = q.filter((x) => Math.abs(largura(x) - largura(antes)) > 4 && Math.abs(largura(x) - largura(fim)) > 4);
      if (antes.canto !== fim.canto) conferir("o canto arredondado muda junto com o tamanho", meio.every((x) => x.canto > 12 && x.canto < 19), meio.map((x) => x.canto.toFixed(1)).join(" "));
    }
    return quadros;
  }

  await foto("1-vazio");
  await passagem("Colar", () => botao(page, "Colar").click());
  await foto("2-citacao");
  const opcao = (nome) => page.locator(".al-dentro").getByRole("radio", { name: nome });
  /** O pé fica onde está, e o trecho quebra as linhas no mesmo lugar. */
  const semMexerOMouse = (quadros) => {
    const pulo = Math.max(...quadros.map((x) => Math.max(...x.pe.map((v, i) => Math.abs(v - quadros[0].pe[i])))));
    if (baixo) conferir("a escolha e “Salvar” não se mexem", pulo < 0.1, pulo.toFixed(2));
    conferir("o trecho não muda de linhas", new Set(quadros.map((x) => x.linhas)).size === 1, [...new Set(quadros.map((x) => x.linhas))].join(" | "));
  };
  semMexerOMouse(await passagem("Citação para Texto", () => opcao("Texto").click()));
  {
    // Logo depois da troca, "Salvar" não aceita o mouse; passado um instante, aceita.
    await page.waitForTimeout(400);
    await opcao("Citação").click();
    const aceita = () => page.evaluate(() => [...document.querySelectorAll(".al-dentro .al-pe .ap-botao")].map((b) => { const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("button") === b; }));
    conferir("logo depois da troca, “Salvar” e “Descartar” não aceitam o mouse", (await aceita()).every((x) => !x));
    await page.waitForTimeout(350);
    conferir("e 0,3 s depois, aceitam", (await aceita()).every(Boolean));
    await opcao("Texto").click();
    await page.waitForTimeout(700);
  }
  await foto("3-texto");
  semMexerOMouse(await passagem("Texto para Citação", () => opcao("Citação").click()));
  await passagem("Trocar de obra", () => botao(page, /Trocar de obra/).click());
  await foto("4-trocar-de-obra");
  await passagem("escolher a obra", () => page.locator(".al-dentro").getByRole("menuitemradio", { name: /Batista/ }).or(page.locator(".al-dentro").getByText("Batista (2025)")).first().click(), { nomeJa: "Batista(2025)" });
  {
    // Abrir e fechar depressa: sai de onde está, sem pular.
    await page.evaluate(() => prova.gravar("click"));
    for (const qual of ["Texto", "Citação", "Texto", "Citação"]) {
      await jaClicar(opcao(qual));
      await page.waitForTimeout(80);
    }
    await page.waitForFunction(() => prova.pronto);
    const quadros = await page.evaluate(() => prova.quadros);
    semMexerOMouse(quadros);
    aBolinhaEONome(quadros);
    await parado("ida e volta depressa");
    const alturas = quadros.map((q) => [q.t, q.r[3] - q.r[1]]);
    const pulo = Math.max(...alturas.slice(1).map(([t, a], i) => Math.abs(a - alturas[i][1]) / Math.max(1, (t - alturas[i][0]) / 16.7)));
    if (!reduzido) conferir("ida e volta depressa, sem pular", pulo < 40, `${pulo.toFixed(0)} px num quadro`);
  }
  await passagem("Salvar", () => botao(page, "Salvar").click(), { voo: true });
  if (!reduzido) {
    await page.waitForTimeout(900);
    await foto("5-salvo");
  }
  conferir("diz “Salvo, p. 31”", (await page.locator(".al-dentro .al-nome__rotulo").textContent()) === "Salvo, p. 31");
  conferir("uma anotação foi salva", (await page.evaluate(() => prova.salvas.length)) === 1);
  // Uma gravação mais lenta do que o voo: pousa, e diz "Salvando…" até a resposta.
  await page.mouse.move(5, 5);
  await page.waitForTimeout(100);
  const [x, y] = await page.evaluate(() => { const r = document.querySelector(".al-pastilha__abrir").getBoundingClientRect(); return [r.left + 20, r.top + 18]; });
  await passagem("crescer com o mouse", async () => { await page.mouse.move(x, y); await page.mouse.move(x + 8, y); await page.waitForTimeout(110); await page.evaluate(() => window.dispatchEvent(new Event("abriu"))); }, { evento: "abriu" });
  await foto("7-aberto-e-vazio");
  if (!reduzido) {
    // Abrir e fechar depressa, colar e recolher no meio: nada pula, e nada fica pela metade.
    await page.evaluate(() => prova.gravar("click"));
    for (const qual of [/^Recolher$/, /^Anotar:/, /^Recolher$/, /^Anotar:/, "Colar", /Trocar de obra/, /Trocar de obra/, /^Recolher$/, /^Anotar:/, "Descartar"]) {
      await jaClicar(botao(page, qual));
      await page.waitForTimeout(70);
    }
    await page.waitForFunction(() => prova.pronto);
    aBolinhaEONome(await page.evaluate(() => prova.quadros));
    await page.waitForTimeout(400);
    await parado("abrir, fechar, colar e trocar depressa");
    await foto("8-descartada");
    // Abrir durante o voo de salvar.
    await botao(page, "Desfazer").click();
    await page.waitForTimeout(400);
    for (const quando of [120, 450, 1000]) {
      await botao(page, "Salvar").click();
      await page.evaluate(() => prova.gravar());
      await page.waitForTimeout(quando);
      await jaClicar(botao(page, /Anotar de novo$/));
      await page.waitForFunction(() => prova.pronto);
      aBolinhaEONome(await page.evaluate(() => prova.quadros), { voo: true });
      await page.waitForTimeout(700);
      await parado(`abrir a ${quando} ms do voo`);
      await botao(page, "Colar").click();
      await page.waitForTimeout(400);
    }
    await botao(page, "Descartar").click();
    await botao(page, /Anotar de novo$/).click();
    await page.waitForTimeout(600);
  }
  await botao(page, "Colar").click();
  await page.waitForTimeout(400);
  await page.evaluate(() => (prova.atraso = 2000));
  await botao(page, "Salvar").click();
  const letras = async () => page.evaluate(() => { const n = document.querySelector(".al-dentro .al-nome__rotulo:not(.al-saindo)"); return Number(getComputedStyle(n).opacity) > 0.5 && getComputedStyle(n).visibility !== "hidden" ? n.textContent : ""; });
  await page.waitForTimeout(700);
  if (!reduzido) conferir("durante o voo, nenhuma palavra", (await letras()) === "", await letras());
  await page.waitForTimeout(850);
  conferir("pousou, e ainda grava: “Salvando…”, sem “Desfazer”", (await letras()) === "Salvando…" && !(await page.locator(".al-dentro").getByRole("button", { name: "Desfazer" }).count()), await letras());
  await foto("6-salvando");
  await page.waitForTimeout(900);
  conferir("a resposta chegou: “Salvo, p. 31”, com “Desfazer”", (await letras()) === "Salvo, p. 31" && (await page.locator(".al-dentro").getByRole("button", { name: "Desfazer" }).count()) === 1, await letras());
  conferir("sem erros no console", erros.length === 0, erros[0]);
  await contexto.close();
  console.log(relato.join("\n"));
}

// Dois arranjos por vez: mais do que isso disputa o processador e estraga a medida do tempo.
// SO=0,1 mede só esses: os quatro cantos no claro (0 a 3), no escuro (4 a 7) e com o movimento reduzido (8).
const cantos = [true, false].flatMap((baixo) => [true, false].map((direita) => ({ direita, baixo })));
const todos = [...cantos, ...cantos.map((c) => ({ ...c, tema: "escuro" })), { ...cantos[0], reduzido: true }];
const arranjos = process.env.SO ? process.env.SO.split(",").map((i) => todos[i]) : todos;
for (let i = 0; i < arranjos.length; i += 2) await Promise.all(arranjos.slice(i, i + 2).map(rodar));
await navegador.close();
console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
process.exit(falhas ? 1 : 0);
