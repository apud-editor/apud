import { useEffect, useState } from "react";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";

/** A biblioteca na tela: carrega uma vez e acompanha as mudanças e as gravações que falham. */
export function useBibliotecaDaPessoa(loja: LojaDaBiblioteca | undefined) {
  const [, atualizar] = useState(0);
  useEffect(() => {
    if (!loja) return;
    let vivo = true;
    void loja.carregar().then(() => vivo && atualizar((v) => v + 1));
    const parar = loja.ouvir(() => atualizar((v) => v + 1));
    return () => {
      vivo = false;
      parar();
    };
  }, [loja]);
  return { estado: loja?.estado() ?? null, biblioteca: loja?.atual() ?? null, erroAoGravar: loja?.erroAoGravar() ?? null };
}
