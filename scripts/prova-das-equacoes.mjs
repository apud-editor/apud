// A prova das equações num Windows de verdade (R27a-2). Roda no check "Instalador Windows", em cada pull request, com o programa montado.
// ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador de ninguém.
//
//   node scripts/prova-das-equacoes.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: o Alt+= e a tecla "\" num teclado ABNT2, com o circunflexo que espera a letra seguinte; as letras da
// fórmula, que têm de vir de dentro do programa; e o arquivo no disco, inclusive ao fechar o programa com a fórmula aberta.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Salvar como" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-das-equacoes"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-das-equacoes.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho com equações";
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
const T = { alt: 0x12, ctrl: 0x11, igual: 0xbb, enter: 0x0d, esc: 0x1b, fim: 0x23, direita: 0x27, z: 0x5a, d: 0x44 };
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
const NA_JANELA = `[...document.querySelectorAll("[role=dialog]")].at(-1)`;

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

let trabalho = "";
const blocos = () => JSON.parse(readFileSync(trabalho, "utf8")).documento.blocos;
/** O que está no arquivo, em ordem: o texto de cada parágrafo, com a fórmula da frase entre cifrões, e cada equação. */
const noDisco = () => blocos().map((b) => (b.tipo === "equacao" ? `EQ ${b.formula}` : (b.trechos ?? []).map((t) => (t.formula !== undefined ? `$${t.formula}$` : t.texto ?? "?")).join("")));
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 12_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
const tem = (linha) => (d) => d.includes(linha);

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  exemplo.documento.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "A conta, passo a passo:" }] }];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("O Alt+= no ABNT2, e a fórmula escrita sem código");
  await abrir();
  await teclar(T.fim);
  await teclar(T.enter);
  await porUma();
  await escrever("E=1/2");
  await teclar(T.direita);
  await escrever("mv^2");
  await teclar(T.direita);
  await noDiscoAte("a fração e o quadrado, enquanto se escreve", tem("EQ E=\\frac{1}{2}mv^2"));
  await teclar(T.enter);
  await escrever("=x^a");
  await teclar(T.direita);
  await noDiscoAte("o Enter faz a linha seguinte; “^” e “a” não viram “â”", (d) => d.some((l) => /^EQ \\begin\{aligned\}E&=.*\\\\&=x\^\{a\}\\end\{aligned\}$/.test(l)));
  await teclar(T.ctrl, T.d);
  await noDiscoAte("o Ctrl+D repete a linha", (d) => d.some((l) => l.split("=x^{a}").length === 3));
  await teclar(T.ctrl, T.z);
  await noDiscoAte("e o Ctrl+Z a tira", (d) => d.some((l) => l.split("=x^{a}").length === 2));
  await foto("1-em-linha-propria");
  await noRegistro();
  await teclar(T.esc);
  conferir("o Esc fecha", !(await aberta()));

  passo("O LaTeX digitado sem parar, com a tecla \\ do ABNT2");
  await teclar(T.fim);
  await teclar(T.enter);
  await porUma();
  await escrever("\\bar{x}=\\frac{\\sum_{i=1}^{n}x_i}{n}");
  await noDiscoAte("a média", tem("EQ \\bar{x}=\\frac{\\sum_{i=1}^{n}x_i}{n}"));
  await escrever("+\\al");
  await ate("a busca aberta pela tecla \\", () => pagina(`!!document.querySelector(".eq-busca")`)).then(() => conferir("a tecla \\ abre a busca", true), () => conferir("a tecla \\ abre a busca", false));
  await foto("2-a-busca");
  await teclar(T.enter);
  await noDiscoAte("e o Enter põe o achado", (d) => d.some((l) => l.endsWith("+\\alpha")));
  await teclar(T.esc);

  passo("Na frase");
  await teclar(T.fim);
  await teclar(T.enter);
  await escrever("onde ");
  await porUma();
  await escrever("\\sigma ");
  await foto("3-na-frase");
  await teclar(T.esc);
  await escrever(" vale.");
  await noDiscoAte("a fórmula na frase, e o texto que segue", tem("onde $\\sigma$ vale."));

  passo("As letras da fórmula vêm de dentro do programa");
  const letras = await pagina(`[...document.fonts].filter((f) => /KaTeX/.test(f.family) && f.status === "loaded").map((f) => f.family.replaceAll('"', "")).join(", ")`);
  conferir("a da fórmula está carregada", /KaTeX_Math/.test(letras) && /KaTeX_Main/.test(letras), letras);
  const deFora = await pagina(`performance.getEntriesByType("resource").map((r) => r.name).filter((n) => !/^(https?:\\/\\/(tauri|ipc|asset)\\.localhost|data:|blob:|ipc:|tauri:)/.test(n)).join(" ")`);
  conferir("nada veio da internet", !/mathlive|katex|font/i.test(deFora), deFora);
  conferir("as três estão desenhadas", (await pagina(`document.querySelectorAll(".texto .ML__latex").length`)) >= 3);

  passo("Fechar o programa com a fórmula aberta");
  await clicarEm(`document.querySelectorAll(".texto .equacao")[1]`);
  await ate("a segunda, aberta com o mouse", aberta);
  await teclar(T.ctrl, T.fim);
  await escrever("+7");
  await fechar();
  conferir("o que se escreveu por último está no arquivo", noDisco().some((l) => l.endsWith("+\\alpha+7")), JSON.stringify(noDisco()));
  const antes = JSON.stringify(blocos());
  await abrir();
  await ate("as fórmulas desenhadas ao abrir", () => pagina(`document.querySelectorAll(".texto .ML__latex").length >= 3`)).then(() => conferir("as três se desenham ao abrir", true), () => conferir("as três se desenham ao abrir", false));
  await foto("4-aberto-de-novo");
  await clicarEm(`document.querySelectorAll(".texto .equacao")[0]`);
  await ate("a primeira aberta", aberta);
  await teclar(T.esc);
  await espera(2500);
  conferir("abrir e fechar uma fórmula não muda nada no arquivo", JSON.stringify(blocos()) === antes);

  passo("O PDF");
  await clicarEm(botao("Exportar…"));
  await clicarEm(botao("PDF", NA_JANELA));
  await clicarEm(botao("Salvar…", NA_JANELA));
  const pdf = join(documentos, "Equações da prova.pdf");
  await janelas("arquivo", { caminho: pdf });
  await ate("o PDF", () => existsSync(pdf) && statSync(pdf).size > 0, 90_000);
  await espera(500);
  const dentro = readFileSync(pdf).toString("latin1");
  conferir("o PDF tem a letra das fórmulas", /BaseFont ?\/(?:[A-Z]{6}\+)?STIXTwoMath/.test(dentro), [...new Set([...dentro.matchAll(/BaseFont ?\/([^\s/>]+)/g)].map((m) => m[1]))].join(", "));
  await ate("a janela Exportar fechar", () => pagina(`!document.querySelector("[role=dialog]")`));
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
  await noRegistro();
  console.error(trabalho && JSON.stringify(noDisco()));
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  pedir.acabar();
  janelas.acabar();
}
process.exit(codigo);
