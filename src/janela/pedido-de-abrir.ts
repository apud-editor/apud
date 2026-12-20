// O .apud aberto com dois cliques no Explorador do Windows (R9d, W25).
//
// O programa (src-tauri/src/lib.rs) guarda o caminho que o Windows mandou: na linha de comando, quando o Apud abre por
// ele, ou pelo plugin single-instance, quando o Apud já estava aberto (aí a janela que existe vem para a frente e avisa
// a interface com "pedido-de-abrir"). A interface pega o pedido (`trabalho_pedido_ao_abrir`) e o entrega à tela que está
// na frente: a tela Trabalhos abre o trabalho; a tela do trabalho salva antes o que está aberto e abre o outro, como ao
// trocar de trabalho pela lista; o Editor de modelo deixa para quando a pessoa sair dele.
//
// O arquivo de fora da pasta dos trabalhos (Downloads, um anexo de e-mail): o Apud faz uma cópia dele na pasta dos
// trabalhos e abre a cópia; o arquivo de fora não muda (decisão da R9d, em documentos/estado/R9d.md). O arquivo de versão
// mais nova ou estragado não é copiado: vale a mensagem de sempre ("Não consegui abrir…").

import { invoke } from "@tauri-apps/api/core";
import { armazenamento, rodandoNoPrograma } from "../arquivos/armazenamento";
import { lerArquivoSemDerrubar } from "../arquivos/formato";
import { avisar } from "../pecas/Aviso";
import { nomeEntreAspas } from "../percurso/aspas";

/** O que o programa diz do .apud pedido: o caminho e, se é um trabalho da pasta dos trabalhos, o nome dele na lista. */
export interface PedidoDeAbrir {
  caminho: string;
  naPasta: string | null;
}

/** Quem atende o pedido. `false`: agora não dá (o Editor de modelo está aberto); o pedido espera a próxima tela. */
export type QuemAtende = (pedido: PedidoDeAbrir) => boolean | Promise<boolean>;

let quemAtende: QuemAtende[] = [];
let esperando: PedidoDeAbrir | null = null;

async function entregar(quem: QuemAtende, pedido: PedidoDeAbrir) {
  let atendido = true;
  try {
    atendido = await quem(pedido);
  } catch (e) {
    avisar({ texto: `Não consegui abrir ${nomeEntreAspas(nomeDoCaminho(pedido.caminho))}: ${(e as Error).message}.`, erro: true });
  }
  // Um pedido novo que chegou enquanto este esperava fica no lugar dele.
  if (!atendido && !esperando) esperando = pedido;
}

/** A tela da frente passa a atender os pedidos (e atende já o que estava esperando). Devolve como parar. */
export function atenderPedidos(quem: QuemAtende): () => void {
  quemAtende = [...quemAtende, quem];
  if (esperando) {
    const pedido = esperando;
    esperando = null;
    void entregar(quem, pedido);
  }
  return () => {
    quemAtende = quemAtende.filter((q) => q !== quem);
  };
}

/** Um pedido chegou do programa: vai para a tela da frente, ou espera uma. */
export function receberPedido(pedido: PedidoDeAbrir): void {
  const quem = quemAtende[quemAtende.length - 1];
  if (!quem) {
    esperando = pedido;
    return;
  }
  void entregar(quem, pedido);
}

/** Só para os testes: esquece quem atende e o que espera. */
export function esquecerPedidos(): void {
  quemAtende = [];
  esperando = null;
}

/** O nome do arquivo, sem a pasta ("C:\…\Downloads\Trabalho.apud" → "Trabalho.apud"). */
export function nomeDoCaminho(caminho: string): string {
  return caminho.split(/[\\/]/).filter(Boolean).pop() ?? caminho;
}

/** O que `abrirOPedido` usa de fora, para os testes trocarem. */
export interface MeiosDoPedido {
  lerDeFora(caminho: string): Promise<string>;
  criar(nome: string, conteudo: string): Promise<string>;
}

const meiosDoPrograma: MeiosDoPedido = {
  lerDeFora: async (caminho) => {
    try {
      return await invoke<string>("ler_trabalho_de_fora", { caminho });
    } catch (e) {
      throw new Error(typeof e === "string" ? e : (e as Error).message);
    }
  },
  criar: (nome, conteudo) => armazenamento.criar(nome, conteudo),
};

/**
 * Abre o trabalho do pedido com `abrir` (o `abrirOTrabalho` da tela). O de fora da pasta dos trabalhos vira uma cópia na
 * pasta (com o nome do arquivo; se já existe um igual, o nome ganha "(2)"), e é a cópia que abre. Devolve se abriu.
 */
export async function abrirOPedido(pedido: PedidoDeAbrir, abrir: (arquivo: string) => Promise<boolean>, meios: MeiosDoPedido = meiosDoPrograma): Promise<boolean> {
  if (pedido.naPasta) return abrir(pedido.naPasta);
  const nomeDoArquivo = nomeDoCaminho(pedido.caminho);
  let texto: string;
  try {
    texto = await meios.lerDeFora(pedido.caminho);
  } catch (e) {
    avisar({ texto: `Não consegui abrir ${nomeEntreAspas(nomeDoArquivo)}: ${(e as Error).message}. O arquivo não foi alterado.`, erro: true });
    return false;
  }
  // Conferido antes de copiar: o arquivo de versão mais nova ou estragado não entra na pasta dos trabalhos.
  const lido = lerArquivoSemDerrubar(texto);
  if (!lido.ok) {
    avisar({ texto: `Não consegui abrir ${nomeEntreAspas(nomeDoArquivo)}: ${lido.erro}. O arquivo não foi alterado.`, erro: true });
    return false;
  }
  let copia: string;
  try {
    copia = await meios.criar(nomeDoArquivo.replace(/\.apud$/i, ""), texto);
  } catch (e) {
    avisar({ texto: `Não consegui copiar ${nomeEntreAspas(nomeDoArquivo)} para a pasta dos trabalhos: ${(e as Error).message}. O arquivo não foi alterado.`, erro: true });
    return false;
  }
  const abriu = await abrir(copia);
  if (abriu) avisar({ texto: `${nomeEntreAspas(nomeDoArquivo)} estava fora da pasta dos trabalhos: abri uma cópia dele, que fica na pasta. O arquivo de fora não muda.` });
  return abriu;
}

/** Pega o pedido que o programa guardou (se houver) e o entrega. */
async function pegarOPedido() {
  try {
    const pedido = await invoke<PedidoDeAbrir | null>("trabalho_pedido_ao_abrir");
    if (pedido) receberPedido(pedido);
  } catch {
    // Sem o comando (um programa antigo), não há pedido.
  }
}

/** Liga a interface aos pedidos do programa (uma vez, no App): o da linha de comando e os que chegam depois. */
export function ouvirOsPedidosDoPrograma(): () => void {
  if (!rodandoNoPrograma) return () => {};
  let parar: (() => void) | null = null;
  let parado = false;
  void import("@tauri-apps/api/event").then(async ({ listen }) => {
    const p = await listen("pedido-de-abrir", () => void pegarOPedido());
    if (parado) p();
    else parar = p;
  });
  void pegarOPedido();
  return () => {
    parado = true;
    parar?.();
  };
}
