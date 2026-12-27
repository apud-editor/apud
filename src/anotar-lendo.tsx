// A entrada do pop-up "Anotar lendo" (R15e), a segunda janela do programa. É leve de propósito: não abre a Biblioteca, os trabalhos
// nem as anotações, não vigia o fechar, não procura atualização e não ouve o duplo clique num .apud. Quem tem os dados e grava é a
// janela principal; aqui se pergunta a ela (src/anotacoes/lendo/conversa.ts). O teste de src/anotacoes/lendo/entrada.test.ts
// guarda isso.

import ReactDOM from "react-dom/client";
import { abrirOCanal, noPrograma } from "./anotacoes/lendo/canal";
import { janelaDoNavegador, janelaDoPrograma } from "./anotacoes/lendo/janela";
import { BarreiraDoPopUp } from "./anotacoes/lendo/BarreiraDoPopUp";
import { PopUp } from "./anotacoes/lendo/PopUp";
import { segurarAsTeclasDoNavegador } from "./janela/teclas-do-navegador";
import { DicasDoApp } from "./pecas/DicaDoMouse";
import { acompanharAOutraJanela, aplicarAparenciaInicial } from "./tema/entre-janelas";
import "./tema/tema.css";
import "./tema/mais-contraste.css";
import "./marca/abelha.css";
import "./estilo/indice.css";

aplicarAparenciaInicial();
acompanharAOutraJanela();
// O F5 levaria embora o que está escrito no cartão (R24).
segurarAsTeclasDoNavegador();

// O menu do botão direito é o do navegador: só serve onde se escreve.
window.addEventListener("contextmenu", (e) => {
  if (!(e.target instanceof HTMLElement) || !e.target.closest("[contenteditable='true'], input")) e.preventDefault();
});

const canal = abrirOCanal("pop-up");
const janela = noPrograma() ? janelaDoPrograma() : janelaDoNavegador();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <BarreiraDoPopUp>
      <PopUp canal={canal} janela={janela} />
    </BarreiraDoPopUp>
    <DicasDoApp />
  </>,
);
