// A folha da janela "Novo trabalho" (R4b-4, R6g): à direita do formulário, uma folha grande, na letra do Apud, com o título
// que a pessoa escreve e as seções do tipo escolhido, cada uma com linhas de texto embaixo. Mostra como o trabalho começa.
// A folha é branca nos dois temas (como a página do PDF) e some por baixo da janela num degradê.

import { descricaoDoTipo } from "../../documento/tipos-de-trabalho";
import type { TipoDeTrabalho } from "../../documento/modelo";

/** As larguras (em %) das linhas de texto de mentira, em grupos que se repetem de seção em seção. */
const PADROES: readonly (readonly number[])[] = [
  [100, 94, 58],
  [100, 100, 72, 38],
  [96, 100, 64],
  [100, 88],
];

function LinhasDeTexto({ grupo }: { grupo: number }) {
  return (
    <div className="cm-folha__linhas" aria-hidden="true">
      {PADROES[grupo % PADROES.length].map((largura, i) => (
        <span key={i} className="cm-folha__linha" style={{ width: `${largura}%` }} />
      ))}
    </div>
  );
}

/** O que o leitor de tela ouve no lugar do desenho: as seções que o tipo traz. */
export function descricaoDaFolha(tipo: TipoDeTrabalho): string {
  const secoes = descricaoDoTipo(tipo).secoes.map((s) => (s.tipo === "referencias" ? "Referências" : s.titulo));
  return secoes.length ? `Como o trabalho começa: as seções ${secoes.join(", ")}.` : "Como o trabalho começa: uma página em branco.";
}

export function FolhaDoNovoTrabalho({ titulo, tipo }: { titulo: string; tipo: TipoDeTrabalho }) {
  const secoes = descricaoDoTipo(tipo).secoes;
  const escrito = titulo.trim();
  return (
    <div className="cm-folha-palco">
      <div className="cm-folha" role="img" aria-label={descricaoDaFolha(tipo)}>
        <p className="cm-folha__titulo" data-vazio={escrito ? undefined : ""}>
          {escrito || "Título do trabalho"}
        </p>
        {secoes.length === 0 ? (
          <>
            <LinhasDeTexto grupo={0} />
            <LinhasDeTexto grupo={1} />
            <LinhasDeTexto grupo={2} />
          </>
        ) : (
          secoes.map((s, i) => (
            <section key={i} className="cm-folha__secao">
              <p className="cm-folha__nome" data-nivel={s.tipo === "secao" ? s.nivel : 1}>
                {s.tipo === "referencias" ? "Referências" : s.titulo}
              </p>
              <LinhasDeTexto grupo={i} />
            </section>
          ))
        )}
      </div>
    </div>
  );
}
