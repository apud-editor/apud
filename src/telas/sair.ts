// Antes de o programa fechar, a biblioteca, o trabalho aberto e as anotações (R15b) gravam o que faltar.
//
// Quando a pessoa fecha a janela, o Tauri avisa a interface e espera. Se a
// gravação do trabalho, a da biblioteca ou a das anotações falhar, a janela não fecha: aparece
// um aviso na tela aberta, e um segundo clique em fechar sai mesmo assim (a
// pessoa decide). O que só a pessoa pode salvar (um modelo, uma anotação nova; o-que-se-perderia.ts) também segura o
// primeiro clique (R17a). A biblioteca que não gravou antes (OneDrive segurando o
// arquivo, disco cheio) é tentada de novo ao fechar (R0c-4, B-D5).

import { anotacoesDaPessoa, type LojaDasAnotacoes } from "../anotacoes/guardada";
import { rodandoNoPrograma } from "../arquivos/armazenamento";
import { bibliotecaDaPessoa, type LojaDaBiblioteca } from "../biblioteca/guardada";
import { avisar as mostrarOAviso } from "../pecas/Aviso";
import { oQueSePerderia } from "./o-que-se-perderia";
import { apagarDepois, type ApagarDepois } from "./trabalhos/apagar-depois";

/** Grava o trabalho aberto. Devolve nulo se deu certo, ou o motivo de não ter gravado. */
type AntesDeSair = () => Promise<string | null>;

let atual: AntesDeSair | null = null;
let avisar: ((mensagem: string) => void) | null = null;
/**
 * De que a pessoa foi avisada, e quando (ms). O segundo clique em fechar só vale perto do aviso (horas depois, é outro fechar) e
 * para o que ele disse: um motivo novo é avisado também.
 */
let avisou: { em: number; de: readonly string[] } | null = null;
export const VALE_O_AVISO_POR = 60_000;

export function registrarAntesDeSair(f: AntesDeSair): () => void {
  atual = f;
  avisou = null;
  return () => {
    if (atual === f) atual = null;
  };
}

/** Grava o trabalho aberto, se há um (a tela dele quebrou; BarreiraDeErro.tsx). Devolve o motivo de não ter gravado, ou nulo. */
export async function gravarOTrabalhoAberto(): Promise<string | null> {
  return atual ? atual() : null;
}

/** A tela aberta (o Painel ou o trabalho) mostra o aviso de quando não dá para fechar sem perder (R0c-4). */
export function registrarAvisoAoSair(f: (mensagem: string) => void): () => void {
  avisar = f;
  return () => {
    if (avisar === f) avisar = null;
  };
}

/** O aviso de fechar, com o que não foi gravado: o trabalho, a biblioteca, as anotações ou mais de um. */
export function avisoAoFechar(trabalho: string | null, biblioteca: string | null, anotacoes: string | null = null): string {
  const maiuscula = (s: string | null) => s && s.charAt(0).toUpperCase() + s.slice(1);
  const daBiblioteca = maiuscula(biblioteca);
  // As anotações que esperam pela biblioteca trazem o motivo dela: uma frase basta.
  const dasAnotacoes = anotacoes !== biblioteca ? maiuscula(anotacoes) : null;
  const partes = [trabalho && `Não consegui salvar antes de fechar: ${trabalho}`, daBiblioteca, dasAnotacoes].filter(Boolean);
  if (partes.length > 1) return `${partes.join(". ")}. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.`;
  if (dasAnotacoes) return `${dasAnotacoes}. Para sair mesmo assim, perdendo as últimas anotações, feche a janela de novo.`;
  if (daBiblioteca) return `${daBiblioteca}. Para sair mesmo assim, perdendo as últimas mudanças da biblioteca, feche a janela de novo.`;
  return `Não consegui salvar antes de fechar: ${trabalho}. Para sair mesmo assim, perdendo as últimas mudanças, feche a janela de novo.`;
}

/** O que não foi para o disco: o motivo de cada um, ou nulo. */
export interface OQueNaoGravou {
  trabalho: string | null;
  biblioteca: string | null;
  lixeira: string | null;
  anotacoes: string | null;
}

type AnotacoesAoSair = Pick<LojaDasAnotacoes, "gravarAoSair">;

/** Grava tudo o que falta antes de o programa sair: ao fechar a janela e antes de instalar uma atualização (R12c). */
export async function gravarTudo(loja: Pick<LojaDaBiblioteca, "gravarAoSair">, apagando: Pick<ApagarDepois, "mandarTudo">, dasAnotacoes: AnotacoesAoSair = anotacoesDaPessoa): Promise<OQueNaoGravou> {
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
  // Por último: uma troca de nome que terminou agora mudou de quem é a página, e o que vem da biblioteca espera por ela.
  const anotacoes = await dasAnotacoes.gravarAoSair();
  return { trabalho, biblioteca, lixeira, anotacoes };
}

/**
 * A janela pode fechar? A biblioteca e as anotações (tentando de novo se a última gravação falhou) e o trabalho aberto gravam o
 * que falta. Se um deles não gravar, a tela aberta avisa, e a janela fica. Fechar de novo tenta mais uma vez
 * (a pessoa pode ter soltado o arquivo nesse meio-tempo) e sai mesmo assim.
 */
export async function podeFechar(loja: LojaDaBiblioteca = bibliotecaDaPessoa, apagando: Pick<ApagarDepois, "mandarTudo"> = apagarDepois, dasAnotacoes: AnotacoesAoSair = anotacoesDaPessoa, agora = Date.now()): Promise<boolean> {
  // Um trabalho apagado que não foi para a Lixeira continua na pasta: não segura o fechar.
  const { trabalho, biblioteca, anotacoes } = await gravarTudo(loja, apagando, dasAnotacoes);
  const naoGravou = !!(biblioteca || trabalho || anotacoes);
  const perderia = oQueSePerderia();
  const motivos = [trabalho && "trabalho", biblioteca && "biblioteca", anotacoes && "anotacoes", perderia].filter((m) => m !== null);
  if (!motivos.length) return true;
  const { em, de } = avisou ?? { em: -Infinity, de: [] };
  if (agora - em < VALE_O_AVISO_POR && motivos.every((m) => de.includes(m))) return true;
  const oQueFalta = perderia && `${perderia.charAt(0).toUpperCase()}${perderia.slice(1)}. `;
  if (naoGravou && avisar) avisar(`${oQueFalta ?? ""}${avisoAoFechar(trabalho, biblioteca, anotacoes)}`);
  else if (oQueFalta) mostrarOAviso({ texto: `${oQueFalta}Para sair mesmo assim, feche a janela de novo.`, erro: true });
  else return true;
  avisou = { em: agora, de: motivos };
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
