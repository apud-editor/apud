# As mãos da prova do zoom do texto (R20b) e da prova das equações (R27a-2), no Windows: quem as conduz são scripts/prova-do-zoom.mjs e
# scripts/prova-das-equacoes.mjs.
# Mexe no mouse, na roda e no teclado de verdade, e põe dedos de mentira na tela pelo próprio Windows (InjectTouchInput): para o
# programa, eles são uma tela de toque. O touchpad também é do Windows (CreateSyntheticPointerDevice2, só no Windows 11 e no Server
# 2025): a pinça passa por tudo o que passaria a dos dedos, inclusive pelo que o WebView2 deixa ou não chegar ao programa.
# Lê uma ordem por linha, em JSON, e responde com uma linha. Pede o PowerShell 7 (pwsh).
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$entrada = [IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.UTF8Encoding]::new($false))
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Threading;
public static class Maos {
  [StructLayout(LayoutKind.Sequential)] public struct Ponto { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] public struct Lados { public int E, C, D, B; }
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, int d, UIntPtr e);
  [DllImport("user32.dll")] static extern void keybd_event(byte codigo, byte varredura, uint sinais, UIntPtr e);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int como);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref Ponto p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int ChangeDisplaySettings(ref DEVMODE d, int f);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplaySettings(string n, int m, ref DEVMODE d);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct DEVMODE {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string nome; public short spec, driver, size, extra; public int fields;
    public int px, py, orient, fixo; public short cor, duplex, yres, tt, collate; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string form;
    public short logpix; public int bpp, largura, altura, flags, freq, a, b, c, d, e, f, g, h;
  }
  /// A tela de 1920 por 1080, quando o computador a tem, e a janela do programa inteira nela.
  public static void Preparar() {
    SetProcessDPIAware();
    var m = new DEVMODE(); m.size = (short)Marshal.SizeOf(typeof(DEVMODE));
    if (EnumDisplaySettings(null, -1, ref m)) { m.largura = 1920; m.altura = 1080; m.fields = 0x80000 | 0x100000; ChangeDisplaySettings(ref m, 0); }
  }
  public static int[] Janela(IntPtr h) {
    ShowWindow(h, 3); SetForegroundWindow(h); Thread.Sleep(600);
    var p = new Ponto(); ClientToScreen(h, ref p); return new[] { p.X, p.Y };
  }
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Ponto p);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint qual);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern bool GetCursorPos(ref Ponto p);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, ref uint processo);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder t, int n);
  static string Nome(IntPtr h) {
    var t = new System.Text.StringBuilder(200); GetWindowText(h, t, 200); uint p = 0; GetWindowThreadProcessId(h, ref p);
    return h == IntPtr.Zero ? "nenhuma" : t + " (" + System.Diagnostics.Process.GetProcessById((int)p).ProcessName + ")";
  }
  /// Onde o mouse está, a janela debaixo dele e a que tem o teclado: para o registro, quando algo não chega ao programa.
  public static string OndeEstou() {
    var p = new Ponto(); GetCursorPos(ref p);
    return "o mouse em " + p.X + "," + p.Y + ", sobre " + Nome(GetAncestor(WindowFromPoint(p), 2)) + "; o teclado em " + Nome(GetForegroundWindow());
  }
  /// O que está por cima do programa: outra janela com o teclado ou, com `ponto`, outra debaixo dele. Vazio quando não há nada.
  public static string PorCima(IntPtr programa, bool ponto, int x, int y) {
    var frente = GetForegroundWindow();
    if (GetAncestor(frente, 2) != programa) return "o teclado está em " + Nome(frente);
    var p = new Ponto(); p.X = x; p.Y = y; var ali = ponto ? GetAncestor(WindowFromPoint(p), 2) : programa;
    return ali == programa ? "" : "em " + x + "," + y + " está " + Nome(ali);
  }
  public static void Levar(int x, int y) { SetCursorPos(x - 6, y); Thread.Sleep(40); SetCursorPos(x, y); Thread.Sleep(40); }
  public static void Clicar(int x, int y) { Levar(x, y); mouse_event(2, 0, 0, 0, UIntPtr.Zero); Thread.Sleep(20); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
  /// Aperta num lugar, leva até o outro sem pressa, e solta (R27e-2): quem arrasta um arquivo.
  public static void Arrastar(int deX, int deY, int x, int y) {
    Levar(deX, deY); mouse_event(2, 0, 0, 0, UIntPtr.Zero); Thread.Sleep(300);
    // Pelo mouse_event (1), e não só pelo SetCursorPos: o arrastar do Windows espera o movimento chegar como entrada.
    for (var i = 1; i <= 25; i++) { SetCursorPos(deX + (x - deX) * i / 25, deY + (y - deY) * i / 25); mouse_event(1, i % 2 == 0 ? 1 : -1, 0, 0, UIntPtr.Zero); Thread.Sleep(30); }
    Thread.Sleep(500); mouse_event(4, 0, 0, 0, UIntPtr.Zero);
  }
  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint codigo, uint para);
  // O código da tecla no teclado (a varredura) vai junto, como num teclado de verdade: sem ele, a página recebe a tecla sem o `code`.
  static bool comVarredura = true;
  // As setas, o Home e o End têm um sinal a mais (1): sem ele, são as do teclado numérico com o NumLock desligado (R27a-2).
  static uint DeFora(int codigo) { return codigo >= 0x21 && codigo <= 0x28 || codigo == 0x2d || codigo == 0x2e ? 1u : 0u; }
  static void Tecla(int codigo, bool aperta) { keybd_event((byte)codigo, comVarredura ? (byte)MapVirtualKey((uint)codigo, 0) : (byte)0, (aperta ? 0u : 2u) | DeFora(codigo), UIntPtr.Zero); Thread.Sleep(30); }
  public static void Teclar(int[] codigos) { Teclar(codigos, true); }
  public static void Teclar(int[] codigos, bool varredura) {
    comVarredura = varredura;
    foreach (var c in codigos) Tecla(c, true);
    for (var i = codigos.Length - 1; i >= 0; i--) Tecla(codigos[i], false);
    comVarredura = true;
  }

  // R27a-2: escrever com outro teclado, como o ABNT2, tecla por tecla: o acento que espera a letra (^, ~) chega como num teclado de verdade.
  [StructLayout(LayoutKind.Sequential)] struct QuemTemOFoco { public int tamanho, sinais; public IntPtr ativa, foco, captura, menu, move, cursor; public Lados onde; }
  [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint linha, ref QuemTemOFoco q);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr LoadKeyboardLayout(string nome, uint sinais);
  [DllImport("user32.dll")] static extern IntPtr GetKeyboardLayout(uint linha);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr a, IntPtr b);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern short VkKeyScanEx(char c, IntPtr teclado);
  [DllImport("user32.dll")] static extern uint MapVirtualKeyEx(uint codigo, uint para, IntPtr teclado);
  static IntPtr teclado = IntPtr.Zero;
  /// Troca o teclado do programa, na janela que tem o foco (a do navegador de dentro). Devolve o que ficou nela.
  public static string Teclado(string nome) {
    teclado = LoadKeyboardLayout(nome, 1);
    var q = new QuemTemOFoco(); q.tamanho = Marshal.SizeOf(typeof(QuemTemOFoco)); GetGUIThreadInfo(0, ref q);
    foreach (var h in new[] { GetForegroundWindow(), q.foco }) PostMessage(h, 0x0050, IntPtr.Zero, teclado);
    Thread.Sleep(800);
    uint p = 0;
    return "o pedido " + teclado.ToString("x") + ", na frente " + GetKeyboardLayout(GetWindowThreadProcessId(GetForegroundWindow(), ref p)).ToString("x") + ", no foco " + GetKeyboardLayout(GetWindowThreadProcessId(q.foco, ref p)).ToString("x");
  }
  /// Escreve no teclado escolhido, sem parar: depois de um acento que espera (^ ou ~), vem direto a tecla seguinte.
  public static void Escrever(string texto) {
    for (var i = 0; i < texto.Length; i++) {
      var r = VkKeyScanEx(texto[i], teclado);
      if (r == -1) throw new Exception("este teclado não tem " + texto[i]);
      var mais = new[] { 1, 2, 4 }; var teclas = new[] { 0x10, 0x11, 0x12 };
      Func<int, uint> varredura = c => MapVirtualKeyEx((uint)c, 0, teclado);
      for (var k = 0; k < 3; k++) if ((r >> 8 & mais[k]) != 0) keybd_event((byte)teclas[k], (byte)varredura(teclas[k]), 0, UIntPtr.Zero);
      keybd_event((byte)(r & 0xff), (byte)varredura(r & 0xff), 0, UIntPtr.Zero); Thread.Sleep(15);
      keybd_event((byte)(r & 0xff), (byte)varredura(r & 0xff), 2, UIntPtr.Zero);
      for (var k = 2; k >= 0; k--) if ((r >> 8 & mais[k]) != 0) keybd_event((byte)teclas[k], (byte)varredura(teclas[k]), 2, UIntPtr.Zero);
      Thread.Sleep(25);
    }
  }
  public static void Roda(int x, int y, int passos, bool ctrl) {
    Levar(x, y);
    if (ctrl) Tecla(0x11, true);
    for (var i = 0; i < Math.Abs(passos); i++) { mouse_event(0x0800, 0, 0, passos > 0 ? 120 : -120, UIntPtr.Zero); Thread.Sleep(50); }
    if (ctrl) Tecla(0x11, false);
  }

  // POINTER_TOUCH_INFO: o `vazio` é o espaço que o Windows deixa no fim da primeira parte dela (POINTER_INFO).
  [StructLayout(LayoutKind.Sequential)] struct Dedo {
    public uint tipo, id, quadro, sinais; public IntPtr aparelho, janela; public Ponto lugar, lugarHi, cru, cruHi;
    public uint hora, historia; public int dado; public uint teclas; public ulong contador; public int botao, vazio;
    public uint sinaisDoToque, mascara; public Lados contato, contatoCru; public uint orientacao, pressao;
  }
  [DllImport("user32.dll", SetLastError = true)] static extern bool InitializeTouchInjection(uint quantos, uint modo);
  [DllImport("user32.dll", SetLastError = true)] static extern bool InjectTouchInput(uint quantos, [In] Dedo[] dedos);
  static bool? temToque;
  static bool Por(int[] xs, int y, uint sinais) {
    var d = new Dedo[xs.Length];
    for (var i = 0; i < xs.Length; i++) {
      d[i].tipo = 2; d[i].id = (uint)i; d[i].sinais = sinais; d[i].lugar = new Ponto { X = xs[i], Y = y };
      d[i].mascara = 7; d[i].contato = new Lados { E = xs[i] - 2, C = y - 2, D = xs[i] + 2, B = y + 2 }; d[i].orientacao = 90; d[i].pressao = 512;
    }
    return InjectTouchInput((uint)xs.Length, d);
  }
  const uint DESCE = 0x10006, ANDA = 0x20006, SOBE = 0x40000;
  /// Um ou dois dedos (com `de` acima de zero, separados por essa distância), que vão até a outra distância e andam `descer` px. Devolve
  /// "" ou o porquê de este Windows não aceitar dedos de mentira.
  public static string Tocar(int x, int y, int de, int ate, int descer, int passos) {
    temToque = temToque ?? InitializeTouchInjection(2, 3);
    if (temToque == false) return "InitializeTouchInjection " + Marshal.GetLastWin32Error();
    Func<double, int[]> em = t => de == 0 ? new[] { x } : new[] { (int)(x - (de + (ate - de) * t) / 2), (int)(x + (de + (ate - de) * t) / 2) };
    if (!Por(em(0), y, DESCE)) return "InjectTouchInput " + Marshal.GetLastWin32Error();
    for (var i = 1; i <= passos; i++) { Thread.Sleep(16); if (!Por(em((double)i / passos), y + descer * i / passos, ANDA)) return "InjectTouchInput " + Marshal.GetLastWin32Error(); }
    Thread.Sleep(30);
    Por(em(1), y + descer, SOBE);
    return "";
  }

  // POINTER_TYPE_INFO: o tipo e, dentro, o mesmo dedo da tela de toque.
  [StructLayout(LayoutKind.Sequential)] struct DedoNoTouchpad { public uint tipo; public Dedo dedo; }
  [StructLayout(LayoutKind.Sequential)] struct Aparelho { public uint tipo, quantos, retorno; public IntPtr monitor; public uint largura, altura, opcoes; }
  [DllImport("user32.dll", SetLastError = true)] static extern IntPtr CreateSyntheticPointerDevice2(ref Aparelho a);
  [DllImport("user32.dll", SetLastError = true, EntryPoint = "#2690")] static extern IntPtr CriarPeloNumero(ref Aparelho a);
  [DllImport("user32.dll", SetLastError = true)] static extern bool InjectSyntheticPointerInput(IntPtr aparelho, [In] DedoNoTouchpad[] dedos, uint quantos);
  static IntPtr touchpad = IntPtr.Zero;
  static string CriarOTouchpad() {
    // 10 por 6 cm, em centésimos de milímetro.
    var a = new Aparelho { tipo = 5, quantos = 5, retorno = 3, largura = 10000, altura = 6000, opcoes = 1 };
    try { touchpad = CreateSyntheticPointerDevice2(ref a); }
    catch (EntryPointNotFoundException) {
      try { touchpad = CriarPeloNumero(ref a); } catch (EntryPointNotFoundException) { return "sem CreateSyntheticPointerDevice2"; }
    }
    return touchpad == IntPtr.Zero ? "CreateSyntheticPointerDevice2 " + Marshal.GetLastWin32Error() : "";
  }
  const uint NO_TOUCHPAD = 0x4006, FORA_DO_TOUCHPAD = 0x4000;
  /// Dois dedos no touchpad, com o ponteiro em (x, y): vão da distância `de` até a outra e andam `descer`, em centésimos de milímetro.
  /// Devolve "" ou o porquê de este Windows não aceitar um touchpad de mentira.
  public static string NoTouchpad(int x, int y, int de, int ate, int descer, int passos) {
    // O Windows leva um tempo para reconhecer o aparelho novo: o primeiro gesto, logo depois, se perderia.
    if (touchpad == IntPtr.Zero) { var erro = CriarOTouchpad(); if (erro != "") return erro; Thread.Sleep(3000); }
    Levar(x, y);
    var d = new DedoNoTouchpad[2];
    uint hora = 1;
    Func<double, uint, bool> por = (t, sinais) => {
      for (var i = 0; i < 2; i++) {
        d[i].tipo = 5; d[i].dedo.id = (uint)i; d[i].dedo.sinais = sinais; d[i].dedo.hora = hora;
        d[i].dedo.lugarHi = new Ponto { X = (int)(5000 + (i == 0 ? -1 : 1) * (de + (ate - de) * t) / 2), Y = (int)(3000 - descer / 2 + descer * t) };
      }
      hora += 10;
      return InjectSyntheticPointerInput(touchpad, d, 2);
    };
    if (!por(0, NO_TOUCHPAD)) return "InjectSyntheticPointerInput " + Marshal.GetLastWin32Error();
    for (var i = 1; i <= passos; i++) { Thread.Sleep(10); if (!por((double)i / passos, NO_TOUCHPAD)) return "InjectSyntheticPointerInput " + Marshal.GetLastWin32Error(); }
    Thread.Sleep(10);
    por(1, FORA_DO_TOUCHPAD);
    return "";
  }
}
'@
function Foto($caminho) {
  $a = [Windows.Forms.Screen]::PrimaryScreen.Bounds
  $b = [Drawing.Bitmap]::new($a.Width, $a.Height)
  $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($a.Location, [Drawing.Point]::Empty, $a.Size); $g.Dispose()
  $b.Save($caminho); $b.Dispose()
}
# Um Windows recém-instalado mostra coisas dele por cima no meio da prova (no Windows 11 do GitHub, as
# boas-vindas da conta Microsoft e um terminal do WSL), e nada do que as mãos fazem chega ao programa. Antes de cada gesto, o que estiver por cima sai, e fica dito no registro.
function Livrar($o) {
  $janela = (Get-Process -Id $o.processo).MainWindowHandle
  $visto = ""
  for ($i = 0; $i -lt 60; $i++) {
    $porCima = [Maos]::PorCima($janela, ($null -ne $o.x), [int]$o.x, [int]$o.y)
    if (-not $porCima) { return }
    if ($porCima -ne $visto) { [Console]::Error.WriteLine("   POR CIMA do programa, antes de $($o.ordem): $porCima"); $visto = $porCima }
    if ($porCima.StartsWith("o teclado")) {
      Get-Process WWAHost -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
      # O Esc fecha o menu Iniciar; vai para a janela de cima, e não para o programa.
      if ([Maos]::PorCima($janela, $false, 0, 0)) { [Maos]::Teclar(@(0x1b)) }
      [Maos]::Janela($janela) | Out-Null
    }
    Start-Sleep -Milliseconds 500
  }
  throw "há algo por cima do programa há 30 s: $porCima"
}
function Fazer($o) {
  if ($o.ordem -in "clicar", "teclar", "teclado", "escrever", "roda", "tocar", "touchpad") { Livrar $o }
  switch ($o.ordem) {
    "documentos" { return [Environment]::GetFolderPath("MyDocuments") }
    "janela" { return [Maos]::Janela((Get-Process -Id $o.processo).MainWindowHandle) }
    "onde" { return [Maos]::OndeEstou() }
    # Quem está por cima agora, sem teclar nada; se houver alguém, sai antes da resposta.
    "livrar" {
      $quem = [Maos]::PorCima((Get-Process -Id $o.processo).MainWindowHandle, $false, 0, 0)
      if ($quem) { Livrar $o }
      return "$quem"
    }
    "miniatura" {
      # A tela pequena, em texto, para o registro.
      $a = [Windows.Forms.Screen]::PrimaryScreen.Bounds
      $b = [Drawing.Bitmap]::new($a.Width, $a.Height); $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($a.Location, [Drawing.Point]::Empty, $a.Size); $g.Dispose()
      $p = [Drawing.Bitmap]::new($b, 800, [int](800 * $a.Height / $a.Width)); $m = [IO.MemoryStream]::new(); $p.Save($m, [Drawing.Imaging.ImageFormat]::Jpeg)
      return [Convert]::ToBase64String($m.ToArray())
    }
    "clicar" { [Maos]::Clicar($o.x, $o.y); return $true }
    "arrastar" { [Maos]::Arrastar($o.deX, $o.deY, $o.x, $o.y); return $true }
    # Um arquivo copiado no Explorador de Arquivos, para colar.
    "copiar-arquivo" {
      $lista = [Collections.Specialized.StringCollection]::new(); [void]$lista.Add($o.caminho)
      [Windows.Forms.Clipboard]::SetFileDropList($lista); return $true
    }
    "teclar" { [Maos]::Teclar([int[]]$o.codigos, -not $o.semVarredura); return $true }
    "teclado" { return [Maos]::Teclado($o.nome) }
    "escrever" { [Maos]::Escrever($o.texto); return $true }
    "roda" { [Maos]::Roda($o.x, $o.y, $o.passos, $o.ctrl); return $true }
    "tocar" { return [Maos]::Tocar($o.x, $o.y, $o.de, $o.ate, $o.descer, $o.passos) }
    "touchpad" { return [Maos]::NoTouchpad($o.x, $o.y, $o.de, $o.ate, $o.descer, $o.passos) }
    "foto" { Foto $o.caminho; return $true }
    # O X da janela, como a pessoa fecha.
    "fechar" { return (Get-Process -Id $o.processo).CloseMainWindow() }
  }
  throw "ordem desconhecida: $($o.ordem)"
}
[Maos]::Preparar()
[Console]::Out.WriteLine('"pronto"')
while ($null -ne ($linha = $entrada.ReadLine())) {
  try { $r = Fazer ($linha | ConvertFrom-Json); [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 5 -InputObject $r)) }
  catch { [Console]::Out.WriteLine((ConvertTo-Json -Compress -InputObject @{ erro = "$_ ($($_.InvocationInfo.PositionMessage))" })) }
}
