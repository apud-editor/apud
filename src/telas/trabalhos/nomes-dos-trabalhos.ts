// O nome de um trabalho e o nome do arquivo dele (R14d): quando dois nomes são o mesmo, e qual é o primeiro número livre.
// As regras do nome do arquivo são as do Rust (src-tauri/arquivos, `nome_de_arquivo_com`), que continua mandando: aqui elas
// servem para o nome da tela e o do arquivo saírem com o mesmo número.

import { nomeSemCaracteresProibidos } from "../../arquivos/armazenamento";

const FIM = ".apud";
/** O nome do arquivo é cortado aqui (o mesmo limite do Rust). */
const LETRAS_NO_ARQUIVO = 120;

/** Sem espaços nas pontas nem repetidos. */
export const nomeArrumado = (nome: string): string => nome.replace(/\s+/g, " ").trim();

const chave = (nome: string): string => nomeArrumado(nome).normalize("NFC").toLocaleLowerCase("pt-BR");

/** O mesmo nome para a pessoa e para o Windows: maiúsculas e espaços a mais não contam (os acentos, sim). */
export const mesmoNome = (a: string, b: string): boolean => chave(a) === chave(b);

/** "TCC" vira "TCC.apud", sem o que o Windows não aceita. */
export function arquivoDoNome(nome: string): string {
  let base = nomeSemCaracteresProibidos(nome);
  const letras = [...base];
  if (letras.length > LETRAS_NO_ARQUIVO) base = letras.slice(0, LETRAS_NO_ARQUIVO).join("").replace(/[. ]+$/, "");
  if (!base) base = "Trabalho sem título";
  else if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base)) base = `Trabalho sem título ${base}`;
  return base + FIM;
}

/** O nome de um arquivo da pasta, sem ".apud". */
export const semOFim = (arquivo: string): string => (arquivo.endsWith(FIM) ? arquivo.slice(0, -FIM.length) : arquivo);

/**
 * "TCC (2)", ou o primeiro número livre: não pode ser o nome de outro trabalho nem o arquivo de outro. Um nome que já termina
 * num número ("TCC (2)") continua a conta dele ("TCC (3)"); um ano entre parênteses é parte do nome.
 */
export function nomeLivre(nome: string, nomes: readonly string[], arquivos: readonly string[]): string {
  const limpo = nomeArrumado(nome);
  const achado = /^(.+) \((\d{1,2})\)$/.exec(limpo);
  const base = achado && Number(achado[2]) >= 2 ? achado[1] : limpo;
  const usados = new Set(nomes.map(chave));
  const ocupados = new Set(arquivos.map(chave));
  for (let n = base === limpo ? 2 : Number(achado![2]) + 1; ; n++) {
    const numero = ` (${n})`;
    // Um nome comprido é encurtado antes do número: cortado depois, o arquivo perderia o número.
    const letras = [...base];
    const curto = letras.length + numero.length > LETRAS_NO_ARQUIVO ? letras.slice(0, LETRAS_NO_ARQUIVO - numero.length).join("").trimEnd() : base;
    const candidato = curto + numero;
    if (!usados.has(chave(candidato)) && !ocupados.has(chave(arquivoDoNome(candidato)))) return candidato;
  }
}
