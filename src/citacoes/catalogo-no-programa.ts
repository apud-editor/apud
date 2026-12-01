// O catálogo de estilos do Zotero como o programa o lê (parte 4b-4): os dois
// arquivos de public/catalogo, abertos só quando alguém procura um estilo, e o
// decodificador de brotli (brotli-dec-wasm, MIT ou Apache-2.0), que só é
// carregado junto. Os testes usam a mesma classe com os arquivos lidos do disco.

import { CatalogoDoZotero, type FonteDoCatalogo } from "./catalogo";

const endereco = (nome: string) => `${import.meta.env.BASE_URL}catalogo/${nome}`;

async function buscar(nome: string): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(endereco(nome));
  } catch {
    throw new Error("não consegui abrir o catálogo de estilos do Zotero");
  }
  if (!r.ok) throw new Error(`não consegui abrir o catálogo de estilos do Zotero (${nome}: ${r.status})`);
  return r;
}

const fonteDoPrograma: FonteDoCatalogo = {
  indice: async () => (await buscar("indice.json")).text(),
  pacote: async () => new Uint8Array(await (await buscar("estilos.bin")).arrayBuffer()),
  descomprimir: async (bytes) => (await (await import("brotli-dec-wasm")).default).decompress(bytes),
};

let aberto: Promise<CatalogoDoZotero> | null = null;

/** O catálogo do Apud: aberto na primeira vez, e o mesmo daí em diante. Um erro não fica guardado. */
export function catalogoDoApud(): Promise<CatalogoDoZotero> {
  if (!aberto) {
    aberto = CatalogoDoZotero.abrir(fonteDoPrograma);
    aberto.catch(() => (aberto = null));
  }
  return aberto;
}
