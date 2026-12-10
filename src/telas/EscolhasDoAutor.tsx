import { useEffect, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { AjudaSeLonga, ExplicacaoEmUmaLinha } from "../editor/Ajuda";
import { avisoDosDados } from "../modelos/notas-das-regras";
import { comInicialMaiuscula, type EscolhaDoAutor } from "../referencias/escolhas";

interface Props {
  escolhas: EscolhaDoAutor[];
  nomeDaNorma: string;
  aoEscolher: (e: EscolhaDoAutor, valor: string) => void;
  /** As obras do trabalho, para o aviso de quando a escolha ainda não muda nada (5c-2: a sigla sem nenhuma sigla no cadastro). */
  referencias?: readonly Referencia[];
}

/** As escolhas do autor: os pontos em que a norma aceita mais de uma forma. Ficam nas Configurações do trabalho. */
export default function EscolhasDoAutor({ escolhas, nomeDaNorma, aoEscolher, referencias = [] }: Props) {
  if (escolhas.length === 0) return <p className="dica-form">A {nomeDaNorma} não tem escolhas para o autor neste ponto.</p>;
  return (
    <section className="escolhas" aria-label="Escolhas do autor">
      <p className="dica-form">A {nomeDaNorma} aceita mais de uma forma nestes pontos. A escolha vale só para este trabalho.</p>
      {agrupar(escolhas).map((g) =>
        g.nome ? (
          <section key={`grupo-${g.nome}`} className="escolhas-grupo" aria-label={g.nome}>
            <h3 className="escolhas-grupo-nome">{g.nome}</h3>
            {g.escolhas.map((e) => (
              <Escolha key={e.chave} e={e} aoEscolher={aoEscolher} referencias={referencias} />
            ))}
          </section>
        ) : (
          g.escolhas.map((e) => <Escolha key={e.chave} e={e} aoEscolher={aoEscolher} referencias={referencias} />)
        ),
      )}
    </section>
  );
}

/** As escolhas seguidas do mesmo grupo (14e, "Notas") ficam juntas; as outras vão soltas, como sempre. */
function agrupar(escolhas: EscolhaDoAutor[]): { nome?: string; escolhas: EscolhaDoAutor[] }[] {
  const saida: { nome?: string; escolhas: EscolhaDoAutor[] }[] = [];
  for (const e of escolhas) {
    const ultimo = saida[saida.length - 1];
    if (ultimo && ultimo.nome === e.grupo && (e.grupo || !ultimo.nome)) ultimo.escolhas.push(e);
    else saida.push({ ...(e.grupo ? { nome: e.grupo } : {}), escolhas: [e] });
  }
  return saida;
}

export function Escolha({ e, aoEscolher, referencias }: { e: EscolhaDoAutor; aoEscolher: Props["aoEscolher"]; referencias: readonly Referencia[] }) {
  const aviso = avisoDosDados(e.chave, e.atual, referencias);
  return (
    <fieldset className="escolha">
      <legend>
        {e.nome}
        {e.explicacao && <AjudaSeLonga texto={e.explicacao} />}
      </legend>
      {e.explicacao && <ExplicacaoEmUmaLinha texto={e.explicacao} />}
      {e.nota && <p className="dica-form escolha-nota">{e.nota}</p>}
      {e.tipo === "texto" ? (
        <CampoDeTexto e={e} aoEscolher={aoEscolher} />
      ) : (
        e.opcoes.map((o) => (
          <label key={o} className="opcao-escolha">
            <input type="radio" name={`escolha-${e.chave}`} checked={e.atual === o} onChange={() => aoEscolher(e, o)} />
            <span>
              {e.rotulos?.[o] ?? comInicialMaiuscula(o)}
              {o === e.padrao && !e.rotulos && <span className="dica-form"> (padrão da norma)</span>}
            </span>
          </label>
        ))
      )}
      {aviso && <p className="aviso-form escolha-aviso">{aviso}</p>}
    </fieldset>
  );
}

/**
 * Uma escolha de texto livre (o título das notas de fim, 14e): grava ao sair do campo ou no Enter, e não a cada tecla.
 * Vazio volta ao valor do modelo.
 */
function CampoDeTexto({ e, aoEscolher }: { e: EscolhaDoAutor; aoEscolher: Props["aoEscolher"] }) {
  const [rascunho, setRascunho] = useState(e.atual);
  useEffect(() => setRascunho(e.atual), [e.atual]);
  const gravar = () => {
    const valor = rascunho.trim() || e.padrao;
    setRascunho(valor);
    if (valor !== e.atual) aoEscolher(e, valor);
  };
  return (
    <input
      type="text"
      className="escolha-texto"
      aria-label={e.nome}
      value={rascunho}
      onChange={(ev) => setRascunho(ev.target.value)}
      onBlur={gravar}
      onKeyDown={(ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          gravar();
        }
      }}
    />
  );
}
