// As palavras que acompanham o idioma do trabalho (3n-3a; ideia 14 da decisão 37).
//
// Cada palavra é uma propriedade de Idiomas › Inglês, Idiomas › Espanhol...,
// com a tradução como valor (modelos/em-branco.txt). São as palavras que os
// modelos do Apud escrevem nas regras que se traduzem e as que o próprio
// Apud escreve (os rótulos das referências, o "ver" do índice, os títulos das
// listas de uma espécie). A busca é pela palavra que sai, sem maiúsculas
// (src/modelos/idiomas.ts): "SUMÁRIO" acha "Sumário". Uma palavra que um
// modelo inventa ("Lista de quadros e tabelas") não está aqui e fica como está.
//
// Este arquivo não importa nada: os elementos (elementos.ts), o tradutor
// (idiomas.ts) e as telas o leem.

/** Um idioma que o trabalho, o trecho e o resumo podem ter (3n-3a). */
export interface IdiomaDoApud {
  /** O código guardado no .apud ("pt-BR", "en"...), o mesmo dos resumos desde a etapa 3j. */
  codigo: string;
  /** O nome na tela: "Inglês". */
  nome: string;
  /** O nome nas propriedades do modelo: "título em inglês". */
  noModelo: string;
  /** O elemento com a tabela de traduções (o português não tem: os modelos são escritos nele). */
  elemento?: string;
  /** O idioma dos termos do CSL (modelos/estilos/termos/locales-*.xml), para o citeproc-js. */
  csl: string;
  /** O idioma e a região para o Typst (a hifenização e as aspas). */
  lang: string;
  region?: string;
}

/** Os seis idiomas da V2 (os dos resumos, etapa 3j), com o português primeiro. */
export const IDIOMAS_DO_APUD: readonly IdiomaDoApud[] = [
  { codigo: "pt-BR", nome: "Português", noModelo: "português", csl: "pt-BR", lang: "pt", region: "BR" },
  { codigo: "en", nome: "Inglês", noModelo: "inglês", elemento: "idiomas.ingles", csl: "en-US", lang: "en" },
  { codigo: "es", nome: "Espanhol", noModelo: "espanhol", elemento: "idiomas.espanhol", csl: "es-ES", lang: "es" },
  { codigo: "fr", nome: "Francês", noModelo: "francês", elemento: "idiomas.frances", csl: "fr-FR", lang: "fr" },
  { codigo: "it", nome: "Italiano", noModelo: "italiano", elemento: "idiomas.italiano", csl: "it-IT", lang: "it" },
  { codigo: "de", nome: "Alemão", noModelo: "alemão", elemento: "idiomas.alemao", csl: "de-DE", lang: "de" },
];

/** As propriedades das datas em cada tabela (além das palavras). */
export const PROPRIEDADES_DAS_DATAS = ["meses por extenso", "data por extenso", "mês e ano"] as const;

export const GRUPOS_DE_PALAVRAS: ReadonlyArray<{ grupo: string; palavras: readonly string[] }> = [
  {
    grupo: "A Abertura e as listas",
    palavras: ["Sumário", "Agradecimentos", "Errata", "Folha", "Linha", "Onde se lê", "Leia-se", "Lista de ilustrações", "Lista de tabelas", "Lista de abreviaturas e siglas", "Lista de símbolos", "Lista de figuras", "Lista de quadros", "Lista de gráficos", "Lista de desenhos", "Lista de esquemas", "Lista de fluxogramas", "Lista de fotografias", "Lista de imagens", "Lista de mapas", "Lista de organogramas", "Lista de plantas", "Lista de retratos", "Lista de códigos", "Lista de algoritmos"],
  },
  {
    grupo: "As peças da capa, da folha de rosto, da folha de aprovação e do artigo",
    palavras: ["Orientador(a)", "Coorientador(a)", "Professor(a)", "Nota do autor", "Aprovado em", "Banca examinadora", "Área de concentração", "Data de submissão", "Data de aprovação"],
  },
  {
    grupo: "As ilustrações (as espécies da NBR 14724:2024, a tabela, a fonte e a nota)",
    palavras: ["Figura", "Quadro", "Gráfico", "Tabela", "Desenho", "Esquema", "Fluxograma", "Fotografia", "Imagem", "Mapa", "Organograma", "Planta", "Retrato", "Código", "Algoritmo", "(continua)", "(continuação)", "(conclusão)", "Fonte", "Nota.", "Elaborado pelo próprio autor"],
  },
  {
    grupo: "As referências, as notas e o que vem depois do texto",
    palavras: ["Referências", "Obras consultadas", "Notas", "Glossário", "Apêndice", "Apêndices", "Anexo", "Anexos", "Índice de assuntos", "Índice onomástico", "Índice de assuntos e nomes", "Assuntos", "Nomes", "ver", "ver também"],
  },
  {
    grupo: "As citações e o estilo da lista (as expressões latinas não mudam: apud, et al., Ibid., [S. l.], [s. n.])",
    palavras: ["e", "p.", "pp.", "s.d.", "grifo nosso", "grifo próprio", "ênfase adicionada", "tradução nossa", "como citado em", "Disponível em", "Acesso em", "In", "jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."],
  },
  {
    grupo: "Os rótulos que o programa escreve nas referências (os papéis da ABNT, o que a APA põe entre colchetes e as palavras escritas no estilo da ABNT)",
    palavras: ["Direção", "Produção", "Compositor", "Compositores", "Intérprete", "Intérpretes", "Roteiro", "Locução", "Entrevistador", "Entrevistadores", "Destinatário", "Depositante", "Titular", "Procurador", "Relator", "Filme", "Vídeo", "Episódio de podcast", "Programa de computador", "Conjunto de dados", "Álbum", "Canção", "Publicado pelo canal", "Versão", "Escala", "Depósito", "Concessão", "Julgado em"],
  },
];

/** Todas as palavras, na ordem dos grupos. */
export const PALAVRAS_DOS_IDIOMAS: readonly string[] = GRUPOS_DE_PALAVRAS.flatMap((g) => g.palavras);

