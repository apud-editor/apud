// O que acontece antes de o programa fechar para se atualizar (R12c). No Windows, o plugin encerra o programa na hora de
// instalar, sem passar pelo fechar da janela: tudo o que o fechar grava é gravado aqui, e só depois a instalação começa.
// Diferente do fechar, aqui não há "feche de novo para sair mesmo assim": se algo não gravar, não instala.

import { anotacoesDaPessoa, type LojaDasAnotacoes } from "../anotacoes/guardada";
import { bibliotecaDaPessoa, type LojaDaBiblioteca } from "../biblioteca/guardada";
import { haObraPelaMetade } from "../telas/obras/rascunho-da-obra";
import { gravarTudo } from "../telas/sair";
import { apagarDepois, type ApagarDepois } from "../telas/trabalhos/apagar-depois";

/** Grava o que falta. Devolve nulo se tudo está no disco, ou a frase de por que não. */
export async function gravarAntesDeAtualizar(loja: Pick<LojaDaBiblioteca, "gravarAoSair"> = bibliotecaDaPessoa, apagando: Pick<ApagarDepois, "mandarTudo"> = apagarDepois, dasAnotacoes: Pick<LojaDasAnotacoes, "gravarAoSair"> = anotacoesDaPessoa): Promise<string | null> {
  const { trabalho, biblioteca, lixeira, anotacoes } = await gravarTudo(loja, apagando, dasAnotacoes);
  return trabalho ?? biblioteca ?? anotacoes ?? (lixeira ? `não consegui mandar um trabalho apagado para a Lixeira: ${lixeira}` : null);
}

// O que nenhum salvar automático guarda, e se perderia com o programa fechando sozinho.
const impedimentos = new Set<() => string | null>();

/** Uma tela com algo que só a pessoa pode salvar (o Editor de modelo). `f` diz o que falta, ou nulo. */
export function registrarImpedimento(f: () => string | null): () => void {
  impedimentos.add(f);
  return () => void impedimentos.delete(f);
}

export function oQueImpede(): string | null {
  for (const f of impedimentos) {
    const motivo = f();
    if (motivo) return motivo;
  }
  if (haObraPelaMetade()) return "há uma obra começada e ainda não salva; salve ou cancele o formulário dela";
  // Uma nota, uma citação ou outra janela com o que a pessoa está escrevendo.
  if (document.querySelector('[role="dialog"] :is(input, textarea, [contenteditable="true"])')) return "há uma janela aberta com campos; termine o que está nela e feche-a";
  return null;
}

/**
 * Enquanto grava e o instalador abre, ninguém escreve: uma tecla depois da última gravação se perderia. Tirar o foco faz
 * os campos entregarem o que têm. Devolve como soltar (se a atualização não aconteceu), com o foco de volta.
 */
export function pararATela(): () => void {
  const foco = document.activeElement;
  if (foco instanceof HTMLElement) foco.blur();
  document.body.setAttribute("inert", "");
  return () => {
    document.body.removeAttribute("inert");
    if (foco instanceof HTMLElement && document.contains(foco)) foco.focus();
  };
}
