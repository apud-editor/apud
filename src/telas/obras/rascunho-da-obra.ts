// O rascunho da janela "Nova obra" e "Editar obra" da Biblioteca (R7u-3): fechar com o Esc ou o ✕, com algo escrito e
// ainda não salvo, não perde o que foi escrito. O rascunho vale enquanto o Apud está aberto: mora na memória e não vai
// para arquivo nenhum. "Nova obra" tem um rascunho; cada obra editada tem o seu, pelo código dela.

import type { Formulario } from "../../referencias/formulario";

const rascunhos = new Map<string, Formulario>();

/** A chave do rascunho: "nova", ou "editar:<código>" para a obra que se edita. */
export const chaveDoRascunho = (codigo?: string): string => (codigo ? `editar:${codigo}` : "nova");

export const rascunhoDaObra = (chave: string): Formulario | undefined => rascunhos.get(chave);
export const guardarORascunho = (chave: string, formulario: Formulario): void => void rascunhos.set(chave, formulario);
export const descartarORascunho = (chave: string): void => void rascunhos.delete(chave);
/** Para os testes: o programa começa sem rascunho nenhum. */
export const esquecerOsRascunhosDasObras = (): void => rascunhos.clear();
