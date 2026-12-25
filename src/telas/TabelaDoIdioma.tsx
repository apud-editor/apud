// A tabela de um idioma no Editor de modelo (3n-4d): cada palavra em português ao lado da tradução, mais os moldes da
// data e os meses. Um campo vazio quer dizer "sem tradução": a palavra sai como no modelo. Cada campo grava ao sair dele
// (Tab ou clique fora) ou no Enter; Esc volta ao que estava. As contas estão em idiomas-do-modelo.ts.

import { erroNaTela } from "../editor/erro-na-tela";
import { useState } from "react";
import type { ModeloResolvido } from "../modelos/tipos";
import { Botao } from "../pecas/Botao";
import { CampoDeTexto } from "../pecas/Campo";
import CartaoDeLinhas from "./CartaoDeLinhas";
import { escritaDoCampo, gruposDoIdioma, type LinhaDoIdioma } from "./idiomas-do-modelo";

type Resultado = { ok: true } | { ok: false; erro: string };

interface Props {
  /** O elemento do idioma: "idiomas.ingles". */
  elemento: string;
  modelo: ModeloResolvido;
  deCima: ModeloResolvido;
  nomeDoModelo: string;
  nomeDeCima: string;
  /** Escreve uma propriedade no modelo (a mesma conta do painel). */
  aoEscrever: (elemento: string, propriedade: string, texto: string) => Resultado;
}

export default function TabelaDoIdioma({ elemento, modelo, deCima, nomeDoModelo, nomeDeCima, aoEscrever }: Props) {
  const grupos = gruposDoIdioma(modelo, deCima, elemento, nomeDoModelo);
  const [erro, setErro] = useState<{ propriedade: string; texto: string } | null>(null);
  const escrever = (propriedade: string, texto: string) => {
    const r = aoEscrever(elemento, propriedade, texto);
    setErro(r.ok ? null : { propriedade, texto: erroNaTela(r.erro) });
    return r.ok;
  };
  return (
    <div className="ti-tabela">
      {grupos.map((g) => (
        <CartaoDeLinhas key={g.titulo} titulo={g.titulo}>
          {g.linhas.map((l) => (
            <LinhaDaTabela
              key={`${elemento}/${l.propriedade}`}
              id={`ti-${elemento}-${l.propriedade}`}
              l={l}
              ehData={g.titulo === "Datas"}
              nomeDeCima={nomeDeCima}
              erro={erro?.propriedade === l.propriedade ? erro.texto : null}
              aoGravar={(texto) => escrever(l.propriedade, texto)}
              aoVoltar={() => l.doDeCima !== undefined && escrever(l.propriedade, l.doDeCima)}
            />
          ))}
        </CartaoDeLinhas>
      ))}
    </div>
  );
}

function LinhaDaTabela({
  id,
  l,
  ehData,
  nomeDeCima,
  erro,
  aoGravar,
  aoVoltar,
}: {
  id: string;
  l: LinhaDoIdioma;
  ehData: boolean;
  nomeDeCima: string;
  erro: string | null;
  aoGravar: (texto: string) => boolean;
  aoVoltar: () => void;
}) {
  // O rascunho só existe enquanto a pessoa escreve; fora disso o campo mostra o que vale no modelo.
  const [rascunho, setRascunho] = useState<string | null>(null);
  const mostrado = rascunho ?? l.campo;
  const gravar = () => {
    if (rascunho === null) return;
    const texto = rascunho;
    setRascunho(null);
    // Nada mudou: nada se escreve.
    if (texto.trim() === l.campo.trim()) return;
    aoGravar(escritaDoCampo(l.propriedade, texto, ehData));
  };
  return (
    <div className="pc-linha ti-linha" data-propriedade={l.propriedade}>
      <label className="ti-palavra" htmlFor={id}>
        {l.rotulo}
      </label>
      <CampoDeTexto
        id={id}
        rotulo={l.rotulo}
        value={mostrado}
        quebra
        placeholder={ehData ? undefined : "sem tradução"}
        autoComplete="off"
        spellCheck={false}
        onChange={setRascunho}
        onBlur={gravar}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLElement).blur();
          else if (e.key === "Escape" && rascunho !== null) {
            e.stopPropagation();
            setRascunho(null);
          }
        }}
      />
      {l.alterado && l.doDeCima !== undefined && (
        <span className="ti-voltar">
          <Botao variante="quieto" altura={24} onClick={aoVoltar} data-dica={`Voltar ao da ${nomeDeCima}: ${l.doDeCima}`}>
            Voltar
          </Botao>
        </span>
      )}
      {erro && (
        <p className="pc-erro ti-erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
