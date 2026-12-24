# A prova do instalador (R12a): quem tem o "Apud" instalado e instala o "Apud Editor" fica com um programa só, e os
# arquivos não são tocados. Roda no check "Instalador Windows", num Windows de verdade, em cada pull request.
# ATENÇÃO: instala e desinstala programas. Não rode no computador de ninguém.
#
# Uso: pwsh scripts/prova-do-instalador.ps1
$ErrorActionPreference = "Stop"

# O último instalador publicado com o nome antigo (a R10f, main em 06f5175). A tag é fixa de propósito.
$URL_DO_ANTIGO = "https://github.com/apud-editor/apud/releases/download/teste-601/Apud_0.0.1_x64-setup.exe"
$CHAVES = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
          "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*",
          "HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
$PASTA_NOVA = Join-Path $env:LOCALAPPDATA "Apud Editor"
$PASTA_ANTIGA = Join-Path $env:LOCALAPPDATA "Apud"
$MENU = [Environment]::GetFolderPath("Programs")
$MESA = [Environment]::GetFolderPath("Desktop")

$script:falhas = 0
function Conferir([string]$oQue, [bool]$certo) {
  if ($certo) { Write-Host "  ok      $oQue" } else { Write-Host "  FALHOU  $oQue"; $script:falhas++ }
}
function Instalados() {
  @(Get-ItemProperty $CHAVES -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like "Apud*" } | ForEach-Object { $_.DisplayName })
}
function Instalar([string]$instalador) {
  Write-Host "`n== Instalando em silêncio: $instalador"
  $p = Start-Process -FilePath $instalador -ArgumentList "/S" -Wait -PassThru
  Conferir "o instalador terminou sem erro (código $($p.ExitCode))" ($p.ExitCode -eq 0)
}
function Padrao([string]$chave) { (Get-ItemProperty -LiteralPath "HKCU:\Software\Classes\$chave" -ErrorAction SilentlyContinue)."(default)" }

$novo = @(Get-ChildItem "src-tauri/target/release/bundle/nsis/*.exe")
if ($novo.Count -ne 1) { throw "esperava um instalador novo, achei $($novo.Count)" }
$instaladorAntigo = Join-Path $env:RUNNER_TEMP "apud-antigo.exe"
Invoke-WebRequest -Uri $URL_DO_ANTIGO -OutFile $instaladorAntigo

Instalar $instaladorAntigo
Conferir "o antigo está instalado, sozinho (sem isto a prova não prova nada)" (((Instalados) -join ",") -ceq "Apud")
Conferir "com a pasta e o atalho dele" ((Test-Path -LiteralPath $PASTA_ANTIGA) -and (Test-Path -LiteralPath (Join-Path $MENU "Apud.lnk")))

Write-Host "`n== Criando os arquivos da pessoa"
$seus = @(
  (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "Apud\prova-do-instalador.apud"),
  (Join-Path $env:LOCALAPPDATA "app.apud.editor\prova-do-instalador.txt")
)
foreach ($a in $seus) {
  New-Item -ItemType Directory -Force (Split-Path $a) | Out-Null
  Set-Content -LiteralPath $a -Value "não mexa: $a"
}
# O arquivo que liga as versões de teste (R12c), criado com o comando do guia: ele sobrevive às atualizações.
New-Item "$env:APPDATA\app.apud.editor\receber-testes" -Force | Out-Null
$seus += "$env:APPDATA\app.apud.editor\receber-testes"
$antes = @{}
foreach ($a in $seus) { $antes[$a] = (Get-FileHash -LiteralPath $a).Hash }

# A versão que a receita pôs (0.1.N, R12c): o instalador, o programa e o Windows dizem o mesmo número.
$versaoNova = (Get-Content -Raw "src-tauri/tauri.conf.json" | ConvertFrom-Json).version
function ConferirAVersao() {
  $doWindows = (Get-ItemProperty $CHAVES -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -ceq "Apud Editor" }).DisplayVersion
  $doPrograma = (Get-Item -LiteralPath (Join-Path $PASTA_NOVA "apud.exe")).VersionInfo.ProductVersion
  Conferir "a versão é a $versaoNova no instalador, no Windows ($doWindows) e no programa ($doPrograma)" ($novo[0].Name -like "*_$($versaoNova)_*" -and $doWindows -ceq $versaoNova -and $doPrograma -ceq $versaoNova)
}

function ConferirOEstado() {
  ConferirAVersao
  $lista = @(Instalados)
  Conferir "uma entrada só em 'Aplicativos instalados', a 'Apud Editor' (achei: $($lista -join ', '))" ($lista.Count -eq 1 -and $lista[0] -ceq "Apud Editor")
  Conferir "a pasta do programa antigo saiu" (-not (Test-Path -LiteralPath $PASTA_ANTIGA))
  Conferir "o atalho antigo saiu do menu Iniciar" (-not (Test-Path -LiteralPath (Join-Path $MENU "Apud.lnk")))
  Conferir "o atalho antigo saiu da área de trabalho" (-not (Test-Path -LiteralPath (Join-Path $MESA "Apud.lnk")))
  Conferir "o atalho novo está no menu Iniciar" (Test-Path -LiteralPath (Join-Path $MENU "Apud Editor.lnk"))
  Conferir "o programa novo está na pasta dele" (Test-Path -LiteralPath (Join-Path $PASTA_NOVA "apud.exe"))
  Conferir ".apud está ligado a Apud.Trabalho" ((Padrao ".apud") -ceq "Apud.Trabalho")
  Conferir "o tipo se chama 'Trabalho do Apud Editor'" ((Padrao "Apud.Trabalho") -ceq "Trabalho do Apud Editor")
  Conferir "o .apud abre no programa novo ($(Padrao 'Apud.Trabalho\shell\open\command'))" ((Padrao "Apud.Trabalho\shell\open\command") -like "*$PASTA_NOVA\apud.exe*")
  $icone = Padrao "Apud.Trabalho\DefaultIcon"
  Conferir "o .apud tem o ícone próprio ($icone)" ($icone -ceq (Join-Path $PASTA_NOVA "trabalho-do-apud.ico") -and (Test-Path -LiteralPath $icone))
  foreach ($a in $seus) {
    Conferir "intacto: $a" ((Test-Path -LiteralPath $a) -and (Get-FileHash -LiteralPath $a).Hash -eq $antes[$a])
  }
}

Instalar $novo[0].FullName
ConferirOEstado

Write-Host "`n== O novo por cima dele mesmo (e já sem o antigo)"
Instalar $novo[0].FullName
ConferirOEstado

foreach ($a in $seus) { Remove-Item -LiteralPath $a }

# A janela só aparece pronta (R18b): escondida até a tela estar desenhada, já maximizada e na cor do tema, em no máximo 2 s.
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class DaTela {
  public struct Lados { public int E, C, D, B; }
  [StructLayout(LayoutKind.Sequential)] public struct Lugar { public int Tamanho, Sinais, Mostra, MinX, MinY, MaxX, MaxY; public Lados Solta; }
  delegate bool Cada(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Cada c, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out Lados r);
  [DllImport("user32.dll")] static extern bool GetWindowPlacement(IntPtr h, ref Lugar l);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  /// A janela grande do programa, se já existe (e, com `aVista`, se já se vê); senão, zero.
  public static IntPtr Achar(int processo, bool aVista) {
    var achada = IntPtr.Zero;
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p == processo && (!aVista || IsWindowVisible(h)) && Medir(h).D - Medir(h).E > 300) achada = h; return achada == IntPtr.Zero; }, IntPtr.Zero);
    return achada;
  }
  public static Lados Medir(IntPtr h) { Lados r; GetWindowRect(h, out r); return r; }
  public static Lugar Como(IntPtr h) { var l = new Lugar(); l.Tamanho = Marshal.SizeOf(typeof(Lugar)); GetWindowPlacement(h, ref l); return l; }
}
'@
$tela = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$ponto = New-Object System.Drawing.Bitmap 1, 1
$pincel = [System.Drawing.Graphics]::FromImage($ponto)
# Um lugar da tela em que o programa só tem o fundo: a margem da esquerda, no meio da altura.
function Fundo() {
  $pincel.CopyFromScreen($tela.X + 6, $tela.Y + [int]($tela.Height / 2), 0, 0, $ponto.Size)
  $c = $ponto.GetPixel(0, 0)
  "$($c.R),$($c.G),$($c.B)"
}
$TEMAS = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"
foreach ($tema in @(@{ nome = "claro"; claro = 1 }, @{ nome = "escuro"; claro = 0 })) {
  Write-Host "`n== Abrindo o programa no tema $($tema.nome)"
  New-Item -Path $TEMAS -Force -ErrorAction SilentlyContinue | Out-Null
  Set-ItemProperty -Path $TEMAS -Name AppsUseLightTheme -Value $tema.claro -Type DWord
  $relogio = [Diagnostics.Stopwatch]::StartNew()
  $programa = Start-Process -FilePath (Join-Path $PASTA_NOVA "apud.exe") -PassThru
  $h = [IntPtr]::Zero
  $existe = -1
  while ($h -eq [IntPtr]::Zero -and $relogio.ElapsedMilliseconds -lt 20000) {
    Start-Sleep -Milliseconds 5
    if ($existe -lt 0 -and [DaTela]::Achar($programa.Id, $false) -ne [IntPtr]::Zero) { $existe = $relogio.ElapsedMilliseconds }
    $h = [DaTela]::Achar($programa.Id, $true)
  }
  $quando = $relogio.ElapsedMilliseconds
  $como = [DaTela]::Como($h)
  $cores = @()
  while ($relogio.ElapsedMilliseconds -lt $quando + 1500) { $cores += Fundo; Start-Sleep -Milliseconds 5 }
  Conferir "a janela apareceu ($quando ms depois de pedir; existia, escondida, aos $existe ms)" ($h -ne [IntPtr]::Zero)
  # A primeira vez depois de instalar espera o Windows preparar o navegador de dentro do programa (WebView2): só a segunda diz o de sempre.
  if (-not $tema.claro) { Conferir "ficou escondida menos de 2,5 s" (($quando - $existe) -lt 2500) }
  Conferir "já maximizada (mostra $($como.Mostra))" ($como.Mostra -eq 3)
  $r = [DaTela]::Medir($h)
  Conferir "do tamanho da tela livre ($($r.D - $r.E) x $($r.B - $r.C), a tela tem $($tela.Width) x $($tela.Height))" ([Math]::Abs(($r.D - $r.E) - $tela.Width) -le 24 -and [Math]::Abs(($r.B - $r.C) - $tela.Height) -le 24)
  $solta = [DaTela]::Como($h).Solta
  Conferir "solta, ela volta ao tamanho de sempre ($($solta.D - $solta.E) x $($solta.B - $solta.C))" (($solta.D - $solta.E) -lt 1400 -and ($solta.B - $solta.C) -lt 1000)
  Conferir "com o teclado nela" ([DaTela]::GetForegroundWindow() -eq $h)
  # O Windows a faz aparecer aos poucos: no caminho, só se vê a mesma claridade ou o que estava atrás; nunca um clarão branco no escuro.
  $fim = $cores[-1]
  $outras = @($cores | Select-Object -Unique)
  Write-Host "  o fundo: $($outras -join ' → ')"
  if ($tema.claro) { Conferir "acaba no claro ($fim)" ([int]($fim.Split(",")[0]) -gt 240) }
  else { Conferir "acaba no escuro ($fim), sem um clarão" ([int]($fim.Split(",")[0]) -lt 60 -and @($cores | Where-Object { [int]($_.Split(",")[0]) -gt 200 }).Count -eq 0) }
  Stop-Process -Id $programa.Id -Force
  Start-Sleep -Seconds 2
}

if ($script:falhas -gt 0) { Write-Host "`n$($script:falhas) conferência(s) falharam."; exit 1 }
Write-Host "`nTudo certo."
