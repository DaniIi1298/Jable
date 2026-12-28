; Al desinstalar se quita también "Abrir al iniciar sesión", que la app apunta en el registro
!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.jable.app"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "com.jable.app"
!macroend
