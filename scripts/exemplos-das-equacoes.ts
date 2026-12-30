// Os exemplos com equações dos testes da R27b: como outros programas as gravam, e o Apud as lê.
//
// - testes/docx/equacoes-do-pandoc.docx e testes/odt/equacoes-do-pandoc.odt: o Pandoc, a partir de um texto em Markdown;
// - testes/odt/equacoes.odt: o LibreOffice, a partir das fórmulas escritas no jeito dele (o StarMath), uma por parágrafo. Ele abre e
//   salva, e o arquivo que fica é o dele. (O que ele importa de outro programa não serve de exemplo: ele mesmo estraga a equação,
//   trocando o sinal que fecha e juntando as linhas da conta.)
//
// Precisa do Pandoc e do LibreOffice com o módulo de fórmulas (`libreoffice-math`). Para gravar de novo:
// `npx tsx scripts/exemplos-das-equacoes.ts`.

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strToU8, zipSync } from "fflate";

const RAIZ = process.cwd();
const MARKDOWN = String.raw`# A energia $E = mc^2$

A massa $m_0$ e a energia $E=mc^2$, em $\mathbb{R}^3$, com $f'(x)\neq 0$.[^1]

$$\int_0^{\infty} e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}$$

$$\begin{aligned} a &= b + c \\ &= d \end{aligned}$$

$$|x| = \begin{cases} x & \text{se } x \geq 0 \\ -x & \text{se } x < 0 \end{cases}$$

Uma matriz: $$A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}$$ e o texto segue.

- item com $\alpha$

| grandeza | valor |
|----------|-------|
| $v$      | 3     |

[^1]: Com $\lim_{x\to 0} \frac{\sin x}{x} = 1$ na nota.
`;

const DO_LIBREOFFICE = [
  "int from{0} to{infinity} e^{-x^2} dx = {sqrt{%pi}} over 2",
  'abs{x} = left lbrace stack{x " se " x >= 0 # -x " se " x < 0} right none',
  "{lim from{x toward 0} {sin x} over x} = 1",
  "A = left ( matrix{1 # 2 ## 3 # 4} right )",
  "setR^3 in %alpha_1 cdot vec v",
  "{a} = b newline {} = c",
  "sum from{i=1} to n a_i <> 0,5",
  "nroot{3}{x} + overline{AB} times widehat{ABC}",
  'ital "seno" + bold x + func f(x) = {partial f} over {partial x}',
];
const xmlDe = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Um .odt com as fórmulas só no jeito do LibreOffice: o desenho e o MathML, é ele quem faz ao abrir. */
function odtDeFormulas(formulas: readonly string[]): Uint8Array {
  const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:xlink="http://www.w3.org/1999/xlink"';
  const cabeca = '<?xml version="1.0" encoding="UTF-8"?>';
  const item = (caminho: string, tipo: string) => `<manifest:file-entry manifest:full-path="${caminho}" manifest:media-type="${tipo}"/>`;
  const quadro = (i: number) => `<draw:frame text:anchor-type="as-char"><draw:object xlink:href="./Object ${i}" xlink:type="simple"/></draw:frame>`;
  const corpo = formulas.map((_f, i) => `<text:p>${quadro(i)}</text:p>`).join("");
  return zipSync({
    mimetype: [strToU8("application/vnd.oasis.opendocument.text"), { level: 0 }],
    ...Object.fromEntries(formulas.map((f, i) => [`Object ${i}/content.xml`, strToU8(`${cabeca}<math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>x</mi></mrow><annotation encoding="StarMath 5.0">${xmlDe(f)}</annotation></semantics></math>`)])),
    "content.xml": strToU8(`${cabeca}<office:document-content ${NS} office:version="1.3"><office:body><office:text>${corpo}</office:text></office:body></office:document-content>`),
    "META-INF/manifest.xml": strToU8(
      `${cabeca}<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">${item("/", "application/vnd.oasis.opendocument.text")}${item("content.xml", "text/xml")}` +
        `${formulas.map((_f, i) => item(`Object ${i}/`, "application/vnd.oasis.opendocument.formula") + item(`Object ${i}/content.xml`, "text/xml")).join("")}</manifest:manifest>`,
    ),
  });
}

const temporaria = mkdtempSync(join(tmpdir(), "apud-equacoes-"));
const gravar = (de: string, ...para: string[]) => {
  copyFileSync(join(temporaria, de), join(RAIZ, "testes", ...para));
  console.log(`gravado: ${["testes", ...para].join("/")}`);
};
try {
  writeFileSync(join(temporaria, "equacoes.md"), MARKDOWN);
  for (const f of ["docx", "odt"]) execFileSync("pandoc", ["equacoes.md", "-o", `equacoes.${f}`], { cwd: temporaria, stdio: "inherit" });
  gravar("equacoes.docx", "docx", "equacoes-do-pandoc.docx");
  gravar("equacoes.odt", "odt", "equacoes-do-pandoc.odt");
  const perfil = `-env:UserInstallation=file://${join(temporaria, "perfil")}`;
  writeFileSync(join(temporaria, "do-libreoffice.odt"), odtDeFormulas(DO_LIBREOFFICE));
  execFileSync("soffice", [perfil, "--headless", "--convert-to", "odt", "--outdir", join(temporaria, "salvo"), join(temporaria, "do-libreoffice.odt")], { stdio: "inherit" });
  gravar("salvo/do-libreoffice.odt", "odt", "equacoes.odt");
} finally {
  rmSync(temporaria, { recursive: true, force: true });
}
