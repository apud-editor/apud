// A linha de dicas de teclado das janelinhas: cada tecla numa "tecla" desenhada, e a ação ao lado.
// Só enfeite e ajuda de leitura; o que a tecla faz está nos ouvintes de cada janela.

export function Teclas({ dicas, className = "" }: { dicas: ReadonlyArray<readonly [tecla: string, acao: string]>; className?: string }) {
  return (
    <p className={`teclas ${className}`.trim()}>
      {dicas.map(([tecla, acao]) => (
        <span key={tecla} className="teclas-par">
          <kbd>{tecla}</kbd> {acao}
        </span>
      ))}
    </p>
  );
}
