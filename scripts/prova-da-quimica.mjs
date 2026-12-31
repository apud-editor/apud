// A prova da química, das unidades e dos atalhos num Windows de verdade (R27e-1). Roda no check "Instalador Windows", em cada pull
// request, com o programa montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode
// no computador de ninguém.
//
//   node scripts/prova-da-quimica.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: o "^" de um teclado ABNT2, que espera a tecla seguinte e chega junto com ela, na caixa da unidade
// ("m/s^2") e na linha da química ("SO4^2-"); quem digita sem parar enquanto a linha se abre; o copiar e o colar pela área de
// transferência do Windows; o arquivo no disco; e o PDF.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Salvar como" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-da-quimica"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-da-quimica.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho com química";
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
const T = { ctrl: 0x11, shift: 0x10, alt: 0x12, enter: 0x0d, tab: 0x09, esc: 0x1b, fim: 0x23, esquerda: 0x25, a: 0x41, c: 0x43, v: 0x56, igual: 0xbb };
const teclar = async (...codigos) => (await pedir("teclar", { codigos }), await espera(150));
const escrever = async (texto) => (await pedir("escrever", { texto }), await espera(300));
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

/** A tela pequena, em texto, no registro: dali se vê a tela sem baixar as fotos. */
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
let trabalho = "";
const documento = () => JSON.parse(readFileSync(trabalho, "utf8")).documento;
const emTexto = (trechos) => (trechos ?? []).map((t) => (t.formula !== undefined ? `$${t.formula}$` : (t.texto ?? "?"))).join("");
/** O que está no arquivo: o texto de cada parágrafo, e o código de cada equação. */
const noDisco = () => documento().blocos.map((b) => (b.tipo === "equacao" ? `EQ ${b.formula}` : emTexto(b.trechos)));
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 12_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
/** Alt+=, e o cursor dentro da fórmula nova. */
const porUmaFormula = async () => {
  await teclar(T.alt, T.igual);
  await ate("a fórmula aberta", () => pagina(`!!document.activeElement?.closest("math-field")`));
};

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  exemplo.documento.dados.idioma = "pt-BR";
  exemplo.documento.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "As medidas:" }] }];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("Uma medida, só com o teclado ABNT2");
  await abrir();
  await teclar(T.fim);
  await teclar(T.enter);
  await escrever("A queda livre tem ");
  await porUmaFormula();
  await escrever("g=\\qty 9,81");
  await teclar(T.tab);
  await escrever("m/s^2");
  await foto("1-a-medida");
  await noRegistro();
  await teclar(T.esc);
  await escrever(".");
  await noDiscoAte("9,81 m/s², com a vírgula, a barra e o “^” na caixa da unidade", (d) => d.includes("A queda livre tem $g=\\qty{9,81}{m/s^2}$."));

  passo("A linha da química");
  await teclar(T.enter);
  await porUmaFormula();
  await escrever("\\ce SO4^2- + Ba^2+ -> BaSO4 v");
  const naLinha = await pagina(`document.activeElement?.getAttribute("aria-label") + ": " + document.activeElement?.value`);
  conferir("o que se digitou sem parar está inteiro na linha da reação", naLinha === "Reação química: SO4^2- + Ba^2+ -> BaSO4 v", naLinha);
  await foto("2-a-reacao");
  await noRegistro();
  await teclar(T.enter);
  await teclar(T.esc);
  await noDiscoAte("a reação, com as cargas", (d) => d.includes("EQ \\ce{SO4^2- + Ba^2+ -> BaSO4 v}"));

  passo("Um atalho do pedaço escolhido, copiado e colado");
  await teclar(T.enter);
  await porUmaFormula();
  await escrever("x+y");
  for (let i = 0; i < 3; i++) await teclar(T.shift, T.esquerda);
  await clicarEm(botao("Mais", `document.querySelector(".equacao.aberta")`));
  await clicarEm(botao("Criar um atalho"));
  await escrever("\\soma");
  await foto("3-o-atalho");
  await teclar(T.enter);
  await escrever("=1");
  await noDiscoAte("a fórmula diz o nome do atalho", (d) => d.includes("EQ \\soma=1"));
  conferir("e ele está na lista do trabalho", JSON.stringify(documento().atalhos) === JSON.stringify([{ nome: "soma", valor: "x+y" }]), JSON.stringify(documento().atalhos));
  await teclar(T.ctrl, T.a);
  await teclar(T.ctrl, T.c);
  await teclar(T.esc);
  await teclar(T.enter);
  await porUmaFormula();
  await teclar(T.ctrl, T.v);
  await teclar(T.esc);
  await noDiscoAte("colada no mesmo trabalho, a cópia continua com o atalho", (d) => d.filter((l) => l === "EQ \\soma=1").length === 2);

  passo("Fechar e abrir de novo");
  await fechar();
  const antes = JSON.stringify(documento());
  await abrir();
  const naTela = await pagina(`document.querySelector(".folha .ProseMirror.texto").innerText`);
  conferir("o atalho está desenhado, e não o código dele", /x\s*\+\s*y\s*=\s*1/.test(naTela) && !naTela.includes("\\soma"), naTela.slice(-200));
  await espera(2000);
  conferir("abrir não muda nada no arquivo", JSON.stringify(documento()) === antes);
  await foto("4-de-novo");

  passo("O PDF");
  await clicarEm(botao("Exportar…"));
  await clicarEm(botao("PDF", NA_JANELA));
  await clicarEm(botao("Salvar…", NA_JANELA));
  const pdf = join(documentos, "Química da prova.pdf");
  await janelas("arquivo", { caminho: pdf });
  await ate("o PDF", () => existsSync(pdf) && statSync(pdf).size > 0, 90_000);
  conferir("o PDF saiu", statSync(pdf).size > 5000, String(statSync(pdf).size));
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
  console.error(trabalho && JSON.stringify([noDisco(), documento().atalhos]));
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  pedir.acabar();
  janelas.acabar();
}
process.exit(codigo);
