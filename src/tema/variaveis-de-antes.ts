// As variáveis de CSS que existiam no tema.css "de antes da reforma" e saíram na R6n-1 (o bloco "As cores de antes da
// reforma", as medidas sem [escala] e as sem uso que os registros da etapa 6 listavam). Nenhuma tela as usa, e o tema.css não
// as declara mais: os testes (src/sem-pecas-antigas.test.ts, src/pecas/estilo-das-pecas.test.ts) leem esta lista para que
// nenhuma volte. A cor nova de cada uma está no sistema de design (documentos/consulta/sistema-de-design.md).
// Só os testes importam este arquivo.

export const VARIAVEIS_DE_ANTES: readonly string[] = [
  "--aviso-borda", "--aviso-fundo", "--aviso-realce", "--aviso-texto", "--borda-antes", "--borda-forte",
  "--botao", "--botao-texto", "--cab", "--canto-14", "--canto-16", "--canto-18", "--canto-2", "--canto-3",
  "--canto-5", "--canto-7", "--canto-9", "--chip", "--chip-borda", "--destaque-claro", "--destaque-escuro",
  "--discreto", "--erro-borda", "--erro-citacao", "--erro-citacao-texto", "--erro-forte", "--erro-fundo",
  "--erro-realce", "--erro-texto", "--esp-1", "--esp-11", "--esp-18", "--esp-22", "--esp-26", "--esp-3",
  "--esp-5", "--esp-7", "--esp-9", "--fechar-fundo", "--fechar-texto", "--folha-antes", "--fundo-antes",
  "--fundo-claro", "--hov", "--letra-10", "--letra-11", "--letra-11-5", "--letra-12", "--letra-12-5",
  "--letra-13", "--letra-13-5", "--letra-14", "--letra-15", "--letra-15-5", "--letra-17", "--letra-18",
  "--letra-19", "--letra-20", "--letra-22", "--letra-28", "--ok-borda", "--ok-fundo", "--ok-texto", "--papel",
  "--papel-linha", "--papel-titulo", "--perigo-fundo", "--perigo-texto", "--previa-escolhida",
  "--previa-fundo", "--previa-fundo-antes", "--sombra", "--sombra-da-folha", "--tinta", "--tinta-suave",
  "--vazio-favo", "--vazio-voo-fim", "--vazio-voo-inicio", "--veu",
  // Etapa 10 (o kit "tinta e mel", 20/12/2026): o cobalto saiu. Cada uso dele foi julgado de novo pelo papel (tinta, mel ou
  // flor), e as cores âmbar e petróleo das pastas viraram mel e azul (o Pastas.json subiu para a versão 2).
  "--destaque", "--sobre-destaque", "--interruptor-hover", "--pasta-ambar", "--pasta-ambar-fundo", "--pasta-petroleo",
  "--pasta-petroleo-fundo",
];
