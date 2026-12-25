// O formulário curto da "Nova obra" do "@" (R6i, M-24): três campos (autor, ano e título) numa janelinha embaixo do
// cursor, sem sair da frase. A obra entra no trabalho e na biblioteca com a marca "faltam dados"; "Mais dados…" leva ao
// formulário completo, da gaveta, já com o que foi escrito aqui. O texto "@silva" fica no lugar até a pessoa citar
// (a citação entra no lugar dele) ou fechar (ele continua como texto).

import { useState } from "react";
import { novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import { Janelinha } from "../pecas/Janelinha";
import { noPonto } from "../pecas/posicao";
import type { Posicao } from "./posicao";
import type { Ancora } from "../pecas/useFlutuar";

interface Props {
  /** O que a pessoa digitou depois do "@": vai para o campo do autor. */
  sobrenome: string;
  posicao: Posicao;
  /** O "@…" no texto: a janelinha abre embaixo dele e o acompanha. Sem ele (os testes), vale `posicao`. */
  noTexto?: Ancora;
  /** Os códigos das obras que o trabalho já tem (o da obra nova não repete nenhum). */
  existentes: string[];
  /** "Citar": a obra pronta, para a tela salvar e pôr a citação no lugar do "@…". */
  aoCitar: (obra: Referencia) => void;
  /** "Mais dados…": o formulário completo, com o que já foi escrito. */
  aoMaisDados: (dados: { sobrenome: string; titulo: string; ano: string }) => void;
  /** Fecha deixando o texto como estava. */
  aoFechar: () => void;
}

/** A obra que o formulário curto cria: um livro com o autor, o título e o ano que se escreveu (o tipo se troca no formulário completo). */
export function obraDoFormularioCurto(autor: string, titulo: string, ano: string, existentes: string[]): Referencia {
  const sobrenome = autor.trim();
  const anoLimpo = ano.trim();
  return {
    id: novoIdDeReferencia(existentes),
    tipo: "livro",
    autores: sobrenome ? [{ sobrenome }] : [],
    titulo: titulo.trim(),
    ...(/^\d{4}$/.test(anoLimpo) ? { data: { ano: Number(anoLimpo) } } : {}),
  };
}

export default function JanelinhaDaObraNova({ sobrenome, posicao, noTexto, existentes, aoCitar, aoMaisDados, aoFechar }: Props) {
  const [autor, setAutor] = useState(sobrenome);
  const [ano, setAno] = useState("");
  const [titulo, setTitulo] = useState("");
  const [ancora] = useState<Ancora>(() => noTexto ?? noPonto(posicao.x, posicao.y - 6));
  const anoInvalido = ano.trim() !== "" && !/^\d{4}$/.test(ano.trim());
  const podeCitar = titulo.trim() !== "" && !anoInvalido;

  const citar = () => {
    if (podeCitar) aoCitar(obraDoFormularioCurto(autor, titulo, ano, existentes));
  };
  const enter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    citar();
  };

  return (
    <Janelinha nome="Nova obra" titulo="Nova obra" apoio="faltam dados" aoRolar="ficar" ancora={ancora} largura={380} aoFechar={aoFechar}>
      <div className="citar-janelinha citar-obra-nova" onKeyDown={enter}>
        <div className="citar-obra-nova__linha">
          <span className="citar-campo">
            <span className="citar-campo__nome">Autor (sobrenome)</span>
            <CampoDeTexto rotulo="Autor (sobrenome)" value={autor} onChange={setAutor} autoComplete="off" {...(sobrenome ? {} : { "data-foco-inicial": "" })} />
          </span>
          <span className="citar-campo citar-campo--ano">
            <span className="citar-campo__nome">Ano</span>
            <CampoDeTexto rotulo="Ano" value={ano} onChange={setAno} inputMode="numeric" maxLength={4} autoComplete="off" aria-invalid={anoInvalido || undefined} />
          </span>
        </div>
        <span className="citar-campo">
          <span className="citar-campo__nome">Título</span>
          <CampoDeTexto rotulo="Título" value={titulo} onChange={setTitulo} autoComplete="off" {...(sobrenome ? { "data-foco-inicial": "" } : {})} />
        </span>
        <div className="citar-acoes">
          <Botao variante="quieto" onClick={() => aoMaisDados({ sobrenome: autor, titulo, ano })}>
            Mais dados…
          </Botao>
          <Botao variante="principal" disabled={!podeCitar} onClick={citar}>
            Citar
          </Botao>
        </div>
      </div>
    </Janelinha>
  );
}
