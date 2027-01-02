// O conversor do Markdown (6d, decisão 35): o terceiro jeito de sair do Apud,
// ao lado do Typst (o PDF) e do Word. Ele lê o mesmo documento, a mesma forma
// resolvida (src/forma/), as mesmas listas prontas e as mesmas citações
// montadas, e escreve o texto de um .md. Não lê o modelo
// (src/forma/sem-leitura.test.ts): o jeito de percorrer o documento é o do
// Word (src/percurso/).
//
// O que sai: a estrutura e o texto, como o Apud mostra na Prévia.
//   - Os dados do trabalho (título, autores, ano, idioma, instituição...) no
//     alto do arquivo, num bloco de metadados (YAML), que o Obsidian mostra
//     como propriedades e o Pandoc lê como o título e os autores.
//   - Os títulos (`#` a `#####`) com o número do Apud, os parágrafos com as
//     marcas, as listas, as citações longas (`>`), as notas (`[^1]`), as
//     tabelas (do jeito do GitHub), as figuras com a identificação e a fonte,
//     o glossário, os apêndices e os anexos, as listas de referências.
//   - Da Abertura, o que é texto: a dedicatória e a epígrafe (citação `>`), os
//     agradecimentos, os resumos com as palavras-chave, a errata e as listas
//     de siglas e de símbolos. A capa, a folha de rosto, a folha de aprovação,
//     a ficha catalográfica, o sumário e as listas de ilustrações e de tabelas
//     são folhas e páginas: não saem (decisão desta parte; os dados da capa
//     já estão no alto do arquivo).
//   - As citações de dois jeitos: o texto pronto, como no PDF ("(Silva, 2020,
//     p. 15)"), ou o do Pandoc (`[@silva2020, p. 15]`), com a chave legível de
//     cada obra (src/referencias/chave.ts) e as obras para o .bib.
//
// O que não sai: a aparência (margens, fonte, tamanho, entrelinha, recuos), as páginas
// (a numeração, o cabeçalho, a quebra de página, o Espaço), o índice
// remissivo (depende das páginas) e as células juntadas de uma tabela.
// As expressões latinas das notas (Ibid., Id.) saem por extenso: dependem da
// página, que o Markdown não tem.

import { comTexto, textoDe } from "../documento/lista";
import { soTemOsDados, tituloDoComecoDe } from "../documento/titulo-do-comeco";
import {
  ehCitacao,
  ehFormula,
  ehNota,
  ehReferenciaCruzada,
  ehTexto,
  nenhumOutroTrecho,
  paresEmOrdem,
  termosEmOrdem,
  type Bloco,
  type Citacao,
  type CitacaoLonga,
  type Documento,
  type Epigrafe,
  type Equacao,
  type Algoritmo,
  type Codigo,
  type Figura,
  type Ilustracao,
  type ItemDeLista,
  type Lista,
  type Paragrafo,
  type ObraCitada,
  type Referencia,
  type Resumo,
  type Tabela,
  type Titulo,
  type Trecho,
} from "../documento/modelo";
import { trechosDoTitulo } from "../documento/titulo-com-forma";
import { formaResolvida } from "../forma";
import { elementosDaAbertura, linhasDaErrata, palavrasChave, rotulosDoResumo } from "../forma/abertura";
import { avisoDoBlocoQueNaoSai, BLOCOS_DO_MARKDOWN, type AvisoDoConversor } from "../forma/blocos";
import { paragrafosDaCitacaoNoWord } from "../forma/citacoes";
import type { Destaque } from "../forma/medidas";
import { dadosParaAsPropriedades } from "../forma/pecas";
import { enfaseNosParagrafos, posicionarEnfase } from "../citacoes/enfase";
import type { CitacaoMontada } from "../citacoes/motor";
import type { ListaPronta, ListasProntas, PedacoDaLista } from "../citacoes/lista";
import { blocosDasListas, comAsMudancas, mudancasDoBloco, referenciaDoBloco, referenciasDasNotas } from "../citacoes/lista-a-mao";
import { pedacosDaNota, type NotaMontada } from "../citacoes/notas";
import { textoDoLocalizador } from "../citacoes/leve";
import { deBase64, pontoDaCitacaoLonga } from "../conversor/elementos";
import { alvosDoTrabalho } from "../modelos/alvos";
import { letraDaParte, letraNaFigura } from "../modelos/partes-da-figura";
import { numerarIlustracoes, type NumeroDaIlustracao } from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { letrasDasPartes } from "../documento/partes";
import { TrocaDeAspas } from "../percurso/aspas";
import { citacoesDoTrabalho } from "../percurso/citacoes";
import { blocosDentroDeParte, finalQueFalta, formasDosTitulos, numeroETexto, semEspacoNoFim, temConteudo } from "../percurso/titulos";
import { chavesLegiveis } from "../referencias/chave";
import { linhasDoAlgoritmo } from "../modelos/algoritmo";
import { formaDasEquacoes, numerarEquacoes } from "../modelos/equacoes";
import { fechoDoRotulo, nomePedeParenteses, type NumeroDoEnunciado } from "../modelos/enunciados";
import { prepararEnunciados, ultimoTextoDoBloco, type PapelNoEnunciado } from "../percurso/enunciados";
import { equacaoEmMarkdown, formulaNaCelula, formulaNaFraseEmMarkdown } from "./equacoes";
import { pecasDoTitulo, tituloEmMarkdown } from "./titulo";
import { caminhoDoLink, crasesPara, escapar, escrever, linhaDeTitulo, marcar, pecaBruta, pecaDeTexto, temTexto, type MarcasDoMarkdown, type Peca } from "./inline";

/** Como as citações saem no texto: o texto pronto, como no PDF, ou no jeito do Pandoc (`[@chave, p. 15]`). */
export type CitacoesNoMarkdown = "pronto" | "pandoc";

export interface OpcoesDoMarkdown {
  /** As listas de referências prontas (citacoes/lista.ts): obrigatórias quando há lista ou nota do Apud que pede a referência completa. */
  listas?: ListasProntas;
  /** As citações prontas de um estilo importado (citacoes/do-estilo.ts), na ordem do texto. */
  citacoes?: CitacaoMontada[];
  /** Padrão: o texto pronto. */
  citacoesComo?: CitacoesNoMarkdown;
  /** O nome do arquivo .bib, para os metadados (só no jeito do Pandoc). */
  arquivoBib?: string;
  /** A pasta das imagens, como o .md a escreve nos links (relativa ao .md). */
  pastaDasImagens?: string;
  /** Chamada para cada bloco que este conversor não sabe escrever (decisão 33). */
  avisar?(aviso: AvisoDoConversor): void;
}

/** Um arquivo que vai junto com o .md, com o caminho relativo a ele. */
export interface ArquivoDoMarkdown {
  caminho: string;
  dados: Uint8Array;
}

export interface ResultadoDoMarkdown {
  /** O texto do .md. */
  texto: string;
  /** As imagens das figuras, nos caminhos que os links do .md usam. */
  imagens: ArquivoDoMarkdown[];
  /** As obras do .bib (as citadas no jeito do Pandoc e as das listas), com a chave legível escrita nelas. Vazio no texto pronto. */
  obras: Referencia[];
}

/** O formato no aviso dos blocos que não saem. */
const FORMATO = "Markdown";

const EXTENSAO_DA_IMAGEM: Record<string, string> = { png: "png", jpeg: "jpg", gif: "gif", webp: "webp", svg: "svg", pdf: "pdf" };

/** O .md do trabalho: o texto, as imagens e as obras do .bib. */
export function documentoParaMarkdown(original: Documento, modeloDoTrabalho: ModeloResolvido, opcoes: OpcoesDoMarkdown = {}): ResultadoDoMarkdown {
  const forma = formaResolvida(modeloDoTrabalho, original.dados.idioma);
  const modelo = forma.modelo;
  // R27c: o rótulo de cada enunciado é, daqui em diante, um parágrafo; quem segue a ordem das citações lê o original.
  const enunciados = prepararEnunciados(textoDe(original), modelo);
  const doc = original.blocos.some((b) => b.tipo === "enunciado") ? comTexto(original, enunciados.blocos) : original;
  const doTexto = textoDe(doc);
  const comoPandoc = opcoes.citacoesComo === "pandoc";
  const citacoes = citacoesDoTrabalho(original, modelo, opcoes.citacoes);
  const prontas = opcoes.listas;
  if (citacoes.notasPedemReferencias && !prontas) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever as notas");
  const referenciasDasNotasDoTrabalho = citacoes.notasPedemReferencias ? referenciasDasNotas(prontas, doTexto) : undefined;

  const chaves = chavesLegiveis(doc.referencias);
  const existe = new Set(doc.referencias.map((r) => r.id));
  const obrasDoBib = new Set<string>();
  /** As obras que o Pandoc lista no bloco `refs` (o `nocite` chama as que o texto não cita). */
  const naListaDoPandoc = new Set<string>();
  /** As obras que o texto cita no jeito do Pandoc. */
  const citadasNoPandoc = new Set<string>();

  const numeros = numerarIlustracoes(doTexto, modelo);
  const numeroDe = new Map(numeros.map((n) => [n.bloco, n]));
  const equacoes = new Map(numerarEquacoes(textoDe(original), modelo).map((n) => [n.bloco, n]));
  const formaDasEquacoesDoModelo = formaDasEquacoes(modelo);
  const alvos = alvosDoTrabalho(original, modelo);
  const dentroDeParte = blocosDentroDeParte(doc);
  const formasDosTitulosDoTexto = formasDosTitulos(doc, modelo);
  const letras = letrasDasPartes(doTexto);
  const doComeco = tituloDoComecoDe(doc);

  // As notas: o número do Apud (o "ref." de outra nota) e o que ele é no Markdown (a ordem em que as notas chegam).
  const definicoes: string[] = [];
  let ultimaNota = 0;
  const rotuloDaNota = new Map<number, number>();
  const rotuloMostrado = (n: number) => rotuloDaNota.get(n) ?? n;

  const imagensPorId = new Map(doc.imagens.map((im) => [im.id, im]));
  const caminhosDasImagens = new Map<string, string>();
  const imagens: ArquivoDoMarkdown[] = [];
  const pastaDasImagens = opcoes.pastaDasImagens ?? "imagens";

  const saida: string[] = [];
  const bloco = (texto: string) => {
    if (texto.trim()) saida.push(texto);
  };
  /** As notas que o bloco abriu saem logo depois dele. */
  const fecharBloco = () => {
    if (definicoes.length) saida.push(definicoes.splice(0).join("\n\n"));
  };

  // -------------------------------------------------------------------------
  // O texto corrido

  const deUmPedaco = (p: PedacoDaLista | CitacaoMontada["pedacos"][number], aspas: TrocaDeAspas, idioma?: string): Peca => {
    const e = p as PedacoDaLista;
    const formula = p.formula === undefined ? undefined : formulaNaFraseEmMarkdown({ formula: p.formula });
    if (formula) return formula;
    return {
      ...pecaDeTexto(aspas.trocar(p.texto, idioma ?? doc.dados.idioma), {
        ...(p.negrito ? { negrito: true } : {}),
        ...(p.italico ? { italico: true } : {}),
        ...(p.sobrescrito ? { sobrescrito: true } : {}),
        ...(p.subscrito ? { subscrito: true } : {}),
        ...(e.sublinhado ? { sublinhado: true } : {}),
      }),
      ...(e.endereco ? { endereco: e.endereco } : {}),
    };
  };

  /** Tira o espaço do fim do texto de antes (a nota do Apud cola na palavra de antes). */
  const colar = (pecas: Peca[]) => {
    while (pecas.length) {
      const ultima = pecas[pecas.length - 1];
      if (ultima.bruto || ultima.endereco) return;
      ultima.texto = ultima.texto.replace(/\s+$/, "");
      if (ultima.texto) return;
      pecas.pop();
    }
  };

  /** A nota do Markdown: a chamada no texto e a definição logo depois do bloco. */
  const notaDeRodape = (numeroDoApud: number | undefined, conteudo: Peca[], pecas: Peca[]) => {
    const rotulo = ++ultimaNota;
    if (numeroDoApud !== undefined) rotuloDaNota.set(numeroDoApud, rotulo);
    pecas.push(pecaBruta(`[^${rotulo}]`));
    definicoes.push(`[^${rotulo}]: ${escrever(conteudo, { quebra: " " })}`);
  };

  const notaDoApud = (nota: NotaMontada, pecas: Peca[]) => {
    const aspas = new TrocaDeAspas();
    const conteudo = pedacosDaNota(nota, referenciasDasNotasDoTrabalho, (n) => ({ texto: String(rotuloMostrado(n)) })).map((p) => deUmPedaco(p, aspas));
    if (nota.numero === undefined) {
      pecas.push(...conteudo);
      return;
    }
    colar(pecas);
    notaDeRodape(nota.numero, conteudo, pecas);
  };

  /** O que a pessoa escreveu dentro de uma citação do Pandoc: o `]`, o `@` e o `;` desfariam a citação, e levam a barra. */
  const daPessoa = (texto: string): string => escapar(texto, true).replace(/;/g, "\\;");

  /** O localizador no jeito do Pandoc: "p. 15", "pp. 4-5", "cap. 3". */
  const localizadorDoPandoc = (o: ObraCitada): string => {
    const l = o.localizador;
    if (!l) return "";
    if (l.tipo === "pagina") return `${/[-–,]/.test(l.valor) ? "pp." : "p."} ${daPessoa(l.valor)}`;
    return daPessoa(textoDoLocalizador(l));
  };

  /** A citação no jeito do Pandoc, ou undefined quando ela fica como texto pronto (escrita à mão, sem obra, com destaque ou tradução). */
  const citacaoDoPandoc = (c: Citacao): string | undefined => {
    if (c.tipo === "sem-referencia" || c.aMao) return undefined;
    const obras = c.tipo === "parenteses" ? c.obras : [c.obra];
    if (!obras.length || obras.some((o) => !existe.has(o.referencia) || o.grifo || o.traducao)) return undefined;
    const item = (o: ObraCitada, comAntes = true) => {
      const depois = o.depois?.trim();
      return `${comAntes && o.antes?.trim() ? `${daPessoa(o.antes.trim())} ` : ""}@${chaves[o.referencia]}${o.localizador ? `, ${localizadorDoPandoc(o)}` : ""}${depois ? `, ${daPessoa(depois)}` : ""}`;
    };
    const guardar = () =>
      obras.forEach((o) => {
        obrasDoBib.add(o.referencia);
        citadasNoPandoc.add(o.referencia);
      });
    switch (c.tipo) {
      case "parenteses":
        guardar();
        return `[${c.obras.map((o) => item(o)).join("; ")}]`;
      case "narrativa": {
        guardar();
        const o = c.obra;
        // "Silva (2020, p. 15)": a chave sozinha e, entre colchetes, o que vem depois do ano.
        const resto = [o.localizador ? localizadorDoPandoc(o) : "", o.depois?.trim() ? daPessoa(o.depois.trim()) : ""].filter(Boolean).join(", ");
        if (c.autor === "só o ano") return `[-@${chaves[o.referencia]}${resto ? `, ${resto}` : ""}]`;
        return `${o.antes?.trim() ? `${daPessoa(o.antes.trim())} ` : ""}@${chaves[o.referencia]}${resto ? ` [${resto}]` : ""}`;
      }
      case "apud":
        guardar();
        return `[${daPessoa(c.original.trim())} apud ${item(c.obra, false)}]`;
    }
  };

  const citacaoParaMarkdown = (c: Citacao, pecas: Peca[], aspas: TrocaDeAspas) => {
    if (comoPandoc) {
      const pandoc = citacaoDoPandoc(c);
      if (pandoc !== undefined) {
        pecas.push(pecaBruta(pandoc));
        return;
      }
    }
    const m = citacoes.montada(c);
    m.pedacos.forEach((p, i) => {
      if (i === 0 && p.sobrescrito) colar(pecas);
      pecas.push(deUmPedaco(p, aspas));
    });
    if (m.nota) notaDoApud(m.nota, pecas);
  };

  /** Os trechos de um texto (parágrafo, título, item, célula) como pedaços do Markdown. */
  const pecasDosTrechos = (trechos: Trecho[], aspas = new TrocaDeAspas()): Peca[] => {
    const pecas: Peca[] = [];
    for (const t of posicionarEnfase(trechos, forma.citacoes.enfase)) {
      if (ehCitacao(t)) {
        citacaoParaMarkdown(t.citacao, pecas, aspas);
      } else if (ehNota(t)) {
        const numero = citacoes.numeroDaNota(t.nota);
        notaDeRodape(numero, pecasDosTrechos(t.nota.trechos), pecas);
      } else if (ehReferenciaCruzada(t)) {
        pecas.push(pecaDeTexto(alvos.daReferencia(t.referenciaCruzada).texto));
      } else if (ehFormula(t)) {
        const formula = formulaNaFraseEmMarkdown(t);
        if (formula) pecas.push(formula);
      } else if (ehTexto(t)) {
        const m = t.marcas ?? [];
        // R27d-1: as aspas do código ficam retas; as do texto em volta contam com ele como uma palavra.
        const doCodigo = m.includes("codigo");
        const escrito = aspas.trocar(doCodigo ? t.texto.replace(/["']/g, "x") : t.texto, t.idioma ?? doc.dados.idioma);
        pecas.push(pecaDeTexto(doCodigo ? t.texto : escrito, { ...(doCodigo ? { codigo: true } : {}), ...(m.includes("negrito") ? { negrito: true } : {}), ...(m.includes("italico") ? { italico: true } : {}), ...(m.includes("sublinhado") ? { sublinhado: true } : {}), ...(m.includes("sobrescrito") ? { sobrescrito: true } : {}), ...(m.includes("subscrito") ? { subscrito: true } : {}) }));
      } else nenhumOutroTrecho(t);
    }
    return pecas;
  };

  const emDestaque = (d: Destaque): MarcasDoMarkdown => ({ ...(d.negrito ? { negrito: true } : {}), ...(d.italico ? { italico: true } : {}), ...(d.sublinhado ? { sublinhado: true } : {}) });
  const comDestaque = (pecas: Peca[], d: Destaque): Peca[] => marcar(pecas, emDestaque(d));

  // -------------------------------------------------------------------------
  // Os blocos

  const titulo = (b: Titulo) => {
    // O título do trabalho no começo do texto (R14h) já está no cabeçalho do arquivo; só sai com uma nota ou uma citação da pessoa.
    if (!temConteudo(b.trechos) || (b === doComeco && soTemOsDados(b, doc.dados))) return;
    const nivel = forma.titulos.doNivel(b.nivel, b.excecoes);
    const daqui = formasDosTitulosDoTexto.get(b);
    const automatico = !!daqui?.naParte || (!dentroDeParte.has(b) && nivel.numeraSozinho);
    const { numero, trechos } = numeroETexto(b, automatico, daqui, doComeco);
    const texto = escrever([...(numero ? [pecaDeTexto(`${numero} `)] : []), ...pecasDosTrechos(trechos)], { quebra: " ", comecoDeLinha: false });
    bloco(linhaDeTitulo(b.nivel, texto.trim()));
  };

  const paragrafo = (trechos: Trecho[]) => {
    if (!temConteudo(trechos)) return;
    bloco(escrever(pecasDosTrechos(trechos)));
  };

  /** "**Teorema 2.1** (Banach)." (R27c). O texto sai como a pessoa o escreveu: o itálico da norma é da página. */
  const rotulo = (e: NumeroDoEnunciado): Peca[] => {
    const cabeca = `${e.palavra}${e.numero === undefined ? "" : ` ${e.numero}`}`;
    const fecho = fechoDoRotulo(e);
    if (!e.nome.length) return [pecaDeTexto(cabeca + fecho, { negrito: true })];
    const nome = pecasDosTrechos(e.nome);
    if (!e.nomeEntreParenteses) return [...marcar([pecaDeTexto(`${cabeca} `), ...nome], { negrito: true }), ...(fecho ? [pecaDeTexto(fecho, { negrito: true })] : [])];
    // A citação do Pandoc ganha os parênteses quando ele a monta.
    const escrito = nome.length === 1 && nome[0].bruto && comoPandoc ? "()" : nome.map((p) => (p.marcas?.sobrescrito || p.bruto ? "" : p.texto)).join("");
    const [abre, fecha] = nomePedeParenteses(e, escrito) ? ["(", ")"] : ["", ""];
    return [pecaDeTexto(cabeca, { negrito: true }), pecaDeTexto(` ${abre}`), ...nome, ...(fecha + fecho ? [pecaDeTexto(fecha + fecho)] : [])];
  };
  /** O sinal do fim da demonstração, depois deste texto. */
  const comOFim = (texto: Trecho[] | undefined, b: Bloco): Peca[] => {
    const papel = enunciados.papeis.get(b);
    return papel?.ultimo && papel.e.fim && texto === ultimoTextoDoBloco(b) ? [pecaDeTexto(` ${papel.e.fim}`)] : [];
  };
  const paragrafoDoEnunciado = (b: Paragrafo, papel: PapelNoEnunciado) => {
    const doRotulo = papel.rotulo ? rotulo(papel.e) : [];
    if (papel.rotulo === "sozinho") bloco(escrever(doRotulo));
    else bloco(escrever([...doRotulo, ...(doRotulo.length ? [pecaDeTexto(" ")] : []), ...pecasDosTrechos(b.trechos), ...comOFim(b.trechos, b)]));
  };

  const lista = (b: Lista) => {
    const linhas: string[] = [];
    const itens = (itensDaLista: ItemDeLista[], nivel: number) => {
      const recuo = "    ".repeat(nivel);
      itensDaLista.forEach((item, k) => {
        const [primeiro, ...seguintes] = [item.trechos, ...(item.maisParagrafos ?? [])].filter(temConteudo);
        if (primeiro) {
          const marcador = b.sequencia ? `${k + 1}.` : "-";
          linhas.push(`${recuo}${marcador} ${escrever([...pecasDosTrechos(primeiro), ...comOFim(primeiro, b)], { recuo: `${recuo}    ` })}`);
          // Os parágrafos seguintes do item, sem marcador, no recuo do texto dele.
          for (const p of seguintes) linhas.push("", `${recuo}    ${escrever([...pecasDosTrechos(p), ...comOFim(p, b)], { recuo: `${recuo}    ` })}`);
        }
        if (item.subitens?.length) itens(item.subitens, nivel + 1);
      });
    };
    itens(b.itens, 0);
    bloco(linhas.join("\n"));
  };

  const citacaoLonga = (b: CitacaoLonga) => {
    const doWord = paragrafosDaCitacaoNoWord(b, modelo);
    if (!doWord.length) return;
    const c = b.excecoes ? forma.citacoes.daCitacao(b.excecoes) : forma.citacoes.longa;
    const paragrafos = enfaseNosParagrafos(
      doWord.map((p) => p.trechos),
      forma.citacoes.enfase,
    );
    const semEnfase = (ts: Trecho[]) => pecasDosTrechos(ts);
    const textos = paragrafos.map((p, k) => escrever(k === paragrafos.length - 1 ? [...semEnfase(pontoDaCitacaoLonga(p, c.ponto)), ...comOFim(ultimoTextoDoBloco(b), b)] : semEnfase(p)));
    bloco(textos.map((t) => t.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n")).join("\n>\n"));
  };

  const epigrafe = (b: Pick<Epigrafe, "paragrafos" | "autoria">) => {
    const ps = b.paragrafos.filter((p) => p.some((t) => t.texto.trim()));
    if (!ps.length && !b.autoria.trim()) return;
    const textos = ps.map((p) => escrever(pecasDosTrechos(p)));
    if (forma.abertura.epigrafe.autoria && b.autoria.trim()) textos.push(`— ${escrever([pecaDeTexto(new TrocaDeAspas().trocar(b.autoria.trim(), doc.dados.idioma))])}`);
    bloco(textos.map((t) => t.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n")).join("\n>\n"));
  };

  /** O arquivo de uma imagem: a mesma imagem duas vezes é um arquivo só. */
  const caminhoDaImagem = (id: string, n: NumeroDaIlustracao): string | undefined => {
    const jaTem = caminhosDasImagens.get(id);
    if (jaTem) return jaTem;
    const imagem = imagensPorId.get(id);
    if (!imagem) return undefined;
    const base = `${n.rotulo}-${n.numeroEscrito}`
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    // Dois números podem dar o mesmo nome (a "Figura A.1" do apêndice e a do anexo, por capítulo): a segunda leva a vez
    // dela, senão uma imagem tomaria o lugar da outra (R17c).
    const extensao = EXTENSAO_DA_IMAGEM[imagem.formato] ?? imagem.formato;
    const caminhoDaVez = (vez: number) => `${pastaDasImagens}/${base || "imagem"}${vez > 1 ? `-${vez}` : ""}.${extensao}`;
    let vez = 1;
    while (imagens.some((i) => i.caminho === caminhoDaVez(vez))) vez++;
    const caminho = caminhoDaVez(vez);
    caminhosDasImagens.set(id, caminho);
    imagens.push({ caminho, dados: deBase64(imagem.dados) });
    return caminho;
  };

  /** A identificação (em cima ou embaixo) e a fonte e a nota (embaixo) de uma figura ou tabela, como parágrafos. `meio`: o que se escreve entre o título e a fonte, na ordem da leitura. */
  const legenda = (b: Ilustracao, meio?: () => void): { identificacao: string[]; rodape: string[]; embaixo: boolean; titulo: Peca[] } => {
    const n = numeroDe.get(b);
    const il = forma.ilustracoes;
    const aspas = new TrocaDeAspas();
    const tituloDaIlustracao = pecasDosTrechos(il.notaNoTitulo ? semEspacoNoFim(b.titulo) : b.titulo, aspas);
    meio?.();
    const numero = n ? comDestaque([pecaDeTexto(`${n.rotulo} ${n.numeroEscrito}`)], il.destaqueDoNumero) : [];
    const fonte = b.fontePropria ? (il.fonteSua ? [pecaDeTexto(il.fonteSua)] : []) : pecasDosTrechos(b.fonte);
    const nota = b.nota ? pecasDosTrechos(b.nota) : [];
    const juntas = (...partes: Peca[][]) => partes.filter(temTexto).flatMap((p, k) => (k ? [pecaDeTexto(" "), ...p] : p));
    // R27o-7: o rótulo da nota pode ser nenhum, e a nota pode seguir o título, depois do ponto dele.
    const rotuloDaNota = il.rotuloDaNota ? comDestaque([pecaDeTexto(il.rotuloDaNota)], il.destaqueDoRotuloDaNota) : [];
    const notaInteira = il.fonteDentroDaNota ? (temTexto(fonte) || temTexto(nota) ? juntas(rotuloDaNota, nota, fonte) : []) : nota;
    const corrida = il.notaNoTitulo && temTexto(notaInteira) ? notaInteira : [];
    const temTitulo = temTexto(tituloDaIlustracao);
    const tituloEscrito = comDestaque(corrida.length && temTitulo && finalQueFalta(b.titulo, ".") ? [...tituloDaIlustracao, pecaDeTexto(".")] : tituloDaIlustracao, il.destaqueDoTitulo);
    const comANota = corrida.length ? juntas(temTitulo ? tituloEscrito : [], corrida) : tituloEscrito;
    const separador = temTitulo || corrida.length ? il.separador : "";
    const identificacao = il.tituloNaLinhaDeBaixo ? [numero, comANota] : [[...numero, ...(separador ? [pecaDeTexto(separador)] : []), ...comANota]];
    const rodape: Peca[][] = [...(temTexto(fonte) && !il.fonteDentroDaNota ? [[pecaDeTexto(`${il.rotuloDaFonte} `), ...fonte]] : []), ...(temTexto(notaInteira) && !corrida.length ? [notaInteira] : [])];
    return {
      identificacao: identificacao.filter(temTexto).map((p) => escrever(p)),
      rodape: rodape.map((p) => escrever(p)),
      embaixo: il.doBloco(b).legenda.identificacaoEmbaixo,
      titulo: tituloDaIlustracao,
    };
  };

  const figura = (b: Figura) => {
    const n = numeroDe.get(b);
    const { partes } = forma.ilustracoes;
    // As legendas das partes (R26b), escritas entre o título e a fonte.
    const legendas: Peca[][] = [];
    const l = legenda(b, () =>
      b.partes?.forEach((p, i) => {
        const escrita = p.legenda ? pecasDosTrechos(p.legenda) : [];
        legendas.push([pecaDeTexto(letraNaFigura(partes, i)), ...(temTexto(escrita) ? [pecaDeTexto(" "), ...escrita] : [])]);
      }),
    );
    // O texto alternativo é o título já escrito na legenda (na parte, a letra e a legenda dela), sem as marcas e sem as chamadas de nota e as citações do Pandoc (que seriam abertas de novo: a nota sairia duas vezes).
    const imagemCom = (id: string, alternativo: Peca[], letra = "") => {
      const caminho = n && id ? caminhoDaImagem(id, { ...n, numeroEscrito: n.numeroEscrito + letra }) : undefined;
      const alt = escrever(alternativo.flatMap((p) => (p.formula !== undefined ? [pecaDeTexto(p.formula)] : p.bruto ? [] : [{ ...p, marcas: undefined }])), { quebra: " ", comecoDeLinha: false }).replace(/[[\]]/g, "");
      // Um PDF leva o arquivo inteiro, e o Pandoc sabe qual página é (R27e-2). No texto pronto, o Markdown não tem como dizer.
      const pagina = comoPandoc ? imagensPorId.get(id)?.pagina : undefined;
      return caminho ? `![${alt}](${caminhoDoLink(caminho)})${pagina ? `{page=${pagina}}` : ""}` : "";
    };
    const imagem = b.partes
      ? b.partes.flatMap((p, i) => {
          const aImagem = imagemCom(p.imagem, legendas[i], letraDaParte(partes, i));
          // No começo da linha, "(a) " e "a) " seriam uma lista para o Pandoc.
          const aLegenda = escrever(legendas[i]).replace(/^(\(?[a-z])\)/, "$1\\)");
          return partes.emCima ? [aLegenda, aImagem] : [aImagem, aLegenda];
        })
      : [imagemCom(b.imagem, l.titulo)];
    bloco([...(l.embaixo ? [] : l.identificacao), ...imagem, ...(l.embaixo ? l.identificacao : []), ...l.rodape].filter(Boolean).join("\n\n"));
  };

  const equacao = (b: Equacao) => {
    const n = equacoes.get(b);
    if (n) bloco(equacaoEmMarkdown(n, formaDasEquacoesDoModelo.colchetes));
  };

  const tabela = (b: Tabela) => {
    const l = legenda(b);
    const colunas = Math.max(0, ...b.linhas.map((r) => r.length));
    const celula = (trechos: Trecho[]) => escrever(pecasDosTrechos(trechos).map(formulaNaCelula), { quebra: "<br>", comecoDeLinha: false, naCelula: true }) || " ";
    const linha = (celulas: Trecho[][]) => `| ${Array.from({ length: colunas }, (_, k) => celula(celulas[k] ?? [])).join(" | ")} |`;
    let corpo = "";
    if (colunas) {
      // O Markdown tem uma linha de cabeçalho só: as outras do cabeçalho do Apud saem em negrito, no corpo; sem cabeçalho, a linha fica vazia.
      const cabecalho = Math.min(b.cabecalho, b.linhas.length);
      const primeira = cabecalho > 0 ? b.linhas[0] : [];
      const resto = b.linhas.slice(cabecalho > 0 ? 1 : 0).map((r, i) => (cabecalho > 0 && i + 1 < cabecalho ? r.map((c) => marcarTrechos(c)) : r));
      corpo = [linha(primeira), `|${" --- |".repeat(colunas)}`, ...resto.map(linha)].join("\n");
    }
    bloco([...(l.embaixo ? [] : l.identificacao), corpo, ...(l.embaixo ? l.identificacao : []), ...l.rodape].filter(Boolean).join("\n\n"));
  };

  /** O código (R27d-1), numa cerca de crases com o nome da linguagem: ele sai como está, com as tabulações e as linhas em branco. */
  const codigo = (b: Codigo) => {
    const l = legenda(b);
    const cerca = crasesPara(b.codigo, 3);
    bloco([...(l.embaixo ? [] : l.identificacao), `${cerca}${b.linguagem ?? ""}\n${b.codigo ? `${b.codigo}\n` : ""}${cerca}`, ...(l.embaixo ? l.identificacao : []), ...l.rodape].filter(Boolean).join("\n\n"));
  };

  /**
   * O algoritmo (R27d-2), numa lista numerada com os níveis. Os números são os verdadeiros, e uma linha em branco separa todas: sem ela, a
   * lista de dentro que não começa em 1 viraria texto da linha de cima. Quem lê o arquivo refaz os números de fora depois de um trecho
   * recuado: é um limite do Markdown. O que não tem número é um parágrafo, e o que está dentro dele, um tópico.
   */
  const algoritmo = (b: Algoritmo) => {
    const corpo: string[] = [];
    const l = legenda(b, () => {
      /** Onde começa o texto de cada nível aberto: é o recuo do que há dentro dele. */
      const recuos: number[] = [0];
      for (const passo of linhasDoAlgoritmo(b, forma.modelo)) {
        const recuo = recuos[passo.nivel] ?? 0;
        const marca = passo.numero !== undefined ? `${passo.numero}. ` : b.semNumeros || passo.nivel ? "- " : "";
        recuos.length = passo.nivel + 1;
        recuos.push(recuo + marca.length);
        corpo.push(`${" ".repeat(recuo)}${marca}${escrever(pecasDosTrechos(passo.trechos), { recuo: " ".repeat(recuo + marca.length) })}`);
      }
    });
    bloco([...(l.embaixo ? [] : l.identificacao), ...corpo, ...(l.embaixo ? l.identificacao : []), ...l.rodape].filter(Boolean).join("\n\n"));
  };

  /** Um texto de célula do cabeçalho de mais de uma linha, em negrito. */
  const marcarTrechos = (trechos: Trecho[]): Trecho[] => trechos.map((t) => (ehTexto(t) ? { ...t, marcas: [...new Set([...(t.marcas ?? []), "negrito" as const])] } : t));

  const parte = (b: Extract<Bloco, { tipo: "apendice" | "anexo" }>) => {
    const f = forma.depois[b.tipo];
    const { letra, quantas } = letras.get(b) ?? { letra: "A", quantas: 1 };
    const rotulo = `${f.rotulo}${quantas > 1 || f.letraQuandoHaUmSo ? ` ${letra}` : ""}`;
    const texto = temConteudo(b.trechos) ? escrever(pecasDosTrechos(b.trechos), { quebra: " ", comecoDeLinha: false }).trim() : "";
    bloco(linhaDeTitulo(1, texto ? `${rotulo}${f.tituloNaLinhaDeBaixo ? " – " : f.separador}${texto}` : rotulo));
  };

  const glossario = (b: Extract<Bloco, { tipo: "glossario" }>) => {
    const f = forma.depois.glossario;
    bloco(linhaDeTitulo(1, escrever([pecaDeTexto(f.titulo)], { comecoDeLinha: false })));
    for (const t of termosEmOrdem(b)) bloco(escrever([...comDestaque(pecasDosTrechos(t.termo), f.destaqueDoTermo), pecaDeTexto(f.separador), ...pecasDosTrechos(t.definicao)]));
  };

  // As listas de referências (5a, 5d-1b): cada bloco com a sua; as consultadas, com a da última lista.
  const listaDoBloco = new Map<Bloco, ListaPronta>((prontas?.porBloco ?? []).map((l) => [doTexto[l.bloco], l.lista]));
  const ondeAsConsultadas = prontas?.consultadas ? doTexto[prontas.porBloco[prontas.porBloco.length - 1]?.bloco ?? doTexto.findIndex((b) => b.tipo === "referencias")] : undefined;
  const jaSairam = new Set<Bloco>();
  const temObras = (b: Bloco) => (listaDoBloco.get(b)?.referencias.length ?? 0) > 0 || (b === ondeAsConsultadas && (prontas?.consultadas?.referencias.length ?? 0) > 0);

  const referenciaEscrita = (pedacos: PedacoDaLista[]) => {
    const aspas = new TrocaDeAspas();
    return escrever(pedacos.map((p) => deUmPedaco(p, aspas)));
  };

  const referencias = (b: Extract<Bloco, { tipo: "referencias" }>) => {
    if (jaSairam.has(b)) return;
    if (!prontas && citacoes.citaObras) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever a lista");
    if (!temObras(b)) return;
    jaSairam.add(b);
    // No jeito do Pandoc, o bloco `refs` fica vazio: o Pandoc põe nele a lista dele (o que estiver dentro ele mantém, e a dele vem depois,
    // e a lista sairia duas vezes). Só há um `refs` por trabalho: com uma lista só (a do fim do trabalho), é ela; as listas por capítulo e as
    // obras consultadas, que o Pandoc não separa, saem como texto pronto.
    const uma = (l: ListaPronta, tituloDaLista: string, noPandoc: boolean) => {
      bloco(linhaDeTitulo(1, escrever([pecaDeTexto(tituloDaLista)], { comecoDeLinha: false })));
      const itens = comAsMudancas(l.referencias, mudancasDoBloco(b, blocosDasListas(doTexto), prontas!.umaPorBloco), prontas!.ordem).referencias;
      itens.forEach((r) => obrasDoBib.add(r.id));
      if (noPandoc) {
        itens.forEach((r) => naListaDoPandoc.add(r.id));
        bloco("::: {#refs}\n:::");
        return;
      }
      for (const r of itens) bloco(referenciaEscrita(r.pedacos));
    };
    const lista = listaDoBloco.get(b);
    if (lista?.referencias.length) uma(lista, forma.referencias.titulo, comoPandoc && (prontas?.porBloco.length ?? 0) === 1);
    const consultadas = b === ondeAsConsultadas ? prontas?.consultadas : undefined;
    if (consultadas?.referencias.length) uma(consultadas, forma.referencias.tituloDasConsultadas, false);
  };

  const referenciaDaObra = (b: Extract<Bloco, { tipo: "referenciaDaObra" }>) => {
    const tem = existe.has(b.obra);
    if (tem && !prontas?.daObra) throw new Error("falta a referência pronta (citacoes/lista.ts) para escrever o bloco “Referência da obra”");
    const pronta = prontas?.daObra?.[b.obra];
    const { referencia } = referenciaDoBloco(tem ? pronta?.referencias[0] : undefined, b, prontas?.ordem);
    if (!referencia) return;
    if (tem) obrasDoBib.add(b.obra);
    bloco(referenciaEscrita(referencia.pedacos));
  };

  // -------------------------------------------------------------------------
  // A Abertura: o que é texto. As folhas (a capa, a folha de rosto e a de aprovação, a ficha, o sumário e as listas de
  // ilustrações e de tabelas) não saem: os dados do trabalho já estão no alto do arquivo.

  const resumo = (r: Resumo) => {
    const { rotulo, rotuloDasPalavrasChave } = rotulosDoResumo(modelo, r);
    if (rotulo) bloco(linhaDeTitulo(1, escrever([pecaDeTexto(rotulo)], { comecoDeLinha: false })));
    if (r.titulo?.trim()) bloco(escrever(marcar(pecasDoTitulo(trechosDoTitulo(r)), { negrito: true })));
    for (const p of r.paragrafos) paragrafo(p);
    const f = forma.abertura.resumo.palavrasChave;
    const palavras = palavrasChave(r.palavrasChave, f.separador, f.final);
    if (palavras) bloco(escrever([...comDestaque([pecaDeTexto(`${rotuloDasPalavrasChave} `)], f.destaqueDoRotulo), pecaDeTexto(palavras)]));
  };

  const abertura = () => {
    for (const e of elementosDaAbertura(doc, modelo)) {
      switch (e.tipo) {
        case "dedicatoria":
        case "epigrafe":
          epigrafe({ paragrafos: e.bloco.paragrafos, autoria: e.tipo === "epigrafe" ? e.bloco.autoria : "" });
          break;
        case "agradecimentos":
          bloco(linhaDeTitulo(1, escrever([pecaDeTexto(forma.abertura.agradecimentos.titulo)], { comecoDeLinha: false })));
          for (const p of e.bloco.paragrafos) paragrafo(p);
          break;
        case "resumo":
          resumo(e.resumo);
          break;
        case "errata": {
          const f = forma.abertura.errata;
          bloco(linhaDeTitulo(1, escrever([pecaDeTexto(f.titulo)], { comecoDeLinha: false })));
          paragrafo(e.bloco.referencia);
          const linhas = linhasDaErrata(e.bloco);
          if (linhas.length) {
            const cel = (ts: Trecho[] | string) => (typeof ts === "string" ? escrever([pecaDeTexto(ts)], { comecoDeLinha: false }) : escrever(pecasDosTrechos(ts), { quebra: "<br>", comecoDeLinha: false })) || " ";
            bloco([`| ${f.colunas.map(cel).join(" | ")} |`, `|${" --- |".repeat(f.colunas.length)}`, ...linhas.map((l) => `| ${[l.folha, l.linha, l.ondeSeLe, l.leiaSe].map(cel).join(" | ")} |`)].join("\n"));
          }
          break;
        }
        case "listaDeSiglas":
        case "listaDeSimbolos": {
          const f = e.tipo === "listaDeSiglas" ? forma.abertura.siglas : forma.abertura.simbolos;
          bloco(linhaDeTitulo(1, escrever([pecaDeTexto(f.titulo)], { comecoDeLinha: false })));
          for (const p of paresEmOrdem(e.bloco, f.ordemAlfabetica)) bloco(escrever([...comDestaque(pecasDosTrechos(p.termo), f.destaqueDoTermo), pecaDeTexto(" – "), ...pecasDosTrechos(p.significado)]));
          break;
        }
        default:
          break;
      }
      fecharBloco();
    }
  };

  // -------------------------------------------------------------------------
  // O texto

  abertura();
  for (let i = 0; i < doTexto.length; i++) {
    const b = doTexto[i];
    if (!BLOCOS_DO_MARKDOWN.has(b.tipo)) {
      opcoes.avisar?.(avisoDoBlocoQueNaoSai(enunciados.indices[i], b.tipo, FORMATO));
      continue;
    }
    switch (b.tipo) {
      case "titulo":
        titulo(b);
        break;
      case "paragrafo":
        if (!enunciados.papeis.has(b)) paragrafo(b.trechos);
        else if (temConteudo(b.trechos)) paragrafoDoEnunciado(b, enunciados.papeis.get(b)!);
        break;
      case "lista":
        lista(b);
        break;
      case "citacaoLonga":
        citacaoLonga(b);
        break;
      case "epigrafe":
        epigrafe(b);
        break;
      case "figura":
        figura(b);
        break;
      case "tabela":
        tabela(b);
        break;
      case "codigo":
        codigo(b);
        break;
      case "algoritmo":
        algoritmo(b);
        break;
      case "equacao":
        equacao(b);
        break;
      case "apendice":
      case "anexo":
        parte(b);
        break;
      case "glossario":
        glossario(b);
        break;
      case "referencias":
        referencias(b);
        break;
      case "referenciaDaObra":
        referenciaDaObra(b);
        break;
      // A quebra de página, a página em branco, o Espaço e o índice (que depende das páginas) não saem.
      default:
        break;
    }
    // R27c: a demonstração que acaba numa equação, numa figura ou numa tabela tem o sinal na linha de baixo.
    const papel = enunciados.papeis.get(b);
    if (papel?.ultimo && papel.e.fim && !ultimoTextoDoBloco(b)) bloco(papel.e.fim);
    fecharBloco();
  }

  const obras = comoPandoc ? doc.referencias.filter((r) => obrasDoBib.has(r.id)).map((r) => ({ ...r, chave: chaves[r.id] })) : [];
  const semCitar = obras.filter((o) => naListaDoPandoc.has(o.id) && !citadasNoPandoc.has(o.id)).map((o) => o.chave);
  const cabecalho = metadados(doc, comoPandoc && obras.length ? opcoes.arquivoBib : undefined, semCitar, !!prontas?.umaPorBloco && prontas.porBloco.length > 1);
  return { texto: `${cabecalho}${saida.join("\n\n")}\n`, imagens, obras };
}

/** Os dados do trabalho no alto do arquivo (YAML): o que o Obsidian mostra como propriedades e o Pandoc lê. */
function metadados(doc: Documento, bib: string | undefined, semCitar: string[] = [], semListaDoPandoc = false): string {
  const d = dadosParaAsPropriedades(doc);
  const texto = (s: string) => JSON.stringify(s);
  const linhas: string[] = [];
  if (d.titulo.trim()) linhas.push(`title: ${texto(tituloEmMarkdown(trechosDoTitulo(d)))}`);
  if (d.subtitulo?.trim()) linhas.push(`subtitle: ${texto(tituloEmMarkdown(trechosDoTitulo(d, "subtitulo")))}`);
  const autores = d.autores.map((a) => a.trim()).filter(Boolean);
  if (autores.length) linhas.push("author:", ...autores.map((a) => `  - ${texto(a)}`));
  const data = d.dataDeEntrega ?? (d.ano ? { ano: d.ano } : undefined);
  if (data) linhas.push(`date: ${texto(data.mes && data.dia ? `${data.ano}-${String(data.mes).padStart(2, "0")}-${String(data.dia).padStart(2, "0")}` : String(data.ano))}`);
  if (d.idioma) linhas.push(`lang: ${texto(d.idioma)}`);
  for (const [chave, valor] of [
    ["instituicao", d.instituicao],
    ["curso", d.curso],
    ["disciplina", d.disciplina],
    ["orientador", d.orientador],
    ["cidade", d.cidade],
  ] as const) {
    if (valor?.trim()) linhas.push(`${chave}: ${texto(valor.trim())}`);
    // R27o-4: os coorientadores, um por linha, como os autores.
    const coorientadores = chave === "orientador" ? (d.coorientadores ?? []).map((c) => c.trim()).filter(Boolean) : [];
    if (coorientadores.length) linhas.push("coorientador:", ...coorientadores.map((c) => `  - ${texto(c)}`));
  }
  if (bib) linhas.push(`bibliography: ${texto(bib)}`);
  // Com uma lista em cada bloco (R27o-8), as listas já estão escritas: sem isto, o Pandoc poria outra, com todas as obras, no fim.
  if (bib && semListaDoPandoc) linhas.push("suppress-bibliography: true");
  // As obras da lista que nenhuma citação do texto chama: o `nocite` faz o Pandoc listá-las.
  if (bib && semCitar.length) linhas.push("nocite: |", `  ${semCitar.map((c) => `@${c}`).join(", ")}`);
  return linhas.length ? `---\n${linhas.join("\n")}\n---\n\n` : "";
}
