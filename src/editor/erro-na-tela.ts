// A mensagem de um valor recusado, como a pessoa a lê (R19b): começa com maiúscula ("“Tamanho” precisa ser…"). A regra que a
// escreve não muda: ela também escreve os erros dos arquivos de modelo.

export function erroNaTela(erro: string): string {
  return erro.replace(/^(“?)(\p{Ll})/u, (_, aspas: string, letra: string) => aspas + letra.toLocaleUpperCase("pt-BR"));
}
