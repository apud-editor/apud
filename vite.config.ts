/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

// A versão do programa (a do package.json, igual à do tauri.conf.json e do Cargo.toml: um teste confere) e o número do
// instalador, que o GitHub dá ao montar (APUD_INSTALADOR, no .github/workflows/instalador-windows.yml): a janela
// "Sobre o Apud" mostra os dois (R9d, W27).
const versao: string = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;

// A interface do Apud é uma página web comum. O Tauri a coloca dentro de uma
// janela de programa; o mesmo código também roda no navegador (modo de prévia).
export default defineConfig({
  plugins: [react()],
  define: {
    __VERSAO_DO_APUD__: JSON.stringify(versao),
    __INSTALADOR_DO_APUD__: JSON.stringify(process.env.APUD_INSTALADOR ?? ""),
  },
  clearScreen: false,
  // O programa roda no computador, sem baixar nada pela internet: um arquivo
  // grande de interface não atrasa nada, então o aviso de tamanho fica mais alto.
  build: {
    chunkSizeWarningLimit: 2000,
    // Duas janelas, duas entradas (R15e): o programa e o pop-up "Anotar lendo", que não carrega o resto.
    rollupOptions: { input: ["index.html", "anotar-lendo.html"] },
  },
  // O motor de PDF roda num "worker" (separado da tela), no formato moderno de módulos.
  worker: { format: "es" },
  // O decodificador do catálogo de estilos (brotli-dec-wasm) acha o arquivo .wasm dele ao lado do
  // próprio código; empacotado antes pelo servidor de prévia, o arquivo não vem junto.
  optimizeDeps: { exclude: ["brotli-dec-wasm"] },
  server: {
    port: 1420,
    strictPort: true,
  },
  // Os testes do Word, do PDF e do trazer levam de 1 a 3 s sozinhos e passavam dos 5 s do vitest com a máquina
  // ocupada (o GitHub tem menos processador): falhas falsas (R0c-1; A-A2 = B-6.5). Os arquivos que pedem mais
  // (vi.setConfig) continuam com o deles.
  test: { testTimeout: 30_000 },
});
