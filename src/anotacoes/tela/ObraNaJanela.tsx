// A janela da obra aberta pela aba Anotações (R15c): "Nova obra" e "Editar a obra…", a mesma da Biblioteca.

import { cadastrarNaBiblioteca, mudarNaBiblioteca, obraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../../biblioteca/guardada";
import { avisar } from "../../pecas/Aviso";
import { fraseDaCorrecao } from "../../telas/obras/correcao-em-outros";
import { JanelaDaObra } from "../../telas/obras/JanelaDaObra";
import { estiloDaBiblioteca } from "../../telas/obras/TelaBiblioteca";
import type { DadosDasAnotacoes } from "./dados";

interface Props {
  dados: DadosDasAnotacoes;
  loja: LojaDaBiblioteca;
  /** A obra que se edita; sem ela, é uma nova. */
  codigo?: string;
  aoSalvar: (codigo: string) => void;
  aoFechar: () => void;
  /** "Continuar", no aviso de uma obra que não foi salva. */
  aoReabrir: () => void;
}

export function ObraNaJanela({ dados, loja, codigo, aoSalvar, aoFechar, aoReabrir }: Props) {
  const { biblioteca, uso } = dados;
  if (!biblioteca) return null;
  const editando = codigo ? obraDaBiblioteca(biblioteca, codigo) : undefined;
  return (
    <JanelaDaObra
      base={editando?.obra}
      existentes={biblioteca.obras.map((o) => o.codigo)}
      outras={biblioteca.obras.map((o) => o.obra)}
      estilo={estiloDaBiblioteca()}
      aoSalvar={(r) => {
        const agora = new Date().toISOString();
        const feito = loja.mudar((b) => {
          if (codigo) return { biblioteca: mudarNaBiblioteca(b, codigo, r, agora), valor: codigo };
          const c = cadastrarNaBiblioteca(b, r, agora);
          return { biblioteca: c.biblioteca, valor: c.obra.codigo };
        });
        aoFechar();
        if (!feito) return;
        const frase = codigo ? fraseDaCorrecao((uso?.get(codigo) ?? []).map((u) => u.nome)) : null;
        if (frase) avisar({ texto: frase });
        aoSalvar(feito.valor);
      }}
      aoCancelar={aoFechar}
      aoFecharComRascunho={() => {
        aoFechar();
        avisar({ texto: "Obra não salva", acoes: [{ rotulo: "Continuar", aoClicar: aoReabrir }] });
      }}
    />
  );
}
