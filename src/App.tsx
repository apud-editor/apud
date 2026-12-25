import { useCallback, useEffect, useState } from "react";
import { trocarComTransicao } from "./tema/transicao";
import Painel from "./telas/Painel";
import type { Aba } from "./telas/trabalhos/BarraDoAlto";
import TelaDoTrabalho from "./telas/TelaDoTrabalho";
import { ligarAsAnotacoes } from "./anotacoes/guardada";
import type { AlvoDoPopUp } from "./anotacoes/lendo/conversa";
import { atenderOPopUp } from "./anotacoes/lendo/principal";
import { ligarAAtualizacao } from "./atualizacao";
import { vigiarFechamento } from "./telas/sair";
import { ligarOCtrlNDoPrograma, ligarOCtrlSDoPrograma } from "./telas/ctrl-s";
import { mudancaDe, ouvirOsNomes } from "./telas/trabalhos/renomear";
import { BarreiraDeErro } from "./telas/BarreiraDeErro";
import { useTema } from "./tema/useTema";
import { mostrarAJanela } from "./janela/aparecer";
import ControlesDaJanela from "./janela/ControlesDaJanela";
import { LugarDosAvisos } from "./pecas/Aviso";
import { DicasDoApp } from "./pecas/DicaDoMouse";
import { TelaDeAbertura } from "./telas/TelaDeAbertura";
import { AjudaDoApp } from "./telas/ajuda/AjudaDoApp";
import type { Trabalho } from "./arquivos/formato";
import type { TrabalhoAoAbrir } from "./telas/modelo-ao-abrir";
import EditorDeModelo, { type ModeloParaEditar } from "./telas/EditorDeModelo";
import { ouvirOsPedidosDoPrograma } from "./janela/pedido-de-abrir";

type Tela =
  | { tipo: "painel"; aba?: Aba; deFora?: { principal: File; apoio: File[] }; deOndeVeio?: string; voltarA?: { arquivo: string; nome: string }; pagina?: AlvoDoPopUp }
  | { tipo: "modelo"; alvo: ModeloParaEditar }
  | { tipo: "trabalho"; arquivo: string; trabalho: Trabalho; novo: boolean; atualizado?: boolean; aPerguntar?: TrabalhoAoAbrir["aPerguntar"]; convertidoDaVersao?: number };

export default function App() {
  const [tela, porTela] = useState<Tela>({ tipo: "painel" });
  // Abrir um trabalho (ou o Editor de modelo) e voltar tem movimento (R14e).
  // Cada troca é uma tela nova, mesmo que o arquivo tenha o nome do que estava aberto (R17a): um trabalho renomeado deixa o
  // nome livre para outro, e a tela do primeiro não pode servir ao segundo.
  const [vez, setVez] = useState(0);
  const setTela = useCallback(
    (nova: Tela) =>
      trocarComTransicao("tela", () => {
        porTela(nova);
        setVez((n) => n + 1);
      }),
    [],
  );
  // O tema vale para o programa todo; o seletor fica no Painel e em Arquivo › Preferências do editor.
  const tema = useTema();
  // A janela nasce escondida e só aparece com a tela desenhada, na cor do tema (R18b).
  const [aVista, setAVista] = useState(false);
  useEffect(() => void mostrarAJanela().then(() => setAVista(true)), [tema.aplicado]);

  useEffect(() => {
    void vigiarFechamento();
  }, []);
  // As anotações carregam com o programa e seguem a Biblioteca, em qualquer tela (R15b).
  useEffect(() => ligarAsAnotacoes(), []);
  // O pop-up "Anotar lendo" pergunta e grava por aqui (R15e): só esta janela tem as anotações.
  useEffect(() => atenderOPopUp(), []);
  // O programa procura a versão nova sozinho (R12c); nada é instalado sem o clique.
  useEffect(() => ligarAAtualizacao(), []);
  // O Ctrl+S nunca abre a janela de salvar do navegador embutido (R8b): o trabalho e o Editor de modelo o atendem antes.
  useEffect(() => ligarOCtrlSDoPrograma(), []);
  // O Ctrl+N nunca abre outra janela do navegador embutido (R8f): a tela Trabalhos e o trabalho o atendem à parte.
  useEffect(() => ligarOCtrlNDoPrograma(), []);
  // O .apud aberto com dois cliques no Explorador (R9d, W25): a tela da frente o abre (src/janela/pedido-de-abrir.ts).
  useEffect(() => ouvirOsPedidosDoPrograma(), []);
  // O "Desfazer" de uma troca de nome com a Biblioteca aberta (R14d): o "Voltar a “…”" segue o trabalho, e não o arquivo.
  useEffect(
    () =>
      ouvirOsNomes((mudancas) =>
        porTela((atual) => {
          if (atual.tipo !== "painel" || !atual.voltarA) return atual;
          const m = mudancaDe(atual.voltarA.arquivo, mudancas);
          return m ? { ...atual, voltarA: { arquivo: m.para, nome: m.nome ?? atual.voltarA.nome }, deOndeVeio: m.para } : atual;
        }),
      ),
    [],
  );

  return (
    <>
      {/* Uma vez só, fora das telas: o programa abre sem a barra do Windows. */}
      <ControlesDaJanela />
      {/* O logo e o crédito do citeproc-js, uma vez, ao abrir o programa. */}
      <TelaDeAbertura aVista={aVista} />
      <BarreiraDeErro key={vez} aoVoltar={() => setTela({ tipo: "painel" })}>
        {tela.tipo === "modelo" ? (
          <EditorDeModelo alvo={tela.alvo} aoVoltar={() => setTela({ tipo: "painel", aba: "modelos" })} temaEscolhido={tema.escolha} aoEscolherTema={tema.escolher} />
        ) : tela.tipo === "trabalho" ? (
          <TelaDoTrabalho
            arquivo={tela.arquivo}
            trabalho={tela.trabalho}
            novo={tela.novo}
            atualizadoAoAbrir={tela.atualizado}
            perguntaDoModelo={tela.aPerguntar}
            convertidoDaVersao={tela.convertidoDaVersao}
            aoVoltar={(deOndeVeio) => setTela({ tipo: "painel", deOndeVeio })}
            aoAbrirABiblioteca={(arquivo, nome) => setTela({ tipo: "painel", aba: "biblioteca", voltarA: { arquivo, nome }, deOndeVeio: arquivo })}
            aoAbrirAPagina={(pagina, arquivo) => setTela({ tipo: "painel", aba: "anotacoes", pagina, deOndeVeio: arquivo })}
            aoAbrirOutro={(arquivo, trabalho, novo, atualizado, aPerguntar, convertidoDaVersao) =>
              setTela({ tipo: "trabalho", arquivo, trabalho, novo, atualizado, aPerguntar, convertidoDaVersao })
            }
            aoImportar={(deFora) => setTela({ tipo: "painel", deFora })}
            temaEscolhido={tema.escolha}
            aoEscolherTema={tema.escolher}
          />
        ) : (
          <Painel
            aoAbrir={(arquivo, trabalho, novo, atualizado, aPerguntar, convertidoDaVersao) =>
              setTela({ tipo: "trabalho", arquivo, trabalho, novo, atualizado, aPerguntar, convertidoDaVersao })
            }
            temaEscolhido={tema.escolha}
            aoEscolherTema={tema.escolher}
            aoEditarModelo={(alvo) => setTela({ tipo: "modelo", alvo })}
            abaInicial={tela.aba}
            trabalhoDeOndeVeio={tela.deOndeVeio}
            {...(tela.voltarA ? { bibliotecaVoltarA: tela.voltarA } : {})}
            {...(tela.pagina ? { paginaInicial: tela.pagina } : {})}
            {...(tela.deFora ? { arquivoDeForaInicial: tela.deFora } : {})}
          />
        )}
      </BarreiraDeErro>
      {/* Os avisos do programa (R6a; M-55): um lugar só, perto da raiz, para todas as telas. */}
      <LugarDosAvisos />
      {/* A dica do mouse de todas as telas (R6n-2): um ouvinte só, para tudo o que leva `data-dica`. */}
      <DicasDoApp />
      {/* A ajuda (R8f): o F1 e o menu Ajuda abrem os atalhos do teclado e o "Sobre o Apud" em qualquer tela. */}
      <AjudaDoApp />
    </>
  );
}
