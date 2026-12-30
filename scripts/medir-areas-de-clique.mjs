// Mede a área de clique de tudo o que se aperta no Apud (M-76, R6n-2): o mínimo é 24 × 24 px, mesmo que o desenho seja menor.
//
//   npm run dev                                   (num terminal)
//   npm run trabalho-de-teste                     (uma vez, para ter o trabalho de teste)
//   node scripts/medir-areas-de-clique.mjs        (em outro)
//
// Abre o Apud no Chrome (o Playwright), passa pelas telas principais e pelas janelas e menus abertos, a 1400 e a 1000 px,
// e lista o que tem menos de 24 px de largura ou de altura. A área é a que responde ao mouse de verdade: o programa
// aponta o mouse (`elementFromPoint`) em volta do centro do elemento e conta até onde o clique ainda é dele (assim o
// que cresce com um `::after` ou com a folga de um rótulo conta). Sai com código 1 se achar um botão pequeno ("PEQUENO");
// o que tem o tamanho certo mas está em parte coberto por outro elemento sai como "coberto", só para olhar. O que fica fora de propósito (o texto corrido do editor, por exemplo) está em `FORA_DA_CONTA`, com o motivo.
//
// A etapa 7 (a revisão) usa este mesmo roteiro: `medirAreasDeClique(page)` mede a página que estiver aberta.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

export const MINIMO = 24;

/** O que não entra na conta, e por quê. */
export const FORA_DA_CONTA = [
  { seletor: ".ProseMirror:not(.an-texto) *", motivo: "o texto do trabalho: citação, nota e termo são palavras no meio da frase (WCAG 2.5.8 isenta o que está em linha no texto)" },
  { seletor: "[aria-hidden='true'], [hidden]", motivo: "o que o leitor de tela e o teclado não veem" },
  { seletor: ".ap-so-leitor", motivo: "o texto só para o leitor de tela" },
];

/** Roda dentro da página: devolve os elementos que aceitam clique com menos de `minimo` px de largura ou de altura. */
export function medirNaPagina(minimo, fora) {
  const SELETOR = "button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=option], [data-clicavel]";
  const visivel = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const e = getComputedStyle(el);
    return e.visibility !== "hidden" && e.display !== "none" && e.opacity !== "0";
  };
  const doTeste = (el) => {
    if (el.closest("[data-area-de-clique-ok]")) return false;
    return !fora.some((s) => el.matches(s) || el.closest(s));
  };
  // Até onde, a partir do centro, o mouse ainda acerta o elemento (ou o que está dentro dele, ou o rótulo que o aciona).
  const acerta = (el, x, y) => {
    const topo = document.elementFromPoint(x, y);
    if (!topo) return false;
    if (el.contains(topo)) return true;
    const rotulo = topo.closest("label");
    return !!rotulo && (rotulo.control === el || rotulo.contains(el));
  };
  // Anda do centro para cada lado, de pixel em pixel (apontando no meio de cada pixel), até o mouse deixar de acertar.
  const corrida = (el, cx, cy, horizontal) => {
    const passos = (sinal) => {
      let n = 0;
      for (let d = 1; d <= 40; d++) {
        const x = horizontal ? cx + sinal * (d - 0.5) : cx;
        const y = horizontal ? cy : cy + sinal * (d - 0.5);
        if (!acerta(el, x, y)) break;
        n = d;
      }
      return n;
    };
    return passos(-1) + passos(1);
  };
  const achados = [];
  // O que está rolado para baixo da barra de estado (ou do cabeçalho) fica cortado por ela: não é botão pequeno.
  const barras = [document.querySelector("footer.md-estado"), document.querySelector("header")].filter(Boolean).map((b) => b.getBoundingClientRect());
  for (const el of document.querySelectorAll(SELETOR)) {
    if (!visivel(el) || !doTeste(el)) continue;
    const r = el.getBoundingClientRect();
    if (barras.some((b) => b.width > 0 && r.bottom > b.top && r.top < b.bottom && !(r.top >= b.top && r.bottom <= b.bottom))) continue;
    // Fora da janela (rolado) ou coberto por outra coisa: não dá para apontar.
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) continue;
    if (!acerta(el, cx, cy)) continue;
    const largura = corrida(el, cx, cy, true);
    const altura = corrida(el, cx, cy, false);
    if (largura >= minimo && altura >= minimo) continue;
    // O desenho já tem o mínimo, mas outro elemento cobre parte dele (uma zona de "+" que flutua em cima, o canto de um menu):
    // não é botão pequeno; entra como "coberto" só para a etapa 7 olhar.
    const coberto = r.width >= minimo && r.height >= minimo;
    const nome = el.getAttribute("aria-label") || el.getAttribute("data-dica") || (el.textContent || "").trim().slice(0, 30) || el.className.toString().slice(0, 40);
    achados.push({ elemento: `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`, nome, desenho: `${Math.round(r.width)}×${Math.round(r.height)}`, clique: `${largura}×${altura}`, coberto });
  }
  return achados;
}

const medir = medirNaPagina.toString();

/** Mede a página aberta e devolve o que tem a área de clique menor que o mínimo. */
export async function medirAreasDeClique(page) {
  return page.evaluate(`(${medir})(${MINIMO}, ${JSON.stringify(FORA_DA_CONTA.map((f) => f.seletor))})`);
}
const medirAqui = medirAreasDeClique;

// ---------------------------------------------------------------------------
// A linha de comando: as telas principais, com as janelas e os menus abertos.

const URL_DO_APUD = process.env.APUD_URL ?? "http://localhost:1420/";
const ARQUIVO = join(import.meta.dirname, "..", "testes", "trabalho-de-teste", "saida", "Trabalho de teste do Apud.apud");

const clicar = (page, nome, opcoes = {}) => page.getByRole("button", { name: nome, ...opcoes }).first().click();
const menu = (page, nome) => page.getByRole("menuitem", { name: nome, exact: true }).first().click();
const entrar = async (page) => {
  await clicar(page, /^Trabalho de teste do Apud, editado/);
  await page.waitForTimeout(3500);
};
// O ponto (x, y) de um elemento da tela, rolado para o meio; é onde o mouse fica na hora de medir.
const pontoDe = async (page, seletor, n = 0, dentro = 10) => {
  const el = page.locator(seletor).nth(n);
  await el.scrollIntoViewIfNeeded();
  await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  const r = await el.boundingBox();
  return { x: r.x + Math.min(dentro, r.width / 2), y: r.y + r.height / 2 };
};
const abrirAAbertura = async (page, seletor, comObras = false) => {
  await entrar(page);
  if (comObras) { await page.keyboard.press("Alt+r"); await page.waitForTimeout(600); }
  await clicar(page, /^Abertura/);
  await page.waitForTimeout(500);
  const p = await pontoDe(page, seletor, seletor === ".ab-peca" ? 2 : 1, 200);
  return p;
};
// As anotações (R15c): o exemplo inteiro, com a Biblioteca e os trabalhos dele, no lugar do trabalho de teste.
const comAsAnotacoes = async (page, comAnotacoes = true) => {
  await page.evaluate(async (com) => {
    const m = await import("/src/anotacoes/tela/exemplo-de-prova.ts");
    for (const [chave, valor] of Object.entries(m.guardadoDoExemplo(m.exemploDeProva(), com))) localStorage.setItem(chave, valor);
  }, comAnotacoes);
  await page.reload();
  await page.waitForTimeout(800);
};
const nasAnotacoes = (comAnotacoes, ir = async () => {}) => async (page) => {
  await comAsAnotacoes(page, comAnotacoes);
  await page.getByRole("button", { name: "Anotações", exact: true }).first().click();
  await page.waitForTimeout(500);
  return ir(page);
};
const naPaginaDe = (nome, ir) => nasAnotacoes(true, async (page) => { await clicar(page, nome); await page.waitForTimeout(400); return ir?.(page); });
/** "De outra obra…", na alça da citação em que o mouse está (R15d). */
async function deOutraObra(page) {
  const p = await pontoDe(page, ".an-citacao__trecho", 1);
  await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(300);
  await clicar(page, "Opções do bloco");
  await page.getByRole("menuitem", { name: /^De outra obra/ }).click();
}
// A coluna Anotações do editor de trabalhos (R15d), com o mouse numa citação.
const naColuna = (e = () => {}) => async (page) => {
  await comAsAnotacoes(page);
  await page.getByText("Praças de passagem", { exact: true }).first().click();
  await page.waitForTimeout(1200);
  await page.keyboard.press("Alt+a");
  await page.waitForTimeout(800);
  await e(page);
  return page.locator(".an-coluna .an-citacao__trecho").count().then((n) => (n ? pontoDe(page, ".an-coluna .an-citacao__trecho", 0) : undefined));
};

// Uma equação nova (R27a-2), numa linha depois do segundo parágrafo, com o que se escreve nela.
const naEquacao = (escrito, e = async () => {}) => async (page) => {
  await entrar(page);
  await page.evaluate(() => {
    const dom = document.querySelector(".ProseMirror.texto");
    const alvo = dom.querySelectorAll(":scope > p")[1];
    dom.editor.commands.focus(dom.editor.view.posAtDOM(alvo, alvo.childNodes.length));
  });
  await page.waitForTimeout(200);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Alt+=");
  await page.locator("math-field").waitFor();
  await page.keyboard.type(escrito);
  await page.waitForTimeout(300);
  await e(page);
};

export const TELAS = {
  "Trabalhos": async () => {},
  "Trabalhos › Novo trabalho": async (page) => clicar(page, "Novo trabalho"),
  "Trabalhos › Importar": async (page) => clicar(page, /Importar…/),
  "Trabalhos › Preferências": async (page) => clicar(page, "Preferências"),
  "Trabalhos › ⋯ do trabalho": async (page) => clicar(page, /^Mais opções de/),
  "Trabalhos › Selecionar": async (page) => clicar(page, "Selecionar"),
  "Trabalhos › Sobre o Apud": async (page) => clicar(page, "Sobre o Apud"),
  "Modelos": async (page) => clicar(page, "Modelos"),
  "Biblioteca": async (page) => clicar(page, "Biblioteca"),
  "Escrita": entrar,
  "Escrita › Abertura": async (page) => { await entrar(page); await clicar(page, /^Abertura/); },
  "Escrita › menu Arquivo": async (page) => { await entrar(page); await menu(page, "Arquivo"); },
  "Escrita › menu Inserir": async (page) => { await entrar(page); await menu(page, "Inserir"); },
  "Escrita › Obras": async (page) => { await entrar(page); await page.keyboard.press("Alt+r"); },
  // As alças, os ⚙ e o "+" só aparecem com o mouse em cima: a cena devolve o ponto onde o mouse fica na hora de medir (R8c, linhas 23 e 24).
  "Escrita › Abertura, mouse numa peça": (page) => abrirAAbertura(page, ".ab-peca"),
  "Escrita › Abertura, mouse numa peça (Obras aberta)": (page) => abrirAAbertura(page, ".ab-peca", true),
  // Com o mouse em cima do "+" entre duas linhas o círculo de 24 px aparece em cima das duas vizinhas, de propósito: não entra aqui.
  "Escrita › texto, mouse num parágrafo": async (page) => { await entrar(page); return pontoDe(page, ".ProseMirror p", 3, 12); },
  "Escrita › texto, mouse num parágrafo (Obras aberta)": async (page) => { await entrar(page); await page.keyboard.press("Alt+r"); await page.waitForTimeout(600); return pontoDe(page, ".ProseMirror p", 3, 12); },
  "Escrita › Prévia": async (page) => { await entrar(page); await page.keyboard.press("Alt+p"); await page.waitForTimeout(3500); },
  "Escrita › Exportar": async (page) => { await entrar(page); await page.keyboard.press("Alt+x"); },
  "Escrita › Configurações": async (page) => { await entrar(page); await page.keyboard.press("Control+,"); },
  "Escrita › contagem": async (page) => { await entrar(page); await clicar(page, /palavras/); },
  "Escrita › selo do modelo": async (page) => { await entrar(page); await clicar(page, /^Modelo do trabalho/); },
  "Escrita › ⚙ do bloco": async (page) => { await entrar(page); await page.locator(".ProseMirror p").nth(3).click(); await page.keyboard.press("Alt+f"); },
  "Escrita › nota": async (page) => { await entrar(page); await page.locator("sup[aria-label^='Nota de rodapé']").first().click(); },
  "Escrita › citação": async (page) => { await entrar(page); await page.locator("[aria-label^='Citação (Silva, 2019']").first().click(); },
  "Escrita › coluna Anotações": naColuna(),
  "Escrita › coluna Anotações, + Anotar": naColuna((page) => clicar(page, "Anotar neste trabalho")),
  "Escrita › coluna Anotações, as páginas": naColuna((page) => clicar(page, /^Página: /)),
  "Escrita › trechos do “@”": async (page) => { await naColuna()(page); await page.keyboard.press("Escape"); await page.locator(".ProseMirror p").last().click(); await page.keyboard.type(" @ieu"); },
  "Escrita › equação": naEquacao("a=b"),
  "Escrita › equação na frase": async (page) => { await entrar(page); await page.locator(".texto > p").nth(2).click(); await page.keyboard.press("Alt+="); await page.locator("math-field").waitFor(); await page.keyboard.type("a=b"); },
  "Escrita › equação, a busca": naEquacao("a", (page) => clicar(page, /^Símbolos/)),
  "Escrita › equação, a matriz e os tamanhos": naEquacao("a", (page) => clicar(page, /^Matriz/)),
  "Escrita › equação, uma matriz": naEquacao("A=", async (page) => { await clicar(page, /^Matriz/); await page.locator('[data-casa="3x3"]').click(); }),
  "Escrita › equação, o número": naEquacao("a", (page) => clicar(page, /^Número da equação/)),
  "Escrita › equação, sem número e com o código": naEquacao("a", async (page) => { await clicar(page, /^Número da equação/); await page.getByRole("menuitemradio", { name: "Sem número" }).click(); await page.locator(".eq-ferramentas [data-menu=mais]").click(); await page.getByRole("menuitem", { name: /^Ver o código/ }).click(); }),
  "Editor de modelo": async (page) => { await clicar(page, "Modelos"); await page.waitForTimeout(800); await page.getByText("ABNT", { exact: true }).first().click(); },
  "Anotações › primeira vez": nasAnotacoes(false),
  "Anotações › Nova página": nasAnotacoes(false, (page) => clicar(page, "Nova página")),
  "Anotações › página de uma obra": naPaginaDe(/^IEU/, (page) => pontoDe(page, ".an-citacao__trecho", 1)),
  "Anotações › menu da alça": naPaginaDe(/^IEU/, async (page) => { const p = await pontoDe(page, ".an-citacao__trecho", 1); await page.mouse.move(p.x, p.y); await page.waitForTimeout(300); await clicar(page, "Opções do bloco"); return p; }),
  "Anotações › barra de seleção": naPaginaDe(/^IEU/, (page) => page.locator(".an-linha__texto").first().click({ clickCount: 2 })),
  "Anotações › filtro": naPaginaDe(/^IEU/, async (page) => { await clicar(page, "Filtrar"); await page.getByRole("menuitemradio", { name: /^Estudo de caso/ }).click(); }),
  "Anotações › página de um trabalho": naPaginaDe(/^Praças de passagem/),
  "Anotações › ⋯ da lista": naPaginaDe(/^IEU/, (page) => clicar(page, "Mais opções das anotações")),
  "Anotações › ⋯ da página": naPaginaDe(/^IEU/, (page) => clicar(page, "Mais opções da página")),
  "Anotações › importar": naPaginaDe(/^IEU/, async (page) => {
    const [escolha] = await Promise.all([page.waitForEvent("filechooser"), (async () => { await clicar(page, "Mais opções das anotações"); await page.getByRole("menuitem", { name: "Importar…" }).click(); })()]);
    await escolha.setFiles(["Escutar a cidade", "Ideias soltas"].map((t) => ({ name: `${t}.md`, mimeType: "text/markdown", buffer: Buffer.from(`# ${t}\n\n> Um trecho. (p. 3)\n`) })));
    await page.waitForTimeout(2000);
  }),
  "Anotações › de outra obra": naPaginaDe(/^IEU/, deOutraObra),
  "Anotações › editar a página da citação": naPaginaDe(/^Praças de passagem/, (page) => page.locator(".an-marca__citacao").first().click()),
};

async function principal() {
  const require = createRequire(import.meta.url);
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch {
    console.error("Falta o Playwright (npm i -D playwright, ou use o que já está no computador) e o Chrome dele.");
    process.exit(2);
  }
  const apud = readFileSync(ARQUIVO, "utf8");
  const browser = await chromium.launch();
  let total = 0;
  for (const [largura, altura] of [[1400, 900], [1000, 760]]) {
    for (const tema of ["claro", "escuro"]) {
      for (const [nome, ir] of Object.entries(TELAS)) {
        if (process.env.APUD_SO_TELAS && !nome.includes(process.env.APUD_SO_TELAS)) continue;
        const ctx = await browser.newContext({ viewport: { width: largura, height: altura }, colorScheme: tema === "escuro" ? "dark" : "light" });
        await ctx.addInitScript(({ apud, tema }) => {
          if (localStorage.getItem("apud:semeado")) return;
          localStorage.setItem("apud:previa:Trabalho de teste do Apud.apud", JSON.stringify({ conteudo: apud, modificado: Date.now() }));
          localStorage.setItem("apud:tema", tema);
          localStorage.setItem("apud:semeado", "1");
        }, { apud, tema });
        const page = await ctx.newPage();
        await page.goto(URL_DO_APUD);
        await page.waitForTimeout(1200);
        try {
          const ponto = await ir(page);
          await page.waitForTimeout(600);
          await page.mouse.move(ponto?.x ?? 1, ponto?.y ?? 1);
          await page.waitForTimeout(300);
          const achados = await medirAqui(page);
          for (const a of achados) console.log(`${a.coberto ? "coberto" : "PEQUENO"} · ${largura} px, ${tema} · ${nome}: ${a.elemento} “${a.nome}” (desenho ${a.desenho}, clique ${a.clique})`);
          total += achados.filter((a) => !a.coberto).length;
        } catch (e) {
          console.log(`${largura} px, ${tema} · ${nome}: não abriu (${String(e.message).split("\n")[0]})`);
          total += 1;
        }
        await ctx.close();
      }
    }
  }
  await browser.close();
  console.log(total ? `\n${total} com área de clique menor que ${MINIMO} × ${MINIMO} px.` : `\nTudo com ${MINIMO} × ${MINIMO} px ou mais.`);
  process.exit(total ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) await principal();
