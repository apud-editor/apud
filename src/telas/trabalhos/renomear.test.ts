// @vitest-environment jsdom
// R14d: renomear um trabalho com o nome de outro. É arquivo da pessoa: o disco de mentira daqui não diferencia maiúsculas (como
// o Windows), nunca deixa um arquivo tomar o lugar de outro e falha no passo que o teste mandar.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { trabalhoDaPagina } from "../../anotacoes/contas";
import { criarLojaDasAnotacoes, type LojaDasAnotacoes } from "../../anotacoes/guardada";
import { partesDoArquivo, type GuardaDasAnotacoes } from "../../arquivos/armazenamento";
import { escreverArquivo, lerArquivo, type Trabalho } from "../../arquivos/formato";
import { ListaDosTrabalhos } from "../../arquivos/lista-dos-trabalhos";
import { SalvamentoAutomatico } from "../../arquivos/salvamento";
import { documentoVazio } from "../../documento/modelo";
import { lembrarExportado, lerLembrancaDeExportar } from "../../exportar/lembrancas";
import { modeloEmbutido } from "../../modelos/embutidos";
import { haAvisoNaTela, limparOsAvisos, avisar } from "../../pecas/Aviso";
import { chaveDoRascunho, esquecerOsRascunhosDasObras, guardarORascunho, lugarDoTrabalho, rascunhoDaObra } from "../obras/rascunho-da-obra";
import { ApagarDepois } from "./apagar-depois";
import { lembrarAberto, lerAbertos, nomeDaLinha } from "./lembrancas";
import { arquivoDoNome } from "./nomes-dos-trabalhos";
import { avisarQueSubstituiu, conferirONome, mudancaDe, ouvirOsNomes, renomearOTrabalho, substituirOTrabalho, type MudancaDeNome, type PecasDeRenomear } from "./renomear";
import { comecouAAbrir, registrarTrabalhoAberto, type QuemRenomeia } from "./trabalho-aberto";

const criado = (nome: string) => `2026-12-01T10:00:00.${String(nome.length).padStart(3, "0")}Z`;
const trabalho = (nome: string, conteudo: string, mais: Partial<Trabalho["documento"]> = {}): Trabalho => ({
  nome,
  modelo: modeloEmbutido("ABNT")!,
  ajustes: {},
  criadoEm: criado(conteudo),
  modificadoEm: "2026-12-02T10:00:00.000Z",
  documento: { ...documentoVazio(), ...mais },
});

/** O disco: "Pasta/Nome.apud" → texto. Cada operação passa por `falhar`. */
class Disco {
  arquivos = new Map<string, { texto: string; modificado: number }>();
  previas = new Map<string, string>();
  lixeira: { arquivo: string; texto: string }[] = [];
  copias: string[] = [];
  relogio = 1000;
  feito: string[] = [];
  falhar: (op: string, arquivo: string) => boolean = () => false;

  private achar(a: string) {
    return [...this.arquivos.keys()].find((k) => k.toLowerCase() === a.toLowerCase());
  }
  private passo(op: string, arquivo: string) {
    this.feito.push(`${op} ${arquivo}`);
    if (this.falhar(op, arquivo)) throw new Error(`falhou ao ${op}`);
  }
  por(arquivo: string, texto: string) {
    this.arquivos.set(arquivo, { texto, modificado: this.relogio++ });
  }
  private pega(arquivo: string) {
    const k = this.achar(arquivo);
    if (!k) throw new Error(`o arquivo ${arquivo} não está mais na pasta`);
    return { k, v: this.arquivos.get(k)! };
  }
  ler = async (a: string) => (this.passo("ler", a), this.pega(a).v.texto);
  salvar = async (a: string, t: string) => {
    this.passo("salvar", a);
    this.arquivos.set(this.pega(a).k, { texto: t, modificado: this.relogio++ });
  };
  guardarCopia = async (a: string, v: number) => {
    this.passo("copiar", a);
    this.copias.push(`${v} ${this.pega(a).v.texto}`);
    return a;
  };
  renomear = async (a: string, nome: string) => {
    this.passo("renomear", a);
    const { k, v } = this.pega(a);
    const { pasta, nome: atual } = partesDoArquivo(k);
    const em = (n: string) => (pasta ? `${pasta}/${n}` : n);
    let novo = arquivoDoNome(nome);
    const b = novo.slice(0, -5);
    for (let i = 2; novo.toLowerCase() !== atual.toLowerCase() && this.achar(em(novo)); i++) novo = `${b} (${i}).apud`;
    this.arquivos.delete(k);
    if (this.achar(em(novo))) throw new Error("GRAVOU POR CIMA");
    this.arquivos.set(em(novo), v);
    return em(novo);
  };
  apagar = async (a: string) => {
    this.passo("lixeira", a);
    const { k, v } = this.pega(a);
    this.arquivos.delete(k);
    this.lixeira.push({ arquivo: k, texto: v.texto });
  };
  listar = async () => [...this.arquivos].map(([arquivo, v]) => ({ arquivo, modificado: v.modificado, tamanho: v.texto.length }));
  moverPrevia = async (de: string, para: string) => {
    this.passo("prévia", de);
    const p = this.previas.get(de);
    if (p === undefined) return;
    this.previas.delete(de);
    this.previas.set(para, p);
  };
  apagarPrevia = async (a: string) => void this.previas.delete(a);
}

/** O conteúdo que se reconhece: o título da capa. */
const com = (titulo: string) => ({ dados: { ...documentoVazio().dados, titulo } });

let disco: Disco;
let apagar: ApagarDepois;
let p: PecasDeRenomear;
let anotacoes: LojaDasAnotacoes;

/** A pasta das anotações: arquivo → texto. A gravação de verdade tem os testes dela (src-tauri/arquivos/src/anotacoes.rs). */
const guardaNaMemoria = (arquivos = new Map<string, string>()): GuardaDasAnotacoes => ({
  ler: async () => [...arquivos].map(([arquivo, conteudo]) => ({ arquivo, conteudo })),
  gravar: async ({ gravar, tirar }) => {
    for (const g of gravar) arquivos.set(g.arquivo, g.conteudo);
    for (const a of tirar) arquivos.delete(a);
  },
  mandarParaALixeira: async (a) => void arquivos.delete(a),
});

/** Um trabalho de verdade, com um conteúdo que se reconhece (o título da capa). */
const criar = (arquivo: string, nome: string, conteudo: string, mais: Partial<Trabalho["documento"]> = {}) =>
  disco.por(arquivo, escreverArquivo(trabalho(nome, conteudo, { ...com(conteudo), ...mais })));

/** O que há na pasta: arquivo → "nome na tela: conteúdo". */
const pasta = () =>
  Object.fromEntries(
    [...disco.arquivos].map(([a, v]) => {
      const r = lerArquivo(v.texto);
      return [a, r.ok ? `${r.trabalho.nome}: ${r.trabalho.documento.dados.titulo}` : `não abre: ${v.texto}`];
    }),
  );
const este = (arquivo: string, nome: string, conteudo: string) => ({ arquivo, nome, criadoEm: criado(conteudo) });
const oOutro = async (nome: string, de = "B.apud") => (await conferirONome({ arquivo: de, nome: "B" }, nome, p)).outros[0];

beforeEach(() => {
  localStorage.clear();
  limparOsAvisos();
  esquecerOsRascunhosDasObras();
  disco = new Disco();
  apagar = new ApagarDepois(disco.apagar, disco.apagarPrevia);
  const lista = new ListaDosTrabalhos(disco);
  anotacoes = criarLojaDasAnotacoes(guardaNaMemoria());
  p = { armazenamento: disco, guarda: disco, apagar, linhas: () => lista.linhas(), anotacoes };
});

describe("quando pergunta", () => {
  it("com o nome de outro da mesma pasta, sem ligar para maiúsculas e espaços a mais; não com o de outra pasta", async () => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
    criar("Pasta/Tese.apud", "Tese", "na pasta");
    expect(await conferirONome({ arquivo: "B.apud", nome: "B" }, "  tcc ", p)).toMatchObject({ outros: [{ arquivo: "TCC.apud" }], livre: "tcc (2)" });
    expect((await conferirONome({ arquivo: "B.apud", nome: "B" }, "Tese", p)).outros).toEqual([]);
    expect((await conferirONome({ arquivo: "TCC.apud", nome: "TCC" }, "Tcc", p)).outros).toEqual([]);
  });

  it("um que o programa não abre conta pelo nome do arquivo", async () => {
    disco.por("TCC.apud", "isto não é um trabalho");
    criar("B.apud", "B", "texto do B");
    expect((await oOutro("TCC")).arquivo).toBe("TCC.apud");
  });

  it("“TCC (2)” renomeado para “TCC” dá “TCC (2)”", async () => {
    criar("TCC.apud", "TCC", "texto A");
    criar("TCC (2).apud", "TCC (2)", "texto do B");
    expect((await conferirONome({ arquivo: "TCC (2).apud", nome: "TCC (2)" }, "TCC", p)).livre).toBe("TCC (2)");
  });
});

describe("manter os dois", () => {
  it("o número entra no nome da tela e no do arquivo; Desfazer devolve", async () => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
    const antes = pasta();
    const { livre } = await conferirONome(este("B.apud", "B", "texto do B"), "TCC", p);
    const r = await renomearOTrabalho(este("B.apud", "B", "texto do B"), livre, p);
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto A", "TCC (2).apud": "TCC (2): texto do B" });
    await r.desfazer();
    expect(pasta()).toEqual(antes);
  });

  for (const op of ["ler", "renomear", "salvar"])
    it(`se falha ao ${op}, fica como estava`, async () => {
      criar("B.apud", "B", "texto do B");
      const antes = pasta();
      let ja = false;
      disco.falhar = (o) => o === op && !ja && (ja = true);
      await expect(renomearOTrabalho(este("B.apud", "B", "texto do B"), "Novo", p)).rejects.toThrow(`falhou ao ${op}`);
      expect(pasta()).toEqual(antes);
    });
});

describe("substituir", () => {
  const T = este("B.apud", "B", "texto do B");
  beforeEach(() => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
    disco.previas.set("TCC.apud", "prévia A").set("B.apud", "prévia B");
  });

  it("este fica “TCC.apud” na hora; o outro, inteiro, espera o aviso e vai para a Lixeira com a prévia", async () => {
    const original = disco.arquivos.get("TCC.apud")!.texto;
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B", "TCC (2).apud": "TCC: texto A" });
    expect([...apagar.escondidos()]).toEqual(["TCC (2).apud"]);
    expect(disco.lixeira).toEqual([]);
    expect(await apagar.mandar(s.leva)).toEqual([]);
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B" });
    expect(disco.lixeira).toEqual([{ arquivo: "TCC (2).apud", texto: original }]);
    expect(Object.fromEntries(disco.previas)).toEqual({ "TCC.apud": "prévia B" });
    await expect(s.desfazer()).rejects.toThrow("já foi para a Lixeira");
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B" });
  });

  it("Desfazer devolve os dois: nome, arquivo, prévia, data de edição e o que se lembrava", async () => {
    lembrarAberto("TCC.apud", 11);
    lembrarAberto("B.apud", 22);
    lembrarExportado("B.apud", "pdf", "C:\\x\\b.pdf", 5);
    const lugar = lugarDoTrabalho(T.criadoEm, "B.apud");
    guardarORascunho(chaveDoRascunho(lugar), { formulario: {} as never });
    const antes = { pasta: pasta(), abertos: lerAbertos(), previas: Object.fromEntries(disco.previas), textos: Object.fromEntries([...disco.arquivos].map(([a, v]) => [a, v.texto])) };
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    expect(lerAbertos()).toEqual({ "TCC (2).apud": 11, "TCC.apud": 22 });
    expect(lerLembrancaDeExportar("TCC.apud").pasta).toBe("C:\\x");
    expect(rascunhoDaObra(chaveDoRascunho(lugarDoTrabalho(T.criadoEm, "TCC.apud")))).toBeDefined();
    await s.desfazer();
    expect(pasta()).toEqual(antes.pasta);
    expect(lerAbertos()).toEqual(antes.abertos);
    expect(Object.fromEntries(disco.previas)).toEqual(antes.previas);
    expect(Object.fromEntries([...disco.arquivos].map(([a, v]) => [a, v.texto]))).toEqual(antes.textos);
    expect(rascunhoDaObra(chaveDoRascunho(lugar))).toBeDefined();
    expect(apagar.escondidos().size).toBe(0);
    expect(await apagar.mandarTudo()).toEqual([]);
    expect(disco.lixeira).toEqual([]);
  });

  it("fechar o programa antes de o aviso sair manda o outro na hora, também com a troca ainda no meio", async () => {
    const outro = await oOutro("TCC");
    const troca = substituirOTrabalho(T, "TCC", outro, p);
    await apagar.mandarTudo();
    await troca;
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B" });
    expect(disco.lixeira.map((l) => l.arquivo)).toEqual(["TCC (2).apud"]);
  });

  it("duas vezes seguidas: cada substituído vai para a Lixeira inteiro, e o segundo Desfazer devolve o segundo", async () => {
    criar("C.apud", "C", "texto do C...");
    const s1 = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    avisarQueSubstituiu(s1, "TCC", apagar);
    const c = await conferirONome({ arquivo: "C.apud", nome: "C" }, "TCC", p);
    expect(c.outros.map((l) => l.arquivo)).toEqual(["TCC.apud"]);
    const s2 = await substituirOTrabalho(este("C.apud", "C", "texto do C..."), "TCC", c.outros[0], p);
    avisarQueSubstituiu(s2, "TCC", apagar); // toma o lugar do primeiro aviso
    await vi.waitFor(() => expect(disco.lixeira).toHaveLength(1));
    expect(disco.lixeira[0].texto).toContain("texto A");
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do C...", "TCC (3).apud": "TCC: texto do B" });
    await s2.desfazer();
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B", "C.apud": "C: texto do C..." });
  });

  it("“Teste A (2)” no lugar de “Teste A”, desfeito, e de novo (o roteiro do Windows)", async () => {
    disco.arquivos.clear();
    criar("Teste A.apud", "Teste A", "texto A");
    criar("Teste A (2).apud", "Teste A (2)", "texto do B");
    const antes = pasta();
    const t = este("Teste A (2).apud", "Teste A (2)", "texto do B");
    const outro = async () => (await conferirONome(t, "Teste A", p)).outros[0];
    const s = await substituirOTrabalho(t, "Teste A", await outro(), p);
    expect(pasta()).toEqual({ "Teste A.apud": "Teste A: texto do B", "Teste A (3).apud": "Teste A: texto A" });
    await s.desfazer();
    expect(pasta()).toEqual(antes);
    const s2 = await substituirOTrabalho(t, "Teste A", await outro(), p);
    await apagar.mandar(s2.leva);
    expect(pasta()).toEqual({ "Teste A.apud": "Teste A: texto do B" });
  });

  it("um que o programa não abre, um travado e um de versão antiga vão como estavam, sem um byte mudado", async () => {
    const travado = escreverArquivo(trabalho("TCC", "texto A", { ...com("texto A"), obrasTravadasEm: "2026-12-01T00:00:00.000Z" }));
    const antigo = travado.replace(/"versao":\s*\d+/, '"versao":50');
    expect(antigo).not.toBe(travado);
    for (const t of ["estragado {", travado, antigo]) {
      disco.arquivos.clear();
      disco.lixeira = [];
      disco.por("TCC.apud", t);
      criar("B.apud", "B", "texto do B");
      const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
      await s.desfazer();
      expect(disco.arquivos.get("TCC.apud")!.texto).toBe(t);
      const s2 = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
      await apagar.mandar(s2.leva);
      expect(disco.lixeira).toEqual([{ arquivo: "TCC (2).apud", texto: t }]);
      expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B" });
    }
  });

  it("este de versão antiga ganha a cópia de segurança antes de qualquer mudança", async () => {
    const antigo = disco.arquivos.get("B.apud")!.texto.replace(/"versao":\s*\d+/, '"versao":50');
    disco.por("B.apud", antigo);
    const outro = await oOutro("TCC");
    disco.feito = [];
    await substituirOTrabalho(T, "TCC", outro, p);
    expect(disco.copias).toEqual([`50 ${antigo}`]);
    expect(disco.feito.findIndex((f) => f.startsWith("copiar"))).toBeLessThan(disco.feito.findIndex((f) => f.startsWith("renomear")));
  });

  // Uma falha em cada passo, uma vez ou para sempre: nada se perde, e os nomes voltam quando dá.
  const contarPassos = ["ler B.apud", "renomear TCC.apud", "renomear B.apud", "salvar TCC.apud"];
  for (const passo of contarPassos)
    it(`se falha em “${passo}”, os dois ficam como estavam, inteiros`, async () => {
      const antes = Object.fromEntries([...disco.arquivos].map(([a, v]) => [a, v.texto]));
      const outro = await oOutro("TCC");
      let ja = false;
      disco.falhar = (op, a) => `${op} ${a}` === passo && !ja && (ja = true);
      await expect(substituirOTrabalho(T, "TCC", outro, p)).rejects.toThrow("falhou");
      expect(ja).toBe(true);
      expect(Object.fromEntries([...disco.arquivos].map(([a, v]) => [a, v.texto]))).toEqual(antes);
      expect(Object.fromEntries(disco.previas)).toEqual({ "TCC.apud": "prévia A", "B.apud": "prévia B" });
      expect(apagar.escondidos().size).toBe(0);
      expect(disco.lixeira).toEqual([]);
    });

  it("falhando a partir de qualquer passo, e sem voltar a dar certo, os dois textos continuam na pasta", async () => {
    for (let n = 0; n < 9; n++) {
      disco.falhar = () => false;
      disco.arquivos.clear();
      criar("TCC.apud", "TCC", "texto A");
      criar("B.apud", "B", "texto do B");
      const outro = await oOutro("TCC");
      let k = 0;
      disco.falhar = () => k++ >= n;
      await substituirOTrabalho(T, "TCC", outro, p).then(
        (s) => apagar.mandar(s.leva),
        () => {},
      );
      const textos = [...disco.arquivos.values(), ...disco.lixeira].map((v) => v.texto).join("\n");
      expect(textos, `passo ${n}`).toContain("texto A");
      expect(textos, `passo ${n}`).toContain("texto do B");
      expect(disco.arquivos.size + disco.lixeira.length, `passo ${n}`).toBe(2);
      disco.lixeira = [];
    }
  });

  it("a Lixeira não o aceita: ele volta para a lista, inteiro, com o nome livre", async () => {
    disco.falhar = (op) => op === "lixeira";
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    expect(await apagar.mandar(s.leva)).toHaveLength(1);
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B", "TCC (2).apud": "TCC (2): texto A" });
    expect(s.nomeDoQueFicou()).toBe("TCC (2)");
    expect(apagar.escondidos().size).toBe(0);
  });

  for (const passo of ["ler TCC.apud", "renomear TCC.apud", "salvar B.apud", "renomear TCC (2).apud"])
    it(`o Desfazer que falha em “${passo}” deixa os dois na lista, com nomes diferentes`, async () => {
      const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
      let ja = false;
      disco.falhar = (op, a) => `${op} ${a}` === passo && !ja && (ja = true);
      await expect(s.desfazer()).rejects.toThrow("falhou");
      expect(ja).toBe(true);
      disco.falhar = () => false;
      const linhas = await p.linhas();
      expect(new Set(linhas.map(nomeDaLinha)).size).toBe(2);
      expect(Object.values(pasta()).map((v) => v.split(": ")[1]).sort()).toEqual(["texto A", "texto do B"]);
      expect(apagar.escondidos().size).toBe(0);
      await apagar.mandarTudo();
      expect(disco.lixeira).toEqual([]);
    });

  it("se o outro sumiu da pasta entre a pergunta e a resposta, nada muda", async () => {
    const outro = await oOutro("TCC");
    disco.arquivos.delete("TCC.apud");
    await expect(substituirOTrabalho(T, "TCC", outro, p)).rejects.toThrow("tente de novo");
    expect(pasta()).toEqual({ "B.apud": "B: texto do B" });
  });

  it("numa pasta, tudo acontece dentro dela", async () => {
    criar("P/TCC.apud", "TCC", "o da pasta");
    criar("P/D.apud", "D", "texto do D, na pasta");
    const t = este("P/D.apud", "D", "texto do D, na pasta");
    const c = await conferirONome(t, "TCC", p);
    const s = await substituirOTrabalho(t, "TCC", c.outros[0], p);
    expect(s.arquivo).toBe("P/TCC.apud");
    await s.desfazer();
    expect(pasta()).toMatchObject({ "P/TCC.apud": "TCC: o da pasta", "P/D.apud": "D: texto do D, na pasta", "TCC.apud": "TCC: texto A" });
  });

  it("quem guarda o arquivo de um trabalho segue o trabalho, e não o arquivo", async () => {
    let ultimas: readonly MudancaDeNome[] = [];
    const parar = ouvirOsNomes((m) => (ultimas = m));
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    expect(mudancaDe("B.apud", ultimas)).toMatchObject({ para: "TCC.apud", nome: "TCC" });
    expect(mudancaDe("TCC.apud", ultimas)?.para).toBe("TCC (2).apud");
    await s.desfazer();
    expect(mudancaDe("TCC.apud", ultimas)).toMatchObject({ para: "B.apud", nome: "B" });
    parar();
  });

  it("uma lembrança de um trabalho que já saiu não passa para o que toma o nome", async () => {
    lembrarAberto("Livre.apud", 99);
    lembrarExportado("Livre.apud", "pdf", "C:\\antigo\\a.pdf", 5);
    await renomearOTrabalho(T, "Livre", p);
    expect(lerAbertos()["Livre.apud"]).toBeUndefined();
    expect(lerLembrancaDeExportar("Livre.apud").pasta).toBeUndefined();
  });
});

describe("o nome de um trabalho que acabou de ser apagado", () => {
  beforeEach(() => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
  });

  it("não pergunta: o apagado vai inteiro para a Lixeira, o aviso dele sai, e o arquivo deste é TCC.apud", async () => {
    const original = disco.arquivos.get("TCC.apud")!.texto;
    const leva = apagar.esconder(["TCC.apud"]);
    apagar.comAviso(leva, avisar({ texto: "“TCC” foi para a Lixeira do Windows." }));
    const c = await conferirONome({ arquivo: "B.apud", nome: "B" }, "TCC", p);
    expect(c.outros).toEqual([]);
    expect(haAvisoNaTela()).toBe(false);
    expect(disco.lixeira).toEqual([{ arquivo: "TCC.apud", texto: original }]);
    expect((await renomearOTrabalho(este("B.apud", "B", "texto do B"), "TCC", p)).arquivo).toBe("TCC.apud");
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B" });
  });

  it("com a Lixeira falhando, ele volta para a lista, e a pergunta aparece", async () => {
    disco.falhar = (op) => op === "lixeira";
    apagar.esconder(["TCC.apud"]);
    const c = await conferirONome({ arquivo: "B.apud", nome: "B" }, "TCC", p);
    expect(c.outros.map((l) => l.arquivo)).toEqual(["TCC.apud"]);
    expect(apagar.escondidos().size).toBe(0);
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto A", "B.apud": "B: texto do B" });
  });

  it("se ele já estava indo para a Lixeira, espera", async () => {
    const ida = apagar.mandar(apagar.esconder(["TCC.apud"]));
    const c = await conferirONome({ arquivo: "B.apud", nome: "B" }, "TCC", p);
    expect(c.outros).toEqual([]);
    expect(disco.lixeira).toHaveLength(1);
    await ida;
  });

  it("quem fica com outro nome não manda ninguém para a Lixeira antes da hora", async () => {
    apagar.esconder(["TCC.apud"]);
    await conferirONome({ arquivo: "B.apud", nome: "B" }, "Tese", p);
    expect(disco.lixeira).toEqual([]);
  });
});

describe("com o trabalho aberto", () => {
  /** O trabalho aberto, como a tela o registra: o nome e o que se escreveu ficam na memória, e o salvamento grava. */
  const abrir = (arquivo: string, nome: string, conteudo: string) => {
    const estado = { nome, conteudo };
    const salvamento = new SalvamentoAutomatico({ armazenamento: disco as never, arquivo, espera: 1, esperaAposErro: 5, conteudo: () => escreverArquivo(trabalho(estado.nome, conteudo, com(estado.conteudo))) });
    const quem: QuemRenomeia = {
      get arquivo() {
        return salvamento.arquivo;
      },
      preparar: async () => {},
      renomearArquivo: (n, voltando) => salvamento.renomear(n, !voltando),
      gravarNome: async (n) => {
        const antes = estado.nome;
        estado.nome = n;
        salvamento.houveMudanca();
        try {
          await salvamento.salvarAgora();
        } catch (e) {
          estado.nome = antes;
          throw e;
        }
        return { antes: "", depois: "" };
      },
    };
    const fechar = registrarTrabalhoAberto(quem);
    return { estado, salvamento, fechar, escrever: (t: string) => ((estado.conteudo += t), salvamento.houveMudanca()) };
  };
  const T = este("B.apud", "B", "texto do B");
  beforeEach(() => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
  });

  it("escrever antes, durante e depois de substituir: tudo vai para o arquivo certo", async () => {
    const t = abrir("B.apud", "B", "texto do B");
    const outro = await oOutro("TCC");
    t.escrever(" +antes");
    const troca = substituirOTrabalho(T, "TCC", outro, p);
    t.escrever(" +durante");
    const s = await troca;
    t.escrever(" +depois");
    await t.salvamento.salvarAgora();
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto do B +antes +durante +depois", "TCC (2).apud": "TCC: texto A" });
    const volta = s.desfazer();
    t.escrever(" +desfazendo");
    await volta;
    await t.salvamento.salvarAgora();
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto A", "B.apud": "B: texto do B +antes +durante +depois +desfazendo" });
    t.fechar();
  });

  it("aberto depois de substituir na lista: o Desfazer do aviso leva o salvamento junto, e nunca grava no outro", async () => {
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    const t = abrir("TCC.apud", "TCC", "texto do B");
    t.escrever(" +mais");
    await s.desfazer();
    t.escrever(" +ainda");
    await t.salvamento.salvarAgora();
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto A", "B.apud": "B: texto do B +mais +ainda" });
    t.fechar();
  });

  it("o Desfazer espera o trabalho que está abrindo", async () => {
    const s = await substituirOTrabalho(T, "TCC", await oOutro("TCC"), p);
    comecouAAbrir();
    const volta = s.desfazer();
    await new Promise((r) => setTimeout(r, 20));
    expect(pasta()["TCC.apud"]).toBe("TCC: texto do B");
    const t = abrir("TCC.apud", "TCC", "texto do B");
    await volta;
    expect(t.salvamento.arquivo).toBe("B.apud");
    t.fechar();
  });

  it("o disco cheio na hora de gravar o nome: os nomes voltam, e o que se escreveu é gravado depois no arquivo de antes", async () => {
    const t = abrir("B.apud", "B", "texto do B");
    const outro = await oOutro("TCC");
    disco.falhar = (op, a) => op === "salvar" && a === "TCC.apud";
    await expect(substituirOTrabalho(T, "TCC", outro, p)).rejects.toThrow("falhou");
    t.escrever(" +mais");
    disco.falhar = () => false;
    await t.salvamento.salvarAgora();
    expect(pasta()).toEqual({ "TCC.apud": "TCC: texto A", "B.apud": "B: texto do B +mais" });
    t.fechar();
  });
});

describe("as anotações (R15b)", () => {
  /** Uma página para o trabalho, com um bloco que diz de quem ela é. */
  const anotar = async (arquivo: string, nome: string, conteudo: string) => {
    await anotacoes.carregar();
    const pagina = anotacoes.criarPagina({ tipo: "trabalho", criadoEm: criado(conteudo), arquivo, nome })!;
    anotacoes.mudarBlocos(pagina.codigo, [{ codigo: `a${conteudo.length}`, tipo: "texto", texto: [{ texto: `anotação de ${conteudo}` }] }]);
  };
  /** O que cada trabalho da pasta tem na página dele: arquivo → texto. "sem trabalho" é o das páginas soltas. */
  const deQuem = async () => {
    const linhas = await p.linhas();
    const saida: Record<string, string> = {};
    for (const pagina of anotacoes.atual()!.values()) {
      const b = pagina.blocos[0];
      saida[trabalhoDaPagina(pagina.dono, linhas)?.arquivo ?? "sem trabalho"] = b.tipo === "texto" ? b.texto[0].texto : "";
    }
    return saida;
  };
  const caminhos = () => [...anotacoes.atual()!.values()].map((x) => (x.dono.tipo === "trabalho" ? x.dono.arquivo : ""));
  const doisComAnotacoes = async () => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto do B");
    await anotar("TCC.apud", "TCC", "texto A");
    await anotar("B.apud", "B", "texto do B");
  };
  const COMO_ERA = { "TCC.apud": "anotação de texto A", "B.apud": "anotação de texto do B" };

  it("renomear leva a página, e o Desfazer a traz", async () => {
    await doisComAnotacoes();
    const r = await renomearOTrabalho(este("B.apud", "B", "texto do B"), "Tese", p);
    expect(await deQuem()).toEqual({ "TCC.apud": "anotação de texto A", "Tese.apud": "anotação de texto do B" });
    expect(caminhos()).toEqual(["TCC.apud", "Tese.apud"]);
    await r.desfazer();
    expect(await deQuem()).toEqual(COMO_ERA);
    expect(caminhos()).toEqual(["TCC.apud", "B.apud"]);
  });

  it("substituir: cada página segue o seu trabalho; a do outro fica sem trabalho quando ele vai para a Lixeira", async () => {
    await doisComAnotacoes();
    const s = await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", await oOutro("TCC"), p);
    expect(await deQuem()).toEqual({ "TCC.apud": "anotação de texto do B", "TCC (2).apud": "anotação de texto A" });
    await apagar.mandar(s.leva);
    expect(await deQuem()).toEqual({ "TCC.apud": "anotação de texto do B", "sem trabalho": "anotação de texto A" });
    // Ele volta da Lixeira pelo Windows, com o nome que tinha lá: a página dele se liga de novo.
    disco.por(disco.lixeira[0].arquivo, disco.lixeira[0].texto);
    expect(await deQuem()).toEqual({ "TCC.apud": "anotação de texto do B", "TCC (2).apud": "anotação de texto A" });
  });

  it("o Desfazer do substituir devolve as duas", async () => {
    await doisComAnotacoes();
    const s = await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", await oOutro("TCC"), p);
    await s.desfazer();
    expect(await deQuem()).toEqual(COMO_ERA);
    expect(caminhos()).toEqual(["TCC.apud", "B.apud"]);
  });

  it("se a Lixeira não aceita o outro, a página dele continua com ele", async () => {
    await doisComAnotacoes();
    const s = await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", await oOutro("TCC"), p);
    disco.falhar = (op) => op === "lixeira";
    expect(await apagar.mandar(s.leva)).toHaveLength(1);
    expect(await deQuem()).toEqual({ "TCC.apud": "anotação de texto do B", "TCC (2).apud": "anotação de texto A" });
  });

  it("falhando em qualquer passo, na ida ou no Desfazer, com ou sem volta, cada página termina com o seu trabalho", async () => {
    await doisComAnotacoes();
    const s0 = await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", await oOutro("TCC"), p);
    const daIda = disco.feito.length;
    await s0.desfazer();
    const passos = disco.feito.length;
    expect(passos).toBeGreaterThan(daIda + 4);
    const textoDe = () => Object.fromEntries(Object.entries(pasta()).map(([a, v]) => [a, `anotação de ${v.split(": ")[1]}`]));
    for (const paraSempre of [false, true]) {
      for (let n = 1; n <= passos; n++) {
        disco.arquivos.clear();
        disco.feito = [];
        disco.falhar = () => false;
        apagar = new ApagarDepois(disco.apagar, disco.apagarPrevia);
        const lista = new ListaDosTrabalhos(disco);
        anotacoes = criarLojaDasAnotacoes(guardaNaMemoria());
        p = { armazenamento: disco, guarda: disco, apagar, linhas: () => lista.linhas(), anotacoes };
        await doisComAnotacoes();
        const outro = await oOutro("TCC");
        disco.feito = [];
        disco.falhar = () => (paraSempre ? disco.feito.length >= n : disco.feito.length === n);
        try {
          await (await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", outro, p)).desfazer();
        } catch {
          // A troca desistiu: os testes de cima conferem os trabalhos.
        }
        disco.falhar = () => false;
        expect(await deQuem(), `passo ${n}${paraSempre ? " em diante" : ""}: ${disco.feito[n - 1]}`).toEqual(textoDe());
        // E o que ficou guardado diz o arquivo certo, sem precisar da procura pela data.
        expect(caminhos().sort(), `passo ${n}`).toEqual([...disco.arquivos.keys()].sort());
      }
    }
  });

  it("dois com a mesma data (uma cópia feita no Windows): substituir não troca nem junta as páginas", async () => {
    criar("TCC.apud", "TCC", "texto A");
    criar("B.apud", "B", "texto B");
    await anotar("TCC.apud", "TCC", "texto A");
    anotacoes.criarPagina({ tipo: "trabalho", criadoEm: criado("texto B"), arquivo: "B.apud", nome: "B" });
    const s = await substituirOTrabalho(este("B.apud", "B", "texto B"), "TCC", await oOutro("TCC"), p);
    expect(caminhos()).toEqual(["TCC (2).apud", "TCC.apud"]);
    await s.desfazer();
    expect(caminhos()).toEqual(["TCC.apud", "B.apud"]);
  });

  it("o outro que o programa não abre leva a página dele também", async () => {
    await doisComAnotacoes();
    disco.por("TCC.apud", "estragado");
    const s = await substituirOTrabalho(este("B.apud", "B", "texto do B"), "TCC", await oOutro("TCC"), p);
    expect(caminhos()).toEqual(["TCC (2).apud", "TCC.apud"]);
    await s.desfazer();
    expect(caminhos()).toEqual(["TCC.apud", "B.apud"]);
  });
});
