// A prova de importar, exportar e criar um fichamento num Windows de verdade (R15f). Roda no check "Instalador Windows", em cada pull
// request, com o programa montado; as mãos dela são scripts/prova-das-anotacoes.ps1.
// ATENÇÃO: afasta a pasta dos trabalhos de quem está no computador e abre o programa nela. Não rode no computador de ninguém.
//
//   node scripts/prova-das-anotacoes.mjs caminho\do\apud.exe [pasta das fotos]
//
// Segue os passos da pendência 88 e olha o que ficou NO DISCO, e não na tela: o que entra, a cópia de antes, o "Desfazer", o mesmo
// arquivo de volta, um arquivo preso por outro programa, fechar e abrir, e um segundo computador vazio.
// Não prova: um arquivo que o Notion exportou de verdade (o daqui imita o formato dele) nem o Word abrindo (quem confere o .docx é o
// conferidor da Microsoft, mais exigente que ele, mas que não é ele).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { abrirOPrograma, ate, depoisDaAbertura, entrar, espera, paginasAbertas } from "./programa-no-windows.mjs";

const [exe, pastaDasFotos = "fotos-das-anotacoes"] = process.argv.slice(2);
if (!exe || process.platform !== "win32") throw new Error("uso, só no Windows de provas: node scripts/prova-das-anotacoes.mjs <apud.exe> [pasta das fotos]");
const FOTOS = resolve(pastaDasFotos);
const EXEMPLO = join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "anotacoes-versao-1.apudnotas");
let falhas = 0;
const conferir = (oQue, certo, mais = "") => {
  if (!certo) falhas++;
  console.log(`  ${certo ? "ok     " : "FALHOU "} ${oQue}${mais && !certo ? `  (${mais})` : ""}`);
};
const passo = (nome) => console.log(`\n== ${nome}`);

// ---- as mãos ----

const ajudante = spawn("pwsh", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(import.meta.dirname, "prova-das-anotacoes.ps1")], { stdio: ["pipe", "pipe", "inherit"] });
const esperando = [];
const pronto = new Promise((r) => esperando.push(r));
createInterface({ input: ajudante.stdout }).on("line", (l) => esperando.shift()?.(l));
const pedir = (ordem, dados = {}) =>
  new Promise((certo, errado) => {
    esperando.push((l) => {
      const v = JSON.parse(l);
      if (v?.erro) errado(new Error(`${ordem}: ${v.erro}`));
      else certo(v);
    });
    ajudante.stdin.write(`${JSON.stringify({ ordem, processo: programa?.processo.pid, ...dados })}\n`);
  });

/** O conferidor de .docx da Microsoft (Open XML SDK, licença MIT), preso à versão e ao conteúdo. Só a prova o usa: não vai no programa. */
const CONFERIDOR = {
  "DocumentFormat.OpenXml": "53a74167552d886f0e312540db12c86a6133a83bd698795f3be6e25fc091b9e7",
  "DocumentFormat.OpenXml.Framework": "5f539f1602b642198ec6ed3ec567eac3fff62309f6ec65e28db2751a488ec30d",
};
async function trazerOConferidor() {
  const pasta = mkdtempSync(join(tmpdir(), "conferidor-"));
  for (const [nome, soma] of Object.entries(CONFERIDOR)) {
    const n = nome.toLowerCase();
    const bytes = new Uint8Array(await (await fetch(`https://api.nuget.org/v3-flatcontainer/${n}/3.3.0/${n}.3.3.0.nupkg`)).arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== soma) throw new Error(`o ${nome} que veio não é o esperado`);
    writeFileSync(join(pasta, `${nome}.dll`), unzipSync(bytes)[`lib/net8.0/${nome}.dll`]);
  }
  return pasta;
}

// ---- o programa ----

let programa = null;
let pagina = null;
async function abrir() {
  await ate("o programa de antes sair", async () => !(await paginasAbertas().then((p) => p.length, () => 0)));
  programa = abrirOPrograma(exe);
  pagina = await entrar((u) => !u.includes("anotar-lendo"));
  await depoisDaAbertura(pagina);
  await clicar("Anotações");
  await ate("a aba Anotações", () => pagina(`!!document.querySelector(".an-item") || document.body.innerText.includes("Nenhuma anotação ainda")`));
}
/** Pelo X da janela, como a pessoa: fechar espera o que falta gravar. */
async function fechar() {
  await pedir("fechar");
  await Promise.race([programa.fechou, espera(20_000).then(() => Promise.reject(new Error("o programa não fechou")))]);
  programa.acabar();
}
/** Um clique de verdade no meio do botão, da linha de menu ou da página da lista com esse nome. */
async function clicar(nome, dentroDe = "body") {
  const onde = await ate(`o botão “${nome}”`, () =>
    pagina(`(() => {
      const raizes = [...document.querySelectorAll(${JSON.stringify(dentroDe)})];
      const b = raizes.flatMap((r) => [...r.querySelectorAll("button, [role^=menuitem], [role=tab], [role=radio]")]).find((b) => {
        const nomes = [b.getAttribute("aria-label"), b.textContent, ...(b.getAttribute("aria-labelledby") ?? "").split(" ").map((i) => document.getElementById(i)?.textContent)];
        return !b.closest("[inert]") && !b.disabled && b.getAttribute("aria-disabled") !== "true" && b.offsetWidth && nomes.some((n) => n?.trim().startsWith(${JSON.stringify(nome)}));
      });
      if (!b) return null;
      b.scrollIntoView({ block: "nearest" });
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    })()`),
  );
  await espera(150);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await pagina.mandar("Input.dispatchMouseEvent", { type, x: onde[0], y: onde[1], button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  await espera(250);
}
const aviso = () => pagina(`document.querySelector(".ap-aviso:not([data-espera])")?.textContent ?? ""`);
/** Espera o aviso que diz isto e devolve a frase. */
const dizem = async (parte) => {
  let frase = "";
  await ate(`o aviso “${parte}”`, async () => (frase = await aviso()).includes(parte)).catch((e) => {
    throw new Error(`${e.message}; o que havia: “${frase}”`);
  });
  conferir(`o aviso diz “${parte}”`, true);
  return frase;
};
const fecharOAviso = async () => {
  await pagina(`document.querySelector(".ap-aviso button:last-of-type")?.click()`);
  await espera(400);
};
const foto = (nome) => pedir("foto", { caminho: join(FOTOS, `${nome}.png`) });

const importar = async (caminhos, mais = {}) => {
  if (await pagina(`document.body.innerText.includes("Nenhuma anotação ainda")`)) await clicar("Importar…");
  else {
    await clicar("Mais opções das anotações");
    await clicar("Importar…", "[role=menu]");
  }
  return pedir("arquivo", { caminho: caminhos.length > 1 ? caminhos.map((c) => `"${c}"`).join(" ") : caminhos[0], ...mais });
};
const exportarTudo = async (caminho) => {
  await clicar("Mais opções das anotações");
  await clicar("Exportar tudo…", "[role=menu]");
  const janela = await pedir("arquivo", { caminho });
  await ate("o arquivo exportado", () => existsSync(caminho));
  await dizem("Anotações salvas");
  return janela;
};

// ---- o disco ----

let raiz = "";
const pastaDasPaginas = () => join(raiz, "Arquivos do Apud", "Anotações");
const arquivosDe = (pasta) => (existsSync(pasta) ? readdirSync(pasta).filter((n) => statSync(join(pasta, n)).isFile() && !n.startsWith(".")) : []);
const noDisco = () => Object.fromEntries(arquivosDe(pastaDasPaginas()).map((n) => [n, readFileSync(join(pastaDasPaginas(), n), "utf8")]));
/** O que as páginas dizem, sem a hora em que mudaram nem a ordem em que os dados de cada bloco foram escritos (a que chega vem na do leitor). */
const naOrdem = (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
const oQueDizem = (d) => JSON.stringify(Object.keys(d).sort().map((n) => [n, { ...JSON.parse(d[n]), mudadaEm: "" }]), naOrdem);
const paginas = () => Object.values(noDisco()).map((t) => JSON.parse(t)).filter((p) => p.dono);
const textoDe = (b) => (b.trecho ?? b.texto ?? []).map((t) => t.texto).join("");
const daObra = (titulo) => paginas().find((p) => p.dono.obra?.nome.titulo === titulo);
/** A gravação espera uma pausa curta: a página já mudou na tela, e o disco a segue. */
const noDiscoAte = (oQue, f) => ate(oQue, () => f(), 10_000).then(() => conferir(oQue, true), () => conferir(oQue, false));

const CODIGO = "0123456789abcdef0123456789abcdef";
const DO_NOTION = `# SILVA, Ana. Relatório da missão. Brasília, 2019.

> Primeiro trecho citado, num parágrafo só. (p. 12)
> 

> […] segundo trecho, com as linhas
quebradas que vieram do PDF e que
o Notion guardou assim
> 

- [ ] Conferir a página deste trecho
`;

async function prova() {
  await pronto;
  mkdirSync(FOTOS, { recursive: true });
  const documentos = await pedir("documentos");
  raiz = join(documentos, "Apud");
  if (existsSync(raiz)) renameSync(raiz, join(documentos, `Apud de antes da prova ${Date.now()}`));
  const fora = join(documentos, "Saída da prova (ação)");
  mkdirSync(fora, { recursive: true });
  const em = (nome) => join(fora, nome);
  writeFileSync(em("Exportação do Notion.zip"), zipSync({ "ExportBlock-Part-1.zip": zipSync({ [`SILVA, Ana Relatório da missão ${CODIGO}.md`]: strToU8(DO_NOTION) }) }));
  writeFileSync(em("Solta, sem obra.md"), "# Ideias soltas da prova\n\nComeçar pela praça às seis da tarde.\n");
  writeFileSync(em("estragado.zip"), "PK\u0003\u0004 isto não é um zip");
  await abrir();

  passo("A tela de abertura, com o crédito que a licença do citeproc-js pede");
  await pagina.mandar("Page.reload", {});
  const credito = await ate("a tela de abertura", () => pagina(`document.querySelector(".mk-abrindo") && document.querySelector(".sb-abertura")?.textContent`));
  const comecou = Date.now();
  await foto("0-abertura");
  await depoisDaAbertura(pagina);
  const durou = Date.now() - comecou;
  conferir("o crédito está inteiro", ["(c) Frank Bennett", "citeproc-js implements the Citation Style Language", "citationstyles.org"].every((t) => credito.includes(t)), credito);
  conferir("fica uns 3 s e sai sozinha", durou > 2300 && durou < 6000, `${durou} ms`);
  conferir("a tela de início não tem barra embaixo", await pagina(`!document.querySelector("footer")`));
  await clicar("Anotações");

  passo("A barra de rolagem do Apud (R19a)");
  // No WebView2, um `scrollbar-width` ou `scrollbar-color` esquecido desliga a barra do programa e volta a do Windows.
  const larguraDaBarra = await pagina(`(() => {
    const d = document.createElement("div");
    d.style.cssText = "position:fixed;width:100px;height:100px;overflow:scroll";
    document.body.append(d);
    const largura = d.offsetWidth - d.clientWidth;
    d.remove();
    return largura;
  })()`);
  conferir("a barra de rolagem tem os 12 px dela, e não os do Windows", larguraDaBarra === 12, `${larguraDaBarra} px`);
  await foto("0-a-barra-de-rolagem");

  passo("Num programa vazio, as anotações de outro computador");
  const janela = await importar([EXEMPLO], { foto: join(FOTOS, "1-abrir-do-windows.png") });
  console.log("  a janela do Windows:", JSON.stringify(janela));
  await dizem("Entraram 3 páginas");
  await noDiscoAte("as três páginas e as etiquetas estão no disco", () => paginas().length === 3 && existsSync(join(pastaDasPaginas(), "Etiquetas.apudetiquetas")));
  conferir("as obras entraram na Biblioteca", readFileSync(join(raiz, "Arquivos do Apud", "Biblioteca.apudbiblioteca"), "utf8").includes("Resolução sobre a consulta"));
  await foto("2-entrou");
  await fecharOAviso();

  passo("Exportar tudo, e o mesmo arquivo de volta");
  const salvar = await exportarTudo(em("Tudo, 1ª vez.apudnotas"));
  conferir("o nome sugerido é “Anotações do Apud (data)”", /^Anotações do Apud \(\d{4}-\d\d-\d\d\)(\.apudnotas)?$/.test(salvar.sugerido), salvar.sugerido);
  conferir("o aviso tem “Mostrar na pasta”", (await aviso()).includes("Mostrar na pasta"));
  // O exemplo é de um programa antigo e não muda; o exportado diz a versão de hoje da biblioteca. O resto é igual, letra por letra.
  const daBiblioteca = /VERSAO_DA_BIBLIOTECA = (\d+);/.exec(readFileSync(join(import.meta.dirname, "..", "src", "biblioteca", "arquivo.ts"), "utf8"))[1];
  const deOnde = readFileSync(EXEMPLO, "utf8").replace(/\r\n/g, "\n").replace(/"biblioteca": \d+/, `"biblioteca": ${daBiblioteca}`);
  conferir("o arquivo diz o mesmo que o de onde veio", readFileSync(em("Tudo, 1ª vez.apudnotas"), "utf8") === deOnde);
  await fecharOAviso();
  const antesDeVoltar = noDisco();
  await importar([em("Tudo, 1ª vez.apudnotas")]);
  await dizem("Não havia nada novo");
  conferir("nenhum arquivo mudou", JSON.stringify(noDisco()) === JSON.stringify(antesDeVoltar));
  await fecharOAviso();

  passo("O .zip do Notion, com outro dentro");
  const antes = noDisco();
  const arquivoDaObra = `${daObra("Relatório da missão").codigo}.apudanotacoes`;
  const copias = join(raiz, "Arquivos do Apud", "Cópias de segurança", "Anotações");
  await importar([em("Exportação do Notion.zip")]);
  await ate("a janela de importar", () => pagina(`!!document.querySelector(".ob-imp__linha")`));
  const linha = await pagina(`document.querySelector(".ob-imp__linha").textContent`);
  conferir("sugere a obra certa e conta as citações", /Silva, A\. \(2019a?\) · Relatório da missão/.test(linha) && linha.includes("2 citações"), linha);
  await foto("3-janela-de-importar");
  await clicar("Importar 1 página", "[role=dialog]");
  await dizem("em páginas que já existiam");
  await noDiscoAte("as duas citações estão no disco, sem linha quebrada, com a página no lugar", () => {
    const c = daObra("Relatório da missão").blocos.filter((b) => b.tipo === "citacao").slice(-2);
    return textoDe(c[0]) === "Primeiro trecho citado, num parágrafo só." && c[0].localizador?.valor === "12" && textoDe(c[1]) === "[…] segundo trecho, com as linhas quebradas que vieram do PDF e que o Notion guardou assim";
  });
  const doAntes = arquivosDe(copias).some((n) => n.startsWith(arquivoDaObra.replace(".apudanotacoes", "")) && readFileSync(join(copias, n), "utf8") === antes[arquivoDaObra]);
  conferir("a página como estava antes está nas cópias de segurança", doAntes, arquivosDe(copias).join(", "));
  await clicar("Desfazer", ".ap-aviso");
  await noDiscoAte("“Desfazer” deixa o disco dizendo o mesmo de antes", () => oQueDizem(noDisco()) === oQueDizem(antes));

  passo("Dois arquivos de uma vez, e um estragado");
  await importar([em("Exportação do Notion.zip"), em("Solta, sem obra.md")]);
  await clicar("Importar 2 páginas", "[role=dialog]");
  await dizem("Entra");
  await noDiscoAte("a solta virou uma página sem obra", () => paginas().some((p) => p.dono.titulo === "Ideias soltas da prova"));
  await fecharOAviso();
  const antesDoEstragado = noDisco();
  await importar([em("estragado.zip")]);
  await ate("o motivo", () => pagina(`document.querySelector("[role=dialog]")?.textContent.includes("o arquivo não parece um .zip inteiro")`));
  conferir("o .zip estragado diz o motivo", true);
  await clicar("Fechar", "[role=dialog]");
  conferir("e nada muda no disco", JSON.stringify(noDisco()) === JSON.stringify(antesDoEstragado));

  passo("Um arquivo preso por outro programa: tudo ou nada");
  writeFileSync(em("Mais uma.md"), "# SILVA, Ana. Relatório da missão. Brasília, 2019.\n\n> Um trecho que não pode entrar pela metade.\n");
  await pedir("prender", { caminho: join(pastaDasPaginas(), arquivoDaObra) });
  await importar([em("Mais uma.md"), em("Solta, sem obra.md")]);
  await ate("a janela de importar", () => pagina(`!!document.querySelector(".ob-imp__linha")`));
  // A solta já está nas anotações, e vem desmarcada: só a outra entraria.
  await clicar("Importar 1 página", "[role=dialog]");
  await ate("o motivo", async () => ((await pagina(`document.querySelector("[role=dialog]")?.textContent ?? ""`)) + (await aviso())).includes("Nada entrou"));
  conferir("diz que nada entrou", true);
  await foto("4-arquivo-preso");
  await pedir("soltar");
  await clicar("Cancelar", "[role=dialog]");
  if (await aviso()) await fecharOAviso();
  conferir("e nada mudou no disco", oQueDizem(noDisco()) === oQueDizem(antesDoEstragado));

  passo("Exportar a página em Word e em Markdown");
  await clicar("Silva", ".an-lista");
  await ate("a página da obra", () => pagina(`(document.querySelector(".an-titulo")?.value ?? document.querySelector(".an-titulo")?.textContent) === "Relatório da missão"`));
  await clicar("Mais opções da página");
  await clicar("Exportar em Word…", "[role=menu]");
  const word = await pedir("arquivo", { caminho: em("Página.docx") });
  conferir("o nome sugerido tem o título", word.sugerido.startsWith("Anotações - Relatório da missão"), word.sugerido);
  await dizem("salvo");
  await fecharOAviso();
  await clicar("Mais opções da página");
  await clicar("Exportar em Markdown…", "[role=menu]");
  await pedir("arquivo", { caminho: em("Página.md") });
  await dizem("salvo");
  await fecharOAviso();
  const md = readFileSync(em("Página.md"), "utf8");
  conferir("o Markdown tem a referência e os trechos com a página", md.startsWith("# Relatório da missão") && md.includes("Referência:") && md.includes("(p. 12)"), md.slice(0, 200));
  await importar([em("Página.md")]);
  await ate("a janela de importar", () => pagina(`!!document.querySelector(".ob-imp__linha")`));
  conferir("importado de volta, a janela diz que já está nas anotações", (await pagina(`document.querySelector("[role=dialog]").textContent`)).includes("já está nas anotações"));
  await clicar("Fechar", "[role=dialog]");

  passo("Criar o fichamento e exportar em Word");
  await clicar("Mais opções da página");
  await clicar("Criar fichamento…", "[role=menu]");
  await clicar("Criar", "[role=dialog]");
  await ate("o fichamento aberto", () => pagina(`document.querySelector(".ProseMirror")?.textContent.includes("Primeiro trecho citado")`));
  await espera(1500);
  await foto("5-fichamento");
  conferir("sem aviso ao abrir", !(await aviso()), await aviso());
  await clicar("Exportar…");
  await clicar("Word (.docx)", "[role=dialog]");
  await clicar("Salvar…", "[role=dialog]");
  const doFichamento = await pedir("arquivo", { caminho: em("Fichamento.docx") });
  conferir("o nome sugerido é o do fichamento", doFichamento.sugerido.startsWith("Fichamento"), doFichamento.sugerido);
  await ate("o Word do fichamento", () => existsSync(em("Fichamento.docx")));
  await espera(500);
  conferir("o trabalho está na pasta dos trabalhos", readdirSync(raiz).some((n) => n.startsWith("Fichamento") && n.endsWith(".apud")), readdirSync(raiz).join(", "));
  const conferidor = await trazerOConferidor();
  for (const [nome, tem] of [["Página.docx", ["Relatório da missão", "Primeiro trecho citado", "Comentário:"]], ["Fichamento.docx", ["Referência da obra", "Citações para guardar", "Primeiro trecho citado", "Sobre a p. 31"]]]) {
    const texto = strFromU8(unzipSync(readFileSync(em(nome)))["word/document.xml"]).replace(/<[^>]+>/g, "");
    const faltam = tem.filter((t) => !texto.includes(t));
    conferir(`${nome}: tem o que devia`, !faltam.length, `falta: ${faltam.join(", ")}`);
    const erros = await pedir("docx", { caminho: em(nome), conferidor });
    conferir(`${nome}: o conferidor da Microsoft não acha nenhum problema`, !erros.length, erros.join(" | "));
  }

  passo("Fechar e abrir");
  const aoFechar = noDisco();
  await fechar();
  await abrir();
  conferir("as páginas continuam na lista", (await pagina(`document.querySelectorAll(".an-item").length`)) === paginas().length);
  conferir("e no disco, como estavam", oQueDizem(noDisco()) === oQueDizem(aoFechar));
  await exportarTudo(em("Tudo, 2ª vez.apudnotas"));
  await fechar();

  passo("Um segundo computador, vazio");
  renameSync(raiz, join(documentos, `Apud do primeiro computador ${Date.now()}`));
  await abrir();
  conferir("começa sem nenhuma anotação", await pagina(`document.body.innerText.includes("Nenhuma anotação ainda")`));
  await importar([em("Tudo, 2ª vez.apudnotas")]);
  await dizem("Entraram 4 páginas");
  await noDiscoAte("as páginas estão no disco como eram", () => oQueDizem(noDisco()) === oQueDizem(aoFechar));
  await fecharOAviso();
  await exportarTudo(em("Tudo, do segundo.apudnotas"));
  conferir("exportar de lá dá o mesmo arquivo", readFileSync(em("Tudo, do segundo.apudnotas"), "utf8") === readFileSync(em("Tudo, 2ª vez.apudnotas"), "utf8"));
  await foto("6-segundo-computador");
  await fecharOAviso();

  // R17a: um nome com três pontos no meio (o Windows os aceita), e o trabalho que muda por fora enquanto está aberto (o OneDrive
  // trouxe o de outro computador).
  passo("Um trabalho que muda por fora");
  const NOME = "Memória... e esquecimento";
  const trabalho = join(raiz, `${NOME}.apud`);
  const deFora = JSON.stringify({ ...JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "arquivos", "exemplos", "trabalho-de-teste-versao-55.apud"), "utf8")), nome: NOME });
  writeFileSync(trabalho, deFora);
  await clicar("Trabalhos");
  await clicar(`${NOME},`);
  await ate("o texto do trabalho", () => pagina(`!!document.querySelector(".ProseMirror")`));
  const escrever = async (texto) => {
    await pagina(`document.querySelector(".ProseMirror").focus()`);
    await pagina.mandar("Input.insertText", { text: texto });
    await noDiscoAte(`“${texto}” está no arquivo`, () => readFileSync(trabalho, "utf8").includes(texto));
  };
  await escrever("PRIMEIRA");
  writeFileSync(trabalho, deFora);
  await escrever("SEGUNDA");
  await dizem("mudou fora do programa");
  await foto("7-mudou-por-fora");
  const doTrabalho = arquivosDe(join(raiz, "Arquivos do Apud", "Cópias de segurança"));
  conferir("o de fora, inteiro, está nas cópias de segurança", readFileSync(join(raiz, "Arquivos do Apud", "Cópias de segurança", `${NOME} (mudado por fora).apud`), "utf8") === deFora, doTrabalho.join(", "));
  // (A outra cópia dele, "(versão 55)", é a de sempre: o exemplo é de uma versão antiga, e ela se guarda antes da conversão.)
  conferir("e só uma vez", doTrabalho.filter((n) => n.startsWith(`${NOME} (mudado por fora`)).length === 1, doTrabalho.join(", "));

  // R22: a letra do LaTeX no programa montado, num Windows que não a tem: só pode ter vindo do próprio programa.
  passo("A Latin Modern no PDF, no PDF/A e no Word");
  if (await aviso()) await fecharOAviso();
  const doWindows = [join(process.env.WINDIR, "Fonts"), join(process.env.LOCALAPPDATA, "Microsoft", "Windows", "Fonts")].flatMap((d) => (existsSync(d) ? readdirSync(d) : []));
  conferir("este Windows não tem a letra", doWindows.length > 0 && !doWindows.some((n) => /^lm|latin ?modern/i.test(n)), `${doWindows.length} letras`);
  await clicar("Abrir a lista", ".md-barra .ap-campo--lista:has([aria-label='Letra'])");
  await clicar("Latin Modern", ".ap-menu");
  await noDiscoAte("a escolha está no arquivo do trabalho", () => readFileSync(trabalho, "utf8").includes('"Latin Modern"'));
  await clicar("Prévia", ".md-tira");
  await ate("a Prévia", () => pagina(`!!document.querySelector(".previa-paginas svg")`), 90_000);
  conferir("a Prévia não diz que falta a letra", !(await pagina(`document.querySelector(".previa").innerText`)).includes("Latin Modern"));
  await espera(1500);
  await foto("8-latin-modern-na-previa");
  const letrasDoPdf = (arquivo) => [...new Set([...readFileSync(arquivo).toString("latin1").matchAll(/\/BaseFont ?\/(?:[A-Z]{6}\+)?([^\s/>]+)/g)].map((m) => m[1].replace(/-Identity-H$/, "")))].sort();
  for (const [formato, arquivo] of [["PDF", "Latin Modern.pdf"], ["PDF/A", "Latin Modern (PDF-A).pdf"], ["Word (.docx)", "Latin Modern.docx"]]) {
    await clicar("Exportar…");
    await clicar(formato, "[role=dialog]");
    if (formato.startsWith("Word")) {
      // A lista dos avisos começa fechada, e este trabalho já tem outro: só a frase da letra prova que ela está lá.
      await pagina(`[...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent.includes("Sai simplificado"))?.click()`);
      await ate("o aviso de que o Word troca a letra", () => pagina(`document.querySelector("[role=dialog]").textContent.includes("A Latin Modern só aparece no Word")`));
    }
    await clicar("Salvar…", "[role=dialog]");
    await pedir("arquivo", { caminho: em(arquivo) });
    await ate(`o ${formato} exportado`, () => existsSync(em(arquivo)) && statSync(em(arquivo)).size > 0, 90_000);
    await dizem("salvo");
    await fecharOAviso();
    // A janela se fecha depois do aviso, quando o botão termina o movimento dele.
    await ate("a janela Exportar fechar", () => pagina(`!document.querySelector("[role=dialog]")`));
    if (arquivo.endsWith(".pdf")) {
      const letras = letrasDoPdf(em(arquivo));
      conferir(`${formato}: a letra de dentro é só a Latin Modern`, letras.includes("LMRoman10-Regular") && letras.includes("LMRoman10-Bold") && letras.every((l) => l.startsWith("LMRoman10-")), letras.join(", "));
    }
  }
  const tabelaDeLetras = strFromU8(unzipSync(readFileSync(em("Latin Modern.docx")))["word/fontTable.xml"]);
  conferir("Word: diz que a Times New Roman fica no lugar dela", tabelaDeLetras.includes('<w:font w:name="LM Roman 10"><w:altName w:val="Times New Roman"/>'), tabelaDeLetras.slice(-400));
  const errosDaLetra = await pedir("docx", { caminho: em("Latin Modern.docx"), conferidor });
  conferir("Word: o conferidor da Microsoft não acha nenhum problema", !errosDaLetra.length, errosDaLetra.join(" | "));

  // R21: a tela inicial no programa montado. A miniatura aparece, e arrastar para a pasta da coluna move o arquivo no disco.
  passo("A tela inicial");
  await clicar("Voltar para o início");
  await ate("a miniatura do trabalho", () => pagina(`!!document.querySelector(".tt-cartao__previa img, .tt-cartao__previa canvas")`), 90_000);
  conferir("a miniatura aparece", true);
  await clicar("Nova pasta");
  await ate("a janela da pasta", () => pagina(`!!document.querySelector("[role=dialog] input")`));
  await pagina.mandar("Input.insertText", { text: "Faculdade" });
  await clicar("Criar a pasta", "[role=dialog]");
  await ate("a pasta na coluna", () => pagina(`!!document.querySelector('.tt-pasta[data-destino="Faculdade"]')`));
  const meio = (seletor) =>
    pagina(`(() => { const r = document.querySelector(${JSON.stringify(seletor)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const mouse = (type, [x, y], buttons = 1) => pagina.mandar("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  const de = await meio(".tt-cartao__previa");
  const para = await meio('.tt-pasta[data-destino="Faculdade"]');
  await mouse("mouseMoved", de, 0);
  await mouse("mousePressed", de);
  for (let i = 1; i <= 10; i++) await mouse("mouseMoved", [de[0] + ((para[0] - de[0]) * i) / 10, de[1] + ((para[1] - de[1]) * i) / 10]);
  await espera(200);
  await foto("9-arrastando-para-a-pasta");
  await mouse("mouseReleased", para, 0);
  await noDiscoAte("o trabalho foi para a pasta, no disco", () => existsSync(join(raiz, "Faculdade", `${NOME}.apud`)) && !existsSync(trabalho));
  await foto("10-a-tela-inicial");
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
  console.error(await pagina?.(`document.body.innerText`).catch(String));
} finally {
  programa?.acabar();
  ajudante.kill();
}
process.exit(codigo);
