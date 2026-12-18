// Exportar as obras para outro programa (5f-4b; R6j, M-51): o botão "Exportar…" com os três formatos.
//
// Escolha do Francisco (06/12/2026): um botão só, e o menu pergunta o formato: CSL-JSON ("não perde nada"), BibTeX ou
// RIS. Depois abre a janela "Salvar como" do Windows. Leva as obras do lugar: as do trabalho (na gaveta), as da
// biblioteca (no Painel) ou as escolhidas com "Selecionar". O menu é a peça `Menu` (R6j): fecha como os outros
// (clicar fora, o Esc, o Tab), e as setas andam pelos formatos. Até a R6j ele se chamava "Levar…" (escolha 13: os nomes
// são "Importar…" e "Exportar…"). As contas estão em src/trazer; aqui só se liga.

import { useRef, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { arquivosDeObras } from "../arquivos/armazenamento";
import { DADOS_DO_FORMATO, FORMATOS_DE_OBRAS, textoParaLevar, type FormatoDeObras } from "../trazer/arquivo";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { avisar } from "../pecas/Aviso";
import { Botao, type AlturaDoBotao } from "../pecas/Botao";
import { Menu, type ItemDoMenu } from "../pecas/Menu";

interface Props {
  obras: readonly Referencia[];
  /** O nome do arquivo, sem a extensão ("Biblioteca do Apud", ou o nome do trabalho). */
  nomeDoArquivo: string;
  /** A altura do botão: 36 no alto da Biblioteca, 28 na gaveta e no cartão de "Selecionar". */
  altura?: AlturaDoBotao;
  /** O texto do botão (o padrão é "Exportar…"). */
  texto?: string;
  /** Só os testes trocam: quem grava o arquivo. */
  levar?: (nomeSugerido: string, texto: string) => Promise<string | null>;
}

/** Os formatos como itens do menu: o nome e, embaixo, para que serve. */
export function itensDosFormatos(aoEscolher: (f: FormatoDeObras) => void): ItemDoMenu[] {
  return FORMATOS_DE_OBRAS.map((f) => ({ tipo: "item", id: f, rotulo: DADOS_DO_FORMATO[f].nome, detalhe: DADOS_DO_FORMATO[f].frase, aoEscolher: () => aoEscolher(f) }));
}

const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

/** A frase do aviso depois de exportar. */
export const fraseDoExportado = (n: number, formato: FormatoDeObras, onde: string) =>
  `${plural(n)} em ${DADOS_DO_FORMATO[formato].nome} para ${onde}.${formato === "csl-json" ? "" : " Alguns dados só o CSL-JSON guarda."}`;

export default function LevarObras({ obras, nomeDoArquivo, altura = 28, texto = "Exportar…", levar = arquivosDeObras.levar }: Props) {
  const [aberto, setAberto] = useState(false);
  const [levando, setLevando] = useState(false);
  const espera = useEspera(levando);
  const botao = useRef<HTMLButtonElement>(null);

  const escolher = async (formato: FormatoDeObras) => {
    setLevando(true);
    try {
      const conteudo = await textoParaLevar(formato, obras);
      const onde = await levar(`${nomeDoArquivo}${DADOS_DO_FORMATO[formato].extensao}`, conteudo);
      // Cancelou a janela "Salvar como": não houve nada para contar.
      if (onde) avisar({ texto: `Exportei ${fraseDoExportado(obras.length, formato, onde)}` });
    } catch (e) {
      avisar({ texto: e instanceof Error ? e.message : "Não consegui exportar as obras.", erro: true });
    } finally {
      setLevando(false);
    }
  };

  return (
    <span className="levar-obras">
      <Botao
        ref={botao}
        altura={altura}
        icone="exportar"
        disabled={obras.length === 0 || levando}
        title={obras.length === 0 ? "Ainda não há obras para exportar" : "Exportar as obras para o Zotero, o Mendeley ou outro programa"}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
        onKeyDown={(e) => {
          if (!aberto && e.key === "ArrowDown") {
            e.preventDefault();
            setAberto(true);
          }
        }}
      >
        {texto}
      </Botao>
      {(levando || espera.visivel) && (
        <span className="levar-obras__espera" role="status">
          <AbelhaDaEspera pronto={espera.pronto} aoTerminar={espera.terminou} />
          Preparando o arquivo
        </span>
      )}
      {aberto ? <Menu rotulo="Formato do arquivo" largura={320} ancora={botao} itens={itensDosFormatos((f) => void escolher(f))} aoFechar={() => setAberto(false)} /> : null}
    </span>
  );
}
