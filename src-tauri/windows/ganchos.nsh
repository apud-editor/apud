; O que o instalador do Apud faz além do que o Tauri já faz (R9d, W25).
;
; O Tauri registra o .apud como "Trabalho do Apud" (bundle > fileAssociations, no tauri.conf.json), com o ícone do
; programa. Aqui o .apud ganha o ícone próprio (a folha com o favo, src-tauri/icons/trabalho-do-apud.ico, que o
; instalador põe ao lado do Apud.exe), e o Explorador fica sabendo da mudança na hora.
; A chave "Apud.Trabalho" é a do "name" da associação no tauri.conf.json: se um mudar, o outro muda junto.
; Ao desinstalar, o Tauri apaga a chave inteira (com este ícone).

!macro NSIS_HOOK_POSTINSTALL
  WriteRegStr SHCTX "Software\Classes\Apud.Trabalho\DefaultIcon" "" "$INSTDIR\trabalho-do-apud.ico"
  System::Call "shell32::SHChangeNotify(i,i,i,i) (0x08000000, 0x1000, 0, 0)"
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  System::Call "shell32::SHChangeNotify(i,i,i,i) (0x08000000, 0x1000, 0, 0)"
!macroend
