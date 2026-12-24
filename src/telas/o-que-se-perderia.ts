// O que nenhum salvar automático guarda: o modelo aberto no Editor de modelo, uma anotação nova, uma obra começada. Fechar o
// programa (sair.ts, R17a) avisa antes, e atualizar (antes-de-fechar.ts, R12c) não começa.

import { haObraPelaMetade } from "./obras/rascunho-da-obra";

const impedimentos = new Set<() => string | null>();

/** Uma tela com algo que só a pessoa pode salvar (o Editor de modelo). `f` diz o que falta, ou nulo. */
export function registrarImpedimento(f: () => string | null): () => void {
  impedimentos.add(f);
  return () => void impedimentos.delete(f);
}

export function oQueSePerderia(): string | null {
  for (const f of impedimentos) {
    const motivo = f();
    if (motivo) return motivo;
  }
  return haObraPelaMetade() ? "há uma obra começada e ainda não salva; salve ou cancele o formulário dela" : null;
}
