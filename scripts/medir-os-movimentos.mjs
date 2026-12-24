// Mede, quadro a quadro, os movimentos do programa (R18b), num Chrome de verdade.
//
//   npm run trabalho-de-teste                       (uma vez, para ter o trabalho de teste)
//   npm run build && npx vite preview --port 1421   (num terminal: o programa montado; no `npm run dev` tudo pesa mais)
//   node scripts/medir-os-movimentos.mjs [cena]     (em outro; sem a cena, todas)
//
// O que se confere:
// - "exportar": o alto da janela não se mexe, em nenhum formato nem com a lista do que sai simplificado aberta;
// - "colunas": a Prévia, as Referências e a Estrutura param no lugar delas, sem passar dele nem voltar, em nove larguras de janela;
// - "tabela": o negrito fica no mesmo lugar dentro e fora da tabela, a 1400, 1200 e 1000 px;
// - "lista": a lista da "/" não troca de lado ao digitar "tab" perto do pé da tela, e o pé dela fica junto da linha;
// - "biblioteca": entre a tabela e a ficha da obra não há vazio em nenhum quadro;
// - "estrutura": ela nunca fica sem os itens enquanto ainda tem largura;
// - "abertura": rolado no meio dela, recolher e abrir não faz o que está à vista pular;
// - "peso": num trabalho de umas 50 páginas, abrir e fechar a Prévia e as Referências, em menos de 20 ms por quadro;
// - "depressa": tudo aberto e fechado cinco vezes seguidas termina certo, sem nenhuma cópia na tela, com e sem "Reduzir o movimento".
// Sai com código 1 se algo não estiver certo.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const ENDERECO = process.env.APUD_URL ?? "http://localhost:1421/";
const NOME = "Trabalho de teste do Apud";
const ARQUIVO = join(import.meta.dirname, "..", "testes", "trabalho-de-teste", "saida", `${NOME}.apud`);
/** O limite do quadro, em ms (o prompt da R18b). O Chrome desenha a cada 16,7. */
const LIMITE = 20;

/** O trabalho de teste com o corpo repetido, até umas 50 páginas. */
function comprido(conteudo, vezes = 3) {
  const t = JSON.parse(conteudo);
  const { blocos } = t.documento;
  const de = blocos.findIndex((b) => b.tipo === "titulo" && !b.repetido);
  const ate = blocos.findIndex((b) => b.tipo === "referencias");
  const corpo = blocos.slice(de, ate);
  const copias = Array.from({ length: vezes }, (_, n) => corpo.map((b) => (b.id ? { ...b, id: `${b.id}-${n}` } : b))).flat();
  blocos.splice(ate, 0, ...copias);
  return JSON.stringify(t);
}

/** Roda na página: grava, a cada quadro, o que `ler` devolve e quanto o quadro levou. */
function gravador() {
  window.gravar = (ler, ms) =>
    new Promise((fim) => {
      const quadros = [];
      const comeco = performance.now();
      let antes = comeco;
      // Lê depois de o quadro ficar pronto: no meio dele, o que o programa ainda vai arrumar aparece fora do lugar.
      const canal = new MessageChannel();
      let quadro;
      canal.port1.onmessage = () => {
        quadros.push({ ...quadro, ...ler() });
        if (quadro.t < ms) requestAnimationFrame(passo);
        else fim(quadros);
      };
      const passo = (agora) => {
        quadro = { t: agora - comeco, dt: agora - antes };
        antes = agora;
        canal.port2.postMessage(null);
      };
      requestAnimationFrame((agora) => ((antes = agora), requestAnimationFrame(passo)));
    });
  window.caixa = (seletor) => {
    const r = document.querySelector(seletor)?.getBoundingClientRect();
    return r ? { x: r.left, y: r.top, r: r.right, b: r.bottom, l: r.width, a: r.height } : null;
  };
}

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// Com as barras de rolagem à vista, como no Windows: escondidas, uma que aparece no meio do movimento passaria sem ninguém ver.
const navegador = await chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
const curto = readFileSync(ARQUIVO, "utf8");

async function abrirOApud({ largura = 1400, altura = 900, tema = "claro", movimento = "normal", conteudo = curto } = {}) {
  const contexto = await navegador.newContext({ viewport: { width: largura, height: altura } });
  await contexto.addInitScript(gravador);
  await contexto.addInitScript(
    ({ conteudo, tema, movimento, nome }) => {
      if (localStorage.getItem("apud:semeado")) return;
      localStorage.setItem(`apud:previa:${nome}.apud`, JSON.stringify({ conteudo, modificado: Date.now() }));
      localStorage.setItem("apud:tema", tema);
      localStorage.setItem("apud:movimento", movimento);
      localStorage.setItem("apud:semeado", "1");
    },
    { conteudo, tema, movimento, nome: NOME },
  );
  const pagina = await contexto.newPage();
  await pagina.goto(ENDERECO);
  await pagina.locator(".tt-item").first().waitFor();
  return pagina;
}
async function abrirOTrabalho(opcoes) {
  const pagina = await abrirOApud(opcoes);
  await pagina.locator(".tt-item").first().click();
  await pagina.locator(".ProseMirror p").first().waitFor();
  await pagina.waitForTimeout(1200);
  return pagina;
}
/** Põe o cursor no primeiro lugar do texto em que `seletor` aparece, com ele a `daTela` da altura da folha. */
const cursorEm = (pagina, seletor, daTela = 0.5) =>
  pagina.evaluate(
    ([seletor, daTela]) => {
      const dom = document.querySelector(".folha > .tiptap, .folha .texto.ProseMirror, .folha .ProseMirror.texto, .folha .ProseMirror");
      const alvo = dom.querySelector(seletor);
      const folha = document.querySelector("main.folha");
      folha.scrollTop += alvo.getBoundingClientRect().top - folha.getBoundingClientRect().top - folha.clientHeight * daTela;
      const { editor } = dom;
      editor.commands.focus(null, { scrollIntoView: false });
      editor.commands.setTextSelection(editor.view.posAtDOM(alvo, 0));
    },
    [seletor, daTela],
  );

let erros = 0;
const dizer = (certo, texto) => {
  if (!certo) erros++;
  console.log(`${certo ? "✓" : "✗"} ${texto}`);
};
const mil = (n) => Math.round(n * 10) / 10;
const varia = (lista) => mil(Math.max(...lista) - Math.min(...lista));

/** O peso de cada quadro num trabalho comprido. Um travamento do programa se repete em todas as vezes; um tropeço do computador, não: vale a vez do meio. */
const VEZES = 5;
async function pesar(teclas) {
  const p = await abrirOTrabalho({ conteudo: comprido(curto) });
  await cursorEm(p, ":scope > h1:nth-of-type(6), h1:nth-of-type(4)");
  // A primeira vez carrega o motor do PDF: fica de fora da conta.
  await p.keyboard.press("Alt+p");
  await p.locator(".previa-paginas").waitFor({ timeout: 60_000 });
  console.log(`  o trabalho: ${await p.locator(".previa .md-gaveta__apoio").innerText()}`);
  await p.keyboard.press("Alt+p");
  await p.waitForTimeout(1500);
  // O tropeço do próprio computador, com a tela parada: o que ele faz sozinho não é do movimento.
  const parada = await p.evaluate(() => window.gravar(() => ({ x: 0 }), 2000));
  console.log(`  com a tela parada, ${parada.filter((q) => q.dt >= LIMITE).length} de ${parada.length} quadros acima de ${LIMITE}`);
  for (const [nome, tecla] of teclas) {
    const piores = [];
    let passos = 0;
    let acima = 0;
    let todos = 0;
    for (let vez = 0; vez < VEZES; vez++) {
      const gravando = p.evaluate(() => window.gravar(() => ({ x: document.querySelector(".folha .ProseMirror").getBoundingClientRect().left }), 330));
      await p.keyboard.press(tecla);
      const quadros = await gravando;
      // O primeiro quadro do movimento é o da troca: a tela muda ali.
      const troca = quadros.findIndex((q) => q.dt > LIMITE || Math.abs(q.x - quadros[0].x) > 0.3);
      const doMovimento = quadros.slice(Math.max(troca, 0) + 1).filter((q) => q.t < 330);
      piores.push(Math.max(...doMovimento.map((q) => q.dt)));
      acima += doMovimento.filter((q) => q.dt >= LIMITE).length;
      todos += doMovimento.length;
      passos = Math.max(passos, new Set(quadros.map((q) => Math.round(q.x))).size);
      if (vez === 0) console.log(`  ${nome}: ${quadros.map((q) => Math.round(q.dt)).join(" ")}`);
      await p.waitForTimeout(700);
      if (vez < VEZES - 1) {
        await p.keyboard.press(tecla);
        await p.waitForTimeout(900);
      }
    }
    piores.sort((a, b) => a - b);
    const meio = piores[VEZES >> 1];
    dizer(meio < LIMITE, `peso, ${nome}: o pior quadro de cada vez, ${piores.map(mil).join(" · ")} ms (${acima} de ${todos} acima de ${LIMITE}); o texto em ${passos} passos`);
  }
  await p.context().close();
}

const CENAS = {
  async exportar() {
    // 752 px: a tela de um notebook a 150%. A lista do que sai simplificado abre no meio, e fica aberta na segunda volta.
    for (const altura of [900, 752, 700]) {
      const p = await abrirOTrabalho({ altura });
      await p.keyboard.press("Alt+x");
      await p.waitForTimeout(900);
      const altos = [];
      const pes = [];
      for (const clique of ["Word (.docx)", "Markdown (.md)", "Sai simplificado", "PDF/A", "Markdown (.md)", "Para o Pandoc", "Word (.docx)", "PDF"]) {
        const gravando = p.evaluate(() => window.gravar(() => ({ j: window.caixa(".ap-janela") }), 420));
        await p.locator(".ap-janela").getByText(clique, { exact: clique !== "Sai simplificado" }).first().click();
        const quadros = await gravando;
        altos.push(...quadros.map((q) => q.j.y));
        pes.push(...quadros.map((q) => q.j.b));
        console.log(`  ${altura} px, ${clique}: alto ${mil(quadros.at(-1).j.y)}, altura ${mil(quadros.at(-1).j.a)}, ${new Set(quadros.map((q) => Math.round(q.j.a))).size} alturas no caminho`);
      }
      dizer(varia(altos) < 0.6, `Exportar a ${altura} px: o alto andou ${varia(altos)} px`);
      dizer(Math.max(...pes) <= altura, `Exportar a ${altura} px: o pé não sai da tela (${mil(Math.max(...pes))})`);
      await p.context().close();
    }
  },

  async colunas() {
    // 1279 px: a tela de um notebook a 150%, em que a Prévia encolhe e tira a Estrutura. De 1536 px para cima, a Estrutura fica
    // ao lado da Prévia, e de 1572 px para cima a Prévia cresce (R18c).
    for (const largura of [1920, 1572, 1536, 1535, 1400, 1340, 1279, 1200, 1100]) {
      const p = await abrirOTrabalho({ largura, altura: 752 });
      const passou = [];
      for (const [nome, tecla] of [["abrir a Prévia", "Alt+p"], ["fechar a Prévia", "Alt+p"], ["abrir as Referências", "Alt+r"], ["das Referências à Prévia", "Alt+p"], ["da Prévia às Referências", "Alt+r"], ["fechar as Referências", "Alt+r"], ["recolher a Estrutura", "Alt+e"], ["mostrar a Estrutura", "Alt+e"]]) {
        const gravando = p.evaluate(() =>
          window.gravar(() => {
            const tira = document.querySelector(".md-colunas").getBoundingClientRect().right - 48;
            const direita = document.querySelector('.md-gaveta[data-lado="direita"]');
            const alvo = direita.hasAttribute("data-camada") ? direita.querySelector(":scope > .md-gaveta__dentro") : direita;
            // O que se vê de cada lado: a borda da coluna, nunca além da tira nem da beira da tela.
            return { d: Math.min(alvo?.getBoundingClientRect().left ?? tira, tira), e: Math.max(window.caixa('.md-gaveta[data-lado="esquerda"]').r, 0), t: document.querySelector(".folha .texto").getBoundingClientRect().left, v: direita.hasAttribute("data-aberta") ? [...direita.querySelectorAll(":scope > .md-gaveta__dentro")].reduce((n, e) => n + Number(getComputedStyle(e).opacity), 0) : 1, i: window.caixa(".md-tira").x };
          }, 480),
        );
        await p.keyboard.press(tecla);
        const quadros = await gravando;
        // Quanto cada borda sai do caminho entre o primeiro lugar e o último.
        const fora = Math.max(...["d", "e", "t", "i"].map((k) => {
          const [de, ate] = [quadros[0][k], quadros.at(-1)[k]];
          return Math.max(...quadros.map((q) => Math.max(Math.min(de, ate) - q[k], q[k] - Math.max(de, ate))));
        }));
        // Trocando a Prévia pelas Referências, uma some enquanto a outra aparece: a coluna nunca fica vazia no caminho.
        // Pelos tempos da troca, o mínimo é 0,55, quando a de antes acaba de sumir; trocando de uma vez no primeiro quadro, seria 0.
        const vazia = Math.min(...quadros.map((q) => q.v));
        if (largura >= 1200 && / às? /.test(nome) && vazia < 0.5) passou.push(`${nome}: a coluna quase vazia (${mil(vazia)})`);
        if (fora > 1.5) passou.push(`${nome}: ${mil(fora)} px`);
        await p.waitForTimeout(150);
      }
      dizer(passou.length === 0, `as colunas a ${largura} px: ${passou.length ? `fora do lugar (${passou.join("; ")})` : "param no lugar, sem passar dele"}`);
      await p.context().close();
    }
  },

  async tabela() {
    for (const largura of [1400, 1360, 1200, 1100, 1000]) {
      const p = await abrirOTrabalho({ largura });
      // Os campos da letra, do tamanho e da entrelinha, o alinhamento e os botões: onde cada um começa.
      const lugares = () =>
        p.evaluate(() => {
          const campos = [...document.querySelectorAll(".md-barra .md-barra__campo:not(.md-contexto)")].slice(-3).map((c, i) => [`campo ${i}`, c.getBoundingClientRect().left]);
          const botoes = ["Alinha", "Negrito", "Itálico", "Sublinhado", "Sobrescrito"].map((n) => [n, document.querySelector(`.md-barra [aria-label^="${n}"]`)?.getBoundingClientRect().left]);
          return Object.fromEntries([...campos, ...botoes].filter(([, x]) => x !== undefined));
        });
      await cursorEm(p, ":scope > p, .ProseMirror > p");
      await p.waitForTimeout(500);
      const fora = await lugares();
      for (const [nome, seletor] of [["na tabela", "table td p, table td"], ["na figura", "figcaption, .figura-titulo, .fig-titulo"]]) {
        const ha = await p.locator(`.folha .ProseMirror :is(${seletor})`).count();
        if (!ha) continue;
        await cursorEm(p, seletor);
        await p.waitForTimeout(500);
        const dentro = await lugares();
        const andou = Math.max(...Object.keys(fora).map((k) => Math.abs((dentro[k] ?? 1e4) - fora[k])));
        const sobra = await p.evaluate(() => {
          const b = document.querySelector(".md-barra");
          return b.scrollWidth - b.clientWidth;
        });
        dizer(sobra <= 0, `a ${largura} px, ${nome}: a barra cabe (sobram ${sobra} px)`);
        dizer(andou < 0.6, `a ${largura} px, ${nome}: os ${Object.keys(fora).length} que continuam andam ${mil(andou)} px${andou < 0.6 ? "" : ` ${JSON.stringify([fora, dentro])}`}`);
      }
      await p.context().close();
    }
  },

  async lista() {
    const p = await abrirOTrabalho({ altura: 760 });
    for (const daTela of [0.35, 0.55, 0.8]) {
      await cursorEm(p, "p:nth-of-type(9)", daTela);
      // Uma linha vazia, só para a "/".
      await p.keyboard.press("Enter");
      await p.waitForTimeout(200);
      const ler = () => p.evaluate(() => ({ m: window.caixa(".ap-menu"), linha: document.getSelection().getRangeAt(0).startContainer.parentElement.closest("p, .ProseMirror > *").getBoundingClientRect().top }));
      const lados = [];
      const folgas = [];
      for (const letra of ["/", "t", "a", "b"]) {
        await p.keyboard.type(letra);
        await p.waitForTimeout(260);
        const { m, linha } = await ler();
        if (!m) { lados.push("sem lista"); continue; }
        lados.push(m.b <= linha + 6 ? "cima" : "baixo");
        if (lados.at(-1) === "cima") folgas.push(linha - m.b);
      }
      dizer(new Set(lados).size === 1 && lados[0] !== "sem lista", `a lista da "/" a ${Math.round(daTela * 100)}% da altura: ${lados.join(", ")}`);
      if (folgas.length) dizer(varia(folgas) < 1, `  o pé dela fica junto da linha (${folgas.map(mil).join(", ")} px)`);
      await p.keyboard.press("Escape");
      await p.waitForTimeout(150);
    }
    await p.context().close();
  },

  async biblioteca() {
    const p = await abrirOTrabalho();
    await p.evaluate(async () => {
      // As obras do trabalho de teste, na Biblioteca.
      const t = JSON.parse(JSON.parse(localStorage.getItem("apud:previa:Trabalho de teste do Apud.apud")).conteudo);
      window.obrasDoTeste = t.documento.referencias;
    });
    await p.keyboard.press("Alt+r");
    await p.waitForTimeout(500);
    await p.goto(ENDERECO);
    await p.locator(".tt-item").first().waitFor();
    await p.getByRole("button", { name: "Biblioteca", exact: true }).first().click();
    await p.locator(".ob-item").nth(2).waitFor();
    await p.waitForTimeout(500);
    const ler = () => window.gravar(() => ({ lista: window.caixa(".ob-corpo"), ficha: window.caixa(".md-gaveta, .ob-painel"), tela: window.caixa(".ob-tela"), colunas: !!document.querySelector(".ob-col-etiquetas") }), 420);
    for (const [nome, fazer] of [["abrir", () => p.locator(".ob-item").nth(2).click()], ["fechar", () => p.keyboard.press("Escape")]]) {
      const gravando = p.evaluate(ler);
      await fazer();
      const quadros = await gravando;
      const vazios = quadros.map((q) => (q.ficha && q.ficha.l > 0 ? q.ficha.x : q.tela.r) - q.lista.r);
      const passos = new Set(quadros.map((q) => Math.round(q.lista.r))).size;
      dizer(Math.max(...vazios) < 1.5, `Biblioteca, ${nome}: o maior vazio entre a tabela e a ficha foi de ${mil(Math.max(...vazios))} px`);
      dizer(passos > 4, `  a tabela anda em ${passos} passos`);
    }
    await p.context().close();
  },

  async estrutura() {
    const p = await abrirOTrabalho();
    await p.evaluate(() => document.querySelector(".md-estrutura__lista, .md-estrutura [role=tree], .md-estrutura ul")?.scrollTo(0, 60));
    for (const [nome, tecla] of [["abrir a Prévia", "Alt+p"], ["fechar a Prévia", "Alt+p"], ["recolher", "Alt+e"], ["mostrar", "Alt+e"]]) {
      const gravando = p.evaluate(() => {
        const lado = '.md-gaveta[data-lado="esquerda"]';
        window.elDaEstrutura = document.querySelector(`${lado} .md-estrutura`);
        return window.gravar(() => ({ g: window.caixa(lado), itens: document.querySelectorAll(`${lado} button`).length, mesmo: document.querySelector(`${lado} .md-estrutura`) === window.elDaEstrutura }), 420);
      });
      await p.keyboard.press(tecla);
      const quadros = await gravando;
      const sem = quadros.filter((q) => q.g && q.g.r > 2 && q.g.l > 2 && q.itens < 3).length;
      const outra = nome === "abrir a Prévia" || nome === "recolher" ? quadros.filter((q) => q.itens && !q.mesmo).length : 0;
      dizer(sem === 0, `Estrutura, ${nome}: ${sem} quadros com largura e sem os itens`);
      if (nome === "abrir a Prévia" || nome === "recolher") dizer(outra === 0, `  ${outra} quadros com ela montada outra vez`);
      await p.waitForTimeout(500);
    }
    await p.context().close();
  },

  async abertura() {
    const p = await abrirOTrabalho();
    await p.evaluate(() => (document.querySelector("main.folha").scrollTop = 0));
    for (const nome of ["abrir", "recolher"]) {
      const gravando = p.evaluate(() => window.gravar(() => ({ texto: document.querySelector(".folha .ProseMirror.texto, .folha .texto").getBoundingClientRect().top, divisor: window.caixa(".ab-divisor").y }), 480));
      await p.locator(".ab-recolher").click();
      const quadros = await gravando;
      const altos = quadros.map((q) => q.texto);
      const passos = new Set(altos.map(Math.round)).size;
      console.log(`  o texto: de ${mil(altos[0])} a ${mil(altos.at(-1))}, em ${passos} passos; o maior quadro, ${mil(Math.max(...quadros.slice(2).map((q) => q.dt)))} ms`);
      dizer(passos > 5, `Abertura, ${nome}: desenrola em ${passos} passos`);
      dizer(varia(quadros.map((q) => q.divisor)) < 1, `  a linha "Abertura" anda ${varia(quadros.map((q) => q.divisor))} px`);
      const presa = await p.evaluate(() => [...document.querySelectorAll(".ab, .ab *")].filter((e) => e.style.height || e.style.maxHeight).length);
      dizer(presa === 0, `  no fim, ${presa} peças com a altura presa`);
    }
    // No meio dela, recolher pelo teclado: a linha "Abertura" vem para o alto, e o texto chega deslizando.
    await p.locator(".ab-recolher").click();
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      document.querySelector(".ab-recolher").focus({ preventScroll: true });
      document.querySelector("main.folha").scrollTop = 900;
    });
    await p.waitForTimeout(200);
    const gravando = p.evaluate(() => window.gravar(() => ({ texto: document.querySelector(".folha .texto").getBoundingClientRect().top, folha: window.caixa("main.folha"), divisor: window.caixa(".ab-divisor") }), 480));
    await p.keyboard.press("Enter");
    const quadros = await gravando;
    const fim = quadros.at(-1);
    dizer(fim.divisor.y >= fim.folha.y && fim.divisor.y < fim.folha.y + 40, `rolado no meio dela, recolher: a linha "Abertura" fica no alto (a ${mil(fim.divisor.y - fim.folha.y)} px)`);
    const saltos = quadros.slice(1).map((q, i) => Math.abs(Math.min(q.texto, q.folha.b) - Math.min(quadros[i].texto, q.folha.b)));
    dizer(Math.max(...saltos) < 260, `  o texto chega deslizando: o maior passo, ${mil(Math.max(...saltos))} px`);
    await p.context().close();
  },

  peso: () => pesar([["abrir a Prévia", "Alt+p"], ["fechar a Prévia", "Alt+p"], ["recolher a Estrutura", "Alt+e"], ["mostrar a Estrutura", "Alt+e"]]),
  pesoDasReferencias: () => pesar([["abrir as Referências", "Alt+r"], ["fechar as Referências", "Alt+r"]]),


  async depressa() {
    for (const [tema, movimento] of [["claro", "normal"], ["escuro", "normal"], ["claro", "reduzido"]]) {
      const p = await abrirOTrabalho({ tema, movimento });
      const falhas = [];
      p.on("pageerror", (e) => falhas.push(e.message));
      const repouso = () =>
        p.evaluate(() => ({
          copias: document.querySelectorAll("[data-saindo]").length,
          andando: document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity && !a.effect?.target?.getAttribute?.("class")?.includes("mk-")).length,
          texto: Math.round(document.querySelector(".folha .ProseMirror").getBoundingClientRect().left),
          colunas: [...document.querySelectorAll(".md-gaveta")].map((g) => Math.round(g.getBoundingClientRect().width)).join(" "),
        }));
      const antes = await repouso();
      console.log(`  em repouso: ${JSON.stringify(antes)}`);
      for (const [nome, abrir, fechar] of [["Prévia", "Alt+p", "Alt+p"], ["Referências", "Alt+r", "Alt+r"], ["Estrutura", "Alt+e", "Alt+e"], ["Exportar", "Alt+x", "Escape"], ["Configurações", "Control+,", "Escape"]]) {
        for (let i = 0; i < 5; i++) {
          await p.keyboard.press(abrir);
          await p.waitForTimeout(35 + i * 25);
          await p.keyboard.press(fechar);
          await p.waitForTimeout(20 + i * 20);
        }
        await p.waitForTimeout(900);
        const depois = await repouso();
        const janelas = await p.locator('[role="dialog"]').count();
        dizer(JSON.stringify(antes) === JSON.stringify(depois) && janelas === 0, `depressa (${tema}, ${movimento}), ${nome}: ${JSON.stringify(depois)}${janelas ? `, ${janelas} janelas abertas` : ""}`);
      }
      for (const [nome, seletor] of [["Abertura", ".ab-recolher"], ["trocar de coluna", ".md-tira button:nth-of-type(n + 2)"]]) {
        const botoes = await p.locator(seletor).all();
        for (let i = 0; i < 10; i++) {
          await botoes[i % botoes.length].evaluate((b) => b.click());
          await p.waitForTimeout(30 + i * 15);
        }
        if (nome !== "Abertura") await p.locator(".md-gaveta[data-lado=direita] [data-fechar-da-peca]").first().click();
        await p.waitForTimeout(900);
        const depois = await repouso();
        const presas = await p.evaluate(() => document.querySelectorAll("[data-andando], .folha[style*=margin], .md-gaveta[style*=min-width]").length);
        dizer(JSON.stringify(antes) === JSON.stringify(depois) && presas === 0, `depressa (${tema}, ${movimento}), ${nome}: ${JSON.stringify(depois)}, ${presas} presas`);
      }
      for (let i = 0; i < 5; i++) {
        for (const nome of ["Arquivo", "Inserir", "Exibir"]) await p.getByRole("menuitem", { name: nome, exact: true }).first().click();
        await p.keyboard.press("Escape");
      }
      await p.waitForTimeout(500);
      const menus = await p.evaluate(() => document.querySelectorAll(".ap-menu, [data-saindo]").length);
      dizer(menus === 0, `depressa (${tema}, ${movimento}), menus: sobraram ${menus}`);
      dizer(falhas.length === 0, `depressa (${tema}, ${movimento}): ${falhas.length} erros na página ${falhas.slice(0, 2).join(" | ")}`);
      await p.context().close();
    }
  },
};

const pedidas = process.argv.slice(2);
for (const nome of pedidas.length ? pedidas : Object.keys(CENAS)) {
  console.log(`\n— ${nome}`);
  try {
    await CENAS[nome]();
  } catch (e) {
    dizer(false, `${nome}: parou no meio (${String(e.message).split("\n").slice(0, 3).join(" ")})`);
  }
}
await navegador.close();
console.log(erros ? `\n${erros} fora do lugar.` : "\nTudo certo.");
process.exit(erros ? 1 : 0);
