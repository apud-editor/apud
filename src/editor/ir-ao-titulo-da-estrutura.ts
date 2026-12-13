// Clicar num item da Estrutura leva ao bloco dele (R2d-2, M-27). Um bloco que cabe na folha fica no meio dela. Um mais alto que a
// folha (a lista de referências) começa no alto, pelo título: no meio, a pessoa via o meio da lista, e o cursor, posto no bloco, a
// arrastava para o fim.

export function alinhamentoAoIrAoBloco(alturaDoBloco: number, alturaDaFolha: number): { bloco: "center" | "start"; rolarAoCursor: boolean } {
  const alto = alturaDoBloco > alturaDaFolha;
  return { bloco: alto ? "start" : "center", rolarAoCursor: !alto };
}
