# As mãos da prova de importar e exportar as anotações (R15f), no Windows: quem a conduz é scripts/prova-das-anotacoes.mjs.
# Responde às janelas "Abrir" e "Salvar como" do próprio Windows, prende um arquivo como um antivírus prenderia, e confere um .docx
# com o conferidor da Microsoft (o Open XML SDK, licença MIT, baixado só para a prova).
# Lê uma ordem por linha, em JSON, e responde com uma linha. Pede o PowerShell 7 (pwsh).
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$entrada = [IO.StreamReader]::new([Console]::OpenStandardInput(), [Text.UTF8Encoding]::new($false))
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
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
  /// A janela "Abrir" ou "Salvar como" do programa, ou zero.
  public static IntPtr DeArquivo(uint processo) {
    var achada = IntPtr.Zero;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p != processo || !IsWindowVisible(h)) return true;
      var s = new StringBuilder(64); GetClassName(h, s, 64);
      if (s.ToString() != "#32770") return true;
      achada = h; return false;
    }, IntPtr.Zero);
    return achada;
  }
}
'@
$desc = [Windows.Automation.TreeScope]::Descendants
function PorCodigo($raiz, [string[]]$codigos, $tipo) {
  foreach ($c in $codigos) {
    $e = $raiz.FindFirst($desc, [Windows.Automation.AndCondition]::new(
      [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::AutomationIdProperty, $c),
      [Windows.Automation.PropertyCondition]::new([Windows.Automation.AutomationElement]::ControlTypeProperty, $tipo)))
    if ($e) { return $e }
  }
}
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
      $janela = [Windows.Automation.AutomationElement]::FromHandle($h)
      # 1001 é o campo do nome em "Salvar como", e 1148, em "Abrir".
      $campo = Esperar "o campo do nome" { PorCodigo $janela @("1001", "1148") ([Windows.Automation.ControlType]::Edit) }
      $valor = $campo.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern)
      Start-Sleep -Milliseconds 300
      $r = @{ titulo = $janela.Current.Name; sugerido = $valor.Current.Value }
      $valor.SetValue($o.caminho)
      Start-Sleep -Milliseconds 200
      if ($o.foto) { Foto $o.foto }
      $botao = PorCodigo $janela @("1") ([Windows.Automation.ControlType]::Button)
      $botao.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
      [void](Esperar "a janela do Windows fechar" { -not [Janelas]::IsWindow($h) })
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
