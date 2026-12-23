// "Anotar lendo" na janela principal (R15e): abrir o pop-up, atendê-lo, e o que ele pede às telas (abrir uma página, mostrar a
// anotação que acabou de chegar). As telas chamam daqui; o que se guarda está em quem-atende.ts.

import { invoke } from "@tauri-apps/api/core";
import { rodandoNoPrograma } from "../../arquivos/armazenamento";
import { avisar } from "../../pecas/Aviso";
import type { DonoDaPagina } from "../modelo";
import { listaDosTrabalhos } from "../../arquivos/lista-dos-trabalhos";
import { bibliotecaDaPessoa } from "../../biblioteca/guardada";
import { anotacoesDaPessoa } from "../guardada";
import { abrirOCanal } from "./canal";
import { responder, type Abertura, type AlvoDoPopUp, type Canal } from "./conversa";
import { criarQuemAtende, type FontesDoPopUp } from "./quem-atende";

/** De onde se anota numa página de anotações: de uma obra, de um trabalho ou, sem obra, dela mesma. */
export const alvoDaPagina = (dono: DonoDaPagina, pagina: string | null): AlvoDoPopUp =>
  dono.tipo === "obra"
    ? { tipo: "obra", obra: dono.obra }
    : dono.tipo === "trabalho"
      ? { tipo: "trabalho", trabalho: { arquivo: dono.arquivo, criadoEm: dono.criadoEm, nome: dono.nome } }
      : pagina
        ? { tipo: "pagina", codigo: pagina }
        : { tipo: "nova" };

// ---- a anotação que chegou -------------------------------------------------------------------------------------------

const ouvintes = new Set<(codigo: string) => void>();
/** Uma página aberta quer saber das anotações que o pop-up guardou, para mostrá-las. */
export function ouvirAsQueChegam(f: (codigo: string) => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

// ---- "Abrir a página" ------------------------------------------------------------------------------------------------

/** Sem uma tela que abra páginas (o Editor de modelo), o pedido espera a próxima. */
type QuemAbre = (alvo: AlvoDoPopUp) => void;
let quemAbre: QuemAbre[] = [];
let esperando: AlvoDoPopUp | null = null;

/** A tela da frente passa a abrir as páginas que o pop-up pede, e abre já a que esperava. */
export function abrirAsPaginasPedidas(quem: QuemAbre): () => void {
  quemAbre = [...quemAbre, quem];
  if (esperando) {
    const alvo = esperando;
    esperando = null;
    quem(alvo);
  }
  return () => {
    quemAbre = quemAbre.filter((q) => q !== quem);
  };
}
function abrirAPagina(alvo: AlvoDoPopUp) {
  const quem = quemAbre.at(-1);
  if (quem) quem(alvo);
  else esperando = alvo;
}

// ---- abrir e atender -------------------------------------------------------------------------------------------------

let canal: Canal | null = null;
let aAbrir: Abertura | null = null;
/** A última coisa que a pessoa usou aqui foi o teclado: aberto assim, o pop-up fica com ele. */
let peloTeclado = false;

const DA_PESSOA = { loja: anotacoesDaPessoa, biblioteca: bibliotecaDaPessoa, lerTrabalhos: () => listaDosTrabalhos.linhas() };

/** Uma vez, no App. Só ouve: sem o pop-up aberto, nada acontece. */
export function atenderOPopUp(fontes: Pick<FontesDoPopUp, "loja" | "biblioteca" | "lerTrabalhos"> = DA_PESSOA, porOnde: Canal = abrirOCanal("principal")): () => void {
  canal = porOnde;
  const comTecla = () => void (peloTeclado = true);
  const comMouse = () => void (peloTeclado = false);
  window.addEventListener("keydown", comTecla, true);
  window.addEventListener("pointerdown", comMouse, true);
  const parar = responder(
    porOnde,
    criarQuemAtende({
      ...fontes,
      pegarAAbertura: () => {
        const a = aAbrir;
        aAbrir = null;
        return a;
      },
      aoAbrirAPagina: abrirAPagina,
      aoChegar: (codigo) => [...ouvintes].forEach((f) => f(codigo)),
    }),
  );
  return () => {
    parar();
    window.removeEventListener("keydown", comTecla, true);
    window.removeEventListener("pointerdown", comMouse, true);
    if (canal === porOnde) canal = null;
  };
}

/** O tamanho da janela no navegador, onde ela não se ajusta ao que mostra. */
const NO_NAVEGADOR = "popup,width=400,height=460";

/** Abre o pop-up; se já está aberto, ele troca de obra. */
export async function abrirAnotarLendo(abertura: Abertura): Promise<void> {
  const comOTeclado = peloTeclado;
  aAbrir = abertura;
  canal?.mandar({ tipo: "chamada" });
  try {
    if (rodandoNoPrograma) await invoke("abrir_anotar_lendo", { comOTeclado });
    else window.open("/anotar-lendo.html", "anotar-lendo", NO_NAVEGADOR);
  } catch (e) {
    avisar({ texto: `Não consegui abrir “Anotar lendo”: ${typeof e === "string" ? e : (e as Error).message}.`, erro: true });
  }
}
