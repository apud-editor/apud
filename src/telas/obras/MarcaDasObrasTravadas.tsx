// A marca de estado "Obras travadas" (R3c, R5a; R6j): no cabeçalho, ao lado do selo do modelo (depois de "Modelo
// mudou", quando houver), enquanto o trabalho estiver travado. O clique abre a janelinha: desde quando, e "Destravar…".

import { useRef, useState } from "react";
import { Botao } from "../../pecas/Botao";
import { MarcaDeEstado } from "../../pecas/Etiqueta";
import { Janelinha } from "../../pecas/Janelinha";

/** "desde 18 de dezembro de 2026" (a data em que o trabalho foi travado). */
export function desdeQuando(travadasEm: string): string {
  const d = new Date(travadasEm);
  if (Number.isNaN(d.getTime())) return "";
  return `Desde ${d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}`;
}

export function MarcaDasObrasTravadas({ travadasEm, aoDestravar }: { travadasEm: string; aoDestravar: () => void }) {
  const [aberta, setAberta] = useState(false);
  const marca = useRef<HTMLButtonElement>(null);
  return (
    <>
      <MarcaDeEstado ref={marca} aberta={aberta} aoClicar={() => setAberta((a) => !a)}>
        Obras travadas
      </MarcaDeEstado>
      {aberta ? (
        <Janelinha nome="Obras travadas" titulo="Obras travadas" apoio={desdeQuando(travadasEm) || undefined} ancora={marca} largura={320} aoFechar={() => setAberta(false)}>
          <div className="ob-marca-travadas">
            <Botao
              altura={32}
              icone="destravado"
              onClick={() => {
                setAberta(false);
                aoDestravar();
              }}
            >
              Destravar as obras…
            </Botao>
          </div>
        </Janelinha>
      ) : null}
    </>
  );
}
