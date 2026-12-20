// A janela "Atalhos do teclado" (R8f, linha 71; pergunta 13): o menu Ajuda e o F1 a abrem, em todas as telas.
// A busca no alto acha pelo que o atalho faz, pelas teclas ou por palavras parecidas; embaixo, os cinco grupos curtos
// (escrever, inserir, citar, ver e o programa), com o que faz à esquerda e as teclas à direita. A lista vem do código
// (lista-de-atalhos.ts). O Esc fecha; com texto na busca, o primeiro Esc limpa a busca (como nas Configurações).

import { useMemo, useState } from "react";
import { CampoDeTexto } from "../../pecas/Campo";
import { Janela } from "../../pecas/Janela";
import { buscarAtalhos, teclasNaTela } from "./lista-de-atalhos";

export function JanelaDeAtalhos({ aoFechar, emPalco }: { aoFechar: () => void; emPalco?: boolean }) {
  const [consulta, setConsulta] = useState("");
  const grupos = useMemo(() => buscarAtalhos(consulta), [consulta]);
  const fecharOuLimpar = () => {
    const campo = document.activeElement;
    if (campo instanceof HTMLInputElement && campo.closest(".at-busca") && consulta) setConsulta("");
    else aoFechar();
  };
  return (
    <Janela titulo="Atalhos do teclado" aoFechar={fecharOuLimpar} largura={560} {...(emPalco ? { emPalco } : {})}>
      <div className="at-janela">
        <div className="at-busca">
          <CampoDeTexto type="search" rotulo="Procurar atalho" placeholder="Procurar atalho (ex.: nota)" value={consulta} onChange={setConsulta} />
        </div>
        {grupos.length === 0 ? (
          <p className="at-nada" role="status">{`Nenhum atalho para “${consulta.trim()}”.`}</p>
        ) : (
          grupos.map((g) => (
            <section key={g.id} className="at-grupo" aria-labelledby={`at-grupo-${g.id}`}>
              <h3 id={`at-grupo-${g.id}`} className="at-grupo__nome">
                {g.nome}
              </h3>
              <dl className="at-grupo__lista">
                {g.atalhos.map((a) => (
                  <div key={a.acao} className="at-linha">
                    <dt className="at-linha__acao">{a.acao}</dt>
                    <dd className="at-linha__teclas">{teclasNaTela(a)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))
        )}
      </div>
    </Janela>
  );
}
