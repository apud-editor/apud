; O que o instalador do Apud faz além do que o Tauri já faz (R9d, W25).
;
; O Tauri registra o .apud como "Trabalho do Apud" (bundle > fileAssociations, no tauri.conf.json), com o ícone do
; programa. Aqui o .apud ganha o ícone próprio (a folha com o favo, src-tauri/icons/trabalho-do-apud.ico, que o
; instalador põe ao lado do programa), e o Explorador fica sabendo da mudança na hora.
; A chave "Apud.Trabalho" é a do "name" da associação no tauri.conf.json: se um mudar, o outro muda junto.
; Ao desinstalar, o Tauri apaga a chave inteira (com este ícone).

; O nome antigo (R12a). O programa se chamava "Apud", e o instalador do Tauri usa o nome na pasta, nos atalhos e na
; chave de desinstalação: sem isto, o Windows ficaria com os dois programas lado a lado. Antes de copiar o programa
; novo (e antes de ele escrever a associação do .apud, que o desinstalador antigo apaga), roda o desinstalador antigo
; em silêncio. Só a chave "Uninstall\Apud" é olhada. Sem /UPDATE (os atalhos antigos saem) e sem a caixa de apagar os
; dados (que só existe na tela): os trabalhos, a biblioteca e as preferências ficam.
; "_?=" faz o desinstalador rodar no lugar, e o ExecWait espera terminar; em troca, sobram o uninstall.exe e a pasta,
; apagados aqui (RMDir sem /r: só sai pasta vazia). Se não der certo, a instalação nova continua sem reclamar.
!define CHAVE_DO_NOME_ANTIGO "Software\Microsoft\Windows\CurrentVersion\Uninstall\Apud"

!macro NSIS_HOOK_PREINSTALL
  Push $R7
  Push $R8
  Push $R9
  ReadRegStr $R7 SHCTX "${CHAVE_DO_NOME_ANTIGO}" "InstallLocation"
  ; o valor vem entre aspas
  StrCpy $R8 $R7 1
  ${If} $R8 == '"'
    StrCpy $R7 $R7 -1 1
  ${EndIf}
  ${If} $R7 != ""
  ${AndIf} $R7 != $INSTDIR
  ${AndIf} ${FileExists} "$R7\uninstall.exe"
    ; Com o Apud antigo aberto, a pessoa é avisada, como ao instalar por cima.
    !insertmacro CheckIfAppIsRunning "$R7\${MAINBINARYNAME}.exe" "Apud"
    ClearErrors
    ExecWait '"$R7\uninstall.exe" /S _?=$R7' $R9
    ${IfNot} ${Errors}
    ${AndIf} $R9 = 0
      Delete "$R7\uninstall.exe"
      RMDir "$R7"
    ${EndIf}
    ClearErrors
  ${EndIf}
  Pop $R9
  Pop $R8
  Pop $R7
!macroend

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr SHCTX "Software\Classes\Apud.Trabalho\DefaultIcon" "" "$INSTDIR\trabalho-do-apud.ico"
  System::Call "shell32::SHChangeNotify(i,i,i,i) (0x08000000, 0x1000, 0, 0)"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  System::Call "shell32::SHChangeNotify(i,i,i,i) (0x08000000, 0x1000, 0, 0)"
!macroend
