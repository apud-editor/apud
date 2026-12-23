// Antes de o programa fechar, a biblioteca e o trabalho aberto gravam o que faltar.
//
// Quando a pessoa fecha a janela, o Tauri avisa a interface e espera. Se a
// gravação do trabalho ou a da biblioteca falhar, a janela não fecha: aparece
// um aviso na tela aberta, e um segundo clique em fechar sai mesmo assim (a
// pessoa decide). A biblioteca que não gravou antes (OneDrive segurando o
// arquivo, disco cheio) é tentada de novo ao fechar (R0c-4, B-D5).

import { rodandoNoPrograma } from "../arquivos/armazenamento";
import { bibliotecaDaPessoa, type LojaDaBiblioteca } from "../biblioteca/guardada";
import { apagarDepois, type ApagarDepois } from "./trabalhos/apagar-depois";

/** Grava o trabalho aberto. Devolve nulo se deu certo, ou o motivo de não ter gravado. */
type AntesDeSair = () => Promise<string | null>;

let atual: AntesDeSair | null = null;
let avisar: ((mensagem: string) => void) | null = null;
let jaAvisou = false;

export function registrarAntesDeSair(f: AntesDeSair): () => void {
  atual = f;
  jaAvisou = false;
  return () => {
    if (atual === f) atual = null;
  };
}

/** A tela aberta (o Painel ou o trabalho) mostra o aviso de quando não dá para fechar sem perder (R0c-4). */
export function registrarAvisoAoSair(f: (mensagem: string) => void): () => void {
  avisar = f;
  return () => {
    if (avisar === f) avisar = null;
  };
}

/** O aviso de fechar, com o que não foi gravado: o trabalho, a biblioteca ou os dois. */
export function avisoAoFechar(trabalho: string | null, biblioteca: string | null): string {
  const daBiblioteca = biblioteca && biblioteca.charAt(0).toUpperCase() + biblioteca.slice(1);
  if (trabalho && daBiblioteca) return `Não consegui salvar antes de fechar: ${trabalho}. ${daBiblioteca}. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.`;
  if (daBiblioteca) return `${daBiblioteca}. Para sair mesmo assim, perdendo as últimas mudanças da biblioteca, feche a janela de novo.`;
  return `Não consegui salvar antes de fechar: ${trabalho}. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.`;
}

/** O que não foi para o disco: o motivo de cada um, ou nulo. */
export interface OQueNaoGravou {
  trabalho: string | null;
  biblioteca: string | null;
  lixeira: string | null;
}

/** Grava tudo o que falta antes de o programa sair: ao fechar a janela e antes de instalar uma atualização (R12c). */
export async function gravarTudo(loja: Pick<LojaDaBiblioteca, "gravarAoSair">, apagando: Pick<ApagarDepois, "mandarTudo">): Promise<OQueNaoGravou> {
  // Os trabalhos apagados que ainda esperavam o aviso sair (R6f) vão para a Lixeira agora.
  const mandar = () =>
    apagando.mandarTudo().then(
      (falhas) => falhas[0]?.erro ?? null,
      (e) => (e as Error).message,
    );
  const antes = await mandar();
  const biblioteca = await loja.gravarAoSair();
  const trabalho = atual ? await atual() : null;
  // O trabalho aberto pode ter terminado agora uma troca de nome que substituiu outro (R14d): o outro vai também.
  const lixeira = antes ?? (await mandar());
  return { trabalho, biblioteca, lixeira };
}

/**
 * A janela pode fechar? A biblioteca (tentando de novo se a última gravação falhou) e o trabalho aberto gravam o
 * que falta. Se um deles não gravar, a tela aberta avisa, e a janela fica. Fechar de novo tenta mais uma vez
 * (a pessoa pode ter soltado o arquivo nesse meio-tempo) e sai mesmo assim.
 */
export async function podeFechar(loja: LojaDaBiblioteca = bibliotecaDaPessoa, apagando: Pick<ApagarDepois, "mandarTudo"> = apagarDepois): Promise<boolean> {
  // Um trabalho apagado que não foi para a Lixeira continua na pasta: não segura o fechar.
  const { trabalho, biblioteca } = await gravarTudo(loja, apagando);
  if (jaAvisou || (!biblioteca && !trabalho) || !avisar) return true;
  jaAvisou = true;
  avisar(avisoAoFechar(trabalho, biblioteca));
  return false;
}

/** Liga o aviso de fechamento da janela. Chamado uma vez, ao abrir o programa. */
let vigiando = false;

export async function vigiarFechamento(): Promise<void> {
  // Uma vez só: dois vigias fechariam a janela sem esperar um ao outro.
  if (!rodandoNoPrograma || vigiando) return;
  vigiando = true;
  const { getCurrentWindow } = await import("@tauri-apps/api/window");
  await getCurrentWindow().onCloseRequested(async (evento) => {
    if (!(await podeFechar())) evento.preventDefault();
  });
}
