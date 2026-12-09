// "Novo trabalho a partir de um arquivo" (16a): lê o arquivo escolhido no Painel e mostra a conferência
// antes de o trabalho existir: o que foi reconhecido, o que ficou como texto simples e o que não veio.
// "Continuar" segue para o assistente (o modelo e os dados), que cria um .apud novo; o arquivo de origem
// nunca muda.

import { useEffect, useState } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { abrirArquivo, type ArquivoAberto } from "../trazer/texto/abrir";
import { numerosDoReconhecido } from "../trazer/texto/conferencia";
import { prepararImagemColada } from "../editor/colar";
import { ListasDaConferencia } from "./ConferenciaDoTexto";
import Janela from "./Janela";

interface Props {
  arquivo: File;
  aoContinuar: (aberto: ArquivoAberto) => void;
  aoCancelar: () => void;
}

type Leitura = { tipo: "lendo" } | { tipo: "erro"; mensagem: string } | { tipo: "lido"; aberto: ArquivoAberto };

export default function ConferenciaDoArquivo({ arquivo, aoContinuar, aoCancelar }: Props) {
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const espera = useEspera(leitura.tipo === "lendo");

  useEffect(() => {
    let vivo = true;
    arquivo
      .arrayBuffer()
      .then((b) => abrirArquivo(arquivo.name, new Uint8Array(b), { prepararImagem: prepararImagemColada }))
      .then(
        (r) => vivo && setLeitura("erro" in r ? { tipo: "erro", mensagem: r.erro } : { tipo: "lido", aberto: r }),
        () => vivo && setLeitura({ tipo: "erro", mensagem: `Não consegui ler “${arquivo.name}”.` }),
      );
    return () => {
      vivo = false;
    };
  }, [arquivo]);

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
            <ListasDaConferencia conferencia={leitura.aberto.trazido.conferencia} />
          </div>
          <div className="acoes-form">
            <button type="button" className="btn" onClick={aoCancelar}>
              Cancelar
            </button>
            <button type="button" className="btn primario" onClick={() => aoContinuar(leitura.aberto)}>
              Continuar
            </button>
          </div>
        </>
      )}
    </Janela>
  );
}
