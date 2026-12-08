// Marcar o idioma de um trecho (3n-4d): o que o editor do texto, o da nota e os campos da Abertura têm em comum. Quem
// usa chama `abrir()` (pelo atalho Alt+L ou pelo menu) e põe `janelinha` na tela; ela também traz o aviso de quando o
// trecho não vale (o cursor num espaço sem palavra, por exemplo). `editor` diz qual editor vale agora, que no texto muda
// entre o do texto e o da nota.

import type { Editor } from "@tiptap/core";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ControleDaMarcaDoIndice } from "./edicao-do-termo";
import { marcarIdioma, tirarIdioma, trechoDoIdioma, type TrechoDoIdioma } from "./idioma-na-tela";
import JanelinhaDoIdioma from "./JanelinhaDoIdioma";

export function useMarcaDoIdioma(editor: () => Editor | null): { abrir: () => void; janelinha: ReactNode } {
  const controle = useMemo(() => new ControleDaMarcaDoIndice<TrechoDoIdioma>(), []);
  const estado = useSyncExternalStore(controle.ouvir, controle.ler, controle.ler);
  const editorAgora = useRef(editor);
  editorAgora.current = editor;
  const [aviso, setAviso] = useState<string | null>(null);
  // O aviso some sozinho.
  useEffect(() => {
    if (!aviso) return;
    const hora = window.setTimeout(() => setAviso(null), 6000);
    return () => window.clearTimeout(hora);
  }, [aviso]);

  const abrir = () => {
    const e = editorAgora.current();
    if (!e) return;
    const r = trechoDoIdioma(e.state);
    if (!r.ok) {
      setAviso(r.motivo);
      return;
    }
    setAviso(null);
    const v = e.view;
    const ini = v.coordsAtPos(r.trecho.from);
    const fim = v.coordsAtPos(r.trecho.to);
    controle.abrir(r.trecho, { x: ini.left, y: Math.max(ini.bottom, fim.bottom) + 6, acima: ini.top - 6 });
  };

  const fechar = () => {
    controle.fechar();
    editorAgora.current()?.commands.focus();
  };
  const aplicar = (conta: (e: Editor, t: TrechoDoIdioma) => ReturnType<typeof marcarIdioma>) => {
    const e = editorAgora.current();
    const t = controle.ler().trecho;
    const tr = e && t ? conta(e, t) : null;
    if (e && tr) e.view.dispatch(tr);
    fechar();
  };

  const avisoNaTela = aviso ? (
    <div className="aviso-do-tipo" role="status">
      <span>{aviso}</span>
    </div>
  ) : null;

  const janelinha =
    estado.aberta && estado.trecho ? (
      <JanelinhaDoIdioma
        key={`idioma-${estado.chave}`}
        estado={estado}
        ancora={() => {
          const e = editorAgora.current();
          const t = controle.ler().trecho;
          if (!e || !t) return null;
          try {
            const ini = e.view.coordsAtPos(t.from);
            const fim = e.view.coordsAtPos(t.to);
            return { isConnected: true, getBoundingClientRect: () => ({ left: ini.left, top: ini.top, bottom: fim.bottom }) } as unknown as Element;
          } catch {
            return null;
          }
        }}
        aoFechar={fechar}
        aoEscolher={(codigo) => aplicar((e, t) => marcarIdioma(e.state, t, codigo))}
        aoTirar={() => aplicar((e, t) => tirarIdioma(e.state, t))}
      />
    ) : null;

  return {
    abrir,
    janelinha: (
      <>
        {janelinha}
        {avisoNaTela}
      </>
    ),
  };
}
