// Os arquivos que vêm ao lado de um texto (16c): as imagens que um Markdown aponta e o .bib das citações.
//
// Um .md não leva as imagens dentro: ele escreve o caminho delas ("imagens/figura-1.png"). Elas chegam de
// três jeitos: dentro de um .zip (o que o Apud exporta e o que o Notion exporta), escolhidas junto com o .md
// na janela de abrir, ou numa pasta que a pessoa aponta na conferência. Em todos, cada arquivo vira um
// `ArquivoDeApoio` com o caminho relativo e uma função que lê os bytes só quando alguém precisa (uma pasta
// inteira não é lida à toa).

export interface ArquivoDeApoio {
  /** O caminho, com `/`, relativo à pasta de onde veio o conjunto (o nome do arquivo, quando veio solto). */
  caminho: string;
  ler: () => Promise<Uint8Array>;
}

/** O caminho com `/`, sem `./` e com os `..` resolvidos; nulo quando ele sai da pasta de onde veio ("../../x"). */
export function normalizarCaminho(caminho: string): string | null {
  const partes: string[] = [];
  for (const p of caminho.replace(/\\/g, "/").split("/")) {
    if (p === "" || p === ".") continue;
    if (p === "..") {
      if (!partes.length) return null;
      partes.pop();
    } else partes.push(p);
  }
  return partes.join("/");
}

/** A pasta de um caminho ("Trabalho/texto.md" → "Trabalho"; "texto.md" → ""). */
export const pastaDoCaminho = (caminho: string): string => caminho.replace(/\\/g, "/").split("/").slice(0, -1).join("/");

/** O nome do arquivo de um caminho. */
export const nomeDoCaminho = (caminho: string): string => caminho.replace(/\\/g, "/").split("/").pop() ?? caminho;

/** O endereço como o Markdown o escreve (com `%20`, `?v=1`, `file:///`) em caminho de arquivo; nulo se aponta para a internet. */
export function caminhoDoEndereco(endereco: string): string | null {
  let e = endereco.trim().replace(/^<|>$/g, "");
  if (/^(https?:|ftp:|data:|blob:|\/\/)/i.test(e)) return null;
  e = e.replace(/^file:\/+/i, "").split(/[?#]/)[0];
  try {
    e = decodeURIComponent(e);
  } catch {
    // Um % solto: o endereço fica como está.
  }
  return e.replace(/\\/g, "/");
}

/**
 * O arquivo de apoio que o texto quer. Procura, nesta ordem: o caminho certo a partir da pasta do texto; o
 * apoio cujo caminho termina com o que o texto escreveu (a pasta escolhida na conferência fica acima do .md);
 * o único apoio com aquele nome. As letras maiúsculas e minúsculas não contam (o Windows não as diferencia).
 */
export function acharNoApoio(apoio: readonly ArquivoDeApoio[], pastaDoTexto: string, endereco: string): ArquivoDeApoio | null {
  const caminho = caminhoDoEndereco(endereco);
  if (!caminho) return null;
  const minusculo = (s: string) => s.toLowerCase();
  const pedido = normalizarCaminho(caminho);
  if (!pedido) return null;
  const completo = normalizarCaminho(`${pastaDoTexto}/${caminho}`);
  const sem = (c: string) => minusculo(c);
  if (completo !== null) {
    const exato = apoio.find((a) => sem(normalizarCaminho(a.caminho) ?? "") === sem(completo));
    if (exato) return exato;
  }
  const noFim = apoio.filter((a) => {
    const c = sem(normalizarCaminho(a.caminho) ?? "");
    return c === sem(pedido) || c.endsWith(`/${sem(pedido)}`);
  });
  if (noFim.length === 1) return noFim[0];
  if (noFim.length > 1) return noFim.find((a) => sem(pastaDoCaminho(a.caminho)) === sem(completo ? pastaDoCaminho(completo) : "")) ?? noFim[0];
  const nome = sem(nomeDoCaminho(pedido));
  const mesmoNome = apoio.filter((a) => sem(nomeDoCaminho(a.caminho)) === nome);
  return mesmoNome.length === 1 ? mesmoNome[0] : null;
}

/** Os arquivos escolhidos na janela (um por um, ou uma pasta inteira) como arquivos de apoio; cada um só é lido quando o texto pede. */
export function apoioDosArquivos(arquivos: readonly File[]): ArquivoDeApoio[] {
  return arquivos.map((f) => ({ caminho: f.webkitRelativePath || f.name, ler: async () => new Uint8Array(await f.arrayBuffer()) }));
}
