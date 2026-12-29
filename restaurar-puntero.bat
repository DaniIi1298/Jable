@echo off
rem Devuelve los punteros normales de Windows si alguna vez no volvieran solos.
rem Brings back the normal Windows pointers if they ever fail to return on their own.
powershell -NoProfile -Command "Add-Type -Name U -Namespace W -MemberDefinition '[DllImport(\"user32.dll\")] public static extern bool SystemParametersInfo(uint a, uint b, IntPtr c, uint d);'; [void][W.U]::SystemParametersInfo(0x57, 0, [IntPtr]::Zero, 0)"
echo Puntero restaurado. / Pointer restored.
pause
