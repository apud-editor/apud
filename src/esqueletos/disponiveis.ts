// Os esqueletos que a pessoa pode escolher (etapa 16d): os sete que vêm no Apud (modelos/esqueletos/*.txt) e
// os dela, da pasta dos modelos (.apudesqueleto). Conta pura, sem tela e sem disco: recebe os textos.

import type { ArquivoNaPasta } from "../arquivos/armazenamento";
import { EXTENSAO_DO_ESQUELETO, lerEsqueleto, type EsqueletoDisponivel } from "./esqueleto";

// Dentro de uma função: o Vite troca a chamada pelos textos na montagem, e um script fora do Vite (tsx)
// pode importar este arquivo sem que ela rode.
const textos = () => import.meta.glob("../../modelos/esqueletos/*.txt", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

/** Os arquivos dos esqueletos que vêm no Apud: o nome (sem a pasta) e o texto. */
export function textosDosEsqueletos(): Array<{ nome: string; conteudo: string }> {
  return Object.entries(textos()).map(([caminho, conteudo]) => ({ nome: caminho.split("/").pop()!, conteudo }));
}

/**
 * Os esqueletos que vêm no Apud, na ordem do campo "ordem" (e, empatando, pelo nome do arquivo). Um arquivo
 * com erro fica de fora: o teste dos esqueletos barra o erro antes de ele chegar ao programa.
 */
export function esqueletosDoApud(arquivos: Array<{ nome: string; conteudo: string }> = textosDosEsqueletos()): EsqueletoDisponivel[] {
  return arquivos
    .flatMap((a) => {
      const r = lerEsqueleto(a.conteudo);
      return r.ok ? [{ id: `apud:${a.nome.replace(/\.txt$/, "")}`, esqueleto: r.esqueleto, daPessoa: false, nome: a.nome }] : [];
    })
    .sort((a, b) => (a.esqueleto.ordem ?? 1000) - (b.esqueleto.ordem ?? 1000) || a.nome.localeCompare(b.nome))
    .map(({ nome: _nome, ...e }) => e);
}

/** Os esqueletos da pessoa que a pasta tem, na ordem da pasta (o mais recente primeiro), e os arquivos que não deu para ler, com o motivo. */
export function esqueletosDaPessoa(arquivos: ArquivoNaPasta[]): { esqueletos: EsqueletoDisponivel[]; ilegiveis: Array<{ arquivo: string; erro: string }> } {
  const esqueletos: EsqueletoDisponivel[] = [];
  const ilegiveis: Array<{ arquivo: string; erro: string }> = [];
  for (const a of arquivos) {
    if (!a.arquivo.endsWith(EXTENSAO_DO_ESQUELETO)) continue;
    if (a.conteudo === undefined) {
      ilegiveis.push({ arquivo: a.arquivo, erro: a.erro ?? "não consegui ler o arquivo" });
      continue;
    }
    const r = lerEsqueleto(a.conteudo);
    if (r.ok) esqueletos.push({ id: `pessoa:${a.arquivo}`, esqueleto: r.esqueleto, daPessoa: true, arquivo: a.arquivo });
    else ilegiveis.push({ arquivo: a.arquivo, erro: r.erros[0] });
  }
  return { esqueletos, ilegiveis };
}
