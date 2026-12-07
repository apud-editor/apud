/**
 * O endereço de um .wasm na forma que o carregador do wasm (o código que o
 * wasm-bindgen gera para o compilador e o renderizador do Typst) espera: um
 * objeto simples, { module_or_path }. O typst.ts repassa ao carregador o que o
 * getModule devolve; o endereço sozinho é a forma antiga, e o carregador avisa
 * no console ("using deprecated parameters for the initialization function").
 * O tipo do typst.ts ainda não prevê o objeto: daí a conversão.
 */
export const doEndereco = (endereco: string) => ({ module_or_path: endereco }) as unknown as WebAssembly.Module;
