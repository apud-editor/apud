# O arquivo que se arrasta na prova das figuras em PDF (R27e-2), no Windows: quem a conduz é scripts/prova-das-figuras.mjs.
# Mostra um quadradinho em (x, y), por cima de tudo. Quem aperta o mouse nele começa a arrastar o arquivo, como do Explorador de
# Arquivos: para o programa, é o mesmo arrastar do Windows. Escreve "pronto" quando aparece e, no fim, o que o programa fez com ele.
param([int]$x, [int]$y, [string]$arquivo)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$quadro = [Windows.Forms.Form]::new()
$quadro.FormBorderStyle = "None"; $quadro.StartPosition = "Manual"; $quadro.ShowInTaskbar = $false; $quadro.TopMost = $true
$quadro.Bounds = [Drawing.Rectangle]::new($x, $y, 40, 40); $quadro.BackColor = [Drawing.Color]::Red
$quadro.Add_Shown({ $quadro.Bounds = [Drawing.Rectangle]::new($x, $y, 40, 40); [Console]::Out.WriteLine("pronto"); [Console]::Out.Flush() })
$quadro.Add_MouseDown({
  $dados = [Windows.Forms.DataObject]::new([Windows.Forms.DataFormats]::FileDrop, [string[]]@($arquivo))
  $feito = $quadro.DoDragDrop($dados, [Windows.Forms.DragDropEffects]::Copy)
  [Console]::Out.WriteLine("$feito"); [Console]::Out.Flush()
  $quadro.Close()
})
[Windows.Forms.Application]::Run($quadro)
