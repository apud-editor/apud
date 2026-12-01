// O que sobrou dos perfis de norma da versão 1: os tipos que o motor de
// citações lê (PerfilResolvido, Regra) e os tipos de valor. Os modelos
// (src/modelos) montam essa forma pela ponte (modelos/ponte.ts). Desde a etapa
// 5a-3, as regras de citação são uma lista só (modelos/citacoes.ts), e o que
// cada valor muda num estilo CSL é do estilo (citacoes/estilos.ts).

export { formatarMensagem, nomeCompleto } from "./tipos";
export type { Mensagem, PerfilResolvido, Regra, Situacao, Valor } from "./tipos";
