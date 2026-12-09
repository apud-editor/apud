// Abrir um endereço da internet no navegador (17b). No programa, o plugin
// "opener" do Tauri abre o navegador do sistema (a permissão da janela só deixa
// endereços http, https, mailto e tel; src-tauri/capabilities/default.json);
// na prévia do navegador, o link abre numa aba nova, pelo próprio <a>.

/** O Apud está rodando como programa (com o lado do Rust)? */
const noPrograma = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Só endereços da internet: é o que a janela "Sobre" mostra, e nada de arquivo ou programa. */
export const ehEnderecoDaInternet = (endereco: string) => /^https?:\/\//i.test(endereco);

/**
 * Abre o endereço no navegador do sistema, quando o Apud é o programa. Devolve
 * `false` na prévia do navegador (quem chama deixa o clique seguir para a aba
 * nova) ou quando o endereço não é da internet.
 */
export async function abrirNoNavegadorDoSistema(endereco: string): Promise<boolean> {
  if (!noPrograma() || !ehEnderecoDaInternet(endereco)) return false;
  const { openUrl } = await import("@tauri-apps/plugin-opener");
  await openUrl(endereco);
  return true;
}
