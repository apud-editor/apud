import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { aplicarTemaInicial } from "./tema/tema";
import { aplicarCorretorInicial } from "./tema/corretor";
import { aplicarMovimentoInicial } from "./tema/movimento";
import { aplicarTextoNaTelaInicial } from "./tema/texto-na-tela";
import { aplicarContrasteInicial } from "./tema/mais-contraste";
import "./tema/tema.css";
import "./tema/mais-contraste.css";
import "./marca/marca.css";
import "./marca/abelha.css";
import "./estilo/indice.css";
import { cuidarDoArrastar, cuidarDoSoltar } from "./janela/arrastar-arquivos";
import { segurarAsTeclasDoNavegador } from "./janela/teclas-do-navegador";
import { ligarABuscaDaTela } from "./telas/busca-da-tela";
import { recusarOZoomDoNavegador } from "./janela/zoom-do-navegador";

// Põe o tema antes da primeira tela, para não piscar branco no tema escuro.
aplicarTemaInicial();
aplicarCorretorInicial();
aplicarMovimentoInicial();
aplicarTextoNaTelaInicial();
aplicarContrasteInicial();

recusarOZoomDoNavegador();
// A busca vem antes: quem segura as teclas marca o Ctrl+F como atendido.
ligarABuscaDaTela();
segurarAsTeclasDoNavegador();

// Onde um arquivo arrastado pode cair (src/janela/arrastar-arquivos.ts).
window.addEventListener("dragover", (e) => cuidarDoArrastar(e, document));
window.addEventListener("drop", cuidarDoSoltar);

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
