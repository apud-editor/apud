/** Um identificador novo: o começo, que diz do que ele é ("il-", "sec-", "eq-"), e oito letras e algarismos ao acaso. */
export function codigoNovo(comeco: string): string {
  const letras = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `${comeco}${[...bytes].map((b) => letras[b % letras.length]).join("")}`;
}
