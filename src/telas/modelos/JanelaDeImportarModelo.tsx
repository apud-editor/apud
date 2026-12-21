// "Importar…" um modelo que alguém mandou (parte 4b-3, decisão 6; refeita na R6h com as peças, pendência 28): diz o que
// vai entrar, o que o Apud avisou ao conferir e, quando a pessoa já tem um modelo igual mais velho, pergunta se atualiza
// o dela ou guarda o recebido como cópia. A conta é de modelos/importar.ts; o resumo, de mandar-e-importar.ts.

import { useState } from "react";
import type { PlanoDeImportacao } from "../../modelos/importar";
import { Botao } from "../../pecas/Botao";
import { EscolhaComDescricao } from "../../pecas/Escolha";
import { Janela } from "../../pecas/Janela";
import { nomeEntreAspas } from "../../percurso/aspas";
import { resumoDoPlano } from "../mandar-e-importar";

interface Props {
  /** O nome do arquivo que a pessoa escolheu. */
  arquivo: string;
  /** O que vai acontecer com a escolha de agora. */
  plano: PlanoDeImportacao;
  /**
   * O plano se a pessoa atualizar o dela. A pergunta sai dele, e não de `plano`: com "guardar como cópia" o plano não
   * atualiza nada, e a pergunta sumiria junto, sem a pessoa poder voltar atrás.
   */
  planoSeAtualizar: PlanoDeImportacao;
  /** Atualizar o modelo que a pessoa já tem (o padrão) ou guardar o recebido como cópia. */
  atualizar: boolean;
  aoMudarAtualizar: (atualizar: boolean) => void;
  /** Grava; um erro fica escrito na janela, e ela continua aberta. */
  aoImportar: () => Promise<void>;
  aoCancelar: () => void;
}

export function JanelaDeImportarModelo({ arquivo, plano, planoSeAtualizar, atualizar, aoMudarAtualizar, aoImportar, aoCancelar }: Props) {
  const r = resumoDoPlano(plano);
  const pergunta = resumoDoPlano(planoSeAtualizar).atualizam;
  const [erro, setErro] = useState<string | null>(null);
  const [fazendo, setFazendo] = useState(false);

  const importar = async () => {
    setFazendo(true);
    setErro(null);
    try {
      await aoImportar();
    } catch (e) {
      setErro((e as Error).message);
      setFazendo(false);
    }
  };

  const um = pergunta.length === 1;
  return (
    <Janela
      titulo={`Importar o modelo ${nomeEntreAspas(r.nome)}`}
      largura={520}
      aoFechar={aoCancelar}
      acoes={
        <>
          <Botao altura={36} onClick={aoCancelar}>
            {r.nadaMuda ? "Fechar" : "Cancelar"}
          </Botao>
          {r.nadaMuda ? null : (
            <Botao altura={36} variante="principal" disabled={fazendo} onClick={() => void importar()}>
              Importar
            </Botao>
          )}
        </>
      }
    >
      <div className="tm-importar">
        <p className="tm-importar__arquivo">{arquivo}</p>
        {r.nadaMuda ? <p>Você já tem este modelo, igual a este.</p> : null}
        {r.entram.length > 0 ? (
          <div className="tm-importar__bloco">
            <p className="tm-importar__rotulo">{r.entram.length === 1 ? "Entra nos seus modelos" : "Entram nos seus modelos"}</p>
            <ul className="tm-importar__lista">
              {r.entram.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {planoSeAtualizar.atualiza ? (
          <div className="tm-importar__bloco">
            <p className="tm-importar__rotulo">{um ? "Você já tem este modelo, numa revisão mais velha" : "Você já tem estes modelos, numa revisão mais velha"}</p>
            <EscolhaComDescricao
              rotulo="O que fazer com o recebido"
              opcoes={[
                { valor: "atualizar", rotulo: um ? "Atualizar o meu" : "Atualizar os meus", descricao: pergunta.map((a) => `${a.nome}: revisão ${a.de} → ${a.para}`).join("; ") },
                { valor: "copia", rotulo: "Guardar o recebido como cópia", descricao: "Com “(recebido)” no nome, sem mexer no meu." },
              ]}
              valor={atualizar ? "atualizar" : "copia"}
              aoMudar={(v) => aoMudarAtualizar(v === "atualizar")}
            />
          </div>
        ) : null}
        {plano.avisos.length > 0 ? (
          <ul className="tm-importar__avisos" aria-label="O que o programa avisa">
            {plano.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        ) : null}
        {erro ? (
          <p className="tm-importar__erro" role="alert">
            {erro}
          </p>
        ) : null}
      </div>
    </Janela>
  );
}
