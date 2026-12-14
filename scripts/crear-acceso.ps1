param([switch]$Escritorio)
$ErrorActionPreference='Stop'
$taskProject=Split-Path -Parent $PSScriptRoot
$taskExe=Join-Path $taskProject 'Aplicacion/Nimbo.exe'
if(!(Test-Path -LiteralPath $taskExe)){throw 'Primero compila Nimbo.'}
$taskFolder=if($Escritorio){[Environment]::GetFolderPath('Desktop')}else{$taskProject}
$taskLink=Join-Path $taskFolder 'Nimbo.lnk'
$taskShell=New-Object -ComObject WScript.Shell
$taskShortcut=$taskShell.CreateShortcut($taskLink)
if((Test-Path -LiteralPath $taskLink) -and $taskShortcut.TargetPath -ne $taskExe){throw 'Ya existe otro acceso llamado Nimbo.'}
$taskShortcut.TargetPath=$taskExe
$taskShortcut.WorkingDirectory=Split-Path -Parent $taskExe
$taskShortcut.IconLocation=(Join-Path $taskProject 'Aplicacion/nimbo.ico')+',0'
$taskShortcut.Description='Nimbo — Dale espacio a tus ideas'
$taskShortcut.Save()
Write-Output ('Acceso creado: '+$taskLink)
