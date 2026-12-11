import { useEffect, useState } from "react";
import Painel from "./telas/Painel";
import type { ObraQueMudou } from "./biblioteca/biblioteca";
import TelaDoTrabalho from "./telas/TelaDoTrabalho";
import { vigiarFechamento } from "./telas/sair";
import { useTema } from "./tema/useTema";
import ControlesDaJanela from "./janela/ControlesDaJanela";
import type { Trabalho } from "./arquivos/formato";
import type { TrabalhoAoAbrir } from "./telas/modelo-ao-abrir";
import EditorDeModelo, { type ModeloParaEditar } from "./telas/EditorDeModelo";

type Tela =
  | { tipo: "painel"; aba?: "trabalhos" | "modelos" }
  | { tipo: "modelo"; alvo: ModeloParaEditar }
  | { tipo: "trabalho"; arquivo: string; trabalho: Trabalho; novo: boolean; atualizado?: boolean; aPerguntar?: TrabalhoAoAbrir["aPerguntar"]; obrasQueMudaram?: ObraQueMudou[]; convertidoDaVersao?: number };

export default function App() {
  const [tela, setTela] = useState<Tela>({ tipo: "painel" });
  // O tema vale para o programa todo; o seletor fica no Painel e em Arquivo › Preferências do editor.
  const tema = useTema();

  useEffect(() => {
    void vigiarFechamento();
  }, []);

  return (
    <>
      {/* Uma vez só, fora das telas: o programa abre sem a barra do Windows. */}
      <ControlesDaJanela />
      {tela.tipo === "modelo" ? (
        <EditorDeModelo alvo={tela.alvo} aoVoltar={() => setTela({ tipo: "painel", aba: "modelos" })} temaEscolhido={tema.escolha} aoEscolherTema={tema.escolher} />
      ) : tela.tipo === "trabalho" ? (
        <TelaDoTrabalho
          key={tela.arquivo}
          arquivo={tela.arquivo}
          trabalho={tela.trabalho}
          novo={tela.novo}
          atualizadoAoAbrir={tela.atualizado}
          perguntaDoModelo={tela.aPerguntar}
          obrasQueMudaram={tela.obrasQueMudaram}
          convertidoDaVersao={tela.convertidoDaVersao}
          aoVoltar={() => setTela({ tipo: "painel" })}
          temaEscolhido={tema.escolha}
          aoEscolherTema={tema.escolher}
        />
      ) : (
        <Painel
          aoAbrir={(arquivo, trabalho, novo, atualizado, aPerguntar, obrasQueMudaram, convertidoDaVersao) =>
            setTela({ tipo: "trabalho", arquivo, trabalho, novo, atualizado, aPerguntar, obrasQueMudaram, convertidoDaVersao })
          }
          temaEscolhido={tema.escolha}
          aoEscolherTema={tema.escolher}
          aoEditarModelo={(alvo) => setTela({ tipo: "modelo", alvo })}
          abaInicial={tela.aba}
        />
      )}
    </>
  );
}
