// Conferência dos modelos: lê cada arquivo, confere cada linha contra a árvore
// de elementos, monta a cadeia de herança (Em branco › ABNT › modelo de uma faculdade ou revista) e
// confere que o Em branco dá um valor a tudo o que o Apud aplica.
// Um modelo com erro nunca é devolvido para uso.
//
// Desde a 4a-2, entram também os modelos da pessoa (arquivos .apudmodelo,
// modelos/arquivo-de-modelo.ts), em vários níveis (APA › revista › cópia da
// pessoa), e a peça trocável das citações ("citações de", decisão 12). Os
// modelos que vêm no Apud se acham pelo nome; os da pessoa, pelo código.

import { estiloParaMontar, ehEstiloDoApud } from "../citacoes/estilo-importado";
import { listarComE, normalizar, sugerir } from "../perfis/texto";
import type { TipoValor } from "../perfis/valores";
import { atalho, caminho, ELEMENTOS, elementoPeloCaminho, nomesPossiveis, propriedade, sugerirElemento } from "./elementos";
import { lerArquivoDeModelo } from "./arquivo-de-modelo";
import { REGRAS_COM_VALOR_NEUTRO, regraDeCitacao } from "./citacoes";
import { porCimaDe, resolver, valorEfetivo } from "./herdar";
import { lerModelo, type LinhaDeValor, type ModeloLido } from "./ler";
import type { IdentificacaoDoModelo, Mensagem, Modelo, ModeloResolvido, ReferenciaAModelo, Situacao, ValorNoModelo, ValoresPorElemento } from "./tipos";

export interface Arquivo {
  /** Nome do arquivo, como "abnt.txt". */
  nome: string;
  conteudo: string;
}

export interface ResultadoDaConferencia {
  arquivo: string;
  /** Um modelo da pessoa (um arquivo .apudmodelo, 4a-2), e não um dos que vêm no Apud. */
  daPessoa?: true;
  mensagens: Mensagem[];
  /** Só existe quando o modelo não tem erros: o que ele mesmo escreve. */
  modelo?: Modelo;
  /** Só existe quando o modelo e todos os de cima não têm erros: o modelo somado aos de cima. */
  resolvido?: ModeloResolvido;
}

const temErro = (mensagens: Mensagem[]) => mensagens.some((m) => m.gravidade === "erro");

/** "Em branco" → "em-branco"; "ABNT – Universidade X" → "abnt-universidade-x". */
export function idDoModelo(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Confere todos os modelos de uma vez, porque cada um precisa dos de cima
 * para ser somado. Devolve um resultado por arquivo, na mesma ordem: primeiro
 * os modelos em texto (os que vêm no Apud e os exemplos), depois os da pessoa
 * (os arquivos .apudmodelo de Documentos\Apud\Arquivos do Apud\Modelos, 4a-2).
 */
export function conferirModelos(arquivos: Arquivo[], daPessoa: Arquivo[] = []): ResultadoDaConferencia[] {
  const resultados = [...arquivos.map((a) => conferirUm(a)), ...daPessoa.map((a) => conferirDaPessoa(a))];

  // Os modelos em texto se acham pelo nome; todos, pelo código.
  const porNome = new Map<string, ResultadoDaConferencia>();
  const porId = new Map<string, ResultadoDaConferencia>();
  for (const r of resultados) {
    if (!r.modelo) continue;
    const { nome, id } = r.modelo.identificacao;
    const chave = normalizar(nome);
    const outro = porNome.get(chave);
    if (!r.daPessoa && outro) {
      r.mensagens.push({ gravidade: "erro", texto: `já existe outro modelo chamado “${nome}” (${outro.arquivo}).` });
      r.modelo = undefined;
      continue;
    }
    if (r.daPessoa && outro) {
      r.mensagens.push({ gravidade: "erro", texto: `já existe um modelo chamado “${outro.modelo!.identificacao.nome}”. Dê outro nome a este.` });
      r.modelo = undefined;
      continue;
    }
    const mesmoCodigo = porId.get(id);
    if (mesmoCodigo) {
      r.mensagens.push({ gravidade: "erro", texto: `o código ${id} já é de outro modelo (${mesmoCodigo.arquivo}). Este arquivo parece uma cópia dele.` });
      r.modelo = undefined;
      continue;
    }
    if (!r.daPessoa) porNome.set(chave, r);
    porId.set(id, r);
  }

  // O modelo de uma referência: pelo código, quando há; senão, pelo nome, entre os que vêm no Apud.
  const achar = (ref: ReferenciaAModelo) => (ref.id ? porId.get(ref.id) : undefined) ?? porNome.get(normalizar(ref.nome));

  // Cada modelo somado aos de cima, uma vez só. Um texto é o motivo de não dar.
  const somados = new Map<ResultadoDaConferencia, ModeloResolvido | string>();
  const somar = (r: ResultadoDaConferencia, vistos: ResultadoDaConferencia[]): ModeloResolvido | string => {
    const pronto = somados.get(r);
    if (pronto !== undefined) return pronto;
    if (vistos.includes(r)) return `a herança dá uma volta e chega de novo em ${r.arquivo}.`;
    const m = r.modelo!;
    const ate = [...vistos, r];

    // O modelo de uma referência, já somado, com os avisos de versão e de revisão.
    const deOnde = (ref: ReferenciaAModelo, papel: "herda" | "citações"): ModeloResolvido | string => {
      const outro = achar(ref);
      const qual = papel === "herda" ? "de quem este herda" : "de onde vêm as citações";
      if (!outro) return `não achei o modelo “${ref.nome}”, ${qual}.`;
      if (!outro.modelo || temErro(outro.mensagens)) return `o modelo “${ref.nome}” (${outro.arquivo}), ${qual}, tem erros.`;
      const somado = somar(outro, ate);
      if (typeof somado === "string") return somado;
      const de = somado.identificacao;
      if (ref.versao && de.versao && normalizar(ref.versao) !== normalizar(de.versao)) {
        return papel === "herda"
          ? `este modelo herda de “${ref.nome} ${ref.versao}”, mas o modelo ${de.nome} é da versão ${de.versao}.`
          : `as citações deste modelo vêm de “${ref.nome} ${ref.versao}”, mas o modelo ${de.nome} é da versão ${de.versao}.`;
      }
      if (ref.revisao !== de.revisao) {
        const comoAtualizar = r.daPessoa ? "" : ` Confira se as mudanças deste modelo continuam valendo e depois atualize o número em “${papel === "herda" ? "herda de" : "citações de"}”.`;
        const comeco = papel === "herda" ? "este modelo foi feito sobre a" : "as citações deste modelo vêm da";
        r.mensagens.push({ gravidade: "aviso", texto: `${comeco} revisão ${ref.revisao} de ${de.nome}, que agora está na revisão ${de.revisao}.${comoAtualizar}` });
      }
      return somado;
    };

    let resultado: ModeloResolvido | string;
    const peca = m.identificacao.citacoesDe ? deOnde(m.identificacao.citacoesDe, "citações") : undefined;
    if (typeof peca === "string") resultado = peca;
    else {
      const comPeca: Modelo = peca ? { ...m, pecaDasCitacoes: peca } : m;
      if (m.identificacao.herdaDe) {
        const pai = deOnde(m.identificacao.herdaDe, "herda");
        resultado = typeof pai === "string" ? pai : porCimaDe(pai, comPeca);
      } else {
        conferirRaiz(m, r.mensagens);
        resultado = temErro(r.mensagens) ? "a raiz tem erros." : resolver([comPeca]);
      }
    }
    somados.set(r, resultado);
    return resultado;
  };

  for (const r of resultados) {
    if (!r.modelo || temErro(r.mensagens)) continue;
    const somado = somar(r, []);
    if (typeof somado === "string") {
      if (!temErro(r.mensagens)) r.mensagens.push({ gravidade: "erro", texto: somado });
      continue;
    }
    // O estilo importado (4a-3) precisa estar guardado no modelo, com o pai, se for dependente.
    const doEstilo = problemaDoEstilo(somado);
    if (doEstilo) r.mensagens.push({ gravidade: "erro", texto: doEstilo });
    if (!temErro(r.mensagens)) r.resolvido = somado;
  }
  return resultados;
}

/**
 * O estilo CSL que o modelo escolheu, quando não é um dos do Apud (4a-3):
 * tem de estar guardado no modelo (com o pai, se for dependente) e não pode
 * ser de notas. Os estilos do Apud vêm no programa.
 */
function problemaDoEstilo(m: ModeloResolvido): string | undefined {
  const nome = m.valores.get("citacoes")?.get("estilo csl")?.texto;
  if (!nome || ehEstiloDoApud(nome)) return undefined;
  const achado = estiloParaMontar(nome, m.estilos ?? [], []);
  return typeof achado === "string" ? achado : undefined;
}

/** Um modelo da pessoa (arquivo .apudmodelo): lido e conferido valor por valor (modelos/arquivo-de-modelo.ts). */
function conferirDaPessoa(arquivo: Arquivo): ResultadoDaConferencia {
  const lido = lerArquivoDeModelo(arquivo.conteudo);
  if (!lido.ok) return { arquivo: arquivo.nome, daPessoa: true, mensagens: [{ gravidade: "erro", texto: lido.erro }] };
  return { arquivo: arquivo.nome, daPessoa: true, mensagens: [], modelo: lido.modelo };
}

// ---------------------------------------------------------------------------
// Um arquivo

function conferirUm(arquivo: Arquivo): ResultadoDaConferencia {
  const lido = lerModelo(arquivo.conteudo);
  const mensagens = [...lido.mensagens];
  const identificacao = conferirFicha(lido, mensagens);
  const { diferencas, atalhos, notasDosElementos } = conferirSecoes(lido, identificacao?.nome ?? "", arquivo.nome, mensagens);
  if (!identificacao || temErro(mensagens)) return { arquivo: arquivo.nome, mensagens };
  return { arquivo: arquivo.nome, mensagens, modelo: { identificacao, diferencas, atalhos, notasDosElementos } };
}

function conferirFicha(lido: ModeloLido, mensagens: Mensagem[]): IdentificacaoDoModelo | undefined {
  const { ficha } = lido;
  const falta = (campo: string, exemplo: string) =>
    mensagens.push({ gravidade: "erro", texto: `falta o campo “${campo}” no começo do arquivo (ex.: ${exemplo}).` });

  const nome = ficha.get("modelo")?.valor;
  if (!nome) falta("modelo", "modelo: ABNT");

  const revisaoLida = ficha.get("revisão");
  let revisao = 0;
  if (!revisaoLida) falta("revisão", "revisão: 1");
  else if (!/^\d+$/.test(revisaoLida.valor) || Number(revisaoLida.valor) < 1) {
    mensagens.push({ gravidade: "erro", linha: revisaoLida.linha, texto: "a revisão precisa ser um número inteiro, como 1, 2 ou 3." });
  } else revisao = Number(revisaoLida.valor);

  const data = ficha.get("data da revisão");
  if (!data) falta("data da revisão", "data da revisão: 24/11/2026");
  else if (!dataValida(data.valor)) {
    mensagens.push({ gravidade: "erro", linha: data.linha, texto: "a data da revisão precisa estar no formato dia/mês/ano, como “24/11/2026”." });
  }

  const nota = ficha.get("nota da revisão");
  if (!nota?.valor) falta("nota da revisão", "nota da revisão: o que mudou nesta revisão");

  const conferido = ficha.get("conferido em");
  if (conferido && !dataValida(conferido.valor)) {
    mensagens.push({ gravidade: "erro", linha: conferido.linha, texto: "a data de “conferido em” precisa estar no formato dia/mês/ano, como “02/12/2026”." });
  }
  const normas = ficha.get("normas")?.valor;

  const herdaDe = lerReferencia(ficha.get("herda de"), "herda de", "de quem o modelo herda", mensagens);
  const citacoesDe = lerReferencia(ficha.get("citações de"), "citações de", "de qual modelo vêm as citações", mensagens);

  if (!nome || temErro(mensagens)) return undefined;
  const versao = ficha.get("versão")?.valor;
  return {
    id: idDoModelo(nome),
    nome,
    ...(versao ? { versao } : {}),
    ...(normas ? { normas } : {}),
    ...(conferido?.valor ? { conferidoEm: conferido.valor } : {}),
    revisao,
    dataDaRevisao: data!.valor,
    notaDaRevisao: nota!.valor,
    ...(herdaDe ? { herdaDe } : {}),
    ...(citacoesDe ? { citacoesDe } : {}),
  };
}

/**
 * Uma referência a outro modelo escrita na ficha, como "ABNT 2025, revisão
 * 20" ou "Em branco, revisão 1": a última palavra antes da vírgula é a versão
 * quando tem número.
 */
function lerReferencia(lida: { valor: string; linha: number } | undefined, campo: string, oQue: string, mensagens: Mensagem[]): ReferenciaAModelo | undefined {
  if (!lida) return undefined;
  const m = lida.valor.match(/^(.+?)(?:\s+(\S+))?\s*,\s*revisão\s+(\d+)$/i);
  if (!m) {
    mensagens.push({
      gravidade: "erro",
      linha: lida.linha,
      texto: `escreva ${oQue} com o nome, a versão (se houver) e a revisão, como “${campo}: ABNT 2025, revisão 10” ou “${campo}: Em branco, revisão 1”.`,
    });
    return undefined;
  }
  const [, nomeLido, talvezVersao, rev] = m;
  const temVersao = talvezVersao && /\d/.test(talvezVersao);
  return {
    nome: temVersao ? nomeLido : `${nomeLido}${talvezVersao ? ` ${talvezVersao}` : ""}`,
    ...(temVersao ? { versao: talvezVersao } : {}),
    revisao: Number(rev),
  };
}

function dataValida(texto: string): boolean {
  const partes = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!partes) return false;
  const [dia, mes, ano] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

// ---------------------------------------------------------------------------
// Seções e valores

/** A situação escrita depois da segunda barra. Sem situação: confirmada. */
export function lerSituacao(texto: string | undefined, tipo: TipoValor, nome: string): { ok: true; situacao: Situacao } | { ok: false; erro: string } {
  if (texto === undefined) return { ok: true, situacao: { tipo: "confirmada" } };
  const t = normalizar(texto);
  // "Ajustável": a norma não fixa; o valor é o padrão, e cada trabalho pode trocar
  // (decisão 19 da v2: nos perfis da v1 se chamava "faculdade", mas vale também
  // para revistas e para quem não está numa faculdade).
  if (t === "ajustável" || t === "ajustavel") return { ok: true, situacao: { tipo: "ajustavel" } };
  if (t === "faculdade") return { ok: false, erro: "nos modelos, a situação “faculdade” se chama “ajustável” (vale também para revistas e para quem não está numa faculdade)." };
  if (t === "desligada") return { ok: true, situacao: { tipo: "desligada" } };
  const escolha = texto.trim().match(/^escolha\s*:\s*(.*)$/i);
  if (escolha) {
    if (!tipo.permiteEscolha) return { ok: false, erro: `“${nome}” não pode ser uma escolha, porque o valor já é uma lista.` };
    // "a, b, c" ou "a, b ou c". A vírgula de "1,5" não separa, porque não tem espaço depois.
    const escritas = escolha[1].split(/,\s+|\s+ou\s+/).map((o) => o.trim()).filter(Boolean);
    if (escritas.length < 2) return { ok: false, erro: "uma escolha precisa de pelo menos duas opções, separadas por vírgula." };
    const opcoes: string[] = [];
    for (const escrita of escritas) {
      const lida = tipo.ler(escrita, nome);
      if (!lida.ok) return { ok: false, erro: `na escolha, ${lida.erro}` };
      if (opcoes.includes(lida.texto)) return { ok: false, erro: `a opção “${lida.texto}” aparece duas vezes na escolha.` };
      opcoes.push(lida.texto);
    }
    return { ok: true, situacao: { tipo: "escolha", opcoes } };
  }
  return { ok: false, erro: `“${texto.trim()}” não é uma situação conhecida. Use “ajustável”, “desligada” ou “escolha: opção 1, opção 2”.` };
}

function conferirSecoes(lido: ModeloLido, nomeDoModelo: string, arquivo: string, mensagens: Mensagem[]) {
  const diferencas: ValoresPorElemento = new Map();
  const atalhos: ValoresPorElemento = new Map();
  const notasDosElementos = new Map<string, string>();
  const erro = (linha: number, texto: string) => mensagens.push({ gravidade: "erro", linha, texto });
  const secoesVistas = new Map<string, number>();

  for (const secao of lido.secoes) {
    const el = elementoPeloCaminho(secao.caminho);
    if (!el) {
      const parecido = sugerirElemento(secao.caminho);
      erro(secao.linha, `não conheço o elemento “${secao.caminho}”.${parecido ? ` Você quis dizer “${parecido}”?` : ""}`);
      continue;
    }
    if (secoesVistas.has(el.id)) {
      erro(secao.linha, `a seção “${caminho(el.id)}” já apareceu na linha ${secoesVistas.get(el.id)}. Junte as linhas numa seção só.`);
      continue;
    }
    secoesVistas.set(el.id, secao.linha);
    if (secao.nota) notasDosElementos.set(el.id, secao.nota);

    const valores = new Map<string, ValorNoModelo>();
    const atalhosDaSecao = new Map<string, ValorNoModelo>();
    const vistas = new Map<string, { linha: number; deAtalho?: string }>();

    const registrar = (nome: string, linha: number, deAtalho?: string): boolean => {
      const chave = normalizar(nome);
      const antes = vistas.get(chave);
      if (antes) {
        const como = antes.deAtalho ? `pelo atalho “${antes.deAtalho}”, na linha ${antes.linha}` : `na linha ${antes.linha}`;
        erro(linha, `“${nome}” já recebeu um valor ${como}. Cada propriedade aparece uma vez em cada elemento.`);
        return false;
      }
      vistas.set(chave, { linha, deAtalho });
      return true;
    };

    for (const l of secao.valores) {
      const def = propriedade(el.id, l.nome);
      const at = def ? undefined : atalho(el.id, l.nome);
      if (!def && !at) {
        const parecido = sugerir(l.nome, nomesPossiveis(el.id));
        erro(l.linha, `o elemento “${caminho(el.id)}” não tem “${l.nome}”.${parecido ? ` Você quis dizer “${parecido}”?` : ""}`);
        continue;
      }
      const tipo = def?.tipo ?? at!.tipo;
      const nome = def?.nome ?? at!.nome;
      const lido = lerValor(l, tipo, nome);
      if (!lido.ok) {
        erro(l.linha, lido.erro);
        continue;
      }
      // Uma regra de citação com efeito não fica "desligada": todo modelo tem um valor
      // para ela (etapa 5a-3). Para não aplicar, escreve-se o valor neutro, o do Em branco.
      if (el.id === "citacoes" && lido.situacao.tipo === "desligada" && regraDeCitacao(nome)?.aplicada) {
        erro(l.linha, `“${nome}” tem efeito nas citações e não pode ficar desligada. Escreva o valor que vale (o do Em branco é o neutro).`);
        continue;
      }
      // Um atalho é só um jeito de escrever: a escolha é de cada valor, na linha dele (R22b; a APA escolhia a letra e o tamanho num par).
      if (at && lido.situacao.tipo === "escolha") {
        const partes = at.expandir(lido.valor, lido.texto).map(([p]) => `“${p}”`);
        erro(l.linha, `“${nome}” escreve vários valores de uma vez e não pode ser uma escolha. Escreva ${listarComE(partes)} em linhas separadas, cada uma com a sua situação.`);
        continue;
      }
      const base = { origem: l.origem, situacao: lido.situacao, de: nomeDoModelo, arquivo, linha: l.linha, ...(l.nota ? { nota: l.nota } : {}) };
      if (def) {
        if (registrar(def.nome, l.linha)) valores.set(def.nome, { valor: lido.valor, texto: lido.texto, ...base });
        continue;
      }
      // Atalho: escreve cada propriedade, com a mesma origem e a mesma situação.
      atalhosDaSecao.set(at!.nome, { valor: lido.valor, texto: lido.texto, ...base });
      for (const [prop, texto] of at!.expandir(lido.valor, lido.texto)) {
        const defProp = propriedade(el.id, prop)!;
        const lidoProp = defProp.tipo.ler(texto, defProp.nome);
        if (!lidoProp.ok) throw new Error(`o atalho “${at!.nome}” escreveu um valor que “${prop}” não aceita: ${lidoProp.erro}`);
        if (!registrar(defProp.nome, l.linha, at!.nome)) continue;
        valores.set(defProp.nome, { valor: lidoProp.valor, texto: lidoProp.texto, ...base, atalho: at!.nome });
      }
    }
    if (valores.size) diferencas.set(el.id, valores);
    if (atalhosDaSecao.size) atalhos.set(el.id, atalhosDaSecao);
  }
  return { diferencas, atalhos, notasDosElementos };
}

function lerValor(l: LinhaDeValor, tipo: TipoValor, nome: string) {
  const lido = tipo.ler(l.valor, nome);
  if (!lido.ok) return lido;
  const s = lerSituacao(l.situacao, tipo, nome);
  if (!s.ok) return { ok: false as const, erro: s.erro };
  if (s.situacao.tipo === "escolha" && !s.situacao.opcoes.includes(lido.texto)) {
    return {
      ok: false as const,
      erro: `o valor “${lido.texto}” não está entre as opções da escolha (${listarComE(s.situacao.opcoes)}). O valor da linha é o padrão e precisa ser uma das opções.`,
    };
  }
  return { ok: true as const, valor: lido.valor, texto: lido.texto, situacao: s.situacao };
}

// ---------------------------------------------------------------------------
// A raiz (Em branco)

/**
 * A raiz dá um valor a tudo o que o Apud aplica: toda propriedade de aparência,
 * montagem e opções de todo elemento que não está guardado para depois, e,
 * desde a etapa 5a-3, toda regra de citação com efeito (o valor neutro; menos o
 * estilo CSL, que é da norma). Assim, nenhum valor de formatação precisa ficar
 * escrito no código.
 */
function conferirRaiz(modelo: Modelo, mensagens: Mensagem[]) {
  const resolvido = resolver([modelo]);
  for (const nome of REGRAS_COM_VALOR_NEUTRO) {
    if (!valorEfetivo(resolvido, "citacoes", nome)) {
      mensagens.push({
        gravidade: "erro",
        texto: `o modelo ${modelo.identificacao.nome} é a raiz (não herda de ninguém) e precisa dar um valor a “${nome}” em “Citações e referências” (o valor neutro).`,
      });
    }
  }
  for (const el of ELEMENTOS) {
    if (el.reservado) continue;
    for (const p of el.propriedades) {
      if (p.grupo === "norma" || p.grupo === "citações") continue;
      if (!valorEfetivo(resolvido, el.id, p.nome)) {
        mensagens.push({
          gravidade: "erro",
          texto: `o modelo ${modelo.identificacao.nome} é a raiz (não herda de ninguém) e precisa dar um valor a “${p.nome}” em “${caminho(el.id)}” (ou a um elemento de cima).`,
        });
      }
    }
  }
}
