// A aba Anotações sem nenhuma página (R15c): o vazio das telas inteiras, "Nova página" e quatro obras por onde começar, as do
// trabalho mexido por último.

import { useEffect, useState } from "react";
import { armazenamento } from "../../arquivos/armazenamento";
import { lerArquivoSemDerrubar } from "../../arquivos/formato";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { Botao } from "../../pecas/Botao";
import { Vazio } from "../../pecas/Vazio";
import type { DonoDaPagina } from "../modelo";
import type { DadosDasAnotacoes } from "./dados";
import { NovaPagina } from "./ListaDePaginas";
import { obraDaAnotacao, obrasDosCartoes } from "./lista";

/** Os códigos das obras citadas num trabalho, na ordem do texto. */
export function obrasCitadas(documento: unknown): string[] {
  const codigos = new Set<string>();
  const andar = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(andar);
    if (!x || typeof x !== "object") return;
    for (const [chave, valor] of Object.entries(x)) {
      if (chave === "referencia" && typeof valor === "string") codigos.add(valor);
      else if (chave !== "referencias") andar(valor);
    }
  };
  andar(documento);
  return [...codigos];
}

/** As obras dos cartões. Nulo enquanto não se sabe. */
function useObrasDosCartoes({ biblioteca, trabalhos, pastaLida }: DadosDasAnotacoes, ler: (arquivo: string) => Promise<string>): ObraDaBiblioteca[] | null {
  const [obras, setObras] = useState<ObraDaBiblioteca[] | null>(null);
  useEffect(() => {
    if (!biblioteca || !pastaLida) return;
    let vivo = true;
    void (async () => {
      const recentes = [...(trabalhos ?? [])].filter((t) => t.trabalho?.referencias.length).sort((a, b) => b.modificado - a.modificado);
      let achadas: ObraDaBiblioteca[] = [];
      for (const t of recentes) {
        achadas = obrasDosCartoes(biblioteca, t, []);
        if (!achadas.length) continue;
        // Só a ordem depende do texto do trabalho: se ele não abrir, ficam as obras dele como estão.
        const lido = await ler(t.arquivo).then(lerArquivoSemDerrubar, () => null);
        if (lido?.ok) achadas = obrasDosCartoes(biblioteca, t, obrasCitadas(lido.trabalho.documento));
        break;
      }
      // Nenhum trabalho com obras: as últimas que entraram na Biblioteca.
      if (vivo) setObras(achadas.length ? achadas : biblioteca.obras.slice(-4).reverse());
    })();
    return () => {
      vivo = false;
    };
  }, [biblioteca, trabalhos, pastaLida, ler]);
  return obras;
}

const lerDaPasta = (arquivo: string) => armazenamento.ler(arquivo);

export function PrimeiraVez({ dados, aoAbrir, aoNovaObra, aoAnotarLendo, aoImportar, ler = lerDaPasta }: { dados: DadosDasAnotacoes; aoAbrir: (dono: DonoDaPagina) => void; aoNovaObra: () => void; aoAnotarLendo: () => void; aoImportar: () => void; ler?: (arquivo: string) => Promise<string> }) {
  const obras = useObrasDosCartoes(dados, ler);
  return (
    <div className="an-primeira">
      {/* R18c: o título da aba no lugar de sempre, como em Trabalhos e Biblioteca. */}
      <div className="tt-cabeca an-primeira__cabeca">
        <h1 className="tt-cabeca__titulo">Anotações</h1>
      </div>
      <Vazio titulo="Nenhuma anotação ainda">
        <Botao altura={36} icone="importar" onClick={aoImportar}>
          Importar…
        </Botao>
        <Botao altura={36} icone="anotar-lendo" onClick={aoAnotarLendo}>
          Anotar lendo
        </Botao>
        <NovaPagina dados={dados} aoAbrir={aoAbrir} aoNovaObra={aoNovaObra} principal />
      </Vazio>
      {obras?.length ? (
        <section className="an-comece" aria-labelledby="an-comece-titulo">
          <h2 id="an-comece-titulo" className="an-comece__titulo">
            Comece por uma obra
          </h2>
          <ul className="an-comece__cartoes">
            {obras.map((o) => {
              const obra = obraDaAnotacao(o);
              const n = dados.chamar(obra);
              return (
                <li key={o.codigo}>
                  <button type="button" className="an-cartao" onClick={() => aoAbrir({ tipo: "obra", obra })}>
                    <span className="an-cartao__nome">
                      <b>{n.nome}</b> ({n.ano})
                    </span>
                    <span className="an-cartao__titulo">{n.embaixo}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
