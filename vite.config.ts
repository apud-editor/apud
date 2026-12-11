/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A interface do Apud é uma página web comum. O Tauri a coloca dentro de uma
// janela de programa; o mesmo código também roda no navegador (modo de prévia).
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  // O programa roda no computador, sem baixar nada pela internet: um arquivo
  // grande de interface não atrasa nada, então o aviso de tamanho fica mais alto.
  build: { chunkSizeWarningLimit: 2000 },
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
