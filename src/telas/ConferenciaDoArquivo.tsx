// "Novo trabalho a partir de um arquivo" (16a): lê o arquivo escolhido no Painel e mostra a conferência
// antes de o trabalho existir: o que foi reconhecido, o que ficou como texto simples e o que não veio.
// "Continuar" segue para o assistente (o modelo e os dados), que cria um .apud novo; o arquivo de origem
// nunca muda. Quando um Markdown aponta imagens que não vieram junto (16c), a janela deixa a pessoa apontar a
// pasta onde elas estão, e o arquivo é lido de novo.

import { useEffect, useMemo, useState } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { abrirArquivo, comAsSugestoes, type ArquivoAberto } from "../trazer/texto/abrir";
import { bibliotecaDaPessoa } from "../biblioteca/guardada";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { numerosDoReconhecido } from "../trazer/texto/conferencia";
import { prepararImagemColada } from "../editor/colar";
import { escolherPasta } from "../editor/imagens";
import { apoioDosArquivos } from "../trazer/texto/apoio";
import { ListasDaConferencia, sugestoesEscolhidas } from "./ConferenciaDoTexto";
import Janela from "./Janela";

interface Props {
  arquivo: File;
  /** O que a pessoa escolheu junto com o texto: as imagens e o .bib. */
  apoio?: File[];
  aoContinuar: (aberto: ArquivoAberto) => void;
  aoCancelar: () => void;
}

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lido"; aberto: ArquivoAberto };

/** O que o Apud diz de uma imagem que o Markdown aponta e não veio: o caminho e que ela não está na pasta. */
const imagemQueFalta = (a: ArquivoAberto) => a.trazido.conferencia.naoVeio.some((l) => l.ocorrencias.some((o) => o.detalhe?.endsWith("(não está na pasta)")));

const SEM_APOIO: File[] = [];

export default function ConferenciaDoArquivo({ arquivo, apoio = SEM_APOIO, aoContinuar, aoCancelar }: Props) {
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const espera = useEspera(leitura.tipo === "lendo");
  // A pasta que a pessoa apontou na conferência: o que está nela vale como apoio, junto com o que veio na escolha.
  const [daPasta, setDaPasta] = useState<File[]>([]);
  const todoOApoio = useMemo(() => apoioDosArquivos([...apoio, ...daPasta]), [apoio, daPasta]);
  // As sugestões marcadas (16f): começam desmarcadas; nada muda sem a confirmação.
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const [ate, setAte] = useState<number | undefined>(undefined);

  const procurarAsImagens = () => {
    void escolherPasta().then((arquivos) => {
      if (!arquivos) return;
      setLeitura({ tipo: "lendo" });
      setDaPasta(arquivos);
    });
  };

  useEffect(() => {
    let vivo = true;
    // Lido de novo (com a pasta das imagens), os blocos mudam de lugar: as sugestões começam de novo.
    setMarcadas(new Set());
    setAte(undefined);
    // As obras da biblioteca entram no reconhecimento das citações escritas (16f); sem a biblioteca, só as do arquivo.
    const daBiblioteca = bibliotecaDaPessoa
      .carregar()
      .then((e): readonly ObraDaBiblioteca[] => (e.tipo === "pronta" ? e.biblioteca.obras : []))
      .catch((): readonly ObraDaBiblioteca[] => []);
    Promise.all([arquivo.arrayBuffer(), daBiblioteca])
      .then(([b, biblioteca]) => abrirArquivo(arquivo.name, new Uint8Array(b), { prepararImagem: prepararImagemColada, apoio: todoOApoio, biblioteca }))
      .then(
        (r) => vivo && setLeitura("erro" in r ? { tipo: "erro", mensagem: r.erro } : { tipo: "lido", aberto: r }),
        () => vivo && setLeitura({ tipo: "erro", mensagem: `Não consegui ler “${arquivo.name}”.` }),
      );
    return () => {
      vivo = false;
    };
  }, [arquivo, todoOApoio]);

  return (
    <Janela idDoTitulo="titulo-do-arquivo" titulo="Novo trabalho a partir de um arquivo" aoFechar={aoCancelar} classe="janela-conferencia">
      {leitura.tipo === "lendo" && (
        <p className="dica-form" role="status">
          {espera.visivel && <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />}
          Lendo o arquivo
        </p>
      )}
      {leitura.tipo === "erro" && (
        <>
          <p className="erro-doi" role="alert">
            {leitura.mensagem}
          </p>
          <div className="acoes-form">
            <button type="button" className="btn primario" onClick={aoCancelar}>
              Fechar
            </button>
          </div>
        </>
      )}
      {leitura.tipo === "lido" && (
        <>
          <div className="conferencia-corpo">
            <section className="conferencia-grupo">
              <h3 className="gaveta-rotulo">{`Reconhecido em “${leitura.aberto.nome}”`}</h3>
              <ul className="conferencia-numeros">
                {numerosDoReconhecido(leitura.aberto.trazido.conferencia.reconhecido).map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </section>
            <ListasDaConferencia
              conferencia={leitura.aberto.trazido.conferencia}
              escolha={{
                marcadas,
                ate,
                aoMudar: (m, a) => {
                  setMarcadas(m);
                  setAte(a);
                },
              }}
            />
            {imagemQueFalta(leitura.aberto) && (
              <button type="button" className="btn" onClick={procurarAsImagens}>
                Procurar as imagens numa pasta…
              </button>
            )}
          </div>
          <div className="acoes-form">
            <button type="button" className="btn" onClick={aoCancelar}>
              Cancelar
            </button>
            <button type="button" className="btn primario" onClick={() => aoContinuar(comAsSugestoes(leitura.aberto, sugestoesEscolhidas(leitura.aberto.trazido.conferencia.sugestoes, { marcadas, ate })))}>
              Continuar
            </button>
          </div>
        </>
      )}
    </Janela>
  );
}
