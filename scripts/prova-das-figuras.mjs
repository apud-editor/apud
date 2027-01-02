// A prova das figuras em PDF e dos números pela vírgula num Windows de verdade (R27e-2). Roda no check "Instalador Windows", em cada
// pull request, com o programa montado. ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não
// rode no computador de ninguém.
//
//   node scripts/prova-das-figuras.mjs caminho\do\apud.exe [pasta das fotos]
//
// O que o Chrome daqui não diz: o arquivo arrastado e o arquivo colado do próprio Windows (o que chega ao programa é do WebView2); o
// gráfico desenhado pelo programa montado, na tela e para o PDF/A e o Word; o arquivo no disco; e os três exportados. No fim, a capa
// com duas logos e a figura "onde couber melhor" (R27o-4), que o motor do programa monta mais de uma vez, e um artigo com as figuras e as
// tabelas no texto, no fim do trabalho e de volta (R27o-7). Por último, um artigo com dois blocos “Lista de referências” e o resumo em partes
// (R27o-8).
// As teclas e o mouse são do Windows (scripts/prova-do-zoom.ps1), o que se arrasta é de scripts/prova-arrastar.ps1, e a janela "Salvar
// como" também é do Windows (scripts/prova-das-anotacoes.ps1).
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, maos, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-das-figuras"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-das-figuras.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const NOME = "Trabalho com gráficos";
const DA_CAPA = "Trabalho com duas logos";
const DO_FIM = "Figuras e tabelas";
const DAS_LISTAS = "Duas listas";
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
const T = { ctrl: 0x11, enter: 0x0d, fim: 0x23, direita: 0x27, v: 0x56, esc: 0x1b, virgula: 0xbc };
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

async function abrir(nome = NOME) {
  await ate("o programa de antes sair", async () => !(await paginasAbertas().then((p) => p.length, () => 0)));
  programa = abrirOPrograma(exe);
  pagina = await entrar((u) => !u.includes("anotar-lendo"));
  await depoisDaAbertura(pagina);
  await pagina(`void (window.erros = [], addEventListener("error", (e) => erros.push(e.message)), addEventListener("unhandledrejection", (e) => erros.push(String(e.reason))))`);
  canto = await pedir("janela");
  porPixel = await pagina("devicePixelRatio");
  await espera(500);
  await clicarEm(botao(nome));
  await ate("o texto do trabalho", () => pagina(`!!document.querySelector(".folha .ProseMirror.texto p")`));
  await espera(1500);
}
/** Pelo X da janela, como a pessoa: fechar espera o que falta gravar. */
async function fechar() {
  conferir("nenhum erro na página", !(await pagina("erros.length")), await pagina("erros.join(' | ')"));
  await pedir("fechar");
  await Promise.race([programa.fechou, espera(20_000).then(() => Promise.reject(new Error("o programa não fechou")))]);
  programa.acabar();
}
const GRAFICOS = join(import.meta.dirname, "..", "testes", "figuras");

/** Arrasta um arquivo, como do Explorador de Arquivos, até o meio do elemento. */
async function arrastarAte(arquivo, elemento) {
  const [x, y] = await ate(elemento, () => pagina(`(() => { const e = ${elemento}; e?.scrollIntoView({ block: "center" }); const r = e?.getBoundingClientRect(); return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`));
  await espera(400);
  const de = [Math.round(canto[0] + 30), Math.round(canto[1] + 500)];
  const quadro = spawn("pwsh", ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, "prova-arrastar.ps1"), "-x", de[0], "-y", de[1], "-arquivo", resolve(GRAFICOS, arquivo)].map(String), { stdio: ["ignore", "pipe", "inherit"] });
  let dito = "";
  quadro.stdout.on("data", (d) => (dito += d));
  const acabou = new Promise((r) => quadro.on("exit", r));
  await ate("o arquivo a arrastar", () => dito.includes("pronto"), 60_000);
  await espera(500);
  await pedir("arrastar", { deX: de[0] + 20, deY: de[1] + 20, x: Math.round(canto[0] + x * porPixel), y: Math.round(canto[1] + y * porPixel) });
  await Promise.race([acabou, espera(15_000)]);
  quadro.kill();
  console.log(`   o Windows disse do que se arrastou: ${dito.trim().split(/\s+/).at(-1)}`);
  await espera(800);
}

let trabalho = "";
const documento = () => JSON.parse(readFileSync(trabalho, "utf8")).documento;
/** As figuras do arquivo: o nome, o formato e a página de cada imagem, na ordem do texto. */
const noDisco = () => {
  const d = documento();
  const dita = (id) => { const i = d.imagens.find((i) => i.id === id); return i ? `${i.nome} ${i.formato}${i.pagina ? ` p${i.pagina}` : ""} ${i.largura}x${i.altura}` : "falta"; };
  return d.blocos.filter((b) => b.tipo === "figura").map((f) => (f.partes ? f.partes.map((p) => dita(p.imagem)).join(" + ") : dita(f.imagem)));
};
const noDiscoAte = async (oQue, certo) => {
  let visto = null;
  const deu = await ate(oQue, () => certo((visto = noDisco())), 15_000).catch(() => false);
  conferir(oQue, deu, deu ? "" : JSON.stringify(visto));
};
/** Todos os gráficos que estão no trabalho aparecem desenhados quando a pessoa chega neles. */
const desenhadas = async (quantas) => {
  let visto = "";
  const deu = await ate("os gráficos desenhados", async () => {
    visto = await pagina(`(async () => { const l = [...document.querySelectorAll("img.figura-em-pdf")]; for (const i of l) { i.scrollIntoView({ block: "center" }); await new Promise((r) => setTimeout(r, 300)); } return l.map((i) => i.naturalWidth + "x" + i.naturalHeight + " " + i.src.slice(0, 5)).join(", "); })()`);
    const l = visto.split(", ");
    return l.length === quantas && l.every((i) => Number(i.split("x")[0]) >= 400);
  }, 20_000).catch(() => false);
  conferir("os gráficos desenhados na tela", deu, visto);
};
/** Onde está a vírgula de cada número da coluna, na tela. */
const VIRGULAS = `[...document.querySelectorAll(".texto .tabela tr")].slice(1).map((l) => { const c = l.cells[1]; const t = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); for (let n; (n = t.nextNode()); ) { const i = n.data.indexOf(","); if (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return Math.round(r.getBoundingClientRect().left * 10) / 10; } } return null; })`;
const alinhadas = async (oQue) => {
  const onde = await pagina(VIRGULAS);
  conferir(oQue, onde.length === 3 && onde.every((x) => x !== null && Math.abs(x - onde[0]) < 0.6), JSON.stringify(onde));
};

async function exportar(formato, arquivo) {
  await clicarEm(botao("Exportar…"));
  await clicarEm(`[...${NA_JANELA}.querySelectorAll("[role=radio]")].find((b) => (b.querySelector(".ap-escolha-descrita__nome") ?? b).textContent.trim().split(/[\\s?]/)[0] === ${JSON.stringify(formato)})`);
  await espera(500);
  await clicarEm(botao("Salvar…", NA_JANELA));
  await janelas("arquivo", { caminho: arquivo });
  await ate(arquivo, () => existsSync(arquivo) && statSync(arquivo).size > 0, 90_000);
  await ate("a janela Exportar fechar", () => pagina(`!document.querySelector("[role=dialog]")`));
  await espera(1000);
  return readFileSync(arquivo).toString("latin1");
}

async function prova() {
  await Promise.all([pedir.pronto, janelas.pronto]);
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  const raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  mkdirSync(raiz, { recursive: true });
  const exemplo = JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-60.apud"), "utf8"));
  exemplo.documento.dados.idioma = "pt-BR";
  delete exemplo.ajustes.ABNT["Ilustrações › numeração"];
  const celulas = [["Ensaio", "Medida"], ["A", "0,5"], ["B", "12,75"], ["C", "3.168,2"]];
  exemplo.documento.blocos = [
    { tipo: "paragrafo", trechos: [{ texto: "Os gráficos:" }] },
    { tipo: "tabela", id: "medidas", cabecalho: 1, titulo: [{ texto: "As medidas" }], fonte: [], fontePropria: true, linhas: celulas.map((l) => l.map((texto) => [{ texto }])) },
    { tipo: "paragrafo", trechos: [{ texto: "Fim." }] },
  ];
  trabalho = join(raiz, `${NOME}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...exemplo, nome: NOME }));

  passo("Os números pela vírgula");
  await abrir();
  await clicarEm(`document.querySelectorAll(".texto .tabela tr")[1].cells[1]`);
  await clicarEm(botao("Alinhar o texto das células"));
  await clicarEm(botao("Pela vírgula"));
  for (const linha of [2, 3]) {
    await clicarEm(`document.querySelectorAll(".texto .tabela tr")[${linha}].cells[1]`);
    await clicarEm(botao("Alinhar o texto das células"));
    await clicarEm(botao("Pela vírgula"));
  }
  await alinhadas("as vírgulas uma embaixo da outra");
  await clicarEm(`document.querySelectorAll(".texto .tabela tr")[1].cells[1]`);
  await teclar(T.fim);
  await pedir("teclado", { nome: "00010416" });
  await escrever("678");
  await alinhadas("e continuam, ao trocar um número");
  conferir("o arquivo guarda o alinhamento e o número", await ate("o arquivo", () => { const t = documento().blocos.find((b) => b.tipo === "tabela"); return t.alinhamentos?.filter((a) => a.alinhamento === "pela vírgula").length === 3 && JSON.stringify(t.linhas).includes("0,5678"); }, 12_000).catch(() => false), JSON.stringify(documento().blocos.find((b) => b.tipo === "tabela")?.alinhamentos));
  await foto("1-pela-virgula");

  passo("Arrastar um gráfico em PDF para o texto");
  await arrastarAte("estados.pdf", `[...document.querySelectorAll(".texto > p")].at(-1)`);
  await noDiscoAte("a figura em PDF no arquivo", (f) => f.length === 1 && f[0] === "estados.pdf pdf 245x173");
  await desenhadas(1);
  await foto("2-arrastado");

  passo("Arrastar outro para cima dele");
  await arrastarAte("teia.pdf", `document.querySelector("img.figura-em-pdf")`);
  await noDiscoAte("as duas partes no arquivo", (f) => f.length === 1 && f[0] === "estados.pdf pdf 245x173 + teia.pdf pdf 230x230");
  await foto("3-duas-partes");

  passo("Copiar no Windows um PDF de quatro páginas e colar");
  await clicarEm(`[...document.querySelectorAll(".texto > p")].at(-1)`);
  await teclar(T.fim);
  await pedir("copiar-arquivo", { caminho: resolve(GRAFICOS, "quatro-paginas.pdf") });
  await teclar(T.ctrl, T.v);
  await ate("a janela da página", () => pagina(`document.querySelectorAll("[role=dialog] .pp-pagina").length === 4`));
  await espera(1500);
  await foto("4-a-pagina");
  await teclar(T.direita);
  await espera(300);
  await clicarEm(botao("Usar esta página", NA_JANELA));
  await noDiscoAte("a figura nova, com a página 2", (f) => f.length === 2 && f.some((i) => /^quatro-paginas\.pdf pdf p2 /.test(i)));
  await desenhadas(3);
  await foto("5-colado");
  await noRegistro();

  passo("Fechar e abrir de novo");
  await fechar();
  const antes = JSON.stringify(documento());
  await abrir();
  await desenhadas(3);
  await alinhadas("as vírgulas, ao abrir de novo");
  await espera(2000);
  conferir("abrir não muda nada no arquivo", JSON.stringify(documento()) === antes);

  passo("O PDF, o PDF/A e o Word");
  const imagens = (pdf) => (pdf.match(/\/Subtype\s*\/Image\b/g) ?? []).length;
  const pdf = await exportar("PDF", join(documentos, "Graficos da prova.pdf"));
  const pdfa = await exportar("PDF/A", join(documentos, "Graficos da prova em PDF-A.pdf"));
  conferir("no PDF, os gráficos vão inteiros, sem virar imagem", pdf.length > 5000 && imagens(pdfa) >= imagens(pdf) + 3, `${imagens(pdf)} imagens no PDF e ${imagens(pdfa)} no PDF/A`);
  const word = await exportar("Word", join(documentos, "Graficos da prova.docx"));
  const noWord = new Set(word.match(/word\/media\/\w+\.(png|jpe?g|pdf|svg)/g) ?? []);
  conferir("no Word, os três gráficos desenhados", noWord.size >= 3 && ![...noWord].some((n) => n.endsWith(".pdf")), [...noWord].join(", "));
  await fechar();

  // R27o-4: a capa com duas logos, o coorientador e uma figura "onde couber melhor", num trabalho feito pelas telas (capa-e-figura.apud).
  passo("A capa com duas logos e a figura que se ajeita");
  trabalho = join(raiz, `${DA_CAPA}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...JSON.parse(readFileSync(join(GRAFICOS, "capa-e-figura.apud"), "utf8")), nome: DA_CAPA }));
  await abrir(DA_CAPA);
  const logos = `[...document.querySelectorAll(".ab-peca.logo")].map((l) => l.textContent)`;
  const vistas = await pagina(logos);
  conferir("as duas logos na tela, uma de cada lado", vistas.length === 2 && vistas[0].includes("à esquerda") && vistas[1].includes("à direita"), vistas.join(", "));
  const paginas = (pdf) => (pdf.match(/\/Type\s*\/Page\b/g) ?? []).length;
  const couber = await exportar("PDF", join(FOTOS, "Figura onde couber melhor.pdf"));
  const daCapa = await exportar("Word", join(FOTOS, "Capa com duas logos.docx"));
  conferir("no Word, as duas logos e a figura", new Set(daCapa.match(/word\/media\/\w+\.png/g) ?? []).size === 3);
  await teclar(T.ctrl, T.virgula);
  await clicarEm(botao("O que mudou", NA_JANELA));
  await espera(500);
  await clicarEm(botao("Voltar ao modelo: Figura · Lugar na página", NA_JANELA));
  conferir("“Voltar ao modelo” tira a escolha do arquivo", await ate("o arquivo", () => !JSON.stringify(JSON.parse(readFileSync(trabalho, "utf8")).ajustes).includes("onde couber melhor"), 12_000).catch(() => false));
  await foto("6-o-que-mudou");
  await teclar(T.esc);
  await espera(500);
  const noTexto = await exportar("PDF", join(FOTOS, "Figura onde esta no texto.pdf"));
  conferir("onde couber melhor, uma página a menos", paginas(couber) >= 8 && paginas(noTexto) === paginas(couber) + 1, `${paginas(couber)} e ${paginas(noTexto)}`);
  await fechar();

  // R27o-7: as figuras e as tabelas vão para o fim do trabalho e voltam, e o arquivo fica como era (figuras-e-tabelas.apud).
  passo("As figuras e as tabelas no fim do trabalho, e de volta");
  trabalho = join(raiz, `${DO_FIM}.apud`);
  writeFileSync(trabalho, JSON.stringify({ ...JSON.parse(readFileSync(join(GRAFICOS, "figuras-e-tabelas.apud"), "utf8")), nome: DO_FIM }));
  await abrir(DO_FIM);
  const ajustes = () => JSON.parse(readFileSync(trabalho, "utf8")).ajustes.ABNT ?? {};
  const ajustesAte = (oQue, certo) => ate(oQue, () => certo(ajustes()), 15_000).then(() => conferir(oQue, true), () => conferir(oQue, false, JSON.stringify(ajustes())));
  const emOrdem = (v) => (Array.isArray(v) ? v.map(emOrdem) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, emOrdem(v[k])])) : v);
  const oTexto = () => JSON.stringify(emOrdem([documento().blocos, documento().imagens.map((i) => i.id), documento().referencias.map((r) => r.id)]));
  const deAntes = oTexto();
  const pdfNoTexto = await exportar("PDF", join(FOTOS, "Figuras e tabelas no texto.pdf"));
  await teclar(T.ctrl, T.virgula);
  await clicarEm(botao("Ilustrações", NA_JANELA));
  await espera(500);
  await clicarEm(`${NA_JANELA}.querySelector('[data-lugar="ilustracoes.figura/lugar no trabalho"] input')`);
  await clicarEm(`[...document.querySelectorAll("[role=option]")].find((o) => o.offsetWidth && o.textContent.trim() === "no fim do trabalho")`);
  await pagina(`void ${NA_JANELA}.querySelector('[data-lugar="ilustracoes.tabela/lugar no trabalho"]').scrollIntoView({ block: "center" })`);
  await espera(500);
  await clicarEm(`[...${NA_JANELA}.querySelectorAll('[data-lugar="ilustracoes.tabela/lugar no trabalho"] [role=radio]')].at(-1)`);
  await foto("7-no-fim-do-trabalho");
  await teclar(T.esc);
  await ajustesAte("as duas escolhas no arquivo", (a) => Object.values(a).filter((v) => v === "no fim do trabalho").length === 2);
  const pdfNoFim = await exportar("PDF", join(FOTOS, "Figuras e tabelas no fim.pdf"));
  conferir("no fim, cada uma na sua página", paginas(pdfNoTexto) === 6 && paginas(pdfNoFim) === 8, `${paginas(pdfNoTexto)} e ${paginas(pdfNoFim)}`);
  const wordNoFim = await exportar("Word", join(FOTOS, "Figuras e tabelas no fim.docx"));
  conferir("no Word, as quatro imagens", new Set(wordNoFim.match(/word\/media\/\w+\.png/g) ?? []).size === 4);
  await teclar(T.ctrl, T.virgula);
  await clicarEm(botao("O que mudou", NA_JANELA));
  await espera(500);
  for (const dela of ["Figura", "Tabela"]) {
    await clicarEm(botao(`Voltar ao modelo: ${dela} · Lugar no trabalho`, NA_JANELA));
    await espera(500);
  }
  await teclar(T.esc);
  await ajustesAte("“Voltar ao modelo” tira as duas do arquivo", (a) => !Object.keys(a).length);
  conferir("o texto, as imagens e as obras ficam como eram", oTexto() === deAntes);
  const pdfDeVolta = await exportar("PDF", join(FOTOS, "Figuras e tabelas de volta no texto.pdf"));
  conferir("de volta no texto, as páginas de antes", paginas(pdfDeVolta) === paginas(pdfNoTexto), String(paginas(pdfDeVolta)));
  await fechar();

  // R27o-8: o segundo bloco oferece uma lista em cada um, o Enter no Resumo abre outra parte, e a página sai sem número (duas-listas.apud).
  passo("Uma lista em cada bloco, o resumo em partes e a página sem número");
  trabalho = join(raiz, `${DAS_LISTAS}.apud`);
  writeFileSync(trabalho, readFileSync(join(GRAFICOS, "duas-listas.apud")));
  await abrir(DAS_LISTAS);
  const umaSo = await exportar("PDF", join(FOTOS, "Uma lista so.pdf"));
  const listas = `[...document.querySelectorAll("[data-lista-corpo]")].map((l) => l.textContent)`;
  await pagina(`void document.querySelectorAll("[data-lista-corpo]")[1].scrollIntoView({ block: "center" })`);
  await espera(500);
  conferir("o segundo bloco diz que a lista já saiu", (await pagina(listas))[1].includes("já saiu"));
  await clicarEm(botao("Fazer uma lista em cada bloco"));
  const nasDuas = await ate("as duas listas", async () => { const l = await pagina(listas); return l[1].includes("COUTO") && l; }, 15_000).catch(() => pagina(listas));
  conferir("cada bloco com as obras dele", nasDuas[0].includes("NERY") && !nasDuas[0].includes("COUTO") && nasDuas[1].includes("COUTO") && !nasDuas[1].includes("PINTO"), nasDuas.join(" | ").slice(0, 400));
  await foto("8-uma-lista-em-cada-bloco");
  await ajustesAte("a escolha no arquivo", (a) => a["Lista de referências › listas"] === "uma em cada bloco de lista");
  await pagina(`void document.querySelector('.ab-recolher[aria-expanded="false"]')?.click()`);
  const RESUMO = `[...document.querySelectorAll("[contenteditable=true]")].find((e) => e.textContent.startsWith("Objetivo"))`;
  await ate("o Resumo na tela", () => pagina(`!!${RESUMO}`));
  await pagina(`void ${RESUMO}.scrollIntoView({ block: "center" })`);
  await espera(600);
  await clicarEm(`[...${RESUMO}.querySelectorAll("p")].at(-1)`);
  await teclar(T.ctrl, T.fim);
  await teclar(T.enter);
  await escrever("Quarta parte.");
  const partes = () => documento().blocos.find((b) => b.tipo === "resumo").paragrafos.map((p) => p.map((t) => t.texto).join(""));
  conferir("o Enter no Resumo abre a quarta parte", await ate("o arquivo", () => partes().length === 4 && partes()[3] === "Quarta parte.", 15_000).catch(() => false), JSON.stringify(partes()).slice(0, 400));
  await foto("9-resumo-em-partes");
  await teclar(T.ctrl, T.virgula);
  await clicarEm(botao("Página e texto", NA_JANELA));
  await espera(500);
  const POSICAO = `${NA_JANELA}.querySelector('[data-lugar="pagina.numero/posição"] input')`;
  await pagina(`void ${POSICAO}.scrollIntoView({ block: "center" })`);
  await espera(400);
  await clicarEm(POSICAO);
  await clicarEm(`[...document.querySelectorAll("[role=option]")].find((o) => o.offsetWidth && o.textContent.trim() === "nenhum")`);
  await foto("10-sem-numero-de-pagina");
  await teclar(T.esc);
  await ajustesAte("“nenhum” no arquivo", (a) => a["Página › Número da página › posição"] === "nenhum");
  const asDuas = await exportar("PDF", join(FOTOS, "Uma lista em cada bloco.pdf"));
  await exportar("Word", join(FOTOS, "Uma lista em cada bloco.docx"));
  conferir("os dois PDFs com duas páginas", paginas(umaSo) === 2 && paginas(asDuas) === 2, `${paginas(umaSo)} e ${paginas(asDuas)}`);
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
