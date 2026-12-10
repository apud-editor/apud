// O endereço de uma obra na internet, como a pessoa escreve e como o Apud guarda (R0c-2; B-D12).
//
// Quem escreve "www.ibge.gov.br/censo" quer dizer "https://www.ibge.gov.br/censo". Sem o começo, o citeproc
// trata o endereço como um DOI e o link da lista leva para "https://doi.org/www.ibge.gov.br/censo". O formulário
// completa o endereço ao salvar (e a R0c-8 fará o mesmo ao trazer obras de fora).
//
// Função pura, sem tela e sem rede.

/** Já tem o começo ("https:", "ftp:", "mailto:", "file:"…). Os dois-pontos seguidos de número são da porta ("exemplo.org:8080"). */
const TEM_ESQUEMA = /^[a-z][a-z0-9+.-]*:(?!\d)/i;
/** Começa com "www." ou com um domínio ("ibge.gov.br", "g1.globo.com"), seguido do fim, de uma porta, do caminho ou da pergunta. */
const COMECA_COM_DOMINIO = /^(?:www\.|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?=$|[:/?#]))/i;

/** O endereço com "https://" quando a pessoa o escreveu sem; o resto fica como veio. */
export function completarEndereco(endereco: string): string {
  if (!endereco || TEM_ESQUEMA.test(endereco) || !COMECA_COM_DOMINIO.test(endereco)) return endereco;
  return `https://${endereco}`;
}
