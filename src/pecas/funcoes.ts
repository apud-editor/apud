// A tabela "função no Apud → ícone" (documentos/consulta/reforma-decisoes-visual.md, seção 4, e os sete do menu Inserir,
// seção 6 de sistema-de-design.md). Cada linha: o nome da função (o id que o código usa), o texto da função como a
// tabela do documento o escreve, e o traço (a chave de tracos.ts). O teste de funcoes.test.ts lê o documento e confere
// que toda função da tabela tem ícone e que o traço é o que o documento diz.

export type Funcao = {
  /** O texto da primeira coluna da tabela do documento. */
  funcao: string;
  /** A chave em TRACOS (tracos.ts). */
  traco: string;
  /** O tamanho de desenho quando ninguém pede outro (a tela usa 20 px; a linha de menu, 18 px). */
  tamanho?: 15 | 18 | 20;
};

const f = (funcao: string, traco: string, tamanho?: 15 | 18 | 20): Funcao => ({ funcao, traco, tamanho });

export const FUNCOES = {
  // A tabela da seção 4
  estrutura: f("Estrutura", "iconoir:layout-left"),
  referencias: f("Referências", "iconoir:book"),
  previa: f("Prévia", "desenhado:pdf"),
  "opcoes-do-bloco": f("Opções do bloco", "iconoir:layout-right"),
  configurar: f("Configurar (o ⚙ do bloco)", "iconoir:settings"),
  "modo-foco": f("Modo foco", "desenhado:modo-foco"),
  "ver-elementos": f("Ver elementos", "iconoir:eye"),
  buscar: f("Buscar", "iconoir:search"),
  lista: f("Lista", "iconoir:list"),
  "citacao-longa": f("Citação longa", "iconoir:quote"),
  tabela: f("Tabela", "iconoir:table-2-columns"),
  figura: f("Figura", "iconoir:media-image"),
  "adicionar-imagem": f("Adicionar imagem (a barra da figura)", "iconoir:media-image-plus"),
  "arrumar-imagens": f("Arrumação das imagens (a barra da figura)", "iconoir:view-columns-2"),
  "nota-de-rodape": f("Nota de rodapé", "desenhado:nota-de-rodape"),
  "alinhar-justificado": f("Alinhamento (justificado; à esquerda, ao centro, à direita)", "iconoir:align-justify"),
  "alinhar-esquerda": f("Alinhamento (justificado; à esquerda, ao centro, à direita)", "iconoir:align-left"),
  "alinhar-centro": f("Alinhamento (justificado; à esquerda, ao centro, à direita)", "iconoir:align-center"),
  "alinhar-direita": f("Alinhamento (justificado; à esquerda, ao centro, à direita)", "iconoir:align-right"),
  "alinhar-pela-virgula": f("Alinhar pela vírgula (as células da tabela)", "desenhado:alinhar-pela-virgula"),
  entrelinha: f("Entrelinha", "iconoir:line-space"),
  desfazer: f("Desfazer e refazer", "iconoir:undo"),
  refazer: f("Desfazer e refazer", "iconoir:redo"),
  biblioteca: f("Biblioteca", "iconoir:book-stack"),
  travado: f("Travado", "iconoir:lock"),
  destravado: f("Destravado", "desenhado:destravado"),
  pasta: f("Pasta", "iconoir:folder"),
  novo: f("Novo", "iconoir:plus"),
  importar: f("Importar", "iconoir:download"),
  apagar: f("Apagar (comum)", "iconoir:trash"),
  preferencias: f("Preferências", "desenhado:preferencias"),
  grade: f("Grade", "iconoir:view-grid"),
  mais: f("Mais (⋯)", "desenhado:mais"),
  mover: f("Mover (a alça)", "desenhado:alca"),
  ampliar: f("Ampliar e reduzir (a Prévia)", "iconoir:expand"),
  reduzir: f("Ampliar e reduzir (a Prévia)", "iconoir:collapse"),
  atualizar: f("Atualizar (a Prévia)", "iconoir:refresh"),
  "abrir-lista": f("Abrir (a seta do campo)", "iconoir:nav-arrow-down"),
  // R6m-1 (polimento): as setas de uma lista (autores, afiliações, banca) viram botões de ícone
  subir: f("Subir e descer (as setas de uma lista)", "iconoir:nav-arrow-up"),
  descer: f("Subir e descer (as setas de uma lista)", "iconoir:nav-arrow-down"),
  "seta-esquerda": f("Setas para os lados", "iconoir:nav-arrow-left"),
  "seta-direita": f("Setas para os lados", "iconoir:nav-arrow-right"),
  "recolher-gaveta": f("Recolher e abrir a gaveta", "iconoir:fast-arrow-left"),
  "abrir-gaveta": f("Recolher e abrir a gaveta", "iconoir:fast-arrow-right"),
  fechar: f("Fechar", "iconoir:xmark"),
  "abrir-trabalho": f("Abrir (um trabalho)", "iconoir:open-in-window"),
  renomear: f("Renomear", "iconoir:edit-pencil"),
  duplicar: f("Duplicar", "iconoir:copy"),
  exportar: f("Exportar (um trabalho)", "iconoir:upload"),
  "mostrar-na-pasta": f("Mostrar na pasta", "iconoir:open-new-window"),
  "obra-travada": f("Obra travada (o cadeado da linha)", "iconoir:lock", 15),
  selecionar: f("Selecionar, na coluna de 340 px (a 1000 px)", "iconoir:check-circle"),
  trabalho: f("Trabalho", "iconoir:page"),
  geral: f("Geral", "iconoir:home-simple"),
  "pagina-e-texto": f("Página e texto", "iconoir:align-justify"),
  titulos: f("Títulos", "iconoir:text-size"),
  abertura: f("Abertura", "iconoir:journal-page"),
  citacoes: f("Citações", "iconoir:quote"),
  ilustracoes: f("Ilustrações", "iconoir:media-image"),
  notas: f("Notas", "iconoir:notes"),
  "referencias-assunto": f("Referências (assunto)", "iconoir:book"),
  "diferente-da-norma": f("Diferente da norma", "iconoir:edit-pencil"),
  "dados-do-trabalho": f("Dados do trabalho", "iconoir:info-circle"),
  idiomas: f("Idiomas (o índice do Editor de modelo; R6m-1)", "iconoir:language"),
  // R6h: os assuntos das Preferências (Arquivos usa a pasta; Obras, a biblioteca)
  aparencia: f("Aparência (Preferências)", "desenhado:paleta"),
  // R6h-2: o seletor de tema só com ícones (Sistema, Claro, Escuro)
  "tema-do-sistema": f("Tema do sistema (Preferências)", "iconoir:computer"),
  "tema-claro": f("Tema claro (Preferências)", "iconoir:sun-light"),
  "tema-escuro": f("Tema escuro (Preferências)", "iconoir:half-moon"),
  escrever: f("Escrever (Preferências)", "iconoir:edit-pencil"),
  "texto-na-tela": f("Texto na tela (Preferências)", "iconoir:align-left"),
  "sobre-o-apud": f("Sobre o Apud Editor (Preferências)", "iconoir:info-circle"),
  // R6m-2 (polimento, aprovado pelo Francisco na prévia de 18/12/2026): o aviso da biblioteca que não abre
  aviso: f("Aviso (a biblioteca que não abre)", "iconoir:warning-triangle"),
  // Os quatro da Lucide (a barra da tabela)
  "linha-abaixo": f("Linha abaixo", "lucide:rows-2-plus-bottom"),
  "tirar-a-linha": f("Tirar a linha", "lucide:rows-2-plus-bottom/sem-haste"),
  "coluna-a-direita": f("Coluna à direita", "lucide:columns-2-plus-right"),
  "tirar-a-coluna": f("Tirar a coluna", "lucide:columns-2-plus-right/sem-haste"),
  // Os dois desenhados da barra da tabela (Destravado e Preferências estão acima)
  "juntar-celulas": f("Juntar células", "desenhado:juntar-celulas"),
  "separar-celulas": f("Separar células", "desenhado:separar-celulas"),
  // Os sete do menu Inserir (R5d) e a Lista de referências, que usa o `book`
  "quebra-de-pagina": f("Quebra de página", "desenhado:quebra-de-pagina"),
  "pagina-em-branco": f("Página em branco", "iconoir:empty-page"),
  // R26a: a folha virada, no traço da `empty-page`, com o canto dobrado no alto.
  "pagina-deitada": f("Página deitada", "desenhado:pagina-deitada"),
  sumario: f("Sumário", "iconoir:numbered-list-left"),
  glossario: f("Glossário", "iconoir:open-book"),
  apendice: f("Apêndice", "iconoir:page-plus"),
  anexo: f("Anexo", "iconoir:attachment"),
  "indice-remissivo": f("Índice remissivo", "iconoir:page-search"),
  "lista-de-referencias": f("Lista de referências", "iconoir:book"),
  // Os cinco da barra de ferramentas (R6a; o Francisco aprovou em 16/12/2026, com o B mais grosso)
  negrito: f("Negrito", "desenhado:negrito"),
  italico: f("Itálico", "iconoir:italic"),
  // R15a: aprovado no desenho da parte
  sublinhado: f("Sublinhado", "iconoir:underline"),
  sobrescrito: f("Sobrescrito", "desenhado:sobrescrito"),
  subscrito: f("Subscrito", "desenhado:subscrito"),
  "lista-em-sequencia": f("Lista em sequência", "iconoir:numbered-list-left"),
  citar: f("Citar (@)", "iconoir:at-sign"),
  // R6n-2: os oito que faltavam no menu Inserir (o Francisco escolheu o conjunto A entre três, em 19/12/2026)
  quadro: f("Quadro", "iconoir:table-rows"),
  cronograma: f("Cronograma", "iconoir:calendar"),
  epigrafe: f("Epígrafe", "iconoir:quote-message"),
  "referencia-cruzada": f("Referência cruzada", "iconoir:link"),
  "referencia-da-obra": f("Referência da obra", "iconoir:bookmark-book"),
  "marcar-no-indice": f("Marcar no índice", "iconoir:bookmark"),
  "idioma-do-trecho": f("Idioma do trecho", "iconoir:language"),
  espaco: f("Espaço", "iconoir:align-vertical-spacing"),
  // R15c: as anotações (aprovados no desenho da parte)
  filtrar: f("Filtrar", "iconoir:filter-list"),
  comentario: f("Comentário (de uma citação anotada)", "iconoir:message-text"),
  riscado: f("Riscado", "iconoir:strikethrough"),
  tarefa: f("Tarefa", "iconoir:task-list"),
  divisoria: f("Divisória", "iconoir:minus"),
  "mover-para-cima": f("Mover para cima", "iconoir:arrow-up"),
  "mover-para-baixo": f("Mover para baixo", "iconoir:arrow-down"),
  // R15d: a coluna Anotações (escolhidos pelo Francisco no desenho da parte)
  anotacoes: f("Anotações", "iconoir:page-edit"),
  "usar-no-texto": f("Usar no texto", "iconoir:long-arrow-left-down"),
  // R15e: o pop-up "Anotar lendo" (os do desenho da parte)
  "anotar-lendo": f("Anotar lendo", "iconoir:open-new-window"),
  "recolher-o-pop-up": f("Recolher o pop-up", "iconoir:minus"),
  // R27a-2: as equações (os do desenho da parte)
  equacao: f("Equação", "iconoir:sigma-function"),
  // R27c: teorema, definição, demonstração
  enunciado: f("Teorema, definição…", "desenhado:enunciado"),
  // R27d-1: o código, o bloco e o trecho na frase
  algoritmo: f("Algoritmo (o bloco)", "desenhado:algoritmo"),
  codigo: f("Código (o bloco)", "iconoir:code-brackets-square"),
  "codigo-na-frase": f("Código (na frase)", "iconoir:code"),
  "repetir-a-linha": f("Repetir a linha (da equação)", "iconoir:playlist-plus"),
  "codigo-latex": f("Ver o código LaTeX", "iconoir:code"),
  copiar: f("Copiar", "iconoir:copy"),
  "por-na-frase": f("Pôr na frase (a equação)", "desenhado:por-na-frase"),
  "por-em-linha-propria": f("Pôr em linha própria (a fórmula)", "desenhado:por-em-linha-propria"),
  matriz: f("Matriz e contas em várias linhas", "desenhado:matriz"),
  // O ✓ do menu, do círculo de Selecionar e de quem marca (não é uma função da tabela: é o sinal de "marcado")
  marcado: f("O ✓ de marcado", "iconoir:check"),
} as const satisfies Record<string, Funcao>;

export type NomeDeIcone = keyof typeof FUNCOES;
export const NOMES_DE_ICONE = Object.keys(FUNCOES) as NomeDeIcone[];
