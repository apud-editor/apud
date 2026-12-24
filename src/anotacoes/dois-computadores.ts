// Só para os testes (R15f): dois programas com anotações diferentes, feitas ao acaso, e o arquivo de um importado no outro.
// Nada se perde de nenhum dos dois, importar de novo não acrescenta nada, e "Desfazer" deixa tudo como estava.

import { expect } from "vitest";
import type { GuardaDaBiblioteca, GuardaDasAnotacoes } from "../arquivos/armazenamento";
import { escreverBiblioteca } from "../biblioteca/arquivo";
import { apagarDaBiblioteca, cadastrarNaBiblioteca } from "../biblioteca/biblioteca";
import { criarLojaDaBiblioteca } from "../biblioteca/guardada";
import type { Referencia } from "../documento/referencias";
import { escreverTudo, lerTudo, tudoParaExportar } from "./arquivo-de-tudo";
import type { TrabalhoNaLista } from "./contas";
import { etiquetar } from "./etiquetas";
import { criarLojaDasAnotacoes } from "./guardada";
import { importarTudo, type Importacao, type Lojas } from "./importar";
import { novoCodigo, type BlocoDaAnotacao, type BlocoProprio, type DonoDaPagina, type ObraDaAnotacao, type PaginaDeAnotacoes } from "./modelo";
import { blocoQueAparece, comAsCopiasCertas, conteudoDo, ligarAUmaObra, nomeDaObra, ondeMora, paginaDaObra, porNoFim } from "./mudancas";
import { blocoVazio, chaveDoBloco } from "./somar";

/** Um sorteio que se repete: o mesmo número dá sempre os mesmos passos. */
export function sorteio(semente: number) {
  let s = (semente * 7919 + 13) % 2147483648;
  return (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * n);
  };
}

export interface Computador extends Lojas {
  disco: Map<string, string>;
  /** As cópias de segurança: o que cada arquivo era antes de a importação o mudar. */
  copias: Map<string, string>;
  /** Um arquivo que o disco não aceita. */
  preso: { arquivo: string | null };
  trabalhos: TrabalhoNaLista[];
}

/** Abre um programa sobre um disco de faz de conta. */
export async function computador(disco = new Map<string, string>(), trabalhos: TrabalhoNaLista[] = []): Promise<Computador> {
  const copias = new Map<string, string>();
  const preso: Computador["preso"] = { arquivo: null };
  const DA_BIBLIOTECA = "Biblioteca.apudbiblioteca";
  const daBiblioteca: GuardaDaBiblioteca = {
    ler: async () => disco.get(DA_BIBLIOTECA) ?? null,
    salvar: async (c) => {
      if (preso.arquivo === DA_BIBLIOTECA) throw new Error("a Biblioteca está presa");
      disco.set(DA_BIBLIOTECA, c);
    },
    guardarEstragada: async () => "",
    copiar: async () => {
      if (disco.has(DA_BIBLIOTECA)) copias.set(DA_BIBLIOTECA, disco.get(DA_BIBLIOTECA)!);
    },
  };
  const dasAnotacoes: GuardaDasAnotacoes = {
    ler: async () => [...disco].filter(([a]) => a !== DA_BIBLIOTECA).sort().map(([arquivo, conteudo]) => ({ arquivo, conteudo })),
    gravar: async ({ gravar, tirar, copiar }) => {
      if (preso.arquivo && [...gravar.map((g) => g.arquivo), ...tirar].includes(preso.arquivo)) throw new Error(`${preso.arquivo} está preso`);
      for (const g of gravar) {
        if (copiar && disco.has(g.arquivo)) copias.set(g.arquivo, disco.get(g.arquivo)!);
        disco.set(g.arquivo, g.conteudo);
      }
      for (const a of tirar) disco.delete(a);
    },
    mandarParaALixeira: async (a) => void disco.delete(a),
  };
  const biblioteca = criarLojaDaBiblioteca(daBiblioteca);
  const anotacoes = criarLojaDasAnotacoes(dasAnotacoes, {
    depoisDaBiblioteca: async () => {
      await biblioteca.gravando();
      return biblioteca.erroAoGravar();
    },
  });
  biblioteca.ouvir((b) => anotacoes.acertarComABiblioteca(b));
  await biblioteca.carregar();
  await anotacoes.carregar();
  if (biblioteca.atual()) anotacoes.acertarComABiblioteca(biblioteca.atual()!);
  return { biblioteca, anotacoes, disco, copias, preso, trabalhos };
}

export const obra = (titulo: string, sobrenome = "Silva", ano = 2019): Referencia => ({ id: titulo, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano } }) as Referencia;

export function cadastrar(c: Lojas, titulo: string): ObraDaAnotacao {
  const { obra: o } = c.biblioteca.mudar((b) => {
    const r = cadastrarNaBiblioteca(b, obra(titulo), "2026-12-01T00:00:00.000Z");
    return { biblioteca: r.biblioteca, valor: r };
  })!.valor;
  return { codigo: o.codigo, nome: nomeDaObra(o.obra) };
}
export const obraNaBiblioteca = (c: Lojas, titulo: string): ObraDaAnotacao | undefined => {
  const o = c.biblioteca.atual()!.obras.find((x) => x.obra.titulo === titulo);
  return o && { codigo: o.codigo, nome: nomeDaObra(o.obra) };
};
export const doTrabalho = (nome: string, arquivo = `${nome}.apud`): DonoDaPagina => ({ tipo: "trabalho", criadoEm: `2026-11-01T00:00:00.${String(nome.charCodeAt(nome.length - 1)).padStart(3, "0")}Z`, arquivo, nome });

export const comoEsta = (c: Computador) => ({
  paginas: Object.fromEntries([...c.anotacoes.atual()!].sort(([x], [y]) => (x < y ? -1 : 1))),
  etiquetas: c.anotacoes.etiquetas(),
  biblioteca: JSON.parse(escreverBiblioteca(c.biblioteca.atual()!)),
});
const osArquivos = (c: Computador) => Object.fromEntries([...c.disco].sort());
export const exportado = (c: Computador): string => {
  const e = c.anotacoes.etiquetas()!;
  return escreverTudo(tudoParaExportar(c.anotacoes.atual()!, e.tipo === "pronta" ? e.etiquetas : { lista: [], obras: {} }, c.biblioteca.atual()!));
};
export const importar = (c: Computador, texto: string): Promise<Importacao> => {
  const lido = lerTudo(texto);
  if (!lido.ok) throw new Error(lido.erro);
  return importarTudo(c, lido.valor, c.trabalhos);
};

const OBRAS = ["Ética", "O corpo no espaço da rua", "Vigiar e punir", "A cidade e os outros", "Relatório da missão"];
const TRABALHOS = ["TCC", "Tese", "Artigo"];
const PALAVRAS = ["método", "corpo", "rua", "norma", "cidade", "campo", "lei", "trecho"];

/** Alguém usa o programa por um tempo. `marca`: o que faz o texto de cada computador ser dele. */
export function usar(c: Computador, n: (n: number) => number, passos: number, marca: string) {
  const { anotacoes, biblioteca } = c;
  const algum = <T,>(l: readonly T[]): T | undefined => l[n(l.length)];
  const frase = (i: number) => (n(4) === 0 ? `igual nos dois ${n(3)}` : `${algum(PALAVRAS)} ${marca}${i}`);
  const texto = (i: number) => (n(8) === 0 ? [] : [{ texto: frase(i), ...(n(4) === 0 ? { marcaTexto: "verde" as const } : {}) }]);
  const bloco = (i: number, comObra?: ObraDaAnotacao): BlocoDaAnotacao => {
    const codigo = novoCodigo("a");
    const original = n(5) === 0 ? algum(biblioteca.atual()!.obras)?.codigo : undefined;
    switch (n(6)) {
      case 0:
        return { codigo, tipo: "divisoria" };
      case 1:
        return { codigo, tipo: "tarefa", feita: n(2) === 0, texto: texto(i) };
      case 2:
        return { codigo, tipo: "titulo", texto: texto(i) };
      default:
        return {
          codigo,
          tipo: "citacao",
          trecho: texto(i),
          ...(n(2) ? { localizador: { tipo: "pagina" as const, valor: String(n(90) + 1) } } : {}),
          ...(n(3) === 0 ? { comentario: [{ texto: `comentário ${frase(i)}` }] } : {}),
          ...(original ? { original: "Outra (2001)", referenciaOriginal: original } : {}),
          ...(comObra ? { obra: comObra } : {}),
        };
    }
  };
  const paginas = () => [...anotacoes.atual()!.values()];
  for (let i = 0; i < passos; i++) {
    const p = algum(paginas());
    const mudar = (f: (b: BlocoDaAnotacao[]) => BlocoDaAnotacao[]) => p && anotacoes.mudarBlocos(p.codigo, f(structuredClone(p.blocos)));
    switch (n(12)) {
      case 0: {
        const titulo = algum(OBRAS)!;
        const o = obraNaBiblioteca(c, titulo) ?? cadastrar(c, titulo);
        if (!paginaDaObra(anotacoes.atual()!, o.codigo)) anotacoes.criarPagina({ tipo: "obra", obra: o }, [bloco(i), bloco(i + 1000)]);
        break;
      }
      case 1: {
        const nome = algum(TRABALHOS)!;
        if (!paginas().some((x) => x.dono.tipo === "trabalho" && x.dono.nome === nome)) anotacoes.criarPagina(doTrabalho(nome), [bloco(i)]);
        break;
      }
      case 2:
        if (n(3) === 0) anotacoes.criarPagina({ tipo: "ninguem", titulo: `Solta ${n(3)}` }, n(3) ? [bloco(i)] : []);
        break;
      case 3:
      case 4: {
        // Uma citação de uma obra, na página de um trabalho: entra também na da obra.
        const o = algum(biblioteca.atual()!.obras);
        if (p?.dono.tipo === "trabalho" && o) mudar((b) => porNoFim(b, bloco(i, { codigo: o.codigo, nome: nomeDaObra(o.obra) })));
        break;
      }
      case 5: {
        // "Também em".
        const deObra = algum(paginas().filter((x) => x.dono.tipo === "obra").flatMap((x) => x.blocos.filter((b) => b.tipo === "citacao")));
        const aparece = deObra && blocoQueAparece(anotacoes.atual()!, deObra.codigo);
        if (p?.dono.tipo === "trabalho" && aparece) mudar((b) => [...b, aparece]);
        break;
      }
      case 6:
        mudar((b) => {
          const sai = n(b.length);
          return b.filter((_, j) => j !== sai);
        });
        break;
      case 7: {
        const o = algum(biblioteca.atual()!.obras);
        if (p?.dono.tipo === "ninguem" && o) anotacoes.mudar((a, ao) => ({ anotacoes: ligarAUmaObra(a, p.codigo, { codigo: o.codigo, nome: nomeDaObra(o.obra) }, ao)?.anotacoes ?? a, valor: undefined }));
        break;
      }
      case 8: {
        const o = algum(biblioteca.atual()!.obras);
        if (o) anotacoes.mudarEtiquetas((e) => etiquetar(e, [o.codigo], ["Método", "método", `Só de ${marca}`, "Ler"][n(4)]));
        if (o && n(12) === 0) biblioteca.mudar((b) => ({ biblioteca: apagarDaBiblioteca(b, o.codigo), valor: undefined }));
        break;
      }
      case 9:
        // Muda o que uma anotação diz, onde quer que ela esteja.
        mudar((b) =>
          b.map((x, j) => {
            if (j || x.tipo === "divisoria") return x;
            const c = conteudoDo(x.tipo === "aparece" ? x.copia : x);
            const novo = c.tipo === "citacao" ? { ...c, trecho: [{ texto: frase(i) }] } : { ...c, texto: [{ texto: frase(i) }] };
            return x.tipo === "aparece" ? { ...x, copia: novo } : ({ ...x, ...novo } as BlocoProprio);
          }),
        );
        break;
      default:
        if (p) mudar((b) => (n(2) ? porNoFim(b, bloco(i)) : [bloco(i), ...b]));
    }
  }
}

/** Quantas vezes cada coisa está escrita nas páginas, sem os códigos das obras (que mudam de um computador para o outro). */
function textos(paginas: Iterable<PaginaDeAnotacoes>): Map<string, number> {
  const saida = new Map<string, number>();
  for (const p of paginas)
    for (const b of p.blocos) {
      if (b.tipo === "divisoria" || blocoVazio(b)) continue;
      const c = b.tipo === "aparece" ? b.copia : b;
      const chave = JSON.stringify(c.tipo === "citacao" ? [c.trecho, c.localizador, c.comentario, c.original] : [c.tipo, c.texto]);
      saida.set(chave, (saida.get(chave) ?? 0) + 1);
    }
  return saida;
}

function conferir(c: Computador, passo: string) {
  const a = c.anotacoes.atual()!;
  const codigos = [...a.values()].flatMap((p) => [p.codigo, ...p.blocos.map((b) => b.codigo)]);
  expect(new Set(codigos).size, `código repetido, ${passo}`).toBe(codigos.length);
  expect(comAsCopiasCertas(a), `uma cópia não diz o que a obra diz, ${passo}`).toBe(a);
  const daBiblioteca = new Set(c.biblioteca.atual()!.obras.map((o) => o.codigo));
  for (const p of a.values()) {
    if (p.dono.tipo !== "trabalho") expect(p.blocos.every((b) => b.tipo !== "aparece")).toBe(true);
    if (p.dono.tipo === "obra" && daBiblioteca.has(p.dono.obra.codigo)) expect(nomeDaObra(c.biblioteca.atual()!.obras.find((o) => o.codigo === (p.dono as { obra: ObraDaAnotacao }).obra.codigo)!.obra)).toEqual(p.dono.obra.nome);
  }
}

/** O que cada anotação de A que aparece em algum trabalho aponta, para conferir que continua uma só. */
const ligadas = (c: Computador) => [...c.anotacoes.atual()!.values()].flatMap((p) => p.blocos.flatMap((b) => (b.tipo === "aparece" && ondeMora(c.anotacoes.atual()!, b.anotacao) ? [{ pagina: p, bloco: b }] : [])));

export async function umNoOutro(semente: number) {
  const n = sorteio(semente);
  const a = await computador();
  usar(a, n, 25 + n(25), "a");
  await a.anotacoes.gravando();
  // Metade das vezes, a pasta foi copiada de um computador para o outro, e cada um seguiu por si.
  const copiada = n(2) === 0;
  const naPasta = TRABALHOS.filter(() => n(2)).map((nome) => ({ arquivo: n(2) ? `${nome}.apud` : `Pasta/${nome}.apud`, trabalho: { criadoEm: (doTrabalho(nome) as { criadoEm: string }).criadoEm, nome } }));
  await a.biblioteca.gravando();
  const b = await computador(copiada ? new Map(a.disco) : undefined, naPasta);
  usar(b, n, 25 + n(25), "b");
  if (copiada) usar(a, n, 15, "a depois ");
  await Promise.all([a.anotacoes.gravando(), b.anotacoes.gravando()]);
  await Promise.all([a.biblioteca.gravando(), b.biblioteca.gravando()]);
  conferir(a, "antes, em A");
  conferir(b, "antes, em B");

  const antes = structuredClone(comoEsta(b));
  const arquivosAntes = osArquivos(b);
  const paginasDeB = b.anotacoes.atual()!;
  const texto = exportado(a);
  const r = await importar(b, texto);
  if (!r.ok) throw new Error(r.erro);
  expect(r.entrou.deFora).toEqual([]);
  conferir(b, "depois de importar");

  // Nada de B mudou nem saiu do lugar: cada página continua com o que tinha, na mesma ordem, e o dono é o mesmo.
  for (const p of paginasDeB.values()) {
    const agora = b.anotacoes.atual()!.get(p.codigo)!;
    expect(agora.dono).toEqual(p.dono);
    const eram = new Set(p.blocos.map((x) => x.codigo));
    // Sem a obra: a apagada aqui e cadastrada de novo tem outro código, e o que era dela pode se ligar à de agora.
    const diz = (x: BlocoDaAnotacao) => (x.tipo === "divisoria" ? x.tipo : conteudoDo(x.tipo === "aparece" ? x.copia : x));
    expect(agora.blocos.filter((x) => eram.has(x.codigo)).map(diz)).toEqual(p.blocos.map(diz));
  }
  // E nada de A ficou para trás, contando as repetições.
  const [deA, deB, juntos] = [a, b, b].map((c, i) => textos(i === 1 ? paginasDeB.values() : c.anotacoes.atual()!.values()));
  for (const [t, vezes] of [...deA, ...deB]) expect(juntos.get(t) ?? 0, `sumiu: ${t}`).toBeGreaterThanOrEqual(vezes);
  // O que aparece em dois lugares em A continua ligado em B, a menos que B já dissesse o mesmo na página do trabalho.
  for (const { pagina, bloco } of ligadas(a)) {
    const la = [...b.anotacoes.atual()!.values()].filter((p) => p.dono.tipo === "trabalho" && pagina.dono.tipo === "trabalho" && p.dono.criadoEm === pagina.dono.criadoEm);
    const chave = JSON.stringify(textos([{ ...pagina, blocos: [bloco] }]).keys().next().value);
    if (blocoVazio(bloco)) continue;
    const iguais = la.flatMap((p) => p.blocos).filter((x) => x.tipo !== "divisoria" && JSON.stringify(textos([{ ...pagina, blocos: [x] }]).keys().next().value) === chave);
    expect(iguais.some((x) => (x.tipo === "aparece" && !!ondeMora(b.anotacoes.atual()!, x.anotacao)) || paginasDeB.get(la[0].codigo)?.blocos.some((y) => y.codigo === x.codigo)), "a ligação se perdeu").toBe(true);
  }
  // O que já existia e mudou ficou com a cópia de como era.
  for (const [arquivo, era] of Object.entries(arquivosAntes)) if (b.disco.get(arquivo) !== era) expect(b.copias.get(arquivo), `sem cópia: ${arquivo}`).toBe(era);

  // De novo: nada.
  const depois = structuredClone(comoEsta(b));
  const outra = await importar(b, texto);
  expect(outra).toEqual({ ok: true, paginas: [], entrou: { paginas: 0, anotacoes: 0, obras: 0, etiquetas: 0, deFora: [] }, desfazer: null });
  expect(comoEsta(b)).toEqual(depois);

  // Abrir de novo dá o mesmo.
  const deNovo = await computador(new Map(b.disco), naPasta);
  expect(comoEsta(deNovo)).toEqual(depois);

  if (n(2) && r.desfazer) {
    // Alguém escreve depois: o "Desfazer" tira o que chegou, e o que se escreveu fica.
    usar(b, n, 12, "escrito depois ");
    const escritos = [...textos(b.anotacoes.atual()!.values())].filter(([t]) => t.includes("escrito depois "));
    expect(await r.desfazer()).toBeNull();
    conferir(b, "depois de desfazer");
    const ficou = textos(b.anotacoes.atual()!.values());
    for (const [t] of escritos) expect(ficou.has(t), `o que se escreveu depois sumiu: ${t}`).toBe(true);
    // Do que entrou, só ficou o que mudou desde então (ou o que ainda aparecia de uma anotação mudada).
    const haviam = new Set([...paginasDeB.values()].flatMap((p) => p.blocos.map((x) => x.codigo)));
    const chegaram = new Map(Object.values(depois.paginas).flatMap((p) => p.blocos.filter((x) => !haviam.has(x.codigo) && x.tipo !== "divisoria").map((x) => [x.codigo, chaveDoBloco(x)] as const)));
    for (const p of b.anotacoes.atual()!.values()) for (const x of p.blocos) if (chegaram.has(x.codigo)) expect(chaveDoBloco(x), "ficou o que chegou").not.toBe(chegaram.get(x.codigo));
  } else if (r.desfazer) {
    expect(await r.desfazer()).toBeNull();
    expect(comoEsta(b)).toEqual(antes);
    expect(osArquivos(b)).toEqual({ ...osArquivos(b), ...arquivosAntes });
    expect(Object.keys(osArquivos(b)).filter((x) => !(x in arquivosAntes) && x !== "Biblioteca.apudbiblioteca" && x !== "Etiquetas.apudetiquetas")).toEqual([]);
  }

  // Num programa vazio, e de volta: o mesmo conteúdo.
  const vazio = await computador();
  const inteiro = await importar(vazio, texto);
  expect(inteiro.ok).toBe(true);
  expect(exportado(vazio)).toBe(texto);
}

