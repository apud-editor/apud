// A conta da escolha do "estilo da revista" na janela "Novo modelo…" (parte
// 4b-4): como o estilo achado é descrito, e como um arquivo .csl que a pessoa
// escolhe vira o estilo do modelo (um estilo dependente leva o pai, que o Apud
// procura no catálogo). A tela é modelos/JanelaDoNovoModelo.tsx (de volta na R11a) e o
// "Trocar o estilo…" do Editor de modelo.

import type { CatalogoDoZotero, EstiloNoIndice } from "../citacoes/catalogo";
import { importarEstilo, fichaDoEstilo, type EstiloImportado } from "../citacoes/estilo-importado";

/** O aviso que fica junto do estilo da revista (escolha do Francisco, 01/12/2026). */
export const AVISO_DO_ESTILO_DA_REVISTA = "Este estilo vem da revista; confira o resultado.";

/** O estilo escolhido, e de onde ele veio (para a janela dizer). */
export interface EstiloEscolhido {
  estilo: EstiloImportado;
  /** "do catálogo do Zotero" ou o nome do arquivo. */
  origem: string;
}

/** O tamanho máximo de um .csl escolhido (os do Zotero têm até uns 300 KB). */
export const TAMANHO_MAXIMO_DO_CSL = 2 * 1024 * 1024;

const FORMATOS: Record<string, string> = {
  "author-date": "autor e data",
  numeric: "numérico",
  author: "só o autor",
  label: "rótulo",
  note: "em nota de rodapé",
};

/** Uma linha que diz como o estilo cita, e o que mais ajuda a escolher (idioma, se depende de outro). */
export function descricaoDoAchado(e: EstiloNoIndice): string {
  const partes = [e.f ? (FORMATOS[e.f] ?? e.f) : null, e.l ? e.l : null, e.c && e.c !== e.t ? e.c : null].filter(Boolean);
  return partes.join(" · ");
}

/** O resumo do que o estilo escolhido faz, para a janela. */
export function resumoDoEstilo(e: EstiloImportado): string {
  const formato = e.ficha.formato ? (FORMATOS[e.ficha.formato] ?? e.ficha.formato) : null;
  return [`“${e.ficha.titulo}”`, formato ? `citação ${formato}` : null, e.estilos.length > 1 ? "usa as regras do estilo de que depende" : null].filter(Boolean).join(" · ");
}

/**
 * O arquivo .csl que a pessoa escolheu: confere o estilo e, num estilo
 * dependente, procura o pai no catálogo (o arquivo da revista só tem o endereço
 * dele). Sem o catálogo ou sem o pai, diz o que faltou.
 */
export async function estiloDeArquivo(
  nome: string,
  texto: string,
  catalogo: Pick<CatalogoDoZotero, "paiPeloEndereco"> | null,
): Promise<{ ok: true; escolhido: EstiloEscolhido } | { ok: false; erro: string }> {
  if (texto.length > TAMANHO_MAXIMO_DO_CSL) return { ok: false, erro: `o arquivo ${nome} é grande demais para ser um estilo (passa de 2 MB)` };
  const ficha = fichaDoEstilo(texto);
  if (typeof ficha === "string") return { ok: false, erro: `o arquivo ${nome} não serve: ${ficha}` };
  let pai: string | undefined;
  if (ficha.pai) {
    pai = catalogo ? await catalogo.paiPeloEndereco(ficha.pai) : undefined;
    if (pai === undefined) {
      return { ok: false, erro: `“${ficha.titulo}” depende do estilo ${ficha.pai}, que não achei no catálogo do programa; peça à revista o estilo completo, ou escolha o dela na busca` };
    }
  }
  const r = importarEstilo(texto, pai);
  return r.ok ? { ok: true, escolhido: { estilo: r.estilo, origem: nome } } : { ok: false, erro: r.erro };
}
