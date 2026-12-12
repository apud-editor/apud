// O XML do Word com os prefixos de sempre (A-S6). O leitor do .docx procura as marcas pelo nome com o prefixo
// que o Word usa ("w:p", "w:t", "r:embed", "pic:pic"). Mas o prefixo é só um apelido: o que vale é o namespace,
// e um .docx gravado por outro programa pode ligar o namespace do Word a "x:", ou nem ter prefixo (um namespace
// padrão). Aqui o documento é reescrito, uma vez, com os prefixos de sempre; o que já vem com eles (todo
// arquivo do Word, do LibreOffice e do Google Docs) passa direto, sem cópia.

/** O namespace e o prefixo que o leitor espera ("" é o namespace padrão, sem prefixo). */
const PREFIXOS: ReadonlyMap<string, string> = new Map([
  ["http://schemas.openxmlformats.org/wordprocessingml/2006/main", "w"],
  ["http://schemas.openxmlformats.org/officeDocument/2006/relationships", "r"],
  ["http://schemas.openxmlformats.org/package/2006/relationships", ""],
  ["http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing", "wp"],
  ["http://schemas.openxmlformats.org/drawingml/2006/main", "a"],
  ["http://schemas.openxmlformats.org/drawingml/2006/picture", "pic"],
  ["http://schemas.openxmlformats.org/officeDocument/2006/math", "m"],
  ["http://schemas.openxmlformats.org/markup-compatibility/2006", "mc"],
  ["urn:schemas-microsoft-com:vml", "v"],
  ["urn:schemas-microsoft-com:office:office", "o"],
  ["http://purl.org/dc/elements/1.1/", "dc"],
]);

const SEM_NAMESPACE_DE_ATRIBUTO = "http://www.w3.org/2000/xmlns/";

const nomeComPrefixo = (prefixo: string, local: string) => (prefixo ? `${prefixo}:${local}` : local);

/** O elemento ou o atributo já tem o prefixo de sempre (ou não é de um namespace que o leitor conhece)? */
function jaEstaCerto(no: Element | Attr): boolean {
  const certo = no.namespaceURI ? PREFIXOS.get(no.namespaceURI) : undefined;
  // Um atributo sem prefixo não tem namespace: o `w:val` é do namespace do Word, mas o `Id` das ligações não é.
  return certo === undefined || (no.prefix ?? "") === certo;
}

function precisaDeAjuste(doc: Document): boolean {
  const todos = doc.getElementsByTagName("*");
  for (let i = 0; i < todos.length; i++) {
    const el = todos[i];
    if (!jaEstaCerto(el)) return true;
    for (const a of Array.from(el.attributes)) if (a.namespaceURI !== SEM_NAMESPACE_DE_ATRIBUTO && a.prefix && !jaEstaCerto(a)) return true;
  }
  return false;
}

/** O documento com os prefixos de sempre: o próprio, se já estiver assim, ou uma cópia. */
export function comOsPrefixosDoWord(doc: Document): Document {
  if (!precisaDeAjuste(doc)) return doc;
  const raiz = doc.documentElement;
  const nomeDe = (no: Element | Attr) => {
    const certo = no.namespaceURI ? PREFIXOS.get(no.namespaceURI) : undefined;
    return nomeComPrefixo(certo ?? no.prefix ?? "", no.localName);
  };
  const novo = doc.implementation.createDocument(raiz.namespaceURI, nomeDe(raiz), null);
  const copiar = (de: Element, para: Element) => {
    for (const a of Array.from(de.attributes)) {
      if (a.namespaceURI === SEM_NAMESPACE_DE_ATRIBUTO) continue;
      if (a.namespaceURI) para.setAttributeNS(a.namespaceURI, nomeDe(a), a.value);
      else para.setAttribute(a.name, a.value);
    }
    for (const f of Array.from(de.childNodes)) {
      if (f.nodeType === 1) {
        const el = f as Element;
        const novoEl = novo.createElementNS(el.namespaceURI, nomeDe(el));
        para.appendChild(novoEl);
        copiar(el, novoEl);
      } else if (f.nodeType === 3 || f.nodeType === 4) para.appendChild(novo.createTextNode(f.nodeValue ?? ""));
    }
  };
  copiar(raiz, novo.documentElement);
  return novo;
}
