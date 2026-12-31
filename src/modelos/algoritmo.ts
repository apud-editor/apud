// O que o modelo diz do algoritmo (R27d-2): o fim dos blocos e as palavras do idioma do trabalho. As linhas saem daqui prontas para a tela,
// o PDF, o Word, o Markdown e as referências: os números são os mesmos nos cinco.

import type { Algoritmo } from "../documento/modelo";
import { fimDoBloco } from "../algoritmo/palavras";
import { linhasProntas, type LinhaPronta } from "../algoritmo/trechos";
import { idiomaDoModelo } from "./enunciados";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";

/** "Fim dos blocos": a palavra que o programa escreve ("fim"), ou nada, quando só o traço mostra onde o bloco acaba. */
export const fimDosBlocos = (modelo: ModeloResolvido): string | undefined =>
  valorEfetivo(modelo, "ilustracoes.algoritmo", "fim dos blocos")?.texto === "escrito" ? fimDoBloco(idiomaDoModelo(modelo)) : undefined;

/** As linhas de um algoritmo como elas saem, com os números, o "fim" e o comentário em itálico. */
export const linhasDoAlgoritmo = (b: Pick<Algoritmo, "linhas">, modelo: ModeloResolvido): LinhaPronta[] => linhasProntas(b, fimDosBlocos(modelo), idiomaDoModelo(modelo));
