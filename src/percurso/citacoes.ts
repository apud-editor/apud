// O percurso do texto (6a-2): as citações do trabalho montadas de uma vez, na
// ordem do texto, e o número de cada nota da pessoa, para um conversor achar
// cada uma pelo lugar (a própria citação, a própria nota) e escrever o texto
// na ordem dele.
//
// A ordem é a de `montarTodas` (citacoes/todas.ts), a mesma do editor e do
// PDF: o motor recomeça a cada título de nível 1 (14d-2), as notas da pessoa
// contam no ponto do número delas (14d: uma numeração só com as do Apud), e o
// lugar de cada citação é o texto, a nota ou um texto onde a nota não cabe
// (os títulos e as legendas, `textosSemNota`). Num estilo importado (4a-3b),
// as citações chegam prontas do processador (`comAsCitacoesProntas`).

import { textoDe } from "../documento/lista";
import { ehCapitulo, tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { ehCitacao, ehNota, textosDosBlocos, textosSemNota, trechosNaOrdemDeLeitura, type Citacao, type Documento, type NotaDeRodape } from "../documento/modelo";
import { comAsCitacoesProntas, criarMotor, type CitacaoMontada } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";

export interface CitacoesDoTrabalho {
  /** A citação montada de uma citação do texto (a mesma peça do documento). */
  montada(c: Citacao): CitacaoMontada;
  /** O número de uma nota da pessoa, na numeração do motor (as notas da pessoa e as do Apud juntas). */
  numeroDaNota(n: NotaDeRodape): number;
  /** Se alguma nota do Apud precisa da referência completa de uma obra (14d: as listas prontas fazem falta). */
  notasPedemReferencias: boolean;
  /** Se alguma obra é citada (a lista de referências pronta faz falta para escrevê-la). */
  citaObras: boolean;
}

/** As citações do trabalho, na ordem do texto, com o modelo do trabalho (no idioma dele) e, num estilo importado, as citações prontas. */
export function citacoesDoTrabalho(doc: Documento, modelo: ModeloResolvido, prontas?: CitacaoMontada[]): CitacoesDoTrabalho {
  const doTexto = textoDe(doc);
  const motor = comAsCitacoesProntas(criarMotor(doc, perfilDeCitacoes(modelo)), doc, prontas);
  const montadas = new Map<Citacao, CitacaoMontada>();
  const notas = new Map<NotaDeRodape, number>();
  const semNota = textosSemNota(doTexto);
  const doComeco = tituloDoComecoDe(doc);
  const capitulos = new Set(doTexto.flatMap((b) => (ehCapitulo(b, doComeco) ? [b.trechos] : [])));
  const notasPedemReferencias = motor.obrasDasNotas.length > 0;
  for (const trechos of textosDosBlocos(doTexto)) {
    if (capitulos.has(trechos)) motor.novoCapitulo();
    for (const { trecho: t, naNota } of trechosNaOrdemDeLeitura(trechos)) {
      if (ehNota(t)) notas.set(t.nota, motor.notaDaPessoa());
      if (ehCitacao(t)) montadas.set(t.citacao, motor.montar(t.citacao, undefined, naNota ? "nota" : semNota.has(trechos) ? "sem nota" : "texto"));
    }
  }
  return {
    montada: (c) => {
      const m = montadas.get(c);
      if (!m) throw new Error("uma citação do texto ficou fora do percurso (textosDosBlocos)");
      return m;
    },
    numeroDaNota: (n) => {
      const numero = notas.get(n);
      if (numero === undefined) throw new Error("uma nota do texto ficou fora do percurso (textosDosBlocos)");
      return numero;
    },
    notasPedemReferencias,
    citaObras: motor.citadas.length > 0,
  };
}
