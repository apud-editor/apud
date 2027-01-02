// As citações do trabalho montadas de uma vez, para o editor mostrar cada uma
// já na norma, e os avisos sobre o texto como um todo. Funções puras.
//
// Por que "de uma vez": o texto de uma citação pode depender das outras
// (a ordem da primeira citação, as letras 2020a e 2020b, o desempate de
// sobrenomes iguais, a APA que pede todos os autores na primeira vez). Então
// nunca se monta uma citação sozinha dentro do texto: monta-se o texto todo,
// na ordem, com o mesmo motor que faz o PDF.

import { textoDe } from "../documento/lista";
import { ehCapitulo, tituloDoComeco, tituloDoComecoDe } from "../documento/titulo-do-comeco";
import type { PerfilResolvido } from "../perfis";
import {
  documentoVazio,
  ehCitacao,
  ehNota,
  obrasDaCitacao,
  textosDosBlocos,
  trechosNaOrdemDeLeitura,
  type Bloco,
  type Citacao,
  type Documento,
  type Referencia,
  textoSimples,
  textosSemNota,
} from "../documento/modelo";
import { avisosDasFormulasDoTexto } from "../equacoes/avisos";
import { avisoDeLimite, limiteDoPerfil } from "./limite";
import { blocosDaObra, citacoesDoTexto, criarMotor, pedacosComoTexto, type CitacaoMontada } from "./motor";

/**
 * Todas as citações do documento, na ordem do texto, escritas na norma do
 * perfil. A citação direta com trecho entre aspas acima do limite da norma
 * ganha um aviso (sem trocar nada). A citação de uma nota de rodapé conta no
 * ponto do número da nota (14c) e não tem o aviso do limite: a NBR 10520 e a
 * APA definem o limite para o texto.
 */
export function montarTodas(doc: Documento, perfil: PerfilResolvido): CitacaoMontada[] {
  const doTexto = textoDe(doc);
  const motor = criarMotor(doc, perfil);
  const limite = limiteDoPerfil(perfil);
  const montadas: CitacaoMontada[] = [];
  const semNota = textosSemNota(doTexto);
  // Os títulos de nível 1 (14d-2): o motor sabe onde começa cada capítulo, como no conversor.
  const doComeco = tituloDoComecoDe(doc);
  const capitulos = new Set(doTexto.flatMap((b) => (ehCapitulo(b, doComeco) ? [b.trechos] : [])));
  // A mesma ordem de citacoesDoTexto (o motor depende dela). As notas da pessoa contam no ponto do
  // número delas (14d: uma numeração só com as do Apud), como no conversor (trechosParaTypst).
  for (const trechos of textosDosBlocos(doTexto)) {
    if (capitulos.has(trechos)) motor.novoCapitulo();
    for (const { trecho: t, indice, naNota } of trechosNaOrdemDeLeitura(trechos)) {
      if (ehNota(t)) motor.notaDaPessoa();
      if (!ehCitacao(t)) continue;
      const m = motor.montar(t.citacao, undefined, naNota ? "nota" : semNota.has(trechos) ? "sem nota" : "texto");
      const aviso = limite && !naNota ? avisoDeLimite(trechos, indice, limite) : null;
      montadas.push(aviso ? { ...m, avisos: [...m.avisos, aviso] } : m);
    }
  }
  return montadas;
}

/**
 * Como ficaria uma citação nova (ou editada) no fim do texto: para a janela
 * mostrar "Na norma: (Silva, 2019, p. 15)" enquanto a pessoa preenche. As
 * letras e os desempates podem mudar quando a citação entra no lugar dela.
 */
export function previaDaCitacao(blocos: Bloco[], referencias: Referencia[], perfil: PerfilResolvido, c: Citacao): CitacaoMontada {
  const todas = montarTodas(documentoDaPrevia(blocos, referencias, c), perfil);
  return todas[todas.length - 1];
}

/** O texto com a citação nova (ou editada) no fim: a prévia da janela é a última citação dele. */
export function documentoDaPrevia(blocos: Bloco[], referencias: Referencia[], c: Citacao): Documento {
  return { ...documentoVazio(), referencias, blocos: [...blocos, { tipo: "paragrafo", trechos: [{ citacao: c }] }] };
}

/**
 * A citação que está na posição `indice` (entre as citações) do texto `blocos`:
 * a prévia no lugar dela (14e). Se a posição não existe, a do fim do texto.
 */
export function previaNoLugar(blocos: Bloco[], referencias: Referencia[], perfil: PerfilResolvido, c: Citacao, indice: number): CitacaoMontada {
  const todas = montarTodas({ ...documentoVazio(), referencias, blocos }, perfil);
  return todas[indice] ?? previaDaCitacao(blocos, referencias, perfil, c);
}

/** O texto da citação sem itálico, para copiar e para os testes. */
export const textoDaCitacao = (m: CitacaoMontada): string => pedacosComoTexto(m.pedacos, false);

// ---------------------------------------------------------------------------
// Avisos sobre o texto como um todo (nada disso impede o PDF)

export interface AvisoDoTexto {
  tipo: "sem-lista" | "lista-repetida" | "capitulo-sem-lista" | "notas-no-numerico" | "formula-com-erro";
  mensagem: string;
}

/**
 * - há citações de obras (ou obras que entram sem citação, 5d-1b) e nenhum
 *   bloco "Lista de referências": as obras não aparecem no PDF (a que tem o
 *   bloco "Referência da obra", como num fichamento, aparece nele; R15f);
 * - há mais de um bloco "Lista de referências": a lista sai só no primeiro, a não ser que o modelo peça uma em cada bloco (R27o-8). Com a
 *   lista ao fim de cada capítulo (5d-1b), vários blocos são o esperado, e o
 *   aviso é o do capítulo com citações e sem o bloco no fim: as obras dele saem
 *   na lista de outro capítulo.
 * Fala sem referência não conta: ela não vai para a lista.
 * - (14a) o sistema numérico e notas de rodapé, quando o modelo não as aceita
 *   juntos ("sistema numérico, com notas explicativas: não pode", a ABNT):
 *   o Apud avisa e não impede, porque a pessoa pode precisar da nota.
 * - (R27a-1) a fórmula que o programa não entende, com o lugar: ela sai como o código.
 * `titulo`: o título do trabalho, por extenso (o bloco dele no começo do texto não é um capítulo; R14h).
 */
export function avisosDoTexto(blocos: Bloco[], opcoes: { porCapitulo?: boolean; umaPorBloco?: boolean; semCitacao?: boolean; numericoSemNotas?: boolean; titulo?: string } = {}): AvisoDoTexto[] {
  const listas = blocos.filter((b) => b.tipo === "referencias").length;
  // A que tem o bloco "Referência da obra" já está ali, e só entraria na lista com a marca "também na lista" (como no motor).
  const soNoBloco = new Set(blocosDaObra(blocos).filter((b) => !b.naLista).map((b) => b.obra));
  const citaObras = citacoesDoTexto(blocos).some((c) => obrasDaCitacao(c).some((o) => !soNoBloco.has(o.referencia)));
  const avisos: AvisoDoTexto[] = [];
  if ((citaObras || opcoes.semCitacao) && listas === 0) {
    avisos.push({
      tipo: "sem-lista",
      mensagem: "O texto tem citações, mas falta a lista de referências. Digite / e escolha “Lista de referências” onde ela deve sair.",
    });
  }
  if (opcoes.porCapitulo) {
    if (listas > 0) avisos.push(...capitulosSemLista(blocos, opcoes.titulo ?? ""));
  } else if (listas > 1 && !opcoes.umaPorBloco) {
    avisos.push({
      tipo: "lista-repetida",
      mensagem: `O texto tem ${listas} blocos “Lista de referências”, e a lista sai uma vez só, no primeiro. Apague os outros ou, em Configurações, escolha uma lista em cada bloco.`,
    });
  }
  if (opcoes.numericoSemNotas && textosDosBlocos(blocos).some((trechos) => trechos.some(ehNota))) {
    avisos.push({
      tipo: "notas-no-numerico",
      mensagem: "No sistema numérico, a norma não usa notas de rodapé: o número da nota se confunde com o da citação. Passe o conteúdo das notas para o texto ou troque o sistema de chamada.",
    });
  }
  avisos.push(...avisosDasFormulasDoTexto(blocos).map((mensagem) => ({ tipo: "formula-com-erro" as const, mensagem })));
  return avisos;
}

/** Com a lista ao fim de cada capítulo (5d-1b): os capítulos (do título de nível 1 ao próximo) com citações e sem o bloco da lista. */
function capitulosSemLista(blocos: Bloco[], tituloDoTrabalho: string): AvisoDoTexto[] {
  const doComeco = tituloDoComeco(blocos, tituloDoTrabalho);
  const avisos: AvisoDoTexto[] = [];
  let titulo: string | undefined;
  let inicio = 0;
  const fechar = (fim: number) => {
    const trecho = blocos.slice(inicio, fim);
    const cita = citacoesDoTexto(trecho).some((c) => obrasDaCitacao(c).length > 0);
    if (titulo !== undefined && cita && !trecho.some((b) => b.tipo === "referencias")) {
      avisos.push({
        tipo: "capitulo-sem-lista",
        mensagem: `O capítulo “${titulo}” tem citações, mas não tem a lista de referências no fim: as obras dele saem na lista de outro capítulo. Digite / no fim do capítulo e escolha “Lista de referências”.`,
      });
    }
  };
  blocos.forEach((b, i) => {
    if (!ehCapitulo(b, doComeco)) return;
    fechar(i);
    titulo = textoSimples(b.trechos).trim() || "sem título";
    inicio = i;
  });
  fechar(blocos.length);
  return avisos;
}
