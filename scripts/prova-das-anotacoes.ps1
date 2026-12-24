# As mãos da prova de importar e exportar as anotações (R15f), no Windows: quem a conduz é scripts/prova-das-anotacoes.mjs.
# Responde às janelas "Abrir" e "Salvar como" do próprio Windows, prende um arquivo como um antivírus prenderia, e confere um .docx
# com o conferidor da Microsoft (o Open XML SDK, licença MIT, baixado só para a prova).
# Lê uma ordem por linha, em JSON, e responde com uma linha. Pede o PowerShell 7 (pwsh).
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$entrada = [IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.UTF8Encoding]::new($false))
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class Janelas {
  delegate bool Cada(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Cada c, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, Cada c, IntPtr l);
  [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr a, IntPtr b);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Lados r);
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, uint x, uint y, uint d, UIntPtr e);
  [DllImport("user32.dll")] static extern uint SendInput(uint n, Tecla[] t, int tamanho);
  struct Lados { public int E, C, D, B; }
  [StructLayout(LayoutKind.Explicit, Size = 40)] struct Tecla {
    [FieldOffset(0)] public uint Tipo; [FieldOffset(8)] public ushort Codigo; [FieldOffset(10)] public ushort Letra; [FieldOffset(12)] public uint Sinais;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr a, StringBuilder b);
  static string Classe(IntPtr h) { var s = new StringBuilder(64); GetClassName(h, s, 64); return s.ToString(); }
  public static string Texto(IntPtr h) { var s = new StringBuilder(4096); SendMessage(h, 0x000D, (IntPtr)4096, s); return s.ToString(); }
  static void Apertar(ushort codigo, ushort letra, uint sinais) {
    SendInput(1, new[] { new Tecla { Tipo = 1, Codigo = codigo, Letra = letra, Sinais = sinais } }, Marshal.SizeOf(typeof(Tecla)));
  }
  /// Clica no campo, marca tudo e digita, como a pessoa: trocar o texto do campo por fora não vale em "Salvar como", que grava com o nome sugerido.
  public static void Digitar(IntPtr janela, IntPtr campo, string texto) {
    SetForegroundWindow(janela);
    Lados r; GetWindowRect(campo, out r);
    SetCursorPos((r.E + r.D) / 2, (r.C + r.B) / 2);
    mouse_event(2, 0, 0, 0, UIntPtr.Zero); mouse_event(4, 0, 0, 0, UIntPtr.Zero);
    System.Threading.Thread.Sleep(150);
    Apertar(0x11, 0, 0); Apertar(0x41, 0, 0); Apertar(0x41, 0, 2); Apertar(0x11, 0, 2);
    System.Threading.Thread.Sleep(50);
    foreach (var c in texto) { Apertar(0, c, 4); Apertar(0, c, 6); }
  }
  /// O campo do nome, ou zero: 1001 em "Salvar como"; em "Abrir", a letra mora dentro da lista 1148.
  public static IntPtr CampoDoNome(IntPtr janela) {
    var achado = IntPtr.Zero;
    EnumChildWindows(janela, (h, l) => {
      if (Classe(h) != "Edit" || !IsWindowVisible(h)) return true;
      for (var x = h; x != IntPtr.Zero && x != janela; x = GetParent(x)) {
        var c = GetDlgCtrlID(x);
        if (c == 1001 && x == h || c == 1148) { achado = h; return false; }
      }
      return true;
    }, IntPtr.Zero);
    return achado;
  }
  /// Clica no botão de confirmar, que é sempre o 1.
  public static bool Confirmar(IntPtr janela) {
    var botao = IntPtr.Zero;
    EnumChildWindows(janela, (h, l) => {
      if (Classe(h) != "Button" || GetDlgCtrlID(h) != 1) return true;
      botao = h; return false;
    }, IntPtr.Zero);
    if (botao == IntPtr.Zero) return false;
    SetForegroundWindow(janela);
    return PostMessage(botao, 0x00F5, IntPtr.Zero, IntPtr.Zero);
  }
  /// As peças da janela, para o registro quando algo não é achado.
  public static string Pecas(IntPtr janela) {
    var s = new StringBuilder(Classe(janela) + " \"" + Texto(janela) + "\"");
    EnumChildWindows(janela, (h, l) => {
      s.Append(" | " + Classe(h) + " " + GetDlgCtrlID(h) + (IsWindowVisible(h) ? "" : " (escondida)") + " \"" + Texto(h) + "\"");
      return s.Length < 5000;
    }, IntPtr.Zero);
    return s.ToString();
  }
  /// A janela "Abrir" ou "Salvar como" do programa, ou zero.
  public static IntPtr DeArquivo(uint processo) {
    var achada = IntPtr.Zero;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p != processo || !IsWindowVisible(h)) return true;
      if (Classe(h) != "#32770") return true;
      achada = h; return false;
    }, IntPtr.Zero);
    return achada;
  }
}
'@
function Esperar($oQue, $f, $ms = 20000) {
  $fim = [DateTime]::Now.AddMilliseconds($ms)
  while ($true) { $v = & $f; if ($v) { return $v }; if ([DateTime]::Now -gt $fim) { throw "nao aconteceu a tempo: $oQue" }; Start-Sleep -Milliseconds 100 }
}
$preso = $null

function Fazer($o) {
  switch ($o.ordem) {
    "documentos" { return [Environment]::GetFolderPath("MyDocuments") }
    # Escreve o caminho na janela do Windows e a confirma. Devolve o título dela e o nome que ela sugeria.
    "arquivo" {
      $h = Esperar "a janela do Windows abrir" { $x = [Janelas]::DeArquivo($o.processo); if ($x -ne [IntPtr]::Zero) { $x } }
      try {
        $campo = Esperar "o campo do nome" { $x = [Janelas]::CampoDoNome($h); if ($x -ne [IntPtr]::Zero) { $x } }
        # A janela ainda se arruma depois de aparecer: o nome sugerido chega por último.
        Start-Sleep -Milliseconds 800
        $r = @{ titulo = [Janelas]::Texto($h); sugerido = [Janelas]::Texto($campo) }
        [void](Esperar "o nome entrar no campo" { [Janelas]::Digitar($h, $campo, $o.caminho); Start-Sleep -Milliseconds 700; [Janelas]::Texto($campo) -eq $o.caminho })
        if ($o.foto) { Foto $o.foto }
        if (-not [Janelas]::Confirmar($h)) { throw "nao achei o botao de confirmar" }
        [void](Esperar "a janela do Windows fechar" { -not [Janelas]::IsWindow($h) })
      } catch { throw "$_ [$([Janelas]::Pecas($h))]" }
      return $r
    }
    "prender" { $script:preso = [IO.File]::Open($o.caminho, "Open", "Read", "None"); return $true }
    "soltar" { $script:preso.Close(); return $true }
    "foto" { Foto $o.caminho; return $true }
    # O X da janela, como a pessoa fecha.
    "fechar" { return (Get-Process -Id $o.processo).CloseMainWindow() }
    "docx" {
      foreach ($d in "DocumentFormat.OpenXml.Framework", "DocumentFormat.OpenXml") { Add-Type -Path (Join-Path $o.conferidor "$d.dll") }
      $doc = [DocumentFormat.OpenXml.Packaging.WordprocessingDocument]::Open($o.caminho, $false)
      try {
        $erros = [DocumentFormat.OpenXml.Validation.OpenXmlValidator]::new([DocumentFormat.OpenXml.FileFormatVersions]::Microsoft365).Validate($doc)
        return , @($erros | Select-Object -First 10 | ForEach-Object { "$($_.Path.XPath): $($_.Description)" })
      } finally { $doc.Dispose() }
    }
  }
  throw "ordem desconhecida: $($o.ordem)"
}
function Foto($caminho) {
  $a = [Windows.Forms.Screen]::PrimaryScreen.Bounds
  $b = [Drawing.Bitmap]::new($a.Width, $a.Height)
  $g = [Drawing.Graphics]::FromImage($b); $g.CopyFromScreen($a.Location, [Drawing.Point]::Empty, $a.Size); $g.Dispose()
  $b.Save($caminho); $b.Dispose()
}

[Console]::Out.WriteLine('"pronto"')
while ($null -ne ($linha = $entrada.ReadLine())) {
  try { $r = Fazer ($linha | ConvertFrom-Json); [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 5 -InputObject $r)) }
  catch { [Console]::Out.WriteLine((ConvertTo-Json -Compress -InputObject @{ erro = "$_ ($($_.InvocationInfo.PositionMessage))" })) }
}
