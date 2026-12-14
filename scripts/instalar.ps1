# Instala o actualiza Nimbo en una ubicación fija para que el menú Inicio, Flow Launcher, PowerToys Run
# y la búsqueda de Windows siempre abran la última versión. Los tableros no viven en la carpeta del
# programa (portable.marker -> %LOCALAPPDATA%\NimboPortable\Datos), así que actualizar no los toca.
param([string]$Destino=(Join-Path $env:LOCALAPPDATA 'Programs\Nimbo'))
$ErrorActionPreference='Stop'
$taskProject=Split-Path -Parent $PSScriptRoot
$taskStaging=Join-Path $taskProject 'qa\Instalacion-preparada'
$taskExe=Join-Path $Destino 'Nimbo.exe'

$taskRunning=Get-Process Nimbo -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path -ieq $taskExe }
if($taskRunning){throw 'Cierra Nimbo antes de actualizarlo.'}

if(Test-Path -LiteralPath $taskStaging){Remove-Item -LiteralPath $taskStaging -Recurse -Force}
& (Join-Path $taskProject 'build.ps1') -Output 'qa\Instalacion-preparada'
if(!(Test-Path -LiteralPath (Join-Path $taskStaging 'Nimbo.exe'))){throw 'La compilación no produjo Nimbo.exe.'}
Set-Content -LiteralPath (Join-Path $taskStaging 'portable.marker') -Value 'Datos en %LOCALAPPDATA%\NimboPortable' -Encoding ascii

New-Item -ItemType Directory -Force -Path $Destino | Out-Null
# Espejo del programa; se excluyen carpetas de datos/perfil por si alguna versión las creó junto al EXE.
robocopy $taskStaging $Destino /MIR /NFL /NDL /NJH /NJS /NP /XD Datos Datos-pruebas Datos-desarrollo WebViewProfile WebViewProfile-pruebas WebViewProfile-desarrollo Exportaciones-pruebas | Out-Null
if($LASTEXITCODE -ge 8){throw ('No se pudo copiar la instalación (robocopy '+$LASTEXITCODE+').')}

$taskShell=New-Object -ComObject WScript.Shell
$taskLinks=@((Join-Path ([Environment]::GetFolderPath('Programs')) 'Nimbo.lnk'),(Join-Path $taskProject 'Nimbo.lnk'))
foreach($taskLink in $taskLinks){
 $taskShortcut=$taskShell.CreateShortcut($taskLink)
 $taskShortcut.TargetPath=$taskExe
 $taskShortcut.WorkingDirectory=$Destino
 $taskShortcut.IconLocation=(Join-Path $Destino 'nimbo.ico')+',0'
 $taskShortcut.Description='Nimbo - Dale espacio a tus ideas'
 $taskShortcut.Save()
}
$global:LASTEXITCODE=0
Write-Output ('Nimbo '+(Get-Item -LiteralPath $taskExe).VersionInfo.ProductVersion+' instalado en '+$Destino)
