// A prova do algoritmo num Windows de verdade (R27d-2). Roda no check "Instalador Windows", em cada pull request, com o programa
// montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador de ninguém.
//
//   node scripts/prova-do-algoritmo.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: as palavras com acento de um teclado ABNT2 ("então", "senão", "até"), em que o "~" e o "´" esperam a
// letra seguinte e chegam juntos com ela; o Tab, o Alt com as setas e o Ctrl+Z de verdade; o arquivo no disco; e o PDF.
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), e a janela "Salvar como" também (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-do-algoritmo"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-do-algoritmo.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho com algoritmo";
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
const T = { ctrl: 0x11, shift: 0x10, alt: 0x12, enter: 0x0d, tab: 0x09, fim: 0x23, cima: 0x26, baixo: 0x28, z: 0x5a };
const teclar = async (...codigos) => (await pedir("teclar", { codigos }), await espera(150));
/** No ABNT2 não há a tecla "ã": é o "~" e depois o "a", como a pessoa aperta. O "ç" tem a dele. */
const ACENTOS = { "\u0300": "`", "\u0301": "´", "\u0302": "^", "\u0303": "~" };
const emTeclas = (texto) => texto.replace(/[^\u0000-\u007f]/g, (c) => {
  const [letra, acento] = c.normalize("NFD");
  return ACENTOS[acento] ? ACENTOS[acento] + letra : c;
});
const escrever = async (texto) => (await pedir("escrever", { texto: emTeclas(texto) }), await espera(250));
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

/** A tela pequena, em texto, no registro: dali se vê o algoritmo sem baixar as fotos. */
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
const emTexto = (trechos) => (trechos ?? []).map((t) => (t.referenciaCruzada ? "@" : t.marcas?.includes("negrito") ? `*${t.texto}*` : (t.texto ?? "?"))).join("");
/** O que está no arquivo: as linhas do algoritmo, com dois espaços por nível e o negrito entre asteriscos, ou o texto de cada parágrafo. */
const noDisco = () => blocos().flatMap((b) => (b.tipo === "algoritmo" ? b.linhas.map((l) => `| ${"  ".repeat(l.nivel)}${emTexto(l.trechos)}`) : [emTexto(b.trechos)]));
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 12_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
/** As linhas do algoritmo no arquivo são estas. */
const saoEstas = (...linhas) => (d) => JSON.stringify(d.filter((l) => l.startsWith("|"))) === JSON.stringify(linhas.map((l) => `| ${l}`));
const numeros = () => pagina(`[...document.querySelectorAll(".algoritmo-linha")].map((l) => l.dataset.numero ?? "-").join(" ")`);

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  // O exemplo é um trabalho em inglês, com a numeração por capítulo: a referência seria "line 2 of Algorithm 0.1".
  exemplo.documento.dados.idioma = "pt-BR";
  delete exemplo.ajustes.ABNT["Ilustrações › numeração"];
  exemplo.documento.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "O algoritmo:" }] }];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("Escrever só com o teclado ABNT2: os níveis, o negrito e o “senão”");
  await abrir();
  await teclar(T.fim);
  await teclar(T.enter);
  await escrever("/algoritmo");
  await espera(500);
  await teclar(T.enter);
  await ate("o cursor no primeiro passo", () => pagina(`!!(getSelection().anchorNode?.nodeType === 1 ? getSelection().anchorNode : getSelection().anchorNode?.parentElement)?.closest(".algoritmo-linha")`));
  for (const linha of ["Entrada: a lista", "para cada item faça", "se o item é zero então", "pare", "senão", "some o item // à soma"]) {
    await escrever(linha);
    await teclar(T.enter);
  }
  await teclar(T.enter);
  await teclar(T.enter);
  await escrever("retorne a soma");
  await noDiscoAte("o algoritmo, como foi pensado", saoEstas("*Entrada:* a lista", "*para cada* item *faça*", "  *se* o item é zero *então*", "    *pare*", "  *senão*", "    some o item // à soma", "*retorne* a soma"));
  conferir("os números das linhas, sem a Entrada", (await numeros()) === "- 1 2 3 4 5 6", await numeros());
  await foto("1-o-algoritmo");
  await noRegistro();

  passo("O Tab, o Alt com as setas e o Ctrl+Z");
  await teclar(T.enter);
  await escrever("repita");
  await teclar(T.enter);
  await escrever("leia");
  await teclar(T.enter);
  await escrever("até acabar");
  await noDiscoAte("o “até” volta à altura do “repita”", (d) => d.join("\n").includes("| *repita*\n|   leia\n| *até* acabar"));
  await teclar(T.enter);
  await escrever("x");
  await teclar(T.tab);
  await noDiscoAte("o Tab entra um nível e não tira o cursor do texto", (d) => d.includes("|   x"));
  await teclar(T.shift, T.tab);
  await teclar(T.alt, T.cima);
  await noDiscoAte("o Alt+↑ leva a linha para cima do bloco ou para dentro dele", (d) => d.indexOf("| x") !== -1 ? d.indexOf("| x") < d.indexOf("| *até* acabar") : d.indexOf("|   x") !== -1 && d.indexOf("|   x") < d.indexOf("| *até* acabar"));
  await teclar(T.ctrl, T.z);
  await noDiscoAte("o Ctrl+Z devolve", (d) => d.indexOf("| x") > d.indexOf("| *até* acabar"));

  passo("Sair e citar uma linha");
  await teclar(T.ctrl, T.enter);
  await escrever("Pela #2");
  await espera(600);
  await teclar(T.enter);
  await noDiscoAte("a linha 2 citada", (d) => d.some((l) => l.startsWith("Pela @")) && blocos().some((b) => b.linhas?.[2]?.id));
  conferir("e ela diz qual é", /linha 2 do Algoritmo 1/.test(await pagina(`document.querySelector(".folha .ProseMirror.texto").innerText`)), await pagina(`document.querySelector(".folha .ProseMirror.texto").innerText.slice(-200)`));
  await foto("2-a-linha-citada");

  passo("Fechar e abrir de novo");
  await fechar();
  const antes = JSON.stringify(blocos());
  await abrir();
  conferir("o algoritmo está na tela, com os números", (await numeros()).startsWith("- 1 2 3 4 5 6 7"), await numeros());
  await espera(2000);
  conferir("abrir não muda nada no arquivo", JSON.stringify(blocos()) === antes);

  passo("O PDF");
  await clicarEm(botao("Exportar…"));
  await clicarEm(botao("PDF", NA_JANELA));
  await clicarEm(botao("Salvar…", NA_JANELA));
  const pdf = join(documentos, "Algoritmo da prova.pdf");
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
  console.error(trabalho && JSON.stringify(noDisco()));
  console.error(await pagina?.(`document.body.innerText.slice(0, 3000)`).catch(String));
} finally {
  programa?.acabar();
  pedir.acabar();
  janelas.acabar();
}
process.exit(codigo);
