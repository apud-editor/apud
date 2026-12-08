// A lista "Idioma do trabalho" (3n-3a, 3n-4d): os seis idiomas do Apud. Fica nas Configurações (aba Trabalho) e no
// primeiro passo do Assistente do trabalho novo; a mesma peça nos dois lugares.

import { IDIOMAS_DO_APUD, idiomaDoApud } from "../modelos/idiomas";

export default function SeletorDoIdioma({ codigo, aoMudar }: { codigo: string | undefined; aoMudar: (codigo: string) => void }) {
  return (
    <select className="seletor idioma-do-trabalho" aria-label="Idioma do trabalho" value={idiomaDoApud(codigo).codigo} onChange={(e) => aoMudar(e.target.value)}>
      {IDIOMAS_DO_APUD.map((i) => (
        <option key={i.codigo} value={i.codigo}>
          {i.nome}
        </option>
      ))}
    </select>
  );
}
