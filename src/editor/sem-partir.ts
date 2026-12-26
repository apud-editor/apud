// No justificado, a citação quebra entre duas linhas, mas um sobrenome não se parte (R20c): a palavra que já tem hífen
// ("Saint-Exupéry") fica inteira. Só na tela: o que se copia e o que sai no PDF vêm do documento, e não daqui.

export function semPartirAsPalavrasComHifen(dom: HTMLElement): void {
  const doc = dom.ownerDocument;
  const textos: Text[] = [];
  const andar = doc.createTreeWalker(dom, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = andar.nextNode(); n; n = andar.nextNode()) if (/\S-\S/.test((n as Text).data)) textos.push(n as Text);
  for (const no of textos) {
    const pedacos = no.data.split(/(\S*\S-\S\S*)/);
    no.replaceWith(
      ...pedacos.flatMap((p: string, i: number): Node[] => {
        if (!p) return [];
        if (i % 2 === 0) return [doc.createTextNode(p)];
        const inteira = doc.createElement("span");
        inteira.className = "sem-partir";
        inteira.textContent = p;
        return [inteira];
      }),
    );
  }
}
