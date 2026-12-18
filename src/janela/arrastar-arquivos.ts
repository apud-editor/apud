// Um arquivo solto fora de onde o Apud recebe arquivos não pode ser aberto pela janela do programa (ela navegaria para o
// arquivo e o Apud sumiria): o programa tem o arrastar de arquivos do sistema desligado (4b-2), e só recebem arquivos a
// galeria das peças, a gaveta de referências, a tela Biblioteca (`.ob-tela`, R6j) e as telas que aceitam o arquivo no
// onDragOver delas (Modelos, Trabalhos).

const comArquivos = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");

/** O "dragover" da janela: o arquivo só cai onde alguém o recebe. */
export function cuidarDoArrastar(e: DragEvent, doc: Pick<Document, "querySelector">): void {
  // Uma tela que aceita o arquivo já disse isso (preventDefault no onDragOver dela): não desfazer o "copy" dela. Antes
  // da R6j, a janela punha "none" por cima, e o arquivo solto na tela Modelos não chegava a ela.
  if (!comArquivos(e) || e.defaultPrevented) return;
  e.preventDefault();
  if (!doc.querySelector(".galeria, .gaveta, .ob-tela") && e.dataTransfer) e.dataTransfer.dropEffect = "none";
}

/** O "drop" da janela: o navegador nunca abre o arquivo no lugar do Apud. */
export function cuidarDoSoltar(e: DragEvent): void {
  if (comArquivos(e)) e.preventDefault();
}
