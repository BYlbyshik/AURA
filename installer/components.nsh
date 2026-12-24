!macro customInit
  ; Preserve the optional decoder before the previous installation is removed.
  IfFileExists "$INSTDIR\resources\app.asar.unpacked\node_modules\ffmpeg-static\ffmpeg.exe" 0 aura_ffmpeg_done
  CreateDirectory "$APPDATA\AURA\components\ffmpeg-6.1.1"
  CopyFiles /SILENT "$INSTDIR\resources\app.asar.unpacked\node_modules\ffmpeg-static\ffmpeg.exe" "$APPDATA\AURA\components\ffmpeg-6.1.1\ffmpeg.exe"
  aura_ffmpeg_done:
!macroend
