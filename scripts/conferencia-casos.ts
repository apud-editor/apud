// Os casos da conferência ABNT ↔ APA (5g-1): todas as formas de citação que o
// Apud tem, cada uma num caso com nome. A lista saiu do código, e não de
// memória: o tipo `Citacao` e `ObraCitada` (src/documento/referencias.ts), as
// formas do autor (`FormaDoAutor`, src/citacoes/motor.ts) e as regras que o
// motor lê (os autores, a instituição, o título, o ano, o localizador, o apud,
// o grifo, a tradução, o texto à mão).
//
// Feito para crescer: a 5g-2 (o nome completo), a 5g-3 (citar pelo nome), os
// Sistemas (o numérico e as notas) e a etapa 6 (o Word) acrescentam casos aqui.
// Como acrescentar: documentos/estado/5g-1.md. Em resumo: uma obra nova em OBRAS
// (se precisar), um caso novo em CASOS, `npm run conferencia -- --gravar`, e a
// conferência do que mudou em testes/conferencia/gabarito.txt contra as normas.

import type { Bloco, Citacao, Documento, ListaDeReferencias, ObraCitada, Referencia, Trecho } from "../src/documento/modelo";

export interface CasoDaConferencia {
  /** Um nome curto, sem espaços: aparece no gabarito e no nome do teste. */
  nome: string;
  /** O que o caso cobre, em poucas palavras. */
  descricao: string;
  /** O texto do caso (as obras são as de OBRAS; a lista entra sozinha no fim). */
  blocos: Bloco[];
  /** O que o trabalho tem além do texto (as obras "fora da lista", por exemplo). */
  documento?: Partial<Pick<Documento, "foraDaLista" | "obrasSemCitacao">>;
  /** O que a pessoa muda à mão na lista de referências do fim (14b-1): as referências escritas à mão. */
  lista?: Pick<ListaDeReferencias, "aMao">;
  /** Um caso do sistema de notas (14d): sai também com as outras formas das notas seguintes (a completa e o "ref."). */
  notas?: true;
  /** Um caso com o apud de obra original cadastrada (14d): sai também com a obra original em nota de rodapé. */
  originalEmNota?: true;
  /** Um caso com capítulos (14d-2): sai também com a numeração por capítulo e com as notas de fim. */
  capitulos?: true;
  /** O idioma do trabalho do caso (3n-3a; "en", "fr"...). Sem ele, o português de sempre. */
  idioma?: string;
}

// ---------------------------------------------------------------------------
// As obras de prova

const pessoa = (sobrenome: string, prenomes: string, extra: { nomeConhecido?: string } = {}) => ({ sobrenome, prenomes, ...extra });
const livro = (id: string, autores: Referencia["autores"], ano: number, titulo: string, extra: Partial<Referencia> = {}): Referencia => ({
  id,
  tipo: "livro",
  autores,
  titulo,
  data: { ano },
  cidade: "Petrópolis",
  editora: "Vozes",
  ...extra,
});

export const OBRAS: Referencia[] = [
  livro("silva2019", [pessoa("Silva", "João Pedro")], 2019, "Psicologia clínica", { subtitulo: "fundamentos e prática" }),
  // Outra obra do mesmo autor (14d-2: o Id.).
  livro("silva2022", [pessoa("Silva", "João Pedro")], 2022, "Clínica ampliada"),
  livro("pavan2025", [pessoa("Pavan", "Juliana Martins", { nomeConhecido: "Juliana Pavan" })], 2025, "Escuta e cuidado"),
  livro("dias2025", [pessoa("Dias", "Eva"), pessoa("Lopes", "Ivo")], 2025, "Vínculo terapêutico na atenção psicossocial"),
  // Duas pessoas, uma com o nome pelo qual é conhecida e outra sem (5g-2).
  livro("ramos2023", [pessoa("Ramos", "Beatriz Helena", { nomeConhecido: "Bia Ramos" }), pessoa("Teixeira", "Otávio")], 2023, "Oficinas terapêuticas"),
  livro("lima2018", [pessoa("Lima", "Ana"), pessoa("Costa", "Bruno"), pessoa("Reis", "Carla")], 2018, "Saúde mental na atenção básica", { cidade: "Porto Alegre", editora: "Artmed" }),
  livro("alves2022", [pessoa("Alves", "Ana Maria"), pessoa("Brito", "Bruno"), pessoa("Cunha", "Carla"), pessoa("Dias", "Davi")], 2022, "Avaliação psicológica", { cidade: "São Paulo", editora: "Summus" }),
  // Duas obras do mesmo ano que ficariam iguais com o et al. (APA 7, 8.18).
  livro("kapoor2017a", [pessoa("Kapoor", "Anil"), pessoa("Bloom", "Bela"), pessoa("Montez", "Caio")], 2017, "Cuidado em rede"),
  livro("kapoor2017b", [pessoa("Kapoor", "Anil"), pessoa("Bloom", "Bela"), pessoa("Zucker", "Dora")], 2017, "Cuidado em território"),
  // O mesmo sobrenome, pessoas diferentes.
  livro("silvaj2021", [pessoa("Silva", "José")], 2021, "Psicopatologia descritiva", { cidade: "Barueri", editora: "Manole" }),
  livro("silvam2021", [pessoa("Silva", "Marta")], 2021, "Psicoterapia breve", { cidade: "Barueri", editora: "Manole" }),
  // O mesmo sobrenome e as mesmas iniciais (NBR 10520:2023, 6.1.5).
  livro("barbosac2020", [pessoa("Barbosa", "Cássio")], 2020, "Clínica do trabalho"),
  livro("barbosac2020b", [pessoa("Barbosa", "Celso")], 2020, "Clínica da família"),
  // O mesmo autor e ano (2020a, 2020b) e o mesmo autor em anos diferentes.
  livro("souza2020a", [pessoa("Souza", "Maria")], 2020, "Clínica ampliada", { cidade: "São Paulo", editora: "Hucitec" }),
  livro("souza2020b", [pessoa("Souza", "Maria")], 2020, "Escuta qualificada", { cidade: "São Paulo", editora: "Hucitec" }),
  livro("rudio2002", [pessoa("Rudio", "Franz")], 2002, "Introdução ao projeto de pesquisa"),
  livro("rudio2003", [pessoa("Rudio", "Franz")], 2003, "Orientação não diretiva"),
  // As instituições: por extenso, com a sigla, e o órgão de governo com a jurisdição e a subordinação.
  livro("abep2023", [{ instituicao: "Associação Brasileira de Ensino de Psicologia" }], 2023, "Diretrizes para o estágio em psicologia", { cidade: "Brasília", editora: "ABEP" }),
  livro("ibge2020", [{ instituicao: "Instituto Brasileiro de Geografia e Estatística", sigla: "IBGE" }], 2020, "Censo demográfico", { cidade: "Rio de Janeiro", editora: "IBGE" }),
  livro("saude2014", [{ instituicao: "Ministério da Saúde. Secretaria de Atenção à Saúde", jurisdicao: "Brasil" }], 2014, "Cadernos de atenção básica", { cidade: "Brasília", editora: "Ministério da Saúde" }),
  // Sem autor: o livro (o título em itálico na APA) e a notícia (entre aspas na APA).
  livro("guia2025", [], 2025, "Guia de normalização de trabalhos acadêmicos", { cidade: "Curitiba", editora: "Editora Universitária" }),
  {
    id: "abrigo2024",
    tipo: "noticia",
    autores: [],
    titulo: "Abrigo municipal amplia vagas no inverno",
    data: { ano: 2024, mes: 7, dia: 3 },
    publicacao: { titulo: "Jornal do Litoral", cidade: "Itajaí" },
    url: "https://jornaldolitoral.example.org/abrigo",
    acesso: { ano: 2024, mes: 7, dia: 3 },
  },
  // A lei e a jurisprudência (a APA as cita pelo título; a ABNT, pela jurisdição).
  {
    id: "brasil2001",
    tipo: "lei",
    autores: [{ instituicao: "Brasil" }],
    titulo: "Lei nº 10.216, de 6 de abril de 2001",
    data: { ano: 2001 },
    cidade: "Brasília, DF",
    editora: "Presidência da República",
    ementa: "Dispõe sobre a proteção e os direitos das pessoas portadoras de transtornos mentais",
  },
  {
    id: "stf2006",
    tipo: "jurisprudencia",
    autores: [{ instituicao: "Supremo Tribunal Federal (2. Turma)", jurisdicao: "Brasil" }],
    titulo: "Recurso Extraordinário 313060/SP",
    ementa: "Seguro obrigatório contra furto e roubo de automóveis",
    relator: "Relatora: Min. Ellen Gracie",
    dataDoJulgamento: { ano: 2005, mes: 11, dia: 29 },
    cidade: "Brasília, DF",
    editora: "Supremo Tribunal Federal",
    data: { ano: 2006 },
  },
  // O verbete sem autor, de um dicionário com autor (a APA o cita pelo autor do dicionário).
  {
    id: "batuque2012",
    tipo: "verbete",
    autores: [],
    titulo: "Batuque",
    publicacao: { titulo: "Dicionário do folclore brasileiro", autores: [pessoa("Cascudo", "Luís da Câmara")] },
    edicao: "12",
    cidade: "São Paulo",
    editora: "Global",
    data: { ano: 2012 },
    paginas: "59",
  },
  // Sem data, e com a data provável.
  { id: "nunes", tipo: "livro", autores: [pessoa("Nunes", "Teresa")], titulo: "Diário de campo", cidade: "Recife", editora: "Massangana" },
  { id: "moura201x", tipo: "livro", autores: [pessoa("Moura", "Lúcia")], titulo: "Memórias do hospício", dataIncerta: "[201-?]", cidade: "Recife", editora: "Livraria Central" },
  // A tradução, com a data da obra original (APA 7, 8.15: 1930/2010).
  livro("freud2010", [pessoa("Freud", "Sigmund")], 2010, "O mal-estar na civilização", {
    cidade: "São Paulo",
    editora: "Penguin",
    papeis: { tradutor: [pessoa("Souza", "Paulo César de")] },
    original: { titulo: "Das Unbehagen in der Kultur", data: { ano: 1930 } },
  }),
  // A obra lida e a obra original de uma citação de citação (o apud).
  {
    id: "costa2021",
    tipo: "capitulo",
    autores: [pessoa("Costa", "Helena")],
    titulo: "O acolhimento no serviço de saúde mental",
    data: { ano: 2021 },
    cidade: "Porto Alegre",
    editora: "Artmed",
    paginas: "9-30",
    publicacao: { titulo: "Psicologia e saúde coletiva", organizadores: [pessoa("Melo", "Rui"), pessoa("Nunes", "Sara")] },
  },
  livro("freud1915", [pessoa("Freud", "Sigmund")], 1915, "Triebe und Triebschicksale", { cidade: "Viena", editora: "Heller" }),
  livro("smith2019", [pessoa("Smith", "John")], 2019, "Clinical supervision in practice", { cidade: "New York", editora: "Northfield Press" }),
  livro("garcia2015", [pessoa("Garcia", "Paulo")], 2015, "Terapia cognitiva", { cidade: "Novo Hamburgo", editora: "Sinopsys" }),
  livro("ferraz2024", [pessoa("Ferraz", "Lia")], 2024, "Grupos terapêuticos com adolescentes"),
  livro("resenhada2016", [pessoa("Teles", "Luísa")], 2016, "A clínica na rua"),
];

// ---------------------------------------------------------------------------
// Peças para escrever os casos

type ExtraDaObra = Omit<ObraCitada, "referencia">;
const obra = (referencia: string, extra: ExtraDaObra = {}): ObraCitada => ({ referencia, ...extra });
/** A página ("15", "4-5") ou outro localizador ("local. 7"). */
const pg = (valor: string): ExtraDaObra => ({ localizador: { tipo: "pagina", valor } });
const outro = (rotulo: string, valor: string): ExtraDaObra => ({ localizador: { tipo: "outro", rotulo, valor } });
const par = (...obras: ObraCitada[]): Citacao => ({ tipo: "parenteses", obras });
const narr = (o: ObraCitada, extra: Partial<Extract<Citacao, { tipo: "narrativa" }>> = {}): Citacao => ({ tipo: "narrativa", obra: o, ...extra });
const direta = <C extends Citacao>(c: C): C => ({ ...c, direta: true });

/** Uma nota de rodapé da pessoa (14d), com texto e citações. */
const nota = (...partes: Array<string | Citacao>): Trecho => ({ nota: { trechos: partes.map((x) => (typeof x === "string" ? { texto: x } : { citacao: x })) } });

/** Um parágrafo: os textos, as citações, as notas e os pedaços prontos na ordem; "*assim*" é itálico. */
function p(...partes: Array<string | Citacao | Trecho>): Bloco {
  const trechos: Trecho[] = partes.flatMap((x): Trecho[] => {
    if (typeof x !== "string" && "nota" in x) return [x];
    // Um pedaço já pronto (3n-3b: o trecho em outro idioma). A citação tem sempre o tipo; o pedaço, não.
    if (typeof x !== "string" && "texto" in x && !("tipo" in x)) return [x];
    if (typeof x !== "string") return [{ citacao: x as Citacao }];
    return x.split(/(\*[^*]+\*)/).filter(Boolean).map((t) => (t.startsWith("*") ? { texto: t.slice(1, -1), marcas: ["italico"] } : { texto: t }));
  });
  return { tipo: "paragrafo", trechos };
}

// ---------------------------------------------------------------------------
// Os casos

export const CASOS: CasoDaConferencia[] = [
  // As formas do autor (FormaDoAutor) e a citação entre parênteses e na narrativa.
  { nome: "um-autor", descricao: "um autor, entre parênteses e na narrativa, com a página", blocos: [p("Texto ", par(obra("silva2019", pg("15"))), ". Para ", narr(obra("silva2019", pg("15"))), ", texto.")] },
  { nome: "nome-completo", descricao: "a narrativa com o nome completo do cadastro", blocos: [p("Como diz ", narr(obra("silva2019"), { autor: "nome completo" }), ", texto.")] },
  { nome: "nome-conhecido", descricao: "a narrativa com o nome pelo qual a pessoa é conhecida", blocos: [p("Como diz ", narr(obra("pavan2025"), { autor: "nome completo" }), ", texto.")] },
  { nome: "nome-do-cadastro", descricao: "a narrativa com o nome completo do cadastro, numa obra com o nome conhecido", blocos: [p("Como diz ", narr(obra("pavan2025"), { autor: "nome do cadastro" }), ", texto.")] },
  {
    nome: "nome-conhecido-varias-pessoas",
    descricao: "duas pessoas na narrativa, uma com o nome conhecido e outra sem, nas duas formas do nome completo",
    blocos: [p("Para ", narr(obra("ramos2023"), { autor: "nome completo" }), ", texto. Para ", narr(obra("ramos2023", pg("7")), { autor: "nome do cadastro" }), ", texto.")],
  },
  { nome: "so-o-ano", descricao: "a narrativa com só o ano (o nome escrito na frase)", blocos: [p("Para Pavan ", narr(obra("pavan2025", pg("3")), { autor: "só o ano" }), ", texto.")] },
  { nome: "dois-autores", descricao: "dois autores, entre parênteses e na narrativa", blocos: [p("Texto ", par(obra("dias2025", pg("4"))), ". Para ", narr(obra("dias2025")), ", texto.")] },
  { nome: "tres-autores", descricao: "três autores, entre parênteses e na narrativa", blocos: [p("Texto ", par(obra("lima2018")), ". Para ", narr(obra("lima2018")), ", texto.")] },
  { nome: "quatro-autores", descricao: "quatro autores (todos na ABNT, o et al. na APA), entre parênteses e na narrativa", blocos: [p("Texto ", par(obra("alves2022")), ". Para ", narr(obra("alves2022", pg("40"))), ", texto.")] },
  { nome: "et-al-ate-diferenciar", descricao: "duas obras do mesmo ano que ficariam iguais com o et al.", blocos: [p("Texto ", par(obra("kapoor2017a")), " e ", par(obra("kapoor2017b")), ".")] },
  { nome: "mesmo-sobrenome", descricao: "o mesmo sobrenome, pessoas diferentes (as iniciais)", blocos: [p("Texto ", par(obra("silvaj2021"), obra("silvam2021")), ". Para ", narr(obra("silvaj2021")), ", texto.")] },
  { nome: "mesmo-sobrenome-anos-diferentes", descricao: "o mesmo sobrenome em anos diferentes", blocos: [p("Texto ", par(obra("silva2019")), " e ", par(obra("silvaj2021")), ".")] },
  { nome: "mesmas-iniciais", descricao: "o mesmo sobrenome e as mesmas iniciais (os prenomes por extenso)", blocos: [p("Texto ", par(obra("barbosac2020")), " e ", par(obra("barbosac2020b")), ".")] },
  // As instituições.
  { nome: "instituicao", descricao: "a instituição por extenso", blocos: [p("Texto ", par(obra("abep2023")), ". Para a ", narr(obra("abep2023")), ", texto.")] },
  { nome: "instituicao-com-sigla", descricao: "a instituição com a sigla: a primeira citação e as seguintes", blocos: [p("Texto ", par(obra("ibge2020")), " e ", par(obra("ibge2020")), ". Para o ", narr(obra("ibge2020")), ", texto.")] },
  { nome: "instituicao-com-sigla-narrativa", descricao: "a instituição com a sigla, citada primeiro na narrativa", blocos: [p("Para o ", narr(obra("ibge2020")), ", texto ", par(obra("ibge2020")), ".")] },
  // Achado da 14c: dentro da tabela, a ordem de leitura é o título, as células e a fonte, no editor e no PDF.
  {
    nome: "citacao-na-tabela",
    descricao: "a instituição com a sigla numa célula e na fonte de uma tabela, e depois no texto",
    blocos: [
      {
        tipo: "tabela",
        titulo: [{ texto: "População recenseada" }],
        cabecalho: 1,
        linhas: [
          [[{ texto: "Ano" }], [{ texto: "Pessoas" }]],
          [[{ texto: "2020 " }, { citacao: par(obra("ibge2020")) }], [{ texto: "203 milhões" }]],
        ],
        fonte: [{ citacao: par(obra("ibge2020")) }],
      },
      p("Texto ", par(obra("ibge2020")), "."),
    ],
  },
  { nome: "instituicao-subordinada", descricao: "o órgão de governo com a jurisdição e a subordinação", blocos: [p("Texto ", par(obra("saude2014")), ". Para o ", narr(obra("saude2014")), ", texto.")] },
  // Sem autor, lei, jurisprudência e verbete.
  { nome: "sem-autor", descricao: "o livro sem autor (pelo título)", blocos: [p("Texto ", par(obra("guia2025", pg("3"))), ". No ", narr(obra("guia2025")), ", texto.")] },
  { nome: "sem-autor-noticia", descricao: "a notícia sem autor (pelo título)", blocos: [p("Texto ", par(obra("abrigo2024")), ".")] },
  { nome: "lei", descricao: "a lei", blocos: [p("Texto ", par(obra("brasil2001")), ". A ", narr(obra("brasil2001")), " diz.")] },
  { nome: "jurisprudencia", descricao: "a jurisprudência", blocos: [p("Texto ", par(obra("stf2006")), ".")] },
  { nome: "verbete", descricao: "o verbete sem autor, de um dicionário com autor", blocos: [p("Texto ", par(obra("batuque2012")), ".")] },
  // O ano.
  { nome: "sem-data", descricao: "a obra sem data", blocos: [p("Texto ", par(obra("nunes")), ". Para ", narr(obra("nunes")), ", texto.")] },
  { nome: "data-provavel", descricao: "a obra com a data provável", blocos: [p("Texto ", par(obra("moura201x")), ".")] },
  { nome: "letras-do-ano", descricao: "o mesmo autor e ano (2020a e 2020b), separadas e juntas", blocos: [p("Texto ", par(obra("souza2020a")), ", ", par(obra("souza2020b")), " e ", par(obra("souza2020a"), obra("souza2020b")), ".")] },
  { nome: "mesmo-autor-anos", descricao: "o mesmo autor em anos diferentes, numa citação só", blocos: [p("Texto ", par(obra("rudio2002"), obra("rudio2003")), ".")] },
  { nome: "data-original", descricao: "a tradução com a data da obra original", blocos: [p("Texto ", par(obra("freud2010", pg("12"))), ". Para ", narr(obra("freud2010")), ", texto.")] },
  // Várias obras numa citação.
  { nome: "varias-obras", descricao: "várias obras numa citação (a ordem alfabética)", blocos: [p("Texto ", par(obra("silva2019"), obra("ferraz2024"), obra("lima2018"), obra("abep2023")), ".")] },
  // O apud.
  { nome: "apud-escrito", descricao: "o apud com a obra original escrita à mão", blocos: [p("Texto ", { tipo: "apud", original: "Freud, 1915", obra: obra("costa2021", pg("12")) }, ".")] },
  { nome: "apud-cadastrado", descricao: "o apud com a obra original cadastrada", originalEmNota: true, blocos: [p("Texto ", { tipo: "apud", original: "Freud, 1915", referenciaOriginal: "freud1915", obra: obra("costa2021", pg("12")) }, ".")] },
  { nome: "apud-com-antes", descricao: "o apud com o texto antes e depois", blocos: [p("Texto ", { tipo: "apud", original: "Freud, 1915", obra: obra("costa2021", { antes: "cf.", depois: "grifos no original", ...pg("12") }) }, ".")] },
  // Os localizadores.
  { nome: "paginas", descricao: "um intervalo de páginas", blocos: [p("Texto ", par(obra("silva2019", pg("4-5"))), ".")] },
  { nome: "localizador-outro", descricao: "os localizadores que não são página (local., cap., min)", blocos: [p("Texto ", par(obra("garcia2015", outro("local.", "7"))), ", ", par(obra("silva2019", outro("cap.", "3"))), " e ", par(obra("ferraz2024", outro("min", "12"))), ".")] },
  // O texto livre antes e depois.
  { nome: "antes-e-depois", descricao: "o texto antes e depois da obra, entre parênteses e na narrativa", blocos: [p("Texto ", par(obra("silva2019", { antes: "cf.", depois: "grifos no original", ...pg("15") })), ". E ", narr(obra("ferraz2024", { antes: "ver", depois: "passim" })), ".")] },
  { nome: "antes-em-varias", descricao: "o texto antes de uma das obras de uma citação com várias", blocos: [p("Texto ", par(obra("rudio2002"), obra("rudio2003", { antes: "ver também" })), ".")] },
  // O grifo, a tradução e a citação direta.
  { nome: "grifo", descricao: "a citação direta com o destaque seu (grifo nosso)", blocos: [p("Ele diz que “o cuidado é *escuta*” ", direta(par(obra("silva2019", { grifo: true, ...pg("47") }))), ".")] },
  { nome: "traducao", descricao: "a citação direta traduzida por quem escreve (tradução nossa)", blocos: [p("Ele diz que “a supervisão é uma relação” ", direta(par(obra("smith2019", { traducao: true, ...pg("4") }))), ".")] },
  { nome: "grifo-e-traducao", descricao: "o destaque seu e a tradução juntos, na narrativa", blocos: [p("Para ", direta(narr(obra("smith2019", { grifo: true, traducao: true, ...pg("9") }))), ", “a supervisão é *cuidado*”.")] },
  { nome: "direta-curta", descricao: "a citação direta curta, no parágrafo", blocos: [p("Para ", direta(narr(obra("lima2018", pg("4")))), ", “o acolhimento começa na porta”.")] },
  { nome: "direta-sem-pagina", descricao: "a citação direta sem a página (o aviso, e o PDF sai igual)", blocos: [p("Ela diz que “o vínculo vem primeiro” ", direta(par(obra("ferraz2024"))), ".")] },
  {
    nome: "direta-longa",
    descricao: "a citação direta longa, em bloco, com dois parágrafos",
    blocos: [
      p("Texto antes da citação longa."),
      { tipo: "citacaoLonga", paragrafos: [[{ texto: "O acolhimento é uma prática que atravessa todo o serviço." }], [{ texto: "Ele começa na porta e segue no cuidado " }, { citacao: direta(par(obra("lima2018", pg("4-5")))) }, { texto: "." }]] },
    ],
  },
  {
    nome: "direta-longa-com-grifo",
    descricao: "a citação direta longa com o destaque seu",
    blocos: [{ tipo: "citacaoLonga", paragrafos: [[{ texto: "O acolhimento é uma prática que " }, { texto: "atravessa todo o serviço", marcas: ["italico"] }, { texto: " e começa na porta " }, { citacao: direta(par(obra("silva2019", { grifo: true, ...pg("20") }))) }, { texto: "." }]] }],
  },
  {
    nome: "direta-longa-grifo-em-outro-paragrafo",
    descricao: "a citação direta longa de dois parágrafos, com o destaque seu no primeiro",
    blocos: [
      {
        tipo: "citacaoLonga",
        paragrafos: [
          [{ texto: "O acolhimento é uma prática que " }, { texto: "atravessa todo o serviço", marcas: ["italico"] }, { texto: "." }],
          [{ texto: "Ele começa na porta " }, { citacao: direta(par(obra("silva2019", { grifo: true, ...pg("20-21") }))) }, { texto: "." }],
        ],
      },
    ],
  },
  { nome: "grifo-narrativa", descricao: "o destaque seu na narrativa, com o trecho citado depois", blocos: [p("Para ", direta(narr(obra("silva2019", { grifo: true, ...pg("47") }))), ", “o cuidado é *escuta*”.")] },
  // A fala de participante e a comunicação pessoal (sem referência).
  { nome: "fala-de-participante", descricao: "a fala de participante e a comunicação pessoal", blocos: [p("“Fui bem recebida” ", { tipo: "sem-referencia", texto: "Usuária A" }, ". ", { tipo: "sem-referencia", texto: "R. Melo, comunicação pessoal, 3 de março de 2026" }, ".")] },
  // A citação escrita à mão (a pessoa a escreveu na ABNT).
  {
    nome: "a-mao",
    descricao: "a citação escrita à mão na ABNT: não muda com a norma, e a APA avisa que o montado mudou",
    blocos: [p("Texto ", { tipo: "parenteses", obras: [obra("lima2018", pg("4"))], aMao: { texto: [{ texto: "(Lima; Costa; Reis, 2018, p. 4, " }, { texto: "passim", italico: true }, { texto: ")" }], automatica: "(Lima; Costa; Reis, 2018, p. 4)" } }, ".")],
  },
  // A obra "fora da lista" (5f-1a) e o bloco "Referência da obra" (5f-3).
  { nome: "fora-da-lista", descricao: "a obra “fora da lista”: citada no texto, fora da lista", blocos: [p("Texto ", par(obra("ferraz2024")), " e ", par(obra("garcia2015")), ".")], documento: { foraDaLista: ["garcia2015"] } },
  // 14a: a obra "fora da lista" na mesma chamada de uma da lista (no numérico, depois dos números) e a original de um apud na lista.
  { nome: "fora-da-lista-junto", descricao: "a obra “fora da lista” na mesma chamada de uma obra da lista", blocos: [p("Texto ", par(obra("ferraz2024"), obra("garcia2015")), ".")], documento: { foraDaLista: ["garcia2015"] } },
  { nome: "referencia-da-obra", descricao: "o bloco “Referência da obra” (a resenha) e a citação da obra", blocos: [{ tipo: "referenciaDaObra", obra: "resenhada2016" }, p("A autora ", narr(obra("resenhada2016", pg("8"))), " escreve sobre a rua ", par(obra("resenhada2016", pg("9"))), ".")] },
  // 14b-1: a referência escrita à mão na lista. Num estilo numérico (a ABNT numérica, o Vancouver, o IEEE), o número
  // fica na frente do texto da pessoa e acompanha a renumeração; nos outros, o texto toma o lugar da referência.
  {
    nome: "lista-a-mao",
    descricao: "a referência escrita à mão na lista: no numérico, o número fica na frente do texto da pessoa",
    blocos: [p("Texto ", par(obra("silva2019")), ". Para ", narr(obra("lima2018")), ", texto.")],
    lista: {
      aMao: {
        lima2018: {
          texto: [{ texto: "LIMA, Ana; COSTA, Bruno; REIS, Carla. " }, { texto: "Saúde mental na atenção básica", negrito: true }, { texto: ": escrita à mão. 2. ed. Porto Alegre: Artmed, 2018." }],
          automatica: "LIMA, Ana; COSTA, Bruno; REIS, Carla. Saúde mental na atenção básica. Porto Alegre: Artmed, 2018.",
        },
      },
    },
  },
  // 14c: a citação dentro da nota de rodapé. Ela conta no ponto do número da nota (NBR 10520:2023; como o Zotero
  // no Word): no numérico, Silva 1, Ferraz 2 (na nota) e Lima 3. A referência cruzada na nota fica no gabarito do
  // código (npm run codigo), porque a tabela não se lê no texto daqui.
  {
    nome: "nota-com-citacao",
    descricao: "a citação dentro da nota de rodapé, contada no ponto da nota",
    notas: true,
    blocos: [
      {
        tipo: "paragrafo",
        trechos: [
          { texto: "A " },
          { citacao: par(obra("silva2019")) },
          { texto: " B" },
          { nota: { trechos: [{ texto: "Ver " }, { citacao: par(obra("ferraz2024", pg("8"))) }, { texto: "." }] } },
          { texto: " C " },
          { citacao: par(obra("lima2018")) },
          { texto: "." },
        ],
      },
    ],
  },
  // 14d-1: o sistema de notas (NBR 10520:2023, 8). Cada caso sai também na "ABNT em notas" (todos os casos saem), e
  // estes também com a referência completa e com o "ref." nas notas seguintes.
  {
    nome: "notas-mesma-obra",
    descricao: "a mesma obra três vezes, com outra no meio: a referência completa na primeira nota, depois a forma das seguintes",
    notas: true,
    blocos: [p("Primeiro ", par(obra("silva2019", pg("15"))), ". Outra obra ", par(obra("ferraz2024")), ". De novo ", par(obra("silva2019", pg("20"))), " e ", par(obra("silva2019")), ".")],
  },
  {
    nome: "notas-com-nota-da-pessoa",
    descricao: "a nota da pessoa no meio: uma numeração só, e a citação de dentro dela na forma da nota, no lugar",
    notas: true,
    blocos: [p("Texto ", par(obra("silva2019")), ". Explicação", nota("Sobre isso, ver ", par(obra("lima2018", pg("4"))), "."), ". Mais ", par(obra("lima2018", pg("9"))), ".")],
  },
  {
    nome: "notas-varias-obras",
    descricao: "várias obras numa chamada: uma nota só, separadas por ponto e vírgula",
    notas: true,
    blocos: [p("Texto ", par(obra("silva2019", pg("3")), obra("ferraz2024")), ". De novo ", par(obra("ferraz2024", pg("5")), obra("silva2019")), ".")],
  },
  {
    nome: "notas-narrativa",
    descricao: "a narrativa: o nome fica no texto, o resto vai na nota",
    notas: true,
    blocos: [p("Segundo ", narr(obra("lima2018", pg("4"))), ", texto. Para ", narr(obra("lima2018", { antes: "cf.", ...pg("6") })), ", texto. E ", narr(obra("lima2018"), { autor: "só o ano" }), ".")],
  },
  {
    nome: "notas-apud",
    descricao: "o apud nas notas: a original escrita e a cadastrada, e a consultada de novo",
    notas: true,
    originalEmNota: true,
    blocos: [
      p(
        "Texto ",
        { tipo: "apud", original: "Freud, 1915", obra: obra("costa2021", pg("12")) },
        ". De novo ",
        { tipo: "apud", original: "Freud, 1915", referenciaOriginal: "freud1915", obra: obra("costa2021", pg("14")) },
        ". Outra vez ",
        { tipo: "apud", original: "Freud, 1915", referenciaOriginal: "freud1915", obra: obra("costa2021") },
        ".",
      ),
    ],
  },
  {
    nome: "notas-fora-da-lista",
    descricao: "a obra fora da lista nas notas: a referência completa na nota, e a lista sem ela",
    notas: true,
    blocos: [p("Texto ", par(obra("garcia2015", pg("7"))), " e ", par(obra("garcia2015")), ".")],
    documento: { foraDaLista: ["garcia2015"] },
  },
  {
    nome: "notas-a-mao",
    descricao: "a citação escrita à mão: nas notas, o texto da pessoa é o conteúdo da nota",
    notas: true,
    blocos: [p("Texto ", { tipo: "parenteses", obras: [obra("silva2019", pg("15"))], aMao: { texto: [{ texto: "Ver SILVA, 2019, p. 15, " }, { texto: "passim", italico: true }], automatica: "SILVA, 2019. p. 15." } }, ".")],
  },
  // 14d-2: as expressões latinas (NBR 10520:2023, 8.1.2.3), a numeração e o lugar das notas. A latina sai com a
  // forma de outra página: "[nota: Ibid., p. 20. | em outra página: SILVA, 2019, p. 20.]".
  {
    nome: "notas-latinas",
    descricao: "Ibid. (a mesma obra), Id. (o mesmo autor), loc. cit. (o mesmo lugar) e op. cit. (a mesma obra, com notas no meio)",
    notas: true,
    blocos: [
      p("Primeiro ", par(obra("silva2019", pg("15"))), ". Logo depois ", par(obra("silva2019", pg("20"))), ". Outra obra dele ", par(obra("silva2022", pg("3"))), "."),
      p("De volta ", par(obra("silva2019", pg("20"))), ". Outro autor ", par(obra("ferraz2024")), ". O mesmo lugar ", par(obra("silva2019", pg("20"))), "."),
      p("E ", par(obra("silva2019", pg("30"))), ". Por fim ", par(obra("ferraz2024", pg("5"))), ", e uma nota sua", nota("Sem obra."), ", e ", par(obra("ferraz2024", pg("5"))), "."),
    ],
  },
  {
    nome: "notas-capitulos",
    descricao: "dois capítulos, com uma nota da pessoa: a numeração das notas e as notas de fim",
    notas: true,
    capitulos: true,
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      p("Texto ", par(obra("silva2019", pg("15"))), " e mais", nota("Explicação."), ". De novo ", par(obra("silva2019", pg("16"))), "."),
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Desenvolvimento" }] },
      p("Outra vez ", par(obra("silva2019", pg("40"))), " e ", par(obra("lima2018")), "."),
    ],
  },
  {
    nome: "notas-no-titulo",
    descricao: "a citação num título: a nota não cabe, e ela sai no lugar",
    notas: true,
    blocos: [{ tipo: "titulo", nivel: 2, trechos: [{ texto: "A clínica segundo " }, { citacao: narr(obra("silva2019")) }] }, p("Texto ", par(obra("silva2019", pg("2"))), ".")],
  },
  // 3n-3a: o artigo em inglês. As palavras da citação ("and", "emphasis added", "our translation", "as cited
  // in", "n.d.") e as da lista ("Available at", os meses, "In") saem pela tabela de Idiomas e pelos termos
  // do CSL; as expressões latinas da ABNT (apud, et al.) ficam.
  {
    nome: "em-ingles",
    descricao: "um artigo em inglês: dois e três autores, a página, o destaque seu, a tradução, o apud, a obra sem data e a notícia com o endereço e o acesso",
    idioma: "en",
    blocos: [
      p("As ", narr(obra("dias2025", pg("15"))), " argue, care needs time ", par(obra("lima2018", pg("8"))), "."),
      p("He says that “care is *listening*” ", direta(par(obra("silva2019", { grifo: true, ...pg("47") }))), ", and that “supervision is a relation” ", direta(par(obra("smith2019", { traducao: true, ...pg("4") }))), "."),
      p("Text ", { tipo: "apud", original: "Freud, 1915", obra: obra("costa2021", pg("12")) }, ". Undated ", par(obra("nunes")), ". News ", par(obra("abrigo2024")), "."),
    ],
  },
  // 3n-3b: o trecho em outro idioma. No PDF, as aspas do trecho saem no idioma dele (« » em francês); aqui, o
  // trecho aparece como {fr: …}. A chamada fica fora do trecho, no idioma do trabalho.
  {
    nome: "trecho-em-outro-idioma",
    descricao: "uma expressão em francês marcada, com as aspas dela, numa frase com a citação na narrativa: a chamada fica fora do trecho",
    blocos: [p("Para ", direta(narr(obra("lima2018", pg("4")))), ", o acolhimento é ", { texto: '"le soin"', idioma: "fr" }, " antes da técnica.")],
  },
];
