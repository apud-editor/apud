// Só para os testes: o resumo nas duas formas em que o .apud já o guardou. Até a versão 72, um parágrafo só, em `trechos`;
// desde a 73 (R27o-8), a lista dos parágrafos.

type ComResumo = { tipo?: unknown; trechos?: unknown[]; paragrafos?: unknown[][] };

/** O documento (em JSON) com cada resumo como até a versão 72. Um resumo em partes não cabe nela. */
export const comOsResumosDeAntes = <D>(documento: D): D =>
  JSON.parse(JSON.stringify(documento), (_, v: ComResumo) => {
    if (v?.tipo !== "resumo" || !v.paragrafos) return v;
    if (v.paragrafos.length > 1) throw new Error("o resumo em partes não cabe num arquivo até a versão 72");
    const { paragrafos, ...resto } = v;
    return { ...resto, trechos: paragrafos[0] ?? [] };
  });

/** O contrário: cada resumo de um arquivo de antes, como ele abre desde a 73. */
export const comOsResumosDeHoje = <D>(documento: D): D =>
  JSON.parse(JSON.stringify(documento), (_, v: ComResumo) => {
    if (v?.tipo !== "resumo" || !v.trechos) return v;
    const { trechos, ...resto } = v;
    return { ...resto, paragrafos: trechos.length ? [trechos] : [] };
  });
