// A prova da fórmula no título do trabalho num Windows de verdade (R27e-3). Roda no check "Instalador Windows", em cada pull request,
// com o programa montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no
// computador de ninguém.
//
//   node scripts/prova-do-titulo.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: o nome do arquivo que o Windows aceita, com um título que tem "/", "<", ":" e "√"; a fórmula posta no
// título com o Alt+= de um teclado ABNT2, gravada no disco; o trabalho aberto de novo pela lista; e o PDF e o Word com o nome dele.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Salvar como" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-do-titulo"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-titulo.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const TITULO = "Fótons a/b < 1: medidas de √s";
const FORMULA = "\\hbar\\omega=0,50";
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
const T = { ctrl: 0x11, shift: 0x10, alt: 0x12, enter: 0x0d, tab: 0x09, esc: 0x1b, fim: 0x23, igual: 0xbb, virgula: 0xbc };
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
}
/** O ABNT2: o "\\" ao lado do Z, e o "^" que espera a letra seguinte. */
async function comOAbnt2() {
  const ficou = await pedir("teclado", { nome: "00010416" });
  conferir("o teclado do programa é o ABNT2", /no foco (f+)?f0[0-9a-f]{2}0416$/.test(ficou), ficou);
}
const oTexto = () => ate("o texto do trabalho", () => pagina(`!!document.querySelector(".folha .ProseMirror.texto p")`));
/** Pelo X da janela, como a pessoa: fechar espera o que falta gravar. */
async function fechar() {
  conferir("nenhum erro na página", !(await pagina("erros.length")), await pagina("erros.join(' | ')"));
  await pedir("fechar");
  await Promise.race([programa.fechou, espera(20_000).then(() => Promise.reject(new Error("o programa não fechou")))]);
  programa.acabar();
}
let trabalho = "";
const dados = () => JSON.parse(readFileSync(trabalho, "utf8")).documento.dados;
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = dados())), 12_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
/** Exporta pela janela, com o nome que o programa sugere. Devolve o caminho. */
async function exportar(formato, final, documentos) {
  await clicarEm(botao("Exportar…"));
  await clicarEm(botao(formato, NA_JANELA));
  await clicarEm(botao("Salvar…", NA_JANELA));
  const caminho = join(documentos, `Título da prova.${final}`);
  const { sugerido } = await janelas("arquivo", { caminho });
  conferir(`o nome que a janela do Windows sugere para o ${formato} é o do trabalho`, basename(sugerido, `.${final}`) === basename(trabalho, ".apud"), sugerido);
  await ate(`o ${formato}`, () => existsSync(caminho) && statSync(caminho).size > 0, 90_000);
  await ate("a janela Exportar fechar", () => pagina(`!document.querySelector("[role=dialog]")`));
  return caminho;
}

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });

  passo("Um trabalho novo com um título que o Windows não aceita como nome de arquivo");
  await abrir();
  await clicarEm(botao("TCC"));
  await clicarEm(`document.querySelector('[role=dialog] input[aria-label="Título do trabalho"]')`);
  // O "√" não está em teclado nenhum: o título entra de uma vez, como um texto colado.
  await pagina(`document.execCommand("insertText", false, ${JSON.stringify(TITULO)})`);
  await clicarEm(botao("Criar", NA_JANELA));
  await oTexto();
  const arquivo = await ate("o arquivo do trabalho", () => readdirSync(raiz).find((n) => n.endsWith(".apud")));
  trabalho = join(raiz, arquivo);
  conferir("o arquivo está no disco, sem o que o Windows recusa, e com o √", /^Fótons a.*b.*1.*medidas de √s\.apud$/.test(arquivo) && !/[<>:"/\\|?*]/.test(arquivo), arquivo);
  await noDiscoAte("e o título está inteiro dentro dele", (d) => d.titulo === TITULO && !d.formaDoTitulo);

  passo("Uma fórmula no título, em Dados do trabalho");
  await comOAbnt2();
  await teclar(T.ctrl, T.virgula);
  await clicarEm(botao("Dados do trabalho"));
  await clicarEm(`document.querySelector(".dados-do-trabalho .campo-do-titulo")`);
  await teclar(T.fim);
  await escrever(" a ");
  await teclar(T.alt, T.igual);
  await ate("a fórmula aberta", () => pagina(`!!document.activeElement?.closest("math-field")`));
  await escrever(FORMULA);
  await foto("1-a-formula-no-titulo");
  await noRegistro();
  await teclar(T.esc);
  await escrever(" eV");
  await noDiscoAte("no disco: o texto que se lê e a fórmula ao lado", (d) => d.titulo === `${TITULO} a ℏω = 0,50 eV` && d.formaDoTitulo?.[1]?.formula?.replace(/\s|[{}]/g, "") === FORMULA);
  conferir("o arquivo continua com o mesmo nome", readdirSync(raiz).filter((n) => n.endsWith(".apud")).join() === arquivo, readdirSync(raiz).join());
  await teclar(T.esc);

  passo("Fechar e abrir pela lista de trabalhos");
  await fechar();
  const antes = JSON.stringify(dados());
  await abrir();
  await clicarEm(botao("Fótons a"));
  await oTexto();
  await espera(2000);
  conferir("abrir não muda nada no título", JSON.stringify(dados()) === antes);
  await foto("2-de-novo");
  await noRegistro();

  passo("O PDF e o Word");
  const pdf = await exportar("PDF", "pdf", documentos);
  conferir("o PDF saiu, com a letra da matemática", statSync(pdf).size > 5000 && readFileSync(pdf, "latin1").includes("Math"), String(statSync(pdf).size));
  const docx = await exportar("Word", "docx", documentos);
  const partes = unzipSync(readFileSync(docx));
  const texto = strFromU8(partes["word/document.xml"]);
  conferir("a capa e a folha de rosto do Word levam a fórmula como equação", texto.split("<m:oMath>").length - 1 >= 2 && texto.includes("ω"), String(texto.split("<m:oMath>").length - 1));
  conferir("e as propriedades não levam o código dela", !strFromU8(partes["docProps/core.xml"]).includes("\\"));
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
  console.error(trabalho && JSON.stringify(dados()));
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  pedir.acabar();
  janelas.acabar();
}
process.exit(codigo);
