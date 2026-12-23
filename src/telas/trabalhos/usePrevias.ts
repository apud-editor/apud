// As prévias da primeira página na tela Trabalhos (R6f, pendência 6): mostra as que estão guardadas em "Arquivos do
// Apud" e, sem pressa, um trabalho de cada vez, faz as que faltam ou ficaram mais velhas que o arquivo (o trabalho de
// onde se acabou de sair entra primeiro, porque a lista vem da mais recente para a mais antiga). Enquanto não há
// prévia, o cartão mostra a folha em branco com o nome.

import { useEffect, useRef, useState } from "react";
import { armazenamento, guardaDaTelaTrabalhos, type GuardaDaTelaTrabalhos } from "../../arquivos/armazenamento";
import { lerArquivo, type Trabalho } from "../../arquivos/formato";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { previaDaPrimeiraPagina } from "./previa-da-primeira-pagina";

export type FazerPrevia = (t: Trabalho) => Promise<Uint8Array | undefined>;

export interface PecasDasPrevias {
  guarda: GuardaDaTelaTrabalhos;
  /** O texto de um trabalho. */
  ler: (arquivo: string) => Promise<string>;
  fazer: FazerPrevia;
  /** Quanto esperar antes de começar a fazer as que faltam (a tela aparece primeiro). */
  esperaAntes: number;
}

const PECAS: PecasDasPrevias = { guarda: guardaDaTelaTrabalhos, ler: (a) => armazenamento.ler(a), fazer: previaDaPrimeiraPagina, esperaAntes: 800 };

export interface EstadoDasPrevias {
  /** O endereço da imagem de cada trabalho que tem prévia. */
  urls: ReadonlyMap<string, string>;
  /** O trabalho cuja prévia está sendo feita agora. */
  fazendo: string | null;
}

/** As linhas que precisam de prévia nova: sem prévia, ou com uma mais velha que o arquivo. */
export function previasAFazer(linhas: LinhaDoPainel[], feitas: Map<string, number>, desistidas: Map<string, number>): string[] {
  return linhas
    .filter((l) => l.trabalho && !(feitas.get(l.arquivo)! >= l.modificado) && desistidas.get(l.arquivo) !== l.modificado)
    .map((l) => l.arquivo);
}

export function usePrevias(linhas: LinhaDoPainel[] | null, pecas: Partial<PecasDasPrevias> = {}): EstadoDasPrevias {
  const p = { ...PECAS, ...pecas };
  const pecasRef = useRef(p);
  pecasRef.current = p;
  const [urls, setUrls] = useState<Map<string, string>>(() => new Map());
  const [fazendo, setFazendo] = useState<string | null>(null);
  // O que já foi carregado: o arquivo e quando a prévia foi feita (para não ler de novo a mesma).
  const carregadas = useRef(new Map<string, { feitaEm: number; url: string }>());
  // As que não saíram (o PDF não montou): não se tenta de novo enquanto o arquivo não mudar.
  const desistidas = useRef(new Map<string, number>());
  const linhasRef = useRef(linhas);
  linhasRef.current = linhas;
  const rodando = useRef(false);
  const denovo = useRef(false);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    const carregadasAgora = carregadas.current;
    return () => {
      vivo.current = false;
      for (const { url } of carregadasAgora.values()) URL.revokeObjectURL(url);
      carregadasAgora.clear();
    };
  }, []);

  useEffect(() => {
    if (!linhas) return;
    const rodar = async () => {
      if (rodando.current) {
        denovo.current = true;
        return;
      }
      rodando.current = true;
      try {
        do {
          denovo.current = false;
          await umaVolta();
        } while (denovo.current && vivo.current);
      } finally {
        rodando.current = false;
        if (vivo.current) setFazendo(null);
      }
    };

    const publicar = () => {
      if (!vivo.current) return;
      setUrls(new Map([...carregadas.current].map(([a, c]) => [a, c.url])));
    };

    const carregar = async (arquivo: string, feitaEm: number) => {
      const ja = carregadas.current.get(arquivo);
      if (ja && ja.feitaEm === feitaEm) return;
      const png = await pecasRef.current.guarda.lerPrevia(arquivo).catch(() => null);
      if (!png || !vivo.current) return;
      if (ja) URL.revokeObjectURL(ja.url);
      carregadas.current.set(arquivo, { feitaEm, url: URL.createObjectURL(new Blob([png as BlobPart], { type: "image/png" })) });
    };

    const umaVolta = async () => {
      const atuais = linhasRef.current ?? [];
      const lista = await pecasRef.current.guarda.previasFeitas().catch(() => null);
      if (!lista || !vivo.current) return;
      const feitas = new Map(lista.map((f) => [f.arquivo, f.feitaEm]));
      // As guardadas aparecem logo, mesmo as velhas (até a nova ficar pronta).
      for (const l of atuais) {
        const feitaEm = feitas.get(l.arquivo);
        if (feitaEm !== undefined) await carregar(l.arquivo, feitaEm);
      }
      // As de trabalhos que saíram da lista (mudaram de nome, foram apagados) saem da memória.
      const ficam = new Set(atuais.map((l) => l.arquivo));
      for (const [a, c] of [...carregadas.current]) {
        if (!ficam.has(a)) {
          URL.revokeObjectURL(c.url);
          carregadas.current.delete(a);
        }
      }
      publicar();
      const aFazer = previasAFazer(atuais, feitas, desistidas.current);
      if (aFazer.length && pecasRef.current.esperaAntes > 0) await new Promise((r) => setTimeout(r, pecasRef.current.esperaAntes));
      for (const arquivo of aFazer) {
        if (!vivo.current || denovo.current) return;
        const linha = (linhasRef.current ?? []).find((l) => l.arquivo === arquivo);
        if (!linha) continue;
        setFazendo(arquivo);
        let png: Uint8Array | undefined;
        try {
          const texto = await pecasRef.current.ler(arquivo);
          const lido = lerArquivo(texto);
          png = lido.ok ? await pecasRef.current.fazer(lido.trabalho) : undefined;
          // Enquanto a prévia era feita, o nome pode ter passado para outro trabalho (R14d): a prévia não é dele.
          if (png && (await pecasRef.current.ler(arquivo)) !== texto) {
            denovo.current = true;
            continue;
          }
        } catch {
          png = undefined;
        }
        if (!vivo.current) return;
        if (!png) {
          desistidas.current.set(arquivo, linha.modificado);
          continue;
        }
        try {
          await pecasRef.current.guarda.guardarPrevia(arquivo, png);
        } catch {
          // Sem onde guardar (a subpasta do Apud fora do ar): a prévia vale só enquanto a tela está aberta.
        }
        const ja = carregadas.current.get(arquivo);
        if (ja) URL.revokeObjectURL(ja.url);
        carregadas.current.set(arquivo, { feitaEm: Date.now(), url: URL.createObjectURL(new Blob([png as BlobPart], { type: "image/png" })) });
        desistidas.current.set(arquivo, linha.modificado);
        publicar();
      }
    };

    void rodar();
  }, [linhas]);

  return { urls, fazendo };
}
