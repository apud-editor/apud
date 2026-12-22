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
if ($script:falhas -gt 0) { Write-Host "`n$($script:falhas) conferência(s) falharam."; exit 1 }
Write-Host "`nTudo certo."
