// As frases de exemplo do painel (etapa 3k-2): embaixo de algumas linhas, uma
// frase curta diz o que a opção faz, com o valor de agora ("i, ii, iii… e
// depois 1, 2, 3"; "Ex.: I. Introdução"). Funções puras: leem o modelo do
// trabalho (com as escolhas) pelas mesmas contas do PDF.

import { distanciasMudadas, numeracaoDasPaginas, emFrenteEVerso, type FormatoDoNumero } from "../forma/pagina";
import { lugarNoTrabalho } from "../forma/ilustracoes";
import { numeroNaForma, numeroRomano } from "../modelos/algarismos";
import { numeracaoPorCapitulo } from "../modelos/ilustracoes";
import { formaDoNumeroDosTitulos } from "../modelos/titulos";
import type { ModeloResolvido } from "../modelos/tipos";
import { COMECOS_DAS_LINHAS, LUGAR_DAS_LISTAS } from "../modelos/elementos";
import { saiNumerado } from "../modelos/ponte";
import { valorEfetivo } from "../modelos/herdar";

const escrito = (n: number, formato: FormatoDoNumero) => (formato === "1" ? String(n) : formato === "i" ? numeroRomano(n).toLocaleLowerCase("pt-BR") : numeroRomano(n));
const tres = (de: number, formato: FormatoDoNumero) => `${[de, de + 1, de + 2].map((n) => escrito(n, formato)).join(", ")}…`;

/** O exemplo da numeração em partes: "i, ii, iii… e depois 1, 2, 3…". */
export function exemploDaNumeracao(modelo: ModeloResolvido): string {
  const { antesDoTexto: antes, texto } = numeracaoDasPaginas(modelo);
  // R27o-8: sem número em página nenhuma.
  if (texto.lugar.vertical === "nenhum") return "As páginas contam, mas o número não aparece nelas; o sumário e as listas mostram a página.";
  // Com três páginas antes do texto, no exemplo.
  const doTexto = tres(texto.contagem === "recomeça em 1" ? 1 : 4, texto.formato);
  if (!antes.aparece) return `Exemplo, com três páginas antes do texto: elas contam, mas o número não aparece; o texto segue ${doTexto}`;
  return `Exemplo, com três páginas antes do texto: ${tres(1, antes.formato)} e depois ${doTexto}`;
}

const emCentimetros = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} cm`;

const SO_EM_FRENTE_E_VERSO = "Só vale quando a impressão é frente e verso.";

/** A frase de uma seção do painel (o elemento inteiro), ou undefined. */
export function explicacaoDaSecao(modelo: ModeloResolvido, elemento: string): string | undefined {
  if (elemento === "pagina.numero.texto") return exemploDaNumeracao(modelo);
  return undefined;
}

/** O que a linha avisa, no trabalho e no modelo: o número (ou o cabeçalho) que não cabia na margem saiu de outro lugar (R27o-2). */
export function avisoDaLinha(modelo: ModeloResolvido, elemento: string, propriedade: string): string | undefined {
  if (propriedade !== "distância vertical" || !elemento.startsWith("pagina.numero")) return undefined;
  const frases = distanciasMudadas(modelo).map((d) => `${d.oQue[0].toLocaleUpperCase("pt-BR")}${d.oQue.slice(1)} sai a ${emCentimetros(d.distancia)}, para caber na margem ${d.margem} de ${emCentimetros(d.tamanhoDaMargem)}.`);
  return frases.join(" ") || undefined;
}

/** A frase embaixo de uma linha do painel, com o valor de agora, ou undefined. */
export function explicacaoDaLinha(modelo: ModeloResolvido, elemento: string, propriedade: string, valor: string): string | undefined {
  const v = valor.trim().toLocaleLowerCase("pt-BR");
  switch (propriedade) {
    case "impressão":
      return "Em frente e verso, as margens esquerda e direita viram interna e externa, o número do verso vai para o outro lado e cada seção primária começa numa página ímpar.";
    case "margens, inverter no verso":
    case "página no verso, posição do número":
    case "seção primária, em frente e verso":
      if (!emFrenteEVerso(modelo)) return SO_EM_FRENTE_E_VERSO;
      return propriedade === "página no verso, posição do número" && numeracaoDasPaginas(modelo).texto.lugar.vertical === "nenhum" ? "As páginas estão sem número: o verso também." : undefined;
    case "numeração das linhas, começa":
      return v === COMECOS_DAS_LINHAS[1] && valorEfetivo(modelo, "pagina", "colunas")?.texto === "duas" ? "O título e o resumo que ficam por cima das duas colunas saem sem número." : undefined;
    // R27o-8: a segunda lista põe-se no texto, e a pessoa não a procuraria ali.
    case "listas":
      return elemento === "referencias" && v === LUGAR_DAS_LISTAS[2] ? "Cada lista traz as obras citadas desde a anterior. Para pôr outra, digite / no texto e escolha “Lista de referências”." : undefined;
    case "obras só em tabelas e figuras":
      return saiNumerado(modelo) ? undefined : "Só vale quando as citações são por número.";
    case "hifenização":
      return v === "sim" ? "No texto justificado, as palavras se dividem com hífen no fim da linha." : "Nenhuma palavra se divide no fim da linha.";
    case "forma do número": {
      if (elemento.startsWith("ilustracoes")) {
        // R27o-7: com a numeração por capítulo, só o número da figura ou da tabela muda.
        if (v === "arábicos") return undefined;
        const dois = numeroNaForma(2, v === "letras" ? "letras" : "romanos");
        const nome = elemento === "ilustracoes.tabela" ? "Tabela" : "Figura";
        return numeracaoPorCapitulo(modelo) ? `Ex.: ${nome} 3.${dois}. O número do capítulo não muda.` : `Ex.: ${nome} ${dois}.`;
      }
      if (!elemento.startsWith("titulos")) return undefined;
      const { forma, pontoDepois } = formaDoNumeroDosTitulos(modelo);
      const um = numeroNaForma(1, forma);
      const p = pontoDepois ? "." : "";
      return `Ex.: ${um}${p} Introdução e ${um}.1${p} Objetivos. Só o nível 1 muda de forma; os de baixo seguem em arábicos.`;
    }
    case "níveis": {
      if (elemento !== "abertura.sumario") return undefined;
      const n = Math.min(5, Math.max(1, Number.parseInt(v, 10) || 5));
      const ultimo = Array.from({ length: n }, () => "1").join(".");
      return n === 1 ? "Entram no sumário só os títulos de nível 1." : `Entram no sumário os títulos até o nível ${n} (até ${ultimo}).`;
    }
    case "formato da data":
      return v === "numérico" ? "Ex.: 30/11/2026." : "Ex.: 30 de novembro de 2026.";
    case "numeração":
      if (!elemento.startsWith("ilustracoes")) return undefined;
      return v === "por capítulo" ? "Ex.: a Figura 2.1 é a primeira figura do capítulo 2; a contagem recomeça em cada capítulo." : "Ex.: Figura 1, Figura 2, Figura 3, no trabalho todo.";
    // R27o-7: a tela não mostra o fim do trabalho, e a pessoa pode achar que nada mudou.
    case "lugar no trabalho":
      if (v === "no texto") return undefined;
      return v === "só as legendas no fim"
        ? "Depois das referências sai uma lista das legendas, e as imagens ficam de fora do PDF e do Word. Na tela, nada muda de lugar."
        : "Depois das referências e antes dos apêndices, uma por página. Na tela, nada muda de lugar.";
    case "lugar na página":
      return lugarNoTrabalho(modelo).figuras === "texto" ? undefined : "Só vale para as figuras que ficam no texto.";
    case "tabela curta":
      return "Curta é a que cabe numa página, com o título, a fonte e a nota.";
    case "ocupa uma página própria":
      return v === "não" ? "A identificação vai no alto da primeira página, e o texto começa logo abaixo (como no MLA)." : "A identificação ocupa a página toda, e o texto começa na página seguinte.";
    // 3n-1a: a regra sem a imagem não faz nada; a imagem fica no modelo, como a logo.
    case "imagem de fundo":
      return v !== "em nenhuma página" && !modelo.dadosDaInstituicao?.imagemDeFundo ? "Este modelo não tem imagem de fundo: ponha uma no Editor de modelo, em Fundo da página." : undefined;
    case "sobrenome do autor":
      return v === "antes do número" ? `O sobrenome do primeiro autor sai junto do número (“Souza 3”), como no MLA.` : undefined;
    default:
      return undefined;
  }
}
