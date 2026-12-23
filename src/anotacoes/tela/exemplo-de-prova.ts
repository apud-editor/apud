// Um exemplo inteiro para os testes, as fotos e a medição dos botões (R15c): dois trabalhos, sete obras e as anotações delas, como
// a prévia no navegador os guarda (`localStorage`). As obras e as pessoas são inventadas.

import { escreverArquivo, type Trabalho } from "../../arquivos/formato";
import { escreverBiblioteca } from "../../biblioteca/arquivo";
import { BIBLIOTECA_VAZIA, cadastrarNaBiblioteca, paraOTrabalho, type Biblioteca, type ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { documentoVazio } from "../../documento/modelo";
import type { Referencia } from "../../documento/referencias";
import { modeloEmbutido } from "../../modelos/embutidos";
import { arquivoDaPagina, escreverPagina } from "../arquivo";
import type { BlocoDaAnotacao, BlocoProprio, DonoDaPagina, ObraDaAnotacao, PaginaDeAnotacoes } from "../modelo";
import { conteudoDo, nomeDaObra } from "../mudancas";

const AGORA = "2026-12-20T10:00:00.000Z";
const pessoa = (sobrenome: string, prenomes: string) => ({ sobrenome, prenomes });
const livro = (id: string, autores: Referencia["autores"], ano: number, titulo: string): Referencia => ({ id, tipo: "livro", autores, titulo, data: { ano }, local: "São Paulo", editora: "Editora de Prova" }) as Referencia;

const REFERENCIAS: Referencia[] = [
  livro("ieu", [{ instituicao: "Instituto de Estudos Urbanos", sigla: "IEU" }], 2024, "Relatório sobre o uso das praças do centro"),
  livro("almeida", [pessoa("Almeida", "Rita")], 2016, "Bancos, muros e grades: o desenho que manda embora"),
  livro("barros", [pessoa("Barros", "Pedro"), pessoa("Menezes", "Clara")], 2007, "Documentos públicos como fonte de pesquisa"),
  livro("nunes", [pessoa("Nunes", "Marina")], 2023, "Quem passa e quem fica: uma contagem das praças"),
  livro("castro", [pessoa("Castro", "João")], 1990, "A rua e a casa"),
  livro("teles", [pessoa("Teles", "Iara")], 2019, "Escutar a cidade"),
  livro("vieira", [pessoa("Vieira", "Otávio")], 2021, "Mapas de sombra"),
];

const trabalho = (nome: string, criadoEm: string, modelo: string, obras: readonly ObraDaBiblioteca[], citadas: readonly string[]): Trabalho => {
  const documento = documentoVazio();
  return {
    nome,
    modelo: modeloEmbutido(modelo)!,
    ajustes: {},
    criadoEm,
    modificadoEm: AGORA,
    documento: {
      ...documento,
      blocos: [...documento.blocos, { tipo: "paragrafo", trechos: citadas.map((referencia) => ({ texto: "", citacao: { tipo: "parenteses" as const, obras: [{ referencia }] } })) }] as typeof documento.blocos,
      referencias: obras.map((o) => paraOTrabalho(o, o.obra.titulo.slice(0, 3))),
    },
  };
};

export interface Exemplo {
  biblioteca: Biblioteca;
  /** O código de uma obra na Biblioteca, pelo nome dela aqui ("ieu"). */
  obra: (nome: string) => ObraDaAnotacao;
  trabalhos: Record<"artigo" | "caso", { arquivo: string; trabalho: Trabalho; dono: DonoDaPagina }>;
  paginas: PaginaDeAnotacoes[];
}

export function exemploDeProva(): Exemplo {
  let biblioteca = BIBLIOTECA_VAZIA;
  const porNome = new Map<string, ObraDaBiblioteca>();
  for (const r of REFERENCIAS) {
    const c = cadastrarNaBiblioteca(biblioteca, r, AGORA);
    biblioteca = c.biblioteca;
    porNome.set(r.id, c.obra);
  }
  const daBiblioteca = (...nomes: string[]) => nomes.map((n) => porNome.get(n)!);
  const obra = (nome: string): ObraDaAnotacao => ({ codigo: porNome.get(nome)!.codigo, nome: nomeDaObra(porNome.get(nome)!.obra) });
  const guardar = (arquivo: string, t: Trabalho) => ({ arquivo, trabalho: t, dono: { tipo: "trabalho" as const, criadoEm: t.criadoEm, arquivo, nome: t.nome } });
  const trabalhos = {
    artigo: guardar("Praças de passagem.apud", trabalho("Praças de passagem", "2026-12-02T10:00:00.000Z", "APA", daBiblioteca("ieu", "almeida", "barros", "nunes", "teles"), ["Doc", "Rel"])),
    caso: guardar("Estudo de caso.apud", trabalho("Estudo de caso", "2026-12-03T10:00:00.000Z", "ABNT", daBiblioteca("ieu", "castro"), [])),
  };

  const pagina = (codigo: string, dono: DonoDaPagina, blocos: BlocoDaAnotacao[]): PaginaDeAnotacoes => ({ codigo, dono, criadaEm: AGORA, mudadaEm: AGORA, blocos });
  const trecho = (codigo: string, texto: string, p?: string, comentario?: string): BlocoProprio => ({
    codigo,
    tipo: "citacao",
    trecho: [{ texto }],
    ...(p ? { localizador: { tipo: "pagina" as const, valor: p } } : {}),
    ...(comentario ? { comentario: [{ texto: comentario }] } : {}),
  });
  const doIeu: BlocoDaAnotacao[] = [
    { codigo: "a1", tipo: "texto", texto: [{ texto: "O relatório mostra que o desenho da praça trata quem fica parado como " }, { texto: "um problema de ordem", marcaTexto: "mel" }, { texto: "." }] },
    { codigo: "a2", tipo: "titulo", texto: [{ texto: "Os bancos do centro" }] },
    trecho("a3", "Os bancos com divisória no meio foram instalados em onze das catorze praças visitadas, sempre com a justificativa de aumentar o número de lugares.", "32", "Serve de resposta a quem diz que “sempre foi assim”."),
    trecho("a4", "A retirada dos bebedouros, somada ao fechamento dos banheiros, reduz o tempo em que uma pessoa consegue permanecer na praça", "31", "“Reduz o tempo” é o centro do argumento."),
    trecho("a5", "A existência de uma única praça com sombra e água em todo o distrito revela uma escolha de quem deve usar o espaço."),
  ];
  const [, , , a4, a5] = doIeu as [unknown, unknown, unknown, BlocoProprio, BlocoProprio];
  return {
    biblioteca,
    obra,
    trabalhos,
    paginas: [
      pagina("p-ieu", { tipo: "obra", obra: obra("ieu") }, doIeu),
      pagina("p-almeida", { tipo: "obra", obra: obra("almeida") }, [trecho("b1", "O muro baixo com pontas não impede a passagem: impede o descanso.", "18"), { codigo: "b2", tipo: "texto", texto: [{ texto: "Comparar com as fotos da avenida." }] }]),
      pagina("p-barros", { tipo: "obra", obra: obra("barros") }, [{ codigo: "c1", tipo: "texto", texto: [{ texto: "Bom para justificar o uso de atas e contratos." }] }]),
      pagina("p-nunes", { tipo: "obra", obra: obra("nunes") }, [trecho("d1", "Na contagem da noite, seis em cada dez pessoas estavam de passagem.", "7")]),
      pagina("p-castro", { tipo: "obra", obra: obra("castro") }, [{ codigo: "e1", tipo: "texto", texto: [{ texto: "A oposição entre a rua e a casa já está aqui." }] }]),
      pagina("p-artigo", trabalhos.artigo.dono, [
        { codigo: "f1", tipo: "texto", texto: [{ texto: "Ideia central: o projeto fala em acolher, mas " }, { texto: "o que ele organiza é a saída", marcaTexto: "mel" }, { texto: " de quem fica." }] },
        { codigo: "f2", tipo: "titulo", texto: [{ texto: "Falta fazer" }] },
        { codigo: "f3", tipo: "tarefa", feita: false, texto: [{ texto: "Conferir as páginas das citações do relatório." }] },
        { codigo: "f4", tipo: "tarefa", feita: true, texto: [{ texto: "Rever o resumo em espanhol." }] },
        { codigo: "f5", tipo: "titulo", texto: [{ texto: "Para a discussão" }] },
        { codigo: "f6", tipo: "texto", texto: [{ texto: "Mostrar que a oferta termina onde a praça termina." }] },
        { codigo: "f7", tipo: "aparece", anotacao: a4.codigo, obra: obra("ieu"), copia: conteudoDo(a4) },
        { codigo: "f8", tipo: "aparece", anotacao: a5.codigo, obra: obra("ieu"), copia: conteudoDo(a5) },
      ]),
    ],
  };
}

/** O que a prévia no navegador guarda, pela chave. `comAnotacoes`: falso para a primeira vez. */
export function guardadoDoExemplo({ biblioteca, trabalhos, paginas }: Exemplo, comAnotacoes = true): Record<string, string> {
  return {
    "apud:biblioteca-da-previa": escreverBiblioteca(biblioteca),
    ...Object.fromEntries(Object.values(trabalhos).map(({ arquivo, trabalho: t }, i) => [`apud:previa:${arquivo}`, JSON.stringify({ conteudo: escreverArquivo(t), modificado: 1766200000000 - i * 1000 })])),
    ...(comAnotacoes ? Object.fromEntries(paginas.map((p) => [`apud:anotacoes-da-previa:${arquivoDaPagina(p.codigo)}`, escreverPagina(p)])) : {}),
  };
}
