// Os dados das pastas dos trabalhos (R6f; pendência 20 do grupo "Etapa 6"): por enquanto, a cor de cada uma, entre seis
// (documentos/consulta/sistema-de-design.md, seção 2). Moram num arquivo do Apud, "Arquivos do Apud\Pastas.json"
// (src-tauri/arquivos, `da_tela_trabalhos`), e não dentro da pasta da pessoa. A pasta é lembrada pelo nome: renomear ou
// apagar a pasta no Apud leva a cor junto (ou a tira); uma pasta renomeada fora do Apud volta à cor de sempre, a mel.
//
// O arquivo:
//   { "formato": "apud-pastas", "versao": 2, "pastas": { "Disciplinas": { "cor": "verde" } } }
// Uma pasta sem cor escolhida (ou com uma cor que o Apud não conhece) é mel. Um arquivo de uma versão mais nova é lido
// no que se entende, e o Apud não grava por cima dele (para não perder o que a versão nova guardou).
//
// Versão 2 (etapa 10, o kit "tinta e mel", 20/12/2026): as cores passaram a ser mel (a padrão), azul, verde, rosa, violeta e
// terra. Um arquivo da versão 1 é convertido ao ler: sem cor vira mel (a padrão mudou de azul para mel); "ambar" vira mel;
// "petroleo" vira azul; as outras ficam. O exemplo da versão 1 está em src/arquivos/exemplos/.

/** A versão do arquivo dos dados das pastas. Suba quando o formato mudar, com a conversão dos de antes. */
export const VERSAO_DOS_DADOS_DAS_PASTAS = 2;
export const FORMATO_DOS_DADOS_DAS_PASTAS = "apud-pastas";

export const CORES_DAS_PASTAS = ["mel", "azul", "verde", "rosa", "violeta", "terra"] as const;
export type CorDaPasta = (typeof CORES_DAS_PASTAS)[number];
export const COR_PADRAO: CorDaPasta = "mel";

/** O nome de cada cor, como a pessoa lê no ⋯ da pasta. */
export const NOME_DA_COR: Record<CorDaPasta, string> = {
  mel: "Mel",
  azul: "Azul",
  verde: "Verde",
  rosa: "Rosa",
  violeta: "Violeta",
  terra: "Terra",
};

/** As cores da versão 1 e a cor nova de cada uma (as que não estão aqui eram desconhecidas e viram a padrão). */
const DA_VERSAO_1: Record<string, CorDaPasta> = {
  azul: "azul",
  verde: "verde",
  ambar: "mel",
  rosa: "rosa",
  violeta: "violeta",
  petroleo: "azul",
};

export interface DadosDasPastas {
  /** A cor de cada pasta, pelo nome dela. Só as que não são a padrão precisam estar aqui. */
  cores: Record<string, CorDaPasta>;
  /** O arquivo veio de uma versão mais nova do Apud: não se grava por cima dele. */
  soLeitura?: boolean;
}

export const DADOS_VAZIOS: DadosDasPastas = { cores: {} };

const ehCor = (v: unknown): v is CorDaPasta => typeof v === "string" && (CORES_DAS_PASTAS as readonly string[]).includes(v);

/** Lê o arquivo (o da versão 1, convertido). Nulo (ainda não existe), estragado ou de outro formato: nenhuma cor escolhida (todas mel). */
export function lerDadosDasPastas(texto: string | null): DadosDasPastas {
  if (!texto) return { cores: {} };
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { cores: {} };
  }
  if (!bruto || typeof bruto !== "object") return { cores: {} };
  const o = bruto as { formato?: unknown; versao?: unknown; pastas?: unknown };
  if (o.formato !== FORMATO_DOS_DADOS_DAS_PASTAS) return { cores: {} };
  const versao = typeof o.versao === "number" && Number.isFinite(o.versao) ? o.versao : 0;
  const cores: Record<string, CorDaPasta> = {};
  if (o.pastas && typeof o.pastas === "object") {
    for (const [pasta, dados] of Object.entries(o.pastas as Record<string, unknown>)) {
      const bruta = dados && typeof dados === "object" ? (dados as { cor?: unknown }).cor : undefined;
      const cor = versao < 2 ? (typeof bruta === "string" ? DA_VERSAO_1[bruta] : undefined) : bruta;
      if (pasta && ehCor(cor) && cor !== COR_PADRAO) cores[pasta] = cor;
    }
  }
  return versao > VERSAO_DOS_DADOS_DAS_PASTAS ? { cores, soLeitura: true } : { cores };
}

/** O texto do arquivo. */
export function escreverDadosDasPastas(d: DadosDasPastas): string {
  const pastas: Record<string, { cor: CorDaPasta }> = {};
  for (const pasta of Object.keys(d.cores).sort((a, b) => a.localeCompare(b, "pt-BR"))) pastas[pasta] = { cor: d.cores[pasta] };
  return JSON.stringify({ formato: FORMATO_DOS_DADOS_DAS_PASTAS, versao: VERSAO_DOS_DADOS_DAS_PASTAS, pastas }, null, 2) + "\n";
}

/** A cor de uma pasta (no Windows, o nome não diferencia maiúsculas). Sem cor escolhida, a mel. */
export function corDaPasta(d: DadosDasPastas, pasta: string): CorDaPasta {
  if (d.cores[pasta]) return d.cores[pasta];
  const igual = Object.keys(d.cores).find((p) => p.toLowerCase() === pasta.toLowerCase());
  return igual ? d.cores[igual] : COR_PADRAO;
}

/** Sem a pasta (e as grafias dela com outras maiúsculas). */
function sem(cores: Record<string, CorDaPasta>, pasta: string): Record<string, CorDaPasta> {
  return Object.fromEntries(Object.entries(cores).filter(([p]) => p.toLowerCase() !== pasta.toLowerCase()));
}

/** A pasta com uma cor nova. A mel é a padrão e não precisa ficar guardada. */
export function comCor(d: DadosDasPastas, pasta: string, cor: CorDaPasta): DadosDasPastas {
  const cores = sem(d.cores, pasta);
  if (cor !== COR_PADRAO) cores[pasta] = cor;
  return { ...d, cores };
}

/** A pasta mudou de nome no Apud: a cor vai junto. */
export function pastaRenomeada(d: DadosDasPastas, de: string, para: string): DadosDasPastas {
  const cor = corDaPasta(d, de);
  return comCor({ ...d, cores: sem(d.cores, de) }, para, cor);
}

/** A pasta foi apagada no Apud: a cor sai. */
export function pastaApagada(d: DadosDasPastas, pasta: string): DadosDasPastas {
  return { ...d, cores: sem(d.cores, pasta) };
}
