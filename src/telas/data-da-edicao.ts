// A "Última edição" de um trabalho (R9a, W9): a data que a lista da tela Trabalhos mostra e pela qual ela ordena. Ela fica
// dentro do arquivo (`modificadoEm`) e só muda quando a pessoa mexe no trabalho. Abrir um trabalho pode fazer o Apud gravá-lo
// sem a pessoa ter mexido em nada (um arquivo de versão antiga convertido, o modelo de agora que entrou sozinho, uma obra
// juntada na Biblioteca, o texto que o editor arruma ao abrir): essas gravações levam a data de antes, e o trabalho não sobe
// na lista. A cópia de segurança de antes da conversão continua (salvamento.ts, `comCopiaAntesDeGravar`).
//
// Como saber que foi a pessoa: depois de ela apertar uma tecla, clicar, colar, recortar ou soltar algo na tela, as mudanças
// contam como dela. Antes disso (o que acontece sozinho ao abrir), não.

import { useEffect, useMemo } from "react";

/** Os gestos que dizem que a pessoa está mexendo na tela. */
export const GESTOS_DA_PESSOA = ["keydown", "pointerdown", "paste", "cut", "drop"] as const;

export class DataDaEdicao {
  private pessoaMexeu = false;
  constructor(private valor: string) {}

  /** A data que vai para o arquivo na próxima gravação. */
  get atual(): string {
    return this.valor;
  }

  /** Desfazer uma troca de nome (R14d): se nada mudou depois dela, a data volta à de antes. */
  voltar(de: string, para: string) {
    if (this.valor === de) this.valor = para;
  }

  /** A pessoa fez um gesto na tela (tecla, clique, colar…): o que mudar daqui em diante é dela. */
  mexeu() {
    this.pessoaMexeu = true;
  }

  /** O trabalho mudou. Se foi a pessoa, a data passa a ser agora; se foi o Apud sozinho (ao abrir), fica a de antes. */
  mudou(agora: Date = new Date()) {
    if (this.pessoaMexeu) this.valor = agora.toISOString();
  }
}

/** A data da última edição do trabalho aberto, que escuta os gestos da pessoa na tela. Uma por arquivo aberto. */
export function useDataDaEdicao(arquivo: string, inicial: string): DataDaEdicao {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const data = useMemo(() => new DataDaEdicao(inicial), [arquivo]);
  useEffect(() => {
    const mexeu = () => data.mexeu();
    for (const g of GESTOS_DA_PESSOA) document.addEventListener(g, mexeu, true);
    return () => {
      for (const g of GESTOS_DA_PESSOA) document.removeEventListener(g, mexeu, true);
    };
  }, [data]);
  return data;
}
