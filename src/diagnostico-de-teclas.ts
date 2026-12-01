// DIAGNÓSTICO TEMPORÁRIO (sai antes do merge): mostra, num quadrinho no canto da tela, o que o Apud
// recebe quando se aperta uma tecla junto com Ctrl e Shift. Serve para descobrir por que o
// Ctrl+Shift+0 não chega ao editor no Windows. Se nada aparecer ao apertar, a tecla nem chegou ao Apud.

const linhas: string[] = [];
let caixa: HTMLDivElement | null = null;
let timer: number | undefined;

function mostrar(linha: string) {
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.setAttribute("style", "position:fixed;left:12px;bottom:12px;z-index:99999;max-width:520px;padding:10px 12px;border-radius:8px;background:#111;color:#fff;font:12px/1.4 monospace;white-space:pre-wrap;box-shadow:0 2px 12px rgba(0,0,0,.4);pointer-events:none");
    document.body.appendChild(caixa);
  }
  linhas.push(linha);
  while (linhas.length > 8) linhas.shift();
  caixa.textContent = "DIAGNÓSTICO DE TECLAS (temporário)\n" + linhas.join("\n");
  caixa.style.display = "block";
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (caixa) caixa.style.display = "none";
    linhas.length = 0;
  }, 15000);
}

function descrever(e: KeyboardEvent, tipo: string): string {
  const mods = [e.ctrlKey && "Ctrl", e.shiftKey && "Shift", e.altKey && "Alt", e.metaKey && "Meta"].filter(Boolean).join("+") || "sem modificador";
  return `${tipo} ${mods} | code=${e.code} key=${JSON.stringify(e.key)} keyCode=${e.keyCode} repeat=${e.repeat}`;
}

export function ligarDiagnosticoDeTeclas() {
  window.addEventListener(
    "keydown",
    (e) => {
      if (!(e.ctrlKey && e.shiftKey)) return;
      mostrar(descrever(e, "↓"));
      // Depois que o editor teve a vez: o Apud tratou a tecla (defaultPrevented)?
      window.setTimeout(() => mostrar(`   o editor tratou: ${e.defaultPrevented ? "SIM" : "NÃO"}`), 0);
    },
    true,
  );
  window.addEventListener("keyup", (e) => { if (e.ctrlKey && e.shiftKey) mostrar(descrever(e, "↑")); }, true);
}
