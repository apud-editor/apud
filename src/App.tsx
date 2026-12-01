import { useEffect, useState } from "react";
import Painel from "./telas/Painel";
import TelaDoTrabalho from "./telas/TelaDoTrabalho";
import { vigiarFechamento } from "./telas/sair";
import { useTema } from "./tema/useTema";
import ControlesDaJanela from "./janela/ControlesDaJanela";
import type { Trabalho } from "./arquivos/formato";
import type { TrabalhoAoAbrir } from "./telas/modelo-ao-abrir";

type Tela =
  | { tipo: "painel" }
  | { tipo: "trabalho"; arquivo: string; trabalho: Trabalho; novo: boolean; atualizado?: boolean; aPerguntar?: TrabalhoAoAbrir["aPerguntar"] };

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
      {tela.tipo === "trabalho" ? (
        <TelaDoTrabalho
          key={tela.arquivo}
          arquivo={tela.arquivo}
          trabalho={tela.trabalho}
          novo={tela.novo}
          atualizadoAoAbrir={tela.atualizado}
          perguntaDoModelo={tela.aPerguntar}
          aoVoltar={() => setTela({ tipo: "painel" })}
          temaEscolhido={tema.escolha}
          aoEscolherTema={tema.escolher}
        />
      ) : (
        <Painel
          aoAbrir={(arquivo, trabalho, novo, atualizado, aPerguntar) =>
            setTela({ tipo: "trabalho", arquivo, trabalho, novo, atualizado, aPerguntar })
          }
          temaEscolhido={tema.escolha}
          aoEscolherTema={tema.escolher}
        />
      )}
    </>
  );
}
