// A prova de escrever um trabalho num Windows de verdade (R27o-1). Roda no check "Instalador Windows", em cada pull request, com o
// programa montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador
// de ninguém.
//
//   node scripts/prova-da-escrita.mjs caminho\do\apud.exe [pasta das fotos]
//
// A capa e a folha de rosto só com o Tab e o Enter (R27o-6), um parágrafo com fórmulas digitadas, uma figura com a legenda e a fonte sem usar o mouse, a lista de figuras, a lista de
// referências e um parágrafo depois dela; salvar, fechar e abrir. A janela "Abrir" da figura é a do próprio Windows.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Abrir" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-da-escrita"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-da-escrita.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho escrito sem o mouse";
let falhas = 0;
const conferir = (oQue, certo, mais = "") => {
  if (!certo) falhas++;
  console.log(`  ${certo ? "ok     " : "FALHOU "} ${oQue}${mais ? `  (${mais})` : ""}`);
};
const passo = (nome) => console.log(`\n== ${nome}`);

let programa = null;
let pagina = null;
let canto = [0, 0];
let porPixel = 1;
const pedir = maos("prova-do-zoom.ps1", () => programa?.processo.pid);
const janelas = maos("prova-das-anotacoes.ps1", () => programa?.processo.pid);
const T = { alt: 0x12, igual: 0xbb, enter: 0x0d, esc: 0x1b, fim: 0x23, tab: 0x09, shift: 0x10, ctrl: 0x11 };
const teclar = async (...codigos) => (await pedir("teclar", { codigos }), await espera(150));
const escrever = async (texto) => (await pedir("escrever", { texto }), await espera(250));
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

/** A tela pequena, em texto, no registro: dali se vê a fórmula sem baixar as fotos. */
const noRegistro = async () => {
  for (const l of (await pedir("miniatura").catch(String)).match(/.{1,3000}/g) ?? []) console.log("MINIATURA", l);
};

async function clicarEm(elemento) {
  const [x, y] = await ate(elemento, () => pagina(`(() => { const r = (${elemento})?.getBoundingClientRect(); return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`));
  await pedir("clicar", { x: Math.round(canto[0] + x * porPixel), y: Math.round(canto[1] + y * porPixel) });
  await espera(300);
}
const botao = (nome, dentroDe = "document") => `[...${dentroDe}.querySelectorAll("button, [role=radio], [role^=menuitem]")].find((b) => b.offsetWidth && (b.getAttribute("aria-label") ?? b.textContent).trim().startsWith(${JSON.stringify(nome)}))`;

async function abrir() {
  await ate("o programa de antes sair", async () => !(await paginasAbertas().then((p) => p.length, () => 0)));
  programa = abrirOPrograma(exe);
  pagina = await entrar((u) => !u.includes("anotar-lendo"));
  await depoisDaAbertura(pagina);
  await pagina(`void (window.erros = [], addEventListener("error", (e) => erros.push(e.message)), addEventListener("unhandledrejection", (e) => erros.push(String(e.reason))))`);
  canto = await pedir("janela");
  porPixel = await pagina("devicePixelRatio");
  await espera(500);
  await clicarEm(botao(NOME));
  await ate("o texto do trabalho", () => pagina(`!!document.querySelector(".folha .ProseMirror.texto p")`));
  await espera(1500);
  await pagina(`[...document.querySelectorAll(".texto > p")].at(-1).scrollIntoView({ block: "center" })`);
  await espera(500);
  await clicarEm(`[...document.querySelectorAll(".texto > p")].at(-1)`);
  // O ABNT2: o "\" ao lado do Z, e o "^" que espera a letra seguinte.
  const ficou = await pedir("teclado", { nome: "00010416" });
  conferir("o teclado do programa é o ABNT2", /no foco (f+)?f0[0-9a-f]{2}0416$/.test(ficou), ficou);
}
/** Pelo X da janela, como a pessoa: fechar espera o que falta gravar. */
async function fechar() {
  conferir("nenhum erro na página", !(await pagina("erros.length")), await pagina("erros.join(' | ')"));
  await pedir("fechar");
  await Promise.race([programa.fechou, espera(20_000).then(() => Promise.reject(new Error("o programa não fechou")))]);
  programa.acabar();
}
const aberta = () => pagina(`!!document.querySelector("math-field")`);
const porUma = async () => {
  await teclar(T.alt, T.igual);
  await ate("a equação aberta, com o cursor nela", () => pagina(`(() => { const e = document.activeElement; return !!document.querySelector(".equacao.aberta, .formula.aberta") && (e?.tagName === "MATH-FIELD" || !!e?.closest(".equacao, .formula")); })()`));
  await ate("a peça de fórmula", aberta);
  await espera(300);
};

const IMAGEM = resolve(import.meta.dirname, "..", "testes", "prova", "fluxo-acolhimento.png");

let trabalho = "";
const documento = () => JSON.parse(readFileSync(trabalho, "utf8")).documento;
const escrito = (trechos) => (trechos ?? []).map((t) => (t.formula !== undefined ? `$${t.formula}$` : t.texto ?? "?")).join("");
/** O que está no arquivo, em ordem: cada bloco numa linha, a fórmula entre cifrões, e a figura com o título e a fonte. */
const noDisco = () => documento().blocos.map((b) => (b.tipo === "paragrafo" ? escrito(b.trechos) : b.tipo === "figura" ? `FIGURA ${escrito(b.titulo)} | ${escrito(b.fonte)}` : b.tipo.toUpperCase()));
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 15_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
/** As linhas pedidas, uma logo depois da outra. */
const seguidas = (...linhas) => (d) => d.some((_, i) => linhas.every((l, k) => d[i + k] === l));
const pelaBarra = async (busca) => {
  await escrever(`/${busca}`);
  await ate("a lista do “/”", () => pagina(`!!document.querySelector(".ap-menu [role^=menuitem], .ap-menu [role=option]")`));
  await teclar(T.enter);
};
/** Onde o cursor está: o começo do texto do bloco em que se escreve. */
const noTexto = () => pagina(`document.activeElement?.classList.contains("texto")`);

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  exemplo.documento.blocos = [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "paragrafo", trechos: [{ texto: "Começo." }] }];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("Um parágrafo com fórmulas digitadas");
  await abrir();
  await teclar(T.fim);
  await teclar(T.enter);
  await escrever("Com ");
  await porUma();
  await escrever("f(\\frac{a}{b})=S(\\mathbf{r})");
  await teclar(T.esc);
  await escrever(" e ");
  await porUma();
  await escrever("P(A|B)=2,5");
  await teclar(T.esc);
  await escrever(".");
  await foto("1-formulas");
  const FORMULAS = "Com $f\\left(\\frac{a}{b}\\right)=S(\\mathbf{r})$ e $P(A|B)=2{,}5$.";
  await noDiscoAte("as duas fórmulas, sem sinal a mais", (d) => d.includes(FORMULAS));

  passo("Duas barras, e o Esc no nome de um símbolo (R27o-6)");
  await teclar(T.enter);
  await escrever("Com ");
  await porUma();
  await escrever("R//2");
  await teclar(T.esc);
  await escrever(" e ");
  await porUma();
  await escrever("\\lambda");
  await teclar(T.esc);
  await escrever(".");
  await noDiscoAte("a barra simples e o símbolo", (d) => d.includes("Com $R/2$ e $\\lambda$."));

  passo("A capa e a folha de rosto, só com o Tab e o Enter (R27o-6)");
  await teclar(T.shift, T.tab);
  await teclar(T.enter);
  await espera(1000);
  await teclar(T.tab);
  const ondeEsta = () => pagina(`(() => { const e = document.activeElement; return e.matches("input, textarea, [contenteditable=true]") ? (e.closest(".ab-peca")?.innerText ?? "texto").split("\\n")[0] : "BOTÃO " + (e.getAttribute("aria-label") ?? e.textContent).slice(0, 40); })()`);
  const campos = [await ondeEsta()];
  await escrever(" da Prova");
  await foto("1b-capa");
  for (let i = 0; i < 40 && !(await noTexto()); i++) {
    await teclar(i % 2 ? T.enter : T.tab);
    campos.push(await ondeEsta());
  }
  conferir("o Tab e o Enter passam só por campos", campos.length > 8 && !campos.some((c) => c.startsWith("BOTÃO")), campos.join(", "));
  conferir("depois do último campo, o cursor está no texto", await noTexto());
  conferir("o que se escreveu no primeiro campo está no arquivo", await ate("os dados no arquivo", () => JSON.stringify(documento().dados).includes(" da Prova"), 15_000).catch(() => false));
  await teclar(T.ctrl, T.fim);

  passo("Uma figura com a legenda e a fonte, sem o mouse");
  await teclar(T.enter);
  await pelaBarra("figura");
  await janelas("arquivo", { caminho: IMAGEM });
  await ate("a figura no texto", () => pagina(`!!document.querySelector(".texto img")`));
  await espera(1500);
  conferir("o cursor espera o título", await noTexto());
  await escrever("O caminho do acolhimento");
  await teclar(T.enter);
  await escrever("Elaborada para a prova");
  await teclar(T.enter);
  await escrever("Depois da figura.");
  await foto("2-figura");
  const FIGURA = ["FIGURA O caminho do acolhimento | Elaborada para a prova", "Depois da figura."];
  await noDiscoAte("o título, a fonte e o texto depois", seguidas(...FIGURA));

  passo("A lista de referências e um parágrafo depois dela");
  await teclar(T.enter);
  await pelaBarra("lista de ref");
  await escrever("Depois da lista.");
  await foto("3-referencias");
  await noDiscoAte("a lista continua lá, e o parágrafo vem depois", seguidas("REFERENCIAS", "Depois da lista."));

  passo("A lista de figuras");
  await teclar(T.enter);
  await pelaBarra("lista de fig");
  await espera(1500);
  await foto("4-lista-de-figuras");
  await noRegistro();
  conferir("a Abertura mostra a lista, à vista", await pagina(`(() => { const b = [...document.querySelectorAll(".ab-bloco")].find((b) => /figuras/i.test(b.dataset.etiqueta ?? "")); const r = b?.getBoundingClientRect(); return !!r && r.bottom > 0 && r.top < innerHeight; })()`));
  await noDiscoAte("a lista está no arquivo", (d) => d.some((l) => /^LISTADE(ILUSTRACOES|FIGURAS)/.test(l)));
  conferir("nenhum aviso de que não salva", !(await pagina(`/Não consegui salvar|não está sendo salvo/.test(document.body.innerText)`)));

  passo("Fechar e abrir");
  await fechar();
  const antes = JSON.stringify(noDisco());
  await abrir();
  conferir("o texto todo volta", await pagina(`["Depois da figura.", "Depois da lista.", "O caminho do acolhimento"].every((t) => document.querySelector(".texto").textContent.includes(t))`));
  await teclar(T.fim);
  await escrever(" Fim.");
  await foto("5-aberto-de-novo");
  await noDiscoAte("e continua a salvar", (d) => d.some((l) => l.endsWith(" Fim.")));
  await fechar();
  conferir("abrir, escrever e fechar não muda o resto", JSON.stringify(noDisco()).replace(" Fim.", "") === antes, JSON.stringify(noDisco()));
}

let codigo = 1;
try {
  await prova();
  codigo = falhas ? 1 : 0;
  console.log(falhas ? `\n✗ ${falhas} conferência(s) falharam.` : "\n✓ Tudo certo.");
} catch (e) {
  console.error("\n✗ A prova parou:", e);
  await foto("onde-parou").catch(() => {});
  await noRegistro();
  console.error(trabalho && JSON.stringify(noDisco()));
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  pedir.acabar();
  janelas.acabar();
}
process.exit(codigo);
