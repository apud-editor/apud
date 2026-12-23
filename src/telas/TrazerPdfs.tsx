// Trazer obras de PDFs (5f-5a; no Zotero, arrastar o PDF de um artigo cadastra a obra sozinho): o Apud lê o
// PDF, acha o DOI (ou o ISBN) e busca os dados. Nada é salvo antes de a pessoa conferir.
//
// - Um PDF só: depois de lido, a busca da 5f-4c assume (BuscaDeObra, com o DOI ou ISBN achado e a busca rodando; ou,
//   sem eles, o título que se leu no campo, para a pessoa conferir e escolher na lista). O formulário diz de onde
//   vieram os dados.
// - Vários PDFs: a lista com círculos do "Importar…" (ObrasParaTrazer, 5f-4b; R6m-2: a janela "Importar obras"), as obras achadas marcadas e, à parte, os
//   PDFs em que o Apud não achou a obra, cada um com "Buscar pelo título".
//
// O Apud lê o PDF, mas não guarda o arquivo junto da obra (como o Zotero faz; guardar o PDF fica para depois da V2).

import { useEffect, useState } from "react";
import type { Referencia } from "../documento/modelo";
import type { Biblioteca } from "../biblioteca/biblioteca";
import type { Consultador } from "../referencias/buscaDoi";
import type { PedidoDeEndereco } from "../referencias/rede";
import { lerObraDoPdf } from "../pdf/ler-obra";
import type { CarregarPdfjs } from "../pdf/leitor";
import { buscarObrasDosPdfs, type PdfParaLer } from "../pdf/obra-do-pdf";
import { MelPingando } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import type { BuscaInicial } from "./BuscaDeObra";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import { Botao } from "../pecas/Botao";
import { Janela } from "../pecas/Janela";
import { ObrasParaTrazer, type AoTrazer, type ObraDaLista, type PdfSemObra } from "./TrazerObras";
import { buscaDeUmPdf, buscaPeloTituloDe, introducaoDosPdfs, listaDosPdfs } from "./trazer-pdfs";

interface Props {
  pdfs: PdfParaLer[];
  /** Os códigos que já existem (no trabalho e na biblioteca), para o código novo não repetir. */
  existentes: string[];
  outras?: readonly Referencia[];
  biblioteca: Biblioteca | null;
  estilo?: EstiloDoFormulario;
  /** Para onde as obras vão, na frase do fim: só a biblioteca (o Painel) ou a biblioteca e este trabalho (a gaveta). */
  tambemNoTrabalho: boolean;
  /** As obras do trabalho aberto (na gaveta), para dizer as que ele já tem. */
  doTrabalho?: readonly Referencia[];
  aoTrazer: AoTrazer;
  /** Deixa a busca por DOI, ISBN ou título pronta no campo da gaveta ou do Painel (um PDF só, ou "Buscar pelo título" de um da lista). */
  aoBuscar: (busca: Omit<BuscaInicial, "chave">) => void;
  aoFechar: () => void;
  /** Só os testes trocam: quem consulta o Crossref, quem pede o ISBN e o título, e o pdf.js. */
  consultar?: Consultador;
  pedir?: PedidoDeEndereco;
  carregar?: CarregarPdfjs;
}

type Fase =
  | { tipo: "lendo"; prontos: number }
  /** Um PDF que não abriu (senha, estragado…): a mensagem, com a saída de buscar pelo título. */
  | { tipo: "erro"; mensagem: string }
  | { tipo: "lista"; obras: ObraDaLista[]; semObra: PdfSemObra[] };

export default function TrazerPdfs({ pdfs, existentes, outras, biblioteca, estilo, tambemNoTrabalho, doTrabalho, aoTrazer, aoBuscar, aoFechar, consultar, pedir, carregar }: Props) {
  const [fase, setFase] = useState<Fase>({ tipo: "lendo", prontos: 0 });
  const espera = useEspera(fase.tipo === "lendo");

  useEffect(() => {
    const controle = new AbortController();
    let vivo = true;
    setFase({ tipo: "lendo", prontos: 0 });

    if (pdfs.length === 1) {
      const [pdf] = pdfs;
      void (async () => {
        const lido = pdf.erro ? ({ tipo: "erro", erro: { mensagem: pdf.erro } } as const) : await lerObraDoPdf(pdf.nome, pdf.bytes, carregar);
        if (!vivo) return;
        if (lido.tipo === "erro") return setFase({ tipo: "erro", mensagem: lido.erro.mensagem });
        aoBuscar(buscaDeUmPdf(lido.leitura));
      })();
    } else {
      void buscarObrasDosPdfs(pdfs, controle.signal, { consultar, pedir, carregar }, (prontos) => vivo && setFase({ tipo: "lendo", prontos })).then((desfechos) => {
        if (!vivo || controle.signal.aborted) return;
        const { obras, semObra } = listaDosPdfs(desfechos, existentes);
        setFase({ tipo: "lista", obras, semObra });
      });
    }
    return () => {
      vivo = false;
      controle.abort();
    };
    // Lê uma vez, ao abrir (os PDFs não mudam enquanto a tela está aberta).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfs]);

  // Acabou de ler: a lista só entra depois que o mel acaba de pingar (se ele chegou a aparecer).
  if (fase.tipo === "lendo" || espera.visivel) {
    return (
      <Janela
        titulo="Importar obras"
        largura={640}
        aoFechar={aoFechar}
        acoes={
          <Botao altura={36} onClick={aoFechar}>
            Cancelar
          </Botao>
        }
      >
        <div className="ob-imp__espera" role="status">
          {espera.visivel ? (
            <>
              <MelPingando altura={64} pronto={espera.pronto} aoTerminar={espera.terminou} />
              <p>{pdfs.length === 1 ? "Lendo o PDF" : `Lendo os PDFs (${fase.tipo === "lendo" ? fase.prontos : pdfs.length} de ${pdfs.length})`}</p>
            </>
          ) : null}
        </div>
      </Janela>
    );
  }

  if (fase.tipo === "erro") {
    return (
      <Janela
        titulo="Importar obras"
        largura={640}
        aoFechar={aoFechar}
        acoes={
          <>
            <Botao altura={36} onClick={aoFechar}>
              Fechar
            </Botao>
            <Botao altura={36} variante="principal" onClick={() => aoBuscar({ texto: "", buscarJa: false })}>
              Buscar pelo título
            </Botao>
          </>
        }
      >
        <p className="ob-imp__erro" role="alert">
          {fase.mensagem}
        </p>
      </Janela>
    );
  }

  const { obras, semObra } = fase;
  return (
    <ObrasParaTrazer
      obras={obras}
      semObra={semObra}
      aoBuscarPeloTitulo={(p) => aoBuscar(buscaPeloTituloDe(p))}
      introducao={introducaoDosPdfs(pdfs.length, obras.length)}
      existentes={existentes}
      outras={outras}
      biblioteca={biblioteca}
      estilo={estilo}
      tambemNoTrabalho={tambemNoTrabalho}
      doTrabalho={doTrabalho}
      aoTrazer={aoTrazer}
      aoFechar={aoFechar}
    />
  );
}
