// A prova do código de programação num Windows de verdade (R27d-1). Roda no check "Instalador Windows", em cada pull request, com o
// programa montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador de
// ninguém.
//
//   node scripts/prova-do-codigo.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: a crase de um teclado ABNT2, que espera a tecla seguinte e chega junto com ela (as três que abrem um
// código e as que fecham um trecho na frase); o Ctrl+E, que no navegador é a busca; o arquivo no disco; e a letra do código no PDF.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Salvar como" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-do-codigo"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-codigo.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho com código";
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
const T = { ctrl: 0x11, shift: 0x10, enter: 0x0d, tab: 0x09, fim: 0x23, e: 0x45 };
const teclar = async (...codigos) => (await pedir("teclar", { codigos }), await espera(150));
const escrever = async (texto) => (await pedir("escrever", { texto }), await espera(250));
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

/** A tela pequena, em texto, no registro: dali se vê o código sem baixar as fotos. */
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
const blocos = () => JSON.parse(readFileSync(trabalho, "utf8")).documento.blocos;
const emTexto = (trechos) =>
  (trechos ?? []).map((t) => (t.referenciaCruzada ? "@" : t.marcas?.includes("codigo") ? `[${t.texto}]` : (t.texto ?? "?"))).join("");
/** O que está no arquivo, em ordem: o texto de cada parágrafo, com o código da frase entre colchetes, e cada código de programação. */
const noDisco = () => blocos().map((b) => (b.tipo === "codigo" ? `COD${b.numerarLinhas ? " numerado" : ""} ${b.codigo}` : emTexto(b.trechos)));
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 12_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
const tem = (linha) => (d) => d.includes(linha);
const PROGRAMA = 'for i in x:\n    print("ç -- @a #b /c")\n    y = 1';

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  // O exemplo é um trabalho em inglês, com a numeração por capítulo: a referência seria "line 2 of Listing 0.1".
  exemplo.documento.dados.idioma = "pt-BR";
  delete exemplo.ajustes.ABNT["Ilustrações › numeração"];
  exemplo.documento.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "O programa:" }] }];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("As três crases no ABNT2, e o que se escreve dentro do código");
  await abrir();
  await teclar(T.fim);
  await teclar(T.enter);
  // A crase apertada duas vezes escreve duas de uma vez: quatro toques, e o código abre.
  await escrever("````");
  await ate("o código aberto, com o cursor nele", () => pagina(`!!getSelection().anchorNode && !!(getSelection().anchorNode.nodeType === 1 ? getSelection().anchorNode : getSelection().anchorNode.parentElement).closest(".codigo-texto")`));
  await escrever("for i in x:");
  await teclar(T.enter);
  await teclar(T.tab);
  await escrever('print("ç -- @a #b /c")');
  await teclar(T.enter);
  await escrever("y = 1");
  await noDiscoAte("o programa, como foi escrito", tem(`COD ${PROGRAMA}`));
  await clicarEm(botao("Numerar as linhas"));
  await noDiscoAte("com as linhas numeradas", tem(`COD numerado ${PROGRAMA}`));
  conferir("um número para cada linha", (await pagina(`document.querySelectorAll(".codigo-numero").length`)) === 3);
  await foto("1-o-codigo");
  await noRegistro();

  passo("O código na frase: as crases do ABNT2 e o Ctrl+E");
  await clicarEm(`document.querySelector(".codigo-texto")`);
  await teclar(T.ctrl, T.enter);
  await teclar(T.enter);
  await espera(300);
  // A crase e o espaço dão só a crase; a crase e o ponto chegam juntos.
  await escrever("Use ` ls` e ` cd`. ");
  await noDiscoAte("os dois trechos, e o ponto fora deles", (d) => d.some((l) => l.startsWith("Use [ls]e [cd].") || l.startsWith("Use [ls] e [cd].")));
  await teclar(T.ctrl, T.e);
  await escrever("pwd");
  await teclar(T.ctrl, T.e);
  await escrever(" sai");
  await noDiscoAte("o Ctrl+E liga e desliga", (d) => d.some((l) => l.endsWith("[pwd] sai")));
  conferir("o Ctrl+E não levou o cursor para fora do texto", await pagina(`document.hasFocus() && !!document.activeElement?.closest(".ProseMirror")`));
  await escrever(", na #2");
  await espera(600);
  await teclar(T.enter);
  await noDiscoAte("a linha 2 citada", (d) => d.some((l) => l.endsWith("[pwd] sai, na @")) && blocos().some((b) => b.linhasCitadas?.[0]?.linha === 1));
  conferir("e ela diz qual é", /linha 2 do Código 1/.test(await pagina(`document.querySelector(".folha .ProseMirror.texto").innerText`)), await pagina(`document.querySelector(".folha .ProseMirror.texto").innerText.slice(-200)`));
  await foto("2-na-frase");

  passo("Fechar e abrir de novo");
  await fechar();
  const antes = JSON.stringify(blocos());
  await abrir();
  conferir("o código está na tela, com os números", (await pagina(`document.querySelectorAll(".codigo-numero").length`)) === 3);
  await espera(2000);
  conferir("abrir não muda nada no arquivo", JSON.stringify(blocos()) === antes);

  passo("O PDF");
  await clicarEm(botao("Exportar…"));
  await clicarEm(botao("PDF", NA_JANELA));
  await clicarEm(botao("Salvar…", NA_JANELA));
  const pdf = join(documentos, "Código da prova.pdf");
  await janelas("arquivo", { caminho: pdf });
  await ate("o PDF", () => existsSync(pdf) && statSync(pdf).size > 0, 90_000);
  await espera(500);
  const dentro = readFileSync(pdf).toString("latin1");
  conferir("o PDF tem a letra do código", /BaseFont ?\/(?:[A-Z]{6}\+)?LiberationMono/.test(dentro), [...new Set([...dentro.matchAll(/BaseFont ?\/([^\s/>]+)/g)].map((m) => m[1]))].join(", "));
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
