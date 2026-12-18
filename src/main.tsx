import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { aplicarTemaInicial } from "./tema/tema";
import { aplicarCorretorInicial } from "./tema/corretor";
import { aplicarMovimentoInicial } from "./tema/movimento";
import "./tema/tema.css";
import "./marca/marca.css";
import "./marca/abelha.css";
import "./estilo/indice.css";

// Põe o tema antes da primeira tela, para não piscar branco no tema escuro.
aplicarTemaInicial();
aplicarCorretorInicial();
aplicarMovimentoInicial();

// Um arquivo solto fora da galeria dos modelos não pode ser aberto pela janela do
// programa (ela navegaria para o arquivo e o Apud sumiria): o programa tem o
// arrastar de arquivos do sistema desligado (4b-2), e só recebem arquivos a galeria
// dos modelos e, na 5f-4b, a gaveta de referências e a Biblioteca do Painel (obras do Zotero).
const comArquivos = (e: DragEvent) => !!e.dataTransfer && [...e.dataTransfer.types].includes("Files");
window.addEventListener("dragover", (e) => {
  if (!comArquivos(e)) return;
  e.preventDefault();
  if (!document.querySelector(".galeria, .gaveta, .biblioteca-da-pessoa") && e.dataTransfer) e.dataTransfer.dropEffect = "none";
});
window.addEventListener("drop", (e) => {
  if (comArquivos(e)) e.preventDefault();
});

const raiz = ReactDOM.createRoot(document.getElementById("root") as HTMLElement);

// A galeria das peças comuns (R5e-1) é só para quem desenvolve: abre no `npm run dev`, em /#/galeria-das-pecas. No
// programa montado (npm run build) o `import.meta.env.DEV` vira `false` e este trecho inteiro, com a galeria, sai do pacote.
if (import.meta.env.DEV && window.location.hash === "#/galeria-das-pecas") {
  void import("./pecas/galeria/GaleriaDasPecas").then(({ default: GaleriaDasPecas }) => raiz.render(<GaleriaDasPecas />));
} else {
  raiz.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
